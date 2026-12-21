/* Desconto na entrada: o que o cupom da primeira compra traz e o que ele cobra depois (clientes de safra com 12 meses).
   D.faixas: [faixa, clientes, receita 12 meses por cliente, recompra em 12 meses].
   D.cmp: [resultado, sem (bruto), com (bruto), sem (ajustado), com (ajustado), diferenca ajustada, ic 5%, ic 95%]. */
css('.dsg{display:grid;grid-template-columns:452px 1fr;gap:10px;height:366px;margin-top:10px}' +
  '.dsg .vidro{padding:11px 13px}.dsg h3{margin-bottom:6px}' +
  '.hl{display:grid;grid-template-columns:168px 1fr 128px 96px;align-items:center;gap:10px;height:52px;border-bottom:1px solid rgba(29,52,80,.55);font-size:11px}' +
  '.hl .pill{display:inline-flex}.hl.on{background:rgba(138,212,255,.06)}.hl:last-child{border-bottom:0}.hl b{display:block;font-size:11.5px;color:var(--txt);font-weight:600;white-space:nowrap}' +
  '.hl span{display:block;font-size:9.5px;color:var(--mut);white-space:nowrap}.hl .dif{text-align:right}.hl .dif b{font-size:13px}' +
  '.hlc{display:grid;grid-template-columns:168px 1fr 128px 96px;gap:10px;font-size:9px;letter-spacing:1px;color:var(--mut);text-transform:uppercase;padding-bottom:4px;border-bottom:1px solid var(--bor)}' +
  '.dsn{font-size:10px;color:var(--mut);line-height:1.35;margin-top:6px}');
