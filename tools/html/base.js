/* Base comum das telas HTML do case Clientes: RFV, cohort e risco (DiFerry). Derivada do motor do case Food Service.
   Recebe do script: D (dados da tela), PAGINA (chave), ABAS ([chave, rotulo, largura]) e LOGO.
   Regras: ES5, sem crase, sem barra invertida e sem cifrao-chave (o codigo viaja dentro de String.raw). */
var PAG = PAG || {};
var ESTATICO = /print/.test(location.hash);
/* parametros da previa no hash (#print&vis=x): abre a tela ja em uma visao. No Power BI nao ha hash. */
function hp(k) { var m = location.hash.split('&').filter(function (x) { return x.replace('#', '').split('=')[0] === k; })[0]; return m ? decodeURIComponent(m.split('=')[1] || '') : ''; }
function hn(k, pad) { var v = hp(k); return v === '' || isNaN(+v) ? pad : +v; }
/* estado da tela: cada tela guarda aqui as escolhas (visao, segmento, premissas) */
var S = {};
var COR = ['#8AD4FF', '#A78BFA', '#4ADE80', '#FBBF24', '#F87171', '#5AAEEB', '#F472B6', '#34D399', '#FB923C', '#94A3B8'];
function soma(a) { var s = 0; for (var i = 0; i < a.length; i++) s += a[i] || 0; return s; }
function media(a) { return a.length ? soma(a) / a.length : 0; }
function css(t) { var s = document.createElement('style'); s.textContent = t; document.head.appendChild(s); }
/* formatos */
function br(v, d) { return (v || 0).toLocaleString('pt-BR', {minimumFractionDigits: d || 0, maximumFractionDigits: d || 0}); }
function R(v, sem) {
  var a = Math.abs(v), s = v < 0 ? '−' : '', p = sem ? '' : 'R$ ';
  if (a >= 1e6) return s + p + br(a / 1e6, 2) + ' mi';
  if (a >= 1e4) return s + p + br(a / 1e3, 1) + ' mil';
  return s + p + br(a, 0);
}
function RF(v) { return (v < 0 ? '−' : '') + 'R$ ' + br(Math.abs(v), 0); }
function R2(v) { return (v < 0 ? '−' : '') + 'R$ ' + br(Math.abs(v), 2); }
function N(v) { return br(v, 0); }
function P(v, d) { return (v < 0 ? '−' : '') + br(Math.abs(v) * 100, d === undefined ? 1 : d) + '%'; }
function pp(v) { return (v >= 0 ? '+' : '−') + br(Math.abs(v) * 100, 1) + ' p.p.'; }
function ppa(v) { return br(Math.abs(v) * 100, 1) + ' p.p.'; }
function MI(v) { return br(v, 0) + ' min'; }
function fmt(f) { return f === 'N' ? N : f === 'P' ? P : f === 'T' ? R2 : f === 'F' ? RF : f === 'M' ? MI : f === 'X' ? function (v) { return br(v, 2); } : R; }
function dlt(a, b) { return b ? a / b - 1 : null; }
/* selo de variacao. inv: subir e ruim. emPP: a diferenca ja vem em pontos percentuais */
function pil(d, inv, emPP) {
  if (d === null || isNaN(d)) return '<span class="pill mu">—</span>';
  var bom = (d >= 0) !== !!inv, z = Math.abs(d) < 0.0005;
  return '<span class="pill ' + (z ? 'sb' : bom ? 'up' : 'dn') + '">' + (z ? '=' : d > 0 ? '▲' : '▼') + ' ' + (emPP ? br(Math.abs(d) * 100, 1) + ' p.p.' : P(Math.abs(d))) + '</span>';
}
/* escala arredondada para o eixo */
function teto(mx) { if (mx <= 0) return 1; var p = Math.pow(10, Math.floor(Math.log(mx) / Math.LN10)), n = mx / p; return (n <= 1 ? 1 : n <= 1.5 ? 1.5 : n <= 2 ? 2 : n <= 2.5 ? 2.5 : n <= 3 ? 3 : n <= 4 ? 4 : n <= 5 ? 5 : n <= 6 ? 6 : n <= 8 ? 8 : 10) * p; }
function uid() { return 'g' + Math.random().toString(36).slice(2, 8); }
/* minigrafico */
function spark(vals, w, h, cor, area) {
  var mx = Math.max.apply(null, vals), mn = Math.min.apply(null, vals), n = vals.length;
  var pts = vals.map(function (v, i) { return [n > 1 ? i * w / (n - 1) : w / 2, h - 3 - (v - mn) / ((mx - mn) || 1) * (h - 6)]; });
  var d = pts.map(function (p, i) { return (i ? 'L' : 'M') + p[0].toFixed(1) + ' ' + p[1].toFixed(1); }).join(' ');
  var id = uid(), u = pts[n - 1];
  return '<svg width="' + w + '" height="' + h + '" style="overflow:visible;display:block"><defs><linearGradient id="' + id + '" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="' + cor + '" stop-opacity=".35"/><stop offset="1" stop-color="' + cor + '" stop-opacity="0"/></linearGradient></defs>' +
    (area === false ? '' : '<path d="' + d + ' L' + w + ' ' + h + ' L0 ' + h + 'Z" fill="url(#' + id + ')"/>') +
    '<path class="traco" d="' + d + '" fill="none" stroke="' + cor + '" stroke-width="1.7" stroke-linejoin="round"/><circle cx="' + u[0].toFixed(1) + '" cy="' + u[1].toFixed(1) + '" r="2.6" fill="' + cor + '"/></svg>';
}
/* grafico de linhas. o: {w, h, rot: [rotulos], s: [{n: nome, v: [valores ou null], cor, tr: tracejado, area, fino}], f: formato, max, min, cada: passo dos rotulos,
   mk: indice destacado, mk2: indice do comparativo, dc: acao do clique na coluna, pl: margem esquerda, ref: {v, rot, cor} linha de referencia} */
