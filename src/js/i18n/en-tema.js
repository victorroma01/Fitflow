/* ═══ i18n/en-tema ═══
   Inglés (de Estados Unidos): tema. Cada clave es la frase en español tal como la busca la app (core/i18n: el texto fijo de
   una plantilla html, con {0}, {1}… donde van sus valores; un say`…`; o un texto suelto) y su valor, la frase en inglés.
   tools/i18n.js saca las claves del código y comprueba que no falta ni sobra ninguna.
*/
import { addEnglish } from '../core/i18n.js';
addEnglish({
  "Con «Personalizado» eliges cualquier color: la app ajusta sus tonos para que todo se lea bien sobre el fondo oscuro.": "With “Custom” you can pick any color: the app adjusts its shades so everything stays readable on the dark background."
});
