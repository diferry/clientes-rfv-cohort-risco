/* Cesta e cross-sell: o que sai junto no mesmo pedido (regras de associacao), anexo de bebida por segmento RFV e a
   primeira compra dos novos. D.regras / D.regras_cat: [X, Y, pedidos, suporte, confianca, lift].
   D.seg: [segmento, pedidos, clientes, ticket, anexo bebida, anexo extra, top produto, 2o produto, receita a mais].
   D.primeira: [produto, novos, % voltaram em 90 dias]; D.primeira_bebida: [[n, taxa] sem bebida, [n, taxa] com bebida]. */
css('.csg{display:grid;grid-template-columns:420px 1fr 372px;gap:10px;height:366px;margin-top:10px}' +
  '.csg .vidro{padding:11px 13px;min-width:0}.csg h3{margin-bottom:7px}' +
  '.csr{display:grid;grid-template-columns:1fr 54px 92px;gap:8px;align-items:center;height:27.5px;border-bottom:1px dashed rgba(29,52,80,.7);font-size:10.8px}' +
  '.csr .nm{min-width:0;line-height:1.18}.csr .nm b,.csr .nm span{display:block;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}' +
  '.csr .nm b{color:var(--txt);font-weight:600}.csr .nm span{color:var(--sub)}.csr .nm span i{font-style:normal;color:var(--acc)}' +
  '.csr .cf{text-align:right;color:var(--txt);font-weight:600}.csr .lf{display:flex;align-items:center;gap:6px}.csr .lf .trilho{flex:1;height:6px}' +
  '.csr .lf em{font-style:normal;font-size:10.5px;color:var(--acc);font-weight:700;min-width:34px;text-align:right}' +
  '.csh{display:grid;grid-template-columns:1fr 54px 92px;gap:8px;font-size:9.5px;letter-spacing:.8px;text-transform:uppercase;color:var(--mut);padding-bottom:3px;border-bottom:1px solid var(--bor)}' +
  '.csd{margin-top:6px;padding:7px 10px;border-radius:10px;background:rgba(138,212,255,.06);border:1px solid var(--glb);font-size:10.5px;color:var(--sub);line-height:1.45}' +
  '.csd b{color:var(--txt)}.csn{font-size:9.8px;color:var(--mut);line-height:1.35;margin-top:5px}' +
  '.csb{display:grid;grid-template-columns:1fr 1fr;gap:8px;margin-top:8px}.csb div{padding:6px 9px;border-radius:10px;border:1px solid var(--glb);background:rgba(8,20,36,.6);font-size:10px;color:var(--sub)}' +
  '.csb div b{display:block;font-size:17px;color:var(--txt);margin-top:1px}');
var CORSEG = {'Campeões': '#4ADE80', 'Leais': '#22C55E', 'Fiéis em potencial': '#8AD4FF', 'Novos clientes': '#5AAEEB', 'Promissores': '#3B82C4',
  'Em atenção': '#FBBF24', 'Hibernando': '#FB923C', 'Em risco': '#F87171', 'Não pode perder': '#F472B6', 'Dormentes': '#A78BFA', 'Perdidos': '#94A3B8',
  'Recuperáveis': '#C4B5FD', 'Inativos': '#5F7388'};
