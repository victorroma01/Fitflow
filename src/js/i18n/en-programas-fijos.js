/* ═══ i18n/en-programas-fijos ═══
   Inglés (de Estados Unidos): programas-fijos, los programas predefinidos fijos de la versión de pruebas (programs/fijos). Cada
   clave es la frase en español tal como la busca la app (core/i18n: el texto fijo de una plantilla html, con {0}, {1}… donde
   van sus valores; un say`…`; o un texto suelto) y su valor, la frase en inglés. tools/i18n.js saca las claves del código y
   comprueba que no falta ni sobra ninguna.
*/
import { addEnglish } from '../core/i18n.js';
addEnglish({
  "En los programas predefinidos solo se cambian unos ejercicios por otros, su orden y el de los días de esta semana": "In preset programs you can only swap exercises, change their order and reorder this week's days",
  "¿Pasar a día de descanso?": "Make it a rest day?",
  "«{0}» es el último ejercicio de este día. Si lo quitas, el día pasará a ser de descanso.": "“{0}” is the last exercise of this day. If you remove it, the day will become a rest day.",
  "Es un programa predefinido: puedes cambiar un ejercicio por otro con «Cambiar» y moverlo manteniéndolo pulsado y arrastrándolo. Para mover los días de esta semana, abre el menú y toca «Ordenar esta semana».": "This is a preset program: you can swap an exercise for another with “Change” and move it by pressing and holding it, then dragging it. To move this week's days, open the menu and tap “Reorder this week”.",
  "Ordenar esta semana": "Reorder this week",
  "Hecho ✓": "Done ✓",
  "Semana {0}. El cambio vale solo para esta semana: la siguiente vuelve al orden del programa.": "Week {0}. The change applies to this week only: next week goes back to the program's order.",
  "Los días ya hechos no se mueven.": "Days already done don't move.",
  "Volver al orden del programa": "Back to the program's order",
  "Orden de esta semana guardado": "This week's order saved"
});
