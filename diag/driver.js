/* Medidas en el móvil simulado, con datos inventados. ?e=pantallas (lo que la pantalla se queda parada en cada cambio) o ?e=abrir (lo que tarda en abrirse) */
(() => {
  const q = new URLSearchParams(location.search), wait = ms => new Promise(r => setTimeout(r, ms)), $1 = s => document.querySelector(s);
  const v = location.pathname.includes('previa') ? 'antes' : 'ahora';
  const send = o => fetch('/MEDIDA?' + encodeURIComponent(JSON.stringify({ v, ...o }))).catch(() => 0);
  const say = t => { const d = document.createElement('div'); d.style.cssText = 'position:fixed;left:0;right:0;top:0;z-index:99999;font:11px/1.3 monospace;color:#0f0;background:#000;padding:4px'; d.textContent = t; document.body.append(d); };
  addEventListener('error', e => { say('ERROR ' + e.message); send({ error: String(e.message).slice(0, 200) }); });
  const pe = (t, x, y) => { const n = $1('nav'); const e = new PointerEvent(t, { bubbles: true, cancelable: true, pointerId: 7, isPrimary: true, clientX: x, clientY: y, buttons: 1, pointerType: 'touch' }); (t == 'pointerdown' ? document.elementFromPoint(x, y) || n : n).dispatchEvent(e); };
  const E = {
    abrir: async () => {
      const k = 'sf-abrir', l = JSON.parse(localStorage.getItem(k) || '[]');
      if (sessionStorage.getItem('sf-listo')) l.push(Math.round(window.__tok)); else sessionStorage.setItem('sf-listo', 1);
      localStorage.setItem(k, JSON.stringify(l)); await wait(1500);
      if (l.length < 14) location.reload(); else { await send({ abrir: l }); say('medido'); }
    },
    pantallas: async () => {
      const r0 = $1('nav').getBoundingClientRect(), w = $1('nav button').offsetWidth, PX = i => r0.left + 4 + (i + .5) * w, y = r0.top + 30;
      let res = {};
      const mide = async (name, act, ms = 750, antes = null) => {
        const g = []; let on = 1, last = performance.now();
        const tick = () => { const m = performance.now(); g.push(m - last); last = m; if (on) requestAnimationFrame(tick); };
        requestAnimationFrame(tick); if (antes) { antes(); await wait(90); } const t = performance.now(); let js = -1;
        try { act(); js = performance.now() - t; } catch (e) { res[name] = [-1, 0, 0, 0]; on = 0; await wait(100); return; }
        await wait(ms); on = 0; await wait(280);
        const L = g.filter(x => x > 25); res[name] = [+js.toFixed(1), Math.round(L.reduce((a, x) => a + x - 16.7, 0)), Math.round(Math.max(...g)), L.length];
      };
      const toca = i => mide('Pestaña ' + ['Workout', 'Nutrición', 'Dashboard', 'Perfil'][i], () => { pe('pointerup', PX(i), y); document.querySelectorAll('nav button')[i].click(); }, 700, () => pe('pointerdown', PX(i), y));
      const cierra = () => A.closeSheet(), tab = async i => { A.selectTab(i); await wait(650); };
      for (let k = 0; k < +(q.get('n') || 6); k++) {
        res = {};
        await tab(0); for (const i of [1, 2, 3, 0]) await toca(i);
        await mide('Otro día', () => document.querySelectorAll('#app .days button')[2].click()); await mide('Volver al día', () => document.querySelectorAll('#app .days button')[0].click());
        await mide('Abrir Overview', () => A.openOverview()); await mide('Ficha desde Overview', () => A.exerciseHowTo(0, { dataset: { n: 'Press banca' } })); await mide('Cerrar la ficha', cierra); await mide('Volver de Overview', () => A.overviewBack());
        await mide('Empezar entreno', () => A.startWorkout(), 1000); await mide('Marcar una serie', () => $1('#app .check').click()); await mide('Acabar entreno', () => A.discardWorkout(), 900);
        await mide('Menú', () => A.openMenu()); await mide('Cerrar menú', () => A.closeMenu());
        await mide('Programas', () => A.openPrograms()); await mide('Un programa', () => document.querySelectorAll('#sh .pg-card')[2].click()); await mide('Volver a Programas', () => $1('#sh [aria-label=Volver]').click()); await mide('Cerrar Programas', cierra);
        await mide('Librería', () => A.openLibrary()); await mide('Un grupo', () => $1('#sh [data-a=libraryGroup]').click()); await mide('Un ejercicio', () => A.exerciseDetail(3)); await mide('Volver al grupo', () => A.libraryBack()); await mide('Cerrar la Librería', cierra);
        await mide('Entrenos a la carta', () => A.openOnDemand()); await mide('Cerrarlos', cierra); await mide('Entreno rápido', () => A.openFast()); await mide('Cerrarlo', cierra); await mide('Temporizador', () => A.openWod()); await mide('Cerrarlo ', cierra);
        await mide('Registrar cardio', () => A.openCardio()); await mide('Cerrar cardio', cierra); await mide('Registros', () => A.openLogs()); await mide('Cerrar Registros', cierra);
        await tab(1); await mide('Botón +', () => $1('#n5fab').click()); await mide('Cerrar el +', () => A.n5FabClose()); await mide('Añadir alimento', () => A.n5FabAdd()); await mide('Cerrar añadir', cierra);
        await tab(2); await mide('Evolución del peso', () => A.openWeight()); await mide('Volver del peso', () => A.weightBack()); await mide('Logros', () => A.openAchievements()); await mide('Una medalla', () => $1('#sh [data-a=openMedal]').click()); await mide('Cerrar la medalla', () => A.dialogAnswer ? ($1('#dg').firstChild ? A.dialogAnswer(0, { dataset: { v: 'doNothing' } }) : cierra()) : cierra()); await mide('Cerrar Logros', cierra);
        await tab(3); await mide('Ajustes', () => A.openSettings()); await mide('Ajustes → Estilo', () => A.openSettingsPage(0, { dataset: { v: 'tema' } })); await mide('Estilo → Ajustes', () => $1('#sh [aria-label=Volver]').click()); await mide('Cerrar Ajustes', cierra);
        await mide('Medidas', () => A.openMeasures()); await mide('Cerrar Medidas', cierra); await mide('Datos biométricos', () => A.openBody()); await mide('Cerrarlos ', cierra); await mide('Chat', () => A.openChat()); await mide('Cerrar Chat', cierra);
        if (k) await send({ k, p: res });
      }
      say('medido');
    },
    /* la misma acción quitando cosas de una en una, para saber en qué se va el tiempo. De cada una, los fotogramas de más de 25 ms: [cuándo empieza, cuánto dura] */
    variantes: async () => {
      const st = document.createElement('style'); document.head.append(st);
      const P = globalThis.ffPruebas, stage = P.animStage, paint = P.paintScreen;
      const ficha = (n = 'Press banca') => A.exerciseHowTo(0, { dataset: { n } }), cierra = () => A.closeSheet();
      const tab = async () => { A.selectTab(0); await wait(500); }, ov = async () => { await tab(); A.openOverview(); await wait(900); };
      const nada = '{display:none!important}', sinVidrio = '{-webkit-backdrop-filter:none!important;backdrop-filter:none!important}';
      const F = (css, pre, act = ficha) => [css, ov, pre, act, cierra], M = css => [css, tab, null, () => A.openMenu(), () => A.closeMenu()], O = (css, pre) => [css, tab, pre, () => A.openOverview(), () => A.overviewBack()];
      const frio = async () => { await tab(); A.openLibrary(); await wait(700); $1('#sh [data-a=libraryGroup]').click(); await wait(700); cierra(); await wait(500); A.selectTab(2); await wait(500); A.selectTab(1); await wait(500); await tab(); };
      const OF = (css, pre) => [css, frio, pre, () => A.openOverview(), () => A.overviewBack()], VO = (css, pre) => [css, ov, pre, () => A.overviewBack(), () => 0];
      const siempre = '.menu-item{transform:translate(0,0)}', capa = '.menu-item{will-change:transform,opacity}', uno = '.menu-items{opacity:1!important}';
      const V = {
        'F': F(''), 'F sin vídeo': F('', () => { P.animStage = n => stage(n, true); }), 'F página': ['', tab, null, () => A.exerciseDetailByName(0, { dataset: { n: 'Press banca' } }), cierra],
        'M': M(''), 'M sin opciones': M('.menu-items' + nada), 'M opciones sin entrada': M('.menu-item{animation:none!important}'), 'M opciones en su capa': M(capa), 'M opacidad 1': M(uno), 'M siempre transform': M(siempre), 'M capa y opacidad 1': M(capa + uno), 'M capa, 1 y transform': M(capa + uno + siempre),
        'M sin sombra': M('.menu-item span,.menu-items .menu-title{text-shadow:none!important}'), 'M sin iconos': M('.menu-item svg,.menu-close svg' + nada), 'M sin sombra y en capa': M('.menu-item span,.menu-items .menu-title{text-shadow:none!important}' + capa + uno), 'M sin vidrio': M('.menu-shade,.menu-blur' + sinVidrio), 'M cristal recortado': M('.menu-blur{left:32%!important;-webkit-mask-image:linear-gradient(90deg,transparent,#000)!important;mask-image:linear-gradient(90deg,transparent,#000)!important;animation-name:msi147!important}@keyframes msi147{from{transform:translateX(147.06%);opacity:0}}'), 'M cristal fijo': M('.menu-shade,.menu-blur{animation:none!important}'),
        'OF': OF(''), 'OF sin foto': OF('#app .card.hero{background-image:none!important}'), 'OF sin miniaturas': OF('#app .exercise-row img' + nada), 'OF sin paso': OF('', () => { P.paintScreen = undefined; }),
        'VO': VO(''), 'VO sin foto': VO('#app .card{background-image:none!important}'), 'VO sin paso': VO('', () => { P.paintScreen = undefined; }), 'VO sin vidrio': VO('nav,nav *,nav::before,nav::after' + sinVidrio),
        'E': ['', tab, null, () => A.startWorkout(), () => A.discardWorkout()], 'E sin campos': ['#app input' + nada, tab, null, () => A.startWorkout(), () => A.discardWorkout()], 'E sin paso': ['', tab, () => { P.paintScreen = undefined; }, () => A.startWorkout(), () => A.discardWorkout()], 'E vacío': ['#app .exercise' + nada, tab, null, () => A.startWorkout(), () => A.discardWorkout()],
        'N': ['', tab, null, () => A.selectTab(1), () => 0], 'D': ['', tab, null, () => A.selectTab(2), () => 0]
      };
      A.openLibrary(); await wait(3500); cierra(); await wait(600);
      for (let k = 0; k < +(q.get('n') || 6); k++) {
        const res = {}, names = Object.keys(V).map(n => [Math.random(), n]).sort((a, b) => a[0] - b[0]).map(x => x[1]);
        for (const name of names) {
          const [css, prep, pre, act, post] = V[name]; P.animStage = stage; P.paintScreen = paint; st.textContent = '';
          await prep(); st.textContent = css; if (pre) pre(); await wait(450);
          const g = []; let on = 1, t0 = 0, last = performance.now();
          const tick = () => { const m = performance.now(); g.push([Math.round(last - t0), m - last]); last = m; if (on) requestAnimationFrame(tick); };
          await new Promise(requestAnimationFrame); last = t0 = performance.now(); requestAnimationFrame(tick); let js = -1;
          try { act(); js = performance.now() - t0; } catch (e) { send({ error: name + ': ' + e }); on = 0; await wait(100); continue; }
          await wait(900); on = 0; await wait(60); const L = g.filter(x => x[1] > 25);
          res[name] = [+js.toFixed(1), Math.round(L.reduce((a, x) => a + x[1] - 16.7, 0)), L.map(x => x[0] + ':' + Math.round(x[1])).join(' ')];
          try { post(); } catch (e) { /* */ } await wait(600);
        }
        st.textContent = ''; await send({ k, x: res });
      }
      say('medido');
    }
  };
  const go = async () => {
    if (!localStorage.getItem('sf-datos')) {
      S.biometrics = Object.assign({}, S.biometrics, { sex: 'M', age: '25', h: '176', w: '84', act: '1', goal: '1' }); S.tourSeen = 1; S.selectedDay = 0;
      const names = ['Press banca', 'Sentadilla', 'Remo con barra', 'Curl con barra', 'Press militar', 'Peso muerto', 'Dominadas', 'Fondos'];
      S.logs = [...Array(260)].map((_, i) => ({ d: new Date(Date.now() - (260 - i) * 2 * 864e5).toISOString().slice(0, 10), n: ['Pecho', 'Espalda', 'Pierna'][i % 3], v: 4000 + i * 90, s: 16, m: 52, q: 7, x: names.slice(0, 5).map(n => ({ n, s: [[8, 80, 8, 0], [8, 80, 8, 0], [8, 82.5, 8, 0]] })) }));
      S.exerciseHistory = Object.fromEntries(names.map((n, e) => [n, [...Array(90)].map((_, i) => ({ d: new Date(Date.now() - (90 - i) * 5 * 864e5).toISOString().slice(0, 10), s: [[8, 60 + e * 5 + i * .5, 8, 0], [8, 60 + e * 5 + i * .5, 8, 0]] }))]));
      S.weights = [...Array(120)].map((_, i) => ({ d: new Date(Date.now() - (120 - i) * 3 * 864e5).toISOString().slice(0, 10), w: 86 - i * .02 }));
      const f = (n, g, b) => ({ n, g, b });
      for (let i = 0; i < 365; i++) S.meals[dayKey(new Date(Date.now() - i * 864e5))] = { 0: [f('Avena', 80, [389, 66, 17, 7, 10, 1]), f('Leche', 250, [47, 5, 3.4, 1.6, 0, 5])], 1: [f('Pollo', 200, [165, 0, 31, 3.6, 0, 0]), f('Arroz', 250, [130, 28, 2.7, .3, 0, 0])] };
      S.achievements = Object.fromEntries(ACHIEVEMENTS.map(x => [x[0], Date.now()]));
      saveState(); await savesDone(); localStorage.setItem('sf-datos', 1); location.reload(); return;
    }
    document.querySelectorAll('#app [data-a="importLater"],#app [data-a="firstRunLater"]').forEach(b => b.click());
    await wait(q.get('e') == 'abrir' ? 300 : 3500);
    await E[q.get('e') || 'pantallas']();
  };
  const boot = () => {
    try { if (typeof A == 'object' && typeof S == 'object' && window.__tok && $1('#app').firstChild) return setTimeout(() => go().catch(e => { say('ERROR ' + e); send({ error: String(e) }); }), 300); } catch (e) { /* aún no */ }
    setTimeout(boot, 100);
  };
  boot();
})();
