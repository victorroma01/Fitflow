/* ═══ extras/mapa ═══
   Solo en la versión de pruebas (pruebas/mapa.js; README.md), al optimizar la app al máximo (24-12-2026): los mapas musculares (el de la ficha de un
   ejercicio y el de un grupo de la Librería), sin que el móvil tenga que dibujarlos enteros cada vez.
   El cuerpo gris de debajo (extras/anatomy: de frente y de espaldas, cuarenta músculos con su degradado) es siempre el mismo, y lo que cambia de un
   ejercicio a otro son los músculos en color. Aquí se dibuja una vez, en un rato libre, y se guarda como imagen mientras la app esté abierta; los de
   color se siguen dibujando encima. Se ve igual. Mientras no está, o si no se puede, el dibujo de siempre.
   Solo el pequeño: el grande, con su trama, era el de la ficha de antes, y desde el 30-12-2026 ya no sale en ningún sitio (library/ficha).
   Lo llaman los parches (pruebas/parches/18-mapa.json) de extras/anatomy (bodyImage).
   Define: mpHooks, MP_W, MP_H, MP_SCALE, MP_REST, MP_NEXT, rest, bodies, bodyDrawing, asked, prepareBodies, mapAfter
*/
import { logError } from '../../core/errors.js';
import { html } from '../../core/html.js';
import { A } from '../../core/registry.js';
const mpHooks = globalThis.ffPruebas || (globalThis.ffPruebas = {});
/* el tamaño del dibujo (su viewBox) y a qué escala sale, como mucho. Un mapa más ampliado que eso se sigue dibujando: como imagen quedaría borroso */
const MP_W = 200;
const MP_H = 410;
const MP_SCALE = .47;
/* lo que se espera a que no se mueva nada, con la página que se acaba de abrir ya en su sitio, y entre una imagen y otra (ms) */
const MP_REST = 900;
const MP_NEXT = 400;
const rest = (/** @type {number} */ ms) => new Promise(done => setTimeout(done, ms));
/** Las imágenes ya hechas, de frente (F) y de espaldas (B). Se guardan enteras, y no solo su dirección, para que el navegador las tenga listas y salgan
    en el primer fotograma. @type {Record<string, HTMLImageElement>} */
const bodies = {};
/** El cuerpo del lado `v`, con las piezas que ya hay en la página (extras/anatomy, #sF y #sB), pintado por el navegador en un lienzo con los píxeles del
    móvil. @param {string} v */
const bodyDrawing = async (v) => {
  const k = MP_SCALE * Math.min(devicePixelRatio || 1, 3);
  const w = Math.round(MP_W * k);
  const h = Math.round(MP_H * k);
  const defs = document.getElementById('s' + v).closest('defs');
  const drawing = new Image();
  drawing.src = 'data:image/svg+xml,' + encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ' + MP_W + ' ' + MP_H + '" width="' + w + '" height="' + h + '">' + defs.outerHTML + '<use href="#s' + v + '"/></svg>');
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
/* una sola vez; si falla, no se insiste: se queda el dibujo */
let asked = false;
const prepareBodies = () => {
  if (asked)
    return;
  asked = true;
  (async () => {
    await rest(MP_REST);
    for (const v of ['F', 'B']) {
      bodies[v] = await bodyDrawing(v);
      await rest(MP_NEXT);
    }
  })().catch(e => logError('mapa muscular', e));
};
/** El cuerpo de un mapa pequeño del lado `v`, que va debajo de los músculos en color. '' si aún no está o si el mapa sale más ampliado que su imagen.
    @param {string} v @param {number} scale px por unidad del dibujo */
mpHooks.bodyImage = (v, scale) => {
  prepareBodies();
  return bodies[v] && scale <= MP_SCALE + .01 ? html`
    <image href="${bodies[v].src}" width="${MP_W}" height="${MP_H}" preserveAspectRatio="none"/>` : '';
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
mapAfter('openLibrary', prepareBodies);
