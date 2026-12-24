/* ═══ extras/logros/medallas ═══
   Versión de pruebas (pedido el 24-12-2026): la imagen de cada logro. Son las del propietario («Elite Metal × Collector Edition»: 25 permanentes y 14
   exclusivos), en src/assets/badges, con los identificadores de su catálogo; las saca de sus láminas tools/logros.py.
   - Van en dos tamaños: mini/ (264 px), la de la cuadrícula, y la grande (800 px), para verla en su ventana. La grande sale encima de la pequeña, que ya
     está descargada: así no hay un hueco mientras llega.
   - El año de una exclusiva no va en la imagen: su placa está vacía y lo pone la app con las cifras de cifras.webp, porque cada año hay una medalla nueva.
   - Sin conseguir, la misma en gris y casi transparente (.medal.off, en css/pruebas/logros).
   - Si una imagen no llega (sin conexión y sin haberla visto antes), queda una medalla lisa.
   - Para los lectores de pantalla es un adorno: el nombre, el día y el año están escritos al lado.
   Cuánto mide lo dice el sitio en el que está (--m, en css/pruebas/logros).
   Define: BADGES, LEVEL_METAL, SPECIAL_BADGES, DIGIT_ROWS, BADGE_DIR, DIGIT_SHEET, dayOf, badgeFile, plateYear, badgeMetal, badgeKind, medalArt, loadedImage, medalFace, medalCrest, warmed, warmMedals
*/
import { html } from '../../core/html.js';
import { BRAND_LOGOS } from '../../data/photos.js';
/** logro (extras/achievements) → [su imagen, su categoría, su dificultad y, si el borde no es del metal que dice (LEVEL_METAL), el suyo].
    @type {Record<string, [string, string, string, string?]>} */
const BADGES = {
  e1: ['primer-paso', 'Entrenamientos', 'Bronce'], e2: ['constancia', 'Entrenamientos', 'Plata'], e3: ['en-forma', 'Entrenamientos', 'Oro'], e4: ['centenario', 'Entrenamientos', 'Platino'], e5: ['leyenda', 'Entrenamientos', 'Leyenda'],
  v1: ['diez-toneladas', 'Volumen', 'Bronce'], v2: ['cien-toneladas', 'Volumen', 'Plata'], v3: ['quinientas-toneladas', 'Volumen', 'Oro'], v4: ['mil-toneladas', 'Volumen', 'Platino', 'steel'],
  s1: ['racha-un-mes', 'Rachas', 'Bronce'], s2: ['racha-trimestre', 'Rachas', 'Plata'], s3: ['medio-ano', 'Rachas', 'Oro'],
  p1: ['primer-record', 'Récords', 'Bronce'], p2: ['rompe-marcas', 'Récords', 'Plata'], p3: ['imparable', 'Récords', 'Oro'],
  c1: ['a-moverse', 'Cardio', 'Bronce'], c2: ['50-km', 'Cardio', 'Plata'], c3: ['200-km', 'Cardio', 'Oro'],
  w1: ['primer-wod', 'WOD', 'Bronce'], w2: ['veterano-wod', 'WOD', 'Oro'],
  n1: ['diario-comidas', 'Nutrición', 'Plata'], n2: ['mes-registro', 'Nutrición', 'Oro'],
  m1: ['primera-medicion', 'Progreso', 'Plata'], b1: ['peso-al-dia', 'Progreso', 'Plata'], k1: ['datos-a-salvo', 'Sistema', 'Oro']
};
/** @type {Record<string, string>} */
const LEVEL_METAL = { Bronce: 'bronze', Plata: 'silver', Oro: 'gold', Platino: 'silver', Leyenda: 'gold' };
/** día señalado (exclusivos.js) → [su imagen, su metal]. El año del nombre es el de la primera edición: la imagen vale para todas.
    @type {Record<string, [string, string]>} */
