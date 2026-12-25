# El correo personal en las cuentas (versión de pruebas)

Solo en la versión de pruebas (<https://victorroma01.github.io/Fitflow/pruebas/>), pedido por el propietario el 14-12-2026:
que las cuentas se registren con su correo personal, que las de antes vean un aviso para añadirlo (sin obligar) y que el
apartado «Cuenta» mejore. La app publicada no cambia hasta que lo autorice.

**Necesita las reglas de Firestore que lo admiten** ([abajo](#las-reglas-de-firestore)): con las de antes, una cuenta de
correo personal no entraba en nada (ni su perfil ni sus datos), y una de antes que se pasara a su correo dejaba de ver lo suyo.
Las reglas se despliegan solas al fusionar en `main`, para la app publicada y la de pruebas a la vez (el mismo proyecto de
Firebase). El propietario autorizó el cambio el 14-12-2026, con los textos legales actualizados en la versión de pruebas.

## Qué hace

- **Crear una cuenta** pide correo, usuario y contraseña (dos veces). El correo es con el que se entra y el que recibe los
  enlaces; el usuario es el nombre en la app. Se manda un enlace para confirmar el correo, en el idioma de la app. Un correo que
  ya tiene cuenta, uno que no vale o uno técnico (`@stratafit-960ec.firebaseapp.com`) no se aceptan.
- **Entrar** pide «Correo o usuario». Con un correo, se entra con él; con un usuario, como siempre (una cuenta que ya tiene
  correo no entra así, y se dice que se entre con el correo).
- **«¿Has olvidado la contraseña?»** manda un enlace al correo para elegir otra (uno por minuto). Responde lo mismo haya o no
  una cuenta con ese correo. Una cuenta sin correo sigue pidiendo una temporal al administrador.
- **Las cuentas de antes** (de usuario) ven, al abrir la app, el aviso «Añade tu correo», con «Ahora no» (lo aparta dos
  semanas) y «Añadir correo». Nunca obliga, y está siempre en Cuenta. Añadirlo pide la contraseña (con el móvil desbloqueado,
  otra persona no podría llevarse la cuenta a su correo) y manda un enlace al correo nuevo. Hasta abrirlo, todo sigue igual. Al
  abrirlo, Firebase cambia el correo de la cuenta y cierra sus sesiones: en ese móvil, «Vuelve a entrar» con la contraseña;
  en otro que entraba con el usuario, «Vuelve a entrar» pide también el correo. Lo que hay en cada móvil no se pierde.
- **Cuenta** (Ajustes): «Tu cuenta» (usuario, correo y tipo), el correo (añadirlo, confirmarlo con «Reenviar» y «Ya lo he
  abierto», o cambiarlo), «Sincronización», «Seguridad» (contraseña y correo) y «Eliminar cuenta». «Cerrar sesión» está al final de Perfil (23-12-2026).
  Eliminar la cuenta comprueba antes la contraseña con el correo personal, si lo tiene: hasta el 25-12-2026 lo hacía siempre con el técnico, y una
  cuenta con correo no se podía eliminar («La contraseña no es correcta»).
- **La app publicada entra solo con usuario** (con el correo técnico). Una cuenta con correo personal, nueva o de antes, no
  entra en ella hasta que la app publicada lo admita: lo dicen el registro y el formulario de añadir el correo.

## Cómo se guarda

- **En Firebase Authentication.** El correo de una cuenta nueva es el personal. Una de antes tiene uno técnico
  (`usuario@stratafit-960ec.firebaseapp.com`) hasta que se le añade el personal: Firebase lo cambia al abrir el enlace
  (`VERIFY_AND_CHANGE_EMAIL`). Con la protección contra la enumeración de correos activada (la de los proyectos nuevos), el
  correo no se puede cambiar de otra forma. El usuario va como nombre de la cuenta (`displayName`): al entrar con el correo, la
  app lo recupera de ahí, y las reglas de Firestore lo piden (`name` en el token).
- **En el móvil**, en la sesión (`ffacct`, `cloud/session`): `em`, el correo personal con el que se entra; `ev`, 1 si está
  confirmado; `pe`, el pedido y aún sin confirmar; `ea`, cuándo se apartó el aviso; `pu`, el usuario del perfil. La
  app publicada no los usa y los conserva.
- **No va a Firestore.** El perfil sigue llevando solo el usuario.
- Los correos los manda Firebase (plan Spark: 1.000 al día para confirmar, 1.000 para cambiar el correo, 150 para recuperar
  la contraseña). La app pide uno por minuto como mucho.
- El usuario de una cuenta de correo es su nombre: no se usa para entrar, así que otra cuenta de correo podría llevar el mismo.
  Tampoco lo comprueba nadie contra el de las cuentas de usuario, y por eso, desde el 25-12-2026, en Firestore (el perfil y los
  avisos) **va con una @ delante**: «@ana» es una cuenta de correo, y no la cuenta «ana» ([por qué](../../../../docs/tecnica/backend.md#seguridad)).
  En la app se ve sin ella; en Administración, con ella. Una cuenta de antes que añadió su correo sigue con el de siempre (el de su
  perfil, que la app apunta en `pu` si no es el que le tocaría).

## Los textos legales de la versión de pruebas

El 14-12-2026 el propietario pidió que la versión de pruebas lleve los textos actualizados. Son los publicados (1.0) con los
cambios del correo, en `pruebas/parches/02-correo.json` (veinte de sus parches): en `data/legal.js` y en `i18n/en-legal.js`, los datos de la
cuenta (el correo, para qué sirve, dónde se guarda y cómo se recupera la contraseña), que el correo es un dato personal, los
mensajes de la cuenta entre las finalidades, su base (6.1.b), que el panel no muestra el correo, que Firebase manda los correos,
que «Borrar todos los datos» no lo borra, la tarjeta del registro y, en el Aviso legal, que el correo sea propio y esté al día;
y en `cloud/consent.js`, la versión 1.0.1 de las condiciones y de la política, del 14-12-2026. La 1.0 sigue valiendo (el correo
no obliga a las cuentas de antes): nadie tiene que volver a aceptar, y quien crea la cuenta en la versión de pruebas acepta la
1.0.1, que la app publicada da por buena (es posterior a la suya). La app publicada sigue con la 1.0. Los mismos cambios van
al borrador 1.1 (PR #104), que sigue en borrador.

## Las reglas de Firestore

`firestore.rules`, en esta rama, admite dos clases de cuenta: las de usuario (con su correo técnico, como hasta ahora) y las
de correo personal que llevan su usuario como nombre (`mailUser`), que firman con una @ delante. Cada una, solo con lo suyo; el
admin, por su rol, tenga el correo que tenga. Una cuenta con otro correo y sin ese nombre sigue sin entrar en nada. Las prueba
`tests/rules.test.mjs`, con el emulador (en la CI, «Reglas y nube»). `tools/admin/comprobar.mjs` y `tools/admin/cuentas.mjs`
cuentan esas cuentas como «con correo personal».

`tools/admin/contrasena.mjs` (la contraseña temporal) sigue buscando la cuenta por su usuario, con el correo técnico: una
cuenta que ya tiene correo personal no la encuentra, y recupera la contraseña con el enlace. Con la @ de Administración tampoco:
dice que no es un usuario válido.

## En la consola de Firebase (lo hace el propietario)

- **Authentication → Plantillas**: el nombre público del proyecto («StrataFit»), el remitente y el texto de los tres correos
  (confirmar el correo, cambiarlo y recuperar la contraseña). Salen en el idioma de la app (`X-Firebase-Locale`).
- **Authentication → Configuración**: dejar activada la protección contra la enumeración de correos.

## Dónde está

| Archivo | Qué |
| --- | --- |
| `auth.js` | Firebase Authentication por su API REST: crear la cuenta, entrar con correo o usuario, volver a entrar, confirmar, recuperar y cambiar el correo. |
| `acceso.js` | El inicio de sesión: los campos, qué falta, «¿Has olvidado la contraseña?», el correo en «Vuelve a entrar» y los mensajes. |
| `cuenta.js` | La página «Cuenta» y el aviso para añadir el correo. |
| `index.js` | Lo deja en `globalThis.ffPruebas` para los parches. |
| `pruebas/cuenta.js` | Lo carga en la versión de pruebas. |
| `src/js/i18n/en-cuenta-correo.js` | El inglés. |

Los parches ([pruebas/README.md](../../../../pruebas/README.md#los-parches)) cambian estos módulos en la copia que compila la
versión de pruebas:

- `account/login`: los campos (`loginFields`), qué se pide al crear la cuenta (`signUpExtra`), «¿Has olvidado la contraseña?»
  (`forgotNote`), qué falta (`loginProblem`), crear la cuenta y entrar (`signUp`, `signIn`), volver a entrar (`relogin`) y el
  correo en «Vuelve a entrar» (`reloginMore`);
- `account/account`: la página «Cuenta» (`accountPage`) y, al cambiar la contraseña, la actual se comprueba con el correo
  (`relogin`);
- `cloud/auth`: los mensajes de sus errores (`authMessage`);
- `cloud/sync` y `system/report`: el usuario con el que se crea el perfil y se firman los avisos (`profileName`, `reportName`).

## Pruebas

`tests/cuenta_correo.py`, con el Firebase de prueba (`tests/fakefb.py`: sus correos se «abren» con `open_link`, y no deja
entrar en Firestore a una cuenta que las reglas no admiten): la app publicada, igual; crear una cuenta con correo; Cuenta y
confirmar el correo; entrar con el correo y con el usuario; una cuenta de antes que añade su correo, también desde otro móvil;
recuperar la contraseña; con qué usuario se firma en cada caso; eliminar una cuenta con correo; que dos toques seguidos pidan un
solo correo; los textos legales (la app publicada, la 1.0; aquí, los suyos, con el correo, también en inglés, y la app publicada
no los vuelve a pedir); y el inglés. Las reglas, en `tests/rules.test.mjs`.

## Para llevarlo a la app publicada

Con autorización: hacer en sus módulos lo que hacen los parches, con import en vez de `globalThis.ffPruebas`; publicar los
textos legales con el correo (los de la 1.1, o los de la 1.0.1 de aquí); borrar esta carpeta, `pruebas/cuenta.js`,
`pruebas/parches/02-correo.json` y `src/js/i18n/en-cuenta-correo.js`; y pasar la prueba a la batería de la app. Las reglas ya irían desplegadas.
