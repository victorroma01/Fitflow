/* ═══ cloud/appcheck-guardado ═══
   El token de App Check, guardado en el móvil mientras vale (solo en la versión de pruebas: lo importa pruebas/appcheck.js).
   La app publicada lo pide en cada apertura: carga reCAPTCHA (otro servidor, y bastante código), que da un token, y App Check lo
   cambia por el suyo. Ese token vale una hora, así que al volver a abrir la app poco después se puede usar el que ya se tenía,
   como hace la biblioteca oficial de Firebase: la sincronización empieza antes y se gastan menos de las evaluaciones de
   reCAPTCHA, que tienen un cupo al mes.
   · No es la sesión ni sirve para entrar: solo dice que la petición sale de la app. No lleva nada de la cuenta ni del móvil.
   · Si Firebase rechaza el guardado (el reloj del móvil cambió, o en la consola se cambió la app de App Check), se borra, se pide
     otro y la petición se repite una vez: quien usa la app no nota nada.
   Los dos parches de cloud/appcheck y el de cloud/net (pruebas/parches/14-appcheck.json) llaman a lo que se deja aquí en ffPruebas. Más, en
   README.md.
   Define: checkHooks, CHECK_KEY, fromDevice, refused, forget, readSaved
*/
import { Store } from '../../core/store.js';
import { appCheckToken } from '../appcheck.js';
import { APP_CHECK } from '../config.js';
/** @type {any} */
const checkHooks = /** @type {any} */ (globalThis).ffPruebas || ( /** @type {any} */(globalThis).ffPruebas = {});
/** Dónde se guarda (core/store). Es del móvil, no de la cuenta: ni se sincroniza ni entra en la copia de seguridad. */
const CHECK_KEY = 'ffac';
/** El token que esta apertura ha leído del móvil, y si Firebase lo ha rechazado. */
let fromDevice = '';
let refused = false;
const forget = () => {
  try {
    Store.del(CHECK_KEY, 1);
  }
  catch (e) {
    /* sin acceso al almacenamiento: tampoco se habrá guardado nada */
  }
};
/** Lo guardado: { t: el token, x: cuándo caduca, s: cuándo se guardó (ms), a: la app de App Check para la que se dio }. null si
    no hay, no se entiende, es de otra app, ha caducado o el reloj del móvil se ha atrasado desde entonces (no se puede saber lo que
    le queda). */
const readSaved = () => {
  try {
    const now = Date.now();
    const c = JSON.parse(Store.get(CHECK_KEY) || 'null');
    return c && typeof c.t == 'string' && c.t && c.x > now && c.s <= now && c.a == APP_CHECK.appId ? c : null;
  }
  catch (e) {
    return null;
  }
};
/** Guarda uno nuevo (cloud/appcheck, freshToken). @param {string} t @param {number} x */
checkHooks.checkSave = (t, x) => {
  try {
    Store.set(CHECK_KEY, JSON.stringify({ t, x, s: Date.now(), a: APP_CHECK.appId }), 1);
  }
  catch (e) {
    /* sin sitio en el móvil: se pedirá otro en la próxima apertura, como siempre */
  }
};
/** Con qué token se sigue, si no es con el que hay en memoria (cloud/appcheck, appCheckToken): el guardado, en la primera petición
    de esta apertura; ninguno, si Firebase ha rechazado ese; y null si no cambia nada. @param {string} now el que hay en memoria */
checkHooks.checkKept = now => {
  if (now)
    return refused && now === fromDevice ? { t: '', x: 0 } : null;
  if (fromDevice || refused)
    return null;
  const c = readSaved();
  if (!c) {
    forget();
    return null;
  }
  fromDevice = c.t;
  return c;
};
/** Firebase ha rechazado una petición (401 o 403) que llevaba el token `t`: si era el guardado, el nuevo con el que repetirla
    (cloud/net, fetchJson); si no, '' (el rechazo es por otra cosa, o el token estaba recién pedido). @param {string} t */
checkHooks.checkAgain = async (t) => {
  if (!fromDevice || t !== fromDevice)
    return '';
  if (!refused) {
    refused = true;
    forget();
  }
  const n = await appCheckToken();
  return n && n !== t ? n : '';
};
