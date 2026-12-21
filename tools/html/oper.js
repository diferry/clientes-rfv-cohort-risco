/* Operacao e abandono: a entrega lenta tira o cliente? No bruto parece que nao; comparando o cliente com ele mesmo, sim.
   D.lojas[loja]: {tempo, lenta, cancel, pedidos, per: [% acima de 75 min por periodo], garg: [pedidos acima de 75 min por gargalo],
   serie, serie_lenta: por mes}. D.efeito: [faixa, volta em 60 dias bruta, efeito dentro do cliente (p.p.), ic 5%, ic 95%, pedidos]. */
css('.opg{display:grid;grid-template-columns:372px 1fr 360px;gap:10px;height:366px;margin-top:10px}' +
  '.opg .vidro{padding:11px 13px}.opg h3{margin-bottom:6px}' +
  '.opn{font-size:10px;color:var(--mut);line-height:1.35;margin-top:4px;white-space:normal}' +
  '.opr{display:flex;align-items:center;gap:14px;margin-top:4px}.opr .lgv{flex:1;min-width:0}' +
  '.opr .lgv div{display:flex;align-items:center;gap:7px;font-size:11px;height:22px;color:var(--cor)}.opr .lgv i{width:9px;height:9px;border-radius:3px;flex:0 0 9px}' +
  '.opr .lgv b{margin-left:auto;font-weight:600;color:var(--txt)}.opr .lgv span{color:var(--mut);font-size:10px;width:38px;text-align:right}');
