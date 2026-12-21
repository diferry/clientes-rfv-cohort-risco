/* Simulador de campanhas: retencao e recuperacao por segmento, com premissas ajustaveis.
   D.seg: [nome, tipo, clientes hoje, chance natural, minima, maxima, ticket, valor piso, valor teto, observacoes, entradas por mes, acao sugerida].
   D.par: premissas padrao de config/negocio.toml. A conta e a mesma de clientes.campanhas.simular (Python). */
css('.cpg{display:grid;grid-template-columns:262px 1fr 380px;gap:10px;height:366px;margin-top:10px}' +
  '.cpg .vidro{padding:11px 13px}.cpg h3{margin-bottom:8px}' +
  'table.t.cpt td{padding:2px 6px;font-size:11px;line-height:17px}table.t.cpt th{padding:0 6px 5px}' +
  'table.t.cpt tr.fora td{opacity:.38}table.t.cpt td i{display:inline-block;width:11px;height:11px;border-radius:3px;border:1px solid var(--bor);margin-right:7px;vertical-align:-1px}' +
  'table.t.cpt tr.den td i{background:linear-gradient(135deg,var(--acc),var(--acc2));border-color:var(--acc)}' +
  '.fxl span{flex:1}.fxl b{white-space:nowrap;margin-left:8px}.rodape span:first-child{max-width:560px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}' +
  '.tst{display:grid;grid-template-columns:repeat(3,1fr);gap:6px;margin-top:6px}.tst div{padding:6px 8px;border-radius:10px;background:rgba(14,31,51,.7);border:1px solid var(--bor)}' +
  '.tst div.on{border-color:rgba(138,212,255,.55);box-shadow:0 0 12px rgba(138,212,255,.15)}.tst b{display:block;font-size:14px}.tst span{display:block;font-size:9.5px;color:var(--mut)}');
