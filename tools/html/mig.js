/* Migracao entre segmentos: para onde vao os clientes de cada segmento no trimestre seguinte.
   D.tr: [indice da posicao, origem, destino, clientes] (indices de D.nomes). D.tris: fim de cada trimestre. */
css('.mgg{display:grid;grid-template-columns:776px 1fr;gap:10px;height:366px;margin-top:10px}' +
  '.mgg .vidro{padding:11px 13px}.mgg h3{margin-bottom:6px}' +
  '.mx text{font-size:9.5px;fill:#C5D2E0}.mx .lin{cursor:pointer}.mx .lin:hover rect.fd{fill:rgba(138,212,255,.07)}' +
  '.pil4{display:flex;height:14px;border-radius:7px;overflow:hidden;margin:6px 0 6px}.pil4 i{display:block;height:100%}' +
  '.lg4{display:grid;grid-template-columns:repeat(4,1fr);gap:6px;margin-bottom:8px}.lg4 div{padding:5px 8px;border-radius:9px;background:rgba(14,31,51,.7);border:1px solid var(--bor)}' +
  '.lg4 span{display:block;font-size:9px;letter-spacing:.8px;text-transform:uppercase;color:var(--mut)}.lg4 b{font-size:14px}');
var NA = 11, NN = D.nomes.length;
var CURTO = {'Fiéis em potencial': 'Fiéis pot.', 'Novos clientes': 'Novos', 'Promissores': 'Promiss.', 'Em atenção': 'Atenção', 'Hibernando': 'Hibern.', 'Não pode perder': 'Não perder', 'Recuperáveis': 'Recuper.', 'Dormentes': 'Dormentes'};
var CORSEG = {'Campeões': '#4ADE80', 'Leais': '#22C55E', 'Fiéis em potencial': '#8AD4FF', 'Novos clientes': '#5AAEEB', 'Promissores': '#3B82C4',
  'Em atenção': '#FBBF24', 'Hibernando': '#FB923C', 'Em risco': '#F87171', 'Não pode perder': '#F472B6', 'Dormentes': '#A78BFA', 'Perdidos': '#94A3B8',
  'Recuperáveis': '#C4B5FD', 'Inativos': '#5F7388'};
S.tri = hp('tri') === '' ? 'all' : hp('tri');
S.ori = hp('ori') !== '' && !isNaN(+hp('ori')) ? +hp('ori') : 2;
/* Trajetoria dos novos (D.traj): entrada com ou sem cupom e estado aos 3, 6 e 12 meses. Fluxos sao de etapa a etapa:
   fluxos [etapa de origem, estado de origem, estado na etapa seguinte, clientes]. Clique num no destaca as fitas que entram e saem dele. */
