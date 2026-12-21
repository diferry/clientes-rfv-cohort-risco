/* Matriz de risco: clientes recorrentes ativos, risco de abandono em 90 dias x valor em jogo.
   D.cli: [nome, segmento, prob. de abandono, valor em jogo, perda esperada, faixa de risco, faixa de valor, acao, causa, motivos, recencia, compras em 365 dias],
   ordenado pela perda esperada. Faixas, acoes e causas sao indices em D.faixas, D.acoes e D.causas. */
css('.rsg{display:grid;grid-template-columns:390px 320px 1fr;gap:10px;height:366px;margin-top:10px}' +
  '.rsg .vidro{padding:11px 13px}.rsg h3{margin-bottom:8px}' +
  '.mz{display:grid;grid-template-columns:58px repeat(5,1fr);grid-template-rows:repeat(5,52px) 30px;gap:4px}' +
  '.mz .ry{font-size:9.5px;color:var(--sub);display:flex;align-items:center;justify-content:flex-end;text-align:right;padding-right:4px;line-height:1.15}' +
  '.mz .rx{font-size:9.5px;color:var(--sub);text-align:center;line-height:1.15;padding-top:3px}' +
  '.mz .cl{border-radius:9px;border:1px solid rgba(138,212,255,.10);display:flex;flex-direction:column;align-items:center;justify-content:center;cursor:pointer;transition:.2s;position:relative}' +
  '.mz .cl:hover{border-color:rgba(138,212,255,.55)}.mz .cl.on{border-color:#8AD4FF;box-shadow:0 0 14px rgba(138,212,255,.35)}.mz .cl.off{opacity:.35}' +
  '.mz .cl b{font-size:12px;font-weight:700}.mz .cl span{font-size:9.5px;color:var(--cor)}.mz .cl.vz{cursor:default;background:rgba(14,31,51,.4)}' +
  '.pa{display:grid;grid-template-columns:1fr 46px 62px;gap:2px 8px;align-items:center;font-size:11px;padding:5px 7px;border-radius:9px;cursor:pointer;border:1px solid transparent;transition:.2s}' +
  '.pa:hover{background:rgba(138,212,255,.06)}.pa.on{background:rgba(138,212,255,.12);border-color:rgba(138,212,255,.45)}.pa.off{opacity:.4}' +
  '.pa u{text-decoration:none;line-height:1.25}.pa u i{font-style:normal;color:var(--acc);font-weight:700;margin-right:5px}' +
  '.pa .trilho{grid-column:1 / 4;height:4px}' +
  'table.t.rsl td{padding:3px 6px;font-size:11px;vertical-align:top}table.t.rsl th{padding:0 6px 5px;position:sticky;top:0;background:#0a1828;z-index:1}' +
  'table.t.rsl td:first-child{max-width:168px;overflow:hidden;text-overflow:ellipsis}table.t.rsl td small{display:block;font-size:9.5px;color:var(--mut);white-space:nowrap;overflow:hidden;text-overflow:ellipsis;max-width:168px}table.t.rsl td,table.t.rsl th{padding-left:5px;padding-right:5px}');
