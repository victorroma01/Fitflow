/* ═══ extras/logros/medallas ═══
   Versión de pruebas (pedido el 24-12-2026): la imagen de cada logro. Son las del propietario («Elite Metal × Collector Edition»: 25 permanentes y 14
   exclusivos), en src/assets/badges, con los identificadores de su catálogo; las saca de sus láminas tools/logros.py.
   - Van en dos tamaños: mini/ (264 px), la de la cuadrícula, y la grande (640 px; las exclusivas, 800), para verla en su ventana. La grande sale encima
     de la pequeña, que ya está descargada: así no hay un hueco mientras llega.
   - El año de una exclusiva no va en la imagen: su placa está vacía y lo escribe la app, porque cada año hay una medalla nueva.
   - Sin conseguir, la misma en gris y casi transparente (.medal.off, en css/pruebas/logros).
   - Si una imagen no llega (sin conexión y sin haberla visto antes), queda una medalla lisa.
   Cuánto mide lo dice el sitio en el que está (--m, en css/pruebas/logros).
   Define: BADGES, SPECIAL_BADGES, INKS, BADGE_DIR, dayOf, badgeFile, badgeKind, medalArt, warmed, warmMedals
*/
import { html } from '../../core/html.js';
/** logro (extras/achievements) → [su imagen, su categoría, su dificultad: el metal de la medalla]. @type {Record<string, [string, string, string]>} */
const BADGES = {
  e1: ['primer-paso', 'Entrenamientos', 'Bronce'], e2: ['constancia', 'Entrenamientos', 'Plata'], e3: ['en-forma', 'Entrenamientos', 'Oro'], e4: ['centenario', 'Entrenamientos', 'Platino'], e5: ['leyenda', 'Entrenamientos', 'Leyenda'],
  v1: ['diez-toneladas', 'Volumen', 'Bronce'], v2: ['cien-toneladas', 'Volumen', 'Plata'], v3: ['quinientas-toneladas', 'Volumen', 'Oro'], v4: ['mil-toneladas', 'Volumen', 'Platino'],
  s1: ['racha-un-mes', 'Rachas', 'Bronce'], s2: ['racha-trimestre', 'Rachas', 'Plata'], s3: ['medio-ano', 'Rachas', 'Oro'],
  p1: ['primer-record', 'Récords', 'Bronce'], p2: ['rompe-marcas', 'Récords', 'Plata'], p3: ['imparable', 'Récords', 'Oro'],
  c1: ['a-moverse', 'Cardio', 'Bronce'], c2: ['50-km', 'Cardio', 'Plata'], c3: ['200-km', 'Cardio', 'Oro'],
  w1: ['primer-wod', 'WOD', 'Bronce'], w2: ['veterano-wod', 'WOD', 'Oro'],
  n1: ['diario-comidas', 'Nutrición', 'Plata'], n2: ['mes-registro', 'Nutrición', 'Oro'],
  m1: ['primera-medicion', 'Progreso', 'Plata'], b1: ['peso-al-dia', 'Progreso', 'Plata'], k1: ['datos-a-salvo', 'Sistema', 'Oro']
};
/** día señalado (exclusivos.js) → [su imagen, su metal]. El año del nombre es el de la primera edición: la imagen vale para todas.
    @type {Record<string, [string, string]>} */
const SPECIAL_BADGES = {
  nbu: ['nochebuena-2026', 'silver'], nav: ['navidad-2026', 'gold'], nvi: ['nochevieja-2026', 'gold'], ano: ['ano-nuevo-2027', 'gold'], rey: ['reyes-2027', 'gold'],
  val: ['san-valentin-2027', 'rose'], pri: ['primavera-2027', 'gold'], dep: ['dia-del-deporte-2027', 'gold'], tra: ['dia-del-trabajo-2027', 'steel'], sjn: ['san-juan-2027', 'bronze'],
  ver: ['pleno-verano-2027', 'gold'], hal: ['halloween-2027', 'steel'], ani: ['tu-aniversario-2027', 'gold'], bis: ['dia-bisiesto-2028', 'silver']
};
/** El color del año, grabado en una placa de cada metal. En el acero oscuro, claro y en relieve. @type {Record<string, string>} */
const INKS = { gold: '#38260a', silver: '#212428', bronze: '#2b1108', rose: '#3d1a13', steel: '#cfd1d4' };
/* dónde están, al lado de la página (build.py: badges_media) */
const BADGE_DIR = 'assets/badges/';
/* el día señalado de un exclusivo con su año («nav26»), o '' */
const dayOf = (/** @type {string} */ id) => /^[a-z]{3}\d\d$/.test(id) && SPECIAL_BADGES[id.slice(0, 3)] ? id.slice(0, 3) : '';
/** La dirección de la imagen de un logro: la de la cuadrícula o, con `big`, la grande. @param {string} id @param {boolean} [big] */
const badgeFile = (id, big) => `${BADGE_DIR}${big ? '' : 'mini/'}${dayOf(id) ? SPECIAL_BADGES[dayOf(id)][0] : (BADGES[id] || BADGES.e1)[0]}.webp`;
/** Su categoría y su dificultad, o nada si es un exclusivo. @param {string} id */
export const badgeKind = id => (BADGES[id] || []).slice(1);
/** La medalla de un logro (los de extras/achievements o, con su año, los de exclusivos.js: «nav26»). `on`: conseguida. `big`: en grande.
    @param {string} id @param {boolean} on @param {boolean} [big] */
export const medalArt = (id, on, big) => {
  const metal = (SPECIAL_BADGES[dayOf(id)] || [])[1];
  return html`
    <span class="medal${on ? '' : ' off'}">
      <img src="${badgeFile(id)}" alt="" decoding="sync" draggable="false">
      ${big ? html`<img src="${badgeFile(id, true)}" alt="" draggable="false">` : ''}
      ${metal ? html`
        <span class="medal-year${metal == 'steel' ? ' raised' : ''}" data-style="color:${INKS[metal]}">20${id.slice(3)}</span>` : ''}
    </span>`;
};
/* una imagen que no llega: la grande se quita, y queda la pequeña; sin la pequeña, una medalla lisa. (El aviso de error de una imagen no sube por la
   página: se escucha a la bajada) */
document.addEventListener('error', e => {
  const img = e.target;
  const medal = img instanceof HTMLImageElement && img.closest('.medal');
  if (!medal)
    return;
  if (img.previousElementSibling)
    img.remove();
  else
    medal.classList.add('lost');
}, true);
let warmed = false;
/** Descarga las de la cuadrícula, una vez y sin prisa, para que la página de los logros se abra ya con ellas. */
export const warmMedals = () => {
  if (warmed)
    return;
  warmed = true;
  setTimeout(() => [...Object.keys(BADGES), ...Object.keys(SPECIAL_BADGES).map(k => k + '00')].forEach(id => {
    new Image().src = badgeFile(id);
  }), 1500);
};
