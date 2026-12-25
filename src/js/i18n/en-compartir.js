/* ═══ i18n/en-compartir ═══
   Inglés (de Estados Unidos): Compartir App, en Perfil, de la versión de pruebas (system/compartir). Cada clave es la frase en español tal como la
   busca la app (core/i18n: el texto fijo de una plantilla html, con {0}, {1}… donde van sus valores; un say`…`; o un texto suelto) y su
   valor, la frase en inglés. tools/i18n.js saca las claves del código y comprueba que no falta ni sobra ninguna.
*/
import { addEnglish } from '../core/i18n.js';
addEnglish({
  "Compartir App": "Share the App",
  "Compartir enlace": "Share link",
  "Por WhatsApp, Mensajes, correo…": "By WhatsApp, Messages, email…",
  "Código QR": "QR code",
  "Para escanearlo con otro móvil": "To scan with another phone",
  "Código QR con la dirección {0}": "QR code with the address {0}",
  "Que la otra persona abra la cámara de su móvil y apunte aquí. Llegará a la página para entrar o crear su cuenta.": "Have the other person open their phone's camera and point it here. They'll get to the page to sign in or create their account.",
  "Enlace copiado": "Link copied"
});
