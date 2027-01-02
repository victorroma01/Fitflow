# Contacto: el chat con la administración y el correo (versión de pruebas)

Solo en la versión de pruebas (<https://victorroma01.github.io/Fitflow/pruebas/>), desde el 25-12-2026. El propietario pidió en Perfil, entre
Información y «Cerrar sesión», un apartado «Contacto» con dos formas de hablar con la administración de la app: un chat dentro de ella y su
correo, `stratafit.support@gmail.com`. La app publicada no cambia.

## Qué se ve

### El usuario: Perfil → Contacto

- **Chat** abre su página, no la conversación (lo pidió el propietario el 30-12-2026, para dar una imagen más limpia). Con un chat ya empezado tiene su fila, para
  entrar: lo último que se dijo, cuándo y «Nuevo», si está sin leer, o «Sin enviar». Sin ninguno, solo el avatar, una línea y el botón blanco **«Iniciar Chat»**.
  Desde la conversación, «←» vuelve ahí.
  - Se habla con **«Soporte técnico»**, y tiene su avatar (los dos, del propietario, el 31-12-2026; antes, «StrataFit» y el logo): `src/assets/support-avatar.webp`,
    en un círculo. `build.py` lo mete en el código (`MEDIA.support`), así que no depende de dónde esté publicada la app y se ve al momento, también sin conexión.
- **La conversación**, como en cualquier app de mensajes: los mensajes del usuario a la derecha, en su color de acento, y los del soporte a la izquierda,
  con el día y la hora. Bajo el último suyo dice por dónde va: «Enviando…», «Enviado» o «Visto». La primera vez hay un saludo que explica para
  qué es, quién lo lee y que nunca se pide la contraseña.
  - Puede escribir cuantos mensajes quiera, de hasta 1000 letras.
  - Si la administración le manda una dirección web (`https://…`), la puede tocar. Al revés no: lo que escribe un usuario es siempre texto, porque a quien
    administra cualquiera podría mandarle una mala.
  - **Sin conexión**, el mensaje queda en la conversación con un reloj y se envía solo al volver la red, aunque se cierre la app.
  - Cuando le contestan, si tiene el chat abierto lo ve llegar en unos segundos. Si no, sale un aviso breve al abrir la app, la fila «Chat» dice
    «Mensaje nuevo» y cuenta en el globo del icono, si lo tiene activado.
  - La papelera de arriba borra la conversación entera, para las dos partes, preguntando antes, y vuelve a la página del chat, otra vez con «Iniciar Chat».
- **Correo electrónico**. Abre la app de correo del móvil con la dirección y el asunto puestos. El botón de al lado copia la dirección, para quien
  no tiene el correo en el móvil.

### La administración: Perfil → Administración → Mensajes

- **La lista de conversaciones**, primero la del último mensaje: el usuario, lo último que se dijo y si está sin leer («Nuevo») o leída y sin
  respuesta («Por contestar»). A la vista, se pone al día sola cada 20 segundos.
- **Cada conversación**, en la misma página que ve el usuario. Al abrirla queda leída, y el usuario ve «Visto».
- Cuántos hay por leer lo dicen la fila «Administración» de Perfil (que dice también los [productos por revisar](../../nutrition/verificar/README.md)), un aviso breve al abrir la app y el globo del icono.

Para contestar hay que usar la versión de pruebas: la app publicada no tiene el chat. Con la app cerrada no llega ningún aviso, ni a unos ni a otros:
la app no tiene notificaciones.

## En la nube

Una conversación por cuenta, en **un solo documento** de Firestore, `chats/{uid}`:

| Campo | Qué |
| --- | --- |
| `u` | El usuario, con el que firma sus avisos (`@ana` en una cuenta con correo). No cambia. |
| `m` | Los mensajes, del más antiguo al más nuevo: `{ w: quién ('u' el usuario, 'a' la administración), t: texto, at: cuándo (ms) }`. Hasta 200. |
| `at` | Cuándo fue el último. |
| `p` | Quién tiene algo sin leer: `'u'`, `'a'` o `''` (nadie). |

Un documento, y no uno por mensaje, porque el plan gratuito cuenta las lecturas y las escrituras (50.000 y 20.000 al día, entre todas las
cuentas): abrir una conversación es una lectura y cada mensaje, una escritura, tenga los que tenga. Llena, con los mensajes más largos, no llega a 1 MB, el
tope de un documento. Al llegar el 201 se van los más antiguos y quedan 150.

**Lo que dejan hacer las reglas** (`firestore.rules`, probadas con el emulador en `tests/rules.test.mjs`):

- la leen su cuenta y el admin; la lista de todas, solo el admin;
- la empieza su cuenta, con un mensaje suyo y su propio usuario;
- después, cada parte puede añadir **un** mensaje suyo al final, sin tocar los de antes, o quitar la marca de lo que tenía sin leer. Nada más: nadie puede escribir
  en nombre del otro, ni cambiar o quitar lo ya escrito;
- la borran entera las dos.

**Si las dos partes escriben a la vez**, la segunda escritura parte de una versión que ya no es la de la nube, y Firestore la rechaza (`updateTime`, y también las
reglas, que comparan los mensajes de antes). Entonces se vuelve a leer y se intenta otra vez (`addMessage`): quedan los dos. Un mensaje que llegó pero cuya
respuesta se perdió se reconoce por su hora y su texto, y no se repite.

**Lo que cuesta mirar si hay algo nuevo.** Cada pregunta es una lectura que no baja los mensajes (`peekTalk` pide solo `p`; si la versión no ha
cambiado, no hay nada que leer). Con el chat abierto y a la vista se pregunta cada 6 segundos el primer minuto sin novedades, cada 15 hasta los
cinco y cada 45 después; al cerrarlo se deja de preguntar. En la página de antes de entrar, una vez al abrirla y, si hay un chat, cada 10 segundos. Con el chat cerrado, tras sincronizar y como mucho cada diez minutos; a quien no tiene
conversación, una vez por apertura, porque solo puede empezarla él.

## En el móvil

- **Lo que falta por enviar**, en `localStorage`, clave `ffchat`: `{ uid, q: [{ t, at }] }`. Se quita al enviarse, al borrar la conversación, al borrar
  los datos o la cuenta y si entra otra cuenta.
- **De la conversación no se guarda nada**: está en memoria mientras la app está abierta (`known`), igual que lo que se deja a medio escribir. Por eso, si la app se
  abre sin conexión, no sabe si ya hay un chat: la página lo dice, deja escribir igual y, al volver la red, lo enseña.

La app publicada comparte el almacenamiento y no conoce esa clave: ni la envía ni la borra. La quita la versión de pruebas al volver a abrirse con otra
cuenta o sin ninguna.

## Cuándo se borra

| | El chat |
| --- | --- |
| La papelera del chat, de cualquiera de las dos partes | Se borra |
| «Eliminar cuenta» en la versión de pruebas | Se borra, y la página lo dice |
| «Eliminar cuenta» en la app publicada, que no lo conoce | Lo borra la limpieza mensual (`tools/admin/limpieza.mjs`), como lo de cualquier cuenta que ya no existe |
| Dos años sin usar la cuenta | Lo borra la limpieza, con el resto |
| «Borrar todos los datos» | Se conserva, como los avisos de Fallos y sugerencias: el usuario puede borrarlo desde el propio chat |

## Fluido

- **La página del chat y la conversación se abren ya pintadas**, esta en el último mensaje y sin «Cargando…». La primera mirada tras sincronizar, que hay que hacer igual, trae la conversación entera en
  lugar de solo preguntar si hay algo nuevo: cuesta la misma lectura. Si aun así llega mientras la página entra, espera a que esté quieta.
- **Solo se pinta lo que cambia.** `filas.js` da el HTML de cada fila, y `charla.js` cambia las que son distintas de las que hay, que casi siempre son las
  últimas. Lo demás no se toca: ni lo que se está escribiendo, ni lo que se ha seleccionado para copiar.
- **Una larga cuesta lo mismo que una corta.** De entrada salen los 40 últimos mensajes; los anteriores, con un botón, y lo que se estaba viendo no se mueve.
- **Lo que cambia de sitio se ve ir** (`talkMove`, en `sitio.js`): al enviar, el mensaje entra y la conversación sube; al llegar uno, lo mismo; y al crecer lo que se
  escribe o salir el teclado. Se coloca todo de una vez y se mueve con `transform`, así que por el camino no hay nada que colocar ni que pintar. Sin animaciones, si
  el usuario las ha quitado o lo pide su sistema.
- **Leyendo lo de antes, un mensaje nuevo no mueve la página**: sale el aviso «Mensaje nuevo», que lleva hasta él.
- La barra donde se escribe lleva su fundido dentro, y es **una sola capa**.

Medido el 25-12-2026 en Chromium, con el procesador a la sexta parte: abrir una conversación de 200 mensajes pasó de 153 ms a 84; cerrarla, de 129 a 68; y cada letra que
se escribe coloca la página una vez, y no tres.

## El teclado

El teclado del móvil sale por encima de la app, y la página no se entera: sigue midiendo lo mismo. `sitio.js` mira lo que tapa: la barra donde se escribe se pone
encima de él, y los mensajes acaban encima de la barra. El título no se mueve.

- **En el iPhone suben y bajan sin esperar al teclado.** El iPhone avisa cuando ya ha terminado de salir o de irse. Por eso no se le espera (`keyPlan`): al tocar
  donde se escribe se cuenta con lo que midió la última vez, y al dejar de escribir, con que se va. Al llegar el aviso (`visualViewport`) solo se corrige la
  diferencia. Si no sale ninguno, porque hay un teclado de verdad conectado, la barra vuelve abajo.
- **El iPhone no corre la pantalla.** Lo hace siempre que se toca un campo, para dejarlo en el centro de lo que se seguirá viendo: la conversación
  daba un salto de media pantalla y, por detrás, se veía la pestaña. Mira dónde está el campo justo al tocarlo. En ese momento la barra se pone en ese centro, y
  así no hay nada que correr; antes de que se pinte, ya está en su sitio. Si aun así la corre, el título baja con ella y no se pierde.
- **En Android, el sitio lo hace la app.** Por su cuenta, Chrome encoge lo que se ve y, un poco después, corre la pantalla: la barra se iba arriba del todo durante un
  instante. Mientras el chat está abierto se le pide que no haga nada (`navigator.virtualKeyboard`, con `overlaysContent`), y entonces dice cuánto va a tapar
  el teclado en cuanto empieza a salir. Vale para Chrome y para Samsung Internet; Firefox no lo tiene, y ahí se mira lo que se ve, como en el iPhone. En los demás campos de
  la app lo sigue haciendo el navegador.
- **Siempre se puede desplazar**, aunque sea un píxel (`.talk-hold`): si no, el dedo sobre una conversación corta movería la pantalla entera.
- **Tocar la barra no le quita el foco a lo que se escribe**, tampoco «Enviar», así el teclado no se cierra; tocar la conversación sí lo cierra.
- **Intro** cambia de línea en un móvil. En un ordenador, envía; ahí se cambia de línea con Mayús + Intro.

Se comprobó en el simulador del iPhone, con iOS 26, y en un Android 16 simulado, con Chrome. `tests/contacto.py` hace lo mismo con teclados inventados, porque el Chromium de las
pruebas no tiene ninguno.

## Cómo funciona por dentro

| Archivo | Qué |
| --- | --- |
| `mensajes.js` | Los mensajes, en la nube y en el móvil. Sin pantalla. |
| `entrada.js` | La página que se abre al tocar «Chat»: la fila del que hay o el botón para empezarlo. |
| `charla.js` | La página de una conversación, la misma para las dos partes (`who`: quién la mira): abrirla, preguntar, enviar y pintar lo que cambia. |
| `filas.js` | Lo que se ve en ella, fila a fila y en HTML: el saludo, los días, los mensajes y por dónde va el último. También, la fila de una conversación en una lista (`talkCard`), la misma en `entrada.js` y en `administracion.js`. |
| `sitio.js` | Dónde queda cada cosa y cómo se mueve hasta ahí, también con el teclado del móvil. |
| `index.js` | Contacto en Perfil, el correo, lo que se hace tras sincronizar (enviar lo pendiente y mirar si hay algo nuevo) y los enganches. |
| `administracion.js` | Administración → Mensajes: la entrada y la lista. |
| `src/css/pruebas/contacto.css` | Su aspecto. |
| `src/assets/support-avatar.webp` | El avatar del soporte técnico, de 264 px. |
| `src/js/i18n/en-contacto.js` | Su inglés. Los mensajes no se traducen nunca (`asWritten`, en `filas.js`), ni aunque sean, letra por letra, una frase de la app. |
| `pruebas/contacto.js` | La entrada de la versión de pruebas. |

Los parches (`pruebas/parches/20-contacto.json`):

- `account/admin`: la entrada a Mensajes;
- `system/phone`: el globo del icono cuenta también los mensajes, y lo dice en Ajustes → Sonido y avisos;
- `cloud/session` y `cloud/erase`: lo que se borra al entrar con otra cuenta y al eliminar la cuenta; `account/privacy`, que lo dice;
- `data/legal`, `i18n/en-legal` y `cloud/consent`: los textos legales, en borrador.

En Perfil no hace falta parche: `profile/perfil`, que también es de la versión de pruebas, pide el apartado (`contactCard`) y la nota de Administración (`adminNote`).

## Los textos legales

Con permiso del propietario (25-12-2026), y en borrador, como los demás:

- **Aviso legal 1.0.5** (hoy, la 1.0.6, por [lo que dice de las propuestas de la app](../../nutrition/quincena/README.md#en-los-textos-legales)): el correo de la app y el chat, entre las formas de contacto (1 y 16).
- **Política de privacidad 1.0.6** (hoy, la 1.0.9, con [las correcciones de productos](../../nutrition/verificar/README.md#los-textos-legales), [los fallos de la app](../errores/README.md) y [la revisión quincenal](../../nutrition/quincena/README.md#en-los-textos-legales)): el correo, como contacto de privacidad (1 y 17); qué se guarda del chat y de los correos (2), para qué (3) y con qué base (4); quién lo
  lee (6); que el buzón es de Gmail (12) y que esos correos pueden tratarse fuera del EEE (13); cuánto se conserva (15) y cuándo se borra (16).

No hay que volver a aceptar nada: lo aceptado antes sigue valiendo (`cloud/consent`, `valid`).

**Para la revisión de un profesional**, antes de publicarlo: una cuenta gratuita de Gmail no lleva contrato de encargo del tratamiento (Google Workspace, sí); y qué
base se aplica si alguien cuenta en el chat algo de su salud, que la app no pide.

## Pruebas

- `tests/contacto.py`: con dos móviles y el Firebase de prueba (`tests/fakefb.py`), todo lo de arriba. En la CI, lo principal se pasa además con el emulador de Firebase, que
  aplica las reglas de verdad (`python3 build.py --emulador --pruebas` y `SF_CLOUD=emulador`).
- `tests/rules.test.mjs`: las reglas de `chats`. `tests/cloud.py`, con el emulador, que la limpieza borra el chat de una cuenta que ya no existe.
- `tests/layout.py`, `tests/a11y.py` y `tests/contrast.py` recorren también el chat y la lista de la administración.

## Cómo volver atrás

Borrar esta carpeta, `src/js/i18n/en-contacto.js`, `src/css/pruebas/contacto.css`, `pruebas/contacto.js`, `pruebas/parches/20-contacto.json` y `tests/contacto.py`, y su paso en
`system/recorrido/pasos.js`. En la nube, las reglas de `chats` y la colección se pueden quitar después: nadie más las usa.

## Para llevarlo a la app publicada

Con autorización, y con los textos legales ya revisados: importar `index.js` en `src/js/main.js`; hacer en cada módulo lo que dicen los parches, con `import` en lugar de
`ffP`; el apartado, en la pestaña Perfil (`profile/home`, o lo que se lleve de `profile/perfil`), con `lineIcon` y `profileRow`; `ffchat`, con las claves de
`core/store` (`Store.K`) y las que se borran con la cuenta (`ACCOUNT_KEYS`); los estilos, a `src/css`; el inglés, a `i18n/en-ui`; y `tests/contacto.py`, a la parte de la app en
`tests/run.sh`.
