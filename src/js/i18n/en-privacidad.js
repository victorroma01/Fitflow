/* ═══ i18n/en-privacidad ═══
   Inglés (de Estados Unidos): la protección de datos de la versión de pruebas (account/privacidad). Cada clave es la frase en
   español tal como la busca la app (core/i18n: el texto fijo de una plantilla html, con {0}, {1}… donde van sus valores; un
   say`…`; o un texto suelto) y su valor, la frase en inglés. tools/i18n.js saca las claves del código y comprueba que no falta
   ni sobra ninguna. Los textos legales en inglés van en i18n/en-legal (con sus parches, pruebas/parches/07-privacidad.json).
*/
import { addEnglish } from '../core/i18n.js';
addEnglish({
  "Doy mi consentimiento explícito para que STRATAFIT Training & Nutrition trate mis datos de salud (entrenamientos, alimentación, peso, medidas y lo que se calcula con ellos) solo para mi seguimiento, según el": "I give my explicit consent for STRATAFIT Training & Nutrition to process my health data (workouts, nutrition, weight, measurements, and what is calculated from them) only for my own tracking, as described in the",
  ". Puedo retirarlo cuando quiera.": ". I can withdraw it at any time.",
  "Hemos ampliado el consentimiento para tratar tus datos de salud: ahora detalla qué datos son, para qué los usamos y para qué no. Léelo y, si estás de acuerdo, vuelve a marcar las casillas. Hasta entonces, la app no usa ni sincroniza tus datos.": "We have expanded the consent to process your health data: it now details what data it covers, what we use it for, and what we do not. Read it and, if you agree, check the boxes again. Until then, the app does not use or sync your data.",
  "Tengo 18 años o más y acepto las": "I am 18 or older and I accept the",
  "Para seguir, marca que tienes 18 años o más y que aceptas las condiciones de uso.": "To continue, check the box saying that you are 18 or older and that you accept the terms of use.",
  "Hemos actualizado las condiciones de uso, que ahora piden 18 años o más, y ampliado el consentimiento para tratar tus datos de salud, que ahora detalla qué datos son, para qué los usamos y para qué no. Léelos y, si estás de acuerdo, vuelve a marcar las casillas. Hasta entonces, la app no usa ni sincroniza tus datos.": "We have updated the terms of use, which now require you to be 18 or older, and expanded the consent to process your health data, which now details what data it covers, what we use it for, and what we do not. Read them and, if you agree, check the boxes again. Until then, the app does not use or sync your data.",
  "Hemos actualizado las condiciones de uso: ahora STRATAFIT Training & Nutrition es para personas de 18 años o más. Léelas y, si estás de acuerdo, vuelve a marcar las casillas. Hasta entonces, la app no usa ni sincroniza tus datos.": "We have updated the terms of use: STRATAFIT Training & Nutrition is now for people aged 18 or older. Read them and, if you agree, check the boxes again. Until then, the app does not use or sync your data."
});
