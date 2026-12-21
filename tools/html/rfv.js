/* RFV: segmento de cada cliente na data de posicao, pela regua do negocio (config/negocio.toml).
   D.seg: [nome, clientes, valor 12 meses, recencia media, frequencia media, ticket medio, acao sugerida] na ordem de D.nomes.
   D.cubo: [nota de recencia, nota de frequencia, nota de ticket, clientes, valor 12 meses] da base ativa.
   D.cortes_ticket: [nota, menor ticket, maior ticket]. D.perfis: nome -> [quem, representa, objetivo, campanha, oferta, canal, kpi].
   D.evo: clientes por segmento em 24 fins de mes. */
css('.rfg{display:grid;grid-template-columns:420px 1fr 372px;gap:10px;height:366px;margin-top:10px}' +
  '.rfg .vidro{padding:11px 13px}.rfg h3{margin-bottom:8px}' +
  '.rfx{display:grid;grid-template-columns:62px 326px;margin-top:2px}.rfx .yl{display:grid;grid-template-rows:repeat(5,50px);gap:4px}' +
  '.rfx .yl span,.rfx .xl span{display:flex;flex-direction:column;justify-content:center;font-size:10px;color:var(--cor);line-height:1.2}.rfx .yl span{align-items:flex-end;padding-right:7px}' +
  '.rfx s.rot{text-decoration:none;color:var(--mut);font-size:9px}.rfx .xl{display:grid;grid-template-columns:repeat(5,1fr);gap:4px;margin-top:4px}.rfx .xl span{align-items:center}' +
  '.rfb{position:absolute;inset:0;pointer-events:none;transition:.2s}.rfb.on{filter:drop-shadow(0 0 1px #fff) drop-shadow(0 0 1px #fff) drop-shadow(0 0 7px rgba(255,255,255,.55));z-index:2}' +
  '.rfb>s{position:absolute;pointer-events:auto;cursor:pointer;text-decoration:none;transition:.15s}.rfb:hover>s{filter:brightness(1.18)}.rfb>s.ap{opacity:.22}' +
  '.rfb>u{position:absolute;text-decoration:none;font-size:8.5px;font-weight:700;color:#fff;white-space:nowrap;text-shadow:0 1px 3px rgba(0,0,0,.7)}' +
  '.rfb>b{position:absolute;transform:translate(-50%,-50%);color:#fff;font-weight:800;text-shadow:0 1px 4px rgba(0,0,0,.6)}' +
  '.rfb>em{position:absolute;transform:translateX(-100%);font-style:normal;font-size:8.5px;font-weight:600;color:#fff;opacity:.9}' +
  '.gax{font-size:9px;letter-spacing:1px;text-transform:uppercase;color:var(--mut);text-align:center;margin:3px 0 0 62px}' +
  '.rsel{margin-top:6px;font-size:10.5px;color:var(--cor);padding:5px 8px;border-radius:9px;border:1px solid rgba(138,212,255,.3);background:rgba(42,117,184,.12);display:flex;justify-content:space-between;align-items:center;gap:6px}' +
  '.rsel .chip{font-size:9.5px;padding:1px 8px}' +
  '.sep{font-size:9px;letter-spacing:1.2px;text-transform:uppercase;color:var(--mut);margin:7px 0 3px;padding-top:6px;border-top:1px solid var(--bor)}' +
  '.mtg{display:flex;gap:5px;margin:-2px 0 8px}.mtg .chip{font-size:9.5px;padding:2px 9px}' +
  '.n3{display:grid;grid-template-columns:repeat(3,1fr);gap:10px;height:292px}.n3>div{display:flex;flex-direction:column}' +
  '.n3 h4{font-size:9.5px;letter-spacing:1px;text-transform:uppercase;color:var(--sub);font-weight:600;margin:0}.n3 h4 i{display:block;font-style:normal;letter-spacing:0;text-transform:none;color:var(--mut);font-size:9px;font-weight:400}' +
  '.n3 .cl{flex:1;display:grid;grid-template-columns:repeat(5,1fr);gap:4px;align-items:end;margin-top:6px;border-bottom:1px solid var(--bor)}' +
  '.n3 .cl>div{display:flex;flex-direction:column;align-items:center;justify-content:flex-end;height:100%;cursor:pointer}.n3 .cl>div:hover i{filter:brightness(1.25)}' +
  '.n3 .cl b{font-size:10px;font-weight:700;margin-bottom:2px}.n3 .cl i{display:block;width:100%;border-radius:5px 5px 0 0;transition:height .3s}.n3 .cl .ap{opacity:.3}' +
  '.n3 .nx{display:grid;grid-template-columns:repeat(5,1fr);gap:4px;text-align:center;font-size:10px;color:var(--cor);margin-top:3px}.n3 .nx s{display:block;text-decoration:none;color:var(--mut);font-size:8px;line-height:1.1}' +
  '.dt{display:grid;grid-template-columns:repeat(3,1fr);gap:5px;margin:6px 0}' +
  '.dt div{padding:4px 7px;border-radius:9px;background:rgba(14,31,51,.7);border:1px solid var(--bor)}.dt span{display:block;font-size:8.5px;letter-spacing:.8px;text-transform:uppercase;color:var(--mut)}' +
  '.dt b{display:block;font-size:12.5px;margin-top:1px}' +
  '.pf{font-size:10.5px;line-height:1.4;color:var(--cor)}.pf div{padding:3px 0;border-top:1px dashed var(--bor)}.pf em{font-style:normal;font-size:8.5px;letter-spacing:.9px;text-transform:uppercase;color:var(--acc);margin-right:5px}' +
  '.pf .cp{padding:5px 8px;margin:3px 0;border-radius:9px;border:1px solid rgba(138,212,255,.25);background:rgba(42,117,184,.10);border-top:1px solid rgba(138,212,255,.25)}');
