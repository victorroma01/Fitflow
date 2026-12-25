/* ═══ pruebas/contacto ═══
   Solo en la versión de pruebas (https://victorroma01.github.io/Fitflow/pruebas/, que compila «python3 build.py --pruebas»;
   la app publicada no lo lleva): «Contacto», en Perfil, con un chat con la administración de la app y su correo, pedido por el propietario
   el 25-12-2026. Su código está en src/js/system/contacto (README.md); lo que cambia en account/admin, system/phone, cloud/session,
   cloud/erase y los textos legales va en parches/20-contacto.json, y sus reglas de Firestore (chats), en firestore.rules.
   build.py lo compila dentro del código de la app, en js/pruebas/: por eso el import va a ../system/….
*/
import '../system/contacto/index.js';