var PUB = {rec: 'Recuperação', ativa: 'Base ativa', todos: 'Todos', esc: 'Escolhidos'};
S.pub = hp('pub') || 'rec';
S.valor = hp('valor') || 'piso';
S.up = hn('up', D.par.up_cupom);
S.desc = hn('desc', D.par.desconto * 100);
S.custo = D.par.custo;
S.margem = D.par.margem * 100;
S.esc = null;
FX.up = {min: 0, max: 20, passo: .5, rot: 'Uplift (volta a mais)', f: function (v) { return '+' + br(v, 1) + ' p.p.'; }};
FX.desc = {min: 0, max: 30, passo: 5, rot: 'Cupom (desconto)', f: function (v) { return v ? br(v, 0) + '%' : 'sem cupom'; }};
FX.custo = {min: 0, max: 2, passo: .05, rot: 'Contato (por cliente)', f: function (v) { return R2(v); }};
FX.margem = {min: 10, max: 60, passo: 5, rot: 'Margem', f: function (v) { return br(v, 0) + '%'; }};
function noPublico(i) {
  var t = D.seg[i][1];
  return S.pub === 'rec' ? t === 'recuperação' : S.pub === 'ativa' ? t === 'retenção' : S.pub === 'esc' ? !!S.esc[i] : true;
}
function publico() { var a = []; for (var i = 0; i < D.seg.length; i++) if (noPublico(i)) a.push(i); return a; }
/* conta de um segmento com o uplift up (p.p.) */
function umSeg(i, up) {
  var x = D.seg[i], n = x[2], cn = x[3], V = S.valor === 'piso' ? x[7] : x[8], u = Math.min(up / 100, 1 - cn), d = S.desc / 100 * x[6], m = S.margem / 100, c = S.custo;
  var r = {i: i, n: n, nat: n * cn, mais: n * u, cc: n * c, cup: n * (cn + u) * d, ja: n * cn * d};
  r.marg = r.mais * V * m; r.res = r.marg - r.cc - r.cup;
  var den = V * m - d; r.eq = den > 0 ? 100 * (c + d * cn) / den : null;
  return r;
}
function conta(ix, up) {
  var t = {n: 0, nat: 0, mais: 0, cc: 0, cup: 0, ja: 0, marg: 0, res: 0, seg: []};
  ix.forEach(function (i) { var r = umSeg(i, up); t.seg.push(r); ['n', 'nat', 'mais', 'cc', 'cup', 'ja', 'marg', 'res'].forEach(function (k) { t[k] += r[k]; }); });
  return t;
}
/* uplift em que o resultado do publico zera (varredura de 0,1 em 0,1 p.p.); null quando nao se paga ate 30 p.p. */
function equilibrioPublico(ix) {
  var ant = conta(ix, 0).res; if (ant >= 0) return 0;
  for (var u = .1; u <= 30.001; u += .1) { var r = conta(ix, u).res; if (r >= 0) return u - .1 + .1 * (-ant) / (r - ant); ant = r; }
  return null;
}
/* clientes no teste (campanha + controle, metade cada) para detectar up p.p. sobre a chance p1: bilateral, 95% de confianca, 80% de poder */
function tamTeste(p1, up) {
  var p2 = Math.min(p1 + up / 100, .999), pb = (p1 + p2) / 2, za = 1.959964, zb = 0.841621;
  if (p2 <= p1) return null;
  var nc = Math.pow(za * Math.sqrt(pb * (1 - pb) * 2) + zb * Math.sqrt(p1 * (1 - p1) + p2 * (1 - p2)), 2) / Math.pow(p2 - p1, 2);
  return Math.ceil(nc * 2);
}
function oferta() { return S.desc > 0 ? 'contato + cupom de ' + br(S.desc, 0) + '%' : 'só contato'; }
function pp1(v) { return br(v, 1) + ' p.p.'; }
function hOfe() {
  var at = S.desc === 0 && S.up === D.par.up_contato ? 'contato' : S.desc === D.par.desconto * 100 && S.up === D.par.up_cupom ? 'cupom' : '';
  return seg([['contato', 'Só contato'], ['cupom', 'Contato + cupom']], at, 'of');
}
function hKps(t, eq) {
  var nomes = t.seg.length;
  return [
    {l: 'Público', v: t.n, f: 'N', s1: nomes + (nomes === 1 ? ' segmento' : ' segmentos'), s2: 'voltariam sozinhos: <b class="ac">' + P(t.n ? t.nat / t.n : 0) + '</b>', tip: 'Clientes de hoje nos segmentos escolhidos e a chance de voltarem em 90 dias sem campanha.'},
    {l: 'Voltas a mais', v: t.mais, f: 'N', s1: 'além de ' + N(t.nat) + ' naturais', s2: 'uplift de ' + pp1(S.up), tip: 'Clientes que voltam por causa da campanha: público × uplift.'},
    {l: 'Margem a mais', v: t.marg, f: 'R', s1: 'volta vale ' + (S.valor === 'piso' ? '1 compra' : '12 meses'), s2: 'margem de ' + br(S.margem, 0) + '%', tip: 'Voltas a mais × valor de uma volta × margem.'},
    {l: 'Custo', v: t.cc + t.cup, f: 'R', s1: 'contato ' + R(t.cc) + ' · cupom ' + R(t.cup), s2: t.cup > 0 ? '<b class="wa">' + P(t.ja / t.cup, 0) + '</b> do cupom a quem já voltaria' : 'sem cupom', neg: t.cup > t.marg, tip: 'O cupom é pago por todos que compram com ele, inclusive quem voltaria sozinho.'},
    {l: 'Resultado', v: t.res, f: 'R', cor: t.res >= 0 ? '#4ADE80' : '#F87171', neg: t.res < 0, s1: eq === null ? '<b class="dn">não se paga até 30 p.p.</b>' : 'se paga com <b class="ac">+' + pp1(eq) + '</b>', s2: 'premissa: +' + pp1(S.up), tip: 'Margem a mais − custo do contato − custo do cupom.'}
  ].map(kpi).join('');
}
function hTab(t) {
  var por = {}; t.seg.forEach(function (r) { por[r.i] = r; });
  var h = '<table class="t cpt"><tr><th>Segmento</th><th>Clientes</th><th>Volta natural</th><th>Voltas a mais</th><th>Resultado</th><th>Se paga com</th></tr>';
  D.seg.forEach(function (x, i) {
    var r = por[i] || umSeg(i, S.up), den = !!por[i];
    h += '<tr data-c="tog|' + i + '" class="' + (den ? 'den' : 'fora') + '" data-tip="<b>' + x[0] + '</b><br><span class=tw>' + (D.perfis[x[0]] ? D.perfis[x[0]][0] + '<br><b>Campanha:</b> ' + D.perfis[x[0]][3] + ' ' + D.perfis[x[0]][4] + '<br><b>Canal:</b> ' + D.perfis[x[0]][5] : x[11]) + '<br><br>Volta natural entre ' + P(x[4], 0) + ' e ' + P(x[5], 0) + ' nas posições observadas (' + N(x[9]) + ' observações). Ticket ' + R2(x[6]) + '; uma volta vale de ' + R(x[7]) + ' a ' + R(x[8]) + ' em 12 meses.</span>">' +
      '<td><i></i>' + x[0] + '</td><td>' + N(x[2]) + '</td><td>' + P(x[3], 0) + '</td><td>' + N(r.mais) + '</td>' +
      '<td class="' + (r.res >= 0 ? 'up' : 'dn') + '">' + RF(r.res) + '</td><td>' + (r.eq === null ? '<span class="dn">não se paga</span>' : r.eq > 30 ? '<span class="mu">acima de 30</span>' : '+' + pp1(r.eq)) + '</td></tr>';
  });
  return h + '<tr class="st"><td>' + PUB[S.pub] + '</td><td>' + N(t.n) + '</td><td>' + P(t.n ? t.nat / t.n : 0, 0) + '</td><td>' + N(t.mais) + '</td><td class="' + (t.res >= 0 ? 'up' : 'dn') + '">' + RF(t.res) + '</td><td></td></tr></table>';
}
function hCur(ix) {
  var us = [], res = [], mg = [], cu = [], rot = [], tips = [], mn = 0;
  for (var k = 0; k <= 40; k++) {
    var u = k / 2, t = conta(ix, u);
    us.push(u); res.push(t.res); mg.push(t.marg); cu.push(t.cc + t.cup); rot.push(br(u, 0) + ' p.p.'); tips.push('uplift +' + pp1(u));
    mn = Math.min(mn, t.res);
  }
  var mx = Math.max(Math.max.apply(null, mg), Math.max.apply(null, cu), Math.max.apply(null, res)), passo = teto((mx - mn) / 4), base = Math.floor(mn / passo) * passo;
  if (base + 4 * passo < mx) passo = teto((mx - base) / 4);
  return '<h3>Resultado × uplift<span class="lg" style="margin-left:auto;gap:9px"><span><i class="ln" style="background:#4ADE80"></i>margem</span><span><i class="ln" style="background:#F87171"></i>custo</span><span><i style="background:#8AD4FF"></i>resultado</span></span></h3>' +
    linhas({w: 352, h: 176, rot: rot, rotTip: tips, cada: 10, f: 'R', mk: Math.round(S.up * 2), min: base, max: base + 4 * passo, ref: {v: 0, rot: 'zero', cor: '#8FA3B8'},
      s: [{n: 'Margem a mais', v: mg, cor: '#4ADE80', fino: true}, {n: 'Custo', v: cu, cor: '#F87171', fino: true, tr: true}, {n: 'Resultado', v: res, cor: '#8AD4FF', area: true}]});
}
function hTst(t) {
  var p1 = t.n ? t.nat / t.n : 0, flu = 0;
  t.seg.forEach(function (r) { flu += D.seg[r.i][10] || 0; });
  var ops = [2, 5, 10]; if (ops.indexOf(S.up) < 0 && S.up > 0) ops = [2, S.up, 10].sort(function (a, b) { return a - b; });
  return '<h3 style="margin-top:10px">Teste A/B antes de escalar<em>95% conf. · 80% poder</em></h3><div class="tst">' + ops.map(function (u) {
    var n = tamTeste(p1, u), ok = n !== null && n <= t.n;
    return '<div class="' + (u === S.up ? 'on' : '') + '"><span>medir +' + pp1(u) + '</span><b class="num ' + (ok ? 'up' : 'wa') + '">' + (n === null ? '—' : N(n)) + '</b><span>' + (n === null ? '' : ok ? 'cabe no público de hoje' : flu ? br(n / flu, 1) + ' meses de entradas' : 'maior que o público') + '</span></div>';
  }).join('') + '</div>';
}
function hFecho(t, eq) {
  var lei = [], cor = [], ala = [], pior = null, melhor = null;
  t.seg.forEach(function (r) { if (!pior || r.res < pior.res) pior = r; if (!melhor || r.res > melhor.res) melhor = r; });
  lei.push('Com <b>' + oferta() + '</b> para <b>' + N(t.n) + ' clientes</b>, voltam <b>' + N(t.mais) + '</b> além dos ' + N(t.nat) + ' que voltariam sozinhos, e a campanha ' + (t.res >= 0 ? 'deixa <b class="up">' + R(t.res) + '</b>' : 'perde <b class="dn">' + R(-t.res) + '</b>') + ' de margem.');
  lei.push(t.cup > 0 ? '<b>' + P(t.ja / t.cup, 0) + '</b> do cupom vai para quem já voltaria: é o custo escondido do desconto.' : 'Sem cupom, o custo é só o contato: ' + R(t.cc) + ' no público todo.');
  if (eq === null) cor.push('Com esse desconto, cada volta custa mais do que a margem que traz: <b>reduzir o cupom ou trocar por contato</b>.');
  else if (eq > S.up) cor.push('Para se pagar, o público precisa de <b>+' + pp1(eq) + '</b> de volta; a premissa é +' + pp1(S.up));
  if (pior && pior.res < 0 && t.seg.length > 1) cor.push('Tirar <b>' + D.seg[pior.i][0] + '</b> do público: sozinho, perde ' + R(-pior.res) + '.');
  if (!cor.length) cor.push('O uplift de +' + pp1(S.up) + ' ainda é premissa: <b>medir antes de escalar</b>; abaixo de +' + pp1(eq || 0) + ' a conta vira.');
  if (melhor && melhor.res > 0) ala.push('<b>' + D.seg[melhor.i][0] + '</b> é onde a campanha rende mais: ' + R(melhor.res) + ' com ' + N(melhor.n) + ' clientes.');
  var nt = tamTeste(t.n ? t.nat / t.n : 0, S.up);
  if (nt) ala.push('Medir +' + pp1(S.up) + ' pede <b>' + N(nt) + ' clientes</b> no teste, metade sem campanha: ' + (nt <= t.n ? 'o público de hoje basta.' : 'mais que o público de hoje; juntar as entradas dos próximos meses.'));
  return fecho(lei, cor, ala, .35);
}
/* Matriz de valor (estilo BCG): frequencia x ticket medio dos ativos com 2 compras ou mais, quadrantes pela mediana.
   D.bcg: {mf, mt: medianas, pontos: [frequencia (dias com compra em 12 meses), ticket, valor 12 meses, indice em D.seg, indice do quadrante],
   quad: [nome, regra, quem, campanha, clientes, valor 12 meses]}. Ordem dos quadrantes: Estrelas, Habituais, Ocasionais de valor, Esporadicos. */
