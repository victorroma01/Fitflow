/* ═══ workout/cardio/actividades ═══
   Versión de pruebas (30-12-2026): las actividades de cardio, cada una con su icono y con lo que se mide en ella. Las claves son las de siempre (extras/cardio), que
   es lo que se guarda; «Escaleras» es nueva.
   Define: figureHead, ACTIVITIES, activityOf, activityIcon
*/
import { html, raw } from '../../core/html.js';
/** Una actividad: su clave (la que se guarda), su nombre y su icono. `m`: la distancia se escribe en metros, que es como se dice en ella. Con `speed`, lo que
    sale es la velocidad; si no, el ritmo.
    @typedef {{ t: string, n: string, m?: boolean, speed?: boolean, d: string }} Activity */
/* la cabeza de las figuras: un círculo relleno */
const figureHead = (/** @type {number} */ x, /** @type {number} */ y) => `<circle cx="${x}" cy="${y}" r="2.05" fill="currentColor" stroke="none"/>`;
/** En el orden en el que salen. @type {Activity[]} */
export const ACTIVITIES = [
  { t: 'run', n: 'Carrera', d: figureHead(15.1, 4.3) + '<path d="M13 8.3l-2.3 5.4 3.6 2.4-1 5"/><path d="M10.7 13.7l-2.1 3.5H4.4"/><path d="M13 8.3L9 8.6 7.1 11.9"/><path d="M13 8.3l2.6 3.2 3.6-.6"/>' },
  { t: 'walk', n: 'Caminata', d: figureHead(12.9, 4.1) + '<path d="M12.3 8.2l-.7 5.9 2.7 3 .9 4"/><path d="M11.6 14.1l-1.3 3.4-2.3 3.6"/><path d="M12.3 8.2l-3 1.9-.8 3.3"/><path d="M12.3 8.2l2 3.2 2.7 1"/>' },
  { t: 'bike', n: 'Bici', speed: true, d: '<circle cx="5.3" cy="15.9" r="3.5"/><circle cx="18.7" cy="15.9" r="3.5"/><path d="M5.3 15.9L9 9.2h6.6l-4 6.7L8 7.2M6.4 7.2h3.2"/><path d="M18.7 15.9L15 5.9h2.8"/>' },
  { t: 'row', n: 'Remo', m: true, d: figureHead(7.4, 5) + '<path d="M7 8.9l-1.4 6.3h4.3l3.6-3.4 2.3 3.6"/><path d="M7 8.9l2.7 2.2h5.6"/><path d="M15.3 11.1l3 1"/><circle cx="19.4" cy="14.2" r="2.1"/><path d="M2.8 19.2h18.4"/>' },
  { t: 'swim', n: 'Natación', m: true, d: figureHead(17.2, 9.2) + '<path d="M3.4 13.6l5-2.6 3.4-4.4 3.3 1"/><path d="M8.4 11l5.4 2.7"/><path d="M2.6 17.4c1.6 0 1.6-1.2 3.2-1.2s1.6 1.2 3.1 1.2 1.6-1.2 3.1-1.2 1.6 1.2 3.1 1.2 1.6-1.2 3.1-1.2 1.6 1.2 3.2 1.2"/><path d="M5.8 21c1.6 0 1.6-1.2 3.1-1.2s1.6 1.2 3.1 1.2 1.6-1.2 3.1-1.2 1.6 1.2 3.1 1.2"/>' },
  { t: 'ell', n: 'Elíptica', speed: true, d: figureHead(10.6, 3.9) + '<path d="M10.4 7.9v5.5l3.4 2.1.3 2.6"/><path d="M10.4 13.4l-2.3 2.3-.9 2.4"/><path d="M10.4 7.9l2.7 2.7 3.6-1.3"/><path d="M17.6 5.2l-1.2 9.6"/><path d="M5 18.1h3.6M12.3 18.1H16"/><path d="M4 21.1h16"/>' },
  { t: 'stair', n: 'Escaleras', speed: true, d: figureHead(8.8, 3.8) + '<path d="M8.3 7.7l-.6 5.1 3.7 1.2v2.8"/><path d="M7.7 12.8l-1.3 3.8L3.6 20"/><path d="M8.3 7.7l3 2.6 3-.3"/><path d="M9.4 20.4h4.4v-3.3h3.8v-3.3h3.6"/>' },
  { t: 'oth', n: 'Otro', speed: true, d: '<path d="M12 20.2s-7.4-4.4-9.1-9C1.6 7.8 3.4 4.6 7 4.6c2.1 0 3.7 1.1 5 2.9 1.3-1.8 2.9-2.9 5-2.9 3.6 0 5.4 3.2 4.1 6.6-1.7 4.6-9.1 9-9.1 9z"/><path d="M6.6 12h2.7l1.5-2.7 2.3 4.8 1.5-2.1h2.8"/>' }
];
/** La de una clave guardada; si no se conoce, «Otro». @param {string} t */
export const activityOf = t => ACTIVITIES.find(a => a.t == t) || ACTIVITIES[ACTIVITIES.length - 1];
/** @param {Activity} a @param {number} size */
export const activityIcon = (a, size) => html`
  <svg viewBox="0 0 24 24" width="${size}" height="${size}" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round"
      stroke-linejoin="round" aria-hidden="true">${raw(a.d)}</svg>`;