function linhas(o) {
  var W = o.w, H = o.h, pl = o.pl === undefined ? 44 : o.pl, pr = o.pr === undefined ? 10 : o.pr, pt = 12, pb = o.pb === undefined ? 20 : o.pb, n = o.rot.length, f = fmt(o.f);
  var mx = 0, mn = o.min || 0;
  o.s.forEach(function (s) { s.v.forEach(function (v) { if (v !== null && v > mx) mx = v; }); });
  if (o.ref && o.ref.v > mx) mx = o.ref.v;
  mx = o.max || teto(mx * 1.04);
  var X = function (i) { return pl + (n > 1 ? i * (W - pl - pr) / (n - 1) : (W - pl - pr) / 2); }, Y = function (v) { return pt + (mx - v) / ((mx - mn) || 1) * (H - pt - pb); };
  var g = '', id = uid(), i, k;
  for (k = 0; k <= 4; k++) { var gv = mn + (mx - mn) * k / 4; g += '<line x1="' + pl + '" x2="' + (W - pr) + '" y1="' + Y(gv) + '" y2="' + Y(gv) + '" stroke="#1D3450" stroke-width="' + (k ? .6 : 1) + '"/>' + (pl > 20 ? '<text x="' + (pl - 6) + '" y="' + (Y(gv) + 3) + '" text-anchor="end" fill="#5F7388" font-size="9.5">' + f(gv, true) + '</text>' : ''); }
  var cada = o.cada || Math.ceil(n / 13);
  for (i = 0; i < n; i++) if (i % cada === 0 || i === n - 1 && n < 14) g += '<text x="' + X(i) + '" y="' + (H - 5) + '" text-anchor="middle" fill="' + (i === o.mk ? '#8AD4FF' : '#5F7388') + '" font-size="9.5"' + (i === o.mk ? ' font-weight="700"' : '') + '>' + o.rot[i] + '</text>';
  if (o.mk2 !== undefined && o.mk2 >= 0 && o.mk2 < n) g += '<line x1="' + X(o.mk2) + '" x2="' + X(o.mk2) + '" y1="' + pt + '" y2="' + (H - pb) + '" stroke="#A78BFA" stroke-opacity=".55" stroke-dasharray="3 3"/>';
  if (o.mk !== undefined && o.mk >= 0 && o.mk < n) g += '<line x1="' + X(o.mk) + '" x2="' + X(o.mk) + '" y1="' + pt + '" y2="' + (H - pb) + '" stroke="#8AD4FF" stroke-opacity=".5" stroke-dasharray="3 3"/>';
  if (o.ref) g += '<line x1="' + pl + '" x2="' + (W - pr) + '" y1="' + Y(o.ref.v) + '" y2="' + Y(o.ref.v) + '" stroke="' + (o.ref.cor || '#FBBF24') + '" stroke-dasharray="5 4" stroke-width="1"/><text x="' + (W - pr - 2) + '" y="' + (Y(o.ref.v) - 4) + '" text-anchor="end" fill="' + (o.ref.cor || '#FBBF24') + '" font-size="9.5">' + o.ref.rot + '</text>';
  var defs = '', lw = n > 1 ? (W - pl - pr) / (n - 1) : W;
  /* st: serie em degraus (um patamar por ponto). As areas vao antes das linhas; fundo: tapa o que esta atras para o tom da serie aparecer */
  var cam = o.s.map(function (s) {
    var d = '', aberto = false, x0 = null, x1 = null, ult = -1;
    s.v.forEach(function (v, j) {
      if (v === null || v === undefined) { aberto = false; return; }
      var y = Y(v).toFixed(1);
      if (s.st) { var a = Math.max(pl, X(j) - lw / 2), b = Math.min(W - pr, X(j) + lw / 2); d += (aberto ? 'V' + y + ' H' + b.toFixed(1) : 'M' + a.toFixed(1) + ' ' + y + ' H' + b.toFixed(1)) + ' '; if (x0 === null) x0 = a; x1 = b; }
      else { d += (aberto ? 'L' : 'M') + X(j).toFixed(1) + ' ' + y + ' '; if (x0 === null) x0 = X(j); x1 = X(j); }
      aberto = true; ult = j;
    });
    return {d: d, x0: x0, x1: x1, ult: ult};
  });
  o.s.forEach(function (s, si) {
    var c = cam[si]; if (!c.d || !s.area) return;
    var fe = 'L' + c.x1.toFixed(1) + ' ' + Y(mn) + ' L' + c.x0.toFixed(1) + ' ' + Y(mn) + 'Z';
    defs += '<linearGradient id="' + id + si + '" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="' + s.cor + '" stop-opacity="' + (s.fundo ? .5 : .32) + '"/><stop offset="1" stop-color="' + s.cor + '" stop-opacity="' + (s.fundo ? .06 : 0) + '"/></linearGradient>';
    if (s.fundo) g += '<path d="' + c.d + fe + '" fill="#07121f"/>';
    g += '<path class="surge" d="' + c.d + fe + '" fill="url(#' + id + si + ')"/>';
  });
  o.s.forEach(function (s, si) {
    var c = cam[si], ult = c.ult; if (!c.d) return;
    g += '<path class="traco" d="' + c.d + '" fill="none" stroke="' + s.cor + '" stroke-width="' + (s.fino ? 1.2 : 2) + '" stroke-linejoin="round"' + (s.tr ? ' style="stroke-dasharray:5 4;stroke-dashoffset:0;animation:none" opacity=".85"' : '') + '/>';
    if (!s.tr && !s.fino) g += '<circle class="surge" cx="' + X(ult) + '" cy="' + Y(s.v[ult]) + '" r="3" fill="' + s.cor + '"/>';
    if (o.mk !== undefined && s.v[o.mk] !== null && s.v[o.mk] !== undefined && !s.tr) g += '<circle class="surge" cx="' + X(o.mk) + '" cy="' + Y(s.v[o.mk]) + '" r="4" fill="#06101d" stroke="' + s.cor + '" stroke-width="2"/>';
  });
  for (i = 0; i < n; i++) {
    var t = '<b>' + (o.rotTip ? o.rotTip[i] : o.rot[i]) + '</b>';
    o.s.forEach(function (s) { if (s.v[i] !== null && s.v[i] !== undefined) t += '<br><span style=color:' + s.cor + '>●</span> ' + s.n + ': ' + f(s.v[i]); });
    g += '<rect x="' + (X(i) - lw / 2) + '" y="0" width="' + lw + '" height="' + H + '" fill="transparent" data-tip="' + t + '"' + (o.dc ? ' data-c="' + o.dc + '|' + i + '" style="cursor:pointer"' : '') + '/>';
  }
  return '<svg width="' + W + '" height="' + H + '" style="display:block;overflow:visible"><defs>' + defs + '</defs>' + g + '</svg>';
}
/* linha em degraus para grafico misto (linha sobre coluna): um patamar da largura de cada coluna. pts: [[x inicial, x final, y] ou null] */
/* Curva suavizada que passa pelos pontos sem ultrapassar (cubica monotona). pts = [[x, y], ...] */
function suave(pts) {
  var n = pts.length, i, d = [], m = [], h;
  if (!n) return '';
  if (n < 3) return 'M' + pts.map(function (p) { return p[0].toFixed(1) + ' ' + p[1].toFixed(1); }).join('L');
  for (i = 0; i < n - 1; i++) d.push((pts[i + 1][1] - pts[i][1]) / ((pts[i + 1][0] - pts[i][0]) || 1));
  m.push(d[0]); for (i = 1; i < n - 1; i++) m.push(d[i - 1] * d[i] <= 0 ? 0 : (d[i - 1] + d[i]) / 2); m.push(d[n - 2]);
  for (i = 0; i < n - 1; i++) {
    if (!d[i]) { m[i] = 0; m[i + 1] = 0; continue; }
    var a = m[i] / d[i], b = m[i + 1] / d[i], q = a * a + b * b;
    if (q > 9) { q = 3 / Math.sqrt(q); m[i] = q * a * d[i]; m[i + 1] = q * b * d[i]; }
  }
  var o = 'M' + pts[0][0].toFixed(1) + ' ' + pts[0][1].toFixed(1);
  for (i = 0; i < n - 1; i++) { h = (pts[i + 1][0] - pts[i][0]) / 3; o += 'C' + (pts[i][0] + h).toFixed(1) + ' ' + (pts[i][1] + m[i] * h).toFixed(1) + ' ' + (pts[i + 1][0] - h).toFixed(1) + ' ' + (pts[i + 1][1] - m[i + 1] * h).toFixed(1) + ' ' + pts[i + 1][0].toFixed(1) + ' ' + pts[i + 1][1].toFixed(1); }
  return o;
}
function degrau(pts) {
  var d = '', aberto = false;
  pts.forEach(function (p) {
    if (!p) { aberto = false; return; }
    d += (aberto ? 'V' + p[2].toFixed(1) + ' H' + p[1].toFixed(1) : 'M' + p[0].toFixed(1) + ' ' + p[2].toFixed(1) + ' H' + p[1].toFixed(1)) + ' '; aberto = true;
  });
  return d;
}
/* velocimetro. o: {v: fracao atingida, max: fim da escala (1.2), w: largura, rot: rotulo de cima, sub: linha de baixo (html), f: formato do numero}.
   Faixas: abaixo de 50% vermelho, 50 a 79% ambar, 80 a 99% azul, 100% ou mais verde. O ponteiro e o arco sobem em movimento (data-rot e data-off). */
