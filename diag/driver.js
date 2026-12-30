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
    mal: async () => { await E.corregir(); document.querySelector('#n5vals [data-a=n5Fix]').click(); await wait(600); document.querySelector('[data-a=labelUnit]').click(); for (const p of (q.get('v') || (q.get('e').split('_')[1] || 'kcal.950').replace('.', ':')).split(',')) { const [k, v] = p.split(':'), e = document.getElementById('n5f-' + k); e.value = v; e.dispatchEvent(new Event('input', { bubbles: true })); } await wait(200); document.querySelector('[data-a=n5FixSave]').scrollIntoView({ block: 'end' }); await wait(500); mira('mal'); const see = w => { const m = document.getElementById('n5fixmsg'), v = visualViewport; if (m && !m.hidden) log.push([w, 'campo', r('#' + m.previousElementSibling.querySelector('input').id), 'aviso', r('#n5fixmsg'), 'se ve', Math.round(v.offsetTop), Math.round(v.offsetTop + v.height)]); }; for (const t of [900, 2500, 5000]) document.addEventListener('click', () => setTimeout(() => see('a los ' + t), t)); },
    aviso: async () => { await E.cardio(); for (const [k, v] of [['cdm', '40'], ['cddist', '5000']]) { const e = document.getElementById(k); e.value = v; e.dispatchEvent(new Event('input', { bubbles: true })); } const see = w => { const t = document.querySelector('#tt .toast'), v = visualViewport; log.push([w, t ? t.innerText : 'sin aviso', r('#tt .toast'), 'margen', t ? t.style.marginTop : '', 'campo', r('#cddist'), 'se ve', Math.round(v.offsetTop), Math.round(v.offsetTop + v.height)]); }; for (const t of [150, 500, 900, 1300, 1800, 2300]) document.addEventListener('click', () => setTimeout(() => see('a los ' + t), t)); },
    /* Administración → Productos por revisar: la lista y un producto; «fvmal», con unas kcal que no pueden ser ya escritas */
    fv: async () => { S.tab = 3; R(); await wait(500); A.openFoodReviews(); await wait(1800); mira('lista'); },
    fvmal: async () => {
      await E.fv();
      const see = w => { const m = document.getElementById('n5fixmsg'), v = visualViewport; if (m && !m.hidden) log.push([w, 'cabecera', r('#sh .cr-top'), 'campo', r('#' + m.previousElementSibling.querySelector('input').id), 'aviso', r('#n5fixmsg'), 'se ve', Math.round(v.offsetTop), Math.round(v.offsetTop + v.height)]); };
      setInterval(() => { if (!document.getElementById('fvone') || window.__puesto) return; window.__puesto = 1; setTimeout(() => { const e = document.getElementById('n5f-kcal'); e.value = '690'; e.dispatchEvent(new Event('input', { bubbles: true })); document.querySelector('[data-a=fvSave]').scrollIntoView({ block: 'end' }); mira('escrito'); }, 900); }, 200);
      for (const t of [900, 2500, 5000]) document.addEventListener('click', () => setTimeout(() => see('a los ' + t), t));
    },
    /* las animaciones de los lotes 11 a 20: cada una se abre desde «Cómo se hace» y se mira que se mueva; la primera vez, desde lo
       guardado, cambiando deprisa y volviendo al entreno */
    lotes: async () => {
      const anim = n => window.ffPruebas.animOf(n);
      const mine = EXERCISES.map(e => e.n).filter(n => anim(n) && anim(n).id >= 'L11').sort((a, b) => anim(a).id < anim(b).id ? -1 : 1);
      const med = l => l.slice().sort((a, b) => a - b)[l.length >> 1];
      const vid = () => document.querySelector('#sh .anim-stage.on video');
      const abre = async n => {
        const t = performance.now(); A.exerciseHowTo(0, { dataset: { n } });
        while (performance.now() - t < 9000) { const v = vid(); if (v && !v.paused && v.currentTime > 0) return Math.round(performance.now() - t); await wait(16); }
        return -1;
      };
      const cierra = async () => { A.closeSheet(); await wait(360); };
      const guardados = async () => !(await indexedDB.databases()).some(d => d.name == 'ffanim') ? 0 : new Promise(r => { const q = indexedDB.open('ffanim'); q.onsuccess = () => { try { const c = q.result.transaction('v').objectStore('v').count(); c.onsuccess = () => { r(c.result); q.result.close(); }; } catch (e) { r(-1); } }; q.onerror = () => r(-1); });
      log.push(['LOTES', 'ejercicios', mine.length, 'guardados al abrir', await guardados()]);
      const frio = await abre('Prensa'); log.push(['LOTES', 'el primero, recién abierta la app', frio]); await wait(500); window.__lotes = 'primero'; await wait(1500); await cierra();
      if (q.get('e') == 'lotes') {
        const ms = [], bad = [], t0 = performance.now();
        for (const n of mine) {
          const t = await abre(n), v = vid(), a = anim(n); ms.push(t);
          if (t < 0 || !v || v.videoWidth != 960 || v.videoHeight != 540 || Math.abs(v.duration - a.s) > .03 || !v.loop || !v.muted) bad.push([a.id, t, v && [v.videoWidth, v.videoHeight, v.duration, v.error && v.error.code]]);
          await cierra();
        }
        log.push(['LOTES', 'los ' + mine.length + ', uno a uno', 'se mueven', ms.filter(x => x >= 0).length, 'mediana', med(ms), 'peor', Math.max(...ms), 'mal', JSON.stringify(bad), 'segundos', Math.round((performance.now() - t0) / 1000), 'guardados', await guardados(), 'vídeos en la página', document.querySelectorAll('video').length]);
        const otra = []; for (const n of mine.slice(0, 20)) { otra.push(await abre(n)); await cierra(); }
        log.push(['LOTES', '20 otra vez, desde lo guardado', 'mediana', med(otra), 'peor', Math.max(...otra)]);
        /* tres vueltas de seis: que el bucle no se pare */
        for (const n of ['Dominadas excéntricas', 'Peso muerto con pausa', 'Elevaciones frontales alternas', 'Prensa', 'Pájaros con banda', 'Sentadilla frontal']) {
          await abre(n); const v = vid(), q0 = v.getVideoPlaybackQuality(); let last = v.currentTime, laps = 0, still = 0, worst = 0, t1 = performance.now(), mark = t1;
          while (laps < 3 && performance.now() - t1 < v.duration * 4000 + 3000) { await new Promise(requestAnimationFrame); const c = v.currentTime; if (c < last - .5) laps++; if (c != last) { worst = Math.max(worst, performance.now() - mark); mark = performance.now(); } last = c; }
          const q1 = v.getVideoPlaybackQuality();
          log.push(['LOTES', anim(n).id, 'vueltas', laps, 'ms', Math.round(performance.now() - t1), 'el fotograma que más tardó', Math.round(worst), 'fotogramas', q1.totalVideoFrames - q0.totalVideoFrames, 'perdidos', q1.droppedVideoFrames - q0.droppedVideoFrames]);
          await cierra();
        }
        /* cambios rápidos: 40, sin esperar a que se muevan */
        let most = 0; for (let k = 0; k < 40; k++) { A.exerciseHowTo(0, { dataset: { n: mine[(k * 7) % mine.length] } }); await wait(60 + (k % 4) * 70); most = Math.max(most, document.querySelectorAll('video').length); if (k % 3 == 2) { A.closeSheet(); await wait(90); } }
        await wait(900); const fin = vid(), quien = mine[(39 * 7) % mine.length]; log.push(['LOTES', '40 cambios rápidos', 'vídeos a la vez', most, 'el último, el suyo', !!fin && (document.querySelector('#sh .anim-stage').dataset.anim || '') == anim(quien).mp4, 'se mueve', !!fin && !fin.paused]);
        await cierra(); await wait(500); log.push(['LOTES', 'al cerrar', 'vídeos', document.querySelectorAll('video').length]);
      }
      /* el entreno: se abre desde un ejercicio y se vuelve */
      S.plan[S.selectedDay] = { n: 'Lotes 11 a 20', ex: ['Dominadas excéntricas', 'Remo en polea alta', 'Pájaros con banda', 'Sentadilla frontal', 'Prensa'].map(n => ({ n, s: 3 })) }; saveState(); R(); await wait(900);
      window.__lotes = 'fin'; log.push(['LOTES', 'fin']); mira('lotes');
      if (/iPhone/.test(navigator.userAgent)) {
        await wait(9000); A.startWorkout(); await wait(2600);
        const como = () => document.querySelector('#app [data-a=exerciseHowTo]');
        log.push(['LOTES', 'en el entreno', !!como(), como() && como().dataset.n]);
        const t = performance.now(); como().click(); while (performance.now() - t < 9000 && !(vid() && vid().currentTime > 0)) await wait(16);
        log.push(['LOTES', 'desde el entreno se mueve en', Math.round(performance.now() - t)]); await wait(7000);
        A.closeSheet(); await wait(900); log.push(['LOTES', 'de vuelta en el entreno', !!como(), 'vídeos', document.querySelectorAll('video').length, 'hoja', !!document.querySelector('#sh .sheet')]);
      }
    },
    /* el remo alto en máquina: su fila en la Librería (Espalda) y, al tocarla, su ficha con el vídeo: tres vueltas, fotograma a fotograma */
    remo: async () => {
      const N = 'Remo alto en máquina', rows = () => [...document.querySelectorAll('[data-a=exerciseDetail]')];
      A.openLibrary(); await wait(900); A.libraryGroup(0, { dataset: { v: 'Espalda' } }); await wait(1800);
      const mine = rows().filter(e => e.querySelector('b').textContent.replace(/\u00a0/g, ' ') == N);
      mine[0].scrollIntoView({ block: 'center' }); await wait(1500);
      const im = mine[0].querySelector('img.anim-mini');
      log.push(['REMO', 'filas de Espalda', rows().length, 'con su animación', rows().filter(e => e.querySelector('img.anim-mini')).length, 'se llama igual', mine.length, 'su miniatura', im && im.getAttribute('src').split('/').pop(), im && im.naturalWidth, 'dice', mine[0].innerText.split('\n').slice(0, 2).join(' · ')]);
      window.__lotes = 'lista'; await wait(7000);
      mine[0].click(); await wait(1500); const page = document.querySelector('#sh .sheet').innerText.split('\n').filter(Boolean).slice(0, 6).join(' | ');
      window.__lotes = 'ficha'; await wait(3500);
      const t0 = performance.now(); document.querySelector('#sh [data-a=exerciseHowTo]').click();
      const vid = () => document.querySelector('.anim-stage.on video');
      while (performance.now() - t0 < 9000) { const v = vid(); if (v && !v.paused && v.currentTime > 0) break; await wait(16); }
      const v = vid(), st = document.querySelector('.anim-stage'); log.push(['REMO', 'su ficha', page, 'se mueve a los', Math.round(performance.now() - t0), v && [v.videoWidth, v.videoHeight, v.duration, v.loop, v.muted, v.controls], (st && st.dataset.anim || '').split('/').pop()]);
      if (v) {
        const c = document.createElement('canvas'); c.width = 192; c.height = 108; const x = c.getContext('2d', { willReadFrequently: true });
        const px = e => { x.drawImage(e, 0, 0, 192, 108); return x.getImageData(0, 0, 192, 108).data; };
        const A0 = px(document.querySelector('.anim-poster')), off = D => { let s = 0; for (let i = 0; i < D.length; i += 4) s += Math.abs(D[i] - A0[i]); return s / (D.length / 4); };
        const L = [], t1 = performance.now(); let laps = 0, last = -1;
        await new Promise(ok => { const f = (now, m) => { L.push([m.mediaTime, off(px(v)), performance.now()]); if (m.mediaTime < last - .5) laps++; last = m.mediaTime; if (laps < 3 && performance.now() - t1 < 14000) v.requestVideoFrameCallback(f); else ok(); }; v.requestVideoFrameCallback ? v.requestVideoFrameCallback(f) : ok(); });
        const at = (a, b) => { const l = L.filter(z => z[0] >= a && z[0] < b).map(z => z[1]); return l.length ? [Math.min(...l).toFixed(2), Math.max(...l).toFixed(2), l.length] : 'nada'; };
        let hole = 0; for (let i = 1; i < L.length; i++) hole = Math.max(hole, L[i][2] - L[i - 1][2]);
        log.push(['REMO', 'vueltas', laps, 'fotogramas mirados', L.length, 'lo que se aparta de la portada: en la pausa del inicio', at(0, .98), 'en la del final', at(1.42, 2.38), 'justo antes de repetir', at(2.76, 2.9), 'el hueco mayor, ms', Math.round(hole)]);
      }
      window.__lotes = 'fin'; mira('remo');
    },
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
