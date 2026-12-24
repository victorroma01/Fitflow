/* ═══ extras/mapa ═══
   Solo en la versión de pruebas (pruebas/mapa.js; README.md), al optimizar la app al máximo (24-12-2026): los mapas musculares (la ficha de un
   ejercicio, «Cómo se hace», los grupos de la Librería), sin que el móvil tenga que dibujarlos enteros cada vez.
   El cuerpo gris de debajo (extras/anatomy: de frente y de espaldas, cuarenta músculos con su degradado y su trama) es siempre el mismo, y lo que
   cambia de un ejercicio a otro son los músculos en color. Aquí se dibuja una vez, en ratos libres, y se guarda como imagen mientras la app esté
   abierta; los de color se siguen dibujando encima. La trama va aparte, en otra imagen por encima de todo: en Safari, cada músculo con trama
   para la app hasta que el proceso que dibuja le contesta. Se ve igual. Mientras no están, o si no se puede, el dibujo de siempre.
   Lo llaman los parches (pruebas/parches/18-mapa.json) de extras/anatomy (bodyImages).
   Define: mpHooks, MP_W, MP_H, MP_SCALE, MP_REST, MP_NEXT, rest, bodies, drawingOf, bodyDrawing, asked, prepareBodies, asImage, mapAfter
*/
import { logError } from '../../core/errors.js';
import { html } from '../../core/html.js';
import { A } from '../../core/registry.js';
const mpHooks = globalThis.ffPruebas || (globalThis.ffPruebas = {});
/* el tamaño del dibujo (su viewBox) y a qué escala sale, como mucho, cada cuerpo: el grande, en la ficha (132 px de ancho: extras/anatomy,
   exAnatomyFull); el pequeño, en los demás sitios. Un mapa más ampliado que eso se sigue dibujando: como imagen quedaría borroso */
const MP_W = 200;
const MP_H = 410;
const MP_SCALE = { big: .66, small: .47 };
/* lo que se espera a que no se mueva nada, con la página que se acaba de abrir ya en su sitio, y entre una imagen y otra (ms) */
const MP_REST = 900;
const MP_NEXT = 400;
const rest = (/** @type {number} */ ms) => new Promise(done => setTimeout(done, ms));
/** Las imágenes ya hechas, por su nombre: el cuerpo (big, small) y la trama (lines) de cada lado, de frente (F) y de espaldas (B). Se guardan
    enteras, y no solo su dirección, para que el navegador las tenga listas y salgan en el primer fotograma. @type {Record<string, HTMLImageElement>} */
const bodies = {};
/** Lo que lleva cada imagen, con las piezas que ya hay en la página (extras/anatomy: el cuerpo sin trama es #sF y #sB; las clavículas, la última
    de #bF; y la trama de un músculo, la segunda de su grupo, #rF… y #rB…). @param {Element} defs @param {string} kind @param {string} v */
const drawingOf = (defs, kind, v) => {
  if (kind == 'lines')
    return [...defs.querySelectorAll('g[id^="r' + v + '"]>use+use')].map(e => e.outerHTML).join('');
  const bones = kind == 'big' && defs.querySelector('#b' + v + '>path');
  return '<use href="#s' + v + '"/>' + (bones ? bones.outerHTML : '');
};
/** Una de ellas, pintada por el navegador en un lienzo con los píxeles del móvil. @param {string} kind @param {string} v */
const bodyDrawing = async (kind, v) => {
  const k = (kind == 'small' ? MP_SCALE.small : MP_SCALE.big) * Math.min(devicePixelRatio || 1, 3);
  const w = Math.round(MP_W * k);
  const h = Math.round(MP_H * k);
  const defs = document.getElementById('b' + v).closest('defs');
  const drawing = new Image();
  drawing.src = 'data:image/svg+xml,' + encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ' + MP_W + ' ' + MP_H + '" width="' + w + '" height="' + h + '">' + defs.outerHTML + drawingOf(defs, kind, v) + '</svg>');
  await drawing.decode();
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  c.getContext('2d').drawImage(drawing, 0, 0, w, h);
  const blob = await new Promise(done => c.toBlob(done, 'image/png'));
  const body = new Image();
  body.src = URL.createObjectURL(blob);
  await body.decode();
  return body;
};
/* una sola vez, primero las que hacen falta ya; si falla, no se insiste: se queda el dibujo */
let asked = false;
const prepareBodies = (/** @type {boolean} */ small) => {
  if (asked)
    return;
  asked = true;
  const big = [['big', 'F'], ['lines', 'F'], ['big', 'B'], ['lines', 'B']];
  const little = [['small', 'F'], ['small', 'B']];
  (async () => {
    await rest(MP_REST);
    for (const [kind, v] of small ? [...little, ...big] : [...big, ...little]) {
      bodies[kind + v] = await bodyDrawing(kind, v);
      await rest(MP_NEXT);
    }
  })().catch(e => logError('mapa muscular', e));
};
const asImage = (/** @type {HTMLImageElement} */ i) => html`
  <image href="${i.src}" width="${MP_W}" height="${MP_H}" preserveAspectRatio="none"/>`;
/** Para un mapa del lado `v`: el cuerpo, que va debajo de los músculos en color, y la trama, por encima (el pequeño no lleva). null si las suyas
    aún no están o si el mapa sale más ampliado que ellas. @param {string} v @param {boolean} small @param {number} scale px por unidad del dibujo */
mpHooks.bodyImages = (v, small, scale) => {
  prepareBodies(small);
  const body = bodies[(small ? 'small' : 'big') + v];
  const lines = bodies['lines' + v];
  if (!body || !small && !lines || scale > (small ? MP_SCALE.small : MP_SCALE.big) + .01)
    return null;
  return { body: asImage(body), lines: small ? '' : asImage(lines) };
};
/** Amplía la acción `name`: lo de siempre y, después, `f`. @param {string} name @param {() => void} f */
const mapAfter = (name, f) => {
  const o = A[name];
  A[name] = (/** @type {any[]} */ ...a) => {
    o(...a);
    f();
  };
};
/* al abrir la Librería, que es de donde se va a las fichas: así la primera ya las encuentra hechas */
mapAfter('openLibrary', () => prepareBodies(false));
