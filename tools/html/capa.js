/* Capa: titulo, quatro indicadores, as telas, a arte da carteira em orbitas (SVG desenhado aqui) e a autoria.
   Os botoes "Explorar análises", site e LinkedIn sao cobertos por botoes invisiveis do Power BI (posicoes definidas no gerador). */
var EU = {nome: 'Alessandro Ferreira', linkedin: 'https://www.linkedin.com/in/sandrodiferry', site: 'https://www.consultoriarj.com.br'};
css('.rodape{display:none!important}' +
  '.cpt{background:linear-gradient(90deg,#8AD4FF,#5AAEEB 40%,#A78BFA 75%,#F472B6);-webkit-background-clip:text;background-clip:text;color:transparent}' +
  '.cpk{padding:11px 14px 10px 16px;border-radius:14px;border:1px solid rgba(138,212,255,.2);background:linear-gradient(160deg,rgba(14,34,58,.82),rgba(6,16,29,.82));position:relative;overflow:hidden}' +
  '.cpk::before{content:"";position:absolute;left:0;top:12px;bottom:12px;width:3px;border-radius:3px;background:linear-gradient(var(--acc),var(--az))}' +
  '.cpk.neg::before{background:linear-gradient(var(--bad),#7f1d1d)}' +
  '.cpk .l{font-size:10px;letter-spacing:1.3px;text-transform:uppercase;color:var(--sub)}.cpk .v{font-size:22px;font-weight:800;margin:3px 0 1px;letter-spacing:-.3px}.cpk .s{font-size:10.5px;color:var(--mut);line-height:1.3}' +
  '.cpx{border-left:1px solid rgba(138,212,255,.28);padding:1px 0 1px 9px}.cpx b{display:block;font-size:11px;font-weight:600;color:var(--cor)}.cpx span{display:block;font-size:9.5px;color:var(--mut);line-height:1.3;margin-top:1px}' +
  '.abrir{display:flex;align-items:center;justify-content:center;gap:10px;border-radius:14px;font-size:15px;font-weight:700;color:#04121f;cursor:pointer;background:linear-gradient(90deg,#8AD4FF,#5AAEEB);box-shadow:0 0 0 1px rgba(138,212,255,.5),0 10px 30px rgba(90,174,235,.35)}' +
  '.abrir span{transition:transform .3s}.abrir:hover span{transform:translateX(4px)}' +
  '.cpi{width:38px;height:38px;border-radius:50%;display:flex;align-items:center;justify-content:center;color:var(--acc);border:1px solid rgba(138,212,255,.45);background:rgba(6,16,29,.8);box-shadow:0 0 14px rgba(138,212,255,.18);transition:transform .2s,box-shadow .2s}.cpi:hover{transform:translateY(-2px);box-shadow:0 0 18px rgba(138,212,255,.5)}' +
  '.cpl{filter:brightness(1.75) saturate(1.15) drop-shadow(0 0 14px rgba(138,212,255,.45));animation:flutua 6s ease-in-out infinite}@keyframes flutua{50%{transform:translateY(-4px)}}' +
  '.orb{animation:gira linear infinite}.orb.r{animation-direction:reverse}@keyframes gira{to{transform:rotate(360deg)}}' +
  '.nuc{animation:nuc 3.6s ease-in-out infinite alternate}@keyframes nuc{from{opacity:.55}to{opacity:1}}' +
  '.cin{animation:cin 7s ease-in-out infinite}@keyframes cin{0%,100%{opacity:.25}50%{opacity:.6}}');