S.vis = hp('vis') === 'cat' ? 'cat' : 'prod';
S.sg = hn('sg', -1);
var NOMEVIS = {prod: 'produto', cat: 'categoria'};
function curtoP(s) { return s.replace(/^Promo /, '').replace(/^Ref /, ''); }
function hKpsC() {
  var a = D.anexo, r = D.regras[0];
  return [
    kpi({l: 'Itens por pedido', v: D.itens, f: 'X', s1: 'produtos distintos por pedido', s2: N(D.pedidos) + ' pedidos em 12 meses', cnt: false}, 0),
    kpi({l: 'Pedidos com 2+ produtos', v: D.dois_mais, f: 'P', s1: 'a cesta é enxuta', s2: 'o resto leva um produto só'}, 1),
    kpi({l: 'Prato com bebida', v: a.com_bebida, f: 'P', cor: '#FBBF24', s1: 'ticket <b class="up">' + R2(a.ticket_com_bebida) + '</b> com × ' + R2(a.ticket_sem_bebida) + ' sem', s2: N(a.pedidos_prato) + ' pedidos com prato'}, 2),
    kpi({l: 'Prato com extra', v: a.com_extra, f: 'P', neg: true, s1: 'entrada, porção ou sobremesa', s2: 'quase não sai junto'}, 3),
    kpi({l: 'Par mais forte', v: r[5], f: 'X', cnt: false, cor: '#8AD4FF', s1: curtoP(r[0]) + ' → ' + curtoP(r[1]), s2: 'lift: vezes acima do acaso', tip: 'Quem leva ' + r[0] + ' leva ' + r[1] + ' em ' + P(r[4], 0) + ' dos pedidos, ' + br(r[5], 1) + ' vezes o esperado pelo acaso.'}, 4)
  ].join('');
}
function hRegras() {
  var rg = S.vis === 'cat' ? D.regras_cat : D.regras, mx = 0;
  rg.forEach(function (x) { mx = Math.max(mx, x[5]); });
  var ch = '<span class="seg" style="margin-left:auto">' + [['prod', 'Produto'], ['cat', 'Categoria']].map(function (x) {
    return '<span class="chip' + (S.vis === x[0] ? ' on' : '') + '" data-c="vis|' + x[0] + '">' + x[1] + '</span>';
  }).join(' ') + '</span>';
  var linhas = rg.map(function (x, i) {
    var tp = '<b>' + x[0] + ' → ' + x[1] + '</b><br>Quem leva ' + x[0] + ' leva ' + x[1] + ' em <b>' + P(x[4], 0) + '</b> dos pedidos.<br>Lift ' + br(x[5], 2) + ': ' + br(x[5], 1) + ' vezes o que o acaso daria.<br>' + N(x[2]) + ' pedidos com o par (' + P(x[3], 2) + ' de todos).';
    return '<div class="csr entra" style="animation-delay:' + (.1 + i * .03) + 's" data-tip="' + tp + '"><div class="nm"><b>' + x[0] + '</b><span><i>→</i> ' + x[1] + '</span></div>' +
      '<div class="cf num">' + P(x[4], 0) + '</div>' +
      '<div class="lf"><span class="trilho"><i data-w="' + (x[5] / mx * 100).toFixed(1) + '"></i></span><em>' + br(x[5], 1) + '×</em></div></div>';
  }).join('');
  return '<h3>O que sai junto<em>' + NOMEVIS[S.vis] + '</em>' + ch + '</h3>' +
    '<div class="csh"><span>Quem leva X → leva Y</span><span style="text-align:right">confiança</span><span style="text-align:right">lift</span></div>' + linhas +
    '<div class="csn">mlxtend FP-Growth · pares em ' + P(D.suporte_min, 1) + '+ dos pedidos · sentido de maior confiança</div>';
}
function hSeg() {
  var it = D.seg.map(function (x, i) {
    return {n: x[0], v: x[4], v2: D.alvo, cor: CORSEG[x[0]], on: i === S.sg, c: 'sg|' + (i === S.sg ? -1 : i),
      ex: P(x[4], 0) + ' <span class="mu">' + (x[8] ? '+' + R(x[8], true) : '—') + '</span>',
      tip: '<b>' + x[0] + '</b><br>' + N(x[1]) + ' pedidos de ' + N(x[2]) + ' clientes<br>Prato com bebida: ' + P(x[4], 1) + ' (alvo ' + P(D.alvo, 1) + ')<br>Receita a mais no ano no alvo: ' + R(x[8])};
  });
  var tot = 0; D.seg.forEach(function (x) { tot += x[8]; });
  var d = '';
  if (S.sg >= 0) {
    var x = D.seg[S.sg];
    d = '<div class="csd"><b>' + x[0] + '</b> · ' + N(x[2]) + ' clientes · ticket ' + R2(x[3]) + '<br>Mais pedidos: <b>' + x[6] + '</b>' + (x[7] ? ' e ' + x[7] : '') + '<br>Combo sugerido: ' + curtoP(x[6]) + ' + bebida' + (x[8] ? ' · +' + R(x[8]) + ' no ano se chegar ao alvo' : ' · já está no alvo') + '</div>';
  } else {
    d = '<div class="csd">No alvo de <b>' + P(D.alvo, 1) + '</b> (o melhor segmento com volume), a bebida junto renderia <b class="up">+' + R(tot) + '</b> no ano entre os identificados, a ' + R2(D.extra_bebida) + ' por pedido. Clique num segmento.</div>';
  }
  return '<h3>Anexo de bebida por segmento<em>pedidos com prato</em><span class="lg" style="margin-left:auto"><span><i class="ln" style="background:#A78BFA"></i>alvo</span></span></h3>' +
    barrasH(it, {f: 'P', wn: 118, wv: 92, alt: 19.5, mx: Math.max(D.alvo * 1.15, 0.16)}) + d;
}
function hPrim() {
  var b = D.primeira_base, it = D.primeira.map(function (x) {
    var d = x[2] - b;
    return {n: x[0], v: x[2], v2: b, cor: d >= 0.02 ? '#4ADE80' : d <= -0.02 ? '#F87171' : '#5AAEEB',
      ex: P(x[2], 0) + ' <span class="mu">' + N(x[1]) + '</span>',
      tip: '<b>' + x[0] + '</b> na 1ª compra<br>' + N(x[1]) + ' novos · ' + P(x[2], 1) + ' voltaram em 90 dias<br>Média de todos os novos: ' + P(b, 1)};
  });
  var pb = D.primeira_bebida;
  return '<h3>1ª compra dos novos<em>volta em 90 dias</em><span class="lg" style="margin-left:auto"><span><i class="ln" style="background:#A78BFA"></i>média ' + P(b, 0) + '</span></span></h3>' +
    barrasH(it, {f: 'P', wn: 150, wv: 74, alt: 20, mx: 0.4}) +
    '<div class="csb"><div data-tip="Novos cuja 1ª compra não teve bebida">Sem bebida na 1ª compra<b>' + P(pb[0][1], 1) + '</b>' + N(pb[0][0]) + ' novos</div>' +
    '<div data-tip="Novos cuja 1ª compra teve bebida">Com bebida na 1ª compra<b>' + P(pb[1][1], 1) + '</b>' + N(pb[1][0]) + ' novos</div></div>' +
    '<div class="csn">Associação, não efeito: quem pede um produto pode ser um cliente diferente. ' + N(D.primeira_n) + ' novos com 90 dias de observação.</div>';
}
function hFechoC() {
  var a = D.anexo, mxP = D.primeira[0], mnP = D.primeira[0], lei = [], cor = [], ala = [];
  D.primeira.forEach(function (x) { if (x[2] > mxP[2]) mxP = x; if (x[2] < mnP[2]) mnP = x; });
  var tot = 0, mn = 1, mxs = 0; D.seg.forEach(function (x) { tot += x[8]; if (x[1] >= 200) { mn = Math.min(mn, x[4]); mxs = Math.max(mxs, x[4]); } });
  lei.push('A cesta é enxuta: <b>' + br(D.itens, 2) + ' produtos</b> por pedido e ' + P(D.dois_mais, 0) + ' com mais de um. Só <b>' + P(a.com_bebida, 0) + '</b> dos pedidos com prato levam bebida, e o ticket sobe <b class="up">' + R2(a.ticket_com_bebida - a.ticket_sem_bebida) + '</b> quando leva.');
  lei.push('O que o novo pede na 1ª compra quase não muda a volta (' + P(mnP[2], 0) + ' a ' + P(mxP[2], 0) + '; com bebida ' + P(D.primeira_bebida[1][1], 0) + ' × sem ' + P(D.primeira_bebida[0][1], 0) + '): o produto não é a alavanca, o contato é.');
  cor.push('Entrada, porção e sobremesa saem em só <b class="dn">' + P(a.com_extra, 1) + '</b> dos pedidos com prato: o cardápio de acompanhamento não está sendo oferecido.');
  cor.push('Observação: os clientes identificados (iFood, sobretudo) anexam bebida bem menos (' + P(mn, 0) + ' a ' + P(mxs, 0) + ') que a média de todos os pedidos (' + P(a.com_bebida, 0) + '); o canal pesa mais que o segmento.');
  ala.push('Combo prato + bebida por segmento: chegar ao alvo de ' + P(D.alvo, 0) + ' rende <b class="up">+' + R(tot) + '</b> no ano só entre os identificados.');
  ala.push('Extra como brinde (sobremesa, entrada) no programa de fidelidade: apresenta o produto sem dar desconto no prato.');
  return fecho(lei, cor, ala, .35);
}
PAG.cesta = {
  titulo: 'Cesta e cross-sell',
  sub: 'o que sai junto e o que oferecer a cada segmento',
  controles: function () { return ''; },
  rodape: function () { return 'Pedidos válidos dos últimos 12 meses até ' + D.pos + ' · regras: mlxtend FP-Growth'; },
  render: function (el) {
    el.innerHTML = '<div class="kps" style="grid-template-columns:repeat(5,1fr);height:94px">' + hKpsC() + '</div>' +
      '<div class="csg"><div class="vidro entra" style="animation-delay:.1s">' + hRegras() + '</div>' +
      '<div class="vidro entra" style="animation-delay:.15s">' + hSeg() + '</div>' +
      '<div class="vidro entra" style="animation-delay:.2s">' + hPrim() + '</div></div>' +
      '<div style="margin-top:10px">' + hFechoC() + '</div>';
  },
  clique: function (a, v) {
    if (a === 'vis') S.vis = v;
    else if (a === 'sg') S.sg = +v;
    else return;
    desenhar(true);
  },
  ajuda: {
    intro: 'O que os clientes levam junto no mesmo pedido, quanto a bebida pesa no ticket de cada segmento e se o que o novo pede na primeira compra muda a chance de ele voltar.',
    itens: [
      ['Suporte', 'Parte dos pedidos que tem o par X e Y.', 'pedidos com X e Y ÷ pedidos da janela', 'Filtra pares raros: abaixo do mínimo do config o par não entra.'],
      ['Confiança', 'Dos pedidos com X, quantos também têm Y.', 'pedidos com X e Y ÷ pedidos com X', 'Lê-se "quem leva X leva Y em c% das vezes".'],
      ['Lift', 'Quantas vezes o par sai junto acima do acaso.', 'confiança ÷ parte dos pedidos com Y (mlxtend association_rules)', 'Acima de 1 o par é real; é o critério para montar combo.'],
      ['Anexo de bebida', 'Pedidos com prato que levam bebida (bebidas, sucos, cerveja).', 'por segmento RFV dos clientes identificados; alvo = maior anexo entre os segmentos com 200+ pedidos', 'Mostra onde o combo prato + bebida tem mais espaço.'],
      ['Receita a mais', 'O que a bebida junto renderia se o segmento chegasse ao alvo.', '(alvo − anexo) × pedidos com prato × diferença de ticket com e sem bebida', 'Ordem de grandeza da oportunidade, não promessa.'],
      ['Primeira compra', 'Produto da 1ª compra × volta em 90 dias.', 'novos com 90 dias de observação; % que voltou por produto (8 mais pedidos) e por bebida na 1ª compra', 'Testa se algum produto “fideliza” mais.']
    ],
    uso: ['Alterne Produto e Categoria no painel da esquerda.', 'Clique num segmento para ver os produtos mais pedidos e o combo sugerido.', 'Passe o mouse nas linhas para a leitura completa de cada regra.'],
    lim: ['Regras de associação mostram o que sai junto, não o que causa a compra.', 'Os segmentos só existem para clientes identificados (iFood, sobretudo), que têm cesta diferente da média.', 'Categorias retiradas no case de origem (adicionais, cortesias) não entram.']
  }
};
