/* ═══ i18n/en-cristal ═══
   Inglés (de Estados Unidos): Ajustes → Estilo, en la versión de pruebas (profile/cristal). Cada clave es la frase en español tal como la
   busca la app (core/i18n: el texto fijo de una plantilla html, con {0}, {1}… donde van sus valores; un say`…`; o un texto suelto) y su
   valor, la frase en inglés. tools/i18n.js saca las claves del código y comprueba que no falta ni sobra ninguna.
*/
import { addEnglish } from '../core/i18n.js';
addEnglish({
  "Con la barra de cristal": "With a glass tab bar",
  "Se ve bien lo que pasa por debajo de la barra.": "You can clearly see what passes under the bar.",
  "Se intuye lo que pasa por debajo de la barra.": "You get a hint of what passes under the bar.",
  "La barra va casi opaca.": "The bar is almost opaque.",
  "{0} Lo demás va liso, para que la app vaya más fluida.": "{0} Everything else is solid, to keep the app smooth."
});
