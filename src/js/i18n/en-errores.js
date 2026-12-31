/* ═══ i18n/en-errores ═══
   Inglés (de Estados Unidos): enviar los fallos de la app (system/errores, versión de pruebas). Cada clave es la frase en español tal como la
   busca la app (core/i18n: el texto fijo de una plantilla html, con {0}, {1}… donde van sus valores; un say`…`; o un texto suelto) y su valor, la
   frase en inglés. tools/i18n.js saca las claves del código y comprueba que no falta ni sobra ninguna.
*/
import { addEnglish } from '../core/i18n.js';
addEnglish({
  "¿Nos avisas de los fallos?": "Will you let us know when something fails?",
  "Algo ha fallado en la app. Si quieres, puede avisarnos sola para que lo arreglemos: qué ha fallado, en qué parte, la versión y el tipo de móvil. Nunca tu usuario, tus registros ni nada que hayas escrito. Puedes cambiarlo en Ajustes → Soporte.": "Something failed in the app. If you want, it can let us know by itself so we can fix it: what failed, where, the version, and the type of phone. Never your username, your records, or anything you've written. You can change this in Settings → Support.",
  "No enviar": "Don't send",
  "Gracias. La app nos avisará si algo falla": "Thanks. The app will let us know if something fails",
  "La app no enviará los fallos": "The app won't send errors",
  "Enviar los fallos de la app": "Send app errors",
  "Qué ha fallado, la versión y el tipo de móvil. Nunca tu usuario ni tus registros.": "What failed, the version, and the type of phone. Never your username or your records."
});
