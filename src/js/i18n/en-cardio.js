/* ═══ i18n/en-cardio ═══
   Inglés (de Estados Unidos): Registrar cardio, de la versión de pruebas (workout/cardio). Cada clave es la frase en español tal como la busca la app
   (core/i18n: el texto fijo de una plantilla html, con {0}, {1}… donde van sus valores; un say`…`; o un texto suelto) y su valor, la frase en inglés.
   tools/i18n.js saca las claves del código y comprueba que no falta ni sobra ninguna. Lo que la app ya decía está en los demás.
*/
import { addEnglish } from '../core/i18n.js';
addEnglish({
  "Escaleras": "Stairs",
  "Horas": "Hours",
  "Distancia": "Distance",
  "Opcional": "Optional",
  "km": "km",
  "Otro día": "Other",
  "Toca una para apuntarla otra vez.": "Tap one to log it again.",
  "Revisa la distancia: como mucho, 1000 km": "Check the distance: 1,000 km at most"
});
