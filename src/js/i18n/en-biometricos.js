/* ═══ i18n/en-biometricos ═══
   Inglés (de Estados Unidos): Datos biométricos de la versión de pruebas (profile/biometricos). Cada clave es la frase en
   español tal como la busca la app (core/i18n: el texto fijo de una plantilla html, con {0}, {1}… donde van sus valores; un
   say`…`; o un texto suelto) y su valor, la frase en inglés. tools/i18n.js saca las claves del código y comprueba que no falta
   ni sobra ninguna.
*/
import { addEnglish } from '../core/i18n.js';
addEnglish({
  "{0} años": "{0} years",
  "Edad, altura, peso, actividad, objetivo y medidas": "Age, height, weight, activity, goal, and measurements",
  "Rellena edad, altura y peso para calcular tu gasto diario.": "Fill in your age, height, and weight to calculate your daily expenditure.",
  "Gasto diario estimado": "Estimated daily expenditure",
  "Metabolismo basal": "Basal metabolic rate",
  "Con la fórmula Mifflin-St Jeor y tu actividad diaria.": "Using the Mifflin-St Jeor formula and your daily activity.",
  "La última, el {0}": "Latest: {0}"
});