var TJ = D.traj, CORTJ = {'Com cupom': '#FBBF24', 'Sem cupom': '#A78BFA', 'Fiel': '#4ADE80', 'Recorrente': '#8AD4FF', 'Inativo': '#5F7388'};
S.vista = hp('vista') === 'traj' ? 'traj' : 'mat';
S.no = hp('no') || '';
function tjNos() {
  /* total por no: etapa 0 pelas saidas, demais pelas entradas */
  var n = TJ.estados.map(function (e) { return e.map(function () { return 0; }); });
  TJ.fluxos.forEach(function (f) { if (f[0] === 0) n[0][f[1]] += f[3]; n[f[0] + 1][f[2]] += f[3]; });
  return n;
}
function tjFlux(e, o, d) { var t = 0; TJ.fluxos.forEach(function (f) { if (f[0] === e && (o < 0 || f[1] === o) && (d < 0 || f[2] === d)) t += f[3]; }); return t; }
function tjTot() { return soma(tjNos()[0]); }
function tjNome(e, i) { return TJ.estados[e][i]; }
function tjKps() {
  var n = tjNos(), t = tjTot(), u = n.length - 1, ina = TJ.estados[1].indexOf('Inativo'), fi = TJ.estados[1].indexOf('Fiel');
  var vI = tjFlux(u - 1, ina, -1), vV = vI - tjFlux(u - 1, ina, ina);
  return [
    {l: 'Novos acompanhados', v: t, f: 'N', s1: 'primeira compra com 12 meses de observação', s2: N(n[0][0]) + ' com cupom · ' + N(n[0][1]) + ' sem', tip: 'Clientes cuja primeira compra deixa ao menos 12 meses de histórico até a data de posição.'},
    {l: 'Inativos aos 3 meses', v: n[1][ina] / t, f: 'P', s1: N(n[1][ina]) + ' clientes', s2: 'mais de 90 dias sem comprar', neg: true, tip: 'Sem compra nos 90 dias anteriores ao marco de 3 meses: na prática, só compraram uma vez.'},
    {l: 'Ativos aos 12 meses', v: (t - n[u][ina]) / t, f: 'P', s1: N(t - n[u][ina]) + ' clientes', s2: 'Fiéis + Recorrentes', cor: '#8AD4FF', tip: 'Compraram nos 90 dias anteriores ao marco de 12 meses.'},
    {l: 'Fiéis aos 12 meses', v: n[u][fi] / t, f: 'P', s1: N(n[u][fi]) + ' clientes', s2: 'ativos e com 5 ou mais dias de compra', cor: '#4ADE80', tip: 'Ativos no marco e com pelo menos 5 dias com compra desde a entrada.'},
    {l: 'Voltam de Inativo', v: vI ? vV / vI : 0, f: 'P', s1: N(vV) + ' de ' + N(vI) + ' inativos aos ' + TJ.etapas[u - 1], s2: 'estão ativos aos ' + TJ.etapas[u], cor: '#FBBF24', tip: 'Inativo não é fim: parte volta a comprar sozinha entre um marco e o seguinte.'}
  ].map(kpi).join('');
}
function tjSankey(W, H) {
  var n = tjNos(), t = tjTot(), ne = TJ.etapas.length, top = 26, gap = 14, LB = 30, wn = 12, g = '', e, i;
  var xs = []; for (e = 0; e < ne; e++) xs.push(4 + e * Math.round((W - 128) / (ne - 1)));
  /* escala unica: a coluna mais alta (com piso de LB px por no para o rotulo) cabe na altura */
  var esc = (H - top - 4) / t, pass, alt;
  for (pass = 0; pass < 3; pass++) {
    alt = 0;
    n.forEach(function (c) { var a = 0; c.forEach(function (v) { a += Math.max(v * esc + gap, LB + gap); }); alt = Math.max(alt, a - gap); });
    esc = esc * (H - top - 4) / alt;
  }
  var y0 = n.map(function (c) { var y = top, r = []; c.forEach(function (v) { r.push(y); y += Math.max(v * esc + gap, LB + gap); }); return r; });
  var sel = S.no ? S.no.split('-').map(Number) : null;
  var fita = function (x1, a1, b1, x2, a2, b2) { var xm = ((x1 + x2) / 2).toFixed(1); return 'M' + x1 + ' ' + a1.toFixed(1) + ' C' + xm + ' ' + a1.toFixed(1) + ' ' + xm + ' ' + a2.toFixed(1) + ' ' + x2 + ' ' + a2.toFixed(1) + ' L' + x2 + ' ' + b2.toFixed(1) + ' C' + xm + ' ' + b2.toFixed(1) + ' ' + xm + ' ' + b1.toFixed(1) + ' ' + x1 + ' ' + b1.toFixed(1) + ' Z'; };
  var txt = function (x, y, s, o) { o = o || {}; return '<text x="' + x + '" y="' + y.toFixed(1) + '" fill="' + (o.c || '#E8EEF5') + '" font-size="' + (o.s || 11) + '" font-weight="' + (o.w || 500) + '" stroke="#06101d" stroke-width="3" paint-order="stroke" stroke-linejoin="round" pointer-events="none">' + s + '</text>'; };
  TJ.etapas.forEach(function (s, k) { g += '<text x="' + xs[k] + '" y="11" fill="#8FA3B8" font-size="9.5" letter-spacing="1.3" font-weight="600">' + s.toUpperCase() + '</text>'; });
  /* fitas: saem na ordem do destino e chegam na ordem da origem */
  var oS = y0.map(function (c) { return c.slice(); }), oE = y0.map(function (c) { return c.slice(); }), k = 0;
  for (e = 0; e < ne - 1; e++) {
    TJ.estados[e].forEach(function (so, o) {
      TJ.estados[e + 1].forEach(function (sd, d) {
        var v = tjFlux(e, o, d); if (!v) return;
        var h = v * esc, liga = sel && ((sel[0] === e && sel[1] === o) || (sel[0] === e + 1 && sel[1] === d));
        var ap = !sel ? .34 : liga ? .72 : .06;
        var tip = '<b>' + so + ' → ' + sd + '</b><br>' + TJ.etapas[e] + ' → ' + TJ.etapas[e + 1] + '<br>' + N(v) + ' clientes · ' + P(v / n[e][o]) + ' de ' + so + '<br>' + P(v / t) + ' dos novos';
        g += '<path class="surge" style="animation-delay:' + (.1 + k * .03).toFixed(2) + 's;cursor:pointer" data-c="no|' + (e + 1) + '-' + d + '" d="' + fita(xs[e] + wn, oS[e][o], oS[e][o] + h, xs[e + 1], oE[e + 1][d], oE[e + 1][d] + h) + '" fill="' + CORTJ[sd] + '" fill-opacity="' + ap + '" data-tip="' + tip + '"/>';
        oS[e][o] += h; oE[e + 1][d] += h; k++;
      });
    });
  }
  /* nos e rotulos */
  n.forEach(function (c, e2) {
    c.forEach(function (v, i2) {
      var nm = tjNome(e2, i2), h = Math.max(2, v * esc), y = y0[e2][i2], on = sel && sel[0] === e2 && sel[1] === i2, op = sel && !on ? .45 : 1;
      var ent = e2 ? TJ.estados[e2 - 1].map(function (s, o) { return s + ': ' + N(tjFlux(e2 - 1, o, i2)); }).join(' · ') : '';
      var sai = e2 < ne - 1 ? TJ.estados[e2 + 1].map(function (s, d) { return s + ' ' + P(v ? tjFlux(e2, i2, d) / v : 0, 0); }).join(' · ') : '';
      var tp = '<b>' + nm + '</b> · ' + TJ.etapas[e2] + '<br>' + N(v) + ' clientes · ' + P(v / t) + ' dos novos' + (ent ? '<br>vêm de: ' + ent : '') + (sai ? '<br>vão para: ' + sai : '');
      g += '<g data-c="no|' + e2 + '-' + i2 + '" style="cursor:pointer" opacity="' + op + '" data-tip="' + tp + '"><rect x="' + xs[e2] + '" y="' + y.toFixed(1) + '" width="' + wn + '" height="' + h.toFixed(1) + '" rx="3" fill="' + CORTJ[nm] + '"' + (on ? ' stroke="#fff" stroke-width="1.5"' : '') + '/>' +
        '<rect x="' + (xs[e2] + wn) + '" y="' + y.toFixed(1) + '" width="96" height="' + Math.max(h, LB).toFixed(1) + '" fill="transparent"/>' +
        txt(xs[e2] + wn + 6, y + 11, nm, {w: 700, s: 11, c: on ? '#8AD4FF' : '#E8EEF5'}) + txt(xs[e2] + wn + 6, y + 24, N(v) + ' · ' + P(v / t, 0), {c: '#C5D2E0', s: 10}) + '</g>';
    });
  });
  return '<svg width="' + W + '" height="' + H + '" style="display:block">' + g + '</svg>';
}
function tjLado() {
  var n = tjNos(), u = n.length - 1, h = '';
  if (S.no) {
    var p = S.no.split('-').map(Number), e = p[0], i = p[1], nm = tjNome(e, i), v = n[e][i], it = [];
    h += '<h3><i style="width:10px;height:10px;border-radius:3px;background:' + CORTJ[nm] + ';display:inline-block"></i><span style="color:var(--txt);font-size:12px;letter-spacing:.4px">' + nm + ' · ' + TJ.etapas[e] + '</span><b>' + N(v) + ' clientes</b></h3>';
    if (e) { it = TJ.estados[e - 1].map(function (s, o) { var q = tjFlux(e - 1, o, i); return {n: s, v: v ? q / v : 0, cor: CORTJ[s], ex: P(v ? q / v : 0, 0) + ' <span class="mu">' + N(q) + '</span>'}; }); h += '<h3>De onde vêm<em>' + TJ.etapas[e - 1] + '</em></h3>' + barrasH(it, {wn: 96, wv: 82, alt: 20, mx: 1}); }
    if (e < u) { it = TJ.estados[e + 1].map(function (s, d) { var q = tjFlux(e, i, d); return {n: s, v: v ? q / v : 0, cor: CORTJ[s], ex: P(v ? q / v : 0, 0) + ' <span class="mu">' + N(q) + '</span>'}; }); h += '<h3 style="margin-top:8px">Para onde vão<em>' + TJ.etapas[e + 1] + '</em></h3>' + barrasH(it, {wn: 96, wv: 82, alt: 20, mx: 1}); }
    return h + '<p class="mu" style="font-size:10px;margin-top:8px"><span class="chip" data-c="no|">limpar seleção</span></p>';
  }
  /* sem selecao: cupom na entrada x estado aos 3 meses, e a fotografia de cada marco */
  h += '<h3>Cupom na entrada<em>estado aos ' + TJ.etapas[1] + '</em></h3>';
  TJ.estados[0].forEach(function (s, o) {
    var v = n[0][o];
    h += '<div style="display:flex;justify-content:space-between;font-size:11px;margin-top:4px"><span style="color:' + CORTJ[s] + ';font-weight:700">' + s + '</span><span class="mu">' + N(v) + ' clientes</span></div><div class="pil4" style="margin:4px 0 2px">' +
      TJ.estados[1].map(function (d, j) { var q = tjFlux(0, o, j); return '<i style="width:' + (v ? q / v * 100 : 0).toFixed(1) + '%;background:' + CORTJ[d] + '" data-tip="<b>' + s + ' → ' + d + '</b><br>' + N(q) + ' clientes · ' + P(v ? q / v : 0) + '"></i>'; }).join('') + '</div>' +
      '<div style="display:flex;gap:10px;font-size:10px">' + TJ.estados[1].map(function (d, j) { return '<span><b class="num" style="color:' + CORTJ[d] + '">' + P(v ? tjFlux(0, o, j) / v : 0, 1) + '</b> <span class="mu">' + d + '</span></span>'; }).join('') + '</div>';
  });
  h += '<h3 style="margin-top:12px">Fotografia de cada marco<em>% dos novos</em></h3><table style="width:100%;font-size:10.5px;border-collapse:collapse"><tr><td></td>' + TJ.estados[1].map(function (d) { return '<td style="text-align:right;color:' + CORTJ[d] + ';font-weight:700;padding:2px 0">' + d + '</td>'; }).join('') + '</tr>';
  for (var e = 1; e <= u; e++) { var t = soma(n[e]); h += '<tr><td class="mu" style="padding:3px 0">' + TJ.etapas[e] + '</td>' + n[e].map(function (v) { return '<td class="num" style="text-align:right">' + P(v / t, 1) + '</td>'; }).join('') + '</tr>'; }
  return h + '</table>';
}
function tjFecho() {
  var n = tjNos(), t = tjTot(), u = n.length - 1, ina = TJ.estados[1].indexOf('Inativo'), fi = TJ.estados[1].indexOf('Fiel'), lei = [], cor = [], ala = [];
  lei.push('Dos ' + N(t) + ' novos, <b class="dn">' + P(n[1][ina] / t, 0) + ' já estão inativos aos ' + TJ.etapas[1] + '</b>; aos ' + TJ.etapas[u] + ' seguem ativos <b>' + P((t - n[u][ina]) / t, 0) + '</b>, e <b class="up">' + P(n[u][fi] / t, 1) + '</b> são Fiéis.');
  var cc = TJ.estados[0].map(function (s, o) { var v = n[0][o]; return {s: s, v: v, f: v ? tjFlux(0, o, fi) / v : 0, i: v ? tjFlux(0, o, ina) / v : 0}; });
  var a = cc[0], b = cc[1], m = a.f >= b.f ? a : b, o2 = m === a ? b : a;
  lei.push('<b>' + m.s + '</b> chega aos ' + TJ.etapas[1] + ' com mais Fiéis: <b>' + P(m.f, 1) + '</b> contra ' + P(o2.f, 1) + ' (' + o2.s.toLowerCase() + '); inativos: ' + P(m.i, 0) + ' contra ' + P(o2.i, 0) + '.');
  var iF = n[1][ina] ? tjFlux(1, ina, fi) / n[1][ina] : 0;
  cor.push('A perda acontece nos primeiros 90 dias: dos inativos aos ' + TJ.etapas[1] + ', só <b>' + P(iF, 1) + '</b> viram Fiéis aos ' + TJ.etapas[2] + '. A régua de 2ª compra (tela Novos) é a defesa.');
  if (a.f < b.f) cor.push('O cupom traz <b>' + P(a.v / t, 0) + '</b> das entradas, mas não segura mais que a entrada sem cupom: rever a oferta de boas-vindas para exigir uma 2ª visita.');
  var fF = n[u - 1][fi] ? tjFlux(u - 1, fi, fi) / n[u - 1][fi] : 0, vI = tjFlux(u - 1, ina, -1), vV = vI - tjFlux(u - 1, ina, ina);
  ala.push('Quem é Fiel aos ' + TJ.etapas[u - 1] + ' continua Fiel aos ' + TJ.etapas[u] + ' em <b class="up">' + P(fF, 0) + '</b> dos casos: depois de formado, o hábito segura.');
  ala.push('Inativo não é fim: <b>' + P(vI ? vV / vI : 0, 1) + '</b> dos inativos aos ' + TJ.etapas[u - 1] + ' voltam sozinhos até os ' + TJ.etapas[u] + '; com campanha, a volta cresce.');
  return fecho(lei, cor, ala, .35);
}
function matriz() {
  var m = [], i, j;
  for (i = 0; i < NN; i++) { m.push([]); for (j = 0; j < NN; j++) m[i].push(0); }
  D.tr.forEach(function (t) { if (S.tri === 'all' || +S.tri === t[0]) m[t[1]][t[2]] += t[3]; });
  return m;
}
function linha(m, o) { var t = soma(m[o]), f = m[o][o], s = 0, d = 0, x = 0; for (var j = 0; j < NN; j++) { if (j === o) continue; if (j >= NA) x += m[o][j]; else if (j < o) s += m[o][j]; else d += m[o][j]; } return {t: t, fica: f, sobe: s, desce: d, sai: x}; }
function resumo(m) { var r = {t: 0, fica: 0, sobe: 0, desce: 0, sai: 0}; for (var o = 0; o < NA; o++) { var l = linha(m, o); ['t', 'fica', 'sobe', 'desce', 'sai'].forEach(function (k) { r[k] += l[k]; }); } return r; }
function voltam(m) { var t = 0, v = 0; for (var o = NA; o < NN; o++) { t += soma(m[o]); for (var j = 0; j < NA; j++) v += m[o][j]; } return {t: t, v: v}; }
function quando() { return S.tri === 'all' ? D.tris.length + ' trimestres somados' : 'trimestre até ' + D.tris[+S.tri]; }
function hKps(m) {
  var r = resumo(m), vt = voltam(m);
  return [
    {l: 'Ativos acompanhados', v: r.t, f: 'N', s1: 'no início de cada trimestre', s2: quando(), tip: 'Clientes da base ativa no início do trimestre. Cada cliente conta uma vez por trimestre.'},
    {l: 'Ficam no segmento', v: r.fica / r.t, f: 'P', s1: N(r.fica) + ' clientes', s2: 'mesmo segmento 3 meses depois', tip: 'Clientes que terminaram o trimestre no mesmo segmento em que começaram.'},
    {l: 'Sobem', v: r.sobe / r.t, f: 'P', s1: N(r.sobe) + ' clientes', s2: 'para um segmento melhor', cor: '#4ADE80', tip: 'Foram para um segmento acima na ordem da régua (Campeões é o topo).'},
    {l: 'Descem', v: r.desce / r.t, f: 'P', s1: N(r.desce) + ' clientes', s2: 'ainda na base ativa', cor: '#FBBF24', tip: 'Foram para um segmento abaixo, mas continuam comprando dentro do último corte de recência.'},
    {l: 'Saem da base ativa', v: r.sai / r.t, f: 'P', s1: N(r.sai) + ' viram Recuperáveis ou Inativos', s2: 'voltam de fora: <b class="up">' + N(vt.v) + '</b> (' + P(vt.t ? vt.v / vt.t : 0, 1) + ')', neg: true, tip: 'Passaram de 90 dias sem comprar. Na linha de baixo, quem estava fora e voltou para a base ativa.'}
  ].map(kpi).join('');
}
function hMatriz(m) {
  var lx = 104, cw = 50, ch = 20.5, oy = 30, W = lx + NN * cw, g = '', i, j;
  for (j = 0; j < NN; j++) {
    var nm = CURTO[D.nomes[j]] || D.nomes[j];
    g += '<text x="' + (lx + j * cw + cw / 2) + '" y="' + (j % 2 ? 22 : 11) + '" text-anchor="middle" style="fill:' + (j >= NA ? '#A78BFA' : '#8FA3B8') + ';font-size:9px">' + nm + '</text>';
  }
  g += '<line x1="' + (lx + NA * cw) + '" x2="' + (lx + NA * cw) + '" y1="' + (oy - 3) + '" y2="' + (oy + NN * ch) + '" stroke="#A78BFA" stroke-opacity=".5" stroke-dasharray="3 3"/>';
  for (i = 0; i < NN; i++) {
    var y = oy + i * ch, t = soma(m[i]), on = i === S.ori;
    g += '<g class="lin" data-c="ori|' + i + '"><rect class="fd" x="0" y="' + y + '" width="' + W + '" height="' + ch + '" fill="' + (on ? 'rgba(138,212,255,.12)' : 'transparent') + '"/>' +
      '<rect x="0" y="' + (y + 6) + '" width="8" height="8" rx="2" fill="' + CORSEG[D.nomes[i]] + '"/>' +
      '<text x="13" y="' + (y + 13.5) + '"' + (on ? ' style="fill:#8AD4FF;font-weight:700"' : '') + '>' + D.nomes[i] + '</text>';
    for (j = 0; j < NN; j++) {
      var n = m[i][j], p = t ? n / t : 0, x = lx + j * cw;
      if (!n) continue;
      var a = Math.sqrt(p), cor = j === i ? '138,212,255' : j >= NA ? '167,139,250' : j < i ? '74,222,128' : '251,191,36';
      g += '<rect x="' + (x + 1.5) + '" y="' + (y + 1.5) + '" width="' + (cw - 3) + '" height="' + (ch - 3) + '" rx="3" fill="rgba(' + cor + ',' + (.1 + .78 * a).toFixed(2) + ')"' + (j === i ? ' stroke="#8AD4FF" stroke-width="1"' : '') +
        ' data-tip="<b>' + D.nomes[i] + ' → ' + D.nomes[j] + '</b><br>' + N(n) + ' de ' + N(t) + ' clientes: ' + P(p) + '"/>' +
        '<text x="' + (x + cw / 2) + '" y="' + (y + 13.5) + '" text-anchor="middle" pointer-events="none" style="fill:' + (a > .62 ? '#04121f' : '#C5D2E0') + '">' + (p >= .995 ? '100' : br(p * 100, 0)) + '</text>';
    }
    g += '</g>';
  }
  return '<h3>De (linha) → para (coluna)<em>% dos clientes da origem · ' + quando() + '</em><span class="lg" style="margin-left:auto"><span><i style="background:#8AD4FF"></i>fica</span><span><i style="background:#4ADE80"></i>sobe</span><span><i style="background:#FBBF24"></i>desce</span><span><i style="background:#A78BFA"></i>sai</span></span></h3>' +
    '<svg class="mx" width="' + W + '" height="' + (oy + NN * ch + 2) + '" style="display:block">' + g + '</svg>';
}
function hOrigem(m) {
  var o = S.ori, l = linha(m, o), t = l.t || 1, nome = D.nomes[o];
  var it = [];
  for (var j = 0; j < NN; j++) if (m[o][j]) it.push({n: (j === o ? '↺ ' : '') + D.nomes[j], v: m[o][j] / t, cor: CORSEG[D.nomes[j]], ex: P(m[o][j] / t, 0) + ' <span class="mu">' + N(m[o][j]) + '</span>', tip: '<b>' + nome + ' → ' + D.nomes[j] + '</b><br>' + N(m[o][j]) + ' clientes', on: j === o, c: 'ori|' + j});
  it.sort(function (a, b) { return b.v - a.v; });
  var fora = o >= NA, rot = fora ? ['Continua fora', 'Volta à base', '', ''] : ['Fica', 'Sobe', 'Desce', 'Sai da base'];
  var partes = [[l.fica, '#8AD4FF'], [l.sobe, '#4ADE80'], [l.desce, '#FBBF24'], [l.sai, '#A78BFA']];
  if (fora) { var vt = 0; for (j = 0; j < NA; j++) vt += m[o][j]; partes = [[t - vt, '#A78BFA'], [vt, '#4ADE80']]; }
  return '<h3><i style="width:10px;height:10px;border-radius:3px;background:' + CORSEG[nome] + ';display:inline-block"></i><span style="color:var(--txt);font-size:12px;letter-spacing:.4px">' + nome + '</span><b>' + N(l.t) + ' clientes na origem</b></h3>' +
    '<div class="pil4">' + partes.map(function (p) { return '<i style="width:' + (p[0] / t * 100).toFixed(1) + '%;background:' + p[1] + '"></i>'; }).join('') + '</div>' +
    '<div class="lg4">' + partes.map(function (p, k) { return '<div><span>' + rot[k] + '</span><b class="num" style="color:' + p[1] + '">' + P(p[0] / t, 0) + '</b></div>'; }).join('') + '</div>' +
    '<h3>Para onde vão<em>3 meses depois</em></h3>' + barrasH(it.slice(0, 9), {wn: 130, wv: 78, alt: 20, mx: 1});
}
function hFecho(m) {
  var r = resumo(m), lei = [], cor = [], ala = [], o = S.ori, l = linha(m, o), nome = D.nomes[o], i;
  lei.push('Em um trimestre, dos ' + N(r.t) + ' clientes ativos, <b>' + P(r.fica / r.t, 0) + ' ficam</b>, <b class="up">' + P(r.sobe / r.t, 0) + ' sobem</b>, <b class="wa">' + P(r.desce / r.t, 0) + ' descem</b> e <b class="dn">' + P(r.sai / r.t, 0) + ' saem da base</b>.');
  var dest = -1, dv = 0; for (i = 0; i < NN; i++) if (i !== o && m[o][i] > dv) { dv = m[o][i]; dest = i; }
  var vb = 0; for (i = 0; i < NA; i++) vb += m[o][i];
  if (l.t && o >= NA) lei.push('<b>' + nome + '</b>: <b class="up">' + P(vb / l.t, 0) + '</b> voltam à base ativa em 3 meses; o destino mais comum é <b>' + (dest >= 0 ? D.nomes[dest] : '—') + '</b> (' + P(dv / l.t, 0) + ').');
  else if (l.t) lei.push('<b>' + nome + '</b>: ' + P(l.fica / l.t, 0) + ' continuam no segmento; o destino mais comum é <b>' + (dest >= 0 ? D.nomes[dest] : '—') + '</b> (' + P(dv / l.t, 0) + ').');
  var pior = -1, pv = 0, melhor = -1, mv = 0;
  for (i = 0; i < NA; i++) { var li = linha(m, i); if (li.t < 30) continue; if (li.sai / li.t > pv) { pv = li.sai / li.t; pior = i; } if (i > 1 && li.sobe / li.t > mv) { mv = li.sobe / li.t; melhor = i; } }
  if (pior >= 0) cor.push('<b>' + D.nomes[pior] + '</b> é a maior porta de saída: ' + P(pv, 0) + ' deixam a base ativa em 3 meses.');
  if (o < NA && l.t && l.sai / l.t > .3 && o !== pior) cor.push('<b>' + nome + '</b> perde ' + P(l.sai / l.t, 0) + ' para fora da base no trimestre: agir antes dos 90 dias sem compra.');
  var vt = voltam(m); cor.push('De quem está fora, só <b>' + P(vt.t ? vt.v / vt.t : 0, 1) + '</b> volta por conta própria a cada trimestre.');
  if (melhor >= 0) ala.push('<b>' + D.nomes[melhor] + '</b> é quem mais sobe: ' + P(mv, 0) + ' vão para um segmento melhor no trimestre. Incentivo certo acelera essa subida.');
  ala.push('Estas probabilidades movem a <b>previsão da carteira</b> (cadeia de Markov trimestral, tela Previsão).');
  return fecho(lei, cor, ala, .35);
}
PAG.mig = {
  titulo: 'Migração entre segmentos',
  sub: 'para onde cada segmento vai em 3 meses',
  controles: function () { return seg([['mat', 'Matriz'], ['traj', 'Trajetória']], S.vista, 'vista') + (S.vista === 'traj' ? '' : seg([['all', 'Todos']].concat(D.tris.map(function (p, i) { return [String(i), 'até ' + p]; })), S.tri, 'tri')); },
  rodape: function () { if (S.vista === 'traj') return 'Trajetória: ' + N(tjTot()) + ' novos com 12 meses de observação' + (S.no ? ' · nó: ' + tjNome(+S.no.split('-')[0], +S.no.split('-')[1]) + ' aos ' + TJ.etapas[+S.no.split('-')[0]] : ''); return 'Origem selecionada: ' + D.nomes[S.ori] + ' · ' + quando(); },
  render: function (el) {
    if (S.vista === 'traj') {
      el.innerHTML = '<div class="kps" style="grid-template-columns:repeat(5,1fr);height:94px">' + tjKps() + '</div>' +
        '<div class="mgg"><div class="vidro entra" style="animation-delay:.1s"><h3>Trajetória dos novos<em>entrada → 3, 6 e 12 meses · largura = clientes · clique num nó</em><span class="lg" style="margin-left:auto"><span><i style="background:#4ADE80"></i>Fiel</span><span><i style="background:#8AD4FF"></i>Recorrente</span><span><i style="background:#5F7388"></i>Inativo</span></span></h3>' + tjSankey(750, 318) + '</div>' +
        '<div class="vidro entra" style="animation-delay:.15s">' + tjLado() + '</div></div>' +
        '<div style="margin-top:10px">' + tjFecho() + '</div>';
      return;
    }
    var m = matriz();
    el.innerHTML = '<div class="kps" style="grid-template-columns:repeat(5,1fr);height:94px">' + hKps(m) + '</div>' +
      '<div class="mgg"><div class="vidro entra" style="animation-delay:.1s">' + hMatriz(m) + '</div>' +
      '<div class="vidro entra" style="animation-delay:.15s">' + hOrigem(m) + '</div></div>' +
      '<div style="margin-top:10px">' + hFecho(m) + '</div>';
  },
  clique: function (a, v) {
    if (a === 'tri') S.tri = v; else if (a === 'ori') S.ori = +v; else if (a === 'vista') S.vista = v; else if (a === 'no') S.no = S.no === v ? '' : v; else return;
    desenhar(true);
  },
  ajuda: {
    intro: 'O segmento de cada cliente é calculado no fim de um trimestre e de novo três meses depois. A matriz mostra, para cada segmento de origem, a parte dos clientes que foi para cada destino.',
    itens: [
      ['Origem e destino', 'Segmento no início e no fim do trimestre.', 'RFV na data de posição e na posição três meses antes, com a mesma régua', 'Mostra o caminho natural dos clientes sem nenhuma ação.'],
      ['% da origem', 'Parte dos clientes da linha que terminou na coluna.', 'clientes origem → destino ÷ clientes da origem; cada linha soma 100%', 'A diagonal é quem fica; à esquerda, quem sobe; à direita, quem desce ou sai.'],
      ['Sobe e desce', 'Mudança na ordem da régua: Campeões no topo, Perdidos na base ativa mais baixa.', 'destino com ordem menor = sobe; maior e ainda ativo = desce; Recuperáveis ou Inativos = sai', 'Resume a saúde da carteira em três números.'],
      ['Voltam de fora', 'Clientes Recuperáveis ou Inativos que voltaram à base ativa no trimestre.', 'origem fora da base ativa, destino em um dos 11 segmentos ativos', 'Mostra quanto a recuperação acontece sem campanha.'],
      ['Trajetória dos novos', 'Para onde vão os clientes novos: entrada com ou sem cupom e estado aos 3, 6 e 12 meses da primeira compra.', 'novos com 12 meses de observação; em cada marco: Fiel = comprou nos últimos 90 dias e tem 5+ dias com compra; Recorrente = comprou nos últimos 90 dias; Inativo = mais de 90 dias sem comprar', 'Mostra quando a base de novos se perde e se o cupom de entrada retém mais.'],
      ['Uso na previsão', 'A matriz é a cadeia de Markov da previsão da carteira.', 'base ativa daqui a 3 meses = clientes de hoje × matriz + entradas novas', 'Liga o diagnóstico de hoje à projeção de 3 a 12 meses.']
    ],
    uso: ['No topo, alterne entre a matriz de migração e a trajetória dos novos.', 'Na trajetória, clique num nó para destacar as fitas que entram e saem dele.', 'Escolha um trimestre ou a soma dos quatro no topo.', 'Clique numa linha da matriz ou numa barra para ver a origem.', 'Passe o mouse nas células para ver os clientes.'],
    lim: ['Na trajetória, as fitas ligam um marco ao seguinte: não seguem o caminho completo de cada cliente.', 'A ordem da régua é uma escolha do negócio: Novos clientes acima de Promissores, por exemplo.', 'Quatro trimestres: a soma dá mais estabilidade que um trimestre só.']
  }
};
