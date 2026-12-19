/* ============================================================================
   KA · DE ONDE A PESSOA VEIO (primeira e última visita com origem conhecida)

   Guarda no próprio navegador (localStorage) a origem da visita: utm_source /
   utm_medium / utm_campaign do link, ou o site que trouxe a pessoa (Google,
   Instagram...). Não cria identificador de visitante e não manda nada a
   ninguém sozinho: a origem só sai do navegador junto com o formulário que a
   pessoa decidir enviar (teste, diagnóstico, formulário do projeto). Lá ela
   aparece no Funil KA do Estúdio como "veio de".

     ka_origem_primeira  → gravada uma vez (a primeira origem conhecida)
     ka_origem_ultima    → atualizada a cada visita com origem nova

   Uso nas páginas: window.kaOrigem() → { primeira, ultima }
   ============================================================================ */
(function () {
  var LIMITE = 120;
  function txt(v) { return String(v || '').slice(0, LIMITE); }
  try {
    var p = new URLSearchParams(location.search);
    var refHost = '';
    try { refHost = document.referrer ? new URL(document.referrer).hostname.replace(/^www\./, '') : ''; } catch (e) {}
    var interno = !!refHost && (/(^|\.)kellyalbert\.com\.br$/.test(refHost) || refHost === location.hostname);
    var clique = p.get('gclid') ? 'google' : p.get('fbclid') ? 'meta' : '';
    var source = p.get('utm_source') || clique || (interno ? '' : refHost);
    if (source) {
      var o = {
        source: txt(source),
        medium: txt(p.get('utm_medium') || (p.get('gclid') ? 'cpc' : '')),
        campaign: txt(p.get('utm_campaign')),
        content: txt(p.get('utm_content')),
        referrer: txt(interno ? '' : refHost),
        pagina: txt(location.pathname),
        em: new Date().toISOString()
      };
      var s = JSON.stringify(o);
      if (!localStorage.getItem('ka_origem_primeira')) localStorage.setItem('ka_origem_primeira', s);
      localStorage.setItem('ka_origem_ultima', s);
    }
  } catch (e) {}
  window.kaOrigem = function () {
    try {
      return {
        primeira: JSON.parse(localStorage.getItem('ka_origem_primeira') || 'null'),
        ultima: JSON.parse(localStorage.getItem('ka_origem_ultima') || 'null')
      };
    } catch (e) { return { primeira: null, ultima: null }; }
  };
})();
