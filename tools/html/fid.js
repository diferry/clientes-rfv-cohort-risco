/* Fidelidade e engajamento: onde falta identificacao do cliente e o simulador do cartao fidelidade (brinde progressivo).
   D.tipos: [tipo de pedido, pedidos 12m, % identificado, ticket]. D.por_pp: o que 1 p.p. de identificacao a mais em
   salao, ficha e balcao traz por ano. D.hist: [pedidos no ano, clientes] dos identificados ativos. O simulador repete
   clientes.fidelidade.programa: fu = f x (1 + u); brindes = soma floor(fu / N); resultado = pedidos a mais x ticket x
   margem - brindes x custo; empate = menor u (passo 0,001) com resultado >= 0. */
css('.fdg{display:grid;grid-template-columns:384px 1fr 330px;gap:10px;height:366px;margin-top:10px}.fdg .vidro{padding:10px 13px;overflow:hidden}.fdg h3{margin-bottom:8px}' +
  '.fdt{margin-bottom:9px}.fdt .l{display:flex;justify-content:space-between;font-size:11px;color:var(--sub);margin-bottom:3px}.fdt .l b{color:var(--txt);font-weight:600}' +
  '.fdt .bar{position:relative;height:12px;border-radius:4px;background:var(--chip);overflow:hidden}.fdt .bar i{position:absolute;left:0;top:0;bottom:0;border-radius:4px}' +
  '.fdm{margin-top:6px;padding:8px 10px;border-radius:10px;background:rgba(138,212,255,.06);border:1px solid var(--glb)}.fdm .t{font-size:10.5px;color:var(--sub);margin-bottom:5px}' +
  '.fdm .g{display:grid;grid-template-columns:repeat(3,1fr);gap:6px}.fdm .g div{font-size:9.8px;color:var(--mut);line-height:1.3}.fdm .g b{display:block;font-size:15px;color:var(--acc);font-weight:700}' +
  '.fdc{display:flex;gap:10px;align-items:center;margin-bottom:7px;flex-wrap:nowrap;white-space:nowrap}.fdc .q{display:flex;align-items:center;gap:5px;font-size:10.5px;color:var(--sub);white-space:nowrap}' +
  '.fdc .q b{min-width:30px;text-align:center;color:var(--txt);font-size:12px}.fdc .bt{cursor:pointer;width:20px;height:20px;line-height:19px;text-align:center;border-radius:6px;border:1px solid var(--glb);background:var(--chip);color:var(--txt);font-size:13px}' +
  '.fdc .bt:hover{border-color:rgba(138,212,255,.5)}.fdc .chip{font-size:10px;padding:2px 9px}' +
  '.fdr{display:grid;grid-template-columns:repeat(3,1fr);gap:6px;margin-bottom:6px}.fdr div{padding:5px 8px;border-radius:9px;background:var(--chip);border:1px solid var(--bor);font-size:9.8px;color:var(--mut);line-height:1.25}' +
  '.fdr div b{display:block;font-size:14px;color:var(--txt);font-weight:700}' +
  '.fdp{padding:5px 9px;border-radius:10px;background:var(--chip);border:1px solid var(--bor);margin-bottom:5px;font-size:9.8px;line-height:1.28;color:var(--sub)}' +
  '.fdp b{display:block;color:var(--txt);font-size:11px;margin-bottom:1px}.fdp i{font-style:normal;color:var(--acc)}.fdp .pq{color:var(--mut);font-size:9.4px;margin-top:1px}');
