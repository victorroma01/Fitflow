/* ═══ routines/carta ═══
   Versión de pruebas (pedido el 17-12-2026): Entrenos a la carta con las tarjetas como las de Programas y su foto bien
   encuadrada, en la lista y dentro, en la vista previa. Lo cuenta su README.md.
   - La lista (cartaCard, en lugar de la tarjeta de routines/ondemand, con un parche de pruebas/parches/13-carta.json): cada rutina, una
     tarjeta como las de Programas (programs/manager y css/pruebas/programas.css), casi 16:9 y con más foto; abajo, su nombre
     con su nivel a la derecha (programs/levels: programRow) y, debajo, su subtítulo, sus grupos y sus cifras
     (css/pruebas/carta.css). Se toca igual que antes (onDemandShow) y sigue siendo un botón para el lector de pantalla.
   - Dentro, la vista previa (cartaHero, otro parche): su portada, igual de alta que la tarjeta, con las cifras abajo.
   - Las dos encuadran su foto en lo que importa (CARTA_FOCO: la cara y lo que se levanta) en lugar de centrarla: centradas,
     las fotos más altas que la tarjeta perdían arriba las mancuernas o las manos en la barra, y alguna cara quedaba bajo el
     texto.
   Define: cartaHooks, CARTA_FOCO, cartaNames, cartaFrame, cartaCard, cartaHero
*/
import { html, raw } from '../../core/html.js';
import { DAY_PHOTOS, DAY_PHOTOS_F, DAY_PHOTOS_MORE, DAY_PHOTOS_MORE_F } from '../../data/photos.js';
import { levelTag, programRow } from '../../programs/levels.js';
import { coverStyle, dayImage, photosOf } from '../../workout/images.js';
import { dayMinutes } from '../../workout/targets.js';
import { daySets, dayStats } from '../../workout/day.js';
const cartaHooks = globalThis.ffPruebas || (globalThis.ffPruebas = {});
/** Dónde se encuadra cada foto de portada que lleva un entreno a la carta o un entreno rápido, por su nombre (el de su archivo en
    src/img/day, sin la extensión; las de la modelo, en mujer/): su posición en la tarjeta (background-position), en % de lo que sobra a lo
    ancho y a lo alto. 0 % muestra el borde de arriba (o el de la izquierda) y 100 %, el de abajo. Casi todas las fotos son más
    altas que la tarjeta y sobra de arriba y de abajo: el foco deja dentro las mancuernas o la barra que se levanta y la cara,
    por encima del texto. La de brazos de hombre es más ancha: sobra de los lados, y se queda con el que hace el curl. Una
    foto que no está aquí, centrada, como en el resto de la app. Las comprueba tests/carta.py. */
const CARTA_FOCO = {
  'brazos': '22% 50%', 'brazos-2': '50% 20%', 'hombros': '50% 12%', 'hombros-2': '50% 0%', 'pecho': '50% 40%',
  'pecho-2': '50% 0%', 'pecho-3': '50% 0%', 'piernas': '50% 18%', 'legs': '50% 10%', 'espalda': '50% 8%',
  'espalda-2': '50% 0%', 'espalda-3': '50% 5%', 'espalda-4': '50% 0%', 'espalda-5': '50% 0%', 'core': '50% 100%',
  'funcional': '50% 80%',
  'mujer/brazos': '50% 10%', 'mujer/hombros': '50% 8%', 'mujer/hombros-2': '50% 0%', 'mujer/pecho': '50% 40%',
  'mujer/piernas': '50% 5%', 'mujer/piernas-2': '50% 10%', 'mujer/piernas-3': '50% 10%', 'mujer/piernas-4': '50% 0%',
  'mujer/legs': '50% 5%', 'mujer/legs-2': '50% 0%', 'mujer/legs-3': '50% 0%', 'mujer/espalda': '50% 8%',
  'mujer/espalda-2': '50% 10%', 'mujer/espalda-3': '50% 5%'
};
/* el nombre de cada foto de portada por su dirección, que es la misma en el archivo único (con la foto dentro) y en el
   paquete (img/day/…): «pecho», «pecho-2»… y, las de la modelo, «mujer/pecho»… (build.py: las otras versiones de una
   portada son <clave>-2, <clave>-3…, seguidas) */
const cartaNames = new Map();
[[DAY_PHOTOS, DAY_PHOTOS_MORE, ''], [DAY_PHOTOS_F, DAY_PHOTOS_MORE_F, 'mujer/']].forEach(([one, more, pre]) => {
  Object.keys(one).forEach(k => cartaNames.set(one[k], pre + k));
  Object.keys(more).forEach(k => more[k].forEach((u, j) => cartaNames.set(u, pre + k + '-' + (j + 2))));
});
/** El fondo de la tarjeta, y de la portada de dentro, del día `d` de una rutina con la versión `v` de su portada: el de
    siempre (workout/images: coverStyle, la foto oscurecida para el texto blanco) con la foto en su foco, si lo tiene. La
    versión, como allí (photoVariant): la `v`, contando otra vez desde la primera si tiene menos. */
const cartaFrame = (d, v) => {
  const all = photosOf(dayImage(d.n, d));
  const url = all.length ? all[(v % all.length + all.length) % all.length] : '';
  const at = CARTA_FOCO[cartaNames.get(url) || ''];
  return coverStyle(d.n, d, false, v) + (at ? ';background-position:0 0,' + at : '');
};
/** Una rutina en la lista, como las tarjetas de Programas: su portada encuadrada; abajo, su nombre con su nivel (si lo da su
    rutina) y, debajo, su subtítulo (si lo tiene), sus grupos y sus cifras. `i`, su número en data/ondemand; `d`, su día;
    `v`, la versión de su portada (routines/ondemand: odVariant). */
const cartaCard = (r, i, d, v) => html`
  <div class="card hero od-card" data-a="onDemandShow" data-i="${i}" role="button" tabindex="0" data-style="${cartaFrame(d, v)}">
    ${programRow(r.n, r.lv ? levelTag(r.lv) : '')}
    ${r.t ? html`<small>${r.t}</small>` : ''}
    <small>${r.g.join(' · ')}</small>
    <small>${raw(d.ex.length)} ejercicios · ${raw(daySets(d))} series · ${raw(dayMinutes(d))} min</small>
  </div>`;
/** La portada de dentro, en la vista previa, y la de la propuesta de un entreno rápido (routines/fast): igual de alta que la
    tarjeta, con la foto encuadrada y las cifras abajo. */
const cartaHero = (d, v) => html`<div class="card hero od-hero carta-hero" data-style="${cartaFrame(d, v)}">${dayStats(d)}</div>`;
cartaHooks.odCard = cartaCard;
cartaHooks.odHero = cartaHero;