function velo(o) {
  var W = o.w || 260, mxv = o.max || 1.2, r = W / 2 - 16, cx = W / 2, cy = r + 18, A0 = 210, AT = 240, v = Math.max(0, Math.min(o.v || 0, mxv));
  var pt = function (fr, rr) { var a = (A0 - fr * AT) * Math.PI / 180; return [cx + rr * Math.cos(a), cy - rr * Math.sin(a)]; };
  var arco = function (f0, f1, rr) { var a = pt(f0, rr), b = pt(f1, rr); return 'M' + a[0].toFixed(1) + ' ' + a[1].toFixed(1) + ' A' + rr + ' ' + rr + ' 0 ' + ((f1 - f0) * AT > 180 ? 1 : 0) + ' 1 ' + b[0].toFixed(1) + ' ' + b[1].toFixed(1); };
  var cor = o.v >= 1 ? '#4ADE80' : o.v >= .8 ? '#8AD4FF' : o.v >= .5 ? '#FBBF24' : '#F87171', id = uid(), comp = r * AT * Math.PI / 180, g = '', k;
  var zonas = [[0, .5, '#F87171'], [.5, .8, '#FBBF24'], [.8, 1, '#8AD4FF'], [1, mxv, '#4ADE80']];
  g += '<path d="' + arco(0, 1, r) + '" fill="none" stroke="#0E1F33" stroke-width="14" stroke-linecap="round"/>';
  zonas.forEach(function (z) { g += '<path d="' + arco(z[0] / mxv, z[1] / mxv, r + 11) + '" fill="none" stroke="' + z[2] + '" stroke-width="2.5" opacity=".75"/>'; });
  g += '<path class="vArc" d="' + arco(0, 1, r) + '" fill="none" stroke="url(#' + id + ')" stroke-width="14" stroke-linecap="round" stroke-dasharray="' + comp.toFixed(1) + '" stroke-dashoffset="' + comp.toFixed(1) + '" data-off="' + (comp * (1 - v / mxv)).toFixed(1) + '" style="filter:drop-shadow(0 0 6px ' + cor + ')"/>';
  for (k = 0; k <= 12; k++) { var fr = k / 12, a = pt(fr, r - 11), b = pt(fr, r - (k % 2 ? 15 : 19)); g += '<line x1="' + a[0].toFixed(1) + '" y1="' + a[1].toFixed(1) + '" x2="' + b[0].toFixed(1) + '" y2="' + b[1].toFixed(1) + '" stroke="' + (Math.abs(fr * mxv - 1) < .01 ? '#4ADE80' : '#3A526E') + '" stroke-width="' + (k % 2 ? 1 : 1.6) + '"/>'; if (k % 2 === 0) { var c = pt(fr, r - 29); g += '<text x="' + c[0].toFixed(1) + '" y="' + (c[1] + 3).toFixed(1) + '" text-anchor="middle" fill="#5F7388" font-size="9">' + Math.round(fr * mxv * 100) + '</text>'; } }
  g += '<g class="vPont" data-rot="' + (v / mxv * AT).toFixed(1) + '" style="transform-origin:' + cx + 'px ' + cy + 'px;transform:rotate(0deg)"><g transform="rotate(' + (90 - A0) + ' ' + cx + ' ' + cy + ')"><path d="M' + (cx - 4) + ' ' + cy + ' L' + cx + ' ' + (cy - r + 4) + ' L' + (cx + 4) + ' ' + cy + 'Z" fill="' + cor + '" style="filter:drop-shadow(0 0 5px ' + cor + ')"/></g></g>' +
    '<circle cx="' + cx + '" cy="' + cy + '" r="9" fill="#07121f" stroke="' + cor + '" stroke-width="2.5"/><circle class="vPulso" cx="' + cx + '" cy="' + cy + '" r="3.5" fill="' + cor + '"/>';
  var H = cy + r * .5 + 8;
  return '<div class="velo" style="position:relative;width:' + W + 'px;height:' + (H + 44).toFixed(0) + 'px"><svg width="' + W + '" height="' + H.toFixed(0) + '" style="display:block;overflow:visible"><defs><linearGradient id="' + id + '" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="' + cor + '" stop-opacity=".45"/><stop offset="1" stop-color="' + cor + '"/></linearGradient></defs>' + g + '</svg>' +
    '<div style="position:absolute;left:0;right:0;top:' + (cy + 20).toFixed(0) + 'px;text-align:center"><span style="display:block;font-size:9.5px;letter-spacing:1.2px;text-transform:uppercase;color:var(--sub)">' + (o.rot || '') + '</span>' +
    '<b class="num" style="display:block;font-size:26px;line-height:1.05;color:' + cor + ';text-shadow:0 0 18px ' + cor + '55" data-cnt="' + (o.v || 0) + '" data-f="P">' + P(o.v || 0) + '</b>' + (o.sub ? '<span style="display:block;font-size:10.5px;color:var(--sub);margin-top:2px">' + o.sub + '</span>' : '') + '</div></div>';
}
/* waffle de 100 pontos (10 x 10) preenchido de baixo para cima. fr: fracao; cor; o: {p: lado do ponto, g: vao} */
function waffle(fr, cor, o) {
  o = o || {}; var p = o.p || 7, gp = o.g || 3, n = Math.max(0, Math.min(100, Math.round(fr * 100))), h = '';
  for (var i = 0; i < 100; i++) { var lin = 9 - Math.floor(i / 10), ordem = lin * 10 + i % 10, on = ordem < n; h += '<i' + (on ? ' class="surge" style="background:' + cor + ';box-shadow:0 0 5px ' + cor + '66;animation-delay:' + (.1 + ordem * .008).toFixed(2) + 's"' : '') + '></i>'; }
  return '<div class="waf" style="grid-template-columns:repeat(10,' + p + 'px);grid-auto-rows:' + p + 'px;gap:' + gp + 'px">' + h + '</div>';
}
/* grafico de colunas. o: {w, h, rot, v: [valores], v2: [comparacao, coluna fantasma], ln: {v, n, cor} linha sobreposta, f, n1, n2: nomes das series,
   sel: indice destacado, sel2: indice do comparativo, dc: acao do clique, cor, cores: [por coluna], val: mostra o valor em cima, hx: {indice: 1} hachurado, neg: aceita negativos} */
