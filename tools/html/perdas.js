/* Perdas e causas: de onde vem a perda esperada e o que a operacao de fato tira do cliente.
   D.causas: [causa, perda atribuida, % da perda, clientes com a causa como principal, operacional].
   D.cruz: perda esperada por causa principal (linhas, na ordem de D.causas) x acao (colunas, D.acoes).
   D.testes: [causa, diferenca bruta, efeito dentro do cliente, ic 5%, ic 95%, significativo, pedidos 12m, voltas perdidas, receita perdida, conclusao]. */
css('.pdg{display:grid;grid-template-columns:372px 1fr 412px;gap:10px;height:366px;margin-top:10px}' +
  '.pdg .vidro{padding:11px 13px}.pdg h3{margin-bottom:8px}' +
  '.hz{display:grid;grid-template-columns:150px repeat(6,1fr);gap:3px}' +
  '.hz .hc{height:38px;border-radius:7px;display:flex;align-items:center;justify-content:center;font-size:10.5px;font-weight:600;cursor:pointer;border:1px solid rgba(138,212,255,.08);transition:.2s}' +
  '.hz .hc:hover{border-color:rgba(138,212,255,.55)}.hz .hc.vz{background:rgba(14,31,51,.4);cursor:default;color:var(--mut);font-weight:400}' +
  '.hz .hc.off{opacity:.3}.hz .hr{font-size:10.5px;color:var(--cor);display:flex;align-items:center;line-height:1.2;cursor:pointer}.hz .hr.on{color:var(--acc);font-weight:700}' +
  '.hz .hh{font-size:9.5px;color:var(--sub);text-align:center;line-height:1.15;padding-bottom:2px}' +
  'table.t.pdt td{padding:3px 5px;font-size:10.5px}table.t.pdt th{padding:0 5px 4px}');
