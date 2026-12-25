/* ═══ system/arreglos/toques ═══
   Solo en la versión de pruebas (pruebas/arreglos.js; README.md). Dos toques seguidos en un botón que tarda en contestar (con mala
   conexión, varios segundos) lo hacían dos veces: «Enviar» mandaba el mismo aviso dos veces, y «Cambiar contraseña» volvía a
   empezar y podía decir que la de antes no era correcta, cuando ya se había cambiado. Las demás acciones que tardan ya lo miran
   ellas mismas.
   Define: oneAtATime
*/
import { A } from '../../core/registry.js';
import '../report.js';
import '../../account/account.js';
/** Que la acción `name` no empiece otra vez mientras la anterior no ha acabado. @param {string} name */
const oneAtATime = name => {
  const f = A[name];
  /** @type {Promise<any> | null} */
  let going = null;
  A[name] = (/** @type {any[]} */ ...a) => going || (going = Promise.resolve(f(...a)).finally(() => {
    going = null;
  }));
};
oneAtATime('reportSend');
oneAtATime('accountChangePassword');
