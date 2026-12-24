/* ═══ extras/logros/exclusivos ═══
   Versión de pruebas (pedido el 24-12-2026): los logros exclusivos. Hay uno por cada día señalado del año (Navidad, Año Nuevo…) y solo se
   consigue entrenando ese día: cada año trae el suyo, con su medalla. Dos no caen siempre: el 29 de febrero, solo en los años bisiestos,
   y «Tu aniversario», el día en que se cumplen años del primer entreno de la cuenta.
   - Se dan por la fecha de los entrenos registrados (S.logs; valen también el cardio y los WOD), así que cuentan los de antes de que
     existieran y los que se apuntan sin abrir la app hasta otro día.
   - Se guardan con los demás (S.achievements), con la clave del día y su año («nav26») y la fecha del entreno. La app publicada no los
     conoce y no les hace caso: ni los cuenta ni los borra.
   Define: SPECIAL_DAYS, firstWorkoutDay, workoutDays, specialDate, specialAt, byDay, specialOf, winSpecials, nextSpecials
*/
import { say } from '../../core/i18n.js';
import { S } from '../../core/state.js';
import { dayKey } from '../../core/util.js';
/** clave → [mes y día (el del aniversario depende de cada cuenta), nombre, cómo se consigue].
    @type {Record<string, [string, string, string]>} */
const SPECIAL_DAYS = {
  ano: ['01-01', 'Año Nuevo', 'Entrena el primer día del año.'],
  rey: ['01-06', 'Reyes', 'Entrena el día de Reyes.'],
  val: ['02-14', 'San Valentín', 'Entrena el día de San Valentín.'],
  bis: ['02-29', 'Día bisiesto', 'Entrena el 29 de febrero, que solo llega cada cuatro años.'],
  pri: ['03-20', 'Primavera', 'Entrena el 20 de marzo, cuando empieza la primavera.'],
  dep: ['04-06', 'Día del Deporte', 'Entrena el Día Internacional del Deporte.'],
  tra: ['05-01', 'Día del Trabajo', 'Entrena el Día del Trabajo.'],
  sjn: ['06-24', 'San Juan', 'Entrena el día de San Juan.'],
  ver: ['08-15', 'Pleno verano', 'Entrena el 15 de agosto, en pleno verano.'],
  hal: ['10-31', 'Halloween', 'Entrena el día de Halloween.'],
  nbu: ['12-24', 'Nochebuena', 'Entrena el día de Nochebuena.'],
  nav: ['12-25', 'Navidad', 'Entrena el día de Navidad.'],
  nvi: ['12-31', 'Nochevieja', 'Entrena el último día del año.'],
  ani: ['', 'Tu aniversario', 'Entrena el mismo día del año en que hiciste tu primer entreno.']
};
/** Un logro exclusivo: su clave con el año, su nombre con el año y sin él, cómo se consigue y qué día (AAAA-MM-DD).
    @typedef {{ id: string, name: string, short: string, how: string, day: string }} Special */
/** El día del primer entreno (AAAA-MM-DD), o ''. @param {string[]} days los días con entreno */
const firstWorkoutDay = days => days.reduce((a, d) => !a || d < a ? d : a, '');
/** Los días con algún entreno, sin repetir. */
const workoutDays = () => [...new Set((S.logs || []).map(l => String(l && l.d || '')).filter(d => /^\d{4}-\d\d-\d\d$/.test(d)))];
/** Qué día cae `key` en el año `year`, o '' si ese año no hay. @param {string} key @param {number} year @param {string} first el primer entreno */
const specialDate = (key, year, first) => {
  const leap = year % 4 == 0 && (year % 100 != 0 || year % 400 == 0);
  if (key != 'ani')
    return key == 'bis' && !leap ? '' : year + '-' + SPECIAL_DAYS[key][0];
  if (!first || year <= +first.slice(0, 4))
    return '';
  /* quien empezó un 29 de febrero lo celebra el 28 los años que no lo tienen */
  return year + (first.endsWith('02-29') && !leap ? '-02-28' : first.slice(4));
};
/** @param {string} key @param {string} day @returns {Special} */
const specialAt = (key, day) => ({ id: key + day.slice(2, 4), name: say `${SPECIAL_DAYS[key][1]} ${day.slice(0, 4)}`, short: SPECIAL_DAYS[key][1], how: SPECIAL_DAYS[key][2], day });
/* por fecha; los del mismo día, en el orden de SPECIAL_DAYS */
const byDay = (/** @type {Special} */ a, /** @type {Special} */ b) => a.day.localeCompare(b.day);
/** El logro exclusivo de una clave guardada («nav26»), con el día en que se consiguió, o null si no es de los de aquí.
    @param {string} id @param {unknown} day */
export const specialOf = (id, day) => {
  const key = /^[a-z]{3}\d\d$/.test(id) ? id.slice(0, 3) : '';
  return SPECIAL_DAYS[key] ? { ...specialAt(key, '20' + id.slice(3)), id, day: String(day) } : null;
};
/** Apunta en `won` los exclusivos de los días en que se ha entrenado y devuelve los que faltaban, del más antiguo al último.
    @param {Record<string, unknown>} won S.achievements */
export const winSpecials = won => {
  const days = workoutDays();
  const first = firstWorkoutDay(days);
  const trained = new Set(days);
  /** @type {Special[]} */
  const fresh = [];
  for (const year of new Set(days.map(d => +d.slice(0, 4))))
    for (const key of Object.keys(SPECIAL_DAYS)) {
      const day = specialDate(key, year, first);
      if (!trained.has(day))
        continue;
      const s = specialAt(key, day);
      if (!won[s.id]) {
        won[s.id] = day;
        fresh.push(s);
      }
    }
  return fresh.sort(byDay);
};
/** El próximo de cada día señalado, desde hoy y sin los que ya se tienen, del más cercano al más lejano. El aniversario de quien aún no ha
    entrenado nunca va el último y sin fecha (`day`, ''). @param {Record<string, unknown>} won */
export const nextSpecials = won => {
  const today = dayKey(new Date());
  const year = +today.slice(0, 4);
  const first = firstWorkoutDay(workoutDays());
  /** @type {Special[]} */
  const list = [];
  for (const key of Object.keys(SPECIAL_DAYS))
    /* (el 29 de febrero puede tardar hasta ocho años: entre 2096 y 2104 no hay) */
    for (let y = year; y < year + 9; y++) {
      const day = specialDate(key, y, first);
      if (day < today || won[key + day.slice(2, 4)])
        continue;
      list.push(specialAt(key, day));
      break;
    }
  list.sort(byDay);
  if (!first)
    list.push({ ...specialAt('ani', year + 1 + '-01-01'), day: '' });
  return list;
};
