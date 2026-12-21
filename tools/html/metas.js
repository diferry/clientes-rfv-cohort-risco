/* Metas: termometro do mes (4 velocimetros), projecao de receita em 3 meses por grupo e plano otimo de campanhas.
   D.ind[i]: 12 valores mensais. D.metas[i]: [base, melhor, ideal, meta, origem, atual, mes do atual].
   D.hist[g]: 12 receitas; D.proj[g]: [[receita, p10, p90, custo de desconto] x3]; D.bt[g]: [erro ETS, erro media simples].
   D.plano: [segmento, tipo, acao, clientes, alvo, custo, voltas a mais, margem a mais, resultado]. */
css('.mtv{display:grid;grid-template-columns:repeat(4,1fr);gap:10px;height:178px}' +
  '.mtv .vidro{padding:8px 10px 6px 6px;display:grid;grid-template-columns:168px 1fr;gap:4px;align-items:start}' +
  '.mtv .velo{margin-top:4px}.mtd{padding-top:4px;min-width:0}' +
  '.mtd b.t{display:block;font-size:12.5px;color:var(--txt);font-weight:600}.mtd i.d{display:block;font-style:normal;font-size:10px;color:var(--mut);line-height:1.3;margin:1px 0 6px}' +
  '.mtd div{display:flex;justify-content:space-between;font-size:10.5px;color:var(--sub);line-height:17px;border-bottom:1px dashed rgba(29,52,80,.7)}.mtd div b{color:var(--txt);font-weight:600}' +
  '.mtd .pill{margin-top:7px}' +
  '.mtg{display:grid;grid-template-columns:600px 1fr;gap:10px;height:282px;margin-top:10px}.mtg .vidro{padding:10px 13px}.mtg h3{margin-bottom:5px}' +
  'table.t.mtt td{padding:0 6px;font-size:10.5px;line-height:15.5px}table.t.mtt th{padding:0 6px 3px;font-size:9.5px}table.t.mtt tr.mu td{color:var(--mut)}' +
  'table.t.mtt tr.tot td{border-top:1px solid var(--bor);font-weight:700;color:var(--txt);padding-top:2px}' +
  'table.t.mtp td{padding:0 6px;font-size:10.5px;line-height:16px}table.t.mtp th{padding:0 6px 3px;font-size:9.5px}table.t.mtp td i{display:inline-block;width:9px;height:9px;border-radius:3px;margin-right:6px;vertical-align:-1px}' +
  '.mtn{font-size:9.8px;color:var(--mut);line-height:1.35;margin-top:4px;white-space:normal}');
