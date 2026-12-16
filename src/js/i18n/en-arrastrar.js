/* ═══ i18n/en-arrastrar ═══
   Inglés (de Estados Unidos): arrastrar, mover días y ejercicios manteniéndolos pulsados y arrastrándolos, de la versión de
   pruebas (programs/arrastrar). Cada clave es la frase en español tal como la busca la app (core/i18n: el texto fijo de una
   plantilla html, con {0}, {1}… donde van sus valores; un say`…`; o un texto suelto) y su valor, la frase en inglés.
   tools/i18n.js saca las claves del código y comprueba que no falta ni sobra ninguna.
*/
import { addEnglish } from '../core/i18n.js';
addEnglish({
  "Mover {0}": "Move {0}",
  "Mantén pulsado un ejercicio y arrástralo para cambiar el orden.": "Press and hold an exercise, then drag it to change the order.",
  "Alterno grupos musculares para que descanses cada zona. Mantén pulsado un día y arrástralo para cambiar el orden.": "I alternate muscle groups so each area gets rest. Press and hold a day, then drag it to change the order.",
  "Mantén pulsado un día o un descanso y arrástralo para moverlo.": "Press and hold a day or a rest day, then drag it to move it."
});