var VIS = {rec: 'Receita em 12 meses', volta: 'Recompra em 12 meses', n: 'Clientes'};
S.vis = hp('vis') || 'rec';
S.fx = hn('fx', -1);
/* formato de cada linha da comparacao */
var CMPF = [P, function (v) { return br(v, 1) + ' dias'; }, R2, R2, P];
var CMPD = [pp, function (v) { return (v >= 0 ? '+' : '−') + br(Math.abs(v), 1) + ' dia'; }, function (v) { return (v >= 0 ? '+' : '−') + R2(Math.abs(v)); }, function (v) { return (v >= 0 ? '+' : '−') + R2(Math.abs(v)); }, pp];
/* ruim quando sobe: desconto concedido e % das compras com desconto */
var CMPINV = [false, false, false, true, true];
function cap(s) { return s.charAt(0).toUpperCase() + s.slice(1); }
function signif(x) { return x[6] > 0 || x[7] < 0; }
function haltere(x, k, W) {
  var H = 44, mx = Math.max(x[1], x[2], x[3], x[4]) * 1.12, pl = 6, pr = 6;
  var X = function (v) { return pl + v / mx * (W - pl - pr); }, g = '', y = 22;
  g += '<line x1="' + pl + '" x2="' + (W - pr) + '" y1="' + y + '" y2="' + y + '" stroke="#1D3450"/>';
  var a = X(x[3]), b = X(x[4]), ruim = (x[5] < 0) !== CMPINV[k], cor = !signif(x) ? '#8FA3B8' : ruim ? '#F87171' : '#4ADE80';
  g += '<line class="estica' + (b < a ? ' esq' : '') + '" x1="' + a.toFixed(1) + '" x2="' + b.toFixed(1) + '" y1="' + y + '" y2="' + y + '" stroke="' + cor + '" stroke-width="4" stroke-linecap="round" opacity=".75"/>';
  g += '<circle cx="' + X(x[1]).toFixed(1) + '" cy="' + y + '" r="5" fill="none" stroke="#8FA3B8" stroke-width="1.2" stroke-dasharray="2 2"/><circle cx="' + X(x[2]).toFixed(1) + '" cy="' + y + '" r="5" fill="none" stroke="#A78BFA" stroke-width="1.2" stroke-dasharray="2 2"/>';
  g += '<circle class="surge" cx="' + a.toFixed(1) + '" cy="' + y + '" r="6" fill="#8FA3B8"/><circle class="surge" cx="' + b.toFixed(1) + '" cy="' + y + '" r="6" fill="#A78BFA" style="filter:drop-shadow(0 0 5px #A78BFA)"/>';
  var f = CMPF[k], esq = Math.min(a, b), dir = Math.max(a, b), ta = a < b ? 'end' : 'start', tb = a < b ? 'start' : 'end';
  g += '<text x="' + (a + (a < b ? 3 : -3)).toFixed(1) + '" y="' + (y - 10) + '" text-anchor="' + ta + '" fill="#8FA3B8" font-size="10">' + f(x[3]) + '</text>';
  g += '<text x="' + (b + (a < b ? -3 : 3)).toFixed(1) + '" y="' + (y - 10) + '" text-anchor="' + tb + '" fill="#C4B5FD" font-size="10" font-weight="700">' + f(x[4]) + '</text>';
  var t = '<b>' + x[0] + '</b><br>Sem desconto: ' + f(x[3]) + ' (bruto ' + f(x[1]) + ')<br>Com desconto: ' + f(x[4]) + ' (bruto ' + f(x[2]) + ')<br>Diferença ajustada: ' + CMPD[k](x[5]) + '<br>Intervalo de 90%: ' + CMPD[k](x[6]) + ' a ' + CMPD[k](x[7]);
  return '<svg width="' + W + '" height="' + H + '" style="display:block;overflow:visible" data-tip="' + t + '"><rect width="' + W + '" height="' + H + '" fill="transparent"/>' + g + '</svg>';
}
function hCmp() {
  var h = '<div class="hlc"><span>Em 12 meses</span><span><i style="display:inline-block;width:8px;height:8px;border-radius:50%;background:#8FA3B8;margin-right:5px"></i>sem desconto · <i style="display:inline-block;width:8px;height:8px;border-radius:50%;background:#A78BFA;margin:0 5px"></i>com desconto · tracejado: bruto</span><span style="text-align:right">Diferença ajustada</span><span style="text-align:right">Veredito</span></div>';
  D.cmp.forEach(function (x, k) {
    var s = signif(x), ruim = (x[5] < 0) !== CMPINV[k];
    h += '<div class="hl"><div><b>' + cap(x[0].replace(' (R$)', '')) + '</b><span>bruto: ' + CMPF[k](x[1]) + ' × ' + CMPF[k](x[2]) + '</span></div>' + haltere(x, k, 330) +
      '<div class="dif"><b class="' + (s ? ruim ? 'dn' : 'up' : 'sb') + '">' + CMPD[k](x[5]) + '</b><span>' + CMPD[k](x[6]) + ' a ' + CMPD[k](x[7]) + '</span></div>' +
      '<div style="text-align:right"><span class="pill ' + (s ? ruim ? 'dn' : 'up' : '') + '">' + (s ? ruim ? 'piora' : 'melhora' : 'sem diferença clara') + '</span></div></div>';
  });
  return h;
}
function hCol() {
  var k = S.vis === 'rec' ? 2 : S.vis === 'volta' ? 3 : 1, f = S.vis === 'rec' ? 'T' : S.vis === 'volta' ? 'P' : 'N';
  var cores = D.faixas.map(function (x, i) { return i === 0 ? '#4ADE80' : '#A78BFA'; });
  return colunas({w: 424, h: 262, rot: D.faixas.map(function (x) { return x[0]; }), v: D.faixas.map(function (x) { return x[k]; }), f: f, val: true, cores: cores, lmax: 52, dc: 'fx', sel: S.fx >= 0 ? S.fx : undefined,
    tips: D.faixas.map(function (x) { return '<br>Clientes: ' + N(x[1]) + '<br>Receita 12m: ' + R2(x[2]) + '<br>Recompra 12m: ' + P(x[3]); })});
}
function hKpsDesc() {
  var rec = D.cmp[2], hab = D.cmp[4];
  return [
    {l: 'Clientes com 12 meses', v: D.clientes, f: 'N', s1: 'safras com um ano completo', s2: 'base da comparação', tip: 'Clientes que entraram na análise e já têm 12 meses de história depois da primeira compra.'},
    {l: 'Entraram com desconto', v: D.com_desc, f: 'P', s1: N(D.clientes * D.com_desc) + ' clientes', s2: 'cupom na primeira compra', tip: 'Parte dos novos clientes cuja primeira compra teve algum desconto.'},
    {l: 'Receita em 12 meses', v: D.receita, f: 'T', s1: 'por cliente, média geral', s2: 'recompra em 12 meses: <b class="ac">' + P(D.volta) + '</b>', tip: 'Receita dos 12 meses seguintes à primeira compra, por cliente.'},
    {l: 'Receita a menos com cupom', v: rec[5], f: 'T', neg: true, cor: '#F87171', s1: 'por cliente, comparação justa', s2: 'intervalo ' + R2(rec[6]) + ' a ' + R2(rec[7]), tip: 'Diferença entre clientes parecidos que entraram com e sem desconto (ponderação IPW).'},
    {l: 'Compras seguintes com desconto', v: hab[4], f: 'P', neg: true, cor: '#FBBF24', s1: 'de quem entrou com cupom', s2: 'contra <b>' + P(hab[3]) + '</b> sem cupom', tip: 'O cliente que entra com desconto continua comprando com desconto: o hábito custa margem.'}
  ].map(kpi).join('');
}
function hFechoDesc() {
  var lei = [], cor = [], ala = [], fs = D.faixas, sem = fs[0], ult = fs[fs.length - 1], v = D.cmp[0], r = D.cmp[2], dd = D.cmp[3], hab = D.cmp[4];
  if (S.fx >= 0) {
    var x = fs[S.fx];
    lei.push('Faixa <b>' + x[0] + '</b>: ' + N(x[1]) + ' clientes, <b>' + R2(x[2]) + '</b> em 12 meses e ' + P(x[3]) + ' de recompra' + (S.fx ? ', contra ' + R2(sem[2]) + ' e ' + P(sem[3]) + ' de quem entrou sem desconto.' : ': a referência para as outras faixas.'));
  } else lei.push('No bruto, quem entrou sem desconto gasta <b>' + R2(sem[2]) + '</b> em 12 meses; com mais de 30%, <b>' + R2(ult[2]) + '</b>.');
  lei.push('Comparando clientes parecidos, o cupom ' + (signif(v) ? 'muda' : '<b>não muda de forma clara</b>') + ' a recompra (' + pp(v[5]) + ', intervalo de ' + pp(v[6]) + ' a ' + pp(v[7]) + '), mas a receita cai <b class="dn">' + R2(-r[5]) + '</b> por cliente.');
  cor.push('O cliente se acostuma: <b>' + P(hab[4], 0) + '</b> das compras seguintes de quem entrou com cupom também têm desconto, contra ' + P(hab[3], 0) + '.');
  cor.push('Cada cliente que entra com cupom recebe <b>' + R2(dd[5]) + '</b> a mais de desconto no ano e compra ' + br(-D.cmp[1][5], 1) + ' dia a menos.');
  var melhor = 1; for (var i = 1; i < fs.length; i++) if (fs[i][2] > fs[melhor][2]) melhor = i;
  ala.push('Trocar o desconto de entrada por um <b>benefício na segunda compra</b>: a recompra não depende do cupom, e o hábito de desconto deixa de nascer junto com o cliente.');
  ala.push('Se o cupom de entrada ficar, a faixa <b>' + fs[melhor][0] + '</b> é a que mais preserva receita (' + R2(fs[melhor][2]) + ' em 12 meses): limitar o desconto a ela.');
  return fecho(lei, cor, ala, .35);
}
PAG.desc = {
  titulo: 'Desconto na entrada',
  sub: 'o que o cupom da primeira compra traz e o que cobra depois',
  controles: function () { return seg([['rec', 'Receita 12 meses'], ['volta', 'Recompra 12 meses'], ['n', 'Clientes']], S.vis, 'vis'); },
  rodape: function () { return 'Clientes de safra com 12 meses de história' + (S.fx >= 0 ? ' · faixa ' + D.faixas[S.fx][0] : ''); },
  render: function (el) {
    el.innerHTML = '<div class="kps" style="grid-template-columns:repeat(5,1fr);height:94px">' + hKpsDesc() + '</div>' +
      '<div class="dsg"><div class="vidro entra" style="animation-delay:.1s"><h3>' + VIS[S.vis] + ' por faixa de desconto<em>bruto · clique</em></h3>' + hCol() +
      '<div class="dsn">Verde: entrou sem desconto. No bruto, as faixas misturam loja, época e valor do pedido; a comparação justa ao lado corrige isso.</div></div>' +
      '<div class="vidro entra" style="animation-delay:.15s"><h3>Comparação justa: com × sem desconto na entrada<em>IPW · intervalo de 90%</em></h3>' + hCmp() + '</div></div>' +
      '<div style="margin-top:10px">' + hFechoDesc() + '</div>';
  },
  clique: function (a, v) {
    if (a === 'vis') S.vis = v; else if (a === 'fx') S.fx = S.fx === +v ? -1 : +v; else return;
    desenhar(true);
  },
  ajuda: {
    intro: 'O desconto na primeira compra traz o cliente, mas o que acontece nos 12 meses seguintes? A tela compara quem entrou com e sem cupom, primeiro no bruto e depois entre clientes parecidos.',
    itens: [
      ['Faixa de desconto na entrada', 'O desconto da primeira compra sobre o valor do pedido.', 'desconto ÷ (valor + desconto) da primeira compra, em faixas', 'Mostra se cupom maior traz cliente melhor ou pior.'],
      ['Receita e recompra em 12 meses', 'Quanto o cliente comprou e se voltou nos 12 meses depois da primeira compra.', 'soma do valor dos pedidos seguintes até 365 dias; recompra = ao menos um pedido nesse prazo', 'É o retorno do cupom: o que a entrada gerou depois.'],
      ['Comparação justa (IPW)', 'Clientes com e sem desconto equilibrados por loja, valor, turno, dia, mês e trimestre da primeira compra.', 'peso = 1 ÷ probabilidade de ter entrado como entrou (regressão logística), médias ponderadas', 'Separa o efeito do cupom do perfil de quem costuma usar cupom.'],
      ['Intervalo de 90%', 'A faixa de valores plausíveis para a diferença.', 'bootstrap: reamostragem dos clientes e novo cálculo, percentis 5 e 95', 'Se o intervalo cruza o zero, não há diferença clara.'],
      ['Hábito de desconto', 'Parte das compras seguintes que também tiveram desconto.', 'compras seguintes com desconto ÷ compras seguintes, por cliente', 'Mede o custo escondido: o cliente aprende a esperar o cupom.']
    ],
    uso: ['Troque a medida no topo: receita, recompra ou número de clientes por faixa.', 'Clique numa faixa para compará-la com quem entrou sem desconto.', 'Passe o mouse nos halteres para ver bruto, ajustado e intervalo.'],
    lim: ['A comparação ajusta pelo que a base registra; o que não está nela (indicação, motivo da compra) pode pesar.', 'Só entram clientes de safra com 12 meses completos até a posição.']
  }
};
