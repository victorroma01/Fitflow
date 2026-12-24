/* ═══ extras/mapa ═══
   Solo en la versión de pruebas (pruebas/mapa.js; README.md), al optimizar la app al máximo (24-12-2026): el mapa muscular de la ficha de un
   ejercicio, sin que el móvil tenga que dibujarlo entero cada vez que se abre una.
   El cuerpo gris de debajo (extras/anatomy: de frente y de espaldas, cuarenta músculos con su degradado y su trama) es siempre el mismo, y lo que
   cambia de un ejercicio a otro son los músculos en color. Aquí se dibuja una vez, en un rato libre, y se guarda como imagen mientras la app
   esté abierta; los de color se siguen dibujando encima. Se ve igual. Mientras no está, o si no se puede, el dibujo de siempre.
   Lo llama el parche (pruebas/parches/18-mapa.json) de extras/anatomy (bodyImage).
   Define: mpHooks, MP_W, MP_H, MP_SCALE, MP_REST, rest, bodies, bodyDrawing, asked, prepareBodies, openLibrary  · acciones/registros: 1
*/
import { logError } from '../../core/errors.js';
import { html } from '../../core/html.js';
import { A } from '../../core/registry.js';
const mpHooks = globalThis.ffPruebas || (globalThis.ffPruebas = {});
/* el tamaño del dibujo (su viewBox) y a qué escala sale en la ficha: 132 px de ancho (extras/anatomy, exAnatomyFull) */
const MP_W = 200;
const MP_H = 410;
const MP_SCALE = .66;
/* lo que se espera a que no se mueva nada, con la página que se acaba de abrir ya en su sitio, antes de hacer cada una (ms) */
const MP_REST = 900;
const rest = () => new Promise(done => setTimeout(done, MP_REST));
/** Las dos imágenes ya hechas, de frente (F) y de espaldas (B). Se guardan enteras, y no solo su dirección, para que el navegador las tenga
    listas y salgan en el primer fotograma. @type {Record<string, HTMLImageElement>} */
const bodies = {};
/** El cuerpo de un lado, `v`, como imagen: el mismo dibujo que hay en la página (extras/anatomy: #bF y #bB), pintado por el navegador en un
    lienzo con los píxeles del móvil. @param {string} v */
const bodyDrawing = async (v) => {
  const k = MP_SCALE * Math.min(devicePixelRatio || 1, 3);
  const w = Math.round(MP_W * k);
  const h = Math.round(MP_H * k);
  const defs = document.getElementById('b' + v).closest('defs');
  const drawing = new Image();
  drawing.src = 'data:image/svg+xml,' + encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ' + MP_W + ' ' + MP_H + '" width="' + w + '" height="' + h + '">' + defs.outerHTML + '<use href="#b' + v + '"/></svg>');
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
    for (const v of ['F', 'B']) {
      await rest();
      bodies[v] = await bodyDrawing(v);
    }
  })().catch(e => logError('mapa muscular', e));
};
/** El cuerpo del lado `v` para el mapa grande, o '' si la imagen aún no está. @param {string} v */
mpHooks.bodyImage = v => {
  prepareBodies();
  return bodies[v] ? html`<image href="${bodies[v].src}" width="${MP_W}" height="${MP_H}" preserveAspectRatio="none"/>` : '';
};
/* al abrir la Librería, que es de donde se va a las fichas: así la primera ya la encuentra hecha */
const openLibrary = A.openLibrary;
A.openLibrary = (/** @type {any[]} */ ...a) => {
  openLibrary(...a);
  prepareBodies();
};
