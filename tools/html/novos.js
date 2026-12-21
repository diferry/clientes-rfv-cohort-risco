/* Novos clientes: positivar (fazer a segunda compra), quando agir e quanto tempo o cliente fica.
   D.jan: [dias, % acumulada das segundas compras, % dos novos que ja positivaram, chance de positivar para quem ainda nao voltou].
   D.curvas[recorte]: [[grupo, sobrevivencia em D.dias_perm]]; D.resumo: [recorte, grupo, clientes, dias de vida no 1o ano, ativos em 6 meses, ativos em 1 ano].
   D.lista: [nome, loja de entrada, dias desde a primeira compra, chance de positivar] dos clientes na janela de 90 dias.
   D.funil.etapas: [etapa, dias com compra, clientes, mediana de dias ate chegar, % do total, % da etapa anterior], no 1o ano de cada novo. */
css('.nvg{display:grid;grid-template-columns:400px 1fr 390px;gap:10px;height:366px;margin-top:10px}' +
  '.nvg .vidro{padding:11px 13px}.nvg h3{margin-bottom:6px}' +
  '.nvd{display:flex;gap:6px;margin:4px 0 6px}.nvd div{flex:1;padding:5px 8px;border-radius:10px;background:rgba(14,31,51,.7);border:1px solid var(--bor)}' +
  '.nvd b{display:block;font-size:14px}.nvd span{display:block;font-size:9.5px;color:var(--mut);white-space:nowrap}' +
  '.nvf{display:grid;grid-template-columns:repeat(5,1fr);gap:5px;margin-bottom:7px}' +
  '.nvf div{padding:5px 6px;border-radius:10px;background:rgba(14,31,51,.7);border:1px solid var(--bor);cursor:pointer;text-align:center;transition:.2s}' +
  '.nvf div:hover{border-color:rgba(138,212,255,.45)}.nvf div.on{border-color:rgba(138,212,255,.7);box-shadow:0 0 12px rgba(138,212,255,.18);background:rgba(23,55,92,.7)}' +
  '.nvf b{display:block;font-size:14px}.nvf span{display:block;font-size:9px;color:var(--mut);white-space:nowrap}' +
  'table.t.nvl td{padding:2px 6px;font-size:11px;line-height:17px}table.t.nvl th{padding:0 6px 5px}' +
  'table.t.nvr td{padding:3px 6px;font-size:11px}table.t.nvr th{padding:0 6px 5px}' +
  '.nvl td:first-child{max-width:150px;overflow:hidden;text-overflow:ellipsis}' +
  '.nvc{display:inline-block;width:44px;height:6px;border-radius:4px;background:var(--chip);margin-right:6px;vertical-align:1px;overflow:hidden}.nvc i{display:block;height:100%;border-radius:4px;background:linear-gradient(90deg,#92400e,var(--warn))}' +
  '.nvm{display:flex;gap:5px;margin:0 0 6px}.nvm .chip{font-size:9.5px;padding:2px 9px}');
