/* ═══ nutrition/verificar/verificados ═══
   Versión de pruebas: los productos de la Librería que ha verificado la administración, para todos. Lo cuenta su README.md.
   Van en un solo documento de Firestore (foodVerified/index), que lee cualquier cuenta y solo escribe la administración: { p: { <código sin los ceros de
   delante>: su línea }, m: cuándo cambió }. La línea de cada uno, separada por comas: los ocho valores de label.packLabel, 1 si son por 100 g o 2 si son por
   100 ml, y cuándo se verificó. Va en texto y no en una lista porque Firestore indexa cada elemento de una lista, y con unos tres mil productos ya no
   cabrían los índices del documento; en texto caben nueve mil (firestore.rules).
   Traerlo es una lectura, tenga los que tenga, y se guarda en el móvil: también valen sin conexión.
   Define: VER_KEY, VER_EVERY, VER_DOC, LINE_RE, codeKey, readKept, verIndex, verAsking, verifiedOf, withVerified, keepIndex, refreshVerified, verifyWrites
*/
import { logError } from '../../core/errors.js';
import { Store } from '../../core/store.js';
import { getDoc, setWrite } from '../../cloud/firestore.js';
import { account } from '../../cloud/session.js';
import { applyVerified } from '../v5/label.js';
const VER_KEY = 'ffverif';
/* cada cuánto se vuelve a pedir, como mucho */
const VER_EVERY = 6 * 36e5;
const VER_DOC = 'foodVerified/index';
/* la línea de un producto verificado */
const LINE_RE = /^(-1|\d{1,5})(,(-1|\d{1,5})){7},[12],\d{1,14}$/;
/** El código de un producto sin los ceros de delante: el mismo número con más o menos ceros es el mismo producto. @param {any} code */
export const codeKey = code => String(code == null ? '' : code).replace(/^0+(?=\d)/, '');
/** Lo guardado en este móvil. @returns {{ at: number, p: Record<string, string> }} */
const readKept = () => {
  try {
    const o = JSON.parse(Store.get(VER_KEY) || 'null');
    if (o && o.p && typeof o.p == 'object')
      return { at: +o.at || 0, p: o.p };
  }
  catch (e) {
    logError('verificados: leer lo guardado', e);
  }
  return { at: 0, p: {} };
};
let verIndex = readKept();
/** @type {Promise<boolean> | null} */
let verAsking = null;
/** Lo verificado de ese producto ([los ocho valores, la referencia, cuándo]), o null. @param {any} code @returns {number[] | null} */
export const verifiedOf = code => {
  const k = codeKey(code);
  const line = Object.prototype.hasOwnProperty.call(verIndex.p, k) ? verIndex.p[k] : '';
  return typeof line == 'string' && LINE_RE.test(line) ? line.split(',').map(Number) : null;
};
/** La ficha, con lo verificado si lo está; si no, null. @param {any} f */
export const withVerified = f => {
  const r = f && verifiedOf(f.scanned);
  return r ? applyVerified(f, r) : null;
};
/* lo que hay ahora, también guardado en el móvil */
const keepIndex = (/** @type {{ at: number, p: Record<string, string> }} */ x) => {
  verIndex = x;
  Store.set(VER_KEY, JSON.stringify(x), 1);
};
/** Trae los verificados si hace falta (`now`: ahora mismo) y dice si han cambiado. Sin sesión o sin conexión, se queda con los que hay.
    @param {any} [now] @returns {Promise<boolean>} */
export const refreshVerified = now => {
  if (verAsking)
    return verAsking;
  if (!account || !now && Date.now() - verIndex.at < VER_EVERY)
    return Promise.resolve(false);
  const go = async () => {
    try {
      const d = await getDoc(VER_DOC);
      const p = d && d.data.p && typeof d.data.p == 'object' ? d.data.p : {};
      const changed = JSON.stringify(p) != JSON.stringify(verIndex.p);
      keepIndex({ at: Date.now(), p });
      return changed;
    }
    catch (e) {
      if (e.code != 'NETWORK')
        logError('verificados: traerlos', e);
      return false;
    }
  };
  verAsking = go().finally(() => {
    verAsking = null;
  });
  return verAsking;
};
/** Para la administración: lo que hay que escribir para verificar un producto con `rec` (como lo da verifiedOf) o, con null, para que deje de estarlo. Solo
    cambia él: así dos personas pueden verificar a la vez. `done()`: cuando ya está escrito, para que se vea aquí. @param {any} code
    @param {number[] | null} rec */
export const verifyWrites = (code, rec) => {
  const k = codeKey(code);
  const line = rec ? { [k]: rec.join(',') } : {};
  return {
    writes: [setWrite(VER_DOC, { p: line, m: Date.now() }, undefined, ['p.`' + k + '`', 'm'])],
    done: () => {
      const p = { ...verIndex.p };
      delete p[k];
      keepIndex({ ...verIndex, p: { ...p, ...line } });
    }
  };
};