var IND = [
  ['captacao', 'Captação', 'novos clientes no mês', 'N'],
  ['positivacao', 'Positivação', '2ª compra em até 30 dias', 'P'],
  ['retencao', 'Retenção', 'compraram de novo no mês seguinte', 'P'],
  ['recuperacao', 'Recuperação', 'voltaram após 90+ dias', 'N']
];
var GRP = {novo: ['Novos', '#8AD4FF'], recorrente: ['Recorrentes', '#A78BFA'], retorno: ['Ocasionais (retorno)', '#FBBF24']};
var ACAO_IND = {positivacao: 'Ação: contato com o novo cliente na primeira semana, antes de esfriar.', retencao: 'Ação: lembrete aos compradores do mês anterior.', recuperacao: 'Ação: contato nos Recuperáveis e Inativos, que o plano já prioriza.'};
S.mes = hn('mes', D.meses.length - 1);
/* valor do indicador no mes escolhido; a positivacao do ultimo mes ainda nao fechou: usa o ultimo mes completo */
function valMes(k) {
  var s = D.ind[k], i = S.mes;
  while (i > 0 && (s[i] === null || s[i] === undefined)) i--;
  return [s[i], i];
}
function fmtInd(f, v) { return f === 'P' ? P(v) : br(v, 0); }
function origemPil(o) { return '<span class="pill ' + (o === 'plano ótimo' ? 'up' : o === 'config' ? 'wa' : '') + '">' + o + '</span>'; }
function hVelos() {
  return IND.map(function (x, j) {
    var m = D.metas[x[0]], vm = valMes(x[0]), v = vm[0], at = m[3] ? v / m[3] : 0, f = x[3];
    var s = D.ind[x[0]], mi = s.indexOf(m[1]);
    var tp = '<b>' + x[1] + '</b><br>' + D.meses[vm[1]] + ': ' + fmtInd(f, v) + '<br>Meta: ' + fmtInd(f, m[3]) + ' (' + m[4] + ')<br>Base (mediana 12 meses): ' + fmtInd(f, m[0]) + '<br>Melhor mês: ' + fmtInd(f, m[1]) + (mi >= 0 ? ' em ' + D.meses[mi] : '');
    var falta = m[3] - v;
    return '<div class="vidro entra" style="animation-delay:' + (j * .06) + 's" data-tip="' + tp + '">' +
      velo({v: at, max: 1.2, w: 168, rot: D.meses[vm[1]] + (vm[1] !== S.mes ? ' *' : ''), sub: fmtInd(f, v) + ' de ' + fmtInd(f, m[3])}) +
      '<div class="mtd"><b class="t">' + x[1] + '</b><i class="d">' + x[2] + '</i>' +
      '<div><span>meta</span><b>' + fmtInd(f, m[3]) + '</b></div>' +
      '<div><span>base</span><b>' + fmtInd(f, m[0]) + '</b></div>' +
      '<div><span>melhor mês</span><b>' + fmtInd(f, m[1]) + '</b></div>' +
      '<div><span>' + (falta > 0 ? 'falta' : 'sobra') + '</span><b class="' + (falta > 0 ? 'dn' : 'up') + '">' + fmtInd(f, Math.abs(falta)) + '</b></div>' +
      origemPil(m[4]) + '</div></div>';
  }).join('');
}
/* receita por grupo: 12 meses reais + 3 projetados com faixa de 80% tracejada */
function grafProj(W, H) {
  var pl = 44, pr = 12, pt = 10, pb = 20, n = D.meses.length, np = D.proj_meses.length, tot = n + np, mx = 0, g = '', i;
  D.grupos.forEach(function (k) { D.hist[k].forEach(function (v) { mx = Math.max(mx, v); }); D.proj[k].forEach(function (p) { mx = Math.max(mx, p[2]); }); });
  mx = teto(mx * 1.04);
  var X = function (j) { return pl + j * (W - pl - pr) / (tot - 1); }, Y = function (v) { return pt + (mx - v) / mx * (H - pt - pb); };
  for (i = 0; i <= 4; i++) { var gv = mx * i / 4; g += '<line x1="' + pl + '" x2="' + (W - pr) + '" y1="' + Y(gv) + '" y2="' + Y(gv) + '" stroke="#1D3450" stroke-width="' + (i ? .6 : 1) + '"/><text x="' + (pl - 6) + '" y="' + (Y(gv) + 3) + '" text-anchor="end" fill="#5F7388" font-size="9.5">' + R(gv, true) + '</text>'; }
  var rot = D.meses.concat(D.proj_meses);
  for (i = 0; i < tot; i++) if (i % 2 === 1 || i >= n) g += '<text x="' + X(i) + '" y="' + (H - 5) + '" text-anchor="middle" fill="' + (i >= n ? '#8AD4FF' : '#5F7388') + '" font-size="9.5">' + rot[i] + '</text>';
  g += '<rect x="' + (X(n - 1) + 4) + '" y="' + pt + '" width="' + (X(tot - 1) - X(n - 1) + 4) + '" height="' + (H - pt - pb) + '" fill="#8AD4FF" opacity=".05" rx="6"/>';
  g += '<text x="' + (X(n - 1) + 10) + '" y="' + (pt + 11) + '" fill="#8AD4FF" font-size="9.5" opacity=".8">projeção</text>';
  D.grupos.forEach(function (k) {
    var c = GRP[k][1], h = D.hist[k], p = D.proj[k], id = uid();
    var cima = [[X(n - 1), Y(h[n - 1])]].concat(p.map(function (x, j) { return [X(n + j), Y(x[2])]; }));
    var baixo = [[X(n - 1), Y(h[n - 1])]].concat(p.map(function (x, j) { return [X(n + j), Y(x[1])]; })).reverse();
    g += '<defs><linearGradient id="' + id + '" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="' + c + '" stop-opacity=".05"/><stop offset="1" stop-color="' + c + '" stop-opacity=".2"/></linearGradient></defs>';
    g += '<path class="surge" d="M' + cima.concat(baixo).map(function (q) { return q[0].toFixed(1) + ' ' + q[1].toFixed(1); }).join(' L') + 'Z" fill="url(#' + id + ')" stroke="' + c + '" stroke-opacity=".35" stroke-dasharray="3 3"/>';
    g += '<path class="traco" d="' + suave(h.map(function (v, j) { return [X(j), Y(v)]; })) + '" fill="none" stroke="' + c + '" stroke-width="2"/>';
    g += '<path d="M' + X(n - 1).toFixed(1) + ' ' + Y(h[n - 1]).toFixed(1) + p.map(function (x, j) { return ' L' + X(n + j).toFixed(1) + ' ' + Y(x[0]).toFixed(1); }).join('') + '" fill="none" stroke="' + c + '" stroke-width="2" stroke-dasharray="5 4"/>';
    p.forEach(function (x, j) { g += '<circle class="surge" cx="' + X(n + j).toFixed(1) + '" cy="' + Y(x[0]).toFixed(1) + '" r="3" fill="#06101d" stroke="' + c + '" stroke-width="2"/>'; });
  });
  var lw = (W - pl - pr) / (tot - 1);
  for (i = 0; i < tot; i++) {
    var t = '<b>' + rot[i] + (i >= n ? ' · projeção' : '') + '</b>';
    D.grupos.forEach(function (k) {
      var c = GRP[k][1];
      if (i < n) t += '<br><span style=color:' + c + '>●</span> ' + GRP[k][0] + ': ' + R(D.hist[k][i]);
      else { var x = D.proj[k][i - n]; t += '<br><span style=color:' + c + '>●</span> ' + GRP[k][0] + ': ' + R(x[0]) + ' (' + R(x[1]) + ' a ' + R(x[2]) + ') · desconto ' + R(x[3]); }
    });
    g += '<rect x="' + (X(i) - lw / 2) + '" y="0" width="' + lw + '" height="' + H + '" fill="transparent" data-tip="' + t + '"/>';
  }
  return '<svg width="' + W + '" height="' + H + '" style="display:block;overflow:visible">' + g + '</svg>';
}
function somaProj(k, c) { return soma(D.proj[k].map(function (x) { return x[c]; })); }
function hTabProj() {
  var h = '<table class="t mtp"><tr><th>Grupo</th><th>Receita 3m</th><th>Faixa de 80%</th><th>Desconto</th><th>Erro 3m: ETS × média</th></tr>';
  D.grupos.forEach(function (k) {
    var b = D.bt[k], ganha = b[0] < b[1] - .005;
    h += '<tr><td><i style="background:' + GRP[k][1] + '"></i>' + GRP[k][0] + '</td><td><b>' + R(somaProj(k, 0)) + '</b></td><td>' + R(somaProj(k, 1), true) + ' a ' + R(somaProj(k, 2), true) + '</td><td>' + R(somaProj(k, 3)) + ' <span class="mu">' + P(D.taxa_desconto[k], 0) + '</span></td>' +
      '<td data-tip="Erro absoluto médio das projeções de 3 meses feitas no passado.<br>ETS: ' + P(b[0]) + ' · média dos 3 últimos meses: ' + P(b[1]) + '"><b class="' + (ganha ? 'up' : '') + '">' + P(b[0], 0) + '</b> <span class="mu">× ' + P(b[1], 0) + '</span></td></tr>';
  });
  return h + '</table>';
}
function totPlano() {
  var t = [0, 0, 0, 0, 0];
  D.plano.forEach(function (x) { t[0] += x[4]; t[1] += x[5]; t[2] += x[6]; t[3] += x[7]; t[4] += x[8]; });
  return t;
}
function hPlano() {
  var h = '<table class="t mtt"><tr><th>Segmento</th><th>Ação</th><th>Alvo</th><th>Custo</th><th>Voltas</th><th>Margem</th><th>Resultado</th></tr>';
  D.plano.forEach(function (x) {
    var nada = x[2] === 'sem ação', parcial = x[4] > 0 && x[4] < x[3];
    h += '<tr class="' + (nada ? 'mu' : '') + '" data-tip="<b>' + x[0] + '</b> · ' + x[1] + '<br>' + x[2] + ' em ' + N(x[4]) + ' de ' + N(x[3]) + ' clientes<br>Custo ' + R2(x[5]) + ' · margem a mais ' + R2(x[7]) + '<br>Resultado ' + R2(x[8]) + '"><td>' + x[0] + '</td><td>' + (nada ? x[2] : '<span class="ac">' + x[2] + '</span>') + '</td><td>' + N(x[4]) + (parcial ? '<span class="mu"> de ' + N(x[3]) + '</span>' : '') + '</td><td>' + R(x[5]) + '</td><td>' + br(x[6], 1) + '</td><td>' + R(x[7]) + '</td><td class="' + (x[8] > 0 ? 'up' : 'mu') + '">' + R(x[8]) + '</td></tr>';
  });
  var t = totPlano();
  return h + '<tr class="tot"><td>Total</td><td>orçamento ' + R(D.orcamento) + '</td><td>' + N(t[0]) + '</td><td>' + R(t[1]) + '</td><td>' + br(t[2], 1) + '</td><td>' + R(t[3]) + '</td><td class="up">' + R(t[4]) + '</td></tr></table>';
}
function hFechoMetas() {
  var lei = [], cor = [], ala = [], at = IND.map(function (x) { var m = D.metas[x[0]]; return [x, valMes(x[0])[0] / m[3], m]; });
  var ok = at.filter(function (a) { return a[1] >= 1; }), ord = at.slice().sort(function (a, b) { return a[1] - b[1]; }), pior = ord[0];
  var ab = ord.filter(function (a) { return a[1] < 1; }), nomes = function (l) { return l.map(function (a) { return a[0][1] + ' ' + P(a[1], 0); }).join(', '); };
  lei.push(ok.length === at.length ? 'Em ' + D.meses[S.mes] + ' os quatro indicadores batem a meta (' + nomes(ok) + ').' : (ok.length ? 'Batem a meta em ' + D.meses[S.mes] + ': ' + nomes(ok) + '. ' : 'Nenhum indicador bate a meta em ' + D.meses[S.mes] + '. ') + 'Abaixo: <b>' + nomes(ab) + '</b>.');
  var pr = soma(D.grupos.map(function (k) { return somaProj(k, 0); })), pd = soma(D.grupos.map(function (k) { return somaProj(k, 3); }));
  lei.push('Receita projetada para ' + D.proj_meses[0] + ' a ' + D.proj_meses[2] + ': <b>' + R(pr) + '</b>, com ' + R(pd) + ' de desconto embutido. Vale pela faixa de incerteza, não pelo número exato: o erro histórico em novos passa de ' + P(D.bt.novo[0], 0) + '.');
  var cap = D.metas.captacao, sd = D.saidas.slice().sort(function (a, b) { return a - b; });
  if (pior[1] < 1) cor.push('<b>' + pior[0][1] + '</b> é o ponto mais longe: ' + fmtInd(pior[0][3], valMes(pior[0][0])[0]) + ' contra ' + fmtInd(pior[0][3], pior[2][3]) + '. ' + (pior[0][0] === 'captacao' ? 'Abaixo do piso de sustentação, a base encolhe: saem cerca de ' + N((sd[5] + sd[6]) / 2) + ' clientes por mês.' : ACAO_IND[pior[0][0]]));
  var cm = valMes('captacao')[0];
  if (pior[0][0] !== 'captacao' && cm < cap[3]) cor.push('Captação de ' + N(cm) + ' novos fica abaixo do piso de sustentação (' + N(cap[3]) + '): sem repor as saídas, a base encolhe.');
  else cor.push('Positivação é o funil do novo cliente: só ' + P(D.ind.positivacao[10], 0) + ' voltam em 30 dias no último mês completo.');
  var t = totPlano();
  ala.push('O plano ótimo usa ' + R(t[1]) + ' dos ' + R(D.orcamento) + ' e devolve <b class="up">' + R(t[4]) + '</b> de resultado: <b>só contato</b> em quase todos os segmentos; o cupom não se paga sob margem de ' + P(D.par.margem, 0) + '.');
  ala.push('A maior fatia vem dos <b>Inativos e Recuperáveis</b> (' + N(D.plano[11][4] + D.plano[12][4]) + ' contatos): é onde cada real de contato traz mais clientes de volta.');
  return fecho(lei, cor, ala, .35);
}
PAG.metas = {
  titulo: 'Metas',
  sub: 'termômetro do mês, projeção de 3 meses e o plano que leva à meta',
  controles: function () {
    var u = D.meses.length - 1;
    return '<div class="seg"><button data-c="mes|' + Math.max(0, S.mes - 1) + '">‹</button><button class="on" data-c="mes|' + u + '">' + D.meses[S.mes] + '</button><button data-c="mes|' + Math.min(u, S.mes + 1) + '">›</button></div>';
  },
  rodape: function () { return 'Atingimento = valor de ' + D.meses[S.mes] + ' ÷ meta · * positivação usa o último mês completo'; },
  render: function (el) {
    el.innerHTML = '<div class="mtv">' + hVelos() + '</div>' +
      '<div class="mtg"><div class="vidro entra" style="animation-delay:.1s"><h3>Receita por grupo<em>12 meses + 3 projetados · faixa de 80%</em><span class="lg" style="margin-left:auto">' +
      D.grupos.map(function (k) { return '<span><i class="ln" style="background:' + GRP[k][1] + '"></i>' + GRP[k][0] + '</span>'; }).join('') + '</span></h3>' +
      grafProj(574, 158) + '<div style="margin-top:4px">' + hTabProj() + '</div></div>' +
      '<div class="vidro entra" style="animation-delay:.15s"><h3>Plano ótimo<em>scipy linprog · máxima margem dentro do orçamento</em></h3>' + hPlano() + '</div></div>' +
      '<div style="margin-top:10px">' + hFechoMetas() + '</div>';
  },
  clique: function (a, v) {
    if (a === 'mes') { S.mes = +v; desenhar(true); }
  },
  ajuda: {
    intro: 'Quatro indicadores de relacionamento medidos todo mês contra uma meta que não é só histórica: ela sai do plano ótimo de campanhas ou do mínimo para a base não encolher.',
    itens: [
      ['Captação', 'Clientes que fizeram a primeira compra no mês.', 'contagem de clientes cujo primeiro pedido identificado cai no mês', 'Repõe quem sai da base; a meta é o piso de sustentação.'],
      ['Positivação', 'Fração dos novos que fazem a 2ª compra em até 30 dias.', 'novos do mês com 2º pedido em até 30 dias ÷ novos do mês (só meses completos)', 'É a porta de entrada da recorrência: quem não volta em 30 dias raramente vira cliente.'],
      ['Retenção', 'Fração dos compradores de um mês que compram de novo no mês seguinte.', 'compradores de M−1 que compraram em M ÷ compradores de M−1', 'Mede o hábito da base ativa.'],
      ['Recuperação', 'Clientes que voltaram depois de 90 dias ou mais sem comprar.', 'pedidos com intervalo maior que 90 dias desde o anterior, contados por cliente no mês', 'Traz de volta quem a base já tinha perdido.'],
      ['De onde vem a meta', 'Base é a mediana de 12 meses; melhor é o melhor mês; a meta usada é a ideal.', 'plano ótimo: base + o efeito das voltas a mais do plano. Piso de sustentação (captação): mediana das saídas − mediana das recuperações − recuperação extra do plano. Override em [metas] do config/negocio.toml (0 = calculado)', 'Uma meta sugestiva, ligada a uma ação, e não só a repetição do passado.'],
      ['Plano ótimo', 'Que ação aplicar a cada segmento para tirar a maior margem com o orçamento do mês.', 'scipy.optimize.linprog (HiGHS): maximiza Σ resultado por segmento × ação (só contato, contato + cupom) com custo total ≤ orçamento e público ≤ segmento', 'Diz onde gastar o primeiro real; a recuperação parcial dos Inativos mostra onde o orçamento acaba.'],
      ['Projeção de 3 meses', 'Receita por grupo (novos, recorrentes, ocasionais que retornam) com faixa de 80%.', 'statsmodels ETSModel (erro e tendência aditivos, tendência amortecida) em 12+ meses; custo de desconto = taxa de desconto dos 12 meses × receita projetada', 'Antecipa o mês sem fingir precisão: vale pela faixa.'],
      ['Erro histórico', 'Quanto as projeções de 3 meses feitas no passado erraram.', 'erro absoluto médio do ETS contra a média simples dos 3 últimos meses', 'Honestidade: em recorrentes e retornos o ETS não bate a média simples; use a faixa, não o ponto.']
    ],
    uso: ['Use ‹ e › no topo para ver o atingimento de cada mês contra a meta atual.', 'Passe o mouse no velocímetro para ver base, melhor mês e origem da meta.', 'Passe o mouse no gráfico para ver a faixa e o custo de desconto de cada mês projetado.'],
    lim: ['O plano usa uplifts de campanha que são premissa até um teste A/B medir.', 'A projeção não sabe de feriados, preço ou concorrente: com 12 a 24 meses de série, a faixa é larga.']
  }
};
