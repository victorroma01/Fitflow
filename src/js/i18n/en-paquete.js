/* ═══ i18n/en-paquete ═══
   Inglés (de Estados Unidos): la cinta «Versión de prueba» (system/paquete). Cada clave es la frase en español tal como la busca la app
   (core/i18n: el texto fijo de una plantilla html, con {0}, {1}… donde van sus valores; un say`…`; o un texto suelto) y su valor, la frase
   en inglés. tools/i18n.js saca las claves del código y comprueba que no falta ni sobra ninguna.
*/
import { addEnglish } from '../core/i18n.js';
addEnglish({
  "Versión de prueba": "Test version",
  "Versión de prueba: diagnóstico de Supabase": "Test version: Supabase diagnostics",
  "Versión nueva · recargar": "New version · reload",
  "Recargando…": "Reloading…",
  "Espera a que termine la prueba en marcha": "Wait for the running test to finish"
});
