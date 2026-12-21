/* Previsao da carteira: base ativa e receita identificada em 3 a 12 meses, com e sem campanha (Markov trimestral).
   D.lin[ritmo][cenario]: [meses, base, base p10, base p90, receita do trimestre, p10, p90, custo acumulado, resultado acumulado,
   receita acumulada, base a mais]. D.bt: [previsao em, meses, base prevista, base real, erro base, erro receita]. */
css('.pvg{display:grid;grid-template-columns:400px 372px 1fr;gap:10px;height:366px;margin-top:10px}' +
  '.pvg .vidro{padding:11px 13px}.pvg h3{margin-bottom:6px}' +
  'table.t.pvt td{padding:1px 6px;font-size:11px;line-height:17px}table.t.pvt .pill{font-size:9.5px;padding:0 6px;line-height:14px}table.t.pvt th{padding:0 6px 4px}' +
  'table.t.pvt td i{display:inline-block;width:9px;height:9px;border-radius:3px;margin-right:6px;vertical-align:-1px}' +
  '.pvn{font-size:10px;color:var(--mut);line-height:1.35;margin-top:4px;white-space:normal}');
var CEN_COR = ['#8FA3B8', '#8AD4FF', '#A78BFA'];
var CEN_ROT = ['Sem campanha', 'Contato', 'Contato + cupom'];
S.rit = hn('rit', 0);
S.cen = hn('cen', 2);
function linhaPrev(c, ri) { return D.lin[D.ritmos[ri === undefined ? S.rit : ri]][D.cens[c]]; }
function marco(c, m, ri) { var l = linhaPrev(c, ri); for (var i = 0; i < l.length; i++) if (l[i][0] === m) return l[i]; return l[l.length - 1]; }
function ritRot(i) { return (i ? 'Recente' : 'Médio') + ' (' + D.calib[D.ritmos[i]] + ' tri)'; }
/* grafico com a faixa de 80% do cenario escolhido. k: coluna do valor (1 base, 4 receita) */
function grafPrev(k, W, H, f) {
  var pl = 46, pr = 12, pt = 12, pb = 22, mn = 1e12, mx = 0, c, i, g = '', fm = fmt(f);
  for (c = 0; c < D.cens.length; c++) linhaPrev(c).forEach(function (x) { mn = Math.min(mn, x[k], x[k + 1]); mx = Math.max(mx, x[k], x[k + 2]); });
  var passo = teto((mx - mn) / 4), base = Math.floor(mn / passo) * passo;
  if (base + 4 * passo < mx) { passo = teto((mx - base) / 4); base = Math.floor(mn / passo) * passo; }
  var top = base + 4 * passo, ms = linhaPrev(0).map(function (x) { return x[0]; }), mm = ms[ms.length - 1];
  var X = function (m) { return pl + m / mm * (W - pl - pr); }, Y = function (v) { return pt + (top - v) / (top - base) * (H - pt - pb); };
  for (i = 0; i <= 4; i++) { var gv = base + passo * i; g += '<line x1="' + pl + '" x2="' + (W - pr) + '" y1="' + Y(gv) + '" y2="' + Y(gv) + '" stroke="#1D3450" stroke-width="' + (i ? .6 : 1) + '"/><text x="' + (pl - 6) + '" y="' + (Y(gv) + 3) + '" text-anchor="end" fill="#5F7388" font-size="9.5">' + fm(gv, true) + '</text>'; }
  ms.forEach(function (m) { g += '<text x="' + X(m) + '" y="' + (H - 6) + '" text-anchor="middle" fill="#5F7388" font-size="9.5">' + (m ? m + ' meses' : 'hoje') + '</text>'; });
  var sel = linhaPrev(S.cen), cor = CEN_COR[S.cen], id = uid();
  var cima = sel.map(function (x) { return [X(x[0]), Y(x[k + 2])]; }), baixo = sel.map(function (x) { return [X(x[0]), Y(x[k + 1])]; }).reverse();
  g += '<defs><linearGradient id="' + id + '" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="' + cor + '" stop-opacity=".28"/><stop offset="1" stop-color="' + cor + '" stop-opacity=".08"/></linearGradient></defs>';
  g += '<path class="surge" d="M' + cima.concat(baixo).map(function (p) { return p[0].toFixed(1) + ' ' + p[1].toFixed(1); }).join(' L') + 'Z" fill="url(#' + id + ')"/>';
  g += '<path d="' + suave(cima) + '" fill="none" stroke="' + cor + '" stroke-opacity=".45" stroke-dasharray="3 3"/><path d="' + suave(baixo.slice().reverse()) + '" fill="none" stroke="' + cor + '" stroke-opacity=".45" stroke-dasharray="3 3"/>';
  var ordem = [0, 1, 2].filter(function (x) { return x !== S.cen; }).concat([S.cen]);
  ordem.forEach(function (c) {
    var l = linhaPrev(c), on = c === S.cen, pts = l.map(function (x) { return [X(x[0]), Y(x[k])]; });
    g += '<path class="traco" d="' + suave(pts) + '" fill="none" stroke="' + CEN_COR[c] + '" stroke-width="' + (on ? 2.4 : 1.4) + '" opacity="' + (on ? 1 : .7) + '"/>';
    pts.forEach(function (p, j) { if (j) g += '<circle class="surge" cx="' + p[0].toFixed(1) + '" cy="' + p[1].toFixed(1) + '" r="' + (on ? 3.6 : 2.4) + '" fill="' + (on ? '#06101d' : CEN_COR[c]) + '" stroke="' + CEN_COR[c] + '" stroke-width="2"/>'; });
  });
  var u = sel[sel.length - 1];
  g += '<text class="surge" x="' + (X(mm) - 4) + '" y="' + (Y(u[k]) - 9) + '" text-anchor="end" fill="' + cor + '" font-size="10.5" font-weight="700">' + fm(u[k]) + '</text>';
  ms.forEach(function (m, j) {
    var t = '<b>' + (m ? 'Em ' + m + ' meses' : 'Hoje') + '</b>';
    for (c = 0; c < D.cens.length; c++) { var x = linhaPrev(c)[j]; t += '<br><span style=color:' + CEN_COR[c] + '>●</span> ' + CEN_ROT[c] + ': ' + fm(x[k]) + (c === S.cen && m ? ' (' + fm(x[k + 1]) + ' a ' + fm(x[k + 2]) + ')' : ''); }
    var lw = (W - pl - pr) / (ms.length - 1);
    g += '<rect x="' + (X(m) - lw / 2) + '" y="0" width="' + lw + '" height="' + H + '" fill="transparent" data-tip="' + t + '"/>';
  });
  return '<svg width="' + W + '" height="' + H + '" style="display:block;overflow:visible">' + g + '</svg>';
}
function legPrev() { return '<span class="lg" style="gap:12px">' + CEN_ROT.map(function (n, c) { return '<span><i class="ln" style="background:' + CEN_COR[c] + '"></i>' + n + '</span>'; }).join('') + '</span>'; }
function errPil(e) { var a = Math.abs(e); return '<span class="pill ' + (a < .1 ? 'up' : a < .2 ? 'wa' : 'dn') + '">' + (e >= 0 ? '+' : '−') + br(a * 100, 1) + '%</span>'; }
function btResumo(m) {
  var e = D.bt.filter(function (x) { return x[1] === m; }).map(function (x) { return Math.abs(x[4]); });
  return {n: e.length, med: media(e), max: e.length ? Math.max.apply(null, e) : 0};
}
function hKpsPrev() {
  var h0 = marco(0, 0), s12 = marco(0, 12), c1 = marco(1, 12), c2 = marco(2, 12), b3 = btResumo(3);
  return [
    {l: 'Base ativa hoje', v: h0[1], f: 'N', s1: 'compraram nos últimos 90 dias', s2: 'receita do trimestre <b class="ac">' + R(h0[4]) + '</b>', tip: 'Clientes da base ativa na data de posição: o ponto de partida de todos os cenários.'},
    {l: 'Em 12 meses, sem campanha', v: s12[1], f: 'N', s1: 'faixa de 80%: ' + N(s12[2]) + ' a ' + N(s12[3]), s2: pil(dlt(s12[1], h0[1])) + ' <em>sobre hoje</em>', tip: 'Base ativa prevista se nada mudar: entradas de novos clientes e migração entre segmentos no ritmo calibrado.'},
    {l: 'Resultado 12 meses: contato', v: c1[8], f: 'R', cor: c1[8] >= 0 ? '#4ADE80' : '#F87171', s1: '+' + N(c1[10]) + ' clientes na base', s2: 'custo acumulado ' + R(c1[7]), tip: 'Margem a mais menos o custo de contatar a recuperação todo trimestre, acumulado em 12 meses.'},
    {l: 'Resultado 12 meses: + cupom', v: c2[8], f: 'R', cor: c2[8] >= 0 ? '#4ADE80' : '#F87171', s1: '+' + N(c2[10]) + ' clientes na base', s2: 'custo acumulado ' + R(c2[7]), tip: 'Mesmo cálculo com contato e cupom no público de recuperação: mais clientes, mais custo.'},
    {l: 'Erro do backtest (3 meses)', v: b3.med, f: 'P', neg: true, cor: '#FBBF24', s1: b3.n + ' previsões passadas', s2: 'pior: <b class="dn">' + P(b3.max) + '</b>', tip: 'Erro absoluto médio da base ativa prevista 3 meses antes contra a real. O nível erra; a diferença entre cenários é o que se usa.'}
  ].map(kpi).join('');
}
function hMarcos() {
  var h = '<table class="t pvt"><tr><th>Cenário</th><th>3 meses</th><th>6 meses</th><th>12 meses</th><th>Receita 12m</th><th>Resultado</th></tr>';
  for (var c = 0; c < D.cens.length; c++) {
    var a = marco(c, 3), b = marco(c, 6), z = marco(c, 12);
    h += '<tr data-c="cen|' + c + '" class="' + (c === S.cen ? 'on' : '') + '" data-tip="<b>' + D.cens[c] + '</b><br>Base em 12 meses: ' + N(z[1]) + ' (' + N(z[2]) + ' a ' + N(z[3]) + ')<br>Receita acumulada: ' + R(z[9]) + '<br>Custo acumulado: ' + R(z[7]) + '"><td><i style="background:' + CEN_COR[c] + '"></i>' + CEN_ROT[c] + '</td><td>' + N(a[1]) + '</td><td>' + N(b[1]) + '</td><td><b>' + N(z[1]) + '</b></td><td>' + R(z[9]) + '</td><td class="' + (c ? z[8] >= 0 ? 'up' : 'dn' : 'mu') + '">' + (c ? R(z[8]) : '—') + '</td></tr>';
  }
  return h + '</table>';
}
function hBt() {
  var h = '<table class="t pvt"><tr><th>Previsão em</th><th>Meses</th><th>Previsto</th><th>Real</th><th>Erro base</th><th>Erro receita</th></tr>';
  D.bt.forEach(function (x) { h += '<tr><td>' + x[0] + '</td><td>' + x[1] + '</td><td>' + N(x[2]) + '</td><td>' + N(x[3]) + '</td><td>' + errPil(x[4]) + '</td><td>' + errPil(x[5]) + '</td></tr>'; });
  return h + '</table>';
}
function hFechoPrev() {
  var h0 = marco(0, 0), s12 = marco(0, 12), z = marco(S.cen, 12), b3 = btResumo(3), o = S.rit ? 0 : 1, so = marco(0, 12, o);
  var lei = [], cor = [], ala = [], c1 = marco(1, 12), c2 = marco(2, 12);
  lei.push('Sem campanha, a base ativa vai de <b>' + N(h0[1]) + '</b> para <b>' + N(s12[1]) + '</b> em 12 meses' + (S.cen ? '; com ' + CEN_ROT[S.cen].toLowerCase() + ', chega a <b class="ac">' + N(z[1]) + '</b> (+' + N(z[10]) + ' clientes).' : '.'));
  lei.push('A faixa de 80% em 12 meses vai de ' + N(z[2]) + ' a ' + N(z[3]) + ' clientes: o nível é incerto, mas a <b>diferença entre cenários</b> se mantém nos dois ritmos.');
  cor.push('No backtest, a previsão de 3 meses errou em média <b>' + P(b3.med) + '</b> (até ' + P(b3.max) + '): não usar o nível como meta de vendas.');
  cor.push('O ritmo ' + (o ? 'recente' : 'médio') + ' prevê <b>' + N(so[1]) + '</b> clientes sem campanha em 12 meses, ' + (so[1] < s12[1] ? N(s12[1] - so[1]) + ' a menos' : N(so[1] - s12[1]) + ' a mais') + ' que o ' + (o ? 'médio' : 'recente') + ': recalibrar a cada trimestre.');
  var melhor = c2[8] >= c1[8] ? 2 : 1, mb = marco(melhor, 12);
  ala.push('<b>' + CEN_ROT[melhor] + '</b> deixa ' + (mb[8] >= 0 ? '<b class="up">' + R(mb[8]) + '</b>' : '<b class="dn">' + R(mb[8]) + '</b>') + ' de resultado em 12 meses, contra ' + R(marco(melhor === 2 ? 1 : 2, 12)[8]) + ' do outro cenário.');
  ala.push('Cada cliente na base ativa traz cerca de <b>' + R(h0[4] / h0[1]) + '</b> por trimestre: é o que vale manter a recuperação rodando todo trimestre.');
  return fecho(lei, cor, ala, .35);
}
PAG.prev = {
  titulo: 'Previsão da carteira',
  sub: 'base ativa e receita em 3 a 12 meses, com e sem campanha',
  controles: function () { return seg(D.ritmos.map(function (r, i) { return [i, ritRot(i)]; }), S.rit, 'rit') + seg(CEN_ROT.map(function (n, c) { return [c, n]; }), S.cen, 'cen'); },
  rodape: function () { return 'Ritmo: ' + D.ritmos[S.rit] + ' · faixa de 80% do cenário ' + CEN_ROT[S.cen].toLowerCase(); },
  render: function (el) {
    el.innerHTML = '<div class="kps" style="grid-template-columns:repeat(5,1fr);height:94px">' + hKpsPrev() + '</div>' +
      '<div class="pvg"><div class="vidro entra" style="animation-delay:.1s"><h3>Base ativa prevista<em>clientes</em></h3>' + grafPrev(1, 372, 290, 'N') +
      '<div class="pvn" style="display:flex;align-items:center">' + legPrev() + '</div></div>' +
      '<div class="vidro entra" style="animation-delay:.15s"><h3>Receita do trimestre<em>clientes identificados</em></h3>' + grafPrev(4, 344, 290, 'R') +
      '<div class="pvn">Área: faixa de 80% do cenário escolhido. Só a receita de quem se identifica no pedido.</div></div>' +
      '<div class="vidro entra" style="animation-delay:.2s"><h3>Marcos por cenário<em>clique para destacar</em></h3>' + hMarcos() +
      '<h3 style="margin-top:12px">Backtest<em>previsões passadas × o que aconteceu</em></h3>' + hBt() + '</div></div>' +
      '<div style="margin-top:10px">' + hFechoPrev() + '</div>';
  },
  clique: function (a, v) {
    if (a === 'rit') S.rit = +v; else if (a === 'cen') S.cen = +v; else return;
    desenhar(true);
  },
  ajuda: {
    intro: 'Quantos clientes a carteira terá na base ativa e quanto eles vão comprar nos próximos 12 meses, sem campanha e com as duas campanhas do simulador rodando todo trimestre.',
    itens: [
      ['Cadeia de Markov trimestral', 'Como os clientes passam de um segmento para outro de um trimestre para o seguinte.', 'probabilidade de transição origem → destino medida nos trimestres de calibragem + entrada média de novos clientes por trimestre', 'Projeta a carteira inteira, segmento a segmento, sem precisar de uma série longa.'],
      ['Ritmo de calibragem', 'Médio usa todos os trimestres da base; recente usa só os últimos 3.', 'matriz de transição e entradas medidas no período escolhido', 'Se os dois ritmos discordam muito, o negócio mudou de patamar: preferir o recente e recalibrar.'],
      ['Faixa de 80%', 'Onde a base ativa e a receita devem cair em 8 de cada 10 simulações.', 'percentis 10 e 90 de simulações que sorteiam as transições e as entradas', 'Mostra quanto o nível é incerto; a diferença entre cenários é bem mais estável.'],
      ['Cenários de campanha', 'Contato e contato + cupom no público de recuperação todo trimestre.', 'uplift e custos do simulador de campanhas aplicados aos Recuperáveis e Inativos que voltam para a base', 'Traduz a campanha em clientes e receita ao longo do ano, não só no primeiro trimestre.'],
      ['Resultado acumulado', 'Margem a mais menos o custo da campanha, somados em 12 meses.', 'Σ (receita a mais × margem − custo do contato − custo do cupom) por trimestre', 'Compara as duas campanhas no horizonte em que o cliente recuperado continua comprando.'],
      ['Backtest', 'Previsões feitas no passado contra o que de fato aconteceu.', 'erro = previsto ÷ real − 1, para a base ativa e para a receita', 'Dá a medida honesta do erro: em torno de 15% em 3 meses, maior em 6.']
    ],
    uso: ['Troque o ritmo no topo para ver o quanto a previsão depende do período de calibragem.', 'Escolha o cenário no topo ou clique na tabela de marcos: a faixa de 80% acompanha.', 'Passe o mouse nos gráficos para ver os três cenários lado a lado em cada horizonte.'],
    lim: ['A previsão assume que as transições do passado continuam; mudança de preço, cardápio ou concorrente quebra a premissa.', 'O uplift das campanhas é premissa até um teste medir.']
  }
};