function colunas(o) {
  var W = o.w, H = o.h, pl = o.pl === undefined ? 44 : o.pl, pr = 8, pt = o.val ? 18 : 10, pb = o.pb === undefined ? 20 : o.pb, n = o.rot.length, f = fmt(o.f), cor = o.cor || '#8AD4FF';
  var mx = 0, mn = 0, i, k;
  o.v.forEach(function (v) { if (v > mx) mx = v; if (v < mn) mn = v; });
  if (o.v2) o.v2.forEach(function (v) { if (v > mx) mx = v; });
  if (o.ln && !o.ln.eixo2) o.ln.v.forEach(function (v) { if (v > mx) mx = v; });
  mx = o.max || teto(mx * 1.05); if (mn < 0) mn = -teto(-mn * 1.05);
  var Y = function (v) { return pt + (mx - v) / ((mx - mn) || 1) * (H - pt - pb); }, bw = (W - pl - pr) / n, w = Math.min(bw * (o.v2 ? .78 : .64), o.lmax || 46), id = uid();
  var g = '<defs><linearGradient id="' + id + '" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="' + cor + '"/><stop offset="1" stop-color="' + cor + '" stop-opacity=".35"/></linearGradient>' +
    '<pattern id="' + id + 'h" width="6" height="6" patternUnits="userSpaceOnUse" patternTransform="rotate(45)"><rect width="6" height="6" fill="' + cor + '" opacity=".25"/><line x1="0" y1="0" x2="0" y2="6" stroke="' + cor + '" stroke-width="2.5"/></pattern></defs>';
  for (k = 0; k <= 4; k++) { var gv = mn + (mx - mn) * k / 4; g += '<line x1="' + pl + '" x2="' + (W - pr) + '" y1="' + Y(gv) + '" y2="' + Y(gv) + '" stroke="#1D3450" stroke-width=".6"/>' + (pl > 20 ? '<text x="' + (pl - 6) + '" y="' + (Y(gv) + 3) + '" text-anchor="end" fill="#5F7388" font-size="9.5">' + f(gv, true) + '</text>' : ''); }
  if (mn < 0) g += '<line x1="' + pl + '" x2="' + (W - pr) + '" y1="' + Y(0) + '" y2="' + Y(0) + '" stroke="#5F7388"/>';
  var cada = o.cada || Math.ceil(n / 16);
  for (i = 0; i < n; i++) {
    var cx = pl + bw * i + bw / 2, v = o.v[i], sel = i === o.sel, y0 = Y(Math.max(v, 0)), hh = Math.max(Math.abs(Y(v) - Y(0)), v ? 1.5 : 0), w1 = o.v2 ? w * .58 : w;
    var t = '<b>' + (o.rotTip ? o.rotTip[i] : o.rot[i]) + '</b><br>' + (o.n1 ? o.n1 + ': ' : '') + f(v);
    if (o.v2) { var v2 = o.v2[i]; t += '<br>' + (o.n2 || 'Comparativo') + ': ' + f(v2) + (v2 ? ' (' + (v >= v2 ? '+' : '') + P(v / v2 - 1) + ')' : ''); g += '<rect class="barra" x="' + (cx - w / 2) + '" y="' + Y(v2) + '" width="' + (w * .58) + '" height="' + Math.max(Y(0) - Y(v2), 0) + '" rx="3" fill="#A78BFA" opacity=".45" style="animation-delay:' + (i * .025) + 's"/>'; }
    if (o.ln) t += '<br>' + o.ln.n + ': ' + fmt(o.ln.f || o.f)(o.ln.v[i]);
    if (o.tips) t += o.tips[i] || '';
    var fill = o.cores ? o.cores[i] : o.hx && o.hx[i] ? 'url(#' + id + 'h)' : (v < 0 ? '#F87171' : 'url(#' + id + ')');
    g += '<rect class="barra' + (v < 0 ? ' baixo' : '') + '" x="' + (o.v2 ? cx - w / 2 + w * .42 : cx - w1 / 2) + '" y="' + y0 + '" width="' + w1 + '" height="' + hh + '" rx="3" fill="' + fill + '"' + (o.sel !== undefined && !sel ? ' opacity="' + (i === o.sel2 ? .8 : .5) + '"' : '') + (i === o.sel2 ? ' stroke="#A78BFA" stroke-width="1.5"' : '') + ' style="animation-delay:' + (i * .025) + 's"/>';
    if (o.val && (n <= 14 || sel)) g += '<text class="surge" x="' + cx + '" y="' + (y0 - 4) + '" text-anchor="middle" fill="' + (sel ? '#E8EEF5' : '#8FA3B8') + '" font-size="9.5"' + (sel ? ' font-weight="700"' : '') + '>' + f(v, true) + '</text>';
    if (i % cada === 0) g += '<text x="' + cx + '" y="' + (H - 5) + '" text-anchor="middle" fill="' + (sel ? '#8AD4FF' : i === o.sel2 ? '#A78BFA' : '#5F7388') + '" font-size="9.5"' + (sel ? ' font-weight="700"' : '') + '>' + o.rot[i] + '</text>';
    g += '<rect x="' + (pl + bw * i) + '" y="0" width="' + bw + '" height="' + H + '" fill="transparent" data-tip="' + t + '"' + (o.dc ? ' data-c="' + o.dc + '|' + i + '" style="cursor:pointer"' : '') + '/>';
  }
  if (o.ln) {
    var lmx = o.ln.eixo2 ? teto(Math.max.apply(null, o.ln.v) * 1.1) : mx, LY = function (v) { return pt + (lmx - v) / (lmx || 1) * (H - pt - pb); }, d = '';
    d = degrau(o.ln.v.map(function (v, j) { return v === null || v === undefined ? null : [pl + bw * j, pl + bw * (j + 1), LY(v)]; }));
    g += '<path class="traco" d="' + d + '" fill="none" stroke="' + (o.ln.cor || '#FBBF24') + '" stroke-width="1.8" stroke-linejoin="round" pointer-events="none"' + (o.ln.tr ? ' style="stroke-dasharray:5 4;stroke-dashoffset:0;animation:none"' : '') + '/>';
  }
  return '<svg width="' + W + '" height="' + H + '" style="display:block;overflow:visible">' + g + '</svg>';
}
/* barras horizontais (ranking). itens: [{n: nome, v: valor, v2: comparativo, cor, tip, c: acao do clique, on: destacado, ex: texto extra}]. o: {f, wn: largura do nome, d: mostra variacao, inv, mx} */
function barrasH(itens, o) {
  o = o || {}; var f = fmt(o.f), mx = o.mx || 0;
  if (!o.mx) itens.forEach(function (x) { mx = Math.max(mx, x.v, x.v2 || 0); });
  return itens.map(function (x, i) {
    var d = x.v2 !== undefined ? dlt(x.v, x.v2) : null;
    return '<div class="bh' + (x.on ? ' on' : '') + '"' + (x.c ? ' data-c="' + x.c + '"' : '') + (x.tip ? ' data-tip="' + x.tip + '"' : '') + ' style="display:grid;grid-template-columns:' + (o.wn || 110) + 'px 1fr ' + (o.wv || 64) + 'px' + (o.d ? ' 62px' : '') + ';align-items:center;gap:8px;height:' + (o.alt || 22) + 'px;font-size:11px' + (x.c ? ';cursor:pointer' : '') + '">' +
      '<span style="overflow:hidden;text-overflow:ellipsis;white-space:nowrap;color:' + (x.on ? 'var(--acc)' : 'var(--cor)') + (x.on ? ';font-weight:700' : '') + '">' + x.n + '</span>' +
      '<span style="position:relative;height:9px"><span class="trilho" style="position:absolute;inset:0;height:9px"><i data-w="' + (mx ? Math.max(x.v, 0) / mx * 100 : 0).toFixed(1) + '" style="background:' + (x.cor || 'linear-gradient(90deg,#2A75B8,#8AD4FF)') + ';transition-delay:' + (i * .03) + 's"></i></span>' +
      (x.v2 !== undefined && mx ? '<i style="position:absolute;top:-3px;bottom:-3px;width:2px;border-radius:2px;background:#A78BFA;left:' + Math.min(x.v2 / mx * 100, 100).toFixed(1) + '%"></i>' : '') + '</span>' +
      '<span class="num" style="text-align:right;font-weight:600">' + (x.ex || f(x.v)) + '</span>' + (o.d ? '<span style="text-align:right">' + pil(d, o.inv) + '</span>' : '') + '</div>';
  }).join('');
}
/* rosca. partes: [{n, v, cor}]. o: {r: raio, e: espessura, centro: html} */
function rosca(partes, o) {
  var r = o.r || 46, e = o.e || 12, c = 2 * Math.PI * (r - e / 2), t = soma(partes.map(function (p) { return p.v; })) || 1, acc = 0, g = '';
  partes.forEach(function (p, i) {
    var fr = p.v / t;
    g += '<circle cx="' + r + '" cy="' + r + '" r="' + (r - e / 2) + '" fill="none" stroke="' + p.cor + '" stroke-width="' + e + '" stroke-dasharray="' + (fr * c).toFixed(2) + ' ' + c.toFixed(2) + '" stroke-dashoffset="' + (-acc * c).toFixed(2) + '" transform="rotate(-90 ' + r + ' ' + r + ')" data-tip="<b>' + p.n + '</b><br>' + fmt(o.f)(p.v) + ' · ' + P(fr) + '" class="surge" style="animation-delay:' + (.15 + i * .08) + 's"/>';
    acc += fr;
  });
  return '<div style="position:relative;width:' + (2 * r) + 'px;height:' + (2 * r) + 'px;flex:0 0 ' + (2 * r) + 'px"><svg width="' + (2 * r) + '" height="' + (2 * r) + '"><circle cx="' + r + '" cy="' + r + '" r="' + (r - e / 2) + '" fill="none" stroke="#0E1F33" stroke-width="' + e + '"/>' + g + '</svg>' +
    '<div style="position:absolute;inset:0;display:flex;flex-direction:column;align-items:center;justify-content:center;pointer-events:none;text-align:center">' + (o.centro || '') + '</div></div>';
}
/* cascata. passos: [rotulo com | para quebrar, valor, 't' total ou 'd' delta, dica]. o: {h, f, inv} */
function cascata(W, passos, o) {
  o = o || {}; var H = o.h || 240, pe = 32, topo = 18, n = passos.length, bw = W / n, acc = 0, mx = 0, mn = 0, a2 = 0, f = fmt(o.f);
  passos.forEach(function (p) { var ini = p[2] === 't' ? 0 : a2; a2 = p[2] === 't' ? p[1] : a2 + p[1]; mx = Math.max(mx, a2, ini); mn = Math.min(mn, a2, ini); });
  var base = o.corte ? Math.max(0, Math.min.apply(null, passos.filter(function (p) { return p[2] === 't'; }).map(function (p) { return p[1]; })) * o.corte) : 0;
  if (base) mn = base;
  var e = function (v) { return topo + (mx - Math.max(v, mn)) / ((mx - mn) || 1) * (H - pe - topo); }, g = '', id = uid();
  passos.forEach(function (p, i) {
    var v = p[1], y0, y1, cor, tt = p[2] === 't';
    if (tt) { y0 = mn; y1 = v; acc = v; cor = 'url(#' + id + 'T)'; } else { y0 = acc; acc += v; y1 = acc; cor = (v >= 0) !== !!o.inv ? '#4ADE80' : 'url(#' + id + 'D)'; }
    var t = e(Math.max(y0, y1)), b = e(Math.min(y0, y1)), x = i * bw + 8, w = bw - 16;
    g += '<g data-tip="<b>' + p[0].replace('|', ' ') + '</b><br>' + (tt || v < 0 ? '' : '+') + f(v) + (p[3] ? '<br><span class=tw>' + p[3] + '</span>' : '') + '"' + (p[4] ? ' data-c="' + p[4] + '" style="cursor:pointer"' : '') + '>' +
      '<rect class="barra' + (!tt && v < 0 ? ' baixo' : '') + '" x="' + x + '" y="' + t + '" width="' + w + '" height="' + Math.max(2, b - t) + '" rx="5" fill="' + cor + '" style="animation-delay:' + (i * .08) + 's"/>' +
      '<text class="surge" x="' + (x + w / 2) + '" y="' + (t - 5) + '" text-anchor="middle" fill="' + (tt ? '#E8EEF5' : '#C5D2E0') + '" font-size="10.5" font-weight="' + (tt ? 700 : 500) + '">' + (tt || v < 0 ? '' : '+') + f(v, true) + '</text>' +
      p[0].split('|').map(function (s, k) { return '<text x="' + (x + w / 2) + '" y="' + (H - 18 + k * 11) + '" text-anchor="middle" fill="#8FA3B8" font-size="9.5">' + s + '</text>'; }).join('') +
      '<rect x="' + (i * bw) + '" y="0" width="' + bw + '" height="' + H + '" fill="transparent"/></g>';
    if (i < n - 1) g += '<line x1="' + (x + w) + '" x2="' + (x + bw + 8) + '" y1="' + e(acc) + '" y2="' + e(acc) + '" stroke="#5F7388" stroke-dasharray="3 3"/>';
  });
  return '<svg width="' + W + '" height="' + H + '" style="display:block;overflow:visible"><defs>' +
    '<linearGradient id="' + id + 'T" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#8AD4FF"/><stop offset="1" stop-color="#2A75B8"/></linearGradient>' +
    '<linearGradient id="' + id + 'D" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#F87171" stop-opacity=".55"/><stop offset="1" stop-color="#F87171" stop-opacity=".9"/></linearGradient></defs>' + g + '</svg>';
}
/* cartao de indicador com duas comparacoes; o clique vira e mostra a serie mes a mes.
   o: {l: rotulo, v: valor, f: formato, c: valor no mes comparativo, a: valor no mesmo mes do ano anterior, inv, pp: diferenca em pontos, s: [serie por mes], tip, ex: linha extra} */
