/* ═══ i18n/en-cuentas ═══
   Inglés (de Estados Unidos): cuántas cuentas hay, en Administración (account/cuentas, versión de pruebas). Cada clave es la frase en español tal
   como la busca la app (core/i18n: el texto fijo de una plantilla html, con {0}, {1}… donde van sus valores; un say`…`; o un texto suelto) y su
   valor, la frase en inglés. tools/i18n.js saca las claves del código y comprueba que no falta ni sobra ninguna.
*/
import { addEnglish } from '../core/i18n.js';
addEnglish({
  "Hombres y mujeres": "Men and women",
  "Hombres": "Men",
  "Mujeres": "Women",
  "Sistema del móvil": "Phone system",
  "Otro o sin dato": "Other or no data"
});