var FR = ['muito baixo', 'baixo', 'médio', 'alto', 'muito alto'];
S.cel = hp('cel');
S.ac = S.cel ? -1 : hn('ac', -1);
function noFiltro(x, semCel, semAc) {
  if (!semCel && S.cel) { var p = S.cel.split('-'); if (x[5] !== +p[0] || x[6] !== +p[1]) return false; }
  if (!semAc && S.ac >= 0 && x[7] !== S.ac) return false;
  return true;
}
function sel(semCel, semAc) { return D.cli.filter(function (x) { return noFiltro(x, semCel, semAc); }); }
function perdaDe(a) { return soma(a.map(function (x) { return x[4]; })); }
function acaoCurta(i) { return D.acoes[i].replace(/^[0-9] · /, ''); }
function nAcao(i) { return D.acoes[i].split(' ')[0]; }
function hMz() {
  var base = sel(true, false), cel = {}, mx = 0;
  base.forEach(function (x) { var k = x[5] + '-' + x[6]; if (!cel[k]) cel[k] = [0, 0]; cel[k][0]++; cel[k][1] += x[4]; });
  for (var k in cel) if (cel[k][1] > mx) mx = cel[k][1];
  var h = '<h3>Perda esperada por célula<em>risco × valor em jogo</em></h3><div class="mz">';
  for (var r = 4; r >= 0; r--) {
    h += '<div class="ry">risco<br>' + FR[r] + '</div>';
    for (var v = 0; v <= 4; v++) {
      var c = cel[r + '-' + v], id = r + '-' + v;
      if (!c) { h += '<div class="cl vz"></div>'; continue; }
      var a = .12 + .78 * Math.sqrt(c[1] / (mx || 1)), on = S.cel === id;
      h += '<div class="cl' + (on ? ' on' : S.cel ? ' off' : '') + '" data-c="cel|' + id + '" style="background:rgba(248,113,113,' + a.toFixed(2) + ')" data-tip="<b>risco ' + FR[r] + ' · valor ' + FR[v] + '</b><br>' + N(c[0]) + ' clientes<br>perda esperada ' + RF(c[1]) + '"><b class="num">' + R(c[1]) + '</b><span>' + N(c[0]) + ' cli.</span></div>';
    }
  }
  h += '<div></div>' + FR.map(function (f) { return '<div class="rx">valor<br>' + f + '</div>'; }).join('') + '</div>';
  return h;
}
function hPa() {
  var base = sel(false, true), tot = perdaDe(base) || 1, g = D.acoes.map(function () { return [0, 0]; }), mx = 0;
  base.forEach(function (x) { g[x[7]][0]++; g[x[7]][1] += x[4]; });
  g.forEach(function (x) { if (x[1] > mx) mx = x[1]; });
  return '<h3>Plano de ação<em>clique para filtrar</em></h3>' + D.acoes.map(function (a, i) {
    var on = S.ac === i;
    return '<div class="pa' + (on ? ' on' : S.ac >= 0 ? ' off' : '') + '" data-c="ac|' + i + '" data-tip="<b>' + a + '</b><br>' + N(g[i][0]) + ' clientes · ' + RF(g[i][1]) + ' de perda esperada"><u><i>' + nAcao(i) + '</i>' + acaoCurta(i) + '</u><span class="num" style="text-align:right">' + N(g[i][0]) + '</span><span class="num" style="text-align:right;font-weight:600">' + P(g[i][1] / tot, 0) + '</span>' +
      '<span class="trilho"><i class="' + (i < 2 ? 'dn' : i < 4 ? 'wa' : '') + '" data-w="' + (mx ? g[i][1] / mx * 100 : 0).toFixed(1) + '"></i></span></div>';
  }).join('') + '<div class="fxn" style="margin-top:8px">Ações 1 e 2 custam contato ou benefício; 3 e 4 são automáticas e quase sem custo; 5 mantém o relacionamento sem cupom.</div>';
}
function hLst() {
  var a = sel(false, false);
  return '<h3>Lista priorizada<em>' + N(a.length) + ' clientes, nomes fictícios</em><b>' + RF(perdaDe(a)) + '</b></h3><div class="rol" style="height:310px"><table class="t rsl"><tr><th>Cliente · motivo</th><th>Segmento</th><th>Risco</th><th>Em jogo</th><th>Perda</th><th>Aç.</th></tr>' +
    a.slice(0, 150).map(function (x) {
      return '<tr data-tip="<b>' + x[0] + '</b><br><span class=tw>' + x[9] + '<br>' + x[10] + ' dias sem comprar · ' + x[11] + ' compras em 12 meses<br>Causa principal: ' + D.causas[x[8]] + '<br>Ação: ' + D.acoes[x[7]] + '</span>"><td>' + x[0] + '<small>' + x[9] + '</small></td><td>' + x[1] + '</td><td class="' + (x[2] >= .5 ? 'dn' : x[2] >= .3 ? 'wa' : '') + '">' + P(x[2], 0) + '</td><td>' + R(x[3]) + '</td><td style="font-weight:700">' + R(x[4]) + '</td><td class="ac">' + nAcao(x[7]) + '</td></tr>';
    }).join('') + (a.length > 150 ? '<tr><td colspan="6" class="mu">+ ' + N(a.length - 150) + ' clientes com perda menor</td></tr>' : '') + (a.length ? '' : '<tr><td colspan="6" class="mu">Nenhum cliente nesta combinação.</td></tr>') + '</table></div>';
}
function conc(a) {
  if (!a.length) return 0;
  var k = Math.max(1, Math.round(a.length * .2)), s = a.slice().sort(function (x, y) { return y[4] - x[4]; });
  return perdaDe(s.slice(0, k)) / (perdaDe(s) || 1);
}
function hKpsR() {
  var a = sel(false, false), pe = perdaDe(a), pm = media(a.map(function (x) { return x[2]; })), ej = soma(a.map(function (x) { return x[3]; })), filtro = S.cel || S.ac >= 0;
  return [
    {l: 'Clientes', v: a.length, f: 'N', s1: filtro ? 'de ' + N(D.cli.length) + ' na matriz' : 'recorrentes ativos', s2: '2 ou mais compras no ano', tip: 'Clientes da base ativa com pelo menos 2 compras: quem tem hábito para perder.'},
    {l: 'Perda esperada', v: pe, f: 'R', neg: true, s1: filtro ? P(pe / (perdaDe(D.cli) || 1), 0) + ' da perda da matriz' : 'nos próximos 12 meses', s2: 'risco × valor em jogo', tip: 'Soma, cliente a cliente, da probabilidade de abandono × valor que ele traria em 12 meses.'},
    {l: 'Risco médio', v: pm, f: 'P', cor: pm >= .4 ? '#F87171' : pm >= .25 ? '#FBBF24' : '#8AD4FF', s1: 'de abandono em 90 dias', s2: 'modelo calibrado no histórico', tip: 'Probabilidade de não comprar nos 90 dias seguintes, média dos clientes da seleção.'},
    {l: 'Valor em jogo', v: ej, f: 'R', s1: 'receita de 12 meses', s2: 'se todos ficarem', tip: 'O que os clientes da seleção trariam em 12 meses se continuassem no ritmo de hoje.'},
    {l: 'Concentração', v: conc(a), f: 'P', s1: 'da perda nos 20% maiores', s2: (function (k) { return N(k) + (k === 1 ? ' cliente' : ' clientes'); })(Math.max(1, Math.round(a.length * .2))), tip: 'Quanto da perda esperada está no quinto de clientes com maior perda: o tamanho da lista que vale contato pessoal.'}
  ].map(kpi).join('');
}
function hFechoR() {
  var a = sel(false, false), pe = perdaDe(a), lei = [], cor = [], ala = [], top = a[0];
  var porAc = D.acoes.map(function () { return 0; }); a.forEach(function (x) { porAc[x[7]] += x[4]; });
  var mAc = 0; porAc.forEach(function (v, i) { if (v > porAc[mAc]) mAc = i; });
  var cz = D.causas.map(function () { return 0; }); a.forEach(function (x) { cz[x[8]] += x[4]; });
  var mCz = 0; cz.forEach(function (v, i) { if (v > cz[mCz]) mCz = i; });
  var rot = S.cel ? 'Na célula risco ' + FR[+S.cel.split('-')[0]] + ' × valor ' + FR[+S.cel.split('-')[1]] : S.ac >= 0 ? 'Na ação ' + nAcao(S.ac) : 'Na matriz';
  if (!a.length) return fecho(['Nenhum cliente nesta combinação: limpe um dos filtros.'], [], [], .35);
  lei.push(rot + ', <b>' + N(a.length) + ' clientes</b> somam <b class="dn">' + R(pe) + '</b> de perda esperada; os 20% maiores concentram <b>' + P(conc(a), 0) + '</b>.');
  lei.push('Causa principal que mais pesa: <b>' + D.causas[mCz] + '</b> (' + P(cz[mCz] / (pe || 1), 0) + ' da perda).');
  if (D.causas[mCz] === 'Entrega lenta') cor.push('A causa aqui é operacional: <b>atacar o tempo de entrega</b> desses clientes antes de oferecer cupom.');
  else {
    var bx = a.filter(function (x) { return x[2] < .2; }).length, al = a.filter(function (x) { return x[2] >= .5; }).length;
    if (bx) cor.push('Cupom para quem tem risco baixo é custo sem retorno: <b>' + N(bx) + ' clientes</b> da seleção têm risco abaixo de 20%.');
    else cor.push('<b>' + N(al) + ' clientes</b> com risco acima de 50%: contato nesta semana, antes que completem 90 dias sem comprar.');
  }
  if (top) cor.push('Primeiro da fila: <b>' + top[0] + '</b>, ' + top[9] + '.');
  ala.push('A ação ' + nAcao(mAc) + ' (' + acaoCurta(mAc) + ') cobre <b>' + P(porAc[mAc] / (pe || 1), 0) + '</b> da perda desta seleção.');
  ala.push('Segurar 1 em cada 4 desses clientes devolve <b class="up">' + R(pe / 4) + '</b> em 12 meses; meça com grupo de controle (tela Campanhas).');
  return fecho(lei, cor, ala, .35);
}
PAG.risco = {
  titulo: 'Matriz de risco',
  sub: 'risco de abandono em 90 dias × valor em jogo',
  controles: function () { return (S.cel || S.ac >= 0 ? '<span class="chip" data-c="limpa|" style="cursor:pointer">limpar seleção ×</span>' : '<span class="mu" style="font-size:10.5px">clique numa célula ou numa ação</span>'); },
  rodape: function () { return 'Seleção: ' + (S.cel ? 'risco ' + FR[+S.cel.split('-')[0]] + ' × valor ' + FR[+S.cel.split('-')[1]] : 'todas as células') + (S.ac >= 0 ? ' · ação ' + nAcao(S.ac) : ''); },
  render: function (el) {
    el.innerHTML = '<div class="kps" style="grid-template-columns:repeat(5,1fr);height:94px">' + hKpsR() + '</div>' +
      '<div class="rsg"><div class="vidro entra" style="animation-delay:.1s">' + hMz() + '</div>' +
      '<div class="vidro entra" style="animation-delay:.15s">' + hPa() + '</div>' +
      '<div class="vidro entra" style="animation-delay:.2s">' + hLst() + '</div></div>' +
      '<div style="margin-top:10px">' + hFechoR() + '</div>';
  },
  clique: function (a, v) {
    if (a === 'cel') { S.cel = S.cel === v ? '' : v; S.ac = -1; }
    else if (a === 'ac') { S.ac = S.ac === +v ? -1 : +v; S.cel = ''; }
    else if (a === 'limpa') { S.cel = ''; S.ac = -1; }
    else return;
    desenhar(true);
  },
  ajuda: {
    intro: 'Quem pode parar de comprar e quanto isso custa. Cada cliente recorrente da base ativa tem uma probabilidade de abandono e um valor em jogo; a perda esperada é o produto dos dois e ordena a fila de ação.',
    itens: [
      ['Probabilidade de abandono', 'Chance de o cliente não comprar nos 90 dias seguintes.', 'média de dois modelos: gradient boosting treinado em posições passadas (recência, frequência, ritmo, tendência, entrega, desconto) e a chance de não comprar do MBG/NBD', 'Separa quem está indo embora de quem só está num intervalo normal.'],
      ['Valor em jogo', 'A receita que o cliente traria em 12 meses se continuasse.', 'CLV de 12 meses (MBG/NBD × Gamma-Gamma) ÷ probabilidade de estar ativo: o gasto se o cliente continuar, sem descontar o risco duas vezes', 'Pesa o risco: perder um campeão custa mais que perder um eventual.'],
      ['Perda esperada', 'O que se espera perder com o cliente.', 'probabilidade de abandono × valor em jogo', 'Ordena a lista: quem atender primeiro.'],
      ['Faixas', 'Risco e valor em cinco faixas cada, formando a matriz.', 'cortes fixos de probabilidade e quintis de valor em jogo', 'Cada célula sugere um tipo de ação e de custo.'],
      ['Plano de ação', 'Ação sugerida por combinação de risco e valor: contato pessoal no topo, lembrete sem custo embaixo, sem ação para quem está seguro.', 'regra de negócio sobre a célula (src/clientes/risco.py)', 'Gasta o esforço caro só onde a perda é alta.'],
      ['Motivos', 'Os sinais que mais pesaram no risco de cada cliente: dias sem comprar, queda de frequência, entrega lenta.', 'contribuição de cada variável no gradient boosting (SHAP), cliente a cliente', 'Diz o que falar no contato.']
    ],
    uso: ['Clique numa célula para filtrar a lista e o plano de ação; clique de novo para limpar.', 'Clique numa ação para ver onde ela cai na matriz.', 'Passe o mouse numa linha da lista para ver motivos, recência e causa principal.'],
    lim: ['Só clientes recorrentes ativos (2 ou mais compras): novos e inativos têm telas próprias.', 'A probabilidade é estimativa; a lista ordena prioridade, não garante quem vai sair.']
  }
};