const SPECIAL_BADGES = {
  nbu: ['nochebuena-2026', 'silver'], nav: ['navidad-2026', 'gold'], nvi: ['nochevieja-2026', 'gold'], ano: ['ano-nuevo-2027', 'gold'], rey: ['reyes-2027', 'gold'],
  val: ['san-valentin-2027', 'rose'], pri: ['primavera-2027', 'gold'], dep: ['dia-del-deporte-2027', 'gold'], tra: ['dia-del-trabajo-2027', 'steel'], sjn: ['san-juan-2027', 'bronze'],
  ver: ['pleno-verano-2027', 'gold'], hal: ['halloween-2027', 'steel'], ani: ['tu-aniversario-2027', 'gold'], bis: ['dia-bisiesto-2028', 'silver']
};
/* las cifras del año, grabadas en cada metal: una fila por metal en su hoja (tools/logros.py, INKS) */
const DIGIT_ROWS = ['gold', 'silver', 'bronze', 'rose', 'steel'];
/* dónde están, al lado de la página (build.py: badges_media) */
const BADGE_DIR = 'assets/badges/';
const DIGIT_SHEET = BADGE_DIR + 'cifras.webp';
/* el día señalado de un exclusivo con su año («nav26»), o '' */
const dayOf = (/** @type {string} */ id) => /^[a-z]{3}\d\d$/.test(id) && SPECIAL_BADGES[id.slice(0, 3)] ? id.slice(0, 3) : '';
/** La dirección de la imagen de un logro: la de la cuadrícula o, con `big`, la grande. @param {string} id @param {boolean} [big] */
const badgeFile = (id, big) => `${BADGE_DIR}${big ? '' : 'mini/'}${dayOf(id) ? SPECIAL_BADGES[dayOf(id)][0] : (BADGES[id] || BADGES.e1)[0]}.webp`;
/** El año de un exclusivo, el de su placa («2026»), o ''. @param {string} id */
const plateYear = id => dayOf(id) ? '20' + id.slice(3) : '';
/** El metal del borde: gold, silver, bronze, rose o steel. @param {string} id */
export const badgeMetal = id => dayOf(id) ? SPECIAL_BADGES[dayOf(id)][1] : BADGES[id][3] || LEVEL_METAL[BADGES[id][2]];
/** Su categoría y su dificultad, o nada si es un exclusivo. @param {string} id */
export const badgeKind = id => (BADGES[id] || []).slice(1, 3);
/** La medalla de un logro (los de extras/achievements o, con su año, los de exclusivos.js: «nav26»). `on`: conseguida. `big`: en grande.
    @param {string} id @param {boolean} on @param {boolean} [big] */
export const medalArt = (id, on, big) => {
  const row = plateYear(id) && DIGIT_ROWS.indexOf(badgeMetal(id)) * 25;
  return html`
    <span class="medal${on ? '' : ' off'}" aria-hidden="true">
      <img src="${badgeFile(id)}" alt="" decoding="sync" draggable="false">
      ${big ? html`<img src="${badgeFile(id, true)}" alt="" draggable="false">` : ''}
      ${plateYear(id) ? html`
        <span class="medal-year" data-year="${plateYear(id)}">
          ${[...plateYear(id)].map(n => html`<i data-style="background-position:${+n * 100 / 9}% ${row}%"></i>`)}
        </span>` : ''}
    </span>`;
};
/** @param {string} src @returns {Promise<HTMLImageElement>} */
const loadedImage = async (src) => {
  const i = new Image();
  i.src = src;
  await i.decode();
  return i;
};
/** La medalla de frente, en grande y con su año, en un lienzo: la cara de la escena (escena.js). @param {string} id */
export const medalFace = async (id) => {
  const year = plateYear(id);
  const [medal, digits] = await Promise.all([badgeFile(id, true), DIGIT_SHEET].map(loadedImage));
  const c = document.createElement('canvas');
  const n = c.width = c.height = medal.naturalWidth;
  const g = c.getContext('2d');
  g.drawImage(medal, 0, 0);
  /* cada cifra, en su hueco: los mismos sitios que en css/pruebas/logros (.medal-year) */
  [...year].forEach((d, i) => g.drawImage(digits, +d * 60, DIGIT_ROWS.indexOf(badgeMetal(id)) * 88, 60, 88, n * (.35 + i * .075), n * .749, n * .075, n * .11));
  return c;
};
/** Lo grabado por detrás: el logo, el nombre y la fecha. Solo dice dónde hay algo grabado: el metal lo pone la escena.
    @param {string} name @param {string} date */
export const medalCrest = async (name, date) => {
  const n = 640;
  const c = document.createElement('canvas');
  c.width = c.height = n;
  const g = c.getContext('2d', { willReadFrequently: true });
  try {
    /* el logo del tema oscuro, sin su fondo */
    g.drawImage(await loadedImage(BRAND_LOGOS.oscuro), n * .32, n * .19, n * .36, n * .36);
    const p = g.getImageData(0, 0, n, n);
    const d = p.data;
    for (let i = 0; i < d.length; i += 4) {
      d[i + 3] = d[i + 3] && Math.min(255, Math.max(0, (Math.max(d[i], d[i + 1], d[i + 2]) - 62) * 3.4));
      d[i] = d[i + 1] = d[i + 2] = 255;
    }
    g.putImageData(p, 0, 0);
  }
  catch (e) {
    /* sin él, quedan el nombre y la fecha */
  }
  g.fillStyle = '#fff';
  g.textAlign = 'center';
  const line = (/** @type {string} */ text, /** @type {number} */ y, /** @type {number} */ size) => {
    const font = (/** @type {number} */ px) => `800 ${px}px system-ui,-apple-system,sans-serif`;
    g.font = font(size);
    g.font = font(Math.min(size, size * n * .56 / g.measureText(text).width));
    g.fillText(text, n / 2, y);
  };
  line(name, n * .665, 46);
  line(date, n * .735, 29);
  return c;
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
  setTimeout(() => [...[...Object.keys(BADGES), ...Object.keys(SPECIAL_BADGES).map(k => k + '00')].map(id => badgeFile(id)), DIGIT_SHEET].forEach(src => {
    new Image().src = src;
  }), 1500);
};
