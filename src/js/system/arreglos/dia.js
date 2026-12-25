/* ═══ system/arreglos/dia ═══
   Solo en la versión de pruebas (pruebas/arreglos.js; README.md). El cambio de día con la app abierta. El iPhone puede dejar la app en
   segundo plano toda la noche: al volver por la mañana seguía pintada como la noche anterior, con lo que se comió ayer y su agua
   como «Hoy», hasta que se tocaba algo que la repintara.
   Al volver a la app, y a medianoche si se está viendo, se mira si ha cambiado el día; si es así, se pinta otra vez. Nutrición
   enseña el día nuevo; quien miraba otro (ayer, por ejemplo) sigue viendo esa misma fecha. Con un entreno en marcha no se toca
   nada: al acabarlo, la app se pinta sola.
   Define: shownDay, midnight, dayStart, newDay, waitMidnight
*/
import { dayKey } from '../../core/util.js';
import { R } from '../../core/render.js';
import { nutriDayOffset, setNutriDayOffset, W } from '../../core/state.js';
/* el día con el que se pintó la app */
let shownDay = dayKey(new Date());
/** @type {ReturnType<typeof setTimeout> | undefined} */
let midnight;
/* un día (AAAA-MM-DD) como número de días: para contar los que van de uno a otro, también con un cambio de hora por medio */
const dayStart = (/** @type {string} */ k) => Date.parse(k + 'T00:00:00Z') / 864e5;
/** Si ha cambiado el día desde que se pintó la app, la pinta otra vez; y espera a la próxima medianoche. */
const newDay = () => {
  const today = dayKey(new Date());
  if (today != shownDay && !W) {
    /* el día que enseña Nutrición se cuenta desde hoy (core/state): si era otro, la misma fecha queda ahora más atrás (o más cerca) */
    if (nutriDayOffset)
      setNutriDayOffset(nutriDayOffset - (dayStart(today) - dayStart(shownDay)));
    shownDay = today;
    R();
  }
  waitMidnight();
};
/* un segundo después de la próxima medianoche. En segundo plano el móvil para los relojes: por eso se mira también al volver */
const waitMidnight = () => {
  clearTimeout(midnight);
  const n = new Date();
  midnight = setTimeout(newDay, +new Date(n.getFullYear(), n.getMonth(), n.getDate() + 1) - +n + 1000);
};
document.addEventListener('visibilitychange', () => document.visibilityState == 'visible' && newDay());
window.addEventListener('pageshow', newDay);
window.addEventListener('focus', newDay);
waitMidnight();