/* a carteira em orbitas: um ponto para cada 10 clientes, no anel do seu grupo. Sorteio com semente fixa: o desenho sai sempre igual. */
var GRUPOS = [
  {n: 'Base fiel', s: ['Campeões', 'Leais', 'Fiéis em potencial'], cor: '#4ADE80', r: 74},
  {n: 'Chegando', s: ['Novos clientes', 'Promissores', 'Em atenção', 'Hibernando'], cor: '#8AD4FF', r: 116},
  {n: 'Esfriando', s: ['Em risco', 'Não pode perder', 'Dormentes', 'Perdidos'], cor: '#FBBF24', r: 160},
  {n: 'Recuperáveis', s: ['Recuperáveis'], cor: '#A78BFA', r: 205},
  {n: 'Inativos', s: ['Inativos'], cor: '#5F7388', r: 252}
];
function arteCarteira() {
  var sm = 7, rnd = function () { sm = (sm * 16807) % 2147483647; return sm / 2147483647; };
  var cx = 880, cy = 352, g = '', i, n = {};
  D.seg.forEach(function (x) { n[x[0]] = x[1]; });
  var defs = '<radialGradient id="oN" cx="50%" cy="50%" r="50%"><stop offset="0" stop-color="#E8F7FF"/><stop offset=".25" stop-color="#8AD4FF"/><stop offset=".6" stop-color="#2A75B8" stop-opacity=".45"/><stop offset="1" stop-color="#2A75B8" stop-opacity="0"/></radialGradient>' +
    '<radialGradient id="oH" cx="50%" cy="50%" r="50%"><stop offset="0" stop-color="#5AAEEB" stop-opacity=".22"/><stop offset=".55" stop-color="#2A75B8" stop-opacity=".08"/><stop offset="1" stop-color="#2A75B8" stop-opacity="0"/></radialGradient>';
  g += '<circle cx="' + cx + '" cy="' + cy + '" r="300" fill="url(#oH)"/>';
  GRUPOS.forEach(function (gr, k) {
    var tot = 0; gr.s.forEach(function (s) { tot += n[s] || 0; }); gr.tot = tot;
    var pts = Math.max(6, Math.round(tot / 10)), dur = 140 + k * 70, d = '';
    g += '<circle cx="' + cx + '" cy="' + cy + '" r="' + gr.r + '" fill="none" stroke="' + gr.cor + '" stroke-opacity=".16" stroke-dasharray="2 5"/>';
    for (i = 0; i < pts; i++) {
      var a = rnd() * 6.2832, rr = gr.r + (rnd() - .5) * (k < 3 ? 14 : 22), tam = .9 + rnd() * (k < 3 ? 1.9 : 1.3);
      d += '<circle cx="' + (cx + Math.cos(a) * rr).toFixed(1) + '" cy="' + (cy + Math.sin(a) * rr).toFixed(1) + '" r="' + tam.toFixed(2) + '" fill="' + gr.cor + '" fill-opacity="' + (k === 4 ? .45 + rnd() * .3 : .7 + rnd() * .3).toFixed(2) + '"' + (k < 3 && rnd() > .7 ? ' class="cin" style="animation-delay:' + (-rnd() * 7).toFixed(1) + 's"' : '') + '/>';
    }
    g += '<g class="orb' + (k % 2 ? ' r' : '') + '" style="transform-origin:' + cx + 'px ' + cy + 'px;animation-duration:' + dur + 's">' + d + '</g>';
  });
  g += '<circle class="nuc" cx="' + cx + '" cy="' + cy + '" r="46" fill="url(#oN)"/>';
  /* rotulos dos aneis, a direita, com linha guia */
  GRUPOS.forEach(function (gr, k) {
    var ang = -0.55 + k * 0.27, x0 = cx + Math.cos(ang) * gr.r, y0 = cy + Math.sin(ang) * gr.r, xl = 1144, yl = 196 + k * 46;
    g += '<path d="M' + x0.toFixed(1) + ' ' + y0.toFixed(1) + ' L' + (xl - 14) + ' ' + yl + ' H' + (xl - 4) + '" fill="none" stroke="' + gr.cor + '" stroke-opacity=".5"/>' +
      '<circle cx="' + x0.toFixed(1) + '" cy="' + y0.toFixed(1) + '" r="3" fill="' + gr.cor + '"/>' +
      '<text x="' + xl + '" y="' + (yl - 2) + '" fill="' + gr.cor + '" font-size="11" font-weight="700">' + gr.n + '</text>' +
      '<text x="' + xl + '" y="' + (yl + 12) + '" fill="#8FA3B8" font-size="10.5">' + N(gr.tot) + ' clientes</text>';
  });
  return '<svg width="1232" height="636" style="position:absolute;left:0;top:0;pointer-events:none;overflow:visible"><defs>' + defs + '</defs>' + g + '</svg>' +
    '<div class="surge" style="position:absolute;left:' + (880 - 60) + 'px;top:' + (352 - 22) + 'px;width:120px;text-align:center;pointer-events:none">' +
    '<b class="num" style="display:block;font-size:22px;font-weight:800;color:#04121F;text-shadow:0 0 8px rgba(232,247,255,.8)" data-cnt="' + D.ativos + '" data-f="N">' + N(D.ativos) + '</b>' +
    '<span style="display:block;font-size:9px;letter-spacing:1.2px;text-transform:uppercase;color:#04121F;font-weight:700">ativos hoje</span></div>';
}
PAG.capa = {
  render: function (el) {
    el.style.top = '84px'; el.style.bottom = '0';
    var st = [
      ['Carteira', '<span class="num" data-cnt="' + D.clientes + '" data-f="N">' + N(D.clientes) + '</span>', 'clientes identificados'],
      ['Base ativa', '<span class="num" data-cnt="' + D.ativos + '" data-f="N">' + N(D.ativos) + '</span>', 'compra em até 90 dias'],
      ['Pedidos', '<span class="num" data-cnt="' + D.pedidos + '" data-f="N">' + N(D.pedidos) + '</span>', P(D.identificados) + ' identificados'],
      ['Receita em risco', '<span class="num" data-cnt="' + D.perda + '" data-f="R">' + R(D.perda) + '</span>', 'esperada em 12 meses', 1]];
    var telas = [['RFV', 'faixas do negócio'], ['Cohort', 'retenção por safra'], ['Novos', 'a segunda compra'], ['Risco', 'abandono × valor'], ['Perdas', 'causas prováveis'], ['Campanhas', 'quando se pagam'], ['Cesta', 'o que vai junto'], ['Fidelidade', 'brinde e identificação'],
      ['Previsão', 'base em 12 meses'], ['Metas', 'termômetro do mês'], ['Desconto', 'cupom de entrada'], ['Operação', 'entrega e abandono'], ['Migração', 'fluxo de segmentos'], ['Dicionário', 'medidas e regras']];
    var h = arteCarteira() +
      '<div style="position:absolute;left:16px;top:20px;width:640px">' +
      '<div class="entra" style="font-size:11px;letter-spacing:3px;color:var(--acc)">CLIENTES · ' + D.empresa.toUpperCase() + '</div>' +
      '<h1 class="entra" style="font-size:42px;line-height:1.08;font-weight:800;margin-top:10px;animation-delay:.06s">Quem compra, quem volta<br><span class="cpt">e quem está indo embora.</span></h1>' +
      '<p class="entra nota" style="font-size:14px;margin-top:14px;max-width:600px;animation-delay:.12s">A carteira de clientes de uma rede de churrasco lida com Python e Power BI: segmentos RFV com as faixas do negócio, retenção por safra, risco de abandono com o valor em jogo, causas das perdas, campanhas que se pagam, metas com plano ótimo, cross-sell e fidelidade.</p>' +
      '<p class="entra" style="font-size:11px;color:var(--mut);margin-top:8px;max-width:600px;line-height:1.45;animation-delay:.15s">' + D.periodo + ' · posição em ' + D.pos + ' · Projeto demonstrativo sobre uma base real mascarada: empresa, lojas, clientes e documentos com nomes e números trocados.</p>' +
      '<div style="display:grid;grid-template-columns:repeat(4,1fr);gap:10px;margin-top:20px">' + st.map(function (s, i) {
        return '<div class="cpk entra' + (s[3] ? ' neg' : '') + '" style="animation-delay:' + (.18 + i * .05) + 's"><div class="l">' + s[0] + '</div><div class="v">' + s[1] + '</div><div class="s">' + s[2] + '</div></div>';
      }).join('') + '</div>' +
      '<div style="display:grid;grid-template-columns:repeat(7,1fr);gap:7px 5px;margin-top:14px">' + telas.map(function (t, i) {
        return '<div class="cpx entra" style="animation-delay:' + (.36 + i * .03) + 's"><b>' + t[0] + '</b><span>' + t[1] + '</span></div>';
      }).join('') + '</div></div>' +
      '<div class="abrir entra" style="position:absolute;left:40px;top:478px;width:240px;height:48px;animation-delay:.5s">Explorar análises <span>→</span></div>' +
      '<div class="entra" style="position:absolute;left:16px;top:544px;width:640px;padding:9px 14px;border-left:3px solid var(--acc);background:rgba(8,22,40,.86);border-radius:0 10px 10px 0;font-size:11.5px;line-height:1.5;color:var(--sub);animation-delay:.6s"><b style="color:var(--txt)">Case demonstrativo de possibilidades analíticas.</b> As regras de negócio (faixas do RFV, margem, custo de contato) ficam num arquivo de configuração: trocando os números, o mesmo método serve a outro negócio de recompra.</div>' +
      '<div class="entra" style="position:absolute;right:16px;top:6px;display:flex;align-items:center;gap:12px;animation-delay:.3s">' +
      '<div style="text-align:right"><div style="font-size:9.5px;letter-spacing:1.8px;text-transform:uppercase;color:var(--mut)">Desenvolvido por</div><div style="font-size:16px;font-weight:700;margin-top:2px">' + EU.nome + '</div><div style="font-size:11.5px;color:var(--sub);margin-top:1px">DiFerry Consultoria</div></div>' +
      (typeof LOGO_G === 'string' ? '<img class="cpl" style="width:74px;height:74px;object-fit:contain" src="' + LOGO_G + '">' : '') + '</div>' +
      /* icones de contato abaixo da assinatura; as caixas batem com CAPA_SITE e CAPA_LINKEDIN no gerador */
      '<div class="entra" style="position:absolute;right:16px;top:92px;display:flex;gap:10px;animation-delay:.45s">' +
      [['Site · consultoriarj.com.br', EU.site, '<circle cx="12" cy="12" r="8.5"/><path d="M3.5 12h17M12 3.5c2.6 2.4 3.9 5.2 3.9 8.5s-1.3 6.1-3.9 8.5c-2.6-2.4-3.9-5.2-3.9-8.5s1.3-6.1 3.9-8.5z"/>'],
        ['LinkedIn · /in/sandrodiferry', EU.linkedin, '<rect x="3.5" y="3.5" width="17" height="17" rx="3.5"/><path d="M8 10.5v6M8 7.4v.2M11.5 16.5v-6M11.5 13.2c0-3.400 5-3.700 5-.2v3.500"/>']].map(function (x) {
        return '<a class="cpi" href="' + x[1] + '" target="_blank" data-tip="' + x[0] + '"><svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round">' + x[2] + '</svg></a>';
      }).join('') + '</div>';
    el.innerHTML = h;
  }
};
