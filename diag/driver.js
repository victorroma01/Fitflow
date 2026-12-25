/* Diagnóstico en el simulador del iPhone: el chat de Contacto con el teclado, con datos inventados */
(() => {
  const q = new URLSearchParams(location.search);
  const wait = ms => new Promise(r => setTimeout(r, ms));
  const log = [];
  const t0 = performance.now();
  const post = () => { const L = log.splice(0); if (L.length) fetch('/MEDIDA?' + encodeURIComponent(JSON.stringify(L))).catch(() => 0); };
  setInterval(post, 700);
  addEventListener('error', e => log.push(['ERROR', e.message]));
  const r = s => { const e = document.querySelector(s); if (!e) return null; const b = e.getBoundingClientRect(); return [Math.round(b.top), Math.round(b.bottom)]; };
  const mira = w => { const v = visualViewport; log.push([Math.round(performance.now() - t0), w, 'vv', Math.round(v.height), Math.round(v.offsetTop), 'inner', innerHeight, 'cli', document.documentElement.clientHeight, 'sh', document.querySelector('#sh').offsetHeight, 'y', Math.round(scrollY), 'hoja', r('#sh .sheet'), 'barra', r('#tkb'), 'fila', r('#sh .cr-top'), 'fin', (p => p ? Math.round(p.scrollHeight - p.scrollTop - p.clientHeight) : null)(document.querySelector('#sh .sheet'))]); };
  visualViewport.addEventListener('resize', () => { mira('resize'); setTimeout(() => mira('resize+'), 60); });
  visualViewport.addEventListener('scroll', () => mira('scroll'));
  addEventListener('scroll', () => mira('wscroll'));
  document.addEventListener('mousedown', () => mira('mousedown'), true);
  document.addEventListener('click', e => mira('click ' + (e.target.id || e.target.className || e.target.tagName)), true);
  document.addEventListener('focusin', () => mira('focusin'));
  document.addEventListener('focusout', () => mira('focusout'));
  const E = {
    chat: async () => { S.tab = 3; R(); await wait(500); scrollTo(0, 400); await wait(300); A.openChat(); await wait(1200); mira('abierto'); },
    corto: async () => E.chat(),
    perfil: async () => { S.tab = 3; R(); await wait(900); scrollTo(0, 99999); await wait(900); mira('perfil'); },
    avisos: async () => { S.tab = 3; R(); await wait(500); A.openSettings(); await wait(900); A.openMyReports(); await wait(1200); mira('avisos'); },
    hoja: async () => { S.tab = 1; R(); await wait(600); sheet('<h2>Prueba</h2>' + '<p>Una ventana que sube desde abajo</p>'.repeat(6)); await wait(1200); mira('hoja'); }
  };
  const go = async () => {
    for (let i = 0; i < 200 && !window.__ffok; i++) await wait(100);
    await wait(600);
    log.push(['escena', q.get('e'), navigator.userAgent, 'sa', getComputedStyle(document.documentElement).paddingTop, 'standalone', navigator.standalone]);
    await (E[q.get('e')] || (() => 0))();
  };
  go();
})();