var CORSEG = {'Campeões': '#4ADE80', 'Leais': '#22C55E', 'Fiéis em potencial': '#8AD4FF', 'Novos clientes': '#5AAEEB', 'Promissores': '#3B82C4',
  'Em atenção': '#FBBF24', 'Hibernando': '#FB923C', 'Em risco': '#F87171', 'Não pode perder': '#F472B6', 'Dormentes': '#A78BFA', 'Perdidos': '#94A3B8',
  'Recuperáveis': '#C4B5FD', 'Inativos': '#5F7388'};
var ABV = {'Fiéis em potencial': 'Fiéis pot.', 'Não pode perder': 'Não perder', 'Novos clientes': 'Novos'};
var NA = 11; /* os 11 primeiros segmentos sao a base ativa; Recuperaveis e Inativos ficam fora */
var ESFRIA = ['Em atenção', 'Hibernando', 'Em risco', 'Não pode perder', 'Dormentes', 'Perdidos'];
function totAtivos(k) { var s = 0; for (var i = 0; i < NA; i++) s += D.seg[i][k] || 0; return s; }
function ixSeg(nome) { return D.nomes.indexOf(nome); }
function segNota(r, f) { for (var i = 0; i < D.por_nota.length; i++) if (D.por_nota[i][0] === r && D.por_nota[i][1] === f) return D.por_nota[i][2]; return 'Inativos'; }
var MX = 0;
D.seg.forEach(function (x, i) { if (i < NA && x[2] > D.seg[MX][2]) MX = i; });
function lista(k) { var v = hp(k); return v ? v.split(',').map(Number) : []; }
S.vis = hp('vis') || 'cli';
S.modo = hp('modo') || 'seg';
S.sel = hp('seg') !== '' && !isNaN(+hp('seg')) ? +hp('seg') : MX;
S.fx = [lista('fr'), lista('ff'), lista('fv')]; /* notas escolhidas nas barras de recencia, frequencia e ticket */
/* rotulos da regua: nota 5 e a melhor */
function rotR(n) { var c = D.cortes.recencia, k = 5 - n; return k === 0 ? 'até ' + c[0] + ' d' : (c[k - 1] + 1) + ' a ' + c[k] + ' d'; }
function rotF(n) { var c = D.cortes.frequencia, k = 5 - n; return k === 0 ? c[0] + '+ dias' : k === 4 ? c[4] + ' dia' : c[k] + ' a ' + (c[k - 1] - 1); }
function rotV(n) { var t = D.cortes_ticket.filter(function (x) { return x[0] === n; })[0]; return !t ? '' : n === 5 ? R2(t[1]) + ' ou mais' : n === 1 ? 'até ' + R2(t[2]) : R2(t[1]) + ' a ' + R2(t[2]); }
/* rotulo curto do eixo de ticket (o tooltip traz a faixa completa) */
function rotVc(n) { var t = D.cortes_ticket.filter(function (x) { return x[0] === n; })[0]; return !t ? '' : n === 5 ? br(t[1], 0) + '+' : n === 1 ? 'até ' + br(t[2], 0) : br(t[1], 0) + '–' + br(t[2], 0); }
var ROT = [rotR, rotF, rotV], ROTC = [rotR, rotF, rotVc], DIM = ['Recência', 'Frequência', 'Ticket médio'], LET = ['R', 'F', 'T'];
function temFiltro() { return S.fx[0].length + S.fx[1].length + S.fx[2].length > 0; }
/* a linha do cubo passa no filtro das barras, ignorando a dimensao "fora" (para o filtro cruzado de cada grafico) */
function passa(c, fora) { for (var d = 0; d < 3; d++) if (d !== fora && S.fx[d].length && S.fx[d].indexOf(c[d]) < 0) return false; return true; }
function selecao() { var n = 0, v = 0; D.cubo.forEach(function (c) { if (passa(c, -1)) { n += c[3]; v += c[4]; } }); return [n, v]; }
function hKps() {
  var atv = D.evo.map(function (m) { var s = 0; for (var i = 0; i < NA; i++) s += m[i]; return s; }), n = atv.length;
  var ba = atv[n - 1], ha = atv[n - 13], va = totAtivos(2);
  return [
    {l: 'Base ativa', v: ba, f: 'N', s1: pil(dlt(ba, ha)) + ' <em>vs ' + D.meses[n - 13] + '</em>', s2: 'comprou nos últimos ' + D.cortes.recencia[4] + ' dias', s: atv, sr: D.meses, st: 'Base ativa no fim do mês', tip: 'Clientes com compra dentro do último corte de recência. Clique para ver os 24 meses.'},
    {l: 'Valor em 12 meses', v: va, f: 'R', s1: 'ticket médio ' + R2(va / Math.max(1, soma(D.seg.slice(0, NA).map(function (x) { return x[1] * x[4]; })))), s2: 'só a base ativa', tip: 'Receita dos últimos 365 dias dos clientes da base ativa.'},
    {l: 'Recuperáveis', v: D.seg[NA][1], f: 'N', s1: D.cortes.recencia[4] + 1 + ' a ' + D.cortes.recuperavel + ' dias sem comprar', s2: 'público da recuperação', cor: '#C4B5FD', tip: 'Saíram da base ativa há pouco e ainda voltam com alguma frequência.'},
    {l: 'Inativos', v: D.seg[NA + 1][1], f: 'N', s1: 'mais de ' + D.cortes.recuperavel + ' dias sem comprar', s2: P(D.seg[NA + 1][1] / soma(D.seg.map(function (x) { return x[1]; })), 0) + ' de todos os clientes', neg: true, tip: 'Clientes sem compra há mais tempo que o limite de recuperação.'},
    {l: 'Pedidos identificados', v: D.identificados, f: 'P', s1: 'só esses pedidos têm cliente', s2: 'o resto não entra no RFV', tip: 'Parte dos pedidos com cliente identificado. O RFV, a cohort e o risco enxergam apenas essa parte.'}
  ].map(kpi).join('');
}
/* regua em blocos: celulas vizinhas do mesmo segmento formam um bloco so (cantos internos retos, sem vao) */
function hGrade() {
  var MW = 326, CH = 50, GP = 4, CW = (MW - 4 * GP) / 5, MH = 5 * CH + 4 * GP, k = S.vis === 'cli' ? 0 : 1, filt = temFiltro();
  var cel = {}, sgc = {}, r, f, tA = totAtivos(1), tV = totAtivos(2);
  D.cubo.forEach(function (c) { var q = c[0] + '_' + c[1]; cel[q] = cel[q] || [0, 0, 0, 0]; cel[q][2] += c[3]; cel[q][3] += c[4]; if (passa(c, -1)) { cel[q][0] += c[3]; cel[q][1] += c[4]; } });
  for (r = 1; r <= 5; r++) for (f = 1; f <= 5; f++) { var s0 = segNota(r, f); (sgc[s0] = sgc[s0] || []).push([r, f]); }
  var mesmo = function (r1, f1, s) { return r1 >= 1 && r1 <= 5 && f1 >= 1 && f1 <= 5 && segNota(r1, f1) === s; };
  var h = '<h3>Régua RFV<em>recência × frequência · clique num bloco</em></h3><div class="rfx"><div class="yl">';
  for (f = 5; f >= 1; f--) h += '<span><b>F' + f + '</b><s class="rot">' + rotF(f) + '</s></span>';
  h += '</div><div style="position:relative;width:' + MW + 'px;height:' + MH + 'px">';
  Object.keys(sgc).forEach(function (s) {
    var cs = sgc[s], q0 = ixSeg(s), cor = CORSEG[s] || '#5F7388', on = q0 === S.sel, tx = 0, ty = 0, topo = null, base = null, n = 0, v = 0;
    h += '<div class="rfb' + (on ? ' on' : '') + '">';
    cs.forEach(function (cf) {
      var cr = cf[0], cq = cf[1], L = mesmo(cr - 1, cq, s), Rt = mesmo(cr + 1, cq, s), U = mesmo(cr, cq + 1, s), Dn = mesmo(cr, cq - 1, s);
      var x0 = (cr - 1) * (CW + GP), y0 = (5 - cq) * (CH + GP), g = cel[cr + '_' + cq] || [0, 0, 0, 0], rd = function (a, b) { return a || b ? '0' : '9px'; };
      n += g[0]; v += g[1]; tx += x0 + CW / 2; ty += y0 + CH / 2;
      if (!topo || y0 < topo[1] || y0 === topo[1] && x0 < topo[0]) topo = [x0, y0];
      if (!base || y0 > base[1] || y0 === base[1] && x0 > base[0]) base = [x0, y0];
      h += '<s data-c="sel|' + q0 + '"' + (filt && !g[0] ? ' class="ap"' : '') + ' style="left:' + (x0 - (L ? GP / 2 : 0)).toFixed(1) + 'px;top:' + (y0 - (U ? GP / 2 : 0)).toFixed(1) + 'px;width:' + (CW + (L ? GP / 2 : 0) + (Rt ? GP / 2 : 0)).toFixed(1) + 'px;height:' + (CH + (U ? GP / 2 : 0) + (Dn ? GP / 2 : 0)).toFixed(1) + 'px;background:color-mix(in srgb,' + cor + ' 70%,#0B1828);border-radius:' + rd(L, U) + ' ' + rd(Rt, U) + ' ' + rd(Rt, Dn) + ' ' + rd(L, Dn) + '"' +
        ' data-tip="<b>' + s + '</b><br>R' + cr + ' · ' + rotR(cr) + ' sem comprar<br>F' + cq + ' · ' + rotF(cq) + ' com compra em 12 meses<br>' + (filt ? N(g[0]) + ' de ' + N(g[2]) + ' clientes na seleção · ' + R(g[1]) : N(g[2]) + ' clientes · ' + R(g[3])) + '"></s>';
    });
    tx /= cs.length; ty /= cs.length;
    var dentro = cs.some(function (cf) { return Math.abs((cf[0] - 1) * (CW + GP) + CW / 2 - tx) <= CW / 2 + GP && Math.abs((5 - cf[1]) * (CH + GP) + CH / 2 - ty) <= CH / 2 + GP; });
    if (!dentro) { tx = (cs[0][0] - 1) * (CW + GP) + CW / 2; ty = (5 - cs[0][1]) * (CH + GP) + CH / 2; }
    var um = cs.length === 1, val = k === 0 ? N(n) : R(v, true), pct = k === 0 ? n / (tA || 1) : v / (tV || 1);
    h += '<u style="left:' + (topo[0] + 5).toFixed(1) + 'px;top:' + (topo[1] + 3) + 'px' + (um ? ';white-space:normal;line-height:1.1;width:' + (CW - 8).toFixed(0) + 'px' : '') + '">' + (ABV[s] || s) + '</u>' +
      '<b class="num" style="left:' + tx.toFixed(1) + 'px;top:' + (ty + (um ? 9 : 0)).toFixed(1) + 'px;font-size:' + (um ? 13 : 17) + 'px">' + val + '</b>' +
      (um ? '' : '<em style="left:' + (base[0] + CW - 5).toFixed(1) + 'px;top:' + (base[1] + CH - 14) + 'px">' + P(pct, 0) + '</em>') + '</div>';
  });
  h += '</div><span></span><div class="xl">';
  for (r = 1; r <= 5; r++) h += '<span><b>R' + r + '</b><s class="rot">' + rotR(r) + '</s></span>';
  h += '</div></div>';
  if (filt) {
    var sl = selecao(), desc = [0, 1, 2].filter(function (d) { return S.fx[d].length; }).map(function (d) { return LET[d] + ' ' + S.fx[d].slice().sort().join(','); }).join(' · ');
    h += '<div class="rsel"><span>' + desc + ': <b>' + N(sl[0]) + ' clientes</b> (' + P(sl[0] / (tA || 1), 0) + ') · <b>' + R(sl[1]) + '</b> (' + P(sl[1] / (tV || 1), 0) + ' do valor)</span><span class="chip" data-c="limpa|1">limpar</span></div>';
  } else h += '<div class="gax">recência: dias sem comprar → mais recente</div>';
  return h;
}
function hBarras() {
  var k = S.vis === 'cli' ? 1 : 2, tot = totAtivos(k);
  var item = function (x, i) {
    return {n: x[0], v: x[k], cor: CORSEG[x[0]], on: i === S.sel, c: 'sel|' + i,
      ex: (k === 1 ? N(x[1]) : R(x[2])) + (i < NA ? ' <span class="mu">' + P(x[k] / tot, 0) + '</span>' : ''),
      tip: '<b>' + x[0] + '</b><br>' + N(x[1]) + ' clientes · ' + R(x[2]) + ' em 12 meses'};
  };
  var at = D.seg.slice(0, NA).map(item), fo = D.seg.slice(NA).map(function (x, j) { return item(x, NA + j); });
  return barrasH(at, {wn: 118, wv: 96, alt: 20}) + '<div class="sep">Fora da base ativa</div>' + barrasH(fo, {wn: 118, wv: 96, alt: 20});
}
/* tres graficos de barras (notas 1 a 5 de recencia, frequencia e ticket); cada um filtrado pelas outras duas escolhas */
function hNotas() {
  var k = S.vis === 'cli' ? 3 : 4, CORD = ['#8AD4FF', '#4ADE80', '#A78BFA'], SUB = ['dias sem comprar', 'dias com compra em 12 meses', 'gasto por dia de compra'];
  return '<div class="n3">' + [0, 1, 2].map(function (d) {
    var n = [0, 0, 0, 0, 0, 0], vv = [0, 0, 0, 0, 0, 0];
    D.cubo.forEach(function (c) { if (passa(c, d)) { n[c[d]] += c[3]; vv[c[d]] += c[4]; } });
    var t = k === 3 ? n : vv;
    var mx = Math.max.apply(null, t.slice(1)) || 1, tot = soma(t.slice(1)) || 1, sel = S.fx[d];
    var col = '', rot = '';
    for (var j = 1; j <= 5; j++) {
      var ap = sel.length && sel.indexOf(j) < 0;
      col += '<div data-c="f' + d + '|' + j + '" data-tip="<b>' + DIM[d] + ' · nota ' + j + '</b><br>' + j + ' = ' + ROT[d](j) + '<br>' + N(n[j]) + ' clientes · ' + R(vv[j]) + '<br>' + P(t[j] / tot, 0) + (k === 3 ? ' dos clientes' : ' do valor') + ' do gráfico"' + (ap ? ' class="ap"' : '') + '>' +
        '<b class="num">' + (k === 3 ? N(t[j]) : R(t[j], true)) + '</b><i style="height:' + (t[j] / mx * 100).toFixed(1) + '%;background:linear-gradient(180deg,' + CORD[d] + ',' + CORD[d] + '55)"></i></div>';
      rot += '<span>' + LET[d] + j + '<s>' + ROTC[d](j) + '</s></span>';
    }
    return '<div><h4>' + DIM[d] + '<i>' + SUB[d] + '</i></h4><div class="cl">' + col + '</div><div class="nx">' + rot + '</div></div>';
  }).join('') + '</div>';
}
function hMeio() {
  var k = S.vis === 'cli';
  return '<h3>' + (S.modo === 'seg' ? 'Segmentos<em>' + (k ? 'clientes e % da base ativa' : 'valor em 12 meses e % do valor') + '</em>' : 'Notas R · F · T<em>clique nas barras para filtrar a régua</em>') + '</h3>' +
    '<div class="mtg"><span class="chip' + (S.modo === 'seg' ? ' on' : '') + '" data-c="modo|seg">Segmentos</span><span class="chip' + (S.modo === 'not' ? ' on' : '') + '" data-c="modo|not">Notas R · F · Ticket</span></div>' +
    (S.modo === 'seg' ? hBarras() : hNotas());
}
function hDet() {
  var x = D.seg[S.sel], ativo = S.sel < NA, cor = CORSEG[x[0]], p = D.perfis[x[0]] || [];
  return '<h3><i style="width:10px;height:10px;border-radius:3px;background:' + cor + ';display:inline-block"></i><span style="color:var(--txt);font-size:12px;letter-spacing:.4px">' + x[0] + '</span><b>' + N(x[1]) + ' clientes</b></h3>' +
    '<div class="dt">' +
    '<div><span>% dos ativos</span><b class="num">' + (ativo ? P(x[1] / totAtivos(1), 1) : '—') + '</b></div>' +
    '<div><span>% do valor</span><b class="num">' + (ativo ? P(x[2] / totAtivos(2), 1) : '—') + '</b></div>' +
    '<div><span>Valor 12 meses</span><b class="num">' + R(x[2]) + '</b></div>' +
    '<div><span>Recência média</span><b class="num">' + br(x[3], 0) + ' dias</b></div>' +
    '<div><span>Dias com compra</span><b class="num">' + br(x[4], 1) + ' no ano</b></div>' +
    '<div><span>Ticket médio</span><b class="num">' + (x[5] ? R2(x[5]) : '—') + '</b></div></div>' +
    '<div class="pf"><div><em>Quem são</em>' + p[0] + '</div><div><em>O que representam</em>' + p[1] + '</div>' +
    '<div class="cp"><em>Campanha</em>' + p[3] + ' ' + p[4] + '</div>' +
    '<div><em>Canal</em>' + p[5] + ' <em style="margin-left:6px">Meta</em>' + p[6] + '</div></div>';
}
function hFecho() {
  var x = D.seg[S.sel], ta = totAtivos(1), tv = totAtivos(2), lei = [], cor = [], ala = [];
  var top = D.seg[0][1] + D.seg[1][1], topv = D.seg[0][2] + D.seg[1][2];
  var esf = 0, esfv = 0; D.seg.forEach(function (s) { if (ESFRIA.indexOf(s[0]) >= 0) { esf += s[1]; esfv += s[2]; } });
  if (temFiltro()) { var sl = selecao(); lei.push('A seleção das barras reúne <b>' + N(sl[0]) + ' clientes</b> (' + P(sl[0] / ta, 0) + ' da base ativa) e <b>' + P(sl[1] / tv, 0) + ' do valor</b> de 12 meses.'); }
  lei.push('<b>' + x[0] + '</b>: ' + N(x[1]) + ' clientes' + (S.sel < NA ? ' (' + P(x[1] / ta, 0) + ' da base ativa) e <b>' + P(x[2] / tv, 0) + ' do valor</b>' : ', fora da base ativa') + ', recência média de ' + br(x[3], 0) + ' dias.');
  lei.push('Campeões e Leais são <b>' + P(top / ta, 0) + ' dos ativos</b> e fazem <b>' + P(topv / tv, 0) + ' do valor</b> de 12 meses.');
  if (ESFRIA.indexOf(x[0]) >= 0) cor.push('<b>' + x[0] + '</b> está esfriando: ' + R(x[2]) + ' de valor em 12 meses em jogo, recência média de ' + br(x[3], 0) + ' dias.');
  cor.push('<b>' + N(esf) + ' clientes ativos esfriando</b> (atenção, risco, dormentes, perdidos) somam ' + R(esfv) + ': ' + P(esf / ta, 0) + ' da base ativa.');
  cor.push('<b>' + N(D.seg[NA][1]) + ' Recuperáveis</b> saíram há pouco e ainda voltam: a campanha de recuperação vale antes de virarem Inativos.');
  ala.push('<b>' + x[0] + '</b>: ' + D.perfis[x[0]][2] + ' ' + D.perfis[x[0]][3]);
  ala.push('Campeões e Leais respondem a reconhecimento, não a desconto: <b>' + N(top) + ' clientes</b> para um programa de benefício sem cupom.');
  ala.push('Régua e perfis estão em <b>config/negocio.toml</b>: outro negócio troca os cortes e as campanhas sem mexer no código.');
  return fecho(lei, cor, ala, .35);
}
PAG.rfv = {
  titulo: 'RFV',
  sub: 'quem é quem na carteira pela régua do negócio',
  controles: function () { return seg([['cli', 'Clientes'], ['val', 'Valor em 12 meses']], S.vis, 'vis'); },
  rodape: function () { return 'Segmento selecionado: ' + D.seg[S.sel][0] + (temFiltro() ? ' · filtro nas notas R · F · T' : '') + ' · régua e perfis em config/negocio.toml'; },
  render: function (el) {
    el.innerHTML = '<div class="kps" style="grid-template-columns:repeat(5,1fr);height:94px">' + hKps() + '</div>' +
      '<div class="rfg"><div class="vidro entra" style="animation-delay:.1s">' + hGrade() + '</div>' +
      '<div class="vidro entra" style="animation-delay:.15s">' + hMeio() + '</div>' +
      '<div class="vidro entra" style="animation-delay:.2s">' + hDet() + '</div></div>' +
      '<div style="margin-top:10px">' + hFecho() + '</div>';
  },
  clique: function (a, v) {
    if (a === 'vis') S.vis = v;
    else if (a === 'sel') S.sel = +v;
    else if (a === 'modo') S.modo = v;
    else if (a === 'limpa') S.fx = [[], [], []];
    else if (a.charAt(0) === 'f' && a.length === 2) {
      var d = +a.charAt(1), j = +v, ix = S.fx[d].indexOf(j);
      if (ix >= 0) S.fx[d].splice(ix, 1); else S.fx[d].push(j);
      S.modo = 'not';
    } else return;
    desenhar(true);
  },
  ajuda: {
    intro: 'Cada cliente recebe uma nota de recência (dias sem comprar) e uma de frequência (dias com compra em 12 meses). A combinação das duas define o segmento, e cada segmento tem um perfil e uma campanha. Os cortes são do negócio, não quintis: valem para comparar meses e lojas.',
    itens: [
      ['Régua em blocos', 'Cada bloco é um segmento: as células R × F que formam o segmento aparecem juntas.', 'tabela nota de recência × nota de frequência → segmento (clientes.rfv.SEGMENTO_POR_NOTA)', 'Mostra o tamanho de cada grupo e onde ele fica na régua.'],
      ['Notas R · F · Ticket', 'Três gráficos de barras com as notas 1 a 5 de cada eixo.', 'recência e frequência pelos cortes do config; ticket (gasto por dia de compra) por quintil da base ativa', 'Clique em uma ou mais barras: as outras barras e a régua passam a mostrar só a combinação escolhida.'],
      ['Nota de recência', 'Quão recente foi a última compra, de 1 a 5.', 'dias entre a última compra e a data de posição; nota 5 até ' + D.cortes.recencia[0] + ' dias, 1 até ' + D.cortes.recencia[4], 'Mostra quem está esfriando antes de sair da base.'],
      ['Nota de frequência', 'Quantos dias diferentes o cliente comprou nos últimos 12 meses.', 'nota 5 com ' + D.cortes.frequencia[0] + ' ou mais dias, 1 com 1 dia', 'Separa hábito de compra esporádica.'],
      ['Perfil e campanha', 'Quem são, o que representam, a campanha, o canal e a meta de cada segmento.', 'texto de negócio em config/negocio.toml, seção [segmentos]', 'É o roteiro de ação de cada grupo; o simulador de campanhas mede quanto cada um paga.'],
      ['Fora da base ativa', 'Quem passou do último corte de recência.', 'Recuperáveis até ' + D.cortes.recuperavel + ' dias sem comprar, Inativos depois', 'Recuperáveis são o público da campanha de recuperação.']
    ],
    uso: ['Clique num bloco ou numa barra de segmento para ver o perfil.', 'Troque para "Notas R · F · Ticket" e combine notas: a régua mostra quantos clientes e quanto valor a combinação representa.', 'Troque entre clientes e valor no topo.'],
    lim: ['Só pedidos com cliente identificado entram no RFV.', 'O ticket não define o segmento (o segmento usa recência e frequência); ele qualifica o valor de cada cliente.']
  }
};
