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
    perfil: async () => { S.tab = 3; R(); await wait(900); scrollTo(0, 99999); await wait(900); mira('perfil'); },
    avisos: async () => { S.tab = 3; R(); await wait(500); A.openSettings(); await wait(900); A.openMyReports(); await wait(1200); mira('avisos'); },
    cardio: async () => { for (const [d, t, n, km, sec, x] of [['2026-12-28', 'bike', 'Bici', 24.5, 3900, '24.5 km · 1:05:00 · 22.6 km/h'], ['2026-12-29', 'run', 'Carrera', 6.2, 2010, '6.2 km · 33:30 · 5:24 /km']]) S.logs.push({ d, n: 'Cardio · ' + n, v: 0, s: 0, m: Math.round(sec / 60), q: 0, k: 'c', x, c: { t, km, sec } }); saveState(); S.tab = 0; R(); await wait(500); A.openCardio(); await wait(1200); mira('cardio'); setInterval(() => { const e = document.activeElement, v = visualViewport, b = document.querySelector('#sh>.sticky-btn'), c = document.querySelector('.cd-main'), s = JSON.stringify([e.id || e.tagName, e.value, e.selectionStart, e.selectionEnd, 'vv', Math.round(v.height), Math.round(v.offsetTop), 'tarjeta', c && r('.cd-main'), 'guardar', b && r('#sh>.sticky-btn'), 'ritmo', (document.getElementById('cdpace') || {}).innerText]); if (s != window.__s) { window.__s = s; log.push(['CARDIO', s]); } }, 250); },
    borrar: async () => { S.tab = 3; R(); await wait(500); A.openSettings(); await wait(900); document.querySelector('#sh .sheet').scrollTop = 99999; await wait(700); mira('ajustes'); setInterval(() => { const g = document.querySelector('#dg .erase-go'), v = visualViewport, s = JSON.stringify(g ? ['ventana', r('#dg .dialog-box'), 'campo', r('#erw'), 'botón', r('#dg .erase-go'), g.disabled, 'vv', Math.round(v.height), Math.round(v.offsetTop), document.getElementById('erw').value] : ['sin ventana']); if (s != window.__s) { window.__s = s; log.push(['BORRAR', s]); } }, 250); },
    nuevo: async () => { S.tab = 3; R(); await wait(500); A.openChat(); await wait(1500); mira('chat'); },
    corto: async () => { S.tab = 3; R(); await wait(500); scrollTo(0, 99999); await wait(900); mira('perfil'); },
    corregir: async () => { S.tab = 1; R(); await wait(700); A.n5FabScan(); await wait(900); document.getElementById('f2ean').value = '8410090051363'; A.n5ScanTyped(); await wait(2500); mira('ficha'); },
    mal: async () => { await E.corregir(); document.querySelector('#n5vals [data-a=n5Fix]').click(); await wait(600); for (const p of (q.get('v') || (q.get('e').split('_')[1] || 'kcal.950').replace('.', ':')).split(',')) { const [k, v] = p.split(':'), e = document.getElementById('n5f-' + k); e.value = v; e.dispatchEvent(new Event('input', { bubbles: true })); } await wait(200); document.querySelector('[data-a=n5FixSave]').scrollIntoView({ block: 'end' }); await wait(500); mira('mal'); const see = w => { const m = document.getElementById('n5fixmsg'), v = visualViewport; if (m && !m.hidden) log.push([w, 'campo', r('#' + m.previousElementSibling.querySelector('input').id), 'aviso', r('#n5fixmsg'), 'se ve', Math.round(v.offsetTop), Math.round(v.offsetTop + v.height)]); }; for (const t of [900, 2500, 5000]) document.addEventListener('click', () => setTimeout(() => see('a los ' + t), t)); },
    aviso: async () => { await E.cardio(); for (const [k, v] of [['cdm', '40'], ['cddist', '5000']]) { const e = document.getElementById(k); e.value = v; e.dispatchEvent(new Event('input', { bubbles: true })); } const see = w => { const t = document.querySelector('#tt .toast'), v = visualViewport; log.push([w, t ? t.innerText : 'sin aviso', r('#tt .toast'), 'margen', t ? t.style.marginTop : '', 'campo', r('#cddist'), 'se ve', Math.round(v.offsetTop), Math.round(v.offsetTop + v.height)]); }; for (const t of [150, 500, 900, 1300, 1800, 2300]) document.addEventListener('click', () => setTimeout(() => see('a los ' + t), t)); },
    hoja: async () => { S.tab = 1; R(); await wait(600); sheet('<h2>Prueba</h2>' + '<p>Una ventana que sube desde abajo</p>'.repeat(6)); await wait(1200); mira('hoja'); }
  };
  const go = async () => {
    for (let i = 0; i < 200 && !window.__ffok; i++) await wait(100);
    await wait(600);
    log.push(['escena', q.get('e'), navigator.userAgent, 'sa', getComputedStyle(document.documentElement).paddingTop, 'standalone', navigator.standalone]);
    await (E[q.get('e').split('_')[0]] || (() => 0))();
  };
  go();
})();
