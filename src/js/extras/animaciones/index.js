/* ═══ extras/animaciones ═══
   Solo en la versión de pruebas (pruebas/animaciones.js; README.md), pedido por el propietario el 16-12-2026: las animaciones
   de los ejercicios (las masculinas de los lotes 01 a 20 y la del remo alto en máquina, importadas y comprobadas con tools/animaciones.py) en lugar de la
   figura 3D, donde las hay:
   - la miniatura de las filas (extras/pictures, exPicture y exPictureLater, con los parches): la de su portada, cuadrada,
     sobre fondo negro; no se dibuja la figura;
   - la imagen grande de «Cómo se hace» (exMotion): el vídeo, en bucle, sin sonido ni controles, sobre su portada, que se ve
     hasta que se mueve (reproductor.js); con «Reducir animaciones», solo la portada.
   Qué animación lleva cada ejercicio, por su nombre exacto: indice.js. Con perfil de mujer, la femenina cuando la haya; si no,
   la masculina, como las fotos de los días (workout/images). Los demás ejercicios siguen con su figura 3D.
   Las miniaturas ya cargadas salen con su fila, y las del día elegido se piden antes de que hagan falta (22-12-2026): Overview,
   el entreno y la Librería se abren con ellas puestas, sin recuadros vacíos mientras entran.
   Define: ANIM_DIR, parsed, own, animOf, animHere, animThumb, animStage, animAhead, animHooks
*/
import { ANIM } from './indice.js';
import { profileSex, S } from '../../core/state.js';
import { liveName } from '../../library/model.js';
import { exPicture } from '../pictures.js';
import { html } from '../../core/html.js';
import './reproductor.js';
/* dónde están sus archivos: al lado de la página (build.py --pruebas), media/ejercicios/<sexo>/ */
const ANIM_DIR = 'media/ejercicios/';
/** @typedef {{ id: string, mp4: string, portada: string, mini: string, s: number }} Anim */
/** @type {Map<string, Anim | null>} lo ya leído de indice.js, por sexo y nombre */
const parsed = new Map();
const own = (/** @type {Record<string, string>} */ o, /** @type {string} */ k) => Object.prototype.hasOwnProperty.call(o, k);
/** La animación del ejercicio `n` (por su nombre de hoy: library/model, liveName): con perfil de mujer, la femenina si la
    hay; si no, la masculina. null si no tiene. Sus archivos: el vídeo (mp4), la portada y la miniatura, y lo que dura (s).
    @param {string} n
    @returns {Anim | null} */
const animOf = n => {
  const m = liveName(n);
  const sx = profileSex() == 'F' && own(ANIM.f, m) ? 'f' : 'm';
  const k = sx + '\0' + m;
  const hit = parsed.get(k);
  if (hit !== undefined)
    return hit;
  let a = null;
  if (own(ANIM[sx], m)) {
    const [key, hv, hp, hm, s] = ANIM[sx][m].split(':');
    const [id, from] = key.split('>');
    const dir = ANIM_DIR + sx + '/' + (from || id);
    a = { id, mp4: `${dir}.${hv}.mp4`, portada: `${dir}-portada.${hp}.webp`, mini: `${dir}-mini.${hm}.webp`, s: +s };
  }
  parsed.set(k, a);
  return a;
};
/* las miniaturas que ya se han cargado desde que se abrió la app */
const animHere = new Set();
document.addEventListener('load', e => {
  const t = e.target;
  if (t instanceof HTMLImageElement && t.classList.contains('anim-mini'))
    animHere.add(t.getAttribute('src'));
}, true);
/** La miniatura del ejercicio `n` (s × s px; llena su recuadro), o '' si no tiene animación. La que aún no se ha cargado, al acercarse
    su fila y sin frenar la página; la que ya está, en el mismo fotograma que su fila. @param {string} n @param {number} s */
const animThumb = (n, s) => {
  const a = animOf(n);
  const now = a && animHere.has(a.mini);
  return a ? html`
    <img class="anim-mini" src="${a.mini}" width="${s}" height="${s}" alt="" draggable="false" loading="${now ? 'eager' : 'lazy'}"
        decoding="${now ? 'sync' : 'async'}">` : '';
};
/** La imagen grande de «Cómo se hace» del ejercicio `n`: su sitio (16:9, negro) con la portada y, si no es `still`, el vídeo,
    que pone reproductor.js. '' si no tiene animación. @param {string} n @param {boolean} still */
const animStage = (n, still) => {
  const a = animOf(n);
  if (!a)
    return '';
  return still ? html`
    <div class="figure-stage anim-stage" role="img" aria-label="El movimiento, del inicio al final">
      <img class="anim-poster" src="${a.portada}" alt="" draggable="false" decoding="async">
    </div>
  ` : html`
    <div class="figure-stage anim-stage" role="img" aria-label="El movimiento, del inicio al final" data-anim="${a.mp4}">
      <img class="anim-poster" src="${a.portada}" alt="" draggable="false" decoding="async">
    </div>`;
};
/* las miniaturas del día elegido se traen en un rato libre, al abrir la app y al cambiar de día (las de las figuras, de lo guardado en
   el móvil: extras/pictures) */
const animAhead = () => {
  const d = S.plan && S.plan[S.selectedDay];
  (d && d.ex || []).forEach((/** @type {any} */ e) => {
    const a = e && animOf(e.n);
    if (!a) {
      if (e)
        exPicture(e.n, 64);
      return;
    }
    if (animHere.has(a.mini))
      return;
    const im = new Image();
    im.onload = () => animHere.add(a.mini);
    im.src = a.mini;
  });
};
setTimeout(animAhead, 2200);
document.addEventListener('click', e => {
  if (e.target instanceof Element && e.target.closest('#app .days, #app .week-nav'))
    setTimeout(animAhead, 350);
});
/* lo que llaman los parches (pruebas/parches/06-animaciones.json) */
const animHooks = /** @type {any} */ (globalThis).ffPruebas || ( /** @type {any} */(globalThis).ffPruebas = {});
animHooks.animOf = animOf;
animHooks.animThumb = animThumb;
animHooks.animStage = animStage;