/* cartao de indicador; o clique vira e mostra a serie quando ha uma.
   o: {l: rotulo, v: valor, f: formato, s1, s2: linhas de baixo (html), tip, neg: destaque vermelho, cor: cor do numero,
   s: [serie], sr: [rotulos da serie], st: titulo do verso, cnt: false para nao animar} */
function kpi(o, i) {
  var f = fmt(o.f), vira = o.s && o.s.length > 1;
  var h = '<div class="kp entra" style="animation-delay:' + (i * .06) + 's"' + (vira ? ' data-c="vira|"' : '') + (o.tip ? ' data-tip="<span class=tw>' + o.tip + '</span>"' : '') + '><div class="kpi"><div class="kpf' + (o.neg ? ' neg' : '') + '">' +
    '<div class="kpl"><span>' + o.l + '</span>' + (vira ? '<i>↻ série</i>' : '') + '</div><div class="kpn num"' + (o.cor ? ' style="color:' + o.cor + '"' : '') + (o.cnt === false ? '' : ' data-cnt="' + o.v + '" data-f="' + (o.f || 'R') + '"') + '>' + f(o.v) + '</div>' +
    '<div class="kpc">' + (o.s1 || '') + '</div><div class="kpc">' + (o.s2 || '') + '</div></div><div class="kpv">';
  if (vira) {
    var mx = Math.max.apply(null, o.s), mn = Math.min.apply(null, o.s), r = o.sr || [];
    h += '<div class="kpt">' + (o.st || o.l) + '<span>' + (r[0] || '') + ' a ' + (r[r.length - 1] || '') + '</span></div><div style="margin:6px 0 4px">' + spark(o.s, 168, 34, '#8AD4FF') + '</div>' +
      '<div class="kpx"><span>maior <b class="up">' + f(mx) + '</b> ' + (r[o.s.indexOf(mx)] || '') + '</span></div><div class="kpx"><span>menor <b class="wa">' + f(mn) + '</b> ' + (r[o.s.indexOf(mn)] || '') + '</span></div>';
  }
  return h + '</div></div></div>';
}
/* fecho da tela: leitura rapida, o que corrigir e o que alavancar. Cada lista tem ate 2 frases (html) */
function fecho(lei, cor, ala, atraso) {
  var bl = function (cls, t, a) { return '<div class="fc ' + cls + '"><h4>' + t + '</h4>' + (a.length ? a.slice(0, 2).map(function (x) { return '<p>' + x + '</p>'; }).join('') : '<p class="mu">Nada a destacar neste recorte.</p>') + '</div>'; };
  return '<div class="fecho entra" style="animation-delay:' + (atraso || .4) + 's">' + bl('', 'Leitura rápida', lei) + bl('co', 'Corrigir', cor) + bl('al', 'Alavancar', ala) + '</div>';
}
/* seletor de visao dentro da tela. ops: [[valor, rotulo]], atual, acao */
function seg(ops, atual, acao) { return '<div class="seg">' + ops.map(function (x) { return '<button data-c="' + acao + '|' + x[0] + '"' + (String(x[0]) === String(atual) ? ' class="on"' : '') + '>' + x[1] + '</button>'; }).join('') + '</div>'; }
/* dicas */
var tipEl;
function tip(html, ev) {
  if (!tipEl) return; tipEl.innerHTML = html; tipEl.style.opacity = 1;
  var st = document.getElementById('stage').getBoundingClientRect(), k = st.width / 1280;
  var x = (ev.clientX - st.left) / k + 14, y = (ev.clientY - st.top) / k + 14;
  if (x + tipEl.offsetWidth > 1270) x -= tipEl.offsetWidth + 28; if (y + tipEl.offsetHeight > 712) y -= tipEl.offsetHeight + 28;
  tipEl.style.left = Math.max(4, x) + 'px'; tipEl.style.top = Math.max(4, y) + 'px';
}
function semTip() { if (tipEl) tipEl.style.opacity = 0; }
function ligarTips(raiz) {
  raiz.querySelectorAll('[data-tip]').forEach(function (e) {
    e.addEventListener('mousemove', function (ev) { tip(e.getAttribute('data-tip'), ev); });
    e.addEventListener('mouseleave', semTip);
  });
}
function contar(raiz, quieto) {
  raiz.querySelectorAll('[data-cnt]').forEach(function (el) {
    var alvo = parseFloat(el.getAttribute('data-cnt')), f = fmt(el.getAttribute('data-f')), t0 = null;
    if (ESTATICO || quieto) { el.textContent = f(alvo); return; }
    function passo(ts) { if (!t0) t0 = ts; var k = Math.min(1, (ts - t0) / 1000), e = 1 - Math.pow(1 - k, 3); el.textContent = f(alvo * e); if (k < 1) requestAnimationFrame(passo); }
    requestAnimationFrame(passo);
  });
}
/* esqueleto */
/* controle deslizante. k: chave em S; o: {min, max, passo, rot: rotulo, f: funcao de formato, nota: texto pequeno}.
   Ao arrastar, grava S[k] e chama a funcao vivo() da tela (redesenho parcial) ou desenhar(true). */
