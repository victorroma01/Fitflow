/* ═══ system/nombre ═══
   Solo en la versión de pruebas (pruebas/nombre.js; README.md), pedido por el propietario el 24-12-2026: la app se llama ahora
   «STRATAFIT Training & Nutrition». El nombre completo va donde la app se presenta o habla en su nombre: los textos legales, la bienvenida,
   la cuenta y lo que se comparte. El logo, donde sale la versión, lo que se lee debajo del icono y las frases sueltas siguen con «StrataFit»,
   que es su abreviatura.
   Los textos legales, enteros, en los parches (pruebas/parches/17-nombre.json); los demás, aquí: los parches los piden con nameText.
   Define: nameHooks, APP_NAME, NAME_TEXTS
*/
import '../../i18n/en-nombre.js';
const nameHooks = globalThis.ffPruebas || (globalThis.ffPruebas = {});
const APP_NAME = 'STRATAFIT Training & Nutrition';
/** Los textos con el nombre, por la clave con que los pide cada parche.
    @type {Record<string, string>} */
const NAME_TEXTS = {
  /* al entrar por primera vez (system/welcome) */
  welcome: 'Te damos la bienvenida a STRATAFIT Training & Nutrition',
  /* Privacidad (profile/legal) */
  privacy: 'Así protegemos tu información en STRATAFIT Training & Nutrition.',
  /* la pantalla de la aceptación (account/login) */
  withdrawn: 'Has retirado tu consentimiento y tus registros se han borrado. Para volver a usar STRATAFIT Training & Nutrition con esta cuenta tienes que darlo de nuevo.',
  /* la misma */
  pending: 'Para seguir usando STRATAFIT Training & Nutrition con tu cuenta, acepta las condiciones y da tu consentimiento para tratar los datos de salud. Hasta entonces, la app no usa ni sincroniza tus datos.',
  /* al retirar el consentimiento (account/privacy) */
  withdraw: 'STRATAFIT Training & Nutrition dejará de tratar tus datos de salud. Como no puede funcionar sin ellos, se borrarán de este dispositivo y de tu cuenta tus programas, entrenos, comidas, medidas y peso, con la foto y la copia de seguridad de la nube. Tu usuario se mantiene y podrás volver a darlo cuando quieras. No se puede deshacer.',
  /* al eliminar la cuenta (account/privacy) */
  deleted: 'Tu cuenta y todos sus datos se han borrado. Gracias por haber usado STRATAFIT Training & Nutrition.',
  /* la imagen para compartir un entreno (extras/summary) */
  summary: 'Registrado con STRATAFIT Training & Nutrition',
  /* al compartir un programa (programs/share) */
  program: 'Programa de STRATAFIT Training & Nutrition',
  /* el recordatorio de pesaje (dashboard/reminder) */
  weigh: 'Toca pesarse: registra tu peso en STRATAFIT Training & Nutrition.'
};
/** El nombre completo: el del PDF del análisis mensual y el de la app instalada. */
nameHooks.appName = APP_NAME;
/** El texto `key`, con el nombre completo. @param {string} key */
nameHooks.nameText = key => NAME_TEXTS[key];