var LOJAS = Object.keys(D.lojas);
var GCOR = ['#FBBF24', '#A78BFA', '#8AD4FF'];
S.loja = hp('loja') || 'Todas';
if (!D.lojas[S.loja]) S.loja = 'Todas';
function serieOk(k) {
  var s = D.lojas[S.loja][k], v = [], r = [];
  s.forEach(function (x, i) { if (x !== null && x !== undefined) { v.push(x); r.push(D.meses[i]); } });
  return {v: v, r: r};
}
function rotFaixa(f) { return f.replace(' min', ''); }
/* efeito dentro do cliente: barras a partir do zero com bigodes do intervalo de 90% */
function grafEfeito(W, H) {
  var pl = 40, pr = 8, pt = 14, pb = 30, n = D.efeito.length, mn = 0, mx = 0, g = '';
  D.efeito.forEach(function (x) { mn = Math.min(mn, x[3]); mx = Math.max(mx, x[4]); });
  mn = Math.floor(mn) - .5; mx = Math.ceil(mx) + .5;
  var Y = function (v) { return pt + (mx - v) / (mx - mn) * (H - pt - pb); }, bw = (W - pl - pr) / n, w = Math.min(bw * .5, 34);
  for (var t = Math.ceil(mn); t <= Math.floor(mx); t++) g += '<line x1="' + pl + '" x2="' + (W - pr) + '" y1="' + Y(t) + '" y2="' + Y(t) + '" stroke="' + (t ? '#1D3450' : '#5F7388') + '" stroke-width="' + (t ? .6 : 1) + '"/><text x="' + (pl - 6) + '" y="' + (Y(t) + 3) + '" text-anchor="end" fill="#5F7388" font-size="9.5">' + (t > 0 ? '+' : t < 0 ? '−' : '') + Math.abs(t) + '</text>';
  g += '<text x="4" y="' + (pt - 4) + '" fill="#5F7388" font-size="9">p.p.</text>';
  D.efeito.forEach(function (x, i) {
    var cx = pl + bw * i + bw / 2, v = x[2], neg = x[4] < 0, pos = x[3] > 0, cor = neg ? '#F87171' : pos ? '#4ADE80' : '#5F7388';
    var y0 = Y(Math.max(v, 0)), hh = Math.max(Math.abs(Y(v) - Y(0)), 1.5);
    g += '<rect class="barra' + (v < 0 ? ' baixo' : '') + '" x="' + (cx - w / 2) + '" y="' + y0 + '" width="' + w + '" height="' + hh + '" rx="3" fill="' + cor + '" opacity="' + (neg || pos ? .9 : .5) + '" style="animation-delay:' + (i * .04) + 's"/>';
    g += '<g class="surge"><line x1="' + cx + '" x2="' + cx + '" y1="' + Y(x[4]) + '" y2="' + Y(x[3]) + '" stroke="#E8EEF5" stroke-width="1.3"/><line x1="' + (cx - 6) + '" x2="' + (cx + 6) + '" y1="' + Y(x[4]) + '" y2="' + Y(x[4]) + '" stroke="#E8EEF5" stroke-width="1.3"/><line x1="' + (cx - 6) + '" x2="' + (cx + 6) + '" y1="' + Y(x[3]) + '" y2="' + Y(x[3]) + '" stroke="#E8EEF5" stroke-width="1.3"/></g>';
    g += '<text class="surge" x="' + cx + '" y="' + (v < 0 ? Y(x[3]) + 12 : Y(x[4]) - 5) + '" text-anchor="middle" fill="' + (neg || pos ? cor : '#8FA3B8') + '" font-size="10" font-weight="700">' + (v >= 0 ? '+' : '−') + br(Math.abs(v), 1) + '</text>';
    g += '<text x="' + cx + '" y="' + (H - 16) + '" text-anchor="middle" fill="#8FA3B8" font-size="9.5">' + rotFaixa(x[0]) + '</text>';
    var tt = '<b>' + x[0] + '</b><br>Efeito na volta em 60 dias: ' + (v >= 0 ? '+' : '−') + br(Math.abs(v), 2) + ' p.p.<br>Intervalo de 90%: ' + br(x[3], 2) + ' a ' + br(x[4], 2) + ' p.p.<br>' + N(x[5]) + ' pedidos' + (neg ? '<br><span class=tw>O mesmo cliente volta menos depois de uma entrega nesta faixa.</span>' : '');
    g += '<rect x="' + (pl + bw * i) + '" y="0" width="' + bw + '" height="' + H + '" fill="transparent" data-tip="' + tt + '"/>';
  });
  g += '<text x="' + ((W + pl) / 2) + '" y="' + (H - 3) + '" text-anchor="middle" fill="#5F7388" font-size="9">minutos de entrega</text>';
  return '<svg width="' + W + '" height="' + H + '" style="display:block;overflow:visible">' + g + '</svg>';
}
function hBruto() {
  var v = D.efeito.map(function (x) { return x[1]; });
  return colunas({w: 346, h: 262, rot: D.efeito.map(function (x) { return rotFaixa(x[0]); }), v: v, f: 'P', val: true, max: .8, cor: '#8FA3B8', lmax: 30,
    tips: D.efeito.map(function (x) { return '<br>' + N(x[5]) + ' pedidos'; })});
}
function hDir() {
  var l = D.lojas[S.loja], tot = soma(l.garg), h = '<h3>Acima de 75 min por período<em>' + S.loja + '</em></h3>';
  h += barrasH(D.periodos.map(function (p, i) { return {n: p, v: l.per[i], cor: i ? 'linear-gradient(90deg,#92400e,#FBBF24)' : 'linear-gradient(90deg,#2A75B8,#8AD4FF)', tip: '<b>' + p + '</b><br>' + P(l.per[i]) + ' das entregas acima de 75 min'}; }), {f: 'P', wn: 118, mx: Math.max(l.per[0], l.per[1]) * 1.15, alt: 24});
  h += '<h3 style="margin-top:12px">Onde está o atraso<em>gargalo dos pedidos acima de 75 min</em></h3><div class="opr">' +
    rosca(D.gargalos.map(function (g, i) { return {n: g, v: l.garg[i], cor: GCOR[i]}; }), {r: 62, e: 15, f: 'N', centro: '<b class="num" style="font-size:18px">' + N(tot) + '</b><span style="font-size:9.5px;color:var(--sub)">pedidos</span>'}) +
    '<div class="lgv">' + D.gargalos.map(function (g, i) { return '<div><i style="background:' + GCOR[i] + '"></i>' + g + '<b>' + N(l.garg[i]) + '</b><span>' + P(tot ? l.garg[i] / tot : 0, 0) + '</span></div>'; }).join('') + '</div></div>';
  return h;
}
function hKpsOper() {
  var l = D.lojas[S.loja], t = serieOk('serie'), s = serieOk('serie_lenta'), tot = soma(l.garg), gi = l.garg.indexOf(Math.max.apply(null, l.garg)), td = D.lojas.Todas;
  var cmp = function (v, ref, f, inv) { return S.loja === 'Todas' ? '' : pil(dlt(v, ref), inv) + ' <em>vs rede</em>'; };
  return [
    {l: 'Tempo médio de entrega', v: l.tempo, f: 'M', s1: 'último mês: ' + MI(t.v[t.v.length - 1]), s2: cmp(l.tempo, td.tempo, 'M', true), s: t.v, sr: t.r, st: 'Tempo médio por mês', tip: 'Minutos entre o pedido e a entrega, só pedidos com entrega registrada. Clique para ver mês a mês.'},
    {l: 'Entregas acima de 75 min', v: l.lenta, f: 'P', neg: l.lenta > .1, s1: 'último mês: ' + P(s.v[s.v.length - 1]), s2: cmp(l.lenta, td.lenta, 'P', true), s: s.v, sr: s.r, st: 'Acima de 75 min por mês', tip: 'A partir de 75 minutos o mesmo cliente passa a voltar menos (gráfico do centro). Clique para ver mês a mês.'},
    {l: 'Pedidos cancelados', v: l.cancel, f: 'P', s1: 'de todos os pedidos', s2: cmp(l.cancel, td.cancel, 'P', true), tip: 'Pedidos cancelados ÷ pedidos. Cancelamento não mostrou efeito claro na volta.'},
    {l: 'Pedidos com entrega', v: l.pedidos, f: 'N', s1: N(l.pedidos * l.lenta) + ' acima de 75 min', s2: S.loja === 'Todas' ? LOJAS.length - 1 + ' lojas' : P(l.pedidos / td.pedidos) + ' da rede', tip: 'Pedidos não cancelados com tempo de entrega registrado.'},
    {l: 'Gargalo principal', v: tot ? l.garg[gi] / tot : 0, f: 'P', cor: GCOR[gi], s1: '<b style="color:' + GCOR[gi] + '">' + D.gargalos[gi] + '</b>', s2: 'dos pedidos acima de 75 min', tip: 'Etapa que mais segurou os pedidos acima de 75 minutos.'}
  ].map(kpi).join('');
}
function hFechoOper() {
  var l = D.lojas[S.loja], e = D.efeito, lei = [], cor = [], ala = [];
  var rap = e[0], len = e.filter(function (x) { return x[4] < 0; }), tot = soma(l.garg), gi = l.garg.indexOf(Math.max.apply(null, l.garg));
  var lentos = e.filter(function (x, i) { return i >= 4; }), bl = 0, nl = 0; lentos.forEach(function (x) { bl += x[1] * x[5]; nl += x[5]; });
  lei.push('No bruto, quem recebe acima de 75 min volta <b>' + P(bl / nl, 0) + '</b> das vezes, tanto quanto quem recebe em até 30 min (' + P(rap[1], 0) + '): parece não importar.');
  lei.push('Com o cliente comparado a ele mesmo, a entrega de ' + len.map(function (x) { return x[0]; }).join(' e de ') + ' tira <b class="dn">' + len.map(function (x) { return br(-x[2], 1); }).join(' e ') + ' p.p.</b> da volta em 60 dias: o cliente frequente tolera o atraso e esconde o efeito.');
  cor.push('<b>' + D.gargalos[gi] + '</b> responde por ' + P(tot ? l.garg[gi] / tot : 0, 0) + ' dos pedidos acima de 75 min' + (S.loja === 'Todas' ? ' na rede' : ' na ' + S.loja) + ': é onde agir primeiro.');
  var pior = l.per[1] > l.per[0] ? 1 : 0;
  cor.push('De ' + D.periodos[pior] + ', ' + P(l.per[pior]) + ' das entregas passam de 75 min, contra ' + P(l.per[1 - pior]) + ' de ' + D.periodos[1 - pior] + '.');
  ala.push('Entrega em até 30 min <b class="up">soma ' + pp(rap[2] / 100) + '</b> na volta do mesmo cliente: prazo curto é ferramenta de retenção, não só de operação.');
  var mel = null, pi = null; LOJAS.forEach(function (k) { if (k === 'Todas') return; var x = D.lojas[k]; if (!mel || x.lenta < D.lojas[mel].lenta) mel = k; if (!pi || x.lenta > D.lojas[pi].lenta) pi = k; });
  if (S.loja === mel) ala.push('<b>' + mel + '</b> é a referência da rede: ' + P(l.lenta) + ' acima de 75 min, contra ' + P(D.lojas[pi].lenta) + ' da ' + pi + '. Levar a rotina dela para as outras lojas.');
  else ala.push((S.loja === 'Todas' || S.loja === pi ? '<b>' + pi + '</b> tem ' + P(D.lojas[pi].lenta) + ' acima de 75 min' : '<b>' + S.loja + '</b> tem ' + P(l.lenta) + ' acima de 75 min') + '; levar ao padrão da ' + mel + ' (' + P(D.lojas[mel].lenta) + ') protege a volta dos clientes mais frequentes.');
  return fecho(lei, cor, ala, .35);
}
PAG.oper = {
  titulo: 'Operação e abandono',
  sub: 'a entrega lenta tira o cliente?',
  controles: function () { return seg(LOJAS.map(function (k) { return [k, k]; }), S.loja, 'loja'); },
  rodape: function () { return 'Loja: ' + S.loja + ' · efeito na volta medido na rede toda (volta em 60 dias)'; },
  render: function (el) {
    el.innerHTML = '<div class="kps" style="grid-template-columns:repeat(5,1fr);height:94px">' + hKpsOper() + '</div>' +
      '<div class="opg"><div class="vidro entra" style="animation-delay:.1s"><h3>Bruto: volta em 60 dias<em>por faixa de entrega</em></h3>' + hBruto() +
      '<div class="opn">Faixas de minutos. Todas perto de 58%: olhando o bruto, o atraso não parece pesar.</div></div>' +
      '<div class="vidro entra" style="animation-delay:.15s"><h3>Dentro do cliente: efeito na volta<em>p.p. · intervalo de 90%</em></h3>' + grafEfeito(436, 300) +
      '<div class="opn">Vermelho: o mesmo cliente volta menos depois dessa entrega; cinza: sem efeito claro.</div></div>' +
      '<div class="vidro entra" style="animation-delay:.2s">' + hDir() + '</div></div>' +
      '<div style="margin-top:10px">' + hFechoOper() + '</div>';
  },
  clique: function (a, v) {
    if (a === 'loja') S.loja = v; else return;
    desenhar(true);
  },
  ajuda: {
    intro: 'A entrega lenta faz o cliente ir embora? No bruto parece que não, porque quem pede muito tolera atraso. Comparando cada cliente com ele mesmo, o efeito aparece: é o paradoxo de Simpson.',
    itens: [
      ['Volta em 60 dias (bruta)', 'Parte dos pedidos seguida de nova compra do mesmo cliente em até 60 dias, por faixa de tempo de entrega.', 'pedidos com nova compra em 60 dias ÷ pedidos da faixa', 'Mostra a leitura ingênua: todas as faixas parecem iguais.'],
      ['Efeito dentro do cliente', 'Quanto a chance de voltar muda depois de uma entrega nessa faixa, comparando o cliente com ele mesmo.', 'volta depois do pedido − volta média do próprio cliente, na média da faixa; só clientes com entregas em mais de uma faixa; intervalo por bootstrap de clientes', 'Separa o efeito do atraso do perfil de quem pede muito.'],
      ['Paradoxo de Simpson', 'Uma relação que some ou se inverte quando os grupos são misturados.', 'clientes frequentes recebem mais entregas lentas e voltam mais de qualquer jeito', 'Explica por que o bruto engana e por que comparar o cliente com ele mesmo.'],
      ['Período da semana', 'Parte das entregas acima de 75 min de segunda a quinta e de sexta a domingo.', 'entregas acima de 75 min ÷ entregas do período', 'Mostra quando reforçar a equipe.'],
      ['Gargalo', 'Etapa que segurou o pedido: cozinha, espera do motoboy ou o trajeto.', 'registro de situação do pedido no sistema, só para os pedidos acima de 75 min', 'Diz onde agir: produção, escala de motoboys ou área de entrega.']
    ],
    uso: ['Escolha a loja no topo: cartões, período e gargalo mudam; o efeito na volta é da rede.', 'Clique nos cartões de tempo para ver a série mês a mês.', 'Passe o mouse nas barras do centro para ver o intervalo de cada faixa.'],
    lim: ['O efeito é médio na rede; uma loja sozinha não tem pedidos suficientes para medir com segurança.', 'Pedidos sem tempo de entrega registrado ficam fora.']
  }
};
