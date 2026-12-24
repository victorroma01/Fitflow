/* ═══ i18n/en-logros ═══
   Inglés (de Estados Unidos): los logros de la versión de pruebas (extras/logros), con los exclusivos de los días señalados. Cada clave es
   la frase en español tal como la busca la app (core/i18n: el texto fijo de una plantilla html, con {0}, {1}… donde van sus valores;
   un say`…`; o un texto suelto) y su valor, la frase en inglés. tools/i18n.js saca las claves del código y comprueba que no falta ni
   sobra ninguna.
*/
import { addEnglish } from '../core/i18n.js';
addEnglish({
  "Ver todos": "See all",
  "1 medalla": "1 medal",
  "{0} medallas": "{0} medals",
  "En {0} días": "In {0} days",
  "Entrena hoy y te llevas su medalla": "Work out today and its medal is yours",
  "Entrena mañana y te llevas su medalla": "Work out tomorrow and its medal is yours",
  "El más cercano: {0}, {1}": "Closest: {0}, {1}",
  "1 exclusivo": "1 exclusive",
  "{0} exclusivos": "{0} exclusive",
  "Exclusivos": "Exclusive",
  "{0} Solo se consigue ese día.": "{0} You can only earn it that day.",
  "Uno por cada día señalado. Solo se consiguen entrenando ese día, y cada año hay una medalla nueva.": "One for each special day. You can only earn them by working out that day, and there's a new medal every year.",
  "Conseguido el {0}": "Earned on {0}",
  "Año Nuevo": "New Year's Day",
  "Entrena el primer día del año.": "Work out on the first day of the year.",
  "Reyes": "Three Kings' Day",
  "Entrena el día de Reyes.": "Work out on Three Kings' Day.",
  "San Valentín": "Valentine's Day",
  "Entrena el día de San Valentín.": "Work out on Valentine's Day.",
  "Día bisiesto": "Leap Day",
  "Entrena el 29 de febrero, que solo llega cada cuatro años.": "Work out on February 29, which only comes around every four years.",
  "Primavera": "First Day of Spring",
  "Entrena el 20 de marzo, cuando empieza la primavera.": "Work out on March 20, when spring begins.",
  "Día del Deporte": "Day of Sport",
  "Entrena el Día Internacional del Deporte.": "Work out on the International Day of Sport.",
  "Día del Trabajo": "Workers' Day",
  "Entrena el Día del Trabajo.": "Work out on Workers' Day.",
  "San Juan": "Midsummer",
  "Entrena el día de San Juan.": "Work out on Midsummer Day, June 24.",
  "Pleno verano": "High Summer",
  "Entrena el 15 de agosto, en pleno verano.": "Work out on August 15, in high summer.",
  "Halloween": "Halloween",
  "Entrena el día de Halloween.": "Work out on Halloween.",
  "Nochebuena": "Christmas Eve",
  "Entrena el día de Nochebuena.": "Work out on Christmas Eve.",
  "Navidad": "Christmas",
  "Entrena el día de Navidad.": "Work out on Christmas Day.",
  "Nochevieja": "New Year's Eve",
  "Entrena el último día del año.": "Work out on the last day of the year.",
  "Tu aniversario": "Your Anniversary",
  "Entrena el mismo día del año en que hiciste tu primer entreno.": "Work out on the same date as your very first workout."
});
