/* ═══ system/recorrido/pasos ═══
   Versión de pruebas: qué enseña el recorrido (system/recorrido), en seis apartados y treinta y tres pasos.
   - RC_CHAPTERS: los apartados, en su orden, con su icono.
   - RC_STEPS: cada paso: su apartado (ch), la pestaña que abre (tab; -1, la que esté), la página que abre (page: una de
     RC_PAGES), qué ilumina (el: un elemento o varios; si no hay ninguno, la tarjeta sale sin foco), su título y su texto (p,
     o una función que lo elige), si deja usar lo iluminado (live) y cuándo sale (when; si no está, siempre).
   - RC_PAGES: cómo se abren y se cierran las páginas que enseña (Overview, Programas y Ajustes), con sus acciones de siempre.
   Define: RC_CHAPTERS, rcQ, rcQa, rcCardWith, rcHasDay, RC_STEPS, RC_PAGES
*/
import { A } from '../../core/registry.js';
import { S } from '../../core/state.js';
import { tr } from '../../core/i18n.js';
export const RC_CHAPTERS = [{ t: 'Workout', ic: 'workout' }, { t: 'Programas', ic: 'prog' }, { t: 'Nutrición', ic: 'nutri' }, { t: 'Dashboard', ic: 'dash' }, { t: 'Perfil', ic: 'user' }, { t: 'Ajustes', ic: 'gear' }];
const rcQ = (/** @type {string} */ s) => document.querySelector(s);
const rcQa = (/** @type {string} */ s) => [...document.querySelectorAll(s)];
/** La tarjeta (o el grupo de Ajustes) en la que está lo de `s`. */
const rcCardWith = (/** @type {string} */ s, /** @type {string} */ c = '.card') => {
  const e = rcQ(s);
  return e && e.closest(c);
};
/* el día elegido tiene ejercicios (para Overview) */
const rcHasDay = () => !S.noProgram && !!(S.plan && S.plan[S.selectedDay] && (S.plan[S.selectedDay].ex || []).length);
export const RC_STEPS = [
  /* Workout */
  { ch: 0, tab: 0, when: () => !S.noProgram, el: () => rcQ('#app .page-head'), t: 'Tu programa', p: 'Arriba, el programa que sigues y tu nivel: toca el nivel para cambiarlo. En ☰ tienes los programas, el calendario, tus registros y, en un predefinido, «Ordenar esta semana» para mover los días arrastrándolos.' },
  { ch: 0, tab: 0, when: () => !S.noProgram, el: () => {
      const d = rcQ('#app .days');
      const b = d && d.nextElementSibling;
      return [rcQ('#app .week-nav'), d, b && b.querySelector('.bar') ? b : null];
    }, t: 'Tu semana', p: 'Cambia de semana con las flechas y toca un día para ver su entreno. La luna marca los días de descanso, y la barra de abajo, los entrenos que llevas esta semana.' },
  { ch: 0, tab: 0, el: () => rcQ('#app .no-program-card') || rcQ('#app .card.hero'), t: 'El entreno del día', p: () => rcQ('#app .no-program-card') ? 'Primero, elige tu programa con «Seleccionar programa». Después, aquí verás el entreno de cada día, y «Empezar» te guiará serie a serie.' : rcQ('#app .card.hero [data-a=completeRestDay]') ? 'Hoy toca descansar. Los días de entreno, aquí verás el que toca: «Empezar» te guía serie a serie, con el peso sugerido y el descanso.' : 'Los ejercicios, las series y los minutos de hoy. «Empezar» te guía serie a serie, con el peso sugerido y el descanso. Al abrir la app, siempre empiezas aquí.' },
  { ch: 0, tab: 0, page: 'overview', when: rcHasDay, el: () => rcQ('#app .exercise-row'), t: 'Cada ejercicio, con su vídeo', p: '«Overview» enseña todos los ejercicios del día, con sus series, repeticiones y descansos. Toca la imagen de un ejercicio para ver cómo se hace, en un vídeo en bucle.' },
  { ch: 0, tab: 0, page: 'overview', when: rcHasDay, el: () => rcQ('#app [data-a=overviewEdit]'), t: 'Cambia y ordena', p: 'Con «Editar» cambias un ejercicio por otro y lo mueves manteniéndolo pulsado y arrastrándolo. En un programa predefinido se cambian los ejercicios y su orden; en uno tuyo, todo.' },
  { ch: 0, tab: 0, el: () => rcQ('#app .hub-grid'), t: 'Más formas de entrenar', p: 'La Librería de ejercicios, por grupo muscular; un workout personalizado, con superseries; el temporizador WOD (AMRAP, EMOM, Tabata y For time); el cardio; los entrenos a la carta y el entreno rápido.' },
  { ch: 0, tab: -1, el: () => rcQ('nav'), live: 1, t: 'Cambia de pestaña', p: 'Toca una pestaña, o mantén pulsada la burbuja y arrástrala hasta otra. Pruébalo ahora; después, pulsa «Siguiente».' },
  /* Programas */
  { ch: 1, tab: -1, page: 'programs', el: () => rcQ('#sh .pg-card'), t: 'Programas predefinidos', p: 'Elige uno y tu nivel; el que sigues lleva «Plan actual». Toca un programa para ver sus días antes de empezarlo.' },
  { ch: 1, tab: -1, page: 'programs', el: () => rcQa('#sh .pg-card').find(c => (c.querySelector('.program-row b') || {}).textContent == tr('Híbrido ondulante')), t: 'Híbrido ondulante', p: 'Tres entrenos por semana: cada día trabaja fuerza, potencia o hipertrofia, rotando de una semana a otra, y termina con un EMOM o un AMRAP con su reloj.' },
  { ch: 1, tab: -1, page: 'programs', el: () => {
      const b = rcQ('#sh [data-a=openImport]');
      return [rcQ('#sh [data-a=createProgram]'), b && b.parentElement];
    }, t: 'Tu propio programa', p: 'Crea el tuyo desde cero: eliges los días y los ejercicios, y los ordenas arrastrándolos. También puedes importar un plan o compartir el tuyo.' },
  /* Nutrición */
  { ch: 2, tab: 1, el: () => [rcQ('#app .page-head'), rcQ('#app .nutri-day')], t: 'Tu día de comidas', p: 'Pasa de un día a otro con las flechas. La app sabe si ese día entrenas o descansas y ajusta tus objetivos; el botón del cuchillo y el tenedor abre «Mi nutrición».' },
  { ch: 2, tab: 1, el: () => rcQ('#app .card.pos-sticky'), t: 'Lo que llevas', p: 'Hidratos, proteínas, grasas y calorías del día, frente a tu objetivo. Se queda arriba mientras bajas por la página.' },
  { ch: 2, tab: 1, el: () => rcQ('#n5fab'), t: 'El botón +', p: 'Añade un alimento, guarda un plato o escanea un código de barras. «Añadir» tiene cuatro pestañas: Alimentos, Librería (la base de alimentos, por nombre o por categoría), Nuevo y Platos guardados.' },
  { ch: 2, tab: 1, el: () => rcQa('#app .card').find(c => c.querySelector(':scope > .row + .macros')), t: 'Tus comidas', p: 'Cada comida, con su objetivo de calorías y de macros. Toca lo que has anotado para cambiar la cantidad o quitarlo.' },
  { ch: 2, tab: 1, el: () => [rcQ('#app #n5tpl'), rcCardWith('#app [data-a=addWater]')], t: 'Plantilla y agua', p: 'Guarda un día como plantilla y aplícalo otro día con un toque. Y apunta el agua que bebes con +250 ml o +500 ml, hasta tu objetivo.' },
  { ch: 2, tab: 1, el: () => rcQ('#app .nwk'), t: 'Tu semana de comidas', p: 'Las calorías de cada día, frente a la línea de tu objetivo; toca un día para ir a él. Y cada 15 días, la revisión quincenal te dice si tus kcal siguen siendo las que necesitas.' },
  /* Dashboard */
  { ch: 3, tab: 2, el: () => {
      const c = rcQ('#app .card.m-0');
      return c && c.parentElement;
    }, t: 'Tus números', p: 'Tus entrenos totales, los de los últimos 7 días, el volumen que has levantado y las calorías de hoy.' },
  { ch: 3, tab: 2, el: () => [rcQ('#app .medals-head'), rcQ('#app .medals-card')], t: 'Tus logros', p: 'Tu última medalla y cuántas llevas. En «Ver todos» están las demás, y las exclusivas: solo se consiguen entrenando en un día señalado, como Navidad o Año Nuevo.' },
  { ch: 3, tab: 2, el: () => rcQ('#app .week-card'), t: 'Tus rachas', p: 'Los entrenos de esta semana y tus rachas: las semanas seguidas en las que llegas a tus entrenos.' },
  { ch: 3, tab: 2, el: () => {
      const w = rcQ('#app .week-card');
      return w && w.nextElementSibling;
    }, t: 'Tu progreso', p: 'El volumen de cada sesión. Más abajo, tus récords personales y cómo evoluciona cada ejercicio.' },
  { ch: 3, tab: 2, el: () => rcCardWith('#app .calendar'), t: 'Calendario', p: 'Cada día entrenado queda marcado. Cambia de mes con las flechas.' },
  { ch: 3, tab: 2, el: () => rcQ('#app [data-a=openWeight]'), t: 'Tu peso', p: 'Apunta tu peso y mira cómo cambia con el tiempo.' },
  /* Perfil */
  { ch: 4, tab: 3, el: () => rcQ('#app .pf-who'), t: 'Tu perfil', p: 'Tu foto y tu nombre. Toca la foto para ponerla: se guarda en tu cuenta y solo la ves tú.' },
  { ch: 4, tab: 3, el: () => rcQ('#app .pf-card [data-a=openBody]'), t: 'Datos biométricos', p: 'Tu edad, altura, peso, actividad y objetivo: con ellos se calculan tu gasto diario y tus objetivos de nutrición. Debajo, en Medidas, lo que mide cada parte de tu cuerpo y cómo cambia.' },
  { ch: 4, tab: 3, el: () => rcQ('#app .pf-rows'), t: 'Análisis mensual', p: 'Un resumen de cada mes, con tus entrenos, tu nutrición y tu peso. El primero sale cuando termina tu primer mes.' },
  { ch: 4, tab: 3, el: () => rcCardWith('#app [data-a=openLegal][data-v=privacy]', '.setting-group'), t: 'Tu privacidad', p: 'Cómo tratamos tus datos. En Privacidad puedes retirar tu consentimiento para los datos de salud cuando quieras.' },
  { ch: 4, tab: 3, el: () => rcCardWith('#app [data-a=openChat]', '.setting-group'), t: 'Contacto', p: '¿Tienes una duda? Escríbenos por el chat y te contestamos en la propia app, o mándanos un correo.' },
  { ch: 4, tab: 3, el: () => rcCardWith('#app [data-a=shareApp]', '.setting-group'), t: 'Compartir App', p: '¿Se la recomiendas a alguien? Mándale el enlace o enséñale el código QR: lo escanea con su cámara y llega a la página para crear su cuenta.' },
  /* Ajustes */
  { ch: 5, tab: -1, page: 'settings', el: () => rcQ('#sh .setting-group'), t: 'Tu cuenta', p: 'Ajustes se abre con la rueda de arriba, en Perfil. Aquí están tu usuario, tu correo y tu contraseña, y la sincronización: tus datos se guardan en el móvil y en tu cuenta.' },
  { ch: 5, tab: -1, page: 'settings', el: () => rcCardWith('#sh [data-a=openSettingsPage][data-v=tema]', '.setting-group'), t: 'Estilo, color e idioma', p: 'Elige el estilo, Cristal o Clásico, tu color de acento y el idioma.' },
  { ch: 5, tab: -1, page: 'settings', el: () => rcCardWith('#sh [data-a=openMyReports]', '.setting-group'), t: 'Soporte', p: '¿Algo falla o se te ocurre una mejora? Cuéntanoslo en «Fallos y sugerencias» y te contestamos ahí mismo.' },
  { ch: 5, tab: -1, page: 'settings', el: () => rcCardWith('#sh [data-a=openBackup]', '.setting-group'), t: 'Tus datos', p: 'Guarda una copia de seguridad cuando quieras, y recupérala si cambias de móvil. También puedes exportar tus datos en CSV.' },
  { ch: 5, tab: -1, page: 'settings', el: () => rcQ('#sh [data-a=tourReplay]'), t: 'Vuelve a verlo', p: 'Este recorrido está aquí, en Ajustes, siempre que quieras verlo otra vez.' }
];
/* las páginas que abre el recorrido, con las acciones de siempre */
export const RC_PAGES = {
  overview: { open: () => A.openOverview(), close: () => A.overviewBack() },
  programs: { open: () => A.openPrograms(), close: () => A.closeSheet() },
  settings: { open: () => A.openSettings(), close: () => A.closeSheet() }
};
