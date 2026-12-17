/* ═══ i18n/en-nombres ═══
   Inglés (de Estados Unidos): nombres. Cada clave es la frase en español tal como la busca la app (core/i18n: el texto fijo de
   una plantilla html, con {0}, {1}… donde van sus valores; un say`…`; o un texto suelto) y su valor, la frase en inglés.
   tools/i18n.js saca las claves del código y comprueba que no falta ni sobra ninguna.
*/
import { addEnglish } from '../core/i18n.js';
addEnglish({
  "Cruce de poleas medio": "Cable crossover",
  "Flexiones inclinadas": "Incline push-ups",
  "Flexiones declinadas": "Decline push-ups",
  "Press banca con barra": "Barbell bench press",
  "Press inclinado con barra": "Incline barbell press",
  "Press banca con mancuernas": "Dumbbell bench press",
  "Press inclinado con mancuernas": "Incline dumbbell press",
  "Aperturas con mancuernas": "Dumbbell flyes",
  "Remo con mancuerna": "Dumbbell row",
  "Sube las poleas a la altura de los hombros y junta las manos delante del esternón: aprieta un segundo antes de volver.": "Set the pulleys at shoulder height and bring your hands together in front of your breastbone: squeeze for a second before going back.",
  "Con las poleas a la altura de los hombros, coge un agarre en cada mano y da un paso al frente con una pierna adelantada. Desde los brazos abiertos en cruz, con los codos algo flexionados, ciérralos en arco hasta que las manos se toquen delante del pecho, a su misma altura, y ábrelos despacio hasta notar el estiramiento.": "With the pulleys at shoulder height, grab a handle in each hand and step forward with one leg ahead. From your arms spread wide, with your elbows slightly bent, close them in an arc until your hands touch in front of your chest, at the same height, and open them slowly until you feel the stretch."
});