function faixa(k, o) {
  var v = S[k], pc = (v - o.min) / ((o.max - o.min) || 1) * 100;
  return '<div class="fx"><div class="fxl"><span>' + o.rot + '</span><b id="fx_' + k + '">' + o.f(v) + '</b></div>' +
    '<input type="range" data-fx="' + k + '" min="' + o.min + '" max="' + o.max + '" step="' + o.passo + '" value="' + v + '" style="--p:' + pc.toFixed(1) + '%">' +
    (o.nota ? '<div class="fxn">' + o.nota + '</div>' : '') + '</div>';
}
var FX = {};
function ligarFaixas(raiz) {
  raiz.querySelectorAll('input[data-fx]').forEach(function (el) {
    el.addEventListener('input', function () {
      var k = el.getAttribute('data-fx'), o = FX[k], v = +el.value, pg = PAG[PAGINA];
      S[k] = v; el.style.setProperty('--p', ((v - o.min) / ((o.max - o.min) || 1) * 100).toFixed(1) + '%');
      var b = document.getElementById('fx_' + k); if (b) b.textContent = o.f(v);
      if (pg.vivo) pg.vivo(k); else desenhar(true);
    });
  });
}
function montar() {
  var pg = PAG[PAGINA];
  var h = '<div id="stage"><div class="luz a"></div><div class="luz b"></div><div class="fio a"></div><div class="fio b"></div>' +
    '<div class="topo"><div class="marca"><div class="selo">' + (typeof LOGO === 'string' ? '<img src="' + LOGO + '">' : '') + '</div><div><b>' + D.empresa + '</b><span>RFV · cohort · risco · DiFerry</span></div></div>' +
    '<div class="abas">' + ABAS.map(function (a) { return '<div class="aba' + (a[0] === PAGINA ? ' on' : '') + '" style="width:' + a[2] + 'px">' + a[1] + '</div>'; }).join('') + '</div></div>';
  if (pg.titulo) h += '<div class="titulo"><h1>' + pg.titulo + (pg.sub ? ' <em>· ' + pg.sub + '</em>' : '') + '</h1><div id="flts" style="display:flex;gap:6px"></div>' + (pg.ajuda ? '<button class="ajd" id="ajd"><i>?</i>Entenda</button>' : '') + '</div>';
  h += '<div class="corpo" id="corpo"></div><div class="rodape"><span id="rodP"></span><span>Projeto demonstrativo · empresa com nome fictício e clientes mascarados · posição em ' + D.pos + ' · Python + Power BI + HTML</span></div>' + (pg.ajuda ? painelAjuda(pg.ajuda) : '') + '<div id="tip"></div></div>';
  var velho = document.getElementById('stage'); if (velho) velho.parentNode.removeChild(velho);
  document.body.insertAdjacentHTML('beforeend', h);
  if (ESTATICO) document.getElementById('stage').className = 'estatico';
  tipEl = document.getElementById('tip');
  var ajusta = function () { var k = Math.min(window.innerWidth / 1280, window.innerHeight / 720); var st = document.getElementById('stage'); st.style.transform = 'scale(' + k + ')'; st.style.left = (window.innerWidth - 1280 * k) / 2 + 'px'; st.style.top = (window.innerHeight - 720 * k) / 2 + 'px'; };
  window.addEventListener('resize', ajusta); ajusta();
  ligarAjuda();
  /* um ouvinte so, no corpo e nos controles do titulo: data-c="acao|valor". "vira" gira o cartao; o resto vai para o clique da tela */
  var ouve = function (e) {
    var el = e.target.closest('[data-c]'); if (!el) return;
    var p = el.getAttribute('data-c').split('|');
    if (p[0] === 'vira') { el.classList.toggle('vira'); return; }
    if (pg.clique) pg.clique(p[0], p[1], el, e);
  };
  document.getElementById('corpo').addEventListener('click', ouve);
  var fl = document.getElementById('flts'); if (fl) fl.addEventListener('click', ouve);
  desenhar();
}
/* quieto: redesenha sem animacao (troca de visao, premissa). Os blocos .entra e os tracos nascem invisiveis: a classe estatico os revela. */
function desenhar(quieto) {
  var c = document.getElementById('corpo'), pg = PAG[PAGINA];
  var fl = document.getElementById('flts'); if (fl && pg.controles) fl.innerHTML = pg.controles();
  var rp = document.getElementById('rodP'); if (rp) rp.textContent = pg.rodape ? pg.rodape() : '';
  semTip();
  c.className = 'corpo' + (quieto ? ' estatico' : ''); c.innerHTML = '';
  pg.render(c);
  acabar(c, quieto);
  ligarFaixas(c);
}
/* depois de trocar o html de um bloco: numeros, dicas e larguras das barras */
function acabar(c, quieto) {
  contar(c, quieto); ligarTips(c);
  var larg = function () { c.querySelectorAll('[data-w]').forEach(function (i) { i.style.width = i.getAttribute('data-w') + '%'; }); c.querySelectorAll('[data-rot]').forEach(function (i) { i.style.transform = 'rotate(' + i.getAttribute('data-rot') + 'deg)'; }); c.querySelectorAll('[data-off]').forEach(function (i) { i.style.strokeDashoffset = i.getAttribute('data-off'); }); };
  if (quieto || ESTATICO) larg(); else requestAnimationFrame(function () { requestAnimationFrame(larg); });
}
/* Entenda: painel lateral em sanfona. a: {intro, itens: [[titulo, o que mostra, como e calculado, para que serve]], uso: [...], lim: [...]} */
function painelAjuda(a) {
  var h = '<div class="ajf" id="ajf"></div><div class="ajp" id="ajp"><div class="ajh"><div><b>Entenda a tela</b><span>' + (PAG[PAGINA].titulo || '') + '</span></div><em id="ajx">×</em></div>' +
    '<div class="ajb"><p class="ajin">' + a.intro + '</p><div class="ajt"><span>' + a.itens.length + ' tópicos</span><u id="ajtd">abrir todos</u></div>';
  a.itens.forEach(function (x, i) {
    h += '<div class="aji' + (i ? '' : ' ab') + '"><div class="ajq"><i>' + (i + 1) + '</i><b>' + x[0] + '</b><s>▸</s></div><div class="ajr"><div>' +
      (x[1] ? '<p><em>O que mostra</em>' + x[1] + '</p>' : '') + (x[2] ? '<p><em>Como é calculado</em><code>' + x[2] + '</code></p>' : '') + (x[3] ? '<p><em>Para que serve</em>' + x[3] + '</p>' : '') + '</div></div></div>';
  });
  if (a.uso) h += '<div class="aju"><em>Como usar</em>' + a.uso.map(function (u) { return '<p>' + u + '</p>'; }).join('') + '</div>';
  if (a.lim) h += '<div class="aju lim"><em>Limites desta tela</em>' + a.lim.map(function (u) { return '<p>' + u + '</p>'; }).join('') + '</div>';
  return h + '</div></div>';
}
function ligarAjuda() {
  var b = document.getElementById('ajd'); if (!b) return;
  var p = document.getElementById('ajp'), f = document.getElementById('ajf');
  var abre = function (on) { p.classList.toggle('on', on); f.classList.toggle('on', on); b.classList.toggle('on', on); };
  b.onclick = function () { abre(!p.classList.contains('on')); };
  f.onclick = function () { abre(false); };
  document.getElementById('ajx').onclick = function () { abre(false); };
  p.querySelectorAll('.ajq').forEach(function (q) { q.onclick = function () { q.parentNode.classList.toggle('ab'); }; });
  document.getElementById('ajtd').onclick = function () {
    var it = p.querySelectorAll('.aji'), todos = [].every.call(it, function (x) { return x.classList.contains('ab'); });
    it.forEach(function (x) { x.classList.toggle('ab', !todos); }); this.textContent = todos ? 'abrir todos' : 'fechar todos';
  };
  if (hp('ajuda')) abre(true);
}