css('.bcg{display:grid;grid-template-columns:1fr 380px;gap:10px;height:366px;margin-top:10px}.bcg .vidro{padding:11px 13px}.bcg h3{margin-bottom:6px}' +
  '.bcp g.qz{cursor:pointer}.bcp circle{cursor:pointer}' +
  '.bqr{display:grid;grid-template-columns:10px 1fr auto;gap:2px 8px;align-items:center;padding:6px 9px;border-radius:10px;border:1px solid var(--bor);background:rgba(14,31,51,.55);margin-bottom:6px;cursor:pointer}' +
  '.bqr:hover{border-color:rgba(138,212,255,.45)}.bqr i{width:10px;height:10px;border-radius:3px}.bqr b{font-size:12px}.bqr em{font-style:normal;font-size:11px;white-space:nowrap}.bqr span{font-size:10px;color:var(--mut);grid-column:2/4;line-height:1.35}' +
  '.bqd{margin:0}.bqd dt{font-size:9.5px;letter-spacing:1px;text-transform:uppercase;color:var(--mut);margin-top:7px}.bqd dd{margin:2px 0 0;font-size:11.5px;line-height:1.4}' +
  '.bqn{display:grid;grid-template-columns:repeat(4,1fr);gap:6px;margin-top:8px}.bqn div{padding:5px 7px;border-radius:9px;background:rgba(14,31,51,.7);border:1px solid var(--bor)}.bqn b{display:block;font-size:13px}.bqn span{display:block;font-size:9px;color:var(--mut)}' +
  '.kps .kp.apaga{opacity:.42}.kps .kp[data-c]{cursor:pointer}');
