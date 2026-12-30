/* ═══ i18n/en-contacto ═══
   Inglés (de Estados Unidos): Contacto, en Perfil, y el chat con la administración de la versión de pruebas (system/contacto). Cada clave es la
   frase en español tal como la busca la app (core/i18n: el texto fijo de una plantilla html, con {0}, {1}… donde van sus valores; un
   say`…`; o un texto suelto) y su valor, la frase en inglés. tools/i18n.js saca las claves del código y comprueba que no falta
   ni sobra ninguna.
*/
import { addEnglish } from '../core/i18n.js';
addEnglish({
  "Contacto": "Contact",
  "Chat": "Chat",
  "Escríbenos y te contestamos aquí": "Write to us and we'll reply here",
  "Mensaje nuevo": "New message",
  "Sin enviar: saldrá al volver la red": "Not sent: it will go out when you're back online",
  "Habla con el equipo de soporte de StrataFit": "Talk to the StrataFit support team",
  "Escríbenos y te contestamos aquí.": "Write to us and we'll reply here.",
  "Ahora no se puede ver si ya tienes un chat. Puedes escribir igual: el mensaje saldrá al volver la red.": "Right now we can't tell whether you already have a chat. You can still write: the message will go out when you're back online.",
  "Iniciar Chat": "Start Chat",
  "Correo electrónico": "Email",
  "Copiar la dirección de correo": "Copy the email address",
  "Consulta sobre StrataFit": "Question about StrataFit",
  "Dirección copiada": "Address copied",
  "Tienes un mensaje nuevo: está en Perfil → Chat": "You have a new message: it's in Profile → Chat",
  "Hay mensajes por leer: están en Perfil → Administración": "There are unread messages: they're in Profile → Administration",
  "mensaje por leer": "unread message",
  "mensajes por leer": "unread messages",
  "Mensajes": "Messages",
  "{0} por leer": "{0} unread",
  "Ninguno por leer": "None unread",
  "Por contestar": "To answer",
  "Nadie ha escrito todavía.": "No one has written yet.",
  "¡Hola! Cuéntanos tu duda, un problema o una idea. Te contestamos aquí, y en Perfil verás cuándo hay un mensaje nuevo.": "Hi! Tell us your question, a problem or an idea. We'll reply here, and in Profile you'll see when there's a new message.",
  "Solo lo leéis tú y la administración de la app. Nunca te pediremos la contraseña.": "Only you and the app's admin can read this. We'll never ask for your password.",
  "Ver los mensajes anteriores": "See earlier messages",
  "No se han podido cargar los mensajes.": "The messages couldn't be loaded.",
  "El usuario ha borrado la conversación.": "The user has deleted the conversation.",
  "El usuario ha borrado la conversación": "The user has deleted the conversation",
  "Tú:": "You:",
  "StrataFit:": "StrataFit:",
  "Enviado": "Sent",
  "Visto": "Seen",
  "Sin conexión: se enviará al volver la red.": "Offline: it will be sent when you're back online.",
  "Aún no ha salido ({0}).": "Not sent yet ({0}).",
  "No se ha podido enviar ({0})": "Couldn't send it ({0})",
  "Escribe un mensaje": "Write a message",
  "No queda sitio en el móvil para guardar el mensaje": "There's no space left on your phone to save the message",
  "Borrar la conversación": "Delete the conversation",
  "¿Borrar la conversación?": "Delete the conversation?",
  "Se borra para las dos partes y no se puede recuperar.": "It's deleted for both sides and can't be recovered.",
  "Sin conexión: la conversación no se ha borrado": "Offline: the conversation hasn't been deleted",
  "No se ha podido borrar ({0})": "Couldn't delete it ({0})",
  "Conversación borrada": "Conversation deleted",
  "También se borran tu conversación del chat de Contacto y tus correcciones de productos.": "Your Contact chat conversation and your product corrections are deleted too.",
  "Al salir de la app, el icono enseña cuántas cosas tienes pendientes: el pesaje de hoy, las respuestas nuevas a tus fallos y sugerencias y los mensajes del chat sin leer. En iPhone, la primera vez pide permiso de avisos.": "When you leave the app, the icon shows how many things you have pending: today's weigh-in, new replies to your bugs and suggestions, and unread chat messages. On iPhone, it asks for notification permission the first time."
});