var REC = [['positivou em 90 dias', 'Positivou'], ['desconto na entrada', 'Desconto'], ['loja de entrada', 'Loja'], ['entrega da 1ª compra', 'Entrega']];
var FXN = [[0, 7, '0 a 7 dias'], [8, 14, '8 a 14'], [15, 30, '15 a 30'], [31, 60, '31 a 60'], [61, 90, '61 a 90']];
var UPN = 5; /* premissa de lembrete: +5 p.p. de positivacao (a mesma do simulador de campanhas, contato + cupom) */
S.dia = hn('dia', 14);
S.rec = hp('rec') || REC[0][0];
S.fx = hn('fx', 1);
S.vis = hp('vis') === 'funil' ? 'funil' : 'jan';
var FUC = ['#8AD4FF', '#6CC0F5', '#5AAEEB', '#A78BFA', '#FBBF24', '#4ADE80'];
function jan(d) { for (var i = 0; i < D.jan.length; i++) if (D.jan[i][0] === d) return D.jan[i]; return null; }
function faixaDe(d) { for (var k = 0; k < FXN.length; k++) if (d >= FXN[k][0] && d <= FXN[k][1]) return k; return FXN.length - 1; }
function naFaixa(k) { return D.lista.filter(function (x) { return x[2] >= FXN[k][0] && x[2] <= FXN[k][1]; }); }
function somaChance(a) { return soma(a.map(function (x) { return x[3]; })); }
function corGrupo(i) { return ['#8AD4FF', '#A78BFA', '#4ADE80', '#FBBF24'][i % 4]; }
function hJan() {
  var rot = [], ch = [], sg = [], tips = [];
  D.jan.forEach(function (x) { if (x[0] > 90) return; rot.push(String(x[0])); tips.push('dia ' + x[0] + ' sem voltar'); ch.push(x[3]); sg.push(x[1]); });
  var j = jan(S.dia) || D.jan[0], j0 = D.jan[0];
  return '<h3>Quando agir<em>clique num dia</em><span class="lg" style="margin-left:auto;gap:9px"><span><i style="background:#FBBF24"></i>chance de voltar</span><span><i class="ln" style="background:#8AD4FF"></i>segundas já feitas</span></span></h3>' +
    '<div class="nvd"><div><span>dia escolhido</span><b class="ac">' + S.dia + ' dias</b></div><div><span>chance de ainda voltar</span><b class="wa">' + P(j[3] || 0) + '</b></div><div><span>segundas compras já feitas</span><b>' + P(j[1] || 0, 0) + '</b></div></div>' +
    linhas({w: 372, h: 212, rot: rot, rotTip: tips, cada: 10, f: 'P', max: 1, mk: S.dia, dc: 'dia', pl: 36,
      s: [{n: 'Chance de voltar', v: ch, cor: '#FBBF24', area: true}, {n: 'Segundas compras já feitas', v: sg, cor: '#8AD4FF', fino: true}]}) +
    '<div class="fxn" style="margin-top:6px">No dia da primeira compra a chance de positivar é ' + P(j0[3], 0) + '; cada dia de silêncio a reduz.</div>';
}
function hVis() {
  return '<div class="nvm">' + [['jan', 'Quando agir'], ['funil', 'Funil de positivação']].map(function (x) {
    return '<span class="chip' + (S.vis === x[0] ? ' on' : '') + '" data-c="vis|' + x[0] + '">' + x[1] + '</span>';
  }).join('') + '</div>';
}
function curto(e) { var i = e.indexOf(' ('); return i < 0 ? e : e.slice(0, i); }
function vaza() { var et = D.funil.etapas, m = 1; for (var k = 2; k < et.length; k++) if (et[k][5] < et[m][5]) m = k; return m; }
function hFunil() {
  var et = D.funil.etapas, n0 = et[0][2], mv = vaza(), W = 374, cx = 112, wM = 212, eh = 40, gp = 11, x0 = 234, id = uid();
  var g = '<defs>' + FUC.map(function (c, j) { return '<linearGradient id="' + id + j + '" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="' + c + '" stop-opacity=".55"/><stop offset=".5" stop-color="' + c + '"/><stop offset="1" stop-color="' + c + '" stop-opacity=".55"/></linearGradient>'; }).join('') + '</defs>';
  var lar = function (k) { return Math.max(wM * Math.sqrt(et[k][2] / n0), 34); };
  for (var k = 0; k < et.length; k++) {
    var e = et[k], y = 2 + k * (eh + gp), a = lar(k), b = k < et.length - 1 ? Math.max(lar(k + 1), a * .55) : a * .8, ult = k === et.length - 1, perde = ult ? 0 : e[2] - et[k + 1][2];
    var tp = '<b>' + e[0] + '</b><br>' + N(e[2]) + ' clientes · ' + P(e[4], e[4] < .1 ? 1 : 0) + ' dos novos' +
      (k ? '<br>' + P(e[5], 0) + ' de quem chegou à etapa anterior<br>mediana de ' + br(e[3], 0) + ' dias desde a 1ª compra' : '<br>novos com pelo menos 1 ano de história') +
      (ult ? '' : '<br><span class=dn>' + N(perde) + ' pararam aqui</span>');
    g += '<path class="surge" style="animation-delay:' + (k * .1).toFixed(2) + 's" d="M' + (cx - a / 2) + ' ' + y + 'L' + (cx + a / 2) + ' ' + y + 'L' + (cx + b / 2) + ' ' + (y + eh) + 'L' + (cx - b / 2) + ' ' + (y + eh) + 'Z" fill="url(#' + id + k + ')" stroke="' + FUC[k] + '" stroke-opacity=".7" data-tip="' + tp + '"/>';
    if (a > 96) g += '<text class="surge" pointer-events="none" x="' + cx + '" y="' + (y + 14) + '" text-anchor="middle" fill="#04121f" font-size="10" font-weight="700">' + curto(e[0]) + '</text>';
    g += '<text class="surge" pointer-events="none" x="' + cx + '" y="' + (y + (a > 96 ? 28 : 21)) + '" text-anchor="middle" fill="#04121f" font-size="' + (a > 50 ? 12 : 10) + '" font-weight="800">' + N(e[2]) + '</text>';
    g += '<g data-tip="' + tp + '"><rect x="' + (x0 - 4) + '" y="' + y + '" width="' + (W - x0 + 4) + '" height="' + eh + '" fill="transparent"/>' +
      '<text x="' + x0 + '" y="' + (y + 12) + '" fill="' + FUC[k] + '" font-size="13" font-weight="800">' + P(e[4], e[4] < .1 ? 1 : 0) + '<tspan fill="#C5D2E0" font-size="10" font-weight="600" dx="5">' + curto(e[0]) + '</tspan></text>' +
      '<text x="' + x0 + '" y="' + (y + 24) + '" fill="#8FA3B8" font-size="9.5">' + (k ? (e[1] > 3 ? e[1] + '+ dias · ' : '') + 'mediana ' + br(e[3], 0) + ' dias' : 'entraram, base do funil') + '</text>' +
      '<text x="' + x0 + '" y="' + (y + 35) + '" fill="' + (ult ? '#4ADE80' : '#F87171') + '" font-size="9.5" font-weight="600">' + (ult ? 'topo da carteira' : '− ' + N(perde) + ' param aqui') + '</text></g>';
  }
  for (k = 1; k < et.length; k++) {
    var yb = 2 + k * (eh + gp) - gp / 2, c1 = et[k][5], ruim = k === mv;
    g += '<g class="surge" pointer-events="none" style="animation-delay:' + (k * .1 + .25).toFixed(2) + 's"><rect x="' + (cx - 40) + '" y="' + (yb - 8) + '" width="80" height="16" rx="8" fill="' + (ruim ? '#3a1218' : '#081424') + '" stroke="' + (ruim ? '#F87171' : '#2A4566') + '"/><text x="' + cx + '" y="' + (yb + 3.5) + '" text-anchor="middle" fill="' + (ruim ? '#F87171' : '#C5D2E0') + '" font-size="9.5" font-weight="700">' + P(c1, 0) + ' avançam</text></g>';
  }
  var H = 2 + et.length * (eh + gp) - gp + 2;
  return '<h3>Funil de positivação<em>dias com compra no 1º ano</em></h3>' +
    '<svg width="' + W + '" height="' + H + '" style="display:block;overflow:visible;margin-top:4px">' + g + '</svg>';
}
function hPerm() {
  var cv = D.curvas[S.rec] || [], rot = D.dias_perm.map(function (d) { return String(Math.round(d / 30.4)) + 'm'; }), tips = D.dias_perm.map(function (d) { return 'dia ' + d; });
  var s = cv.map(function (g, i) { return {n: g[0], v: g[1], cor: corGrupo(i), area: i === 0}; });
  var res = D.resumo.filter(function (x) { return x[0] === S.rec; });
  var t = '<table class="t nvr"><tr><th>Grupo</th><th>Clientes</th><th>Dias de vida</th><th>Ativos 6m</th><th>Ativos 1 ano</th></tr>' + res.map(function (x) {
    var i = 0; cv.forEach(function (g, k) { if (g[0] === x[1]) i = k; });
    return '<tr><td><span style="color:' + corGrupo(i) + '">●</span> ' + x[1] + '</td><td>' + N(x[2]) + '</td><td>' + br(x[3], 0) + '</td><td>' + P(x[4]) + '</td><td>' + P(x[5]) + '</td></tr>';
  }).join('') + '</table>';
  return '<h3>Quanto tempo fica<em>ainda na base ativa depois do dia 90</em></h3>' +
    linhas({w: 400, h: 196, rot: rot, rotTip: tips, cada: 4, f: 'P', max: Math.min(1, teto(1.04 * Math.max.apply(null, cv.map(function (g) { return Math.max.apply(null, g[1]); })))), pl: 36, s: s}) + '<div style="margin-top:6px">' + t + '</div>';
}
function hLista() {
  var a = naFaixa(S.fx).slice().sort(function (x, y) { return y[3] - x[3]; });
  var h = '<h3>Na janela agora<em>' + N(D.na_janela) + ' clientes, nomes fictícios</em></h3><div class="nvf">' + FXN.map(function (f, k) {
    var b = naFaixa(k);
    return '<div data-c="fx|' + k + '" class="' + (k === S.fx ? 'on' : '') + '"><span>' + f[2] + '</span><b class="num">' + N(b.length) + '</b><span>esperadas ' + br(somaChance(b), 1) + '</span></div>';
  }).join('') + '</div>';
  h += '<div class="rol" style="height:250px"><table class="t nvl"><tr><th>Cliente</th><th>Loja</th><th>Dias</th><th>Chance</th></tr>' + a.map(function (x) {
    return '<tr><td>' + x[0] + '</td><td>' + x[1] + '</td><td>' + x[2] + '</td><td><span class="nvc"><i style="width:' + Math.min(100, x[3] / .3 * 100).toFixed(0) + '%"></i></span>' + P(x[3], 0) + '</td></tr>';
  }).join('') + (a.length ? '' : '<tr><td colspan="4" class="mu">Ninguém nesta faixa hoje.</td></tr>') + '</table></div>';
  return h;
}
function hKpsN() {
  var j14 = jan(14), j30 = jan(30);
  return [
    {l: 'Positivam em 90 dias', v: D.positiva_90, f: 'P', s1: 'de ' + N(D.decididos) + ' novos com 90 dias', s2: 'a 1ª compra não prevê quem volta', tip: 'Parte dos novos clientes que fez a segunda compra em até 90 dias. Modelos com os dados da primeira compra acertam pouco mais que o acaso (AUC 0,51).'},
    {l: 'Mediana até a 2ª compra', v: D.mediana_segunda, f: 'N', s1: 'dias, entre quem positivou', s2: '<b class="ac">' + P(j14[1], 0) + '</b> das segundas em 14 dias', tip: 'Metade das segundas compras acontece até esse dia.'},
    {l: 'Na janela agora', v: D.na_janela, f: 'N', s1: 'novos com menos de 90 dias', s2: 'sem segunda compra ainda', tip: 'Clientes que fizeram só a primeira compra e ainda estão dentro da janela de 90 dias.'},
    {l: 'Positivações esperadas', v: D.esperadas, f: 'N', s1: 'sem ação nenhuma', s2: 'chance média ' + P(D.na_janela ? D.esperadas / D.na_janela : 0, 0), tip: 'Soma da chance de positivar de cada cliente na janela, dado o tempo de silêncio dele.'},
    {l: 'Chance aos 30 dias', v: j30[3], f: 'P', cor: '#FBBF24', s1: 'para quem ainda não voltou', s2: 'era ' + P(D.jan[0][3], 0) + ' no dia 0', tip: 'Depois de 30 dias de silêncio, a chance de positivar cai a menos da metade da inicial.'}
  ].map(kpi).join('');
}
function hFechoN() {
  var lei = [], cor = [], ala = [], j = jan(S.dia) || D.jan[0], b = naFaixa(S.fx), esp = somaChance(b);
  var res = D.resumo.filter(function (x) { return x[0] === S.rec; }), mel = null, pio = null;
  res.forEach(function (x) { if (!mel || x[5] > mel[5]) mel = x; if (!pio || x[5] < pio[5]) pio = x; });
  lei.push('Só <b>' + P(D.positiva_90, 0) + '</b> dos novos voltam em 90 dias; no dia ' + S.dia + ' de silêncio, quem não voltou ainda tem <b class="wa">' + P(j[3] || 0) + '</b> de chance.');
  var et = D.funil.etapas, mv = vaza();
  if (S.vis === 'funil') lei.push('Maior vazamento do funil: da ' + curto(et[mv - 1][0]) + ' para a ' + curto(et[mv][0]) + ' só <b class="dn">' + P(et[mv][5], 0) + '</b> chegam' + (mv + 1 < et.length ? '; quem passa dela segue em ' + P(et[mv + 1][5], 0) : '') + '.');
  if (mel && pio && mel !== pio) lei.push('Depois de 1 ano, o grupo <b>' + mel[1] + '</b> ainda tem ' + P(mel[5]) + ' na base ativa; o grupo <b>' + pio[1] + '</b>, ' + P(pio[5]) + '.');
  if (S.vis === 'funil') cor.push('O funil vaza na ' + curto(et[mv][0]) + ': <b>' + N(et[mv - 1][2] - et[mv][2]) + ' novos</b> pararam ali no 1º ano; é onde a régua de silêncio deve atuar.');
  if (S.fx >= 3) cor.push('Na faixa de ' + FXN[S.fx][2] + ' a chance já é baixa: <b>' + N(b.length) + ' clientes</b> para ' + br(esp, 1) + ' positivações; lembrete de custo zero, não cupom.');
  else cor.push('Agir antes dos 30 dias: depois disso a chance de positivar cai a <b>' + P(jan(30)[3], 0) + '</b>.');
  if (S.rec === 'desconto na entrada') cor.push('Quem entra com desconto fica menos: o cupom de entrada traz cliente que não fica (tela Desconto).');
  ala.push('Faixa ' + FXN[S.fx][2] + ': <b>' + N(b.length) + ' clientes</b>, ' + br(esp, 1) + ' positivações esperadas sem ação; um lembrete que some +' + UPN + ' p.p. busca <b class="up">+' + br(b.length * UPN / 100, 1) + '</b>.');
  ala.push('Régua por dias de silêncio (7, 14 e 30): o gatilho é o tempo, não o perfil da primeira compra.');
  return fecho(lei, cor, ala, .35);
}
PAG.novos = {
  titulo: 'Novos clientes',
  sub: 'positivar é fazer a segunda compra',
  controles: function () { return '<span class="mu" style="font-size:10.5px;margin-right:2px">permanência por</span>' + seg(REC, S.rec, 'rec'); },
  rodape: function () { return 'Janela: ' + FXN[S.fx][2] + ' sem voltar · dia escolhido: ' + S.dia; },
  render: function (el) {
    el.innerHTML = '<div class="kps" style="grid-template-columns:repeat(5,1fr);height:94px">' + hKpsN() + '</div>' +
      '<div class="nvg"><div class="vidro entra" style="animation-delay:.1s">' + hVis() + (S.vis === 'funil' ? hFunil() : hJan()) + '</div>' +
      '<div class="vidro entra" style="animation-delay:.15s">' + hPerm() + '</div>' +
      '<div class="vidro entra" style="animation-delay:.2s">' + hLista() + '</div></div>' +
      '<div style="margin-top:10px">' + hFechoN() + '</div>';
  },
  clique: function (a, v) {
    if (a === 'dia') { S.dia = +v; S.fx = faixaDe(S.dia); }
    else if (a === 'fx') S.fx = +v;
    else if (a === 'rec') S.rec = v;
    else if (a === 'vis') S.vis = v;
    else return;
    desenhar(true);
  },
  ajuda: {
    intro: 'O novo cliente só vira cliente quando faz a segunda compra (positivar). A tela mostra quando agir, quanto tempo cada grupo fica e quem está na janela agora.',
    itens: [
      ['Chance de voltar', 'Para quem fez a primeira compra e ainda não voltou depois de N dias, a chance de fazer a segunda compra até o dia 90.', 'novos que positivaram entre o dia N e o dia 90 ÷ novos ainda sem segunda compra no dia N', 'Diz quando o lembrete ainda tem chance de virar compra.'],
      ['Segundas já feitas', 'Parte das segundas compras (dos que positivaram) que já aconteceu até o dia N.', 'segundas compras até o dia N ÷ todas as segundas compras', 'Mostra o ritmo natural: metade em poucas semanas.'],
      ['Permanência', 'Parte de cada grupo que ainda está na base ativa a cada semana depois do dia 90 (curva de sobrevivência).', 'Kaplan-Meier: cliente sai da base ativa no dia em que completa 90 dias sem comprar', 'Compara grupos de entrada: loja, desconto, entrega da primeira compra.'],
      ['Na janela agora', 'Clientes com só uma compra e menos de 90 dias desde ela, com a chance de positivar de cada um.', 'chance pela curva de silêncio, no dia de hoje de cada cliente', 'É a lista de quem lembrar primeiro.'],
      ['Positivações esperadas', 'Quantas segundas compras virão sem fazer nada.', 'soma das chances dos clientes na faixa', 'Base de comparação para medir o efeito de um lembrete.'],
      ['Funil de positivação', 'Quantos novos chegam a cada número de dias com compra no 1º ano: 2ª e 3ª compra, Hábito (5+), Leal (9+) e Campeão (13+), os cortes de frequência do RFV.', 'clientes com ao menos k dias de compra até 365 dias da 1ª ÷ novos (% do total) e ÷ etapa anterior (% que avançam); mediana de dias da 1ª compra até chegar; largura em raiz quadrada para o topo continuar visível', 'Mostra onde a base vaza: a 2ª compra é a maior perda.'],
      ['Por que não um modelo?', 'Os dados da primeira compra (ticket, desconto, loja, horário, entrega) não separam quem volta.', 'modelo de classificação com validação cruzada: AUC 0,51, quase o acaso', 'O gatilho de ação é o tempo de silêncio.']
    ],
    uso: ['Alterne entre Quando agir e Funil de positivação nos botões do primeiro painel.', 'Clique num dia do gráfico para ver a chance e abrir a faixa da lista correspondente.', 'Troque o recorte da permanência no topo.', 'Clique numa faixa de dias para listar os clientes.'],
    lim: ['O ganho do lembrete (+' + UPN + ' p.p.) é premissa até um teste medir.', 'Permanência só para clientes com pelo menos 90 dias de história.']
  }
};
