# Servidor: Firebase

Diseño aprobado en M0 (4 de noviembre de 2026) y programado en M2. El móvil sigue mandando y Firebase es la copia de referencia
y el punto de encuentro entre dispositivos: la app abre al instante, lee siempre del almacenamiento local y funciona en un
gimnasio sin cobertura (*offline-first*).

## Decisiones

| Tema | Decisión |
| --- | --- |
| Plan | **Spark**: gratis y sin tarjeta. Solo Authentication y Firestore; sin Cloud Functions ni Cloud Storage. |
| Proyecto | `stratafit-960ec`, con Firestore en `europe-southwest1` (Madrid). La configuración web no es secreta: va en el código (`cloud/config`). La clave de la API está limitada a `https://victorroma01.github.io/*` (Google Cloud → Credenciales). |
| Cliente | La API REST de Firebase, **sin SDK**: ninguna dependencia en tiempo de ejecución, la CSP abre solo tres dominios y todo se prueba sin red (`tests/fakefb.py`) y con el emulador. |
| Cuentas | Registro libre con usuario y contraseña. Authentication usa un correo técnico interno, `usuario@stratafit-960ec.firebaseapp.com`, que el usuario nunca ve y al que nunca se envía nada: su dominio es el del propio proyecto de Firebase, que no tiene buzones. Hasta la V1.0.31 fue `usuario@stratafit.app` ([el cambio](#el-dominio-de-las-cuentas)). |
| Usuario | Único, de 3 a 20 caracteres: letras sin tilde, números, punto, guion y guion bajo, sin punto al principio, al final ni dos seguidos (no valdría como correo); sin distinguir mayúsculas (se guarda como se registró). |
| Contraseña | 8 caracteres o más. Firebase bloquea un rato los intentos fallidos repetidos y la app añade una espera que se dobla a partir del quinto fallo (5 s, 10 s… hasta 5 min). |
| Roles | Admin y Usuario, con *custom claims* (`role: "admin"`) en el token de la sesión: la app no puede cambiarlos. Admin: `VictorAdmin_`. |
| Contraseña olvidada | La restablece el admin con un flujo de GitHub Actions, solo para el usuario que lo necesita (más adelante, el propio usuario). |
| Datos personales | Ninguno que identifique: ni nombre, ni correo, ni teléfono, ni fotos de progreso. La foto de perfil se queda, con consentimiento, y solo la ve su dueño. Los datos de entreno, de nutrición y del cuerpo son datos de salud y se tratan con el consentimiento expreso de la persona ([Condiciones y consentimiento](#condiciones-y-consentimiento)). |
| Condiciones y consentimiento | Desde la V1.0.4, crear la cuenta pide aceptar las condiciones de uso (con 16 años o más) y, aparte, consentir el tratamiento de los datos de salud. Lo aceptado se anota en el perfil (`cs`); una cuenta sin lo aceptado no sincroniza ni ve la app. |
| Eliminar cuenta | Desde la app, por su dueño, con su contraseña (`cloud/erase`): todo lo de la cuenta en Firestore y la cuenta de Authentication. Sin Cloud Functions, lo borra el propio móvil y lo que quede lo recoge la limpieza. |
| Cuentas sin uso | Se eliminan a los dos años sin actividad, con una tarea mensual de GitHub Actions ([Limpieza de cuentas](#limpieza-de-cuentas)). |
| Aviso de pesaje | Dentro de la app, al abrirla o volver a ella (M5: `dashboard/reminder`). Una notificación con la app cerrada desde el servidor necesitaría Cloud Functions (plan Blaze); en su lugar, la app crea un evento de calendario que se repite con su aviso (archivo .ics). |
| Copia de seguridad | En la nube (M5: `cloud/backup`): una sola por usuario, que se sustituye entera; semanal y a mano. El archivo del móvil, siempre con el mismo nombre. |
| Fallos y sugerencias | En Firestore (M5: `system/report`, `account/reports`): cada usuario crea los suyos y lee solo los suyos; el admin los lee todos y solo cambia el estado y la respuesta. Sin consultas ni índices: el usuario lee los suyos por id (los guarda en `S.rp`) y el admin lista la colección. |
| Chat con la administración | Solo en la versión de pruebas, desde el 25-12-2026 ([su README](../../src/js/system/contacto/README.md)): una conversación por cuenta, en un solo documento, para que abrirla sea una lectura y cada mensaje una escritura. No hay avisos con la app cerrada (harían falta Cloud Functions, plan Blaze): se pregunta con el chat abierto y, de vez en cuando, tras sincronizar. |
| Productos de la Librería que corrigen los usuarios | Solo en la versión de pruebas, desde el 30-12-2026 ([su README](../../src/js/nutrition/verificar/README.md)): lo que propone un usuario va en uno de sus diez huecos (`foodReviews`) y solo sale para los demás cuando lo verifica la administración. Todos los verificados van en un solo documento (`foodVerified/index`): tenerlos es una lectura cada seis horas. La Librería, en Supabase, no se toca. |
| Fallos de la app, que llegan solos | Solo en la versión de pruebas, desde el 31-12-2026 ([su README](../../src/js/system/errores/README.md)): si la persona lo permite, su móvil deja los suyos en `appErrors`, sin nada que diga quién es, y un flujo de GitHub los recoge cada mañana, los manda a un repositorio privado y los borra. |
| Administración sin nombres | Solo en la versión de pruebas, desde el 31-12-2026 ([su README](../../src/js/account/cuentas/README.md)): cuántas cuentas hay, cuántos hombres y mujeres y cuántas usan iPhone o Android, con consultas de recuento. Al móvil del admin no llega el perfil de nadie. |
| Análisis mensual | Se calcula y se hace el PDF en el móvil (M5: `profile/analysis`, `system/pdf`), sin servidor ni bibliotecas. |
| Datos de la serie de prueba (1.24 y anteriores) | No se migran: al entrar por primera vez se borran del móvil. |

## Módulos

| Módulo | Qué hace |
| --- | --- |
| `cloud/config` | Proyecto y direcciones de Authentication y Firestore. `build.py --emulador` las cambia por las del emulador. |
| `cloud/net` | Peticiones JSON con límite de tiempo; cada fallo, un código estable (`NETWORK`, `EMAIL_EXISTS`, `FAILED_PRECONDITION`…). |
| `cloud/session` | La sesión del dispositivo (Store `acct`) y de quién son los datos del móvil (`own`): si entra otra cuenta, se borran antes de leer el estado. |
| `cloud/auth` | Registro, entrada, renovación del token (dura una hora) y cambio de contraseña; textos de error en español. |
| `cloud/firestore` | Leer, leer varios, listar, buscar por un campo (`queryDocs`), escribir varios a la vez con condición (`commit`) y borrar. |
| `cloud/consent` | Las versiones de los textos legales (`LEGAL`) y lo aceptado por la cuenta: si vale, darlo, retirarlo y dejarlo igual en el móvil y en el perfil (`syncConsent`). |
| `cloud/erase` | Borrar: los registros de la cuenta (`wipeRecords`), lo del dispositivo (`wipeDevice`) y la cuenta entera (`eraseAccount`). |
| `cloud/merge` | Fusión a tres bandas, código puro (`tests/merge.test.mjs`). |
| `cloud/docs` | Qué va en cada documento de Firestore y cómo vuelve a `S` lo que llega de ellos (`PREF_KEYS`, `LOCAL_ONLY`, `localDocs`, `applyDoc`). Sin red ni estado de la sincronización. |
| `cloud/sync` | La sincronización (abajo): cuándo se sube y se baja, y qué hacer si algo cambia entretanto. |
| `account/login` | Inicio de sesión, registro, contraseña temporal y volver a entrar si la sesión caduca. |
| `account/account` | Ajustes → Cuenta, Cambiar contraseña y «Cerrar sesión». |
| `account/privacy` | «Retirar el consentimiento» y «Eliminar cuenta». |
| `profile/legal`, `profile/legaltext` | Las pantallas de Privacidad y Aviso legal, y el paso de su texto a HTML (código puro). El texto, en `data/legal` (en inglés, `i18n/en-legal`), que se carga al abrirlas. Con sesión o sin ella, también por su dirección: `?a=privacidad` y `?a=aviso-legal` (`system/phone`). |
| `account/admin` | Perfil → Administración. |
| `account/reports` | Administración → Fallos y sugerencias: estado y respuesta. |
| `cloud/backup` | Copia de seguridad en la nube: escribir, leer, la semanal y borrarla. |
| `cloud/hooks` | Tareas tras cada sincronización correcta (`afterSync`): la copia semanal y los avisos pendientes; en la versión de pruebas, también los mensajes del chat ([system/contacto](../../src/js/system/contacto/README.md)). |
| `core/repair` | Deja `S` válido al arrancar y tras juntar lo que llega de la nube. |

## Datos en Firestore

Firebase guarda lo mismo que el móvil, dividido en documentos de menos de 1 MB. Cada parte guarda su contenido como texto JSON
en el campo `j` (Firestore no admite listas dentro de listas, y el historial las tiene), con `m` (cuándo, en ms), `r` (su versión),
`v` (formato, 1) y `d` (dispositivo).

| Documento | Qué guarda | Lee | Escribe |
| --- | --- | --- | --- |
| `users/{uid}` | `u` usuario, `sx` sexo, `pr` preferencias (tema, color y color propio, Cristal, animaciones, unidades, sonido y avisos, pestaña al abrir y si ya se vio el recorrido), `ca` alta, `m` último cambio, `mc` si debe cambiar la contraseña y `os` el sistema del último móvil que abrió la app (`ios`, `android` u `otro`; desde la V1.0.1, solo para el recuento de Administración, T-28) | Su dueño y el admin | Su dueño crea `u` (el de su correo técnico) y cambia `sx`, `pr`, `m`, `os` y `cs`; `mc` solo lo puede quitar; lo borra al eliminar su cuenta |
| `users/{uid}/data/index` | `p`: la versión de cada parte (`{ "core": "…", "logs:2026": "…" }`) | Su dueño | Su dueño |
| `users/{uid}/data/core` | El núcleo de `S` sin lo que es del dispositivo, ni lo que tiene su propio documento, ni las preferencias | Su dueño | Su dueño |
| `users/{uid}/logs/{año}` | Entrenos de ese año (cada uno con su `id`) | Su dueño | Su dueño |
| `users/{uid}/hist/{año}` | Historial por ejercicio de ese año | Su dueño | Su dueño |
| `users/{uid}/meals/{año-mes}` | Comidas de ese mes | Su dueño | Su dueño |
| `users/{uid}/private/avatar` | Foto de perfil pequeña (JPEG de 160 × 160, unos 10 KB) y cuándo se dio el consentimiento | Su dueño | Su dueño |
| `adminInbox/{id}` | Contraseñas temporales (`u`, `p`, `exp`): caducan a las 24 h | El admin | GitHub Actions; el admin las borra al entregarlas |
| `users/{uid}/backup/meta` | La copia de seguridad: `at` cuándo, `v` versión, `n` trozos (1-24), `z` si va comprimida (gzip en base64), `sz` tamaño, `h` huella, `lg` entrenos y `md` días de comidas que tiene | Su dueño | Su dueño |
| `users/{uid}/backup/c0` … `c23` | Los trozos de la copia (`j`, de hasta 300.000 caracteres, e `i`, su orden): se escriben con la meta en una sola operación | Su dueño | Su dueño |
| `reports/{uid}-{ms}` | Un fallo o sugerencia: `uid`, `u` usuario, `k` tipo (`f` fallo, `s` sugerencia, `p` privacidad y datos), `a` dónde, `t` texto, `dx` datos técnicos, `v` versión, `ca` cuándo, `st` estado (`p` pendiente, `v` vista, `a` arreglada), `rp` respuesta, `ra` cuándo se contestó, `sa` cuándo cambió el estado, `m` último cambio | Quien lo envió y el admin | Quien lo envía lo crea (pendiente, sin respuesta); el admin cambia `st`, `rp`, `ra`, `sa` y `m`, y lo borra; quien lo envió busca los suyos y los borra al eliminar su cuenta |
| `chats/{uid}` | El chat de Contacto (versión de pruebas): `u` usuario, `m` los mensajes (`w` quién, `u` el usuario o `a` la administración; `t` texto, de hasta 1000 letras; `at` cuándo), 200 como mucho, `at` cuándo fue el último y `p` quién tiene algo sin leer (`u`, `a` o vacío) | Su cuenta y el admin | Lo empieza su cuenta; después, cada parte añade un mensaje suyo al final o quita la marca de lo que tenía sin leer, y nada más; lo borran las dos |
| `foodReviews/{uid}-{0…9}` | Lo que propone un usuario para un producto de la Librería (versión de pruebas; [campo a campo](../../src/js/nutrition/verificar/README.md#en-la-nube)): quién (`uid`, `u`), qué producto (`c`, `n`, `b`), lo que había y lo que pone su etiqueta (`l`, `p`, por 100 `g`), si es una corrección o una petición de revisión (`k`), cuándo (`at`) y en qué va (`st`, `rp`, `ra`) | Su cuenta y el admin | Su cuenta, en sus diez huecos, con valores que puedan ser los de un alimento; el admin cambia `st`, `rp` y `ra`; lo borran los dos |
| `foodVerified/index` | Los productos verificados (versión de pruebas): `p`, una línea por código, y `m`, cuándo cambió | Todas las cuentas | El admin |
| `appErrors/{uid}` | Los fallos de la app que esa cuenta deja enviar (versión de pruebas): `v` versión, `b` compilación, `d` tipo de dispositivo, `l` idioma, `c` cuándo dio su permiso, `at` cuándo se envía y `e` los fallos, en texto JSON y ya sin nada de la persona | Nadie desde la app; GitHub Actions, que lo borra al leerlo | Su cuenta, como mucho uno cada 20 horas; lo borra su cuenta |

Fuera de Firebase, en el código de la app: el catálogo de ejercicios con sus tips y explicaciones (T-05) y la nota de cada versión,
que sale del `CHANGELOG.md` (T-20). No se sincronizan el entreno en curso, el registro de errores ni las copias automáticas del
móvil, ni lo que es del dispositivo: pestaña y día elegidos, rango de la gráfica de peso, fecha de la última copia en archivo.
Firestore indexa todos los campos (los índices de serie). Nadie busca por `j` ni por `p`, pero quitarles el índice necesita un
permiso que la cuenta de servicio no tiene, y sin él todo funciona igual (I-16): desde la V1.0.1 no se intenta.

## Sincronización (`cloud/sync`)

1. Cada parte del estado que se guarda (`core/persist`) se avisa a `Store.remote` y se sincroniza como mucho 30 s después del primer
   cambio sin subir (`CHANGE_WAIT`): lo que se cambie entretanto (otro alimento, otro vaso de agua) va en la misma subida, así que se
   gastan menos escrituras. También al pasar la app a segundo plano (lo pendiente se sube ya), al volver a primer plano y al volver
   la red. Sin red no pasa nada: lo cambiado sigue en el móvil y se sube después, aunque se cierre la app.
2. **Perfil.** Se juntan las preferencias del móvil y las de la nube (cada una por separado, gana el cambio más reciente). Si no
   existe (cuenta recién creada), se crea. Después, si ha cambiado, se escribe aparte el sistema del móvil (`os`): si las reglas
   aún no lo admiten (una app publicada antes que ellas), solo falla eso y se reintenta en la siguiente sincronización.
3. **Bajar.** El índice dice qué partes cambiaron en la nube desde la última vez (su versión no es la recordada). Se bajan de una
   vez y se juntan con lo local **sin esperas por medio**, así nada cambia `S` mientras tanto. Con un entreno en curso se espera a
   que acabe.
4. **Subir.** Lo que cambió en el móvil se sube con el índice en una sola escritura (todo o nada) con la condición de que el índice
   siga como se leyó. Si otro dispositivo subió algo entretanto, la condición falla y se vuelve al paso 3.

Lo de cada parte en la última sincronización se recuerda por **huellas** (una por elemento, Store `sync`), no por copias, así el
móvil no duplica sus datos. La fusión es a tres bandas (`cloud/merge`): cada parte se divide en elementos (un entreno por su `id`,
un día de comidas, el historial de un ejercicio, cada clave del núcleo, cada preferencia) y

- lo que cambió en un solo lado gana; lo borrado en un lado y sin tocar en el otro se borra;
- si cambió en los dos: un día de comidas junta los alimentos de ambos, el historial de un ejercicio junta sus registros y en el
  resto gana el cambio más reciente;
- justo después de entrar, en un conflicto gana la nube (el móvil aún no tenía nada de la cuenta).

Lo que el móvil vació al arrancar porque estaba dañado (`core/persist`) **no cuenta como borrado**: sus huellas se olvidan y esas
partes se vuelven a bajar de la nube (con el núcleo dañado, todo, y en un conflicto gana la nube). Y si los datos del móvil no se
pudieron leer (IndexedDB falla o falta una parte), no se sincroniza nada hasta poder leerlos: con la mitad de los datos, la nube
creería que se borró el resto. Desde ese aviso, «Bajar de mi cuenta» borra lo del móvil y las huellas, y la app vuelve a bajarlo
todo, como al entrar. La pantalla de error de arranque, al «Restablecer», también olvida las huellas (V1.0.2).

Las huellas solo se guardan cuando lo que describen **está guardado en el móvil** (`saveMeta`): primero los datos y después las
huellas, nunca al revés. Si el móvil no puede guardar (sin espacio; `savesBroken` de `core/persist`), lo nuevo sube igual a la
nube, pero no se apunta; y lo que baja se apunta cuando ya está escrito. Así, si la app se cierra sin haber podido guardar, al
abrirla otra vez al móvil le falta eso y, como no consta que lo tuviera, **baja de la nube en vez de borrarse de ella**. En
cuanto el móvil vuelve a guardar bien, las huellas que estaban esperando se guardan (`noteWaiting`), sin adelantarse: no
mientras haya una sincronización en marcha (que guarda las suyas cuando tiene lo suyo escrito) ni guardados a medias. Y si la
app está abierta en otra pestaña o ventana que ha guardado después
([la app abierta dos veces](estado.md#la-app-abierta-dos-veces)), esta ni sincroniza ni guarda sus huellas: subiría lo suyo, que
ya no es lo último, y la nube daría por borrado lo que le falta.

### Lo que puede volver a aparecer

Guardar los datos y guardar sus huellas son dos escrituras, no una: los datos van a IndexedDB y las huellas a localStorage. Con
los datos primero, el fallo que queda es el leve. Si la app se cierra entre las dos, o mientras no puede guardar las huellas (el
móvil sin sitio), queda algo guardado que no consta como sincronizado. La siguiente sincronización de ese móvil lo arregla sola,
porque ve que el móvil y la nube tienen lo mismo. Solo se nota si, antes de esa sincronización, **justo eso se borra** (en ese
móvil, sin conexión, o en otro dispositivo): el borrado no se reconoce como tal y lo borrado vuelve a aparecer. No se pierde
nada: reaparece una vez algo que se había borrado, y basta con borrarlo de nuevo.

Al revés sería grave: con las huellas por delante de los datos, al móvil le faltaría algo que consta como sincronizado, y la nube
lo daría por borrado. Por eso las huellas nunca se guardan antes.

Quitar también el caso leve pide guardar cada parte y sus huellas en la misma transacción de IndexedDB, o apuntar cada borrado
hasta que todos los dispositivos lo hayan visto. Las dos cosas cambian el formato de lo guardado y necesitan su migración, así que
quedan como propuesta. Las pruebas al azar (`tests/syncfuzz.py`) conocen este límite y solo lo perdonan cuando se dan esas
condiciones: en cualquier otro caso, que vuelva algo borrado es un fallo.

Al entrar, los datos del móvil se borran si son de otra cuenta, se bajan los de la cuenta y la app se abre de nuevo con ellos.
«Cerrar sesión» intenta subir lo pendiente y avisa si no puede; después borra del móvil los datos de la cuenta. «Borrar todos los
datos» los borra primero de la nube (sin conexión no borra nada: si no, la siguiente sincronización los volvería a bajar).

## Condiciones y consentimiento

Desde la V1.0.4 (`cloud/consent`). Hay tres textos con versión: las condiciones de uso (el Aviso legal), la Política de
privacidad y el consentimiento informado para los datos de salud (`health`: la segunda casilla, corta, y su texto entero, que
enlaza: `data/legal`, `consent`). `LEGAL` guarda la versión vigente de cada uno, su fecha y, de las condiciones y del
consentimiento, qué versiones aceptadas siguen valiendo (`valid`).

- **Qué se anota.** `cs` en el perfil y en la sesión del dispositivo: `t` (condiciones) y `h` (consentimiento), cada uno con
  `v`, la versión del texto, y `at`, cuándo; `h` lleva además `st` (1 dado, 0 retirado) y, retirado, `ga`: cuándo se había
  dado. Nada más: ni la IP ni el dispositivo. El admin lo lee con el perfil; no lo puede cambiar.
- **Al crear la cuenta**, las dos casillas salen sin marcar y sin las dos no se crea. Lo aceptado va en la sesión con `csu`
  (pendiente de subir) y la primera sincronización lo escribe en el perfil, aparte del resto: si las reglas publicadas aún no
  lo admiten, solo falla eso y se reintenta, como con `os`.
- **Una cuenta sin lo aceptado** (las de antes de la V1.0.4, o cuando cambie un texto y su versión anterior deje de valer): al
  entrar se lee su perfil y, si no consta, la app enseña la pantalla que lo pide en vez de bajar sus datos; con la sesión ya
  abierta, `core/render` pinta esa pantalla, `core/boot` no arranca la sincronización y `syncRound` no hace nada. Desde ella se
  puede exportar una copia, borrar los datos, eliminar la cuenta o cerrar la sesión. No se da por aceptado nada a nadie.
  Exportar, en un dispositivo que acaba de entrar y aún no ha bajado nada (`freshDevice`: lo sincronizado se olvida al entrar,
  `forgetSynced`), baja de la nube los datos y el perfil solo para hacer el archivo (`withRemoteState`): no se guardan ni
  cuentan como sincronizados, y el estado del dispositivo queda exactamente como estaba.
- **Entre dispositivos** vale lo más reciente de cada cosa (`syncConsent`): al aceptar en uno, el otro lo recibe con el perfil
  y sigue; al retirar el consentimiento en uno, el otro, en cuanto sincroniza, borra también los registros que le quedaban
  (`afterWithdrawal`, de `cloud/hooks`) y enseña la pantalla.
- **Retirar el consentimiento** (`account/privacy`): borra los registros de la nube (`wipeRecords`), anota la retirada en el
  perfil y borra lo del dispositivo (`wipeDevice`). La cuenta sigue: al volver a darlo, empieza vacía.
- **Cambiar un texto**: el cambio va en `data/legal` y en `i18n/en-legal`, con su versión y su fecha nuevas en `LEGAL`. Si el
  cambio no pide volver a aceptar, la versión anterior se deja en `valid`; si lo pide, se quita, y cada cuenta verá la pantalla
  la próxima vez que abra la app. `tests/legal.test.mjs` comprueba que los dos idiomas tienen la misma forma.
- **Dos dispositivos con versiones distintas de la app**: una versión del texto posterior a la que conoce la app (aceptada en
  otro dispositivo, ya actualizado) vale también; así el que aún no se ha actualizado no pide aceptar otra vez el texto
  anterior, que con su fecha más reciente le quitaría el sitio al nuevo en el perfil. Las versiones se comparan por números
  («1.10» va después de «1.9»): hay que numerarlas siempre hacia arriba.

## Borrar

Tres cosas distintas, las tres en `cloud/erase` y las tres con conexión (sin ella no se borra nada: lo borrado solo en el móvil
volvería a bajar):

| Qué | Borra | Deja |
| --- | --- | --- |
| «Borrar todos los datos» (`wipeRecords` + `wipeDevice`) | Los documentos de `data`, `logs`, `hist`, `meals`, `private` y `backup`, el sexo del perfil y, en el dispositivo, los datos y las copias automáticas (`ffsnap`); en la versión de pruebas, también los productos que haya corregido (`foodReviews`) y los fallos sin recoger (`appErrors`) | La cuenta, las preferencias, lo aceptado, los avisos enviados y el chat de Contacto |
| «Retirar el consentimiento» | Lo mismo, y anota la retirada | La cuenta, sin consentimiento: no guarda nada hasta que se vuelva a dar |
| «Eliminar cuenta» (`eraseAccount`) | Todo: lo anterior, los avisos de la cuenta (`reports`, buscados por `uid`), el perfil y la cuenta de Authentication; en la versión de pruebas, también su chat (`chats/{uid}`), los productos que haya corregido (`foodReviews`) y los fallos sin recoger (`appErrors/{uid}`). La app publicada no los conoce: si se elimina desde ella, los borra la [limpieza](#limpieza-de-cuentas) | Nada |

`eraseAccount` pide la contraseña y entra otra vez con ella (Firebase solo deja borrar una cuenta con una sesión reciente),
para la sincronización, borra los documentos en lotes de 400, deja el perfil para el final, comprueba que no queda nada y solo
entonces borra la cuenta de Authentication. Si se corta a medias, la cuenta sigue y se puede repetir; si falla el último paso
(la consola de Firebase puede tener apagado que cada usuario borre su cuenta: Authentication → Configuración → Acciones del
usuario → «Habilitar eliminación»; de serie viene encendido), la app lo dice: los datos ya están borrados y queda la cuenta,
vacía, hasta que el administrador la borre en la consola (la app le dice a la persona que lo pida con un aviso de «Privacidad y
datos») o pasen los dos años sin uso.

Otro dispositivo de la cuenta se entera al sincronizar. El perfil se lee como mucho cada 10 minutos, así que la sincronización
lo vuelve a leer en cuanto echa en falta el índice de una cuenta que ya había sincronizado: sin perfil, la cuenta ya no existe
(`GONE`: «Cuenta eliminada», y «Cerrar sesión» borra lo que queda en ese dispositivo); con el consentimiento retirado
(`CONSENT`), enseña la pantalla que lo pide. En ningún caso vuelve a subir lo suyo.

**En la versión de pruebas** (30-12-2026), lo de la nube se borra en una sola escritura y con la sincronización parada: en la app publicada, si la app sincroniza justo mientras borra, lo
borrado puede volver a subir. [Qué pasaba y cómo queda](../../pruebas/README.md#borrar-los-datos).

Límite conocido: «Borrar todos los datos» no cierra las demás sesiones. Si otro dispositivo tiene cambios sin subir, los sube
después, como cualquier cambio hecho sin conexión.

## Seguridad

- **Reglas** (`firestore.rules`): cada cuenta lee y escribe solo lo suyo, con la forma y el tamaño que usa la app (sin campos de más,
  sin documentos con otros nombres, [un tope por documento](#el-tope-de-cada-cuenta)); el admin lee además
  los perfiles, `adminInbox`, los fallos y sugerencias y el chat de Contacto, nunca los datos ni la copia de nadie; los fallos de la app que deja enviar una cuenta (`appErrors`) no los lee nadie desde la app; un aviso solo lo crea su dueño (id con
  su uid, su usuario, pendiente y sin respuesta) y el admin solo le cambia el estado y la respuesta; en el perfil, solo las
  preferencias que conoce la app (el color propio como `#rrggbb`, la pestaña al abrir de 0 a 3, el recorrido y las animaciones 0 o 1)
  y lo aceptado con su forma (`cs`: versión, momento y estado, sin campos de más); cada cuenta borra su perfil y busca y borra
  sus avisos, nunca los de otra (V1.0.4, para «Eliminar cuenta»); en el chat, cada parte solo añade mensajes suyos, de uno en uno
  (las reglas comparan los de antes con los que había), así que ninguna escribe en nombre de la otra ni cambia lo ya escrito; de los
  productos de la Librería, cada cuenta solo propone, en sus diez huecos y con valores que puedan ser, y lo que vale para todas solo lo
  escribe el admin ([qué dejan hacer](../../src/js/nutrition/verificar/README.md#en-la-nube));
  valen las cuentas con correo técnico ([con el dominio del proyecto](#el-dominio-de-las-cuentas): uno que solo se le parezca no
  entra en nada) y, desde el 14-12-2026 (el correo personal de la versión de pruebas:
  [su README](../../src/js/account/correo/README.md)), las de correo personal que llevan su usuario como nombre de la cuenta
  (`mailUser`: `name` en el token); lo demás está denegado.
- **Nadie se hace pasar por otro ante quien administra.** El usuario de una cuenta de usuario es el de su correo técnico, y no se
  repite. El de una de correo lo elige su móvil, así que podría ser el de otra persona: alguien podría escribir «he olvidado la
  contraseña» como «ana» y quedarse con la temporal de Ana. Desde el 25-12-2026, en el perfil y en los avisos lleva una @ delante
  («@ana»), que ningún usuario puede llevar, y las reglas no admiten otra cosa (`ownName`, `signedBy`). Una cuenta de antes que
  añadió su correo sigue con su usuario de siempre, el de su perfil. **En Administración, «@ana» no es la cuenta «ana»**: a una con
  @ no se le pone una contraseña temporal («Restablecer contraseña» no la encuentra); la recupera ella, con su correo.
- **Pruebas**: `tests/rules.test.mjs` las comprueba con el emulador en cada cambio (CI, «Reglas y nube»), junto con la app entera
  contra el emulador (`tests/cloud.py`). Se despliegan desde GitHub Actions al fusionar en `main` («Desplegar reglas»), antes de publicar la app.
- La clave de administrador (cuenta de servicio) solo existe como secreto de GitHub, `FIREBASE_SERVICE_ACCOUNT`: nunca en el código,
  en el registro ni en el chat. `.gitignore` excluye cualquier archivo de clave.
- La CSP (`build.py`) abre solo `identitytoolkit`, `securetoken` y `firestore.googleapis.com`, además de Open Food Facts (y, con
  App Check activado, reCAPTCHA Enterprise: su código, su marco y sus propias peticiones, como piden sus preguntas frecuentes; y
  `content-firebaseappcheck.googleapis.com`). No admite estilos en línea (I-14).
- Lo que llega de la nube pasa por `core/repair` antes de pintarse, y todo se escapa al pintar (`core/html`).
- El token de sesión se renueva una vez en cada apertura: un rol nuevo vale al volver a abrir la app. Al cambiar la contraseña,
  Firebase cierra las demás sesiones; la app lo avisa y deja volver a entrar sin perder lo del móvil.
- **App Check** (I-05, `cloud/appcheck`): con él, solo la app publicada puede usar Authentication y Firestore, y un programa no
  puede crear cuentas sin fin ni gastar la cuota. reCAPTCHA Enterprise (invisible) da un token, App Check lo cambia por el suyo
  (dura una hora) y la app lo envía en cada petición (`X-Firebase-AppCheck`). El código está listo desde la V1.0.2, pero
  **apagado** mientras `APP_CHECK` (`cloud/config`) esté vacío: entonces ni se carga reCAPTCHA ni la CSP lo admite. Al activarlo,
  la CSP abre el script y el marco de reCAPTCHA y el cambio de tokens, y Privacidad y el inicio de sesión lo dicen (su sello no se
  ve). reCAPTCHA es de Google y usa datos técnicos del navegador: activarlo es decisión del propietario.
  reCAPTCHA es un servidor más del que depende entrar y sincronizar, así que nada se queda esperándolo: una petición a Firebase
  espera su token 8 segundos como mucho y, si no llega (reCAPTCHA bloqueado, sin responder, o sin conexión), sale sin él; durante
  el minuto siguiente las demás ya no esperan. Desde el 28-11-2026, App Check está exigido: una petición sin token válido se rechaza. Un
  fallo que no sea de conexión (una clave mal puesta, por ejemplo) queda anotado una vez en Ajustes → Diagnóstico, como «App
  Check». Que el script de reCAPTCHA no cargue tampoco es un fallo de arranque: la pantalla «StrataFit no ha podido iniciarse»
  (`src/index.html`) solo cuenta el código de la propia app. La V1.0.3 se publicó contando cualquier script, y con el móvil en
  modo avión esa pantalla tapaba la app, que seguía funcionando debajo; se corrigió el mismo día, y `tests/deploy.py` y
  `tests/cloud.py` lo reproducen. Los servicios de verdad no se pueden usar fuera de la dirección de la app: `tests/cloud.py` lo prueba con reCAPTCHA y
  App Check simulados sobre una compilación con su CSP de verdad (`python3 build.py --appcheck`); que funciona con los de
  Google se ve en la consola (paso 4).

### La clave web de Firebase

- **Qué es.** La clave web (`apiKey` de `cloud/config`) identifica el proyecto de Firebase ante Google en cada petición de la
  app: Authentication y App Check la llevan en la dirección (`?key=`). No da acceso a ningún dato. Lo protegen App Check, exigido
  desde el 28-11-2026 (sin un token de la app publicada, Authentication y Firestore rechazan la petición), y las reglas de
  Firestore. Firebase dice que una clave así no hace falta tratarla como secreta si solo vale para sus APIs
  ([Firebase: claves de API](https://firebase.google.com/docs/projects/api-keys)). Va en la app publicada, como en cualquier
  app web: cualquiera la puede ver en el código de la página.
- **La alerta de GitHub.** El secret scanning de GitHub la encontró en el repositorio (alerta 1, «Google API Key», marcada como
  *Public leak*) en `cloud/config.js`, `build.py` y `tools/admin/firebase.mjs`. En un repositorio público, GitHub avisa además
  a Google de las claves suyas que encuentra.
- **Desde el 15-12-2026 no está en el repositorio.** `cloud/config.js` lleva su marca (`@@FIREBASE_API_KEY@@`) y `build.py` la
  cambia al compilar por la de verdad: la del secreto de GitHub `FIREBASE_API_KEY` o, en un ordenador, la de la variable de
  entorno del mismo nombre o la del archivo `.firebase-api-key` de la raíz (una línea; `.gitignore` lo deja fuera de git). Solo
  acepta una clave de API de Google («AIza» y 35 caracteres), porque se escribe dentro del código de la app. El propietario creó
  el secreto el 15-12-2026, con la misma clave de siempre.
  - Sin clave, compila con una de relleno y lo avisa. Vale para las pruebas, que nunca hablan con Firebase de verdad, pero no
    para publicar. Lo que se publica (en `pruebas.yml`, el paquete de GitHub Pages y la versión de pruebas) se compila con
    `FIREBASE_KEY_REQUIRED=1`: sin el secreto, la compilación para y no se publica nada.
  - Con el secreto, la app compilada es la misma, byte a byte, que cuando la clave estaba en el código.
  - `tests/claves.test.mjs` falla si un archivo del repositorio vuelve a llevar una clave de API de Google o una clave privada.
- La clave sigue en el historial de git, que no se borra, y en la app publicada, donde tiene que estar. Por eso lo que de verdad
  importa es cómo está restringida en Google Cloud.

Estado a 16-12-2026: hechos los pasos 1 a 3 de abajo y cerrada la alerta, como *Won't fix*. La clave tenía permitidas 25 APIs,
las que pone Firebase al crearla (entre ellas Firebase AI Logic API, que deja usar Gemini); el propietario dejó solo las cinco del
paso 2, con la web de la app. En los 30 días anteriores no había tráfico de Firebase AI Logic ni de Generative Language, y unas
pocas peticiones a otras APIs (BigQuery, Logging, Pub/Sub…) acabaron todas con error. Con las restricciones nuevas, la app y la
versión de pruebas entran y sincronizan.

**Lo que revisa el propietario en Google Cloud** (consola → *APIs y servicios → Credenciales* → «Browser key (auto created by
Firebase)», la que usa la app):
1. *Restricciones de aplicaciones → Sitios web*: solo `https://victorroma01.github.io/*`.
2. *Restricciones de API → Restringir clave*: solo las APIs de Firebase que usa la app. Son Identity Toolkit API y Token Service
   API (Authentication), Cloud Firestore API y Cloud Datastore API (Firestore) y Firebase App Check API. Ninguna más; en
   particular, ni *Generative Language API* ni *Firebase AI Logic API*, que con esta clave dejarían a cualquiera gastar en
   Gemini la cuota del proyecto.
3. Su uso (el panel de *APIs y servicios*, con 30 días; por credencial, en las *Métricas* de cada API): solo tráfico de esas
   APIs, del tamaño de siempre.
4. Si se quiere, bajar la cuota de Identity Toolkit a lo que usa la app (*Cuotas*), contra los intentos de adivinar contraseñas.

**Cerrar la alerta** (*Security → Secret scanning* → la alerta → *Close alert*): GitHub no la cierra sola, aunque la clave ya no
esté en el código. Con la clave restringida como arriba, como *Won't fix*, con un comentario como «Clave web de Firebase:
identificador público de la app, restringido a sus APIs y a su web, con App Check exigido; desde el 15-12-2026 no está en el
repositorio (secreto FIREBASE_API_KEY)». Si se cambia la clave, como *Revoked*.

**Cambiar la clave.** Solo hace falta si su uso no es el esperado o no se puede restringir. Cambia la app publicada, así que va
con la autorización del propietario:
1. En *Credenciales*, crear una clave nueva con las mismas restricciones (pasos 1 y 2 de arriba).
2. Ponerla en el secreto `FIREBASE_API_KEY` y publicar: la siguiente fusión en `main`, o volver a lanzar la última publicación.
3. Esperar unos días a que los móviles tengan la versión nueva (la app avisa) y borrar la clave vieja: desde entonces, la del
   historial ya no vale. Un móvil sin actualizar no podría entrar ni sincronizar hasta actualizarse.
4. Cerrar la alerta como *Revoked*.

### Activar App Check

Estado a 28-11-2026: hechos los pasos 1 a 4. Las métricas de los siete días anteriores daban en Cloud Firestore 732 de 733
peticiones verificadas y en Authentication 11 de 13, ninguna de clientes desactualizados; las dos de Authentication sin token
seguramente fueron del ensayo del paso de las cuentas al dominio nuevo (27-11), que entraba como un móvil. El propietario lo exigió
en los dos el 28-11, hacia las 23:54. El paso 5 es opcional.

1. **Clave de reCAPTCHA Enterprise.** En la consola de Google Cloud, con el proyecto de Firebase (`stratafit-960ec`), la página de
   reCAPTCHA, que ahora se llama *Fraud Defense* (<https://console.cloud.google.com/security/recaptcha>; activa la API si lo
   pide) → *Crear clave*: plataforma *Sitio web*, dominio `victorroma01.github.io`, sin marcar «Usar desafío de casilla de
   verificación» (App Check necesita una clave por puntuación, invisible). No hace falta facturación: sin ella hay cuatro
   umbrales de puntuación (0,1, 0,3, 0,7 y 0,9) en vez de once, y 10.000 evaluaciones gratis al mes (cada token nuevo, una; la
   app pide uno al abrirse con sesión y otro por cada hora que siga abierta).
2. **Registrar la app web.** En la consola de Firebase: *Configuración del proyecto → General → Tus apps*; si no hay una app web,
   *Añadir app → Web* (sin Hosting). Anota su *ID de app* (`1:…:web:…`). Después, *Seguridad → App Check → Apps* → esa app →
   *reCAPTCHA Enterprise* → pega la clave de sitio → *Guardar* (la duración del token, la de serie: 1 hora). Todavía **no** se
   pulsa *Aplicar* en ningún servicio.
3. **Poner los dos valores en la app**: `APP_CHECK = { siteKey: '…', appId: '1:…:web:…' }` en `src/js/cloud/config.js` (no son
   secretos) y publicar la versión. Con ellos, la compilación abre la CSP a reCAPTCHA sola, y las pruebas usan un reCAPTCHA de
   prueba (`tests/browser.py`): no salen a internet.
4. **Mirar antes de exigir.** En *Seguridad → App Check → APIs*, para *Cloud Firestore* y *Authentication* (esta, en beta), las
   peticiones verificadas frente a las que no. Si con la versión nueva en los móviles no aparecen peticiones verificadas, algo
   está mal puesto: Ajustes → Diagnóstico lo dice en la app («App Check»). Cuando casi todas estén verificadas (unos días, con
   todos los móviles ya actualizados), *Aplicar* en cada una; tarda hasta 15 minutos en valer. Desde ese momento, una app sin
   App Check (una versión vieja o un programa) ya no puede usarlas.
5. **Alertas de uso** (opcional): en Google Cloud, *Monitoring → Alertas → Crear política* con la métrica de escrituras de
   documentos de Firestore (por ejemplo, más de 15.000 en un día: el límite del plan Spark es 20.000) y aviso por correo.

## Administración desde GitHub

Flujos de GitHub Actions que se lanzan a mano (Actions → el flujo → *Run workflow*) y usan la cuenta de servicio
(`tools/admin`, con `firebase-admin`, fijado con sus huellas en `tools/admin/package-lock.json`). El usuario no sale en el registro,
que es público: el script lo lee del archivo del evento ([GitHub Actions](desarrollo.md#github-actions)).
Dos se lanzan además solos: la limpieza de cuentas, cada mes, y los fallos de la app, cada día. El último de la tabla no toca Firebase ni usa la cuenta de servicio.

| Flujo | Archivo | Qué hace |
| --- | --- | --- |
| Restablecer contraseña | `admin-contrasena.yml` | Se escribe el usuario. Le pone una contraseña temporal, cierra sus sesiones y marca `mc` en su perfil; la contraseña solo se guarda en `adminInbox`, que el admin ve en Perfil → Administración durante 24 h. Ni ella ni el usuario aparecen en el registro, que es público. |
| Asignar rol | `admin-rol.yml` | Usuario y rol (admin o usuario). Vale la próxima vez que esa persona abra la app. En el registro no sale de quién es la cuenta. |
| Desplegar reglas | `firebase-reglas.yml` | Reglas de Firestore (`tools/admin/reglas.mjs`, con la API de reglas de Firebase; sin firebase-tools, que pide a la cuenta de servicio un permiso más). Al publicar, `pruebas.yml` lo llama tras las pruebas si cambian las reglas o el flujo, y la app no se publica hasta que termina bien (T-24). También a mano, desde `main`. |
| Comprobar Firebase | `firebase-comprobar.yml` | Sin cambiar nada: el secreto, Authentication (cuántas cuentas hay, cuántas son de usuario y cuántas de correo personal, y el acceso con correo y contraseña), la base de datos y su ubicación, y las reglas. Resultado en el resumen del flujo. |
| Limpieza de cuentas | `admin-limpieza.yml` | Cada mes, sola, y a mano (`simulacro`, que es lo que sale puesto, o `aplicar`): [Limpieza de cuentas](#limpieza-de-cuentas). Solo desde `main`. Solo escribe recuentos. |
| Fallos de la app | `errores.yml` | Cada mañana, solo, y a mano (`recoger`, que es lo que sale puesto, o `probar`, que manda uno inventado): lee `appErrors`, junta los iguales sin decir de qué cuenta son, los manda al repositorio privado `stratafit-errores` y los borra ([cómo](../../src/js/system/errores/README.md#cómo-llega)). Usa también el secreto `ERRORES_TOKEN`. |
| Supabase activo | `supabase-activo.yml` | Cada día, solo, y a mano: una llamada mínima a cada función de la Librería de alimentos, para que Supabase no ponga el proyecto en pausa ([cómo](../../src/js/nutrition/v5/README.md#que-el-proyecto-no-se-pare)). Sin secretos. |

Los flujos manuales solo aparecen en Actions cuando están en `main`, y el que va con fecha solo se lanza desde ella.

### Limpieza de cuentas

Desde la V1.0.4 (`tools/admin/limpieza.mjs`; la lógica, pura y con sus pruebas, en `tools/admin/inactivas.mjs` y
`tests/limpieza.test.mjs`). El día 3 de cada mes, de madrugada, y a mano cuando se quiera. Hace tres cosas:

1. **Cuentas sin uso.** Elimina (datos, avisos, chat, productos corregidos, fallos sin recoger, perfil y cuenta de Authentication) las que llevan dos años sin actividad. La
   actividad es lo último de: la última vez que entró, la última vez que renovó la sesión (Authentication anota las dos) y la
   última escritura en su perfil o en su índice. Una app abierta de vez en cuando renueva la sesión, así que basta abrirla
   para que la cuenta siga.
2. **Restos.** Documentos de un `uid` que ya no tiene cuenta de Authentication: lo que deja una eliminación cortada a medias o
   una cuenta borrada desde la consola; y el chat, los productos corregidos y los fallos sin recoger de una eliminada desde la app publicada, que no los conoce.
3. **Contraseñas temporales caducadas** de `adminInbox` que nadie marcó como entregadas.

Frenos: nunca toca a un administrador ni una cuenta sin fechas; no borra nada si Authentication no devuelve ninguna cuenta (un
fallo de lectura no puede pasar por «no hay cuentas»); cada resto se comprueba de nuevo, uno a uno, antes de borrarlo; y si en
una pasada salen más de 25 cuentas o 50 restos, no borra nada y termina en fallo para que alguien lo mire. `simulacro` cuenta
sin borrar. El resumen del flujo solo lleva recuentos (el registro es público) y el identificador técnico de lo que falle.

Antes de la primera pasada de verdad conviene lanzar un `simulacro` a mano y mirar los recuentos.

## El dominio de las cuentas

Firebase identifica cada cuenta por un correo. El de una cuenta de usuario es técnico, `usuario@stratafit-960ec.firebaseapp.com`:
nadie lo ve y nunca se le envía nada. Su dominio es el del propio proyecto de Firebase, que es de la app y no tiene buzones
(`cloud/config`, `TECH_DOMAIN`).

Hasta la V1.0.31 fue `stratafit.app`. Las cuentas se pasaron al de ahora el 27-11-2026, con la V1.0.32 y sin que nadie tuviera que
volver a entrar (cómo se hizo está en el historial de git: `tools/admin/dominio.mjs`). El 25-12-2026, con todas pasadas, el
dominio anterior **dejó de valer en las reglas**: quien creara una cuenta con él podía llevar el usuario de otra persona. Se
quitaron también el flujo y las herramientas del paso. En la app queda un segundo intento de entrar con él (`cloud/auth`, `signIn`;
`OLD_TECH_DOMAIN`), que ya no encuentra a nadie: se quita con la próxima versión.

«Comprobar Firebase» dice cuántas cuentas hay de cada clase, y avisa si aparece alguna con el dominio anterior: no la habría creado
la app y no entra en nada.

## Límites del plan Spark

### El tope de cada cuenta

El espacio gratuito, 1 GiB, es de todas las cuentas. Hasta el 25-12-2026 las reglas ponían 1 MB por documento, pero admitían un
documento por cada año y por cada mes imaginables: una sola cuenta, a propósito, podía llenarlo y dejar a las demás sin sincronizar.
Desde entonces sus datos no pasan de unos 100 MB, doscientas veces lo que ocupa un año de uso intenso (y de unos 250 si alguien los
llena a propósito con caracteres que ocupan tres bytes: las reglas cuentan caracteres):

| Documento | Tope |
| --- | --- |
| `logs` y `hist` de 2026 al año que viene; `meals` de esos meses | 1.000.000 de caracteres, como antes (la app no sube más de 900.000) |
| `logs` y `hist` de 1950 a 2049, y `otros` | 100.000: un cardio se puede apuntar con una fecha antigua |
| `logs` y `hist` de cualquier otro año | 1.000: una fecha mal escrita no para la sincronización de nadie |
| `meals` de 1970 y de 2000 a 2049, y `otros` | 50.000: un móvil puede tener el reloj mal |
| `meals` de otro mes | No se admite |
| `private/avatar` | 150.000 |
| `backup` | 24 trozos de 300.000 |

El año que viene entra solo: las reglas miran la fecha del servidor. Lo que ya esté guardado se puede leer y borrar siempre.

**Lo que las reglas no pueden evitar:**

- Que una cuenta gaste a propósito las 20.000 escrituras o las 50.000 lecturas de un día, que también son de todas: se recuperan al
  día siguiente. Lo dificulta App Check (hay que hacerlo desde la propia app) y lo resuelve el plan de pago.
- Que envíe muchos fallos y sugerencias. Cada uno ocupa unos 3 KB como mucho, pero las reglas no saben contar documentos: solo los
  frena ese mismo cupo diario. Se verían en Administración, que los borra. (Las correcciones de productos sí tienen un tope, diez por
  cuenta, porque cada una va en un hueco con su número.)

### Lo que da de sí

- Cada día, 50.000 lecturas y 20.000 escrituras de Firestore sin coste, para todas las cuentas. Una sincronización sin cambios
  cuesta una lectura (el índice; el perfil se vuelve a leer cada 10 minutos o al volver a la app) y una con cambios, una escritura
  por parte cambiada más el índice. Un día de uso intenso (un entreno, 12 alimentos, agua y peso) son unas 46 escrituras si cada
  cambio se sube por separado, y menos juntándolos (`CHANGE_WAIT`): las escrituras son lo primero que se acaba, con unos cientos de
  usuarios activos al día (unas 430 personas con ese uso intenso, sin juntar nada).
- 1 GiB guardado en total. Un año de uso ocupa unos 450 KB con uso intenso (5 entrenos por semana; 12 alimentos, agua y peso cada
  día) y unos 265 KB con uso normal (medido en la app, noviembre de 2026); con lo que añade Firestore (nombres de campos, índices y
  la copia semanal), unos 0,6 y 0,37 MB: da para unos 1.800-2.900 años de uso en total (por ejemplo, 500 usuarios intensos durante
  unos 3,5 años). El documento más lleno, el historial de un año, ocupa unos 126 KB con uso intenso; admite 1 MB.
- Si un día se superase, Firestore dejaría de responder hasta el día siguiente (la app seguiría en local); no hay cobro posible
  porque no hay tarjeta.
- Notificaciones con la app cerrada o fotos en Cloud Storage necesitarían pasar a Blaze.

Fuentes: [Firebase pricing plans](https://firebase.google.com/docs/projects/billing/firebase-pricing-plans) ·
[Claves de API de Firebase](https://firebase.google.com/docs/projects/api-keys).