S.cz = hn('cz', -1);
function cor(i) { return D.causas[i][4] ? '#FBBF24' : 'linear-gradient(90deg,#2A75B8,#8AD4FF)'; }
function nAc(i) { return D.acoes[i].split(' ')[0]; }
function hBar() {
  var it = D.causas.map(function (x, i) {
    return {n: x[0], v: x[1], cor: cor(i), c: 'cz|' + i, on: S.cz === i, ex: R(x[1]) + ' <span class="mu">' + P(x[2], 0) + '</span>',
      tip: '<b>' + x[0] + '</b><br>' + RF(x[1]) + ' de perda atribuída (' + P(x[2]) + ')<br>' + N(x[3]) + ' clientes com esta causa principal' + (x[4] ? '<br><span class=wa>causa operacional: a empresa controla</span>' : '')};
  });
  return '<h3>Perda atribuída a cada motivo</h3>' + barrasH(it, {wn: 162, wv: 82, alt: 34}) +
    '<div class="lg" style="margin-top:10px"><span><i style="background:#8AD4FF"></i>sinal de comportamento</span><span><i style="background:#FBBF24"></i>operação</span></div>' +
    '<div class="fxn" style="margin-top:8px">A perda de cada cliente é repartida entre os motivos na proporção do peso de cada um no risco dele.</div>';
}
function hHz() {
  var mx = 0, i, j;
  D.cruz.forEach(function (l) { l.forEach(function (v) { if (v > mx) mx = v; }); });
  var h = '<h3>Causa principal × ação<em>perda esperada</em></h3><div class="hz"><div></div>' + D.acoes.map(function (a, k) { return '<div class="hh" data-tip="' + a + '">ação<br>' + nAc(k) + '</div>'; }).join('');
  for (i = 0; i < D.causas.length; i++) {
    h += '<div class="hr' + (S.cz === i ? ' on' : '') + '" data-c="cz|' + i + '">' + D.causas[i][0] + '</div>';
    for (j = 0; j < D.acoes.length; j++) {
      var v = D.cruz[i][j], off = S.cz >= 0 && S.cz !== i;
      if (v === null) { h += '<div class="hc vz' + (off ? ' off' : '') + '">—</div>'; continue; }
      var a = .1 + .8 * Math.sqrt(v / (mx || 1)), op = D.causas[i][4];
      h += '<div class="hc' + (off ? ' off' : '') + '" data-c="cz|' + i + '" style="background:rgba(' + (op ? '251,191,36,' : '248,113,113,') + a.toFixed(2) + ');color:' + (a > .55 ? '#0b1828' : '#E8EEF5') + '" data-tip="<b>' + D.causas[i][0] + '</b><br>' + D.acoes[j] + '<br>' + RF(v) + ' de perda esperada">' + R(v, true) + '</div>';
    }
  }
  var io = -1, jo = 0; D.causas.forEach(function (x, k) { if (x[4]) io = k; });
  if (io >= 0) D.cruz[io].forEach(function (v, k) { if ((v || 0) > (D.cruz[io][jo] || 0)) jo = k; });
  return h + '</div><div class="fxn" style="margin-top:8px">Linha = causa principal do cliente; coluna = ação da matriz de risco.' + (io >= 0 ? ' ' + D.causas[io][0] + ' pesa mais na ação ' + nAc(jo) + ' (' + D.acoes[jo].replace(/^[0-9] · /, '') + '): ' + P((D.cruz[io][jo] || 0) / (soma(D.cruz[io]) || 1), 0) + ' da perda dessa causa.' : '') + '</div>';
}
/* grafico de efeito: diferenca bruta (circulo vazio) x efeito dentro do cliente (ponto com intervalo de 90%) */
function hFor() {
  var W = 384, H = 180, pl = 10, pr = 22, mn = -16, mx = 4, n = D.testes.length, lh = (H - 26) / n;
  var X = function (v) { return pl + (v - mn) / (mx - mn) * (W - pl - pr); }, g = '', k;
  for (k = mn; k <= mx; k += 4) g += '<line x1="' + X(k) + '" x2="' + X(k) + '" y1="4" y2="' + (H - 20) + '" stroke="' + (k === 0 ? '#8FA3B8' : '#1D3450') + '" stroke-width="' + (k === 0 ? 1.2 : .6) + '"' + (k === 0 ? ' stroke-dasharray="4 3"' : '') + '/><text x="' + X(k) + '" y="' + (H - 6) + '" text-anchor="middle" fill="#5F7388" font-size="9.5">' + (k > 0 ? '+' : k < 0 ? '−' : '') + Math.abs(k) + ' p.p.</text>';
  D.testes.forEach(function (t, i) {
    var y = 4 + lh * i + lh / 2, c = t[5] ? '#F87171' : '#8FA3B8';
    g += '<text x="' + X(mn) + '" y="' + (y - 11) + '" fill="#C5D2E0" font-size="10">' + t[0] + '</text>';
    g += '<line class="surge" x1="' + X(t[3]) + '" x2="' + X(t[4]) + '" y1="' + y + '" y2="' + y + '" stroke="' + c + '" stroke-width="3" stroke-linecap="round" opacity=".8"/>';
    g += '<circle cx="' + X(t[1]) + '" cy="' + y + '" r="5" fill="none" stroke="#8AD4FF" stroke-width="1.8"/>';
    g += '<circle class="surge" cx="' + X(t[2]) + '" cy="' + y + '" r="5.5" fill="' + c + '" style="filter:drop-shadow(0 0 5px ' + c + ')"/>';
    g += '<rect x="0" y="' + (y - lh / 2) + '" width="' + W + '" height="' + lh + '" fill="transparent" data-tip="<b>' + t[0] + '</b><br>bruto: ' + (t[1] >= 0 ? '+' : '−') + br(Math.abs(t[1]), 1) + ' p.p. na volta em 60 dias<br>dentro do cliente: ' + (t[2] >= 0 ? '+' : '−') + br(Math.abs(t[2]), 1) + ' p.p. (de ' + br(t[3], 1) + ' a ' + br(t[4], 1) + ')<br>' + t[9] + '"/>';
  });
  var tb = '<table class="t pdt"><tr><th>Causa testada</th><th>Voltas perdidas</th><th>Receita 12m</th></tr>' + D.testes.map(function (t) {
    return '<tr data-tip="<b>' + t[0] + '</b><br>' + N(t[6]) + ' pedidos em 12 meses<br>' + t[9] + '"><td style="max-width:200px;overflow:hidden;text-overflow:ellipsis">' + t[0] + '</td><td class="' + (t[5] ? 'dn' : 'mu') + '">' + (t[5] ? br(t[7], 1) : '—') + '</td><td class="' + (t[5] ? 'dn' : 'mu') + '">' + (t[5] ? R(t[8]) : 'sem efeito') + '</td></tr>';
  }).join('') + '</table>';
  return '<h3>O que a operação tira<em>volta em 60 dias</em><span class="lg" style="margin-left:auto;gap:8px"><span><i style="background:transparent;border:1.5px solid #8AD4FF;border-radius:50%"></i>bruto</span><span><i style="background:#F87171;border-radius:50%"></i>dentro do cliente</span></span></h3>' +
    '<svg width="' + W + '" height="' + H + '" style="display:block;overflow:visible">' + g + '</svg><div style="margin-top:6px">' + tb + '</div>';
}
function hKpsP() {
  var comp = soma(D.causas.filter(function (x) { return !x[4]; }).map(function (x) { return x[2]; })), op = D.causas.filter(function (x) { return x[4]; })[0];
  var ok = D.testes.filter(function (t) { return t[5]; }), vol = soma(ok.map(function (t) { return t[7]; })), rec = soma(ok.map(function (t) { return t[8]; }));
  return [
    {l: 'Perda esperada', v: D.total, f: 'R', neg: true, s1: N(D.clientes) + ' clientes na matriz', s2: 'próximos 12 meses', tip: 'Soma de probabilidade de abandono × valor em jogo dos clientes recorrentes ativos (tela Risco).'},
    {l: 'Em sinais de comportamento', v: comp, f: 'P', s1: 'silêncio, queda, pouca frequência', s2: 'avisam, mas não explicam', tip: 'Parte da perda atribuída a sinais do próprio cliente: dizem quem está saindo, não por quê.'},
    {l: 'Na operação', v: op ? op[2] : 0, f: 'P', cor: '#FBBF24', s1: (op ? N(op[3]) : 0) + ' clientes com entrega lenta', s2: 'como causa principal', tip: 'Parte da perda atribuída à entrega lenta: a causa que a empresa controla.'},
    {l: 'Voltas perdidas', v: vol, f: 'N', s1: 'em 12 meses, pela operação', s2: 'efeito confirmado no teste', neg: true, tip: 'Pedidos com entrega acima de 75 min × efeito dentro do cliente na volta em 60 dias.'},
    {l: 'Receita perdida', v: rec, f: 'R', neg: true, s1: 'em 12 meses, pela operação', s2: 'voltas perdidas × ticket', tip: 'Receita das voltas que a entrega lenta tirou, só com efeito estatisticamente confirmado.'}
  ].map(kpi).join('');
}
function hFechoP() {
  var lei = [], co = [], ala = [], t0 = D.testes[0], c = S.cz >= 0 ? D.causas[S.cz] : null;
  if (c) {
    var lin = D.cruz[S.cz], mj = 0; lin.forEach(function (v, j) { if ((v || 0) > (lin[mj] || 0)) mj = j; });
    lei.push('<b>' + c[0] + '</b> responde por <b>' + P(c[2], 0) + '</b> da perda (' + R(c[1]) + ') e é a causa principal de ' + N(c[3]) + ' clientes.');
    lei.push('A maior parte cai na ação ' + nAc(mj) + ': ' + D.acoes[mj].replace(/^[0-9] · /, '') + ' (' + R(lin[mj] || 0) + ').');
    if (c[4]) co.push('É operação: <b>tempo de entrega</b> desses clientes, não cupom. Fila da cozinha e espera do motoboy na tela Operação.');
    else co.push('É sinal, não causa: o cliente avisa que está saindo; <b>o motivo real</b> precisa de pergunta ou de teste.');
  } else {
    lei.push('Sinais de comportamento explicam <b>' + P(soma(D.causas.filter(function (x) { return !x[4]; }).map(function (x) { return x[2]; })), 0) + '</b> da perda: dizem quem está saindo, não por quê.');
    lei.push('No bruto, quem teve entrega lenta volta <b>' + (t0[1] >= 0 ? 'mais' : 'menos') + '</b> (' + (t0[1] >= 0 ? '+' : '−') + br(Math.abs(t0[1]), 1) + ' p.p.); comparando o cliente com ele mesmo, a entrega lenta <b class="dn">tira ' + br(Math.abs(t0[2]), 1) + ' p.p.</b> de volta.');
    co.push('A entrega acima de 75 min é a única causa com efeito confirmado: <b>' + br(t0[7], 0) + ' voltas</b> e ' + R(t0[8]) + ' perdidos em 12 meses.');
  }
  co.push('Cancelamento e falta de desconto não mostram efeito detectável: não gastar cupom para compensar.');
  ala.push('Cortar as entregas acima de 75 min devolve a receita que nenhum cupom devolve, sem dar margem.');
  ala.push('O bruto engana (paradoxo de Simpson): quem pede mais vê mais atrasos e também volta mais. <b>Sempre comparar o cliente com ele mesmo.</b>');
  return fecho(lei, co, ala, .35);
}
PAG.perdas = {
  titulo: 'Perdas e causas',
  sub: 'de onde vem a perda e o que a operação tira',
  controles: function () { return S.cz >= 0 ? '<span class="chip" data-c="cz|' + S.cz + '" style="cursor:pointer">' + D.causas[S.cz][0] + ' ×</span>' : '<span class="mu" style="font-size:10.5px">clique numa causa</span>'; },
  rodape: function () { return 'Causa: ' + (S.cz >= 0 ? D.causas[S.cz][0] : 'todas'); },
  render: function (el) {
    el.innerHTML = '<div class="kps" style="grid-template-columns:repeat(5,1fr);height:94px">' + hKpsP() + '</div>' +
      '<div class="pdg"><div class="vidro entra" style="animation-delay:.1s">' + hBar() + '</div>' +
      '<div class="vidro entra" style="animation-delay:.15s">' + hHz() + '</div>' +
      '<div class="vidro entra" style="animation-delay:.2s">' + hFor() + '</div></div>' +
      '<div style="margin-top:10px">' + hFechoP() + '</div>';
  },
  clique: function (a, v) {
    if (a === 'cz') S.cz = S.cz === +v ? -1 : +v;
    else return;
    desenhar(true);
  },
  ajuda: {
    intro: 'A matriz de risco diz quanto se espera perder; esta tela separa o que é sinal (o cliente avisando que está indo) do que é causa que a empresa controla, e testa as causas comparando cada cliente com ele mesmo.',
    itens: [
      ['Perda atribuída', 'A perda esperada de cada cliente repartida entre os motivos do risco dele.', 'perda esperada × peso de cada motivo (SHAP do modelo de risco) ÷ soma dos pesos do cliente', 'Mostra quanto da perda está em cada sinal.'],
      ['Causa principal', 'O motivo de maior peso no risco de cada cliente.', 'maior contribuição positiva entre os motivos do cliente', 'Agrupa a lista de risco por tipo de conversa.'],
      ['Sinal × causa', 'Silêncio e queda de frequência são sintomas: aparecem em quem está saindo por qualquer motivo. Entrega lenta é causa que a empresa controla.', 'classificação do motivo (operacional ou de comportamento)', 'Evita tratar sintoma com cupom.'],
      ['Diferença bruta', 'Volta em 60 dias de quem passou pela situação menos a de quem não passou, entre clientes diferentes.', 'média simples entre pedidos com e sem a situação', 'Mostra como a comparação ingênua engana.'],
      ['Efeito dentro do cliente', 'A mesma comparação feita dentro de cada cliente: o pedido atrasado contra os pedidos no prazo do mesmo cliente.', 'regressão com efeito fixo de cliente; intervalo de 90% por bootstrap de clientes', 'É o efeito causal mais próximo que a base permite.'],
      ['Voltas e receita perdidas', 'O que a causa confirmada tirou em 12 meses.', 'pedidos na situação em 12 meses × efeito; receita = voltas × ticket', 'Dá o tamanho do problema para priorizar a operação.']
    ],
    uso: ['Clique numa causa (barra, linha ou célula) para destacar e ler o fecho dela; clique de novo para voltar.', 'Passe o mouse nos pontos do gráfico de efeito para ver o intervalo.'],
    lim: ['A atribuição reparte a perda pelo modelo: não é experimento.', 'O efeito dentro do cliente controla quem o cliente é, não o que mudou no mesmo dia (clima, cardápio).']
  }
};