var QCOR = ['#4ADE80', '#8AD4FF', '#FBBF24', '#94A3B8'];
S.vis = hp('vis') === 'mat' ? 'mat' : 'sim';
S.qd = hp('qd') === '' ? -1 : +hp('qd');
function aspas(s) { return String(s).split('"').join('&quot;'); }
function mil(v) { return 'R$ ' + br(v / 1e3, 0) + ' mil'; }
function bcgTot() { var t = {n: 0, v: 0}; D.bcg.quad.forEach(function (q) { t.n += q[4]; t.v += q[5]; }); return t; }
/* eixo logaritmico: frequencia de 2 a 107 dias e ticket de R$ 19 a R$ 175 ficam legiveis sem a cauda esmagar a nuvem */
function escLog(a, b, p0, p1) { var la = Math.log(a), lb = Math.log(b); return function (v) { return p0 + (Math.log(v) - la) / (lb - la) * (p1 - p0); }; }
function hMatriz(W, H) {
  var B = D.bcg, pl = 46, pr = 10, pt = 6, pb = 30, x0 = pl, x1 = W - pr, y0 = pt, y1 = H - pb, g = '', i;
  var fs = B.pontos.map(function (p) { return p[0]; }), ts = B.pontos.map(function (p) { return p[1]; }), vs = B.pontos.map(function (p) { return p[2]; });
  var fmax = Math.max.apply(null, fs), tmin = Math.min.apply(null, ts), tmax = Math.max.apply(null, ts), vmax = Math.max.apply(null, vs);
  var X = escLog(1.75, fmax * 1.12, x0, x1), Y = escLog(tmin * .92, tmax * 1.08, y1, y0), mx = X(B.mf) - 4, my = Y(B.mt), sel = S.qd;
  /* quadrantes tingidos e clicaveis: 0 Estrelas (direita alto), 1 Habituais (direita baixo), 2 Ocasionais de valor (esquerda alto), 3 Esporadicos */
  var caixa = [[mx, y0, x1 - mx, my - y0], [mx, my, x1 - mx, y1 - my], [x0, y0, mx - x0, my - y0], [x0, my, mx - x0, y1 - my]];
  caixa.forEach(function (c, q) {
    g += '<g class="qz" data-c="qd|' + q + '"><rect x="' + c[0].toFixed(1) + '" y="' + c[1].toFixed(1) + '" width="' + c[2].toFixed(1) + '" height="' + c[3].toFixed(1) + '" fill="' + QCOR[q] + '" opacity="' + (sel === q ? .16 : sel >= 0 ? .03 : .075) + '"/></g>';
  });
  /* grade */
  [2, 3, 5, 10, 20, 50, 100].forEach(function (v) { if (v > fmax * 1.12) return; var x = X(v).toFixed(1); g += '<line x1="' + x + '" y1="' + y0 + '" x2="' + x + '" y2="' + y1 + '" stroke="#1D3450" stroke-width="1" opacity=".7"/><text x="' + x + '" y="' + (y1 + 13) + '" text-anchor="middle" fill="#5F7388" font-size="9.5">' + v + '</text>'; });
  [20, 30, 40, 60, 100, 150].forEach(function (v) { if (v < tmin * .92 || v > tmax * 1.08) return; var y = Y(v).toFixed(1); g += '<line x1="' + x0 + '" y1="' + y + '" x2="' + x1 + '" y2="' + y + '" stroke="#1D3450" stroke-width="1" opacity=".7"/><text x="' + (x0 - 5) + '" y="' + (+y + 3) + '" text-anchor="end" fill="#5F7388" font-size="9.5">' + v + '</text>'; });
  /* bolhas: as maiores atras; desvio fixo para a direita (a frequencia e inteira e viraria coluna); a mediana fica logo antes da coluna dela */
  var ord = B.pontos.map(function (p, k) { return k; }).sort(function (a, b) { return B.pontos[b][2] - B.pontos[a][2]; });
  ord.forEach(function (k) {
    var p = B.pontos[k], q = p[4], j = ((k * 9301 + 49297) % 233280) / 233280, larg = Math.min(14, (X(p[0] + 1) - X(p[0])) * .75);
    var cx = X(p[0]) + j * larg, cy = Y(p[1]), r = 1.8 + Math.sqrt(p[2] / vmax) * 11, fora = sel >= 0 && q !== sel;
    var dica = '<b>' + D.seg[p[3]][0] + '</b> · <span style=color:' + QCOR[q] + '>' + B.quad[q][0] + '</span><br>' + p[0] + ' dias com compra · ticket ' + R2(p[1]) + '<br>' + RF(p[2]) + ' em 12 meses';
    g += '<circle cx="' + cx.toFixed(1) + '" cy="' + cy.toFixed(1) + '" r="' + r.toFixed(1) + '" fill="' + QCOR[q] + '" fill-opacity="' + (fora ? .07 : .5) + '" stroke="' + QCOR[q] + '" stroke-opacity="' + (fora ? .15 : .9) + '" stroke-width=".8" data-c="qd|' + q + '" data-tip="' + aspas(dica) + '"/>';
  });
  /* medianas */
  var ct = 'style="paint-order:stroke;stroke:#06101d;stroke-width:3px"';
  g += '<line x1="' + mx.toFixed(1) + '" y1="' + y0 + '" x2="' + mx.toFixed(1) + '" y2="' + y1 + '" stroke="#C9D7E6" stroke-width="1.2" stroke-dasharray="5 4" opacity=".75"/>' +
    '<line x1="' + x0 + '" y1="' + my.toFixed(1) + '" x2="' + x1 + '" y2="' + my.toFixed(1) + '" stroke="#C9D7E6" stroke-width="1.2" stroke-dasharray="5 4" opacity=".75"/>' +
    '<text x="' + (mx + 4).toFixed(1) + '" y="' + (y1 - 5) + '" fill="#C9D7E6" font-size="9" ' + ct + '>mediana ' + br(B.mf, 0) + ' dias</text>' +
    '<text x="' + (x1 - 4) + '" y="' + (my - 5).toFixed(1) + '" text-anchor="end" fill="#C9D7E6" font-size="9" ' + ct + '>mediana ' + R2(B.mt) + '</text>';
  /* rotulos dos quadrantes */
  var rq = function (x, y, a, q) { return '<text x="' + x.toFixed(1) + '" y="' + y.toFixed(1) + '" text-anchor="' + a + '" fill="' + QCOR[q] + '" font-size="10" font-weight="700" letter-spacing="1" ' + ct.replace('3px', '4px') + '>' + B.quad[q][0].toUpperCase() + ' · ' + B.quad[q][4] + '</text>'; };
  g += rq(x1 - 8, y0 + 14, 'end', 0) + rq(x1 - 8, y1 - 18, 'end', 1) + rq(x0 + 8, y0 + 14, 'start', 2) + rq(x0 + 8, y1 - 18, 'start', 3);
  g += '<text x="' + ((x0 + x1) / 2) + '" y="' + (H - 2) + '" text-anchor="middle" fill="#9FB3C8" font-size="9.5" letter-spacing=".8">FREQUÊNCIA · DIAS COM COMPRA EM 12 MESES (escala log)</text>' +
    '<text transform="translate(10 ' + ((y0 + y1) / 2) + ') rotate(-90)" text-anchor="middle" fill="#9FB3C8" font-size="9.5" letter-spacing=".8">TICKET MÉDIO (R$, escala log)</text>';
  return '<svg class="bcp" width="' + W + '" height="' + H + '" style="display:block;overflow:visible">' + g + '</svg>';
}
function hQkps() {
  var t = bcgTot();
  return D.bcg.quad.map(function (q, i) {
    var h = kpi({l: q[0], v: q[5], f: 'R', cor: QCOR[i], s1: '<b>' + N(q[4]) + '</b> clientes · ' + P(t.n ? q[4] / t.n : 0, 0) + ' da matriz', s2: '<b style="color:' + QCOR[i] + '">' + P(t.v ? q[5] / t.v : 0, 0) + '</b> do valor · ' + RF(q[4] ? q[5] / q[4] : 0) + ' por cliente', tip: q[1] + '. ' + q[2]}, i);
    return h.replace('<div class="kp entra"', '<div class="kp entra' + (S.qd >= 0 && S.qd !== i ? ' apaga' : '') + '" data-c="qd|' + i + '"');
  }).join('');
}
/* cartao da direita: os quatro quadrantes, ou o escolhido com quem sao, campanha e numeros */
function hQuem() {
  var B = D.bcg, t = bcgTot(), h = '<h3>Quem atacar e como<em>' + (S.qd >= 0 ? '<span data-c="qd|-1" style="cursor:pointer;color:var(--acc)">ver os quatro ×</span>' : 'clique num quadrante') + '</em></h3>';
  if (S.qd < 0) {
    return h + B.quad.map(function (q, i) {
      return '<div class="bqr" data-c="qd|' + i + '"><i style="background:' + QCOR[i] + '"></i><b>' + q[0] + '</b><em><b style="color:' + QCOR[i] + ';font-size:11px">' + P(t.v ? q[5] / t.v : 0, 0) + '</b> · ' + N(q[4]) + ' cl.</em><span>' + q[3] + '</span></div>';
    }).join('');
  }
  var q = B.quad[S.qd], sf = 0, sv = 0, n = 0, mix = {};
  B.pontos.forEach(function (p) { if (p[4] !== S.qd) return; n++; sf += p[0]; sv += p[2]; mix[p[3]] = (mix[p[3]] || 0) + 1; });
  var top = Object.keys(mix).sort(function (a, b) { return mix[b] - mix[a]; }).slice(0, 3).map(function (k) { return D.seg[k][0] + ' <b>' + mix[k] + '</b>'; }).join(' · ');
  return h + '<div style="display:flex;align-items:center;gap:8px"><i style="width:12px;height:12px;border-radius:3px;background:' + QCOR[S.qd] + '"></i><b style="font-size:14px;color:' + QCOR[S.qd] + '">' + q[0] + '</b><span class="mu" style="font-size:10.5px">' + q[1] + '</span></div>' +
    '<div class="bqn"><div><b>' + N(q[4]) + '</b><span>clientes</span></div><div><b>' + mil(q[5]) + '</b><span>em 12 meses</span></div><div><b>' + P(t.v ? q[5] / t.v : 0, 0) + '</b><span>do valor</span></div><div><b>' + br(n ? sf / n : 0, 1) + '</b><span>dias/cliente</span></div></div>' +
    '<dl class="bqd"><dt>Quem são</dt><dd>' + q[2] + '</dd><dt>Campanha</dt><dd>' + q[3] + '</dd><dt>Segmentos RFV mais presentes</dt><dd>' + top + '</dd></dl>';
}
function hQfecho() {
  var B = D.bcg, t = bcgTot(), Q = B.quad, lei = [], cor = [], ala = [], gap = 0, uma = 0;
  B.pontos.forEach(function (p) { if (p[4] === 1) gap += (B.mt - p[1]) * p[0]; if (p[4] === 2) uma += p[1]; });
  if (S.qd >= 0) lei.push('<b>' + Q[S.qd][0] + '</b>: ' + N(Q[S.qd][4]) + ' clientes e ' + mil(Q[S.qd][5]) + ' em 12 meses (' + P(t.v ? Q[S.qd][5] / t.v : 0, 0) + ' do valor da matriz).');
  lei.push('As <b>Estrelas</b> são <b>' + N(Q[0][4]) + ' clientes</b> (' + P(t.n ? Q[0][4] / t.n : 0, 0) + ' da matriz) e fazem <b>' + mil(Q[0][5]) + '</b> de ' + mil(t.v) + ' em 12 meses: proteger, sem desconto.');
  if (S.qd < 0) lei.push('O centro é a mediana dos ' + N(t.n) + ' ativos com 2 compras ou mais: ' + br(B.mf, 0) + ' dias com compra e ticket de ' + R2(B.mt) + '.');
  cor.push('Os <b>Habituais</b> (' + N(Q[1][4]) + ') vêm sempre, mas gastam pouco: levar o ticket deles até a mediana renderia <b>' + R(gap) + '</b> no ano, no ritmo atual.');
  cor.push('Os <b>Esporádicos</b> são ' + N(Q[3][4]) + ' clientes com só ' + P(t.v ? Q[3][5] / t.v : 0, 0) + ' do valor: régua automática, sem cupom.');
  ala.push('Uma compra a mais de cada <b>Ocasional de valor</b> (' + N(Q[2][4]) + ') soma <b>' + R(uma) + '</b>: lembrete no intervalo típico de compra.');
  ala.push('Quem sobe de Habitual para Estrela leva o valor por cliente de ' + RF(Q[1][4] ? Q[1][5] / Q[1][4] : 0) + ' para ' + RF(Q[0][4] ? Q[0][5] / Q[0][4] : 0) + ' no ano.');
  return fecho(lei, cor, ala, .35);
}
function renderMatriz(el) {
  el.innerHTML = '<div class="kps" style="grid-template-columns:repeat(4,1fr);height:94px">' + hQkps() + '</div>' +
    '<div class="bcg"><div class="vidro entra" style="animation-delay:.1s;padding:10px 12px 6px"><h3>Matriz de valor<em>frequência × ticket médio · bolha = valor em 12 meses · ativos com 2 compras ou mais</em></h3>' + hMatriz(808, 326) + '</div>' +
    '<div class="vidro entra rol" style="animation-delay:.18s">' + hQuem() + '</div></div>' +
    '<div style="margin-top:10px">' + hQfecho() + '</div>';
}
PAG.camp = {
  titulo: 'Simulador de campanhas',
  sub: 'quando a campanha se paga',
  controles: function () {
    var v = seg([['sim', 'Simulador'], ['mat', 'Matriz']], S.vis, 'vis');
    return S.vis === 'mat' ? v : v + seg([['rec', 'Recuperação'], ['ativa', 'Base ativa'], ['todos', 'Todos'], ['esc', 'Escolhidos']], S.pub, 'pub') + seg([['piso', 'Volta 1 compra'], ['teto', 'Volta 12 meses']], S.valor, 'valor');
  },
  rodape: function () {
    if (S.vis === 'mat') return 'Matriz de valor: ' + N(bcgTot().n) + ' ativos com 2 compras ou mais' + (S.qd >= 0 ? ' · ' + D.bcg.quad[S.qd][0] : '');
    var ix = publico(); return 'Público: ' + (ix.length === D.seg.length ? 'todos os segmentos' : ix.map(function (i) { return D.seg[i][0]; }).join(', '));
  },
  render: function (el) {
    if (S.vis === 'mat') { renderMatriz(el); return; }
    el.innerHTML = '<div class="kps" id="kps" style="grid-template-columns:repeat(5,1fr);height:94px"></div>' +
      '<div class="cpg"><div class="vidro entra" style="animation-delay:.1s"><h3>Premissas</h3><div id="ofe" style="margin-bottom:12px"></div>' +
      faixa('up', FX.up) + faixa('desc', FX.desc) + faixa('custo', FX.custo) + faixa('margem', FX.margem) +
      '<div class="fxn" style="margin-top:4px">Chance natural e valor da volta vêm do histórico; o uplift é hipótese até um teste medir.</div></div>' +
      '<div class="vidro entra rol" style="animation-delay:.15s"><h3>Resultado por segmento<em>clique para incluir ou tirar do público</em></h3><div id="tab"></div></div>' +
      '<div class="vidro entra" style="animation-delay:.2s"><div id="cur"></div><div id="tst"></div></div></div>' +
      '<div id="fch" style="margin-top:10px"></div>';
    this.vivo();
  },
  vivo: function () {
    var ix = publico(), t = conta(ix, S.up), eq = equilibrioPublico(ix), c = document.getElementById('corpo');
    document.getElementById('ofe').innerHTML = hOfe();
    document.getElementById('kps').innerHTML = hKps(t, eq);
    document.getElementById('tab').innerHTML = hTab(t);
    document.getElementById('cur').innerHTML = hCur(ix);
    document.getElementById('tst').innerHTML = hTst(t);
    document.getElementById('fch').innerHTML = hFecho(t, eq);
    var rp = document.getElementById('rodP'); if (rp) rp.textContent = this.rodape();
    if (arguments.length) acabar(c, true);
  },
  clique: function (a, v) {
    if (a === 'vis') S.vis = v;
    else if (a === 'qd') { var q = +v; S.qd = q < 0 || S.qd === q ? -1 : q; }
    else if (a === 'pub') { S.pub = v; if (v === 'esc' && !S.esc) S.esc = D.seg.map(function (x) { return x[1] === 'recuperação'; }); }
    else if (a === 'valor') S.valor = v;
    else if (a === 'of') { S.up = v === 'contato' ? D.par.up_contato : D.par.up_cupom; S.desc = v === 'contato' ? 0 : D.par.desconto * 100; }
    else if (a === 'tog') { var i = +v; if (S.pub !== 'esc') { S.esc = D.seg.map(function (x, k) { return noPublico(k); }); S.pub = 'esc'; } S.esc[i] = !S.esc[i]; if (!publico().length) S.esc[i] = true; }
    else return;
    desenhar(true);
  },
  ajuda: {
    intro: 'Quanto uma campanha de retenção ou de recuperação devolve, segmento a segmento, com as premissas que você escolher. A chance de voltar sem campanha e o valor de uma volta vêm do histórico; o uplift é hipótese até um teste medir.',
    itens: [
      ['Volta natural', 'A parte do segmento que volta a comprar em até 90 dias sem campanha nenhuma.', 'clientes que compraram nos 90 dias seguintes a cada fim de mês ÷ clientes do segmento naquele fim de mês, média de 7 posições (mai a nov/2022)', 'É a base da conta: o cupom dado a quem já voltaria é custo sem retorno.'],
      ['Uplift', 'Pontos percentuais a mais de volta que a campanha provoca.', 'premissa do negócio: +2 p.p. para contato e +5 p.p. para contato + cupom (config/negocio.toml)', 'Arraste e veja a partir de quando a campanha se paga.'],
      ['Valor de uma volta', 'Volta = 1 compra: só o ticket da compra de volta (piso). Volta = 12 meses: a receita de 12 meses de quem volta menos a de quem não volta (teto).', 'piso = ticket médio do segmento; teto = receita 12 meses (volta) − receita 12 meses (não volta)', 'O resultado real fica entre os dois.'],
      ['Custo', 'Contato: o custo de abordar cada cliente (mensagem, SMS, ligação). Cupom: o desconto sobre o ticket de todos que compram com ele, inclusive quem voltaria sozinho.', 'clientes × custo do contato + clientes × (volta natural + uplift) × desconto × ticket', 'Mostra por que cupom para a base ativa costuma dar prejuízo.'],
      ['Se paga com', 'O uplift mínimo para o resultado zerar.', '100 × (custo do contato + desconto × ticket × volta natural) ÷ (valor da volta × margem − desconto × ticket)', 'Compare com o uplift que um teste consegue medir.'],
      ['Teste A/B', 'Quantos clientes um teste precisa para enxergar o uplift com segurança.', 'teste bilateral de duas proporções, 95% de confiança, 80% de poder, metade do público como controle', 'Antes de escalar, medir: o uplift deixa de ser hipótese.'],
      ['Matriz de valor', 'Os ativos com 2 compras ou mais em quatro quadrantes: Estrelas (frequência e ticket acima da mediana), Habituais (vêm sempre, gastam pouco), Ocasionais de valor (gastam bem, vêm pouco) e Esporádicos.', 'frequência = dias com compra em 12 meses; ticket = receita ÷ dias com compra; centro = mediana de cada eixo; bolha = valor em 12 meses; eixos em escala log', 'Dar a cada grupo uma campanha diferente: proteger, subir o ticket, trazer mais vezes ou automatizar.']
    ],
    uso: ['Simulador / Matriz, no topo, troca a tela.', 'Na matriz, clique num quadrante, numa bolha ou num cartão para ver quem são e a campanha; clique de novo para limpar.', 'Escolha o público no topo ou clique nas linhas da tabela para montar o seu.', 'Arraste as premissas: números, curva e conclusões mudam na hora.', 'Troque o valor da volta entre 1 compra e 12 meses para ver o intervalo do resultado.'],
    lim: ['A volta natural e os valores vêm do histórico; o uplift é premissa até o teste medir.', 'Não considera saturação de contato nem um segmento roubando compra do outro.']
  }
};
