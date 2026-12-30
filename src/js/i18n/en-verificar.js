/* ═══ i18n/en-verificar ═══
   Inglés (de Estados Unidos): verificar. Cada clave es la frase en español tal como la busca la app (core/i18n:
   el texto fijo de una plantilla html, con {0}, {1}… donde van sus valores; un say`…`; o un texto suelto) y su valor, la
   frase en inglés. tools/i18n.js saca las claves del código y comprueba que no falta ni sobra ninguna.
*/
import { addEnglish } from '../core/i18n.js';
addEnglish({
  "Hemos revisado {0} productos que corregiste": "We've reviewed {0} products you corrected",
  "Verificado: «{0}» ya sale así para todos": "Verified: “{0}” now shows this way for everyone",
  "Hemos revisado «{0}» y no lo hemos podido verificar": "We've reviewed “{0}” and couldn't verify it",
  "{0} por revisar": "{0} to review",
  "Ninguno por revisar": "None to review",
  "Ya verificado: piden revisarlo": "Already verified: a review was requested",
  "Cambia un valor": "One value changes",
  "Cambian {0} valores": "{0} values change",
  "{0} usuarios": "{0} users",
  "Mirar bien": "Look closely",
  "Productos por revisar": "Products to review",
  "No hay nada por revisar.": "There's nothing to review.",
  "Quién lo propone": "Who is proposing it",
  "Ahora: {0}": "Now: {0}",
  "Librería: {0}": "Library: {0}",
  "Ver su etiqueta en Open Food Facts": "See its label on Open Food Facts",
  "Compáralo con la etiqueta y cambia lo que haga falta: así saldrá para todos.": "Compare it with the label and change whatever is needed: this is how it will show for everyone.",
  "Verificar": "Verify",
  "Lo que propone {0}": "What {0} proposes",
  "Lo que está verificado": "What is verified",
  "Lo que dice la Librería": "What the Library says",
  "Algún valor cambia mucho: compruébalo bien.": "Some value changes a lot: check it carefully.",
  "Qué le decimos (opcional)": "What we tell them (optional)",
  "Rechazar y avisar": "Reject and notify",
  "Rechazar": "Reject",
  "Quitar la verificación": "Remove the verification",
  "Sin conexión: prueba otra vez": "Offline: try again",
  "No se ha podido guardar: prueba otra vez": "It couldn't be saved: try again",
  "producto por revisar": "product to review",
  "productos por revisar": "products to review",
  "Rechazado: se lo diremos": "Rejected: we'll let them know",
  "Verificar el producto": "Verify the product",
  "Saldrá con estos valores para todos, y los usuarios ya no podrán cambiarlos.": "It will show with these values for everyone, and users will no longer be able to change them.",
  "Verificado: ya sale así para todos": "Verified: it now shows this way for everyone",
  "Volverá a salir con los valores de la Librería, y los usuarios podrán corregirlo.": "It will show the Library's values again, and users will be able to correct it.",
  "Ya no está verificado": "It's no longer verified",
});
