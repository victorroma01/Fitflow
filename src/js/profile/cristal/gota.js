/* ═══ profile/cristal/gota ═══
   Solo en la versión de pruebas (la carga index.js; README.md, «La gota»): lo que hace la barra de pestañas al tocarla, como la del iPhone. La marca de la
   pestaña abierta se despega y se vuelve una gota de vidrio, más grande que la barra. Mientras se arrastra va con el dedo; al soltar, o con
   un toque, viaja a la pestaña elegida y se posa. Aquí está cómo se mueve; cómo se pinta, en lienzo.js.
   Solo trabaja mientras dura el gesto, algo más de medio segundo por toque. Quieta, la barra es la de siempre: sin lienzo y sin nada que se
   mueva. Dónde está la marca lo dice core/tabbar (gancho bubble, pruebas/parches/16-cristal.json). Sin WebGL, con Clásico o sin animaciones,
   se queda la burbuja de core/tabbar.
   Define: goHooks, goRoot, goBar, GO_HOLD, GO_NEAR, goCan, goSim, goRaf, goOff, goPull, goStep, goLoop, goDown, goShow
*/
import { $ } from '../../core/util.js';
import { dropCanvas, dropDraw, dropMeasure, dropReady } from './lienzo.js';
const goHooks = globalThis.ffPruebas || (globalThis.ffPruebas = {});
const goRoot = document.documentElement;
const goBar = $('nav');
/* fotogramas que espera antes de viajar: en ellos la app pinta la pestaña nueva, y así el viaje no se corta a medias */
const GO_HOLD = 2;
/* a esta distancia de su sitio (px), ya sin el dedo, empieza a posarse */
const GO_NEAR = 18;
/** ¿Toca la gota? Con el estilo Cristal, con animaciones y sin haber pedido menos transparencia. */
const goCan = () => goRoot.classList.contains('glass') && !goRoot.classList.contains('reduce-motion') && !matchMedia('(prefers-reduced-motion:reduce),(prefers-reduced-transparency:reduce)').matches;
/* lo que se mueve, o null con la barra quieta. `x`, el centro de la gota; `L`, cuánto es gota; y `st`, cuánto se estira: cada uno con su
   velocidad (vx, vL, vst) y adónde va (to, tL; lo que se estira depende de lo rápido que corre). `fx` y `fg`, dónde está el dedo y su luz, que
   va hacia tg. `drag`, si va con el dedo; `held`, si el dedo sigue puesto; `wait`, los fotogramas que faltan para salir; `solo`, si los iconos y
   la marca los pone ya el lienzo; `end`, si ha acabado; y `at`, cuándo fue el último fotograma */
