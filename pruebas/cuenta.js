/* ═══ pruebas/cuenta ═══
   Solo en la versión de pruebas (https://victorroma01.github.io/Fitflow/pruebas/, que compila «python3 build.py --pruebas»;
   la app publicada no lo lleva): el correo personal en las cuentas (registrarse con correo, usuario y contraseña; entrar con el
   correo; recuperar la contraseña por correo; el aviso no obligatorio para añadirlo a las cuentas de antes) y la página
   «Cuenta», mejorada, pedidos por el propietario el 14-12-2026. Su código está en src/js/account/correo (README.md); lo que
   cambia en módulos de la app publicada va en parches/02-correo.json.
   build.py lo compila dentro del código de la app, en js/pruebas/: por eso el import va a ../account/….
*/
import '../account/correo/index.js';
