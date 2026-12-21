/* Cohort: retencao por safra (mes da primeira compra) e receita acumulada por cliente.
   D.todas e D.lojas[loja]: clientes da safra que compraram k meses depois (k = 0 e a propria safra). D.valor: receita da safra no mes k.
   D.idade: meses que cada safra ja viveu ate a posicao. D.desc: parte da safra que entrou com desconto. */
css('.chg{display:grid;grid-template-columns:770px 1fr;gap:10px;height:366px;margin-top:10px}' +
  '.chg .vidro{padding:11px 13px}.chg h3{margin-bottom:6px}' +
  '.hm text{font-size:8.5px;fill:#C5D2E0}.hm .lin{cursor:pointer}.hm .lin:hover rect.fd{fill:rgba(138,212,255,.08)}' +
  '.mini{display:flex;gap:6px;margin:2px 0 6px}.mini div{flex:1;padding:4px 8px;border-radius:9px;background:rgba(14,31,51,.7);border:1px solid var(--bor)}' +
  '.mini span{display:block;font-size:9px;letter-spacing:.8px;text-transform:uppercase;color:var(--mut)}.mini b{font-size:13px}');
var LOJAS = ['Todas'].concat(Object.keys(D.lojas));
var NS = D.safras.length, NK = D.todas[0].length;
S.loja = hp('loja') || 'Todas';
S.med = hp('med') || 'ret';
/* safra padrao: a mais recente com 12 meses; sem ela, a mais recente com 3 meses e 30 clientes; sem ela, a mais recente com clientes */
function safraPadrao(m) {
  var i, a = -1, b = -1, c = -1;
  for (i = 0; i < NS; i++) { var n = m[i][0] || 0; if (!n) continue; c = i; if (D.idade[i] >= 3 && n >= 30) b = i; if (D.idade[i] >= 12 && n >= 30) a = i; }
  return a >= 0 ? a : b >= 0 ? b : c;
}
function matAtual0() { return S.loja === 'Todas' ? D.todas : D.lojas[S.loja]; }
/* valor da celula: retencao (% do M0) ou receita acumulada por cliente ate o mes k */
function matAtual() { return matAtual0(); }
S.saf = hp('saf') !== '' && !isNaN(+hp('saf')) ? +hp('saf') : safraPadrao(matAtual0());
function celula(m, i, k) {
  var n0 = m[i][0]; if (!n0 || k > D.idade[i]) return null;
  if (S.med === 'ret') return (m[i][k] || 0) / n0;
  var s = 0; for (var j = 0; j <= k; j++) s += D.valor[i][j] || 0; return s / n0;
}
/* media ponderada pelas safras que ja viveram o mes k */
function mediaK(m, k) {
  var a = 0, b = 0;
  for (var i = 0; i < NS; i++) { if (!m[i][0] || k > D.idade[i]) continue; var v = celula(m, i, k); a += v * m[i][0]; b += m[i][0]; }
  return b ? a / b : null;
}
function pz(v) { return v === null ? '—' : P(v, 0); }
function fm(v) { return v === null ? '—' : S.med === 'ret' ? P(v, 0) : R(v); }
function hKps(m) {
  var n0 = 0, de = 0, dd = 0, i;
  for (i = 0; i < NS; i++) { n0 += m[i][0] || 0; dd += (D.todas[i][0] || 0) * (D.desc[i] || 0); de += D.todas[i][0] || 0; }
  var ret = S.med; S.med = 'ret'; var m1 = mediaK(m, 1), m3 = mediaK(m, 3), m12 = mediaK(m, 12); S.med = ret;
  var rk = []; for (i = 1; i <= 12; i++) { S.med = 'ret'; var q = mediaK(m, i); if (q !== null) rk.push(q); } S.med = ret;
  return [
    {l: 'Clientes de safra', v: n0, f: 'N', s1: S.loja === 'Todas' ? 'primeira compra a partir de ' + D.safras[0] : 'entraram pela ' + S.loja, s2: N(D.antigos) + ' antigos ficam de fora', tip: 'Clientes cuja primeira compra caiu dentro do período analisado. Quem já comprava no aquecimento da base é antigo e não tem safra.'},
    {l: 'Voltam no mês seguinte', v: m1, f: 'P', s1: 'retenção M1', s2: '<b class="dn">' + pz(m1 === null ? null : 1 - m1) + '</b> não voltam', neg: true, s: rk, sr: rk.map(function (x, j) { return 'M' + (j + 1); }), st: 'Retenção M1 a M12', tip: 'Parte dos clientes da safra que comprou de novo no mês seguinte ao da primeira compra.'},
    {l: 'Ainda compram no M3', v: m3, f: 'P', s1: 'retenção M3', s2: 'safras com 3 meses ou mais', tip: 'Média ponderada pelo tamanho das safras que já completaram 3 meses.'},
    {l: 'Ainda compram no M12', v: m12, f: 'P', s1: 'retenção M12', s2: 'safras com 12 meses ou mais', tip: 'Média ponderada pelo tamanho das safras que já completaram 12 meses.'},
    {l: 'Entraram com desconto', v: de ? dd / de : 0, f: 'P', s1: 'primeira compra com cupom', s2: 'todas as lojas', cor: '#FBBF24', tip: 'Parte dos clientes de safra cuja primeira compra teve desconto. Ver a tela Desconto.'}
  ].map(function (o, j) { var vazio = (j === 1 && m1 === null) || (j === 2 && m3 === null) || (j === 3 && m12 === null); if (vazio) { o.v = 0; o.cnt = false; o.s2 = 'nenhuma safra com idade para isso'; o.neg = false; } var h = kpi(o, j); return vazio ? h.replace('>' + P(0) + '<', '>—<') : h; }).join('');
}
/* escala de calor: frio (pouco) -> quente (muito): azul, verde-agua, amarelo, laranja, vermelho */
var CALOR = [[0, [30, 74, 122]], [.25, [42, 157, 143]], [.5, [251, 191, 36]], [.75, [251, 146, 60]], [1, [239, 68, 68]]];
function calor(t) {
  t = Math.max(0, Math.min(1, t));
  for (var j = 1; j < CALOR.length; j++) if (t <= CALOR[j][0]) {
    var a = CALOR[j - 1], b = CALOR[j], u = (t - a[0]) / (b[0] - a[0]);
    return 'rgb(' + [0, 1, 2].map(function (q) { return Math.round(a[1][q] + (b[1][q] - a[1][q]) * u); }).join(',') + ')';
  }
  return 'rgb(239,68,68)';
}
function pctl(ord, v) { var lo = 0, hi = ord.length; while (lo < hi) { var md = (lo + hi) >> 1; if (ord[md] < v) lo = md + 1; else hi = md; } return ord.length > 1 ? lo / (ord.length - 1) : .5; }
function legCalor() {
  return '<span style="display:inline-flex;align-items:center;gap:5px;margin-left:10px;font-size:9px;color:var(--mut);letter-spacing:0;text-transform:none">menos' +
    '<i style="display:inline-block;width:90px;height:7px;border-radius:4px;background:linear-gradient(90deg,' + CALOR.map(function (c) { return 'rgb(' + c[1].join(',') + ')'; }).join(',') + ')"></i>mais</span>';
}
function hMapa(m) {
  var W = 744, lx = 44, cw = 28, ox = lx + 40, rh = 12.6, oy = 14, g = '', mx = 0, i, k, vals = [];
  for (i = 0; i < NS; i++) for (k = 1; k < NK; k++) { var v = celula(m, i, k); if (v !== null) vals.push(v); }
  vals.sort(function (a, b) { return a - b; }); mx = vals[Math.floor(vals.length * .97)] || 1;
  g += '<text x="' + (lx + 36) + '" y="9" text-anchor="end" style="fill:#5F7388">M0</text>';
  for (k = 1; k < NK; k++) g += '<text x="' + (ox + (k - 1) * cw + cw / 2) + '" y="9" text-anchor="middle" style="fill:#5F7388">M' + k + '</text>';
  for (i = 0; i < NS; i++) {
    var y = oy + i * rh, on = i === S.saf;
    g += '<g class="lin" data-c="saf|' + i + '"><rect class="fd" x="0" y="' + y + '" width="' + W + '" height="' + rh + '" fill="' + (on ? 'rgba(138,212,255,.12)' : 'transparent') + '"/>' +
      '<text x="0" y="' + (y + 9) + '"' + (on ? ' style="fill:#8AD4FF;font-weight:700"' : '') + '>' + D.safras[i] + '</text>' +
      '<text x="' + (lx + 36) + '" y="' + (y + 9) + '" text-anchor="end" style="fill:' + (on ? '#8AD4FF' : '#8FA3B8') + '">' + (m[i][0] ? N(m[i][0]) : '—') + '</text>';
    for (k = 1; k < NK; k++) {
      var c = celula(m, i, k), x = ox + (k - 1) * cw;
      if (c === null) { if (k <= D.idade[i] || !m[i][0]) continue; g += '<rect x="' + (x + 1) + '" y="' + (y + 1) + '" width="' + (cw - 2) + '" height="' + (rh - 2) + '" rx="2" fill="rgba(14,31,51,.35)"/>'; continue; }
      var a = pctl(vals, c), esc = a > .38 && a < .88; /* cor pelo percentil: as cores se espalham pela matriz */
      g += '<rect x="' + (x + 1) + '" y="' + (y + 1) + '" width="' + (cw - 2) + '" height="' + (rh - 2) + '" rx="2" fill="' + calor(a) + '" fill-opacity=".92"' + (on ? ' stroke="#E8EEF5" stroke-width=".8"' : '') + ' data-tip="<b>Safra ' + D.safras[i] + ' · M' + k + '</b><br>' + (S.med === 'ret' ? N(m[i][k] || 0) + ' de ' + N(m[i][0]) + ' clientes compraram: ' + P(c) : 'receita acumulada por cliente: ' + R2(c)) + '"/>' +
        '<text x="' + (x + cw / 2) + '" y="' + (y + 9) + '" text-anchor="middle" pointer-events="none" style="fill:' + (esc ? '#04121f' : '#F1F5F9') + '">' + (S.med === 'ret' ? br(c * 100, 0) : br(c, 0)) + '</text>';
    }
    g += '</g>';
  }
  return '<h3>' + (S.med === 'ret' ? 'Retenção por safra<em>% do M0 que comprou k meses depois</em>' : 'Receita acumulada por cliente<em>R$ por cliente da safra até o mês k</em>') + legCalor() + '<b>clique numa safra</b></h3>' +
    '<svg class="hm" width="' + W + '" height="' + (oy + NS * rh + 2) + '" style="display:block">' + g + '</svg>';
}
function hCurva(m) {
  var i = S.saf, lim = Math.min(NK - 1, 18), rot = [], a = [], b = [];
  for (var k = 1; k <= lim; k++) { rot.push('M' + k); a.push(i >= 0 ? celula(m, i, k) : null); b.push(mediaK(m, k)); }
  var top = 0; a.concat(b).forEach(function (v) { if (v !== null && v > top) top = v; });
  var mxc = S.med === 'ret' ? undefined : Math.ceil(top * 1.04 / 20) * 20;
  var c1 = i >= 0 ? celula(m, i, 3) : null, c0 = mediaK(m, 3);
  var mini = '<div class="mini"><div><span>Safra</span><b class="ac">' + (i >= 0 ? D.safras[i] : '—') + '</b></div><div><span>Clientes</span><b class="num">' + (i >= 0 && m[i][0] ? N(m[i][0]) : '—') + '</b></div>' +
    '<div><span>M3 · safra</span><b class="num">' + fm(c1) + '</b></div><div><span>M3 · média</span><b class="num">' + fm(c0) + '</b></div></div>';
  return '<h3>Safra × média<span class="lg" style="margin-left:auto"><span><i class="ln" style="background:#8AD4FF"></i>safra</span><span><i class="ln" style="background:#A78BFA"></i>média</span></span></h3>' + mini +
    linhas({w: 410, h: 150, rot: rot, cada: 3, max: mxc, f: S.med === 'ret' ? 'P' : 'R', s: [{n: 'Média', v: b, cor: '#A78BFA', tr: true}, {n: 'Safra ' + (i >= 0 ? D.safras[i] : ''), v: a, cor: '#8AD4FF', area: true}]}) +
    '<h3 style="margin-top:8px">Tamanho da safra<span class="lg" style="margin-left:auto"><span><i style="background:#8AD4FF"></i>clientes</span><span><i class="ln" style="background:#FBBF24"></i>% com desconto</span></span></h3>' +
    colunas({w: 410, h: 92, rot: D.safras, cada: 6, v: m.map(function (r) { return r[0] || 0; }), f: 'N', n1: 'Clientes', sel: i, dc: 'saf', pl: 34, ln: {v: D.desc, n: 'Com desconto', f: 'P', eixo2: true, cor: '#FBBF24'}});
}
function hFecho(m) {
  var lei = [], cor = [], ala = [], ret = S.med, r12 = ret === 'rec' ? mediaK(m, 11) : null; S.med = 'ret';
  var m1 = mediaK(m, 1), m3 = mediaK(m, 3), m12 = mediaK(m, 12), i = S.saf, melhor = -1, mv = -1, k;
  for (k = 0; k < NS; k++) if (D.idade[k] >= 3 && m[k][0] >= 30) { var v = celula(m, k, 3); if (v > mv) { mv = v; melhor = k; } }
  lei.push((S.loja === 'Todas' ? 'Nas safras' : 'Nas safras da ' + S.loja) + ', <b>' + pz(m1) + '</b> voltam no mês seguinte, <b>' + pz(m3) + '</b> compram no M3 e <b>' + pz(m12) + '</b> ainda compram no M12.');
  if (r12 !== null) lei.unshift('Um cliente novo deixa em média <b>' + R2(r12) + '</b> no primeiro ano (M0 a M11): é a referência para o custo de aquisição.');
  if (i >= 0 && m[i][0] && D.idade[i] >= 3) { var s3 = celula(m, i, 3); lei.push('Safra <b>' + D.safras[i] + '</b>: ' + N(m[i][0]) + ' clientes, M3 de <b class="' + (s3 >= m3 ? 'up' : 'dn') + '">' + P(s3, 0) + '</b> contra ' + pz(m3) + ' da média; ' + P(D.desc[i], 0) + ' entraram com desconto.'); }
  else if (i >= 0) lei.push('Safra <b>' + D.safras[i] + '</b> ainda não completou 3 meses: compare de novo no fim do trimestre.');
  cor.push('A maior perda é logo depois da primeira compra: <b>' + pz(m1 === null ? null : 1 - m1) + ' não voltam no mês seguinte</b>. A segunda compra é o momento decisivo (tela Novos).');
  if (i >= 0 && D.idade[i] >= 3 && celula(m, i, 3) !== null && m3 !== null && celula(m, i, 3) < m3) cor.push('Safra ' + D.safras[i] + ' ficou abaixo da média no M3: olhar loja e desconto de entrada dessa safra.');
  else cor.push('Mais de 80% das safras recentes entram com desconto e voltam menos: medir o cupom de entrada (tela Desconto).');
  if (melhor >= 0) ala.push('A melhor safra no M3 foi <b>' + D.safras[melhor] + '</b> (' + P(mv, 0) + '): repetir o que trouxe esses clientes.');
  ala.push('Quem chega ao M3 tende a ficar: a curva achata depois do terceiro mês. Esforço de retenção rende mais nos <b>primeiros 90 dias</b>.');
  S.med = ret;
  return fecho(lei, cor, ala, .35);
}
PAG.coh = {
  titulo: 'Cohort',
  sub: 'quanto de cada safra continua comprando',
  controles: function () {
    var ops = LOJAS.map(function (l) { return [l, l === 'Todas' ? 'Todas as lojas' : l]; });
    return seg(ops, S.loja, 'loja') + '<div class="seg"><button data-c="med|ret"' + (S.med === 'ret' ? ' class="on"' : '') + '>Retenção</button><button data-c="med|rec" class="' + (S.med === 'rec' ? 'on' : '') + (S.loja !== 'Todas' ? ' x' : '') + '">Receita por cliente</button></div>';
  },
  rodape: function () { return 'Loja de entrada: ' + S.loja + ' · safra selecionada: ' + (S.saf >= 0 ? D.safras[S.saf] : '—'); },
  render: function (el) {
    var m = matAtual();
    el.innerHTML = '<div class="kps" style="grid-template-columns:repeat(5,1fr);height:94px">' + hKps(m) + '</div>' +
      '<div class="chg"><div class="vidro entra" style="animation-delay:.1s">' + hMapa(m) + '</div>' +
      '<div class="vidro entra" style="animation-delay:.15s">' + hCurva(m) + '</div></div>' +
      '<div style="margin-top:10px">' + hFecho(m) + '</div>';
  },
  clique: function (a, v) {
    if (a === 'loja') { S.loja = v; if (v !== 'Todas') S.med = 'ret'; if (!(matAtual()[S.saf] || [])[0]) S.saf = safraPadrao(matAtual()); }
    else if (a === 'med') { S.med = v; if (v === 'rec') S.loja = 'Todas'; }
    else if (a === 'saf') S.saf = +v;
    else return;
    desenhar(true);
  },
  ajuda: {
    intro: 'Cada safra reúne os clientes que fizeram a primeira compra no mesmo mês. A cohort acompanha quantos deles voltam a comprar nos meses seguintes e quanto deixam de receita.',
    itens: [
      ['Safra', 'O mês da primeira compra do cliente.', 'menor data de pedido válido do cliente identificado; quem já comprava no aquecimento da base é antigo e fica de fora', 'Compara clientes que chegaram em momentos diferentes.'],
      ['Retenção Mk', 'Parte da safra que comprou k meses depois da entrada.', 'clientes da safra com compra no mês safra + k ÷ clientes da safra (M0)', 'Mostra onde a safra se perde. As células vazias são meses que ainda não aconteceram.'],
      ['Receita por cliente', 'Receita acumulada da safra até o mês k, dividida pelos clientes da safra.', 'soma da receita dos meses 0 a k ÷ clientes da safra', 'É o valor de um cliente novo ao longo do tempo: teto para o custo de aquisição.'],
      ['Média ponderada', 'Retenção média das safras que já viveram o mês k.', 'soma de (retenção × clientes da safra) ÷ soma dos clientes, só safras com idade ≥ k', 'Evita que safras pequenas puxem a média.'],
      ['Loja de entrada', 'A loja da primeira compra.', 'loja do primeiro pedido do cliente', 'Mostra se alguma loja traz clientes que voltam menos.']
    ],
    uso: ['Escolha a loja de entrada e a medida no topo.', 'Clique numa safra (linha ou coluna) para comparar com a média.', 'Clique no cartão M1 para ver a curva de M1 a M12.'],
    lim: ['Só clientes identificados.', 'Receita por cliente existe só para todas as lojas.', 'Safras recentes têm poucos meses: a comparação vale nos meses já vividos.']
  }
};