var CORB = ['#FBBF24', '#A78BFA', '#8AD4FF'];
S.n = Math.min(10, Math.max(3, hn('n', D.a_cada)));
S.b = Math.min(D.brindes.length - 1, Math.max(0, hn('b', 1)));
S.u = Math.min(30, Math.max(0, hn('u', Math.round(D.uplift * 100))));
/* simulador: mesma conta do Python sobre o histograma de frequencia */
function simula(n, custo, u) {
  var br_ = 0, extra = 0;
  D.hist.forEach(function (h) { var f = h[0], c = h[1], fu = f * (1 + u); br_ += c * Math.floor(fu / n); extra += c * (fu - f); });
  return {brindes: br_, extra: extra, custo: br_ * custo, margem: extra * D.ticket * D.margem, res: extra * D.ticket * D.margem - br_ * custo};
}
function empate(n, custo) {
  for (var k = 0; k <= 1000; k++) { if (simula(n, custo, k / 1000).res >= 0) return k / 1000; }
  return null;
}
function cen() {
  var cu = D.brindes[S.b][1], u = S.u / 100, s = simula(S.n, cu, u), z = simula(S.n, cu, 0);
  s.morto = z.custo; s.morto_n = z.brindes; s.emp = empate(S.n, cu); s.u = u; s.cu = cu; s.nome = D.brindes[S.b][0];
  return s;
}
function semId() {
  var p = 0, i = 0;
  D.tipos.forEach(function (t) { if (D.canais_sem_id.indexOf(t[0]) >= 0) { p += t[1]; i += t[1] * t[2]; } });
  return [p, p ? i / p : 0];
}
function hKpsF(s) {
  return [
    {l: 'Pedidos identificados', v: D.ident, f: 'P', s1: 'dos ' + N(D.total) + ' pedidos em 12 meses', s2: 'quase todos de entrega (iFood)', tip: 'Pedido com cliente identificado (CPF). Só esses pedidos entram no RFV, no cohort e nas campanhas.', s: D.ident_meses.map(function (x) { return x[1]; }), sr: D.ident_meses.map(function (x) { return x[0]; }), st: '% de pedidos com cliente'},
    {l: 'Salão, ficha e balcão', v: D.sem_id, f: 'N', neg: true, s1: P(D.sem_id / D.total, 0) + ' dos pedidos: salão, ficha e balcão', s2: 'ticket médio ' + R2(D.ticket_sem), tip: 'Pedidos de salão, ficha/senha e balcão nos últimos 12 meses. Hoje a casa não pede identificação nesses tipos.'},
    {l: 'Valor de 1 p.p.', v: D.por_pp.clientes, f: 'N', s1: 'clientes novos contatáveis por ano', s2: '+' + N(D.por_pp.pedidos) + ' pedidos e ' + R(D.por_pp.receita) + ' com dono', tip: 'Cada ponto percentual a mais de identificação em salão, ficha e balcão: pedidos/ano × 1%, divididos pela frequência dos identificados (' + br(D.freq, 2) + ' pedidos/ano).'},
    {l: 'Resultado do cartão', v: s.res, f: 'R', cor: s.res >= 0 ? '#4ADE80' : '#F87171', s1: s.nome + ' a cada ' + S.n + ' pedidos', s2: 'com ' + P(s.u, 0) + ' a mais de frequência', tip: 'Margem dos pedidos a mais menos o custo de todos os brindes no ano, inclusive os de quem viria de qualquer jeito.'},
    {l: 'Uplift de empate', v: s.emp === null ? 0 : s.emp, f: 'P', cor: '#FBBF24', s1: 'de frequência a mais paga o brinde', s2: 'o número a testar com grupo de controle', tip: 'Menor aumento de frequência dos membros com resultado maior ou igual a zero.'}
  ].map(kpi).join('');
}
function hIdent() {
  var mx = 0, si = semId(), ganho = Math.max(0, D.meta_ident - si[1]) * 100;
  D.tipos.forEach(function (t) { mx = Math.max(mx, t[1]); });
  var h = '<h3>Onde falta identificação<em>12 meses · <span class="up">verde</span> = com cliente</em></h3>';
  D.tipos.forEach(function (t, j) {
    var w = t[1] / mx * 100, sem = D.canais_sem_id.indexOf(t[0]) >= 0;
    h += '<div class="fdt" data-tip="<b>' + t[0] + '</b><br>' + N(t[1]) + ' pedidos · ' + P(t[2]) + ' com cliente<br>ticket médio ' + R2(t[3]) + '">' +
      '<div class="l"><span><b>' + t[0] + '</b> · ' + N(t[1]) + ' pedidos</span><span class="' + (t[2] < .1 ? 'dn' : 'up') + '">' + P(t[2]) + ' com cliente</span></div>' +
      '<div class="bar"><i style="width:' + w.toFixed(1) + '%;background:' + (sem ? '#2A3F5A' : '#2A4A6A') + '"></i><i style="width:' + (w * t[2]).toFixed(1) + '%;background:#4ADE80"></i></div></div>';
  });
  h += '<div class="fdm"><div class="t">Se salão, ficha e balcão chegarem a <b class="ac">' + P(D.meta_ident, 0) + '</b> identificados (hoje ' + P(si[1]) + '), por ano:</div><div class="g">' +
    '<div><b class="num" data-cnt="' + ganho * D.por_pp.clientes + '" data-f="N">' + N(ganho * D.por_pp.clientes) + '</b>clientes novos na base contatável</div>' +
    '<div><b class="num" data-cnt="' + ganho * D.por_pp.pedidos + '" data-f="N">' + N(ganho * D.por_pp.pedidos) + '</b>pedidos com dono</div>' +
    '<div><b class="num" data-cnt="' + ganho * D.por_pp.receita + '" data-f="R">' + R(ganho * D.por_pp.receita) + '</b>receita que entra no RFV</div></div></div>' +
    '<div class="mtn" style="font-size:9.8px;color:var(--mut);line-height:1.35;margin-top:7px">A meta vem de [fidelidade] meta_identificacao no config. Cada p.p. = ' + N(D.por_pp.pedidos) + ' pedidos ÷ ' + br(D.freq, 2) + ' pedidos/ano por cliente.</div>';
  return h;
}
/* curva resultado x uplift, de 0% a 30%, com o empate e o cenario escolhido */
function curva(W, H, s) {
  var pl = 46, pr = 10, pt = 8, pb = 18, pts = [], mn = 0, mx = 0, k;
  for (k = 0; k <= 60; k++) { var u = k / 200, v = simula(S.n, s.cu, u).res; pts.push([u, v]); mn = Math.min(mn, v); mx = Math.max(mx, v); }
  mx = teto(mx * 1.05); mn = mn < 0 ? -teto(-mn * 1.1) : 0;
  var X = function (u) { return pl + u / .3 * (W - pl - pr); }, Y = function (v) { return pt + (mx - v) / (mx - mn) * (H - pt - pb); }, g = '';
  [mn, 0, mx / 2, mx].forEach(function (v, i) { if (i === 0 && mn === 0) return; g += '<line x1="' + pl + '" x2="' + (W - pr) + '" y1="' + Y(v) + '" y2="' + Y(v) + '" stroke="' + (v === 0 ? '#3A526E' : '#1D3450') + '" stroke-width="' + (v === 0 ? 1 : .6) + '"/><text x="' + (pl - 6) + '" y="' + (Y(v) + 3) + '" text-anchor="end" fill="#5F7388" font-size="9">' + R(v, true) + '</text>'; });
  [0, .05, .1, .15, .2, .25, .3].forEach(function (u) { g += '<text x="' + X(u) + '" y="' + (H - 4) + '" text-anchor="middle" fill="#5F7388" font-size="9">' + P(u, 0) + '</text>'; });
  var d = pts.map(function (p, i) { return (i ? 'L' : 'M') + X(p[0]).toFixed(1) + ' ' + Y(p[1]).toFixed(1); }).join(' '), id = uid();
  g += '<defs><linearGradient id="' + id + '" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#4ADE80" stop-opacity=".25"/><stop offset="1" stop-color="#4ADE80" stop-opacity="0"/></linearGradient></defs>';
  g += '<path d="' + d + ' L' + X(.3) + ' ' + Y(Math.max(mn, 0)) + ' L' + X(0) + ' ' + Y(Math.max(mn, 0)) + 'Z" fill="url(#' + id + ')"/><path d="' + d + '" fill="none" stroke="#4ADE80" stroke-width="2"/>';
  if (s.emp !== null && s.emp <= .3) g += '<circle cx="' + X(s.emp) + '" cy="' + Y(0) + '" r="4.5" fill="#FBBF24" stroke="#040B14" stroke-width="1.5"/><text x="' + (X(s.emp) + 7) + '" y="' + (Y(0) - 6) + '" fill="#FBBF24" font-size="9.5" font-weight="600">empate ' + P(s.emp, 1) + '</text>';
  g += '<line x1="' + X(s.u) + '" x2="' + X(s.u) + '" y1="' + pt + '" y2="' + (H - pb) + '" stroke="#8AD4FF" stroke-dasharray="3 3" opacity=".7"/><circle cx="' + X(s.u) + '" cy="' + Y(s.res) + '" r="4" fill="#8AD4FF"/>' +
    '<text x="' + (X(s.u) + (s.u > .22 ? -6 : 6)) + '" y="' + (Y(s.res) + (s.res < 0 ? 14 : -7)) + '" text-anchor="' + (s.u > .22 ? 'end' : 'start') + '" fill="#8AD4FF" font-size="9.5" font-weight="600">' + R(s.res) + '</text>';
  return '<svg width="' + W + '" height="' + H + '" style="display:block" data-tip="Resultado do ano por uplift de frequência dos membros: ' + s.nome + ' a cada ' + S.n + ' pedidos.">' + g + '</svg>';
}
function hCartao(s) {
  var q = function (rot, a, val, txt, mn, mx) {
    return '<div class="q">' + rot + '<span class="bt" data-c="' + a + '|' + Math.max(mn, val - 1) + '">−</span><b>' + txt + '</b><span class="bt" data-c="' + a + '|' + Math.min(mx, val + 1) + '">+</span></div>';
  };
  return '<h3>Cartão fidelidade<em>a cada N pedidos identificados, um brinde</em></h3>' +
    '<div class="fdc">' + q('a cada', 'n', S.n, S.n, 3, 10) +
    '<div class="q">' + D.brindes.map(function (b, i) { return '<span class="chip' + (i === S.b ? ' on' : '') + '" data-c="b|' + i + '" data-tip="Custo para a casa: ' + R2(b[1]) + '">' + b[0] + '</span>'; }).join('') + '</div>' +
    q('ped. · uplift', 'u', S.u, S.u + '%', 0, 30) + '</div>' +
    '<div class="fdr">' +
    '<div><b class="num" data-cnt="' + s.brindes + '" data-f="N">' + N(s.brindes) + '</b>brindes no ano (' + R2(s.cu) + ' cada)</div>' +
    '<div><b class="dn num" data-cnt="' + s.custo + '" data-f="R">' + R(s.custo) + '</b>custo dos brindes</div>' +
    '<div data-tip="Brindes que a casa daria só pela frequência que já existe, sem nenhum pedido a mais."><b class="wa num" data-cnt="' + s.morto + '" data-f="R">' + R(s.morto) + '</b>custo morto: quem viria de qualquer jeito</div>' +
    '<div><b class="num" data-cnt="' + s.extra + '" data-f="N">' + N(s.extra) + '</b>pedidos a mais (' + P(s.u, 0) + ')</div>' +
    '<div><b class="up num" data-cnt="' + s.margem + '" data-f="R">' + R(s.margem) + '</b>margem a mais (' + P(D.margem, 0) + ')</div>' +
    '<div><b class="num" style="color:' + (s.res >= 0 ? '#4ADE80' : '#F87171') + '" data-cnt="' + s.res + '" data-f="R">' + R(s.res) + '</b>resultado no ano</div></div>' +
    curva(468, 136, s) +
    '<div class="mtn" style="font-size:9.8px;color:var(--mut);line-height:1.35;margin-top:3px">' + N(soma(D.hist.map(function (h) { return h[1]; }))) + ' clientes identificados ativos em 12 meses, com a frequência real de cada um. Uplift, custo do brinde e N são hipóteses em [fidelidade] do config.</div>';
}
function hPol() {
  return '<h3>Políticas de engajamento<em>o que trocar, com quem</em></h3>' + D.politicas.map(function (p, j) {
    return '<div class="fdp entra" style="animation-delay:' + (.2 + j * .05) + 's"><b>' + p[0] + '</b><i>' + p[1] + '</i><div class="pq"><span class="sb">' + p[2] + '</span> · ' + p[3] + '</div></div>';
  }).join('');
}
function hFechoF(s) {
  var lei = [], cor = [], ala = [], ent = D.tipos.filter(function (t) { return t[0] === 'Entrega'; })[0], si = semId();
  lei.push('Só <b>' + P(D.ident) + '</b> dos pedidos têm cliente, e quase todos vêm da entrega (' + P(ent ? ent[2] : 0, 0) + ' identificados, o iFood). Salão, ficha e balcão são <b>' + P(D.sem_id / D.total, 0) + '</b> dos pedidos e o RFV não os enxerga.');
  lei.push('O cartão com ' + s.nome.toLowerCase() + ' a cada ' + S.n + ' pedidos se paga com <b class="wa">' + (s.emp === null ? 'mais de 100%' : P(s.emp, 1)) + '</b> de frequência a mais; com ' + P(s.u, 0) + ' o resultado é <b class="' + (s.res >= 0 ? 'up' : 'dn') + '">' + R(s.res) + '</b> no ano.');
  cor.push('Pedir identificação no salão e na ficha: cada p.p. traz <b>' + N(D.por_pp.clientes) + ' clientes</b> por ano para a régua (hoje ' + P(si[1]) + ' nesses tipos).');
  cor.push('O brinde também vai para quem viria de qualquer jeito: <b class="wa">' + R(s.morto) + '</b> de custo morto. O empate em uplift é o número a medir com grupo de controle antes de escalar.');
  ala.push('Trocar desconto por <b>brinde de baixo custo</b> (café, sobremesa): recompensa a frequência sem mexer no ticket.');
  ala.push('Pesquisa curta pelo WhatsApp em troca de cupom ouve o motivo da compra; o NPS entra quando houver essa fonte.');
  return fecho(lei, cor, ala, .35);
}
PAG.fid = {
  titulo: 'Fidelidade e engajamento',
  sub: 'quanto vale conhecer o cliente e quando o brinde se paga',
  controles: function () { return ''; },
  rodape: function () { return 'Pedidos dos últimos 12 meses · cartão: ' + D.brindes[S.b][0].toLowerCase() + ' a cada ' + S.n + ' pedidos, uplift ' + S.u + '%'; },
  render: function (el) {
    var s = cen();
    el.innerHTML = '<div class="kps" style="grid-template-columns:repeat(5,1fr);height:94px">' + hKpsF(s) + '</div>' +
      '<div class="fdg"><div class="vidro entra" style="animation-delay:.1s">' + hIdent() + '</div>' +
      '<div class="vidro entra" style="animation-delay:.15s">' + hCartao(s) + '</div>' +
      '<div class="vidro entra" style="animation-delay:.2s">' + hPol() + '</div></div>' +
      '<div style="margin-top:10px">' + hFechoF(s) + '</div>';
  },
  clique: function (a, v) {
    if (a === 'n') S.n = +v;
    else if (a === 'b') S.b = +v;
    else if (a === 'u') S.u = +v;
    else return;
    desenhar(true);
  },
  ajuda: {
    intro: 'A base só conhece quem se identifica no pedido. Esta tela mede onde a identificação falta, quanto vale cada ponto a mais e quando um cartão fidelidade de brinde progressivo se paga.',
    itens: [
      ['Pedido identificado', 'Pedido com cliente (CPF) associado.', 'pedidos com cliente ÷ pedidos válidos, por tipo de pedido, nos últimos 12 meses', 'Só o pedido identificado entra no RFV, no cohort e nas campanhas.'],
      ['Valor de 1 p.p.', 'O que cada ponto percentual a mais de identificação em salão, ficha e balcão traz por ano.', 'pedidos/ano desses tipos × 1%; clientes = esses pedidos ÷ frequência média dos identificados; receita = valor desses pedidos × 1%', 'Põe preço na identificação: quantos clientes a régua passa a alcançar.'],
      ['Cartão fidelidade', 'A cada N pedidos identificados, um brinde (café, sobremesa ou chopp).', 'sobre a frequência real de 12 meses de cada cliente: fu = f × (1 + uplift); brindes = soma de floor(fu ÷ N); resultado = pedidos a mais × ticket × margem − brindes × custo', 'Recompensa a frequência sem dar desconto no ticket.'],
      ['Custo morto', 'Brindes pagos pela frequência que já existia.', 'o mesmo cálculo com uplift zero', 'É o que o programa custa mesmo que ninguém compre mais.'],
      ['Uplift de empate', 'Menor aumento de frequência que paga o programa.', 'menor uplift (passo de 0,1%) com resultado ≥ 0', 'É a hipótese a testar com grupo de controle antes de escalar.'],
      ['Políticas', 'Trocas de engajamento sugeridas por público.', 'texto de negócio em [fidelidade] politicas do config/negocio.toml', 'Ajuste à sua casa; os números vêm dos dados.']
    ],
    uso: ['Use − e + para mudar N e o uplift; os chips trocam o brinde.', 'A curva mostra o resultado do ano por uplift; o ponto amarelo é o empate.', 'Passe o mouse nas barras para ver volume, identificação e ticket de cada tipo de pedido.'],
    lim: ['Uplift, custo do brinde e margem são hipóteses do config até um teste com grupo de controle.', 'O simulador vale para os já identificados; quem entra no programa pelo salão ainda não tem histórico.', 'NPS e pesquisa de satisfação ficam para quando houver essa fonte.']
  }
};