/** @type {Record<string, number> | null} */
let goSim = null;
let goRaf = 0;
/* se acabó: la barra de siempre */
const goOff = () => {
  cancelAnimationFrame(goRaf);
  goSim = null;
  goBar.classList.remove('go-on', 'go-solo', 'go-press');
};
/* un muelle: lleva s[k] hacia `to` en `t` segundos, sin pasarse. `v`, su velocidad; `w`, lo rápido que responde */
const goPull = (/** @type {Record<string, number>} */ s, /** @type {string} */ k, /** @type {string} */ v, /** @type {number} */ to, /** @type {number} */ w, /** @type {number} */ t) => {
  s[v] += (w * w * (to - s[k]) - 2 * w * s[v]) * t;
  s[k] += s[v] * t;
};
const goStep = (/** @type {Record<string, number>} */ s, /** @type {number} */ t) => {
  if (!s.wait)
    goPull(s, 'x', 'vx', s.to, s.drag ? 46 : 27, t);
  goPull(s, 'L', 'vL', s.tL, s.tL ? 30 : 25, t);
  goPull(s, 'st', 'vst', Math.min(1.25, Math.abs(s.vx) / 700), 34, t);
  s.fg += (s.tg - s.fg) * Math.min(1, t * (s.tg ? 16 : 11));
};
/* cada fotograma, mientras se mueve algo */
const goLoop = (/** @type {number} */ now) => {
  const s = goSim;
  /* (la barra se oculta al empezar un entreno) */
  if (!s || s.end || goBar.style.display == 'none') {
    goOff();
    return;
  }
  /* un fotograma largo (la app estaba pintando) no la hace saltar: sigue desde donde iba. En pasos cortos, que los muelles no se desboquen */
  for (let t = Math.min(.034, Math.max(.001, (now - s.at) / 1000)); t > 0; t -= .004)
    goStep(s, Math.min(.004, t));
  s.at = now;
  if (s.wait)
    s.wait--;
  if (!s.held && !s.wait && s.tL && s.L > .8 && Math.abs(s.to - s.x) < GO_NEAR) {
    s.tL = s.tg = 0;
    goBar.classList.remove('go-press');
  }
  /* los iconos y la marca de la barra se quitan un fotograma después de salir el lienzo, y vuelven uno antes de que se vaya: así no hay ninguno
     sin ellos. Mientras están los dos, el lienzo no pone la marca, que es translúcida y se vería doble */
  s.end = !s.tL && s.L < .01 && Math.abs(s.to - s.x) < .3 && s.fg < .03 ? 1 : 0;
  s.solo = s.end ? 0 : 1;
  goBar.classList.toggle('go-solo', !s.end);
  dropDraw(/** @type {any} */ (s));
  goRaf = requestAnimationFrame(goLoop);
};
/* el dedo en una pestaña: la marca se despega de la abierta */
const goDown = (/** @type {PointerEvent} */ e) => {
  if (!e.isPrimary || e.button > 0 || !(e.target instanceof Element && e.target.closest('nav button')) || !goCan() || !dropReady())
    return;
  if (!goSim) {
    const box = dropMeasure();
    if (!box)
      return;
    const x = box.x0 + (Math.max(0, [...goBar.querySelectorAll('button')].findIndex(b => b.classList.contains('on'))) + .5) * box.tw;
    goSim = { x, vx: 0, to: x, L: 0, vL: 0, tL: 1, st: 0, vst: 0, fx: 0, fg: 0, tg: 1, drag: 0, held: 1, wait: 0, solo: 0, end: 0, at: performance.now() };
    dropDraw(/** @type {any} */ (goSim));
    goRaf = requestAnimationFrame(goLoop);
  }
  Object.assign(goSim, { tL: 1, tg: 1, held: 1, end: 0, fx: e.clientX - goBar.offsetLeft });
  goBar.classList.add('go-on', 'go-press');
};
/** core/tabbar ha puesto la marca en otro sitio: su centro (px desde la barra) y si va con el dedo. @param {number} x @param {boolean} drag */
goHooks.bubble = (x, drag) => {
  if (!goSim)
    return;
  /* al elegir otra pestaña, primero se pinta */
  if (!drag && Math.abs(x - goSim.to) > 1)
    goSim.wait = GO_HOLD;
  goSim.to = x;
  goSim.drag = drag ? 1 : 0;
};
goBar.addEventListener('pointerdown', goDown);
goBar.addEventListener('pointermove', e => {
  if (goSim)
    goSim.fx = e.clientX - goBar.offsetLeft;
});
for (const type of ['pointerup', 'pointercancel'])
  document.addEventListener(type, () => {
    if (goSim)
      goSim.held = 0;
  }, true);
/* si la app se va a segundo plano, o el móvil se queda sin memoria gráfica, se acaba ahí */
document.addEventListener('visibilitychange', goOff);
dropCanvas.addEventListener('webglcontextlost', goOff);
/* la barra con la gota en un estado dado, sin que se mueva; false si no se puede */
const goShow = (/** @type {any} */ s) => {
  if (!dropReady() || !dropMeasure())
    return false;
  dropDraw({ x: 0, L: 1, st: 0, fx: 0, fg: 0, solo: 1, ...s });
  return true;
};
/* la tarjeta gráfica, preparada con la app ya pintada; y un primer dibujo, sin que se vea, que es el que más tarda: así el primer toque va como
   los demás */
setTimeout(() => goCan() && !goSim && goShow({}), 900);
/** Para las pruebas y las láminas, en window como lo de core/debug: la gota en un estado dado, quieta; y cómo está la que se mueve. */
/** @type {any} */ (window).gota = {
  draw: (/** @type {any} */ s) => {
    goOff();
    if (!goShow(s))
      return false;
    goBar.classList.add('go-on', 'go-solo');
    return true;
  },
  off: goOff,
  state: () => goSim && { ...goSim }
};
