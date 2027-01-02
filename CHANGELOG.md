# Historial de cambios

Todos los cambios importantes de STRATAFIT Training & Nutrition (StrataFit), de la versión más reciente a la más antigua. La serie de prueba
anterior (1.19 – 1.24) está en [docs/tecnica/versiones-de-prueba.md](docs/tecnica/versiones-de-prueba.md).

Cada versión se divide en **Novedades**, **Mejoras**, **Correcciones** e **Interno**. La app enseña los tres primeros apartados en el
aviso de versión nueva y en Ajustes (por eso se escriben para el usuario, en frases cortas); **Interno** es solo para desarrollo.
`build.py` lee este archivo: la versión de `APPV` debe tener aquí su entrada o la compilación se detiene.

Una **revisión** arregla una versión ya publicada sin ser otra. La app enseña entonces una sola tarjeta: los apartados de la
revisión y, debajo, los de la versión que revisa (y los de sus revisiones anteriores), cada uno con el número de la suya
(«Correcciones de la 1.0.31», «Novedades de la 1.0.3»).

- **Desde la 1.0.4**, una revisión lleva una cuarta cifra: 1.0.4.1 es la primera revisión de la 1.0.4, y no hace falta decir
  más. El aviso de versión nueva compara todas las cifras: 1.0.4.1 es posterior a 1.0.4 y anterior a 1.0.5.
- **Las revisiones de la 1.0.3** se numeraron añadiendo una cifra al tercer número (1.0.31) y dicen, antes de su primer
  apartado, «Revisión de la [1.0.3]». La 1.0.32 no llegó a publicarse: pasó a ser la 1.0.4. Desde la 1.0.4, el aviso y
  `build.py` las cuentan como 1.0.3.1 y 1.0.3.2. El de la 1.0.31 instalada solo compara tres números y para él la 1.0.4
  sería anterior. Por eso `version.json` lleva en `version` un texto que ese comparador ve como más nuevo y que se lee como
  la versión («1.0.4 de nov. 2026»: sus tres números son 1, 0 y 2026), y el número de verdad en `number`, que es el que
  miran la 1.0.4 y las siguientes. Así la 1.0.31 instalada también avisa, con las novedades, antes de actualizar.
- Antes del primer apartado, una línea que empieza por «> » es el **titular** de la versión: la app lo enseña encima de sus
  apartados. Una revisión puede llevar el suyo (la 1.0.4.1, «Corrección de errores»); si no lo lleva, su tarjeta enseña el de la
  versión que revisa.

El formato se inspira en [Keep a Changelog](https://keepachangelog.com/es-ES/1.1.0/) y la numeración sigue
[versionado semántico](https://semver.org/lang/es/).

## [1.0.4.3] — 2026-12-25

> Corrección de errores
>
> Arreglos en Entreno rápido, en los mensajes de privacidad y en Nutrición.

### Correcciones
- Entreno rápido: la primera vez, «Ver propuesta» no respondía al tocarlo.
- Los mensajes de «Privacidad y datos» ya no se borran de la lista al volver a abrir la app: ves la respuesta y, si lo escribiste sin
  conexión, se envía al volver la red.
- Nutrición: por la mañana, con la app abierta desde el día anterior, enseñaba lo de ayer como «Hoy».
- Copia de seguridad: dice «Texto copiado» solo si el móvil lo ha copiado.
- Con mala conexión, tocar dos veces «Enviar» o «Cambiar contraseña» ya no lo hace dos veces.
- Con el móvil tumbado y en pantallas estrechas se llega a todas las opciones, y las etiquetas de los ejercicios salen enteras.
- Con un lector de pantalla, los ejercicios de las listas se anuncian como botones.
- Si el móvil tarda en abrir la app, el aviso «StrataFit no ha podido iniciarse» se quita solo en cuanto arranca.

### Interno
- Los fallos que salieron en el análisis técnico del 25-12-2026, arreglados primero en la versión de pruebas ([qué pasaba y cómo
  queda](docs/tecnica/revision-1.0.4.md#la-1043)). `core/ui` pone el botón fijo de una página en el sitio del de antes cuando se pinta otra vez con
  `core/morph`; `core/repair` y `system/report` guardan también los avisos de tipo «p», y los que se perdieron vuelven de la nube; `system/newday`
  (nuevo) pinta el día nuevo al volver a la app; `oneAtATime` (`core/registry`), para las acciones que tardan; y `core/boot` quita al arrancar la
  pantalla de error de `index.html`, si salió por tardar más de 7 s.
- Las reglas de Firestore, más estrictas (25-12-2026, a petición del propietario; la app no cambia). [Un tope por
  cuenta](docs/tecnica/backend.md#el-tope-de-cada-cuenta), de unos 100 MB: antes, una sola podía llenar a propósito el espacio gratuito, que es de
  todas. El usuario de una cuenta de correo personal, que elige su móvil, va con una @ delante en el perfil y en los avisos, para que nadie se haga
  pasar por otra persona ante quien administra. Y el dominio anterior de las cuentas (`stratafit.app`) deja de valer: todas están en el del
  proyecto. Con ello se quitan el flujo y las herramientas que las pasaron, y «Desplegar reglas» queda con las mismas protecciones que los demás.
- El [README](README.md), rehecho y al día (25-12-2026, a petición del propietario): qué hace la app, cómo está hecha y cómo funciona por dentro, con
  un cambio de ejemplo de principio a fin, y 28 capturas de la versión publicada en lugar de las seis antiguas. Las hace `tools/capturas.py`, con una
  cuenta inventada. `tests/readme.test.mjs` falla si lo que cuenta deja de ser verdad (la versión, cuántos ejercicios hay, los módulos que nombra) o si
  las capturas son de otra versión. Y puestos al día los documentos que se habían quedado atrás.
- Versión de pruebas (25-12-2026), sin cambios en la app publicada: **Contacto**, en Perfil, entre Información y «Cerrar sesión», como pidió el propietario.
  Tiene un chat con la administración de la app, que contesta desde Administración → Mensajes, y el correo de la app, `stratafit.support@gmail.com`, que
  abre la app de correo o se copia. El chat dice «Enviado» y «Visto», guarda lo que se escribe sin conexión y lo envía al volver la red, y avisa en Perfil y en el
  globo del icono si hay algo nuevo. Se abre ya pintado, y lo que se escribe y los mensajes suben y bajan a la vez que el teclado, en el iPhone y en Android. Cada conversación es un solo documento de Firestore (`chats/{uid}`), con reglas nuevas que solo se añaden a las que había: cada
  parte puede añadir mensajes suyos y nada más. La borran las dos partes, «Eliminar cuenta» y la limpieza mensual. Los textos legales, en borrador, lo cuentan
  (Aviso legal 1.0.5 y Política de privacidad 1.0.6), sin tener que aceptarlos otra vez. El recorrido, con un paso más: 32 (`src/js/system/contacto`,
  `pruebas/parches/20-contacto.json`; `tests/contacto.py`, también con el emulador de Firebase, y `tests/rules.test.mjs`).
- Versión de pruebas (25-12-2026): una página que se estaba yendo podía volver a abrirse sola encima de la nueva, si justo entonces le llegaba algo de la nube (al
  pasar deprisa de Cuenta a «Eliminar cuenta», por ejemplo). `$` ya no encuentra lo que se va ([por qué](src/js/core/pantallas/README.md); `tests/pantallas.py`).
- Versión de pruebas (25-12-2026): desplazar cualquier página ya no espera a la app. Lo que impide que la página se mueva mientras se arrastra una tarjeta
  estaba puesto en toda la app; ahora, solo en las listas que se pueden ordenar (`src/js/programs/arrastrar`).
- Versión de pruebas (25-12-2026), a petición del propietario: **la app en Android**, a la par del iPhone (`src/js/system/android`, `pruebas/parches/21-android.json`;
  `tests/android.py`). «Atrás» cierra lo de arriba las veces que haga falta: pulsado dos veces seguidas, la segunda salía de la app, porque Chrome se salta las entradas que
  se añaden al historial sin tocar la pantalla. La versión de pruebas se puede instalar, con su manifiesto. Bajar el dedo arriba del todo ya no recarga la app. Y lo que cierra una
  ventana bajándola solo escucha al dedo mientras hay una, y no en todas las páginas, también en el iPhone.
- Versión de pruebas (25-12-2026), a petición del propietario: **una sola opción para los fallos y las sugerencias**. «Informar de un fallo» y «Fallos y sugerencias»
  venían a ser lo mismo. Queda la segunda, en Ajustes → Soporte, en una página: arriba se elige qué se quiere contar y se escribe, y debajo están los avisos enviados con su
  respuesta. El contacto de privacidad abre la misma, y su «←» vuelve al texto legal desde el que se abre; antes, a Ajustes. Se ha quitado lo que sobraba: la otra página, sus
  acciones y las frases que mandaban a ella (`src/js/profile/perfil`, `pruebas/parches/11-perfil.json`; `tests/avisos.py`).
- Versión de pruebas (25-12-2026), a petición del propietario: **Compartir App**, en Perfil, debajo de Contacto. El enlace, por el «Compartir» del móvil, y un código QR con la dirección
  de la app publicada, que lleva a la página para entrar o crear la cuenta. El código lo hace `tools/qr.js`, sin dependencias, y va dentro de la app. El recorrido, con un paso más: 33
  (`src/js/system/compartir`; `tests/compartir.py` y `tests/qr.test.mjs`).
- Versión de pruebas (25-12-2026): en inglés, volver desde una página de dentro (con «atrás» o deslizando) cerraba también la de fuera. Pasa también en la app publicada.
- Versión de pruebas (30-12-2026), a petición del propietario:
  - **El chat, con su página.** «Chat» ya no abre la conversación de golpe: si hay una, sale su fila para entrar, con lo último que se dijo; si no, el botón blanco «Iniciar Chat»
    (`src/js/system/contacto/entrada.js`; `tests/contacto.py`).
  - **Corregir un producto de la Librería.** Al escanear uno que está, si algún valor no es el de su etiqueta se cambia ese valor, y sale así en adelante; antes había que crear el
    alimento entero. Al guardarlo, la ficha no vuelve a preguntar por la etiqueta: se añade con un toque. Es de cada cuenta: la Librería no cambia
    (`src/js/nutrition/v5/fix.js`; `tests/v5_corregir.py`).
  - **Productos verificados.** Lo que corrige un usuario se envía a revisar. La administración lo compara, lo cambia si hace falta y lo verifica, en Administración → Productos por revisar o
    desde la ficha de cualquier producto: entonces sale así para todos, y ya no lo puede cambiar ningún usuario, solo pedir que se revise. No se admiten valores que no puedan ser los de un
    alimento (los kJ en lugar de las kcal, más de 100 g en 100 g…), los raros se preguntan antes, y cada cuenta puede tener diez propuestas a la vez como mucho. Lo exigen también las reglas de
    Firestore, nuevas, que solo se añaden a las que había. La Política de privacidad, en borrador, lo cuenta (1.0.7), sin tener que aceptarla otra vez (`src/js/nutrition/verificar`,
    `pruebas/parches/24-verificar.json`; `tests/verificar.py`, también con el emulador de Firebase, y `tests/rules.test.mjs`).
  - **Los cuadros de texto** (las notas de un ejercicio, los avisos, las respuestas), con la letra de la app en lugar de la de una máquina de escribir
    (`src/css/pruebas/android.css`).
  - **Ajustes**: Datos, lo último, y «Borrar todos los datos», aparte y en un rojo vivo. Para borrar hay que escribir BORRAR, en mayúsculas, y confirmarlo
    (`src/js/profile/perfil/borrar.js`; `tests/borrado.py`).
  - **Registrar cardio**, en su página y con un diseño nuevo: las actividades con su icono (y una más, Escaleras), el tiempo en horas, minutos y segundos, la distancia en
    metros en natación y remo, y las últimas sesiones, para apuntarlas otra vez con un toque (`src/js/workout/cardio`, `pruebas/parches/23-cardio.json`; `tests/cardio.py`).
  - **La ficha de un ejercicio, una sola.** «Cómo se hace» y la ficha eran dos pantallas con el nombre, la imagen y los músculos repetidos. Ahora está todo en una: el vídeo, el nombre y sus
    etiquetas, los músculos, cómo se hace, el consejo y tu mejor marca; y en la Librería, además, las variantes. Se abre al tocar la imagen de un ejercicio, también en Overview, donde no hacía
    nada aunque el recorrido decía que sí. El mapa muscular grande ya no sale (`src/js/library/ficha`, `pruebas/parches/25-ficha.json`; `tests/ficha.py`).
  - **Todo eso, afinado para Android** y visto en un iPhone y en dos Android simulados. Al tocar un campo del cardio no sale el menú de copiar y pegar, y «Otro día» abre el
    calendario. Con el teclado abierto se ven enteras la ventana de borrar y lo que no cuadra al corregir un producto, y los avisos de arriba en toda la app
    (`src/js/system/android/campo.js` y `teclado.js`).
- Versión de pruebas (30-12-2026), a petición del propietario: **las animaciones de los lotes 11 a 20**. Sus 100 fichas están puestas en su ejercicio, con su vídeo y su portada tal cual
  llegaron ([cuáles y por qué](src/js/extras/animaciones/README.md#los-lotes-11-a-20-30-12-2026); `tools/animaciones.py`; `tests/animaciones.py`). Con las de los lotes 01 a 10, son 198.
  - 95 ejercicios que se veían con su figura 3D se ven ya con la suya; el remo con apoyo en pecho, el pullover en polea y la prensa cambian la que tenían por la nueva.
  - **Dos ejercicios vuelven a la librería**, porque su vídeo enseña otro movimiento que el de los que se quedaron con su sitio: los pájaros en polea cruzada y los pájaros con banda.
  - **Diez se cuentan ahora como se ven** en su vídeo, en español y en inglés; por ejemplo, la sentadilla frontal, con los brazos cruzados. También el equipamiento de tres
    ([library/nombres](src/js/library/nombres/README.md); `tests/nombres.py`). Lo guardado de cada cuenta no cambia.
  - Y **el remo alto en máquina**, que llegó suelto y era el último de Espalda con figura 3D. Conserva su nombre, su grupo y su texto
    ([cómo](src/js/extras/animaciones/README.md#el-remo-alto-en-máquina-30-12-2026)). Ya tienen animación todos los ejercicios de Espalda, Pecho y Hombros: 199 en total.
- Versión de pruebas (31-12-2026), a petición del propietario: el jalón con brazos rectos con cuerda se ve como **«Pull over con cuerda»** en toda la app («Rope pullover» en inglés) y se encuentra
  también por el nombre de antes. Los otros cuatro del mismo movimiento se leen también separado («Pull over en polea», «máquina», «mancuerna» y «con barra Z»), igual que su título, su máquina y
  cómo se hace. Solo cambia cómo se ve: su historial, sus récords y los entrenos que los llevan siguen siendo suyos
  ([library/nombres](src/js/library/nombres/README.md#los-pull-over); `tests/nombres.py`).
- Versión de pruebas (30-12-2026), a petición del propietario: **los valores de los alimentos, revisados**. La ficha de un producto de la Librería avisa si sus kcal no son las que salen de sus
  grasas, hidratos y proteínas, y dice las que saldrían: casi siempre es que alguien copió mal la etiqueta (los kJ en lugar de las kcal, un cero de menos). Y si los valores ya llegan
  corregidos, dice desde cuándo y, si son los de una web, de cuál ([cómo](src/js/nutrition/v5/README.md#valores-corregidos); `tests/v5_corregir.py`). Un
  producto que llegaba con cero en todo sin poder serlo sale «Sin valores», con un botón para poner los de la etiqueta, o con los de referencia de ese alimento, y lo dice. Al corregir
  la sal, el sodio de los minerales se quedaba con el de antes: ya no.
- El chat de soporte de la versión de pruebas (31-12-2026), a petición del propietario: es con «Soporte técnico», en lugar de «StrataFit», y lleva su avatar
  (`src/assets/support-avatar.webp`; `src/js/system/contacto/entrada.js`; `tests/contacto.py`).
- Versión de pruebas (31-12-2026), a petición del propietario: **los fallos de la app llegan solos**. La primera vez que algo falla, la app pregunta si puede avisar; si la persona dice que
  sí, envía qué ha fallado, la versión y el tipo de móvil, sin nada que diga quién es, y se cambia en Ajustes → Soporte. Un flujo de GitHub los recoge cada mañana (`tools/admin/errores.mjs`) y
  los lunes, si ha habido alguno, sale un correo con los de la semana. Una regla nueva en Firestore (`appErrors`) y cuatro frases en la Política de privacidad, 1.0.8, en borrador
  ([cómo](src/js/system/errores/README.md); `tests/errores.py`, `tests/errores.test.mjs`, `tests/rules.test.mjs`).
- Versión de pruebas (31-12-2026), a petición del propietario: **Administración ya no dice quién es quién**. En lugar de la lista de cuentas, con el sexo y el móvil de cada una, solo cuántas
  hay, cuántos hombres y mujeres y cuántas usan iPhone o Android. Los números los da el servidor: al móvil del administrador no llega el perfil de nadie
  ([cómo](src/js/account/cuentas/README.md); `tests/cuentas_totales.py`).
- Librería de la versión de pruebas (31-12-2026), a petición del propietario: **solo comida, bebida y suplementos**. Se repasó entera: 680 fichas que no eran nada de eso (pienso, cuadernos,
  medicamentos, juguetes, detergentes, tabaco) se han borrado del servidor, y 400 dudosas o de prueba ya no se enseñan
  ([con qué criterio](src/js/nutrition/v5/README.md#solo-comida-bebida-y-suplementos)). La app no cambia.
- Versión de pruebas (30-12-2026): lo que se borraba de la cuenta podía volver a subir, si la app sincronizaba justo mientras lo borraba, también con el consentimiento ya retirado. Ahora se
  borra de una vez y con la sincronización parada ([qué pasaba](pruebas/README.md#borrar-los-datos); `pruebas/parches/22-borrado.json`; `tests/borrado.py`). Pasa también en la app publicada.
  `tests/syncfuzz.py` se pasa ya en las dos versiones.
- `tests/arreglos.py` lo comprueba todo en las dos versiones, tocando los botones donde se ven. `tests/layout.py` mira también en la app publicada el
  móvil tumbado, las etiquetas partidas y lo que se toca (que se llegue y que nada lo tape), y ocho pantallas más, las que salen tocando algo dentro
  de otra (`INNER_SCR`, en `tests/shots.py`).
- Versión de pruebas (02-01-2027), a petición del propietario: **la revisión quincenal de las kcal**, en Nutrición (`src/js/nutrition/quincena`, `pruebas/parches/29-quincena.json`;
  `tests/quincena.py`, `tests/quincena.test.mjs`). Cada 15 días mira el peso, si se va hacia el objetivo al ritmo previsto y si se cumplen las kcal y los macros, y propone kcal nuevas si hacen falta;
  se cambian solo si la persona quiere. Si no se han cumplido, no las toca: dice qué falla. Corrige la mitad de la diferencia y un 10 % como mucho, y nunca propone bajar del metabolismo basal ni de
  1.200 kcal en una mujer o 1.500 en un hombre ([de dónde sale cada número](src/js/nutrition/quincena/README.md#de-dónde-sale-cada-número)).
- Versión de pruebas (02-01-2027), a petición del propietario: **las kcal de un objetivo para perder peso tienen el mismo mínimo que la revisión**, 1.200 en una mujer y 1.500 en un hombre; hasta ahora solo era de 800. Quien ya
  gasta menos se queda en lo que gasta. «Mi nutrición» dice por qué, y a mano se sigue poniendo lo que se quiera ([cómo](src/js/nutrition/quincena/README.md#el-mínimo-de-kcal)).
- Versión de pruebas (02-01-2027), a petición del propietario: **los textos legales dicen que todo son propuestas** y que hay que consultar siempre a un profesional. El borrador del Aviso legal (1.0.6, apartado 8) lo
  dice en general, de las kcal y la revisión quincenal (un nutricionista u otro profesional) y de las imágenes y los vídeos de los ejercicios (preguntar o informarse antes de hacerlos). El de la Política de privacidad
  (1.0.9) añade qué se guarda de una revisión ([qué dicen](src/js/nutrition/quincena/README.md#en-los-textos-legales)).
- Versión de pruebas (01-01-2027), a petición del propietario: **revisión general y más rendimiento, en el iPhone y en Android**, sin quitar ninguna función
  ([los números](docs/tecnica/rendimiento.md#la-versión-de-pruebas-partida-en-archivos-el-01-01-2027)).
  - **En el formato de la app publicada**: el código partido en archivos, con lo poco usado aparte, y su propio service worker. Se descarga la mitad, se abre de lo guardado, también sin
    conexión, y se pone al día sola ([cómo](src/js/system/paquete/README.md); `tests/paquete.py`). En español ya no se descarga el inglés.
  - **Más fluida**: la ficha de un ejercicio entra sin que la frene su vídeo, que espera a que haya llegado; el menú ☰ da un tirón la mitad de largo en el iPhone, y se ve igual; el mapa muscular de la
    primera ficha ya está hecho también desde Overview y el entreno; y empezar un entreno pinta la pantalla una vez, y no dos.
  - Antes de recargar se espera también a lo que acaba de pedir guardar la misma acción ([core/persist](src/js/system/paquete/README.md#la-versión-nueva)). No pasaba en ninguna de la app, pero sí en
    `tools/abrir.py`, que una de cada diez veces abría sin sus datos de prueba.
  - `tests/perf_uso.py` mide en qué se va el tiempo al abrir y al usar una compilación. `tests/walk.py` vale ya para comparar dos versiones de pruebas. Y las pruebas con fechas escritas fijan el
    día de la página (`on_day`): con el año nuevo fallaban sin que nada hubiera cambiado.
  - Una prueba que se queda colgada dice en qué línea estaba y se repite una vez ([por qué](docs/tecnica/pruebas.md#en-github)): el WebKit de Linux se para a veces con los vídeos
    de los ejercicios, y una de ellas dejó sin acabar la publicación de ese día.
  - Al publicar, GitHub Actions descarga después las dos páginas de la web y comprueba que son las que se acaban de compilar.

## [1.0.4.2] — 2026-11-28

> Entreno rápido
>
> Un entreno a la medida del tiempo que tienes y un temporizador WOD más claro.

### Novedades
- Entreno rápido, en Workout: dices cuánto tiempo tienes (de 10 a 90 min), qué músculos quieres trabajar y cuánto tiempo a
  cada uno, y si entrenas en el gimnasio o en casa, y la app monta un entreno que cabe en ese tiempo, con superseries y
  descansos cortos. «Otra propuesta» cambia los ejercicios, y el entreno no toca tu programa.

### Mejoras
- Temporizador WOD: antes de empezar, cada modo se ve como va a ser: una esfera con lo que dura en AMRAP, EMOM (partida en
  sus rondas) y For time, y en Tabata, cada trabajo y cada descanso en una línea. Los números se cambian con − y + o
  escribiéndolos, y la cuenta atrás se elige con un toque.

### Interno
- Versión de pruebas (25-12-2026): los fallos que salieron al analizar la app entera, como pidió el propietario. Casi todos estaban también en la app
  publicada, donde los arregla la [1.0.4.3](#1043--2026-12-25).
- Versión de pruebas (25-12-2026): una cuenta con correo personal no se podía eliminar (decía que la contraseña no era correcta), y dos toques seguidos en
  «Reenviar» o en «¿Has olvidado la contraseña?» pedían dos correos (`account/correo`; `tests/cuenta_correo.py`).
- `tests/layout.py` solo medía de verdad las primeras pantallas: el menú se quedaba abierto y tapaba las demás. Ya no; las 61 de la app publicada
  están bien. En la versión de pruebas mira además, también con el móvil tumbado, que no se parta ninguna etiqueta, que se llegue a todo lo que se
  toca y que nada lo tape. Y `tests/memoria.py`, nueva, comprueba que la memoria no crece con el uso.
- GitHub Actions, más cerrado: las acciones, fijadas a su código exacto; `firebase-admin`, con su versión y sus huellas (`tools/admin/package-lock.json`);
  cada flujo, con el permiso justo y sin guardar su token; y «Restablecer contraseña» y «Asignar rol» ya no dejan escrito el usuario en su registro,
  que es público ([GitHub Actions](docs/tecnica/desarrollo.md#github-actions); `tests/flujos.test.mjs`).
- Versión de pruebas (24-12-2026), sin cambios en la app publicada: los logros, en el Dashboard y ya no en Perfil, como pidió el propietario. Debajo de
  las cuatro cifras, la última medalla, con su día y cuántas se llevan, y «Ver todos», que abre su página. Hay catorce logros exclusivos, uno por cada
  día señalado (Navidad, Año Nuevo, Reyes, el aniversario del primer entreno…): solo se consiguen entrenando ese día, y cada año trae el suyo. Se dan
  por la fecha de los entrenos y se guardan con los demás; la app publicada no los conoce y no les hace caso. Las 39 medallas son las que mandó el
  propietario, recortadas de sus láminas (`tools/logros.py`, `src/assets/badges`), y el metal de cada una es su dificultad. La página tiene dos partes:
  los 25 permanentes, con lo que falta para cada uno, y los 14 exclusivos, con su año. Al ganar una, se abre en grande y se celebra: la medalla,
  en tres dimensiones, que se puede girar con el dedo, y el confeti de su día o de su metal (`celebracion.js`, `escena.js` y `confeti.js`). El recorrido, con un paso más: 31 (`src/js/extras/logros`,
  `pruebas/parches/19-logros.json`; lo comprueba `tests/logros.py`).
- Versión de pruebas (24-12-2026), sin cambios en la app publicada: en el resumen de un entreno, con Cristal, detrás de «+5 % volumen» y los demás datos
  de «Frente al entreno anterior» salía un recuadro gris (`src/css/pruebas/cristal.css`).
- Versión de pruebas (24-12-2026), sin cambios en la app publicada: la cinta de abajo a la izquierda dice «Versión de prueba»; antes, con la sesión
  iniciada, «Pruebas · Supabase». Sigue abriendo el diagnóstico.
- Versión de pruebas (24-12-2026), sin cambios en la app publicada: optimizada al máximo, como pidió el propietario, midiendo cada cambio de
  pantalla en el simulador del iPhone ([los números](docs/tecnica/rendimiento.md#la-versión-de-pruebas-al-máximo-el-24-12-2026)). El iPhone
  tarda sobre todo en pintar, y pintaba dos y tres veces lo mismo:
  - Las pestañas cambian al momento, como en las apps del iPhone; antes se fundían (`core/pantallas`).
  - Una página que deja su sitio a otra conserva su capa ya pintada; la nueva va en otro elemento. Al volver de Overview, la pestaña está quieta
    debajo, como al volver con el dedo.
  - Empezar y acabar un entreno, con un velo que se aclara en lugar de un fundido.
  - Lo que se mueve lleva siempre un `transform`, también quieto: sin él, el iPhone pintaba la página entera otra vez al empezar y al llegar.
  - El cuerpo de los mapas musculares se dibuja una vez y se guarda; se ven igual (`extras/mapa`, nuevo; `tests/mapa.py`). Y detrás de las fotos de
    los ejercicios ya no hay un degradado que no se veía.
  - «Añadir alimento» sube de una pieza: animaba sus sesenta filas a la vez.
  - Con un entreno en marcha, las flechas de la serie en curso ya no obligan a pintar la página cincuenta veces por segundo; se ven igual
    (`css/pruebas/entreno`).
  - La barra crece al tocarla sin que haya que pintarla otra vez, y el lienzo de la gota no se crea en cada toque.
  - Al pasar de una página a otra, el iPhone pinta solo lo que cambia: antes pintaba entre cuatro y seis pantallas enteras, y ahora, entre dos y
    cuatro. La ficha de un ejercicio abre con cinco veces menos parón, y volver de ella, con siete ([las causas](docs/tecnica/rendimiento.md#lo-que-se-pintaba-de-más)).
  - Overview y Evolución del peso van con el dedo como las demás páginas, sin recolocarse en cada movimiento.
- Versión de pruebas (24-12-2026), sin cambios en la app publicada: el estilo Cristal, sin niveles. Es siempre el que era «Máximo», y en Ajustes →
  Estilo solo se elige entre Cristal y Clásico, como pidió el propietario. El nivel guardado en cada cuenta no cambia, porque la app publicada sí
  los lleva. Y «Cerrar sesión», en Perfil, en un rojo vivo.
- La app se llama ahora STRATAFIT Training & Nutrition, por decisión del propietario (24-12-2026), y «StrataFit» queda como abreviatura. El
  nombre completo va en el README, en la licencia y en la versión de pruebas: en los textos legales (Aviso legal 1.0.4, Política de privacidad
  1.0.5 y consentimiento 1.0.2, en español y en inglés; solo cambia el nombre, así que lo aceptado sigue valiendo), en la bienvenida, en los
  avisos de la cuenta y en lo que se comparte. El logo, donde sale la versión y lo que se lee debajo del icono siguen con StrataFit. La app
  publicada no cambia (`src/js/system/nombre`, `pruebas/parches/17-nombre.json`; lo comprueba `tests/nombre.py`).
- Las pruebas en el motor de Safari guardan de una ejecución para otra los paquetes del sistema que piden (140 MB): el 23 y el 24-12-2026 la
  descarga dejó tres veces al trabajo sin tiempo. Si no acaba, la siguiente sigue donde se quedó. La app no cambia.
- Versión de pruebas (23-12-2026), sin cambios en la app publicada: la barra de pestañas, como la del iPhone, a partir de una grabación que
  mandó el propietario. Con el estilo Cristal, el vidrio queda solo en ella y en la de los mandos del entreno: las ventanas, los avisos, los
  menús, el botón de volver y la tarjeta fija de Nutrición van lisos, para que la app vaya más fluida. La barra casi no desenfoca, así que se
  intuye lo que pasa por debajo, y ya no se encoge al bajar. Al tocarla, la marca de la pestaña abierta se vuelve una gota de vidrio que va con
  el dedo, o viaja a la pestaña elegida, agranda y colorea lo que tiene dentro y dobla la luz en su canto. Se dibuja con la tarjeta gráfica, y
  solo mientras se toca (`src/js/profile/cristal`, catorce parches; lo comprueban `tests/cristal.py` y `tests/gota.py`).
- La prueba de la app abierta dos veces (`tests/storage.py`) espera a lo que la ventana recién recargada guarda sola al arrancar: según lo que
  tardara cada ordenador, fallaba a veces en Firefox. La app no cambia.
- Versión de pruebas (23-12-2026), sin cambios en la app publicada: el Aviso legal (1.0.3) y la Política de privacidad (1.0.4) dicen que el
  contacto está en Ajustes → Fallos y sugerencias, que es donde está ahora, con permiso del propietario. No hay que volver a aceptarlos:
  haber aceptado las condiciones 1.0.2 sigue valiendo. Siguen siendo borradores (`pruebas/parches/11-perfil.json`; lo comprueban
  `tests/perfil.py`, `tests/privacidad.py` y `tests/cuenta_correo.py`).
- Versión de pruebas (23-12-2026), sin cambios en la app publicada: Medidas, rehecha con el modelo del propietario y con su visto bueno
  sobre capturas. Al entrar salen ya las ocho partes del cuerpo, cada una con su cinta, su última medida y lo que ha cambiado. Al tocar
  una, su gráfica, dónde va la cinta por los tres lados, cómo se mide y sus registros; «Nuevo registro» las pide todas, con lo que medían
  antes al lado. También la ficha de Perfil, con Datos biométricos y Medidas en dos filas, y Datos biométricos: primero el gasto diario y,
  debajo, cada dato en su fila, con la actividad y el objetivo a la vista. Los datos, los de siempre (`src/js/profile/perfil`; las fotos,
  en `src/img/cuerpo`, solo en la versión de pruebas; lo comprueban `tests/medidas.py` y `tests/perfil.py`).
- Versión de pruebas (23-12-2026), sin cambios en la app publicada: el estilo Cristal, más cerca del Liquid Glass del iPhone, como pidió el
  propietario, y con lo que recomienda Apple. El vidrio queda para lo que flota (la barra de pestañas, el botón de volver, las ventanas,
  los avisos y los mandos del entreno), con una sola receta; las tarjetas, las páginas y la ventana de añadir comida, lisas. Se lee con
  cualquier cosa detrás: con todo blanco por debajo, el texto conserva un contraste de 4,5 en los tres niveles. Lo que se toca se enciende,
  y las esquinas van a la par. La barra se encoge al bajar; el botón de volver se queda arriba con el título de la página; y las casillas
  de Ajustes son interruptores. El menú ☰ se queda como era. Con un aviso abierto, los desenfoques ocupan un 22 % de la pantalla y antes,
  un 124 % (`src/js/profile/cristal`, doce parches; lo comprueba `tests/cristal.py` y lo mide `tests/perf_cristal.py`).
- Versión de pruebas (23-12-2026), sin cambios en la app publicada: Perfil y Ajustes, con otro reparto, como pidió el propietario.
  Al final de Perfil, Información (Privacidad y Aviso legal) y «Cerrar sesión», que salen de Ajustes. Ajustes se abre con su icono,
  sin la palabra; el icono es una rueda dentada, porque el de antes parecía un sol, y lleva un punto si hay una respuesta nueva. En
  Ajustes, Soporte, con «Informar de un fallo», «Fallos y sugerencias» y «Diagnóstico». El recorrido lo cuenta así: 30 pasos.
- Versión de pruebas (23-12-2026), sin cambios en la app publicada: el remo con mancuerna (L02-04), con la animación corregida que
  entregó el propietario, de pie y con la mano en el respaldo del banco a 45°. Su consejo y cómo se hace cuentan esa variante, en
  español y en inglés. `tools/animaciones.py` lee también el manifiesto de una entrega de una sola ficha.
- Versión de pruebas (23-12-2026), sin cambios en la app publicada: con Cristal, una página tapa del todo la pestaña de la que sale.
  En el iPhone del propietario, desde la fluidez entre pantallas del 22-12, el desenfoque no volvía al llegar la página y la pestaña
  se leía detrás del texto.
- Versión de pruebas (22-12-2026), sin cambios en la app publicada: la fluidez entre pantallas y la del recorrido, como pidió el
  propietario. Las pestañas se funden y, al volver a una con la barra, sigue donde se dejó. Overview, las páginas y sus subpáginas
  entran por la derecha con su botón fijo y, al volver o cerrarlas, se van por donde vinieron; las ventanas de abajo bajan al
  cerrarse, y el menú ☰ se queda debajo de la página que abre. Se mueven capas ya pintadas y sin desenfoques, y la pantalla nueva se puede tocar desde el primer momento
  (`src/js/core/pantallas`, dieciséis parches; lo comprueba `tests/pantallas.py`). Un paso del recorrido tarda la mitad, 0,38 s,
  también a 30 fotogramas por segundo: la pantalla, el texto, la página y el foco cambian a la vez. Las miniaturas de las animaciones
  del día se piden antes de abrir Overview. `tests/perf_pantallas.py` mide las dos cosas
  ([lo medido](docs/tecnica/rendimiento.md#la-fluidez-de-la-versión-de-pruebas-el-22-12-2026)).
- Versión de pruebas (22-12-2026), sin cambios en la app publicada: Perfil, más simple e intuitivo, como pidió el propietario
  (con su visto bueno, sobre capturas). Donde había ocho tarjetas, dos de ellas desplegables, ahora todo cabe en una pantalla y
  se abre con un toque: la ficha (la foto, el usuario, sus entrenos y sus tres datos, que llevan a Datos biométricos) y, en una
  lista, los logros, el análisis mensual y los fallos y sugerencias. El plan ya no sale aquí: se ve y se cambia en Workout.
  «Ajustes», arriba a la derecha; «Exportar datos (CSV)», en Ajustes, junto a la copia de seguridad; y Datos biométricos, en su
  propia página, con las medidas dentro. Al tocar la foto se cambia o se quita, y en un aviso nuevo, «Fallo» queda centrado en su
  botón. El recorrido, con un paso menos: 29. Los datos y su manejo, los de siempre (`src/js/profile/perfil`, siete parches; lo
  comprueba `tests/perfil.py`).
- Versión de pruebas (22-12-2026), sin cambios en la app publicada: la portada de Entreno rápido, como la de dentro de Entrenos a la
  carta, con el visto bueno del propietario. Es más alta, con las cifras abajo y la foto encuadrada por la cabeza y lo que se levanta;
  antes, en una franja baja, la foto se quedaba sin cabeza. Las 29 fotos que puede llevar tienen su foco (`src/js/routines/carta`, dos
  parches de `routines/fast`; lo comprueba `tests/carta.py`).
- Supabase no se para por falta de uso (22-12-2026), con el visto bueno del propietario: cada día, un flujo de GitHub Actions llama a las
  funciones de la Librería de alimentos, sin sesión, sin leer datos y sin secretos. De paso avisa si el proyecto está en pausa o si
  la API contestara a quien no tiene sesión (`tools/supabase_activo.mjs`; lo comprueba `tests/supabase_activo.test.mjs`).
- Revisión general del código (22-12-2026), como pidió el propietario, sin cambios en la app publicada, que sale igual, byte a
  byte. Lo que se corrige y lo que mejora, en la versión de pruebas:
  - **La Librería de alimentos ya no dice que la sesión ha caducado si lo que falla es la red.** Al no poder renovar la sesión con
    Firebase por falta de cobertura, pedía volver a entrar; ahora lo dice como lo que es, con «Reintentar». Y si el proyecto de
    Supabase está en pausa, «La Librería no está disponible ahora mismo» (`nutrition/v5/request`; lo comprueba
    `tests/nutricion_v5.py`).
  - **Al volver a abrir la app se sincroniza antes**: el token de App Check se guarda en el móvil mientras vale (una hora) y no hace
    falta cargar reCAPTCHA otra vez. Si Firebase lo rechaza, se pide otro y la petición se repite sola
    (`src/js/cloud/appcheck-guardado`; lo comprueba `tests/appcheck_guardado.py`).
  - **El código, en piezas más pequeñas.** Las llamadas a la Librería, que iban en un módulo con lo guardado y los errores, están en
    `api`, `request` y `cache`; la pestaña, en `library`, `detail`, `recent` y `messages`. El diagnóstico de Supabase, un archivo de
    1.700 líneas fuera de las comprobaciones, son seis módulos en `src/js/system/supabase`, con ellas; de paso, la pantalla ya no
    se queda encendida si la prueba de carga no llega a empezar.
  - **Los parches**, un archivo por cosa en `pruebas/parches/`, en lugar de uno con todos; `tools/parches.js` dice qué módulos cambia
    cada una.
  - **La documentación, para quien llega nuevo**: `docs/tecnica/empezar.md`, la guía de entrada; el README, más corto, con la historia
    de las versiones aparte (`docs/tecnica/historia.md`); y el de la versión de pruebas, con una tabla de lo que lleva, cómo funciona
    y cómo se añade o se publica algo. `tools/abrir.py` abre la app en un ordenador con una cuenta de prueba y datos inventados.
  - **En un iPhone estrecho (de 375 px o menos), Perfil ya no se mueve hacia los lados** con Datos biométricos abierto. En Safari,
    el texto de la actividad elegida, más ancho que su campo, ensanchaba la página. Y en uno de 320 px, un peso con decimales se ve
    entero.
  - **Más comprobaciones**: los tamaños de pantalla, la accesibilidad y el contraste, también en la versión de pruebas y con sus
    pantallas (de ahí salen lo de Perfil y que los dos enlaces de Open Food Facts se tocan ahora en 24 px de alto); y
    `tests/enlaces.test.mjs`, que ningún enlace de la documentación lleve a algo que no existe.
  - **Las pruebas de GitHub, en la mitad de tiempo**: la batería va en dos partes a la vez, la app publicada y la versión de
    pruebas (`SF_PARTE` en `tests/run.sh`), y `tests/a11y.py` mide las zonas táctiles con muchos menos toques.
  - **Qué se puede mejorar** (`docs/tecnica/mejoras.md`): los sitios del código donde más cuesta entrar, que no se han tocado porque van
    en la app publicada, con lo que haría en cada uno y cómo comprobarlo sin riesgo.
- Versión de pruebas (17-12-2026), sin cambios en la app publicada: Entrenos a la carta con las tarjetas como las de
  Programas, como pidió el propietario. Cada rutina, una tarjeta del mismo tamaño (casi 16:9 en un móvil), con más foto, el
  nombre de 24 px con su nivel a la derecha y debajo sus grupos y sus cifras; dentro, en su vista previa, la portada igual de
  alta, con las cifras abajo. Las fotos, encuadradas en lo que importa (la cara y lo que se levanta), cada una con su foco, en
  lugar de por el centro, que dejaba fuera mancuernas y cabezas (`src/js/routines/carta`, tres parches de
  `routines/ondemand`; lo comprueba `tests/carta.py`).
- Versión de pruebas (17-12-2026), sin cambios en la app publicada: el recorrido nuevo, como pidió el propietario. Treinta
  pasos en seis apartados (Workout, Programas, Nutrición, Dashboard, Perfil y Ajustes) en lugar de cinco, con lo nuevo de la
  versión de pruebas (Overview con los vídeos, mover arrastrando, el Híbrido ondulante, el botón + y la Librería, Datos
  biométricos con las medidas, el estilo) y abriendo él solo Overview, Programas y Ajustes. Fluido: el foco se desliza de una
  parte a otra y la sigue al desplazarse la página, el texto cambia con un fundido y la página se desplaza suave; sin
  animaciones si se piden. «Omitir» siempre arriba de la tarjeta, «Atrás», las marcas de cada apartado, deslizar la tarjeta,
  las flechas, Escape y «atrás» del sistema (`src/js/system/recorrido`, cuatro parches de `system/tour`; el botón + se queda
  debajo para su paso; lo comprueba `tests/recorrido.py`).
- Versión de pruebas (17-12-2026), sin cambios en la app publicada: Perfil → Datos biométricos, más claro y con las medidas
  dentro, como pidió el propietario. Medidas deja de ser una fila de Perfil y es el último apartado de la tarjeta, con la
  fecha de la última. Cerrada, la tarjeta dice la edad, la altura y el peso; abierta, el sexo en dos botones, los tres datos
  con su unidad, la actividad y el objetivo con lo que significan (sin cortarse) y el gasto diario estimado en una barra:
  el metabolismo basal y lo que suma la actividad. Los datos y su manejo, los de siempre (`src/js/profile/biometricos`, tres
  parches de `profile/home`; lo comprueba `tests/biometricos.py`; desde el 22-12, en `profile/perfil` y `tests/perfil.py`). Y en Ajustes, con solo el tema oscuro, «Tema y estilo»
  pasa a ser «Estilo», con «Cristal» o «Clásico» y sin el tema (tres parches del tema oscuro).
- Versión de pruebas (17-12-2026), sin cambios en la app publicada: las animaciones corregidas que entregó el propietario.
  L08-08 («Aperturas en suelo con mancuernas»), sobre negro puro, sin la caja gris; L07-01 a L07-03 (los press inclinados con
  mancuernas), con la figura más grande, como en el resto; y L04-06 («Elevaciones laterales»), la V4, con sus dos posturas
  nuevas. Mismos ejercicios e identificadores; sus portadas, del primer fotograma. `tools/animaciones.py --sustituir` para si
  la entrega llama a una ficha de otra forma que la app, y quita los retoques de los archivos sustituidos; lo comprueba
  `tests/animaciones.test.mjs` (21 sustituidas).
- Versión de pruebas (17-12-2026), sin cambios en la app publicada: las animaciones, retocadas tras revisarlas (lo pidió el
  propietario, puntos 2, 4 y 5 de la revisión). Las 100 portadas son ahora el primer fotograma de su vídeo, a 960 × 540 y en
  WebP: la app ya no salta al pasar de la portada al vídeo (en «Rueda abdominal» se notaba) y todas tienen el mismo tamaño.
  Pesan entre 6 y 20 KB, 1,1 MB en total en vez de 2,8. Los 10 vídeos del lote 08, exportados con mucha más calidad de la
  necesaria (CRF 9), van comprimidos otra vez con CRF 17, como el resto: los mismos 168 fotogramas, 60 FPS y duración, y
  1,1 MB en vez de 2,7. Con todo, 13,4 MB en vez de 16,8. `tools/animaciones.py --portadas-del-video` y `--recomprimir`
  (y, desde ahora, cada entrega importada lleva la portada de su primer fotograma); lo comprueba `tests/animaciones.test.mjs`.
  La caja gris de L08-08 y la figura pequeña de L07-01 a L07-03 (puntos 1 y 3) esperan la entrega corregida.
- Versión de pruebas (17-12-2026), sin cambios en la app publicada: la app se abre siempre en Workout al abrirla cerrada, y
  Ajustes ya no tiene «Al abrir la app». Al volver a ella sin cerrarla sigue donde estaba, y los accesos directos del icono,
  igual. La pestaña elegida en la app publicada se queda guardada (`src/js/profile/inicio`, 3 parches; lo comprueba
  `tests/inicio.py`).
- Versión de pruebas (16-12-2026), sin cambios en la app publicada, lo que pidió el propietario con las correcciones de las
  animaciones:
  - Las correcciones de los lotes 01 (R4: L01-05, L01-06, L01-07 y L01-09), 09 (L09-08, L09-09 y L09-10) y 10 (V15: L10-01
    y L10-03 a L10-10) sustituyen los archivos de esas 16 fichas, por su ID (`tools/animaciones.py --sustituir`); L10-02 sigue
    con los de L09-10.
  - L08-04 va con el cruce de poleas de siempre, el de las poleas altas (`--anadir`). L08-02 va con un cruce de poleas nuevo,
    el de las poleas a la altura de los hombros (`--revincular`), con su consejo y cómo se hace, su figura y su inglés. Quedan
    101 animaciones vinculadas, ninguna sin vincular.
  - Los once ejercicios vinculados a mano se ven, en toda la app, con el nombre de su lote («Press banca con barra», «Cruce
    de poleas alto»…), también en inglés. Su nombre de siempre, que es lo que guarda la app, no cambia
    (`src/js/library/nombres`, 13 parches).
  - Solo el tema oscuro: la app siempre en oscuro y Ajustes sin elegir el tema; el icono de la app sigue al tema del móvil. El
    tema elegido en la app publicada se queda guardado (`src/js/profile/tema`, 10 parches).
  - Lo comprueban `tests/nombres.test.mjs`, `tests/nombres.py`, `tests/tema.py` y los de las animaciones.
- Versión de pruebas (16-12-2026), sin cambios en la app publicada: la edad mínima, 18 años, como decidió el propietario el
  05-12 (la versión de pruebas seguía con 16). La casilla de las condiciones («Tengo 18 años o más…»), su aviso si falta, las
  condiciones de uso 1.0.2 y la Política de privacidad 1.0.3 (los menores), también en inglés. Las condiciones se vuelven a
  aceptar (solo vale la 1.0.2: quien las aceptó con 16 años confirma los 18), y el aviso de la pantalla de la aceptación dice
  qué ha cambiado: las condiciones, el consentimiento o los dos. La app publicada da por buena la 1.0.2 y el borrador 1.1 de V5
  la pedirá otra vez. La sesión de las pruebas lleva las condiciones 1.0.2 (`src/js/account/privacidad`, 8 parches más; lo
  comprueba `tests/privacidad.py`).
- Versión de pruebas (16-12-2026), sin cambios en la app publicada: la protección de datos al día (lo pidió el propietario,
  con el ejemplo de otras apps de entrenamiento). El consentimiento para los datos de salud pasa a la versión 1.0.1. Es más
  detallado: aparte de las condiciones, para una sola finalidad, qué datos son, para qué no se usan, qué va a la Librería, cómo
  retirarlo y la AEPD. Su casilla dice qué abarca y que se puede retirar, y se vuelve a pedir a quien dio el 1.0, con un aviso de
  que se ha ampliado. La Política de privacidad pasa a la 1.0.2: la Librería de alimentos en Supabase (qué se envía, los
  contadores con huellas y cuánto duran, que no se guarda lo buscado, Supabase como encargado y sus transferencias), lo que guarda
  Nutrición V5, las animaciones en el dispositivo y dos tarjetas nuevas. También en inglés. Siguen siendo borradores. La versión
  1.0.1, y no 1.1, para no confundirse con la del borrador de los textos de V5 (PR #104 y #112). La sesión de las pruebas lleva
  el 1.0.1, que valen las dos apps (`src/js/account/privacidad`, 24 parches; lo comprueba `tests/privacidad.py`).
- Pruebas de la versión de pruebas: las miniaturas de las animaciones (`tests/animaciones.py`) y los iconos de las categorías
  de la Librería (`tests/nutricion_v5.py`) se comprueban cuando sus imágenes han cargado, en lugar de tras un tiempo fijo, que
  en Firefox a veces no bastaba (la prueba informativa de la CI fallaba de vez en cuando).
- Versión de pruebas (16-12-2026), sin cambios en la app publicada: en Programas, las tarjetas de los programas, más grandes
  (lo pidió el propietario). Pasan de 112 px de alto a casi 16:9 (203 px en un móvil de 390 px; entre 180 y 240), con más foto
  a la vista y el nombre de 24 px. Antes medía 17 px: su clase `.fs-17` lleva `!important` y la regla de 21 px de
  `css/79-workout-hub` nunca llegaba a aplicarse. En una pantalla estrecha, el nombre pasa a dos líneas en lugar de cortarse
  (`src/css/pruebas/programas.css`; lo comprueba `tests/ondulante.py`).
- Versión de pruebas (16-12-2026), sin cambios en la app publicada: 9 animaciones más, las que el propietario confirmó a mano
  (el mismo movimiento con otro nombre en la librería): Flexiones con manos elevadas, Flexiones con pies elevados, Press banca,
  Press inclinado barra, Press banca mancuernas, Press inclinado mancuernas, Aperturas mancuernas, Remo mancuerna y Fondos.
  Ya son 100 de las 101 fichas; L08-04 («Cruce de poleas alto») sigue sin vincular hasta que decida. Los archivos, tal cual
  llegaron (`tools/animaciones.py --vincular`).
- Revisado lo nuevo de la versión de pruebas del 16-12-2026: mover arrastrando, las animaciones de los lotes 01 a 10 y el menú
  del botón +. Se ha corregido el parpadeo al soltar una tarjeta y se han hecho más fluidos el arrastre y el menú. Además, el
  reproductor de las animaciones busca sus vídeos solo en la hoja, no en toda la página, cada vez que esta cambia. Queda
  apuntado, para llevarlo a la app publicada, que su service worker guarda sin tope los vídeos y las portadas que se ven y
  vuelve a preguntar por ellas a la red
  ([src/js/extras/animaciones/README.md](src/js/extras/animaciones/README.md#para-llevarlo-a-la-app-publicada)).
- Versión de pruebas (16-12-2026), sin cambios en la app publicada: el menú del botón + de Nutrición, más fluido. Las tres
  acciones salen casi a la vez con un pequeño rebote y su nombre aparece al llegar: en un tercio de segundo están en su sitio
  (antes, medio segundo). Al cerrarse vuelven juntas al +, más deprisa, sin pasarse y sin apagarse por el camino, y si se toca el
  + mientras se cierra, vuelve a abrirse desde donde iba. El fondo, un degradado negro: más oscuro abajo, donde sale el menú, y
  más claro arriba del todo. `tests/nutricion_v5.py` lo comprueba fotograma a fotograma. El detalle, en
  [src/js/nutrition/v5/README.md](src/js/nutrition/v5/README.md).
- Versión de pruebas (16-12-2026), sin cambios en la app publicada: mover arrastrando, más fluido. Mientras se arrastra, nada
  cambia de sitio en la página: la tarjeta y las demás solo se desplazan, y las posiciones se miden una vez, al levantarla. Las
  demás le dejan el sitio cuando las cubre hasta la mitad y se apartan deslizándose; al soltarla, se posa en su sitio y nada
  salta. Se hunde un poco mientras se mantiene y crece poco a poco al levantarse; su color y su sombra aparecen y se van sin
  repintarse en cada fotograma. Cerca del borde, la página se desplaza sola, cada vez más deprisa y no a saltos. Al soltar, las
  tarjetas ya no parpadean ni bajan 10 px (la entrada de las ventanas ya no se repite al repintarlas). Con la CPU 4 veces más
  lenta, un 30 % menos de trabajo en el hilo principal y casi la mitad de fotogramas largos. `tests/arrastrar.py` lo comprueba
  fotograma a fotograma. El detalle, en [src/js/programs/arrastrar/README.md](src/js/programs/arrastrar/README.md).
- Versión de pruebas (16-12-2026), sin cambios en la app publicada: las animaciones masculinas de los lotes 01 a 10 (101 fichas
  de la entrega del propietario). Las 91 que se llaman exactamente como un ejercicio de la librería se ven en lugar de su figura
  3D: la portada como miniatura y el vídeo en «Cómo se hace», en bucle, sin sonido ni controles y tal cual llegó (H.264,
  960 × 540, 60 FPS). Las 10 que no coinciden quedan sin vincular hasta que el propietario diga cuál es cada una. Cada vídeo se
  descarga al verse y se guarda en el móvil, y se suelta al cerrar la hoja. `tools/animaciones.py` importa y comprueba la
  entrega (SHA-256, códec, tamaño, FPS, fotogramas y duración) sin tocar sus archivos. El detalle, en
  [src/js/extras/animaciones/README.md](src/js/extras/animaciones/README.md).
- Versión de pruebas (16-12-2026), sin cambios en la app publicada: los días y los ejercicios se mueven manteniéndolos pulsados
  y arrastrándolos, en lugar de con flechas. Vale en «Ordenar esta semana», en los días de un programa propio (al crearlo y en
  «Ordenar semana») y en Overview al editar, también en los programas predefinidos, donde ahora se puede cambiar el orden de los
  ejercicios. Cada tarjeta lleva tres rayas a la derecha, pero se puede mantener pulsada en cualquier parte; un bloque (una
  superserie) se mueve entero, un día hecho no se mueve y, en el Híbrido ondulante, el EMOM y el AMRAP van siempre al final. Con
  el teclado, las flechas en las tres rayas. La portada del Híbrido ondulante pasa a ser la foto de box jumps. `tools/check.js`
  cuenta `data-drag` como una acción. El detalle, en [src/js/programs/arrastrar/README.md](src/js/programs/arrastrar/README.md).
- La versión de pruebas, más ligera y algo más rápida (16-12-2026): sus fotos e iconos van aparte, en `img/`, como en el
  paquete, y la página pasa de 3,8 a 2 MB (comprimida, lo que se descarga, de 2 a 0,66 MB); con la CPU de un móvil lento, se
  ve en 0,5 s en vez de 0,75, y Dashboard se abre antes la primera vez. Dos parches de `core/util` abaratan las fechas (el formato de cada objeto de opciones,
  recordado, y los datos del idioma, cargados en un rato libre). Revisado, sin cambios: ni código muerto ni fallos en cuatro
  paseos al azar. `tests/enganches.test.mjs` comprueba que cada enganche que usan los parches lo pone un módulo de pruebas, y uno
  solo. La app publicada sale igual, byte a byte. Lo medido, en
  [docs/tecnica/rendimiento.md](docs/tecnica/rendimiento.md#la-versión-de-pruebas-el-16-12-2026).
- La clave web de Firebase ya no está en el repositorio, tras la alerta del secret scanning de GitHub (15-12-2026): `build.py`
  la pone al compilar, del secreto `FIREBASE_API_KEY` (en un ordenador, de esa variable o de `.firebase-api-key`, fuera de
  git), y sin él compila con una de relleno que vale para las pruebas; lo que se publica la exige. La app publicada sale igual,
  byte a byte. `tests/claves.test.mjs` falla si vuelve a aparecer una clave en el repositorio. La clave no es secreta (va en la
  app, y la protegen App Check y las reglas), pero tiene que estar restringida a las APIs de Firebase y a la web de la app:
  qué revisar en Google Cloud, cómo cerrar la alerta y cómo cambiar la clave, en
  [docs/tecnica/backend.md](docs/tecnica/backend.md#la-clave-web-de-firebase).
- Versión de pruebas (15-12-2026), sin cambios en la app publicada: el programa predefinido «Híbrido ondulante», de la
  rutina del propietario. Tres semanas de tres días (tren inferior, tren superior y cuerpo entero), cada día con una cualidad
  (fuerza, potencia o hipertrofia) que rota de una semana a otra y un final de EMOM o AMRAP. Los finales van en su tarjeta,
  en el Overview y en el entreno, sin tempo ni descanso y con un reloj pequeño: el del EMOM cuenta minuto a minuto, dice el
  ejercicio que toca y lo deja hecho al acabar su minuto; el del AMRAP cuenta atrás, con «+1 ronda». Los dos se paran con el
  entreno y, si la app se cierra, esperan parados al reanudarlo. El día cuenta sus minutos. En principiante, sin los finales. Tres ejercicios nuevos, solo en la versión de pruebas y con su figura: snatch
  high pull, glute-ham raise y sentadilla sin peso. En la vista de un programa, un bloque de tres ejercicios o más sale con
  su código (TS, SG o CIR; EMOM o AMRAP en los finales) y no como superserie. El detalle, en
  [src/js/programs/ondulante/README.md](src/js/programs/ondulante/README.md).
- Versión de pruebas (14-12-2026), sin cambios en la app publicada: el correo personal en las cuentas. Una cuenta nueva se
  crea con correo, usuario y contraseña, y entra con el correo; la contraseña se recupera con un enlace al correo; las cuentas
  de antes ven un aviso, que no obliga, para añadirlo (con su contraseña y un enlace de Firebase al correo nuevo); y la página
  «Cuenta» se reorganiza (tu cuenta y el correo, sincronización, seguridad, cerrar sesión y eliminar la cuenta). El correo
  va solo a Firebase Authentication, no a Firestore. Las reglas de Firestore admiten ahora también las cuentas de correo
  personal (con su usuario como nombre de la cuenta), con la autorización del propietario. La versión de pruebas lleva los
  textos legales 1.0.1, con el correo; la 1.0 sigue valiendo y la app publicada sigue con ella. El detalle, en
  [src/js/account/correo/README.md](src/js/account/correo/README.md).
- Versión de pruebas (14-12-2026), sin cambios en la app publicada: los programas predefinidos, fijos. En ellos solo se
  cambia un ejercicio por otro («Cambiar» en Overview, el Swap del entreno y «Rotar ejercicios») y el orden de los días de la
  semana en curso, con «Ordenar esta semana» en el menú: la semana siguiente vuelve al orden del programa. Lo demás que
  cambiaría el programa no se hace y lo dice. En un programa propio se edita todo, y quitar el último ejercicio de un día
  pregunta antes, porque el día pasa a ser de descanso. Lo que cambia en módulos de la app publicada va en
  `pruebas/parches/`, que `build.py --pruebas` aplica a la copia que compila. El detalle, en
  [src/js/programs/fijos/README.md](src/js/programs/fijos/README.md).
- Versión de pruebas (11-12-2026), sin cambios en la app publicada: en Nutrición V5, una sola plantilla de comidas, en vez de
  una para los días de entreno y otra para los de descanso. Su tarjeta, «Plantilla», va bajo el resumen del día (encima de
  «Agua»), con los botones de siempre; la de siempre no se enseña, y Nutrición ya no dice el tipo de día por ningún lado. Se
  guarda aparte (`dayTemplate`), y las dos plantillas de antes no se tocan: la app publicada las sigue usando. Quien tenía
  una sola (o dos iguales) la sigue teniendo como plantilla; con dos distintas, la tarjeta pregunta una vez cuál se queda.
  El detalle, en [src/js/nutrition/v5/README.md](src/js/nutrition/v5/README.md#la-plantilla-única).
- Versión de pruebas (09-12-2026), sin cambios en la app publicada: la hoja de Nutrición V5, más fluida, y dos cosas retiradas
  solo en ella. La lista de Alimentos se enseña por tramos (60 filas y, al bajar, 60 más): abrir la hoja pasa de unos 240 a
  unos 70 ms (Chromium con la CPU frenada ×4) y cambiar la comida de destino, de unos 150 a 3 ms (solo se pintan los
  habituales). «Ver más» añade sus filas sin volver a pintar las que ya estaban (de hasta 155 ms por toque a menos de 10). Al
  elegir la referencia o marcar la comprobación, la ficha ya no vuelve arriba, y los avisos de «Añadir» salen a la vista.
  «Buscando…» se pinta una vez y lo que llega de una búsqueda ya sustituida no se pinta; los elegidos hace poco se ponen al
  día sin repintar la hoja. Retirado, por ahora solo aquí (`src/css/pruebas/retirado.css`, sin tocar los módulos de la app):
  en un día de descanso, «+ Convertir en día de entreno»; en Nutrición, el tipo de día de la cabecera. El detalle, en
  [src/js/nutrition/v5/README.md](src/js/nutrition/v5/README.md#fluidez) y [pruebas/README.md](pruebas/README.md#lo-que-se-hace-solo-con-estilos).
- Versión de pruebas (07-12-2026), sin cambios en la app publicada: la atribución de la Librería, más corta y discreta, con
  el texto que propone Open Food Facts: «© Open Food Facts contributors · ODbL», con su enlace y el de la licencia, al pie de
  la Librería, de cada lista y de cada ficha. La completa, con la copia de la base, sigue en el Aviso legal.
- Versión de pruebas (06-12-2026), sin cambios en la app publicada: los códigos de fuera y el buscador de Open Food Facts. Lo
  que llega con código (un resultado de Open Food Facts, lo de «Mis alimentos», lo copiado) se comprueba en la Librería con su
  código tal cual, de 1 a 64 cifras, y el servidor prueba también sus variantes (otros ceros delante y el gemelo UPC-E / UPC-A);
  si alguna está bloqueada, cuenta como bloqueado. El buscador de Open Food Facts de V5 (`nutrition/v5/off.js`) comprueba todos
  sus resultados en una sola llamada (`lookup_foods_v1`, una consulta por cada 10 códigos): lo bloqueado no se enseña; lo que
  está en la Librería se enseña con su nombre y su marca de allí y se anota desde su ficha; lo demás, sin datos de contacto.
  Las copias (comida de ayer, plantillas y platos) se comprueban en una sola llamada y llevan los nombres de ahora. Cuando sube
  la versión del catálogo (`catalog_rev`), las cachés se vacían y los elegidos hace poco se ponen al día. El SQL que lo
  acompaña se aplica en Supabase después. El detalle, en [src/js/nutrition/v5/README.md](src/js/nutrition/v5/README.md#los-códigos-de-fuera).
- Versión de pruebas (05-12-2026), sin cambios en la app publicada: la Librería, más ligera y con los topes nuevos de
  Supabase (punto 21). Las listas traen 20 filas en vez de 30 y solo las columnas que se usan (el `select` de PostgREST; si el
  servidor no lo acepta, se repite una vez sin él), y las listas se guardan en memoria 30 minutos en vez de 10. Una ficha que
  llegó del servidor hace menos de 2 minutos vale para anotar sin volver a pedirla. La app y el panel entienden los topes
  nuevos: el de todas las cuentas juntas (429 `global`: hasta las 00:00 de Madrid), el de la conexión (429 `ip`: al minuto
  siguiente) y la cuenta bloqueada (403 `blocked`). El SQL del punto 21 se aplica en Supabase después. El detalle, en
  [src/js/nutrition/v5/README.md](src/js/nutrition/v5/README.md#la-librería).
- Versión de pruebas (04-12-2026, última hora), sin cambios en la app publicada: las decisiones 7, 8 y 9 del propietario en
  Nutrición V5. 7: lo que se copia con productos de la Librería («Repetir comida de ayer», una plantilla, un plato) se copia
  aunque no se pueda comprobar en ese momento (sin conexión, sin respuesta, con el cupo del día) y se comprueba después; si
  algo resulta bloqueado, Nutrición lo dice en ese día, con «Quitar de este día» y «Dejarlo». 8: el buscador de Open Food
  Facts sigue como respaldo, ahora con ese nombre en el enlace («¿No está? Búscalo en internet, en Open Food Facts»). 9: la
  app y el panel de pruebas entienden el 429 del cupo del día de Supabase (detalle `daily`; 600 consultas por día de Madrid y
  3.000 la cuenta de admin): la Librería deja de consultar hasta las 00:00 de Madrid y lo dice, y el panel lo cuenta aparte.
  El cupo lo pone el SQL del punto 9 en Supabase, que se aplica después. El detalle, en
  [src/js/nutrition/v5/README.md](src/js/nutrition/v5/README.md#lo-bloqueado-en-la-librería).
- Versión de pruebas (04-12-2026, noche), sin cambios en la app publicada ni en Supabase: el panel avisa si la página que se ve
  es una copia vieja. El service worker de la app publicada también guarda la página de pruebas y la enseña antes de
  descargar la nueva, sin avisar: así, el 04-12-2026, Chrome hizo una prueba con el panel anterior. Ahora la página lleva su
  huella y, a su lado, se publica `version.json` con la de la última; si no coinciden, la cinta y el panel dicen «Versión
  nueva» con «Recargar», y la prueba de concurrencia no empieza. El informe dice con qué versión del panel se hizo cada
  carga. El service worker no cambia. El detalle, en [pruebas/README.md](src/js/system/supabase/README.md#la-versión-del-panel).
- Versión de pruebas (04-12-2026, tarde), sin cambios en la app publicada ni en Supabase: la Librería de Nutrición V5 despierta
  la API al enseñarse. En las pruebas con dispositivos, la primera consulta tras un rato sin uso tardaba de 1 a 1,3 s, porque
  la API abría su conexión con la base de datos; ahora, al abrir la Librería o el escáner, si la página lleva 5 minutos sin
  consultar, sale una búsqueda mínima que paga ese coste, y la primera búsqueda de verdad la espera (1,5 s como mucho) para
  usar esa conexión. El detalle, en [src/js/nutrition/v5/README.md](src/js/nutrition/v5/README.md).
- Versión de pruebas (04-12-2026), sin cambios en la app publicada: la prueba de concurrencia del diagnóstico dice qué
  llamadas se quedaron sin respuesta y cuándo (cada tramo, con su hora, si lo cortó la red o pasaron 20 s sin contestar, y lo
  que avisó el navegador), las repite al acabar y las cuenta aparte; de cada ráfaga de cuatro, lo que pasó hasta su última
  respuesta; y separa los 429 del límite del minuto de los de ir demasiadas a la vez. Sale de la prueba del 03-12-2026 con
  tres dispositivos: 32 de 288 llamadas no llegaron a Supabase porque la red de cada uno se cortó de 10 a 15 s. En Nutrición
  V5, un 429 por tener demasiadas consultas en curso a la vez (el servidor deja 6 por cuenta desde el 03-12-2026) ya no deja
  la Librería parada hasta el minuto siguiente: la consulta se repite sola. El detalle, en
  [pruebas/README.md](pruebas/README.md) y en
  [docs/tecnica/pruebas.md](docs/tecnica/pruebas.md#concurrencia-de-la-librería-de-2-a-5-cuentas).
- Versión de pruebas (02-12-2026), sin cambios en la app publicada: lo bloqueado en la Librería no vuelve a anotarse por otro
  camino (antes de repetir la comida de ayer, aplicar una plantilla o añadir un plato se comprueba en el servidor lo que viene
  de la Librería, y también lo que lleva código de barras del buscador de antes y de «Mis alimentos»); el escáner busca un
  UPC-E por su UPC-A y por sus 8 cifras; las 300 confirmaciones de la Librería quitan la más antigua por su fecha; un 402 de
  Supabase (el proyecto restringido por su cuota) se enseña como «no disponible», y el diagnóstico suma la prueba de
  concurrencia, de 2 a 5 cuentas a la vez (96 llamadas en dos minutos por cuenta, con p50, p95, errores y lo recibido). El
  detalle, en [src/js/nutrition/v5/README.md](src/js/nutrition/v5/README.md) y en
  [docs/tecnica/pruebas.md](docs/tecnica/pruebas.md#concurrencia-de-la-librería-de-2-a-5-cuentas).
- Versión de pruebas: Nutrición V5, el rediseño de Nutrición con el botón +, la hoja «Añadir alimento» de cuatro pestañas
  (Alimentos, Librería, Nuevo y Platos guardados), el escáner y la Librería de alimentos de Supabase (API v2, con la sesión
  de Firebase de la app: las 16 categorías reales con su lista por páginas, kcal y Nutri-Score en las listas, la ficha con
  su código exacto y la confirmación de gramos o mililitros con la etiqueta), para revisarlo allí antes de llevarlo a la app.
  La app publicada solo lleva unos enganches vacíos y se pinta igual; qué hace y qué queda por decidir, en
  [src/js/nutrition/v5/README.md](src/js/nutrition/v5/README.md). El diagnóstico de la versión de pruebas suma las tandas de
  la API v2 (búsqueda y fichas, las 16 categorías, la página 2 y el límite de llamadas), con sus latencias.
- Versión de pruebas temporal en `/pruebas/` de la web, con el diagnóstico de la integración entre Firebase Authentication y
  Supabase (la biblioteca de alimentos): en cada ronda, seis llamadas a la API con el token de la sesión y una sin él, con los
  tiempos en frío y en caliente, la renovación del token, rondas que siguen ahí al volver a entrar y un informe sin datos
  personales. Primero solo para la cuenta de admin; desde el 29-11-2026, para cualquier cuenta con la sesión iniciada, sin
  darle permisos de admin. La app publicada no lo lleva ni cambia; qué es y cómo quitarla, en
  [pruebas/README.md](pruebas/README.md).
- Publicada después sin cambiar de versión ni avisar, a petición del propietario, la revisión técnica del 29-11-2026 (#93): el
  entreno rápido reparte por igual lo elegido que llega a medias; las dos cuentas atrás del descanso, la de la tarjeta y la de la
  cabecera, van en un solo reloj; si App Check rechaza la entrada, la app dice por qué; reanudar un entreno guardado sin su
  semana ya no rompe el día; un toque que llega sin entreno no hace nada; Administración se carga al abrirla (al arrancar, 535 KB
  de código); tipos estrictos en 29 módulos, y las herramientas ven los módulos que solo importa uno diferido
  ([detalle](docs/tecnica/revision-1.0.4.md#revisión-técnica-del-29-de-noviembre)).
- Fusionado primero sin cambiar de versión (#90) y publicado después, con la optimización, como la 1.0.4.2, a petición del
  propietario.
- Optimización: los entrenos a la carta y el entreno rápido se cargan al abrirlos (`core/lazy`), con lo que solo ellos usan
  (`build.py` admite ahora un módulo que solo importa uno diferido): al arrancar, 540 KB de código, frente a 546 en la 1.0.4.1
  y 557 con los dos dentro. Los bloques de un día para leer antes de empezar (`blockList`) y empezar un entreno suelto sobre el
  día del plan (`startOneOff`) están en un solo sitio: los usan la vista previa de un entreno a la carta y la propuesta de uno
  rápido, y el workout personalizado, los entrenos a la carta y el rápido, que con un entreno en marcha ya no pisan el día del
  plan guardado. En el temporizador WOD, el − y el + en su tope se ven apagados. Medido con `tests/perf.py`, como la 1.0.4.1
  ([detalle](docs/tecnica/revision-1.0.4.md#la-1042)).

## [1.0.4.1] — 2026-11-27

> Corrección de errores
>
> Arregla lo que ha salido al usar la 1.0.4.

### Correcciones
- Condiciones y privacidad: el texto que pide aceptar es más claro e impersonal.
- Las ventanas que suben desde abajo, como «Cómo se hace» durante un entreno, se cierran deslizando hacia abajo, y lo que hay
  detrás ya no se mueve.

### Interno
- Publicado después sin cambiar de versión ni avisar, a petición del propietario: al deslizar para volver desde Overview o
  Evolución del peso, debajo se ve la pestaña a la que se vuelve, en el punto en que se dejó (antes, un hueco en negro), y desde
  un grupo de la librería, los grupos; en el iPhone, una banda del color del fondo arriba evita el difuminado del sistema que
  dejaba borrosos los títulos y los botones de arriba; la leyenda de los colores de la librería, alineada; las tarjetas de la
  librería, sin el icono pequeño ni la raya: solo el nombre del grupo y su número, sobre su ilustración; las miniaturas de los
  ejercicios, más definidas; en las tarjetas de los días, 29 fotos más del propietario (hechas con IA): cada semana el día
  lleva otra y dos días con la misma portada en una semana no la repiten; en Programas, cada programa con su foto, como en
  Entrenos a la carta; y las filas extra de las técnicas (la bajada del drop set y el bloque del rest-pause), en AMRAP, como las
  de Entrenos a la carta, con la serie de antes con sus repeticiones
  ([detalle](docs/tecnica/revision-1.0.4.md#después-sin-cambiar-de-versión)).
- Pasar las cuentas al dominio nuevo: la cuenta de prueba del ensayo entra por la API pública como desde un navegador (diciendo
  venir solo del origen de la app y, si la clave no lo admite, de su dirección entera: `tools/admin/web.mjs`), y si no puede,
  el resumen da el código y el motivo de Google. En el primer simulacro tras publicar la 1.0.4 no pudo (PERMISSION_DENIED) y
  no se supo si las sesiones abiertas se conservarían.

## [1.0.4] — 2026-11-27

> Revisión de la aplicación
>
> Los ejercicios tienen ahora su figura en 3D, hay entrenos a la carta, la librería está revisada ejercicio a ejercicio y la
> app es más rápida y más cuidadosa con tus datos.

### Novedades
- Modelo 3D: los 529 ejercicios de la librería tienen su figura en 3D, haciendo el ejercicio entero con su material y los
  músculos que trabajan en rojo (principales) y naranja (secundarios). Está quieta en las listas, el día, el entreno y la
  ficha; al tocarla, en «Cómo se hace», se mueve con el gesto (con «Reducir animaciones», sus posturas quietas).
- Entrenos a la carta: una tarjeta nueva en Workout con rutinas sueltas para hacer cuando quieras sin tocar tu programa.
- Idiomas: la app está también en inglés. Se pone sola en el idioma del móvil (inglés o español) y se cambia cuando
  quieras en Ajustes → Idiomas.
- Aviso legal y Política de privacidad nuevos.
- Tus datos, en Privacidad: exportar una copia, escribirnos sobre privacidad, retirar el consentimiento, borrar los datos y
  «Eliminar cuenta», que borra la cuenta y todo lo suyo (también en Ajustes → Cuenta). Una cuenta que lleve dos años sin
  usarse se elimina sola.
- Equipamiento: al final del Overview de cada día, el material que piden sus ejercicios, con sus iconos. Al tocarlo, la
  lista con el nombre de cada cosa.
- Librería de ejercicios renovada.
- Mejoras y correcciones de rendimiento y seguridad.

### Mejoras
- Librería revisada: los músculos de cada ejercicio, comprobados, y fuera los repetidos (el mismo ejercicio con otro nombre).
  Un plan o un entreno guardado con uno de ellos lo sigue enseñando, con la figura y los músculos del que queda.
- Los ejercicios de distancia de Hyrox (trineo, carga de granjero, burpees con salto) llevan sus metros como objetivo.
- El botón que guarda el entreno se llama «Guardar entreno» (antes, «Log out»).
- Fondo de la app liso: negro en el tema oscuro y gris muy claro en el claro. En Workout, la tarjeta del día es más alta y
  deja ver su foto entre el nombre y las cifras, y la librería, el workout personalizado, el temporizador WOD y el cardio van
  en tarjetas, de dos en dos, con su icono arriba.
- Superseries, triseries y circuitos: la etiqueta de cada ejercicio dice solo cuál es y su lugar («SUPERSERIE · 1/2»). Ni
  ella ni la línea del ejercicio repiten ya el descanso («10 s al siguiente», «Descanso de la ronda»): va en cada serie, en
  la columna «Desc.».
- Entreno: fuera el botón «+ Drop set» de debajo de las series. El drop set se sigue eligiendo como técnica del ejercicio.
- «Borrar todos los datos» borra también el sexo del perfil y las copias automáticas del móvil: lo borrado no se recupera.

### Correcciones
- Gráfica de progreso: al elegir un punto que es récord sale «RÉCORD» junto a la cifra.
- Librería: con un solo ejercicio propio, «Mis ejercicios» decía «1 ejercicios».
- El nombre de un programa (Programas y Perfil) va como el resto de títulos.
- Inicio de sesión: el logo llena su marco.
- Workout: en un día de descanso salen también la barra de la semana y, si toca, el aviso de la semana de descarga
  (con «Omitir») y la propuesta de rotar los ejercicios.
- En un móvil pequeño (320 px): los valores de Ajustes que no caben acaban en «…» (antes se cortaban a media letra),
  igual que el texto de ayuda de un buscador, y en Mi nutrición ya no se lee a través de «Ajustar a mano» lo que pasa por
  debajo.
- Los números con decimales van con punto en toda la app: el análisis mensual y su PDF, Diagnóstico y cuatro textos (la
  descripción de Push Pull Leg, un consejo del programa guiado y dos ejercicios) los ponían con coma. Los CSV en español siguen
  con coma, para Excel.

### Interno
- Entrenos a la carta: las diez rutinas del propietario en `data/ondemand` (StrataFit_Rutinas_v2, 26-11-2026: 73 posiciones
  y 269 series, con sus claves estables, `stratafit-routine-01` a `10`) y su lista, su vista previa y su lanzamiento en
  `routines/ondemand`, sobre el día del plan como un workout personalizado (`planBackup`). En el ejercicio del día, dos datos
  nuevos: las repeticiones de cada serie (`rs`, un número o `AMRAP`) y la variante de la posición (`nt`); en el día, la clave
  de su rutina (`od`, que quita el RIR del objetivo). `core/repair` los comprueba. `workout/targets` (`setReps`, `isAmrap`) y
  `workout/progression` los aplican: cada serie con sus repeticiones y el peso de la última vez, sin sugerencia de progresión
  cuando no son todas iguales; una AMRAP sale en blanco y `workout/session` no la da por hecha sin repeticiones
  (`amrapPending`). Un bloque de cuatro es una serie gigante (`blockKind`); un tempo que no está en la lista sale arriba y
  elegido en su desplegable. La tarjeta lleva su icono en trazo (`IC.dumbbell`), como la referencia del propietario.
- Cuatro ejercicios nuevos (529 en la librería): Remo alto en máquina (en `tiron3d.js`, el remo en máquina con `high`: las
  asas arriba y por delante, y la palanca desde un eje delante) y, en la familia Movilidad de Funcional, Zancada con rotación
  torácica, Rodilla al pecho con alcance y Talón al glúteo con alcance (en `funcional3d.js`, lote 9: `wgs`, `kneeHug` y
  `heelButt`), con sus músculos, su consejo y su ejecución en español y en inglés, y otros nombres para el buscador (también
  los de Inchworm y Saltos de gemelo, como los llama su rutina). Los brazos que suben giran desde el hombro (`armSweep`), y
  cada figura dice su miniatura y sus posturas quietas (`still`, `stills`: `tools/figboxes.js` las respeta). Comprobados con
  `tools/figuras3d` (sin manos que no llegan, choques, material dentro de brazos o piernas, piezas fijas que se mueven ni
  saltos); sus encuadres, en `data/figboxes`.
- Pruebas: `tests/ondemand.test.mjs` (las rutinas tal como vienen: claves, cuentas, pirámides, AMRAP, tempos, posiciones
  repetidas y que cada ejercicio está en la librería con figura) y `tests/ondemand.py` (la tarjeta, la lista, la vista previa,
  el entreno con sus series, tempos, variantes, bloques y descansos, las AMRAP, guardar, reanudar y el inglés). Tres pantallas
  más en `tests/shots.py` (55), que pasan también por las pruebas de seguridad, accesibilidad, tamaños, contraste e inglés.
- Figuras 3D: la carrera, rehecha como un trote normal (`src/fig3d/cardio3d.js`: `runGait`, `runHip`, `runCap` y
  `runArms`), en todo lo que es correr del lote 8 (en la calle, en la cinta, en cuesta y con chaleco; la marcha, igual), con
  las curvas de cadera y rodilla de un trote: unas 154 zancadas por minuto (una vuelta de 0,78 s; antes, 133) a unos 8 km/h.
  El pie cae algo por delante de la cadera con la rodilla a unos 20°, la cadera baja en una sola onda suave hasta media
  pisada (la rodilla, a unos 43°) y el pie despega por la punta por detrás, con la pierna casi estirada (el muslo, 16° atrás);
  en el aire, la rodilla llega a unos 88° al pasar bajo la cadera (sin el talón al glúteo) y el muslo a unos 37° delante.
  El pie sale del suelo a la velocidad que llevaba (antes, el giro sobre la bola cambiaba de golpe al despegar) y cae a la del
  suelo. La cadera se limita con las dos piernas con un tope propio (`runCap`: 171, la rodilla a unos 17°; el general, 169,
  no dejaba estirarla al caer ni al despegar). Los brazos se mueven desde el hombro, de unos 45° atrás (la mano junto a la
  cadera) a algo por delante del cuerpo, con el codo en ángulo recto; antes casi no pasaban por delante y se movía el codo.
  La consola de la cinta, algo más adelante (en la cuesta en cinta, el antebrazo llegaba a ella). La miniatura, en la
  zancada (`still`). Comprobado con las herramientas de `tools/figuras3d` (sin manos que no llegan, choques, saltos ni
  material dentro de las piernas) y encuadres rehechos.
- Librería: en la ilustración de CrossFit ya no se ve la marca «ROGUE» del poste del rack, como pidió el propietario:
  `tools/catalogo.py` la quita antes de comprimir (cada fila del poste, por la de 55 filas más abajo, limpia, con los
  agujeros en su sitio).
- Integración continua (`pruebas.yml`): los trabajos de Chrome, Safari y Firefox tienen 45 minutos en vez de 30. La
  batería entera tarda unos 20 en Chrome y, según la máquina, de 20 a más de 30 en Safari, que se cortaba a veces al final
  sin haber fallado nada; una prueba colgada se para igual.
- Workout: la tarjeta del día que se entrena, más alta (`.day-hero`, en `css/79-workout-hub`: con la forma de sus fotos,
  1,26, y hasta 320 px de alto), con el nombre arriba y las cifras y los botones abajo, como pidió el propietario para que se
  vea la foto; los datos, los mismos. La portada (`coverStyle(n, d, tall)`) apenas se oscurece, y el nombre, las cifras y los
  botones llevan su propia sombra, que mide lo que el texto (un nombre de dos líneas también se lee). La de un descanso y la
  del Overview, igual. `tests/covers.py` sigue midiendo el contraste AA sobre las 22 portadas (de hombre y de mujer) y
  `tests/features.py` comprueba su forma a 320, 390 y 768 px.
- Workout: los atajos (la librería, el workout personalizado, el temporizador WOD y el cardio) en tarjetas de dos en dos, con
  el diseño de la referencia del propietario (`workout/day`: `hubTile`; `css/79-workout-hub`), algo más compactas: lisas, del
  color de las tarjetas del tema (sin el cristal ni el borde de las demás), con su icono relleno arriba (`IC.lib`, `build`,
  `timer` y `pulse`, nuevos), su nombre y su línea de siempre. Las cuatro van en el día y ninguna
  al editar la semana, como antes; el entreno y el Overview no pasan por esta vista (`core/render`), así que las condiciones
  que lo miraban sobraban. Pruebas en `tests/features.py` (orden, rejilla, colores, a 320, 390 y 768 px y que cada una abre
  su página).
- Revisión de la V1.0.4 antes de publicarla ([informe](docs/tecnica/revision-1.0.4.md)): código, seguridad, datos (50
  semillas más de las pruebas al azar de la sincronización), rendimiento (la app que se publica, más rápida que la 1.0.31) y
  funcionamiento. Corregido R6: en un día de descanso faltaban la barra de la semana y los avisos de la descarga y de rotar,
  que Workout metía buscando la tarjeta del día de entreno en el HTML; ahora lo compone pieza a pieza (`workoutTab`), con el
  mismo HTML en los días de entreno. Prueba fija en `tests/programs.py`. Y `tests/figures.py` mide el ciclo de Bicicleta,
  Carrera y Comba con el reloj de prueba quieto: con el ordenador cargado, lo que tardaba en dibujarse cada momento contaba
  como tiempo y la prueba podía fallar sin que la figura se parase.
- Segundo repaso de la V1.0.4 ([informe](docs/tecnica/revision-1.0.4.md#segundo-repaso)): cada pantalla a 320 y 390 px en
  los dos idiomas, los nombres largos, paseos al azar y la memoria al abrir y cerrar lo más pesado. La forma de la foto es el
  alto mínimo de la tarjeta del día (`min-height`, no `aspect-ratio`): crece lo justo (a 320 px, un nombre de dos líneas
  dejaba los botones medio fuera) y, desde 440 px, ocupa el ancho de la página; su nombre va en dos líneas como mucho. El
  recorrido desplaza la página si su explicación no cabe ni debajo ni encima de lo que explica. Y dos pruebas que no veían lo
  que decían: los botones fuera de la tarjeta, y un valor de Ajustes que cabe o no según la letra.
- `tests/walk.py` (la comparación con la versión anterior): las figuras 3D se comparan por qué figura va en cada sitio, no
  por si ya están dibujadas. Se miraban las figuras de antes del 3D (`svg[data-fig]`), que ya no hay, y la misma compilación
  salía distinta de sí misma: las miniaturas cambian su hueco por su imagen (una dirección `blob:` distinta en cada pasada)
  cuando las encuentran, y el motor pone sus degradados en la página cuando llega. Comprobado con la misma compilación dos
  veces (4 semillas × 150 pasos: ningún paso distinto). Donde dos pasos difieren, enseña las líneas distintas del HTML.
- Librería: los grupos en tarjetas (`library/catalog`), con el diseño que aprobó el propietario (`StrataFit_Catalogo`): una
  sola tarjeta para todos, desde `data/catalog` (cada grupo de siempre, sin cambiarle el nombre, con el id de sus imágenes),
  y cada una abre su grupo como antes (`libraryGroup`). Las ilustraciones y los iconos del paquete los prepara
  `tools/catalogo.py`: las ilustraciones, de WebP sin pérdida (732 KB) a WebP de calidad 90 (unos 120 KB, sin diferencia
  visible); los iconos, sin pérdida, en un lienzo de 54 px de alto. `build.py` las mete en `data/media` (`MEDIA.cat` y
  `MEDIA.catIcon`). El icono y la raya van en el color de la app, como pidió el propietario: el icono hace de máscara
  (`mask-image`) y el color es `--acd`, un tono nuevo de `profile/appearance` (el principal, aclarado solo si hace falta para
  verse sobre el negro de la tarjeta: 3:1 o más). La leyenda sigue en rojo y naranja, los colores de los músculos. Diferencias con las referencias, a propósito: el número de cada tarjeta es el de la librería (529
  ejercicios; las referencias suman 551, de antes de juntar los repetidos); en el móvil, dos columnas (tres no caben con los
  nombres legibles) y Funcional y Cardio anchas, cada una en su fila; desde 520 px, tres, como en el diseño; «Mis
  ejercicios» (los del usuario) sigue, con la misma tarjeta sin ilustración; las tarjetas son oscuras también en el tema
  claro. En inglés, los grupos se llaman como en el diseño: «Quadriceps» (antes «Quads») y «Hamstrings & glutes». Fuera la
  rejilla anterior (`group-grid`) y sus estilos. `tests/catalog.test.mjs`, y las tarjetas en `features.py` (orden, números,
  etiquetas, imágenes, leyenda, a 320, 390 y 768 px sin palabras partidas) y en `english.py`.
- «Equipamiento» en el Overview (`workout/equipment`): el material de cada ejercicio lo saca `workout/equipmap` de lo mismo
  con que se dibuja su figura (la familia de movimiento y las palabras de `data/figposes`), con el material de la librería
  para lo que no dicen; un ejercicio propio no pone nada. Los iconos: de los 60 del catálogo del propietario, los 50 que
  hacen falta, en WebP sin pérdida (`tools/equipamiento.py`, 222 KB), y 31 dibujados en SVG con su estilo: la mancuerna,
  lisa, como la pidió el propietario con una captura, y lo que el catálogo no tiene (kettlebell, anillas, TRX, remo
  ergómetro, piscina…). `build.py` los mete en `data/media` (`MEDIA.equip`): archivos del paquete que el service worker
  guarda, o incrustados en el archivo único (pasa de 2,35 a 2,69 MB). En el tema claro van en negro con un filtro.
  `tests/equipment.test.mjs`: los 529 ejercicios piden material conocido, con su icono.
- Versión: la que iba a ser la 1.0.32 (revisión de la 1.0.3, sin publicar) pasa a ser la 1.0.4, con su propia tarjeta, por
  decisión del propietario, en vez de la 1.1.0 que pedía la numeración. El aviso de versión nueva (`isNewerVersion`) y
  `build.py` (`version_key`) cuentan la 1.0.31 y la 1.0.32 como 1.0.3.1 y 1.0.3.2. Cada versión puede llevar un titular
  (`> …`, antes de sus apartados), que la app enseña encima de ellos en el aviso y en Ajustes (`lead`, en `data/release` y en
  `version.json`).
- El aviso de versión nueva en un móvil con la 1.0.31: su comparador solo mira tres números («1.0.4» le parece anterior a
  «1.0.31») y, sin aviso, la app se actualizaba sola al volver a abrirla, sin enseñar nada antes. `build.py`
  (`legacy_version`) escribe en `version.json` un `version` que ese comparador ve como más nuevo y que, en el título del
  aviso, se lee como la versión: «1.0.4 de nov. 2026» (el punto entre el 0 y el 4 es otro carácter, U+2024, para que no
  cuente como separador; los tres números que ve son 1, 0 y 2026). El número de verdad va en `number`, que es lo que leen la
  1.0.4 y las siguientes (`fetchVersionInfo`, `plainVersion`). Comprobado con la 1.0.31 publicada, compilada de su etiqueta:
  avisa, enseña la tarjeta y actualiza; y sin navegador, con su comparador copiado tal cual (`tests/aviso.test.mjs`).
- Figuras de ejercicio: el modelo 3D sustituye a las figuras de perfil ([Figuras](docs/tecnica/figuras.md)). El motor y sus 82
  familias de movimiento están en `src/fig3d` (scripts clásicos, los mismos que usan las páginas de revisión de
  `tools/figuras3d`); `build.py` (`motor3d_js`) los mete en el molde `extras/motor3d`, dentro de una función que les pasa el
  mapa muscular y las regiones de cada músculo en vez de `window` (así van en modo estricto), y `core/lazy` (`loadFigures`) lo
  carga con `extras/figure3d` la primera vez que hace falta una figura: unos 340 KB (130 KB comprimidos) que solo se
  descargan al usarlos. Lo que carga al arrancar baja de 578 a 485 KB: fuera las figuras de perfil (`extras/figure`, `moves`,
  `rig` y `gear`, `data/figure`, `tools/figure.js` y `tests/rig.test.mjs`).
- Miniaturas (`extras/pictures`): la figura quieta, sin el rayado y con los tonos oscuros aclarados, encuadrada con
  `Fig3D.bounds` y pasada a WebP (PNG donde no hay WebP) de 72 px por la densidad de la pantalla. Se guardan en memoria y en
  el móvil (IndexedDB, base `fffig`: el tipo y los bytes de cada una, con la huella de las figuras y el tamaño): la siguiente
  vez salen al momento, sin el motor, y una actualización que no cambie las figuras no las hace dibujar otra vez. Mientras,
  su hueco. Las que se ven se dibujan ya, de dos en dos; las demás, de una en una y solo con la pantalla quieta y sin una
  figura grande moviéndose, para que deslizar una lista o marcar una serie no dé tirones; se deja de dibujar lo que ya nadie
  espera. Las del plan se dibujan en un rato libre tras abrir la app. La figura grande, en un sitio de proporción fija (4:3),
  solo se dibuja mientras se ve y nunca ocupa más de la mitad del tiempo; en un móvil lento va sin el rayado de los músculos.
  Quieta, enseña el inicio y el final o las posturas más distintas de un gesto con su propio reloj (hasta tres).
- Encuadres ya calculados (`tools/figboxes.js` → `data/figboxes`): lo que ocupa el gesto de cada ejercicio, el momento y el
  recuadro de su miniatura y los de sus posturas quietas. Antes, al abrir «Cómo se hace» la app dibujaba la figura trece veces
  solo para encuadrarla (unos 50 ms; 200 ms en un móvil lento, mientras la hoja entra). La huella de lo que decide cómo se ve
  una figura va también aparte (`data/figstamp`), y la batería comprueba que las dos están al día.
- `Fig3D.bounds`: lo que ocupa un dibujo del motor, recorriendo sus etiquetas, sin la página; da lo mismo que `getBBox` pieza a
  pieza en la cuarta parte de tiempo. Las páginas de revisión encuadran con él: antes, `getBBox` de cada grupo dejaba fuera el
  desplazamiento de los discos de la barra.
- Las figuras se hicieron y revisaron por lotes, cada uno con su página: sentadillas, press de banca y de hombro (57);
  jalones, remos y dominadas (54); piernas (65); brazos (75); pecho y hombros (72); core y el resto de pierna (82); CrossFit,
  Hyrox y funcional (70); y cardio (50). Antes de cada página, las pruebas de `tools/figuras3d`: manos que no llegan, pies
  fuera del suelo, el material contra el cuerpo, el grosor del dibujo, las piezas fijas y los saltos de un fotograma a otro.
- `data/figposes`: cada ejercicio con todas sus palabras para el 3D (el material, el agarre, el banco, la pausa), que antes
  añadía `tools/figuras3d/datos.mjs` al sacar cada lote.
- Librería: fuera 26 ejercicios repetidos (de 551 a 525; los dos últimos, Single unders, que era la Comba, y Cinta inclinada,
  que era la Caminata inclinada, que dicen ahora lo de los dos), con su nombre en `data/aliases` (`EX_RETIRED`) para que lo guardado
  con ellos siga encontrando el que queda (`liveName`, también para la figura), y los músculos de los ejercicios de cada lote,
  comprobados con su figura. Los de distancia de Hyrox, en metros por su nombre (`core/calc`, `unitFromName`).
- Figuras 3D: si el motor no se puede descargar (sin conexión y sin el código guardado aún, o una página abierta de una
  versión que ya no está en el servidor), las miniaturas esperan en su hueco y el motor se vuelve a pedir a los 4 s, a los 8…
  hasta cada 5 minutos, o ya al volver la conexión o al abrir una figura grande (`extras/pictures`, `figures`). Antes lo pedía
  cada miniatura de la cola, sin pausa (169 peticiones en dos segundos y medio con 59 en cola) y llenaba el registro de errores.
  Salió al pasar las pruebas en Safari, que aquí va sin service worker; `tests/deploy.py` lo comprueba en los tres motores.
- Carga diferida (`core/lazy`): al reintentar una descarga que falló, el archivo se pide con otra dirección porque el
  navegador recuerda el fallo. La dirección se leía del mensaje del error, y Safari no la da («Importing a module script
  failed.»): ahora, si falta, se lee de lo que se iba a importar (`importedUrl`).
- Pruebas en Safari (WebKit), que hasta la solicitud de fusión no se habían pasado con las figuras 3D ni con el inglés: el
  aviso de WebKit por una lectura de Blob cortada al recargar no cuenta como error de página (`tests/browser.py`,
  `BLOB_NOISE`); la captura de `tests/figures.py` descarta también el bloqueo de la hoja de estilos que mete Playwright; el
  rojo de una miniatura se mide con el margen de los tres motores; y, sin service worker, `tests/deploy.py` no cuenta el 404
  de un archivo de código de una versión que ya no está en el servidor.
- Una recarga no es otra ventana (`core/persist`, `core/boot`): al recargar a los pocos segundos de guardar algo, la página
  nueva podía enseñar «La app está abierta en otra ventana» con una sola abierta (la protección es de esta versión: no llegó
  a publicarse así). La página anterior sigue viva un momento: el aviso de lo último que guardó le llegaba tarde a la nueva, y
  lo que va a IndexedDB podía terminar de escribirse con la nueva ya abierta. Ahora el aviso de algo que la página ya tiene
  no cuenta (`coreAtLoad`), y si quien ha guardado después es la página anterior de la pestaña (cada marca dice de quién es, y
  la que se cierra deja dicho quién era: `savedByPredecessor`), la nueva se recarga sola, sin aviso. La recarga que pide la
  app (`reloadApp`) hace antes el repaso pendiente. Hacía fallar `tests/a11y.py` una de cada varias veces; las pruebas piden
  ahora ese repaso antes de recargar (`tests/browser.py`), y `tests/storage.py` comprueba los dos casos y catorce recargas
  seguidas.
- `tests/figures.py`: el ciclo de una figura se mide desde que está en marcha (en Firefox arranca unos fotogramas más tarde).
- Prueba nueva, `tests/library.test.mjs` (sin navegador): que los programas, los cambios y los días por nivel, las plantillas
  del programa guiado, los grupos de rotación y los otros nombres del buscador solo nombran ejercicios de la librería; que cada
  ejercicio tiene su figura; y que de cada ejercicio juntado el nombre viejo ya no está, el que queda sí, y lo guardado con el
  viejo se mide en lo mismo.
- Clases CSS, quinto lote: las siete de las figuras, que esperaban a las figuras nuevas (`fgs` → `figure-stage`, `hwm` →
  `howto-head`, `hwf` → `howto-maps`, `hwl` → `howto-muscles`, `anb` → `anatomy-box`, `anf` → `anatomy-full`, `anl` →
  `anatomy-legend`) ([clases CSS](docs/tecnica/clases.md)).
- `build.py`: la entrada del paquete es la de `main.js`. Con más `import()` dinámicos, esbuild ya no la listaba la primera.
- Pruebas: `tests/fig3d.test.mjs` (el motor tal como va en la app, en los 529 ejercicios y en todo el gesto; encontró que los
  guantes del saco pedían un color de brillo que no tenían) y `tests/figures.py`, rehecha para el 3D (202 comprobaciones).
- Entreno: el botón que guarda el entreno se llama «Guardar entreno» (antes, «Log out», que suena a cerrar la sesión de la
  cuenta), también en los textos que lo nombran. La etiqueta de un bloque (`blockBadge`, en `workout/day`) ya no lleva «10 s
  hasta el siguiente» ni «descanso de la ronda», y la línea de objetivo de un ejercicio de un bloque (`targetLine`, en
  `workout/targets`) tampoco dice su descanso: va en la columna «Desc.» de cada serie (un ejercicio suelto sigue diciendo el
  suyo). Y fuera el botón «+ Drop set»
  (`addDropSet`, en `workout/session`), por decisión del propietario; la técnica Drop set del ejercicio sigue igual.
- Inicio de sesión (F-33, T-18, que estaba pospuesto): detrás va la imagen de un gimnasio visto desde arriba, del propietario
  (hecha con Gemini: ni el sitio ni la gente son reales), en gris y desenfocada, a media luz, como en su ejemplo
  (`tools/fondo.py`). La pantalla va siempre en oscuro, también su tarjeta, tenga el móvil el tema que tenga, y cada texto
  suelto lleva su propio velo para leerse también sobre la parte clara de la imagen. Debajo de la tarjeta, menos texto: al
  crear cuenta ya no hay nota (lo que se guarda lo cuenta Privacidad) y el aviso de reCAPTCHA es una línea, «Protegido por
  reCAPTCHA.». Desde el 2 de abril de 2026, con el sello de reCAPTCHA oculto, sus preguntas frecuentes solo piden decir que
  se usa y piden quitar las referencias a las condiciones de Google, que tampoco nombra ya Privacidad.
- Fondo de la app: liso, negro (`#000`) en el tema oscuro y gris muy claro en el claro, con cualquier estilo y color. Con
  Cristal llevaba detrás unos brillos del color de acento (`body::before`, en `css/90-glass`), que ya no están; la vista previa
  de Cristal en Tema y estilo, igual. La barra del sistema (`theme-color`) y el manifiesto, también en negro.
- Portadas de los días, con imágenes del propietario (hechas con Gemini; `tools/portadas.py`): las de los días de CrossFit,
  Hyrox y funcional (SkiErg y remo, trineo, wall balls, arrancada, thrusters, box jumps y burpees, carga de granjero y, en la
  simulación de Hyrox, una competición), un descanso propio para las semanas que los tienen (Hyrox / CrossFit, Híbrido) y, con
  el perfil de mujer, las de una modelo para todas; la de competición, la del trineo mientras no haya otra (`workout/images`).
  Un día cuyo nombre no dice nada lleva la de su primer ejercicio, sin repetir la de otro día así de la semana (el Full Body C
  empieza por pierna, como el A: lleva la de pecho): los de Full Body, «Glúteo (fuerza)» y «Glúteo e isquios» se quedaban sin
  ninguna. Los workouts personalizados pueden elegir cualquiera; sin elegir, la de sus ejercicios. La tarjeta del
  día se oscurece más arriba: con el 13 % de antes, su nombre no llegaba al contraste AA sobre la foto de espalda ni sobre las
  nuevas más claras. Van en WebP, a 704 × 440 y en gris (unos 10 KB cada una): `build.py` admite .webp y la carpeta de mujer.
- Repaso técnico: las reglas de las portadas, sus nombres y sus grupos (`data/photos`, `workout/images`) y los programas que se
  añadieron después (Híbrido, Full Body y Glúteo y pierna, en `data/library`) están ya en su sitio, sin parches encima; el
  contenido es el mismo.
- Rendimiento: la sincronización recuerda la huella de cada elemento con su texto y solo la vuelve a calcular si cambió
  (`cloud/sync`): mirar qué hay que subir tarda la mitad con años de datos, y se hace en cada sincronización. Buscar un
  ejercicio por su nombre ya no junta y recorre la lista entera cada vez (`exByName`, en `library/model`): lo hacían las
  figuras, las listas y el entreno en curso, una vez por fila. El texto en el que busca el buscador de la Librería se calcula
  una vez por ejercicio. Lo que se pinta es lo mismo carácter a carácter (`tests/samehtml.py`, 106 pantallas).
- Cuentas: el correo técnico de cada cuenta, que nadie ve, pasa a ser `usuario@stratafit-960ec.firebaseapp.com`, con el dominio
  del propio proyecto de Firebase. La app registra con él y entra con él o, si la cuenta aún no se ha pasado, con el anterior
  (`cloud/auth`); las reglas de Firestore admiten los dos mientras tanto. Publicar la versión no cambia nada para nadie. Las
  cuentas se pasan desde GitHub Actions («Pasar las cuentas al dominio nuevo», `tools/admin/dominio.mjs`) conservando sus
  sesiones abiertas: Firebase las da por caducadas al cambiar el correo, y al pasar cada cuenta se le devuelve la validez que
  tenían. Antes de tocar ninguna se ensaya con una cuenta de prueba, que dice si de verdad se conservan; «aplicar» solo las
  pasa si es así ([cómo](docs/tecnica/backend.md#el-dominio-de-las-cuentas)). «Restablecer contraseña» y «Asignar rol»
  encuentran la cuenta con cualquiera de los dos, y «Comprobar Firebase» dice cuántas quedan por pasar.
- Cerrar sesión con un guardado todavía en marcha ya no deja en el móvil el núcleo escrito con sus partes borradas
  (`core/persist`: un guardado pedido antes de borrar el estado ya no escribe nada). Antes, la siguiente apertura se quedaba
  en «No se pudieron leer tus datos» sobre el inicio de sesión, sin poder entrar. Salió al probar el paso de las cuentas con el
  emulador de Firebase.
- Sin sitio en el móvil y con la sincronización en marcha, ya no se pierde nada: lo que el móvil no ha podido guardar sube
  igual a la nube, pero la sincronización no lo apunta como sincronizado hasta que está guardado (`savesBroken`, en
  `core/persist`; `saveMeta`, en `cloud/sync`), y lo que baja de la nube se apunta cuando ya está escrito. Antes, al volver a
  abrir la app, al móvil le faltaba ese entreno y, como constaba que lo había tenido, la nube lo daba por borrado y lo borraba
  también allí. Pasaba igual en la 1.0.31 publicada.
- La app abierta dos veces sobre lo mismo guardado (dos pestañas o, en Android, la app instalada y una pestaña; en el iPhone,
  la app instalada guarda aparte de Safari): guarda una sola cada vez. Cada guardado deja una marca (`ffrev`) y, antes de
  escribir, se mira que siga siendo la que esta apertura conoce; si otra ha guardado después, esta se queda atrás: no guarda,
  no sincroniza, no toca el entreno en curso y se recarga con lo último, sola si no se estaba viendo y con el aviso «La app
  está abierta en otra ventana» si sí (`core/persist`, `core/boot`). Antes, la segunda pisaba lo de la primera y la
  sincronización borraba de la nube lo que a esa le faltaba; también en la 1.0.31. El entreno en curso lo lleva quien lo
  empieza o lo reanuda, y una ventana sin entreno ya no borra el de otra (`workout/resume`)
  ([la app abierta dos veces](docs/tecnica/estado.md#la-app-abierta-dos-veces)).
- Arranque (`core/boot`): `start` es ahora la lista de sus pasos, cada uno con su nombre (los relojes del entreno, lo que quedó
  a medias, el entreno por reanudar y lo de después del primer pintado). Hace lo mismo y en el mismo orden.
- Revisión de la versión antes de publicarla: qué se miró, lo encontrado (lo de los dos puntos anteriores), lo comprobado y lo
  que queda por decidir, en [docs/tecnica/revision-1.0.32.md](docs/tecnica/revision-1.0.32.md). Pruebas nuevas en
  `tests/cloud.py` (el móvil sin poder guardar y la misma cuenta en dos pestañas) y en `tests/storage.py` (la app abierta dos
  veces); cada una falla si se quita su parte de la corrección.
- `tests/walk.py`: el paseo que compara dos compilaciones ya no da por distinta la misma pantalla según el momento en que mira
  las figuras de los ejercicios, que se mueven y se pintan poco a poco. Pasaba incluso entre dos copias de la
  misma compilación, sobre todo en GitHub. Ahora compara qué figura grande es, no su fotograma, y espera a que las pequeñas
  de las listas estén pintadas.
- Un guardado que falla con otro esperando detrás ya no deja el núcleo nombrando una parte que no se escribió
  (`core/persist`, `writeIdb`). Los guardados se deciden al momento, dando por escrito lo que el anterior todavía escribe; si
  ese fallaba (el móvil sin sitio), el siguiente podía escribir el núcleo con un mes de comidas nuevo que no estaba. Al volver
  a abrir la app salía «No se pudieron leer tus datos» y no dejaba guardar ni sincronizar. Ahora los decididos detrás de uno
  fallido no se escriben, lo que se sabe de cada clave vuelve a lo escrito de verdad y el siguiente guardado lo mira todo
  ([si un guardado falla](docs/tecnica/estado.md#si-un-guardado-falla)). Pasa igual en la 1.0.31 publicada (reproducido en
  una compilación suya); el código era el mismo desde la V1.0.2. Lo encontraron las pruebas al azar del guardado y la
  sincronización (más abajo).
- Lo sincronizado que no se pudo apuntar (el móvil sin sitio) se apunta en cuanto el móvil vuelve a guardar bien, sin esperar
  a la siguiente sincronización (`noteWaiting`, en `cloud/sync`), y nunca por delante de lo que todavía se está escribiendo.
  Antes, lo bajado mientras tanto quedaba guardado sin constar como sincronizado y, si se borraba sin conexión antes de la
  siguiente sincronización, volvía de la nube. Queda documentado el caso que no se puede cerrar sin cambiar el formato de lo
  guardado: algo borrado puede reaparecer una vez, sin perderse nada
  ([lo que puede volver a aparecer](docs/tecnica/backend.md#lo-que-puede-volver-a-aparecer)).
- Pruebas al azar del guardado y la sincronización (`tests/syncfuzz.py`, en la batería con diez semillas): dos móviles de la
  misma cuenta hacen secuencias aleatorias de acciones, sincronizaciones y recargas con fallos por medio (el móvil sin sitio de
  seis formas, sin red, cierres de golpe, la app abierta dos veces) y al final se comprueba que no falta nada de lo guardado o
  subido, que no vuelve nada de lo borrado y que los dos móviles y la nube tienen lo mismo. Encontraron los dos puntos
  anteriores. Para saber si detectan fallos de verdad se quitó, una cada vez, cada protección del guardado y de la
  sincronización (diez): las pruebas al azar fallan con las diez, y con cada una falla también una prueba fija de
  `tests/cloud.py` o `tests/storage.py` (la de «lo subido se apunta cuando el móvil ha terminado de guardarlo» es nueva)
  ([pruebas al azar](docs/tecnica/pruebas.md#pruebas-al-azar-del-guardado-y-la-sincronización)).
- Tipos comprobados (`tools/types.js`, en la batería): el comprobador de TypeScript pasa por todos los módulos, que siguen
  siendo JavaScript, con sus tipos en comentarios. Falla si se usa una clave de `S` que no existe, un valor de otro tipo o una
  función con lo que no es; en los nueve módulos del guardado y la sincronización, además, todo lleva su tipo y nada que pueda
  ser `null` se usa sin mirarlo. La forma de `S`, de `W` y de sus datos queda escrita en `src/types`. Solo se han añadido
  comentarios: la app compilada es idéntica, byte a byte, a la de antes de añadirlos
  ([tipos comprobados](docs/tecnica/tipos.md)).
- Pantallas legibles: las plantillas `html` largas van en varias líneas, con cada etiqueta sangrada según lo que contiene,
  en vez de en una sola línea de hasta 1.500 caracteres. Dentro de una plantilla `html`, un salto de línea no forma parte
  del HTML (entre dos atributos es el espacio que los separa): `build.py` los quita de la copia que compila
  (`tools/templates.js`), y se rechazan donde se esperaría un espacio, como entre dos palabras. `npm run format` reparte
  solo las que pasan de 140 columnas: 429 de las 657. La app compilada es idéntica, byte a byte, a la de antes de
  repartirlas; lo único que cambia es anterior a la regla: la pantalla del análisis mensual ya no lleva en su HTML los seis
  saltos de línea que tenía escritos (no se veían). Los dos módulos que reescribían las figuras nuevas siguen ya la regla
  ([plantillas HTML](docs/tecnica/desarrollo.md#plantillas-html)).
- Nombres legibles para las clases CSS. Primer lote: las 53 de dos letras (`cd` → `card`, `sp` → `sheet`, `mu` → `muted`…).
  Segundo lote: 104 de las piezas comunes, el entreno, la librería, los programas y la descarga (`dgc` → `dialog-box`,
  `eqb` → `filter-btn`, `lvp` → `level-pill`, `dlo` → `deload-skip`…). Tercer lote: 117 del seguimiento, la apariencia, el
  recorrido, el primer arranque, la cuenta y el perfil (`rnp` → `release-notes`, `trtp` → `tour-tip`, `lgc` → `login-card`,
  `srl` → `setting-label`…). Cuarto lote: 61 del WOD, el resumen del entreno, las medidas y la nutrición (`f2t` → `wod-time`,
  `f2dc` → `delta-chip`, `mnk` → `goals-ring`, `nwd` → `nutri-week-day`…). Quedan cinco que no tienen estilo (las siete de
  las figuras, en el quinto lote, más arriba).
  `tools/classes.js` las cambia a la vez en los estilos, el código y las pruebas, y solo donde el nombre es una clase. Lo que
  se ve no cambia: con el mapa `tests/clases-1.0.32.txt`, que traduce los nombres de la versión anterior, el HTML de las 106
  pantallas es el mismo, el paseo al azar no encuentra diferencias y las 282 capturas salen iguales, píxel a píxel. La app
  pesa 14 KB más entre los cuatro lotes. Fuera, de paso, siete reglas de estilo que ya no usaba nadie (`.r` y `.ver`) y que
  `tools/check.js` no veía, porque sus nombres son también palabras del código. Y una comprobación nueva en la batería
  (`tools/classes.js --check`): toda clase que el código pone o busca, y toda la que buscan las pruebas, tiene que estar en
  `src/css`, así que una mal escrita, o una renombrada que vuelva con su nombre viejo al fusionar una rama anterior, ya no
  pasa sin que nadie lo vea ([clases CSS](docs/tecnica/clases.md)).
- Gráfica de progreso: al elegir un punto que es récord sale «RÉCORD» junto a la cifra. No salía nunca: la cifra se pintaba
  antes de calcular qué puntos son récord. Ahora se calcula al sacar los puntos (`progressSeries`).
- Programas y Perfil: el nombre de un programa va como el resto de títulos, en el color del texto y sin las letras separadas.
  Su clase se llamaba igual que la de la etiqueta «RÉCORD» (`pgr`) y los dos estilos se mezclaban; ahora son `program-row` y
  `record-tag`.
- Inicio de sesión: el logo llena su marco. Se dibujaba más pequeño y algo estrecho (92 × 100 en un marco de 120 × 120): su
  clase se llamaba igual que la del botón «Privacidad» (`lgl`) y recibía su relleno. Ahora son `login-logo` y `login-link`.
- El aviso de versión nueva compara todas las cifras de la versión (`isNewerVersion`), no solo tres: a partir de ahora la
  revisión de una versión lleva una cuarta cifra (1.1.0.1), que `build.py` reconoce sin más como revisión de la de sus tres
  primeras. La cuenta la hace la app ya instalada, así que vale para lo que se publique después de esta.
- Pruebas: `tests/login.py` (el fondo del inicio de sesión a diez tamaños, con el contraste de cada texto, y lo que va debajo
  de la tarjeta), `tests/covers.py` (la portada de cada día por programa y por sexo, los descansos, los workouts personalizados
  y el texto de la tarjeta del día sobre las 22 portadas), `tests/smoke.py` (el fondo de la app, liso, con Cristal y sin él),
  `tests/cloud.py` (un cambio hecho en su sitio cuenta como pendiente), `tests/training.py` (buscar por nombre da lo mismo que
  recorrer la lista), `tests/perf.py` (mide también el buscador de la Librería),
  `tests/dominio.test.mjs` (el paso de las cuentas, con una Authentication de mentira), `tests/cloud.py` (una cuenta con el
  dominio anterior entra, se pasa y su sesión sigue abierta), `tests/rules.test.mjs` (los dos dominios, y ninguno que solo se
  parezca) y la cuarta cifra en `tests/changelog.py`, `tests/followup.py` y `tests/deploy.py`.
- Documentación: la V1.0.31 comprobada en el iPhone del propietario, las versiones 1.0.3 y 1.0.31 en la documentación
  funcional y el estado de App Check (en marcha, sin exigir); el pendiente 7 de la auditoría (el nombre de «Log out»), hecho.
- Idiomas ([cómo está hecho](docs/tecnica/idiomas.md)): el código y los datos siguen en español y el inglés se aplica al
  pintar, con el español de clave. `core/util` decide el idioma al cargar (`LANG`: el elegido en Ajustes, `fflang`, o el del
  móvil; `LOCALE` para fechas y números) y `src/index.html` hace la misma cuenta antes de que cargue el código (`<html
  lang>`, las pestañas, el manifiesto en inglés y la pantalla de error del arranque, escrita en los dos). En inglés,
  `core/boot` carga el diccionario antes del primer pintado (`loadEnglish`: `i18n/en-ui`, `en-library`, `en-foods`,
  `en-programs` y `en-more`, unos 160 KB que en español no se descargan) y `core/html` traduce cada plantilla: el texto
  entre etiquetas y los atributos que se leen son frases, con sus valores como `{0}`; un valor que es una frase del
  diccionario se traduce donde se lee, nunca en un `value`, un `data-…` o una clase. Los textos compuestos se escriben con
  ``say`…` `` en vez de sumando trozos (unas 330 sumas cambiadas), y lo que no pasa por una plantilla, con `tr()` (el reloj
  del WOD, la imagen para compartir, el PDF del análisis, el `.ics` del pesaje, los nombres de archivo). Los consejos y la
  ejecución de los 529 ejercicios van en `i18n/en-exinfo`, que se carga en lugar de `data/exinfo`.
- Lo que se guarda no depende del idioma: va en español y se traduce al enseñarlo (el título y el resultado de un cardio o
  de un WOD ya no se componen con el idioma de la app). Una cuenta sirve igual en un móvil en español y en otro en inglés.
- La nota de cada versión en inglés: `CHANGELOG.en.md`, que `build.py` (`english`) mete en `data/release` y en
  `version.json` como `en`, al lado de la española; la compilación se detiene si la versión no la tiene o si no dice lo
  mismo. Las apps instaladas hasta la 1.0.31 no miran ese campo.
- `tools/i18n.js` (en la batería, `--check`): saca del código las frases que la app va a buscar, con las mismas claves, y
  dice cuáles faltan en el diccionario y cuáles sobran; avisa de un texto escrito en la página sin `tr()`, de una plantilla
  con texto al cargar un módulo y de un `raw()` de una clase que es una frase. Lo que no se traduce (igual en inglés, o no
  se enseña) está en `tools/i18n-skip.json`.
- Pruebas del inglés: `tests/i18n.test.mjs` (el motor, sin navegador), `tests/english.py` (qué idioma sale con cada móvil y
  cada elección, Ajustes → Idiomas, las 119 pantallas y otras doce en inglés sin un texto en español a la vista, el PDF, la
  imagen y los archivos, y que con los mismos pasos se guarda lo mismo en los dos idiomas), el catálogo en inglés en
  `tests/exinfo.test.mjs`, la nota en inglés en `tests/changelog.py` y el manifiesto y los trozos del diccionario en
  `tests/deploy.py`. Las demás pruebas abren la app con el navegador en español (`tests/browser.py`); los tamaños de
  pantalla y las zonas táctiles (`tests/layout.py`, `tests/a11y.py`) se pasan además en inglés (`SF_LOCALE=en-US`), porque
  los textos miden otra cosa: así salió que «Skip», más corto que «Saltar», dejaba su zona táctil en 38 px. Pintar tarda lo
  mismo en los dos idiomas (medido con la CPU cuatro veces más lenta: las mismas siete pantallas, sin diferencia).
- Optimización y limpieza (27-11-2026, [cómo se hizo](docs/tecnica/revision-1.0.4.md#optimización-y-limpieza)): el
  motor 3D sin código muerto (fuera 90 declaraciones que nunca se leían y tres sumas que no hacían nada), con la huella de
  todo lo que dibuja igual antes y después (`tools/figuras3d/huella.js`, nueva); `tools/check.js` lo vigila (regla 14).
- La frontera con el sistema, base para llevar la app a iOS y Android: lo que dentro de una app nativa se hace de otra forma
  va en un solo módulo por cosa: «Compartir» y copiar en `system/files` (`shareFiles`, `shareText`, `canShareText`), IndexedDB
  en `core/idb` (`hasIdb`, `idbDrop`), el almacenamiento persistente en `system/space` (`keepStorage`) y la conexión y el
  navegador en `core/platform` (`isOffline`, `userAgent`). `tools/check.js` lo vigila (regla 15) y
  [Llevarla a iOS y Android](docs/tecnica/movil.md) cuenta qué cambia en cada módulo y los pasos.
- Lo repetido, en un solo sitio: las cifras de la portada de un día (`dayStats` y `daySets`, para el día, Overview y la vista
  previa de un entreno a la carta) y el relleno y el borde del PDF (`fillStroke`). `copyText` sin el campo que enseña el texto
  ya no intenta la copia antigua, que sin él no copia nada.
- `tests/perf.py` mide también el paquete que se publica (`dist/app/index.html`), y la documentación queda al día: las reglas
  14 y 15, las herramientas nuevas, lo medido en la V1.0.4 y `tools/figuras3d/README.md`, que aún hablaba de un prototipo.
- Registros se pinta por tandas de 60: al llegar al final, o con «Ver más registros», la tanda siguiente; al borrar uno,
  se vuelve a pintar hasta donde se había llegado. Con 700 entrenos, abrirla pasa de unos 32 ms a 4 (y de 70 a 15 hasta
  verse), y con todas las tandas el HTML es el mismo que antes. La comprobación de los datos al abrir (`core/repair`) tarda
  la mitad: en el historial de cada ejercicio, cada valor solo se reescribe si no es ya un número válido.

## [1.0.31] — 2026-11-16

Revisión de la [1.0.3]: arregla lo que salió al probarla en un iPhone. No es otra versión, así que la app enseña sus arreglos
en la misma tarjeta que las novedades de la 1.0.3, cada apartado con el número de la suya.

### Correcciones
- Sin conexión: la app vuelve a abrir en modo avión (salía «StrataFit no ha podido iniciarse»). Se corrigió el mismo día en
  que salió la 1.0.3.
- Remo: la palada va seguida y con su orden (primero las piernas, después el tronco y al final los brazos; al revés a la
  vuelta), y el asiento corre por su guía.
- SkiErg: las asas bajan por delante del cuerpo hasta los muslos, sin pararse arriba ni abajo.
- Saco de boxeo: guardia, directo y cruzado, con los pies en el suelo (el de delante quedaba hundido en él).
- Assault bike: los brazos van y vienen con sus palancas, con mucho más recorrido.
- Comba y double unders: la cuerda da la vuelta entera y pasa bajo los pies en cada salto (dos veces en los double unders);
  con «Reducir animaciones», enseña «Inicio» y «Salto».
- Comba boxeo: tiene su propia figura, un pie y después el otro.
- Burpees, correr, gatear y empujar el trineo: la figura grande ya no se sale un momento de su recuadro ni sale más pequeña
  de lo que cabe.

### Interno
- Motor de las figuras (`extras/rig`, `extras/figure`): `flow` (un gesto que va y vuelve sin pausa en los extremos), `hop` (la
  postura intermedia es lo más alto de un salto: se llega frenando y se sale acelerando), la pieza de material `by` (va con
  un punto del cuerpo sin girar con él, como el asiento del remo; con vueltas, gira sobre él a velocidad constante, como la
  cuerda) y `rigMoments` (el encuadre de la figura grande mira los octavos del gesto y cada octavo de vuelta de lo que gira,
  no solo los cuartos). El momento 2 de un ciclo es el 0: antes era medio gesto hacia atrás, que agrandaba el encuadre.
- Las posturas quietas se encuadran con lo que ocupan ellas, no con todo el recorrido.
- Pruebas: `tests/rig.test.mjs` pasa de 31 a 38 (la figura cabe en su encuadre en todo momento, un pie plano no se hunde en el
  suelo, y el remo, el SkiErg, el saco, la bici de aire y la comba hacen lo que tienen que hacer) y `tests/figures.py`, de 145
  a 188 comprobaciones (los gestos seguidos no se paran y vuelven a su sitio, la cuerda gira una o dos vueltas por salto, y
  las posturas quietas de un salto).
- `tests/run.sh`: cada prueba tiene un tiempo máximo (15 minutos): una que se quede colgada se para y falla con su nombre.
- Revisiones (`build.py`, `cards`): una entrada de este historial puede ser la revisión de otra. Su tarjeta (el aviso de
  versión nueva, las novedades y Ajustes) es la de la versión que revisa con lo suyo delante, y `version.json` ya no lleva
  aparte la versión revisada. El número es el de esa versión con una cifra más, que para el aviso es mayor que cualquier
  1.0.x de una cifra: tras la 1.0.31 no puede venir una 1.0.4. `tests/changelog.py` (21 comprobaciones) y la nota de Ajustes
  en `tests/followup.py`.
- Documentación: el resultado de la lista de la V1.0.3 en el iPhone del propietario ([pruebas](docs/tecnica/pruebas.md)) y el
  estado de App Check y de las alertas de Dependabot.

## [1.0.3] — 2026-11-16

### Novedades
- Los ejercicios se ven: cada uno de los 551 ejercicios de la librería tiene su figura haciéndolo, con los músculos que
  trabajan en color y con su máquina, su polea o su material. Al tocarla, «Cómo se hace» la enseña en grande y en movimiento,
  del inicio al final del gesto; con «Reducir animaciones», las posturas quietas.
- Nutrición, la semana: una barra por día con sus kcal frente a tu objetivo, la media de kcal y de proteína y los días en
  objetivo. En el Dashboard, la tarjeta «Nutrición · 7 días».
- Ejercicios propios: desde su ficha puedes renombrarlos (con su historial, sus récords y sus notas) y eliminarlos.
- Evolución del peso: el historial de tus pesajes, que se pueden borrar.
- «Deshacer»: al quitar un alimento, un ejercicio del día, un plato guardado o una serie ya hecha, al reiniciar la semana y al
  guardar una plantilla sobre otra, el aviso trae «Deshacer» durante unos segundos.

### Mejoras
- Todo el texto se lee mejor: se ha medido el contraste de cada texto, con los dos temas, el estilo Cristal y todos los
  colores de acento, y se han ajustado los colores hasta que todos llegan.
- Lo que escribes se comprueba: los gramos, tu peso, tu edad, tu altura y las repeticiones y el peso de una serie solo admiten
  valores posibles (los decimales, también con coma). Los nombres y las notas tienen un largo máximo.
- Peso sugerido: cada serie parte del peso que tuvo la última vez.
- Al borrar un entreno en Registros se borran también sus series: los récords, las gráficas y la progresión se recalculan.
- Los botones pequeños (flechas, − y +, ✕, casillas y desplegables) responden también alrededor: es más fácil acertar.
- Los avisos caben en la pantalla, duran según su largo y no tapan lo que hay debajo. Si algo falla de forma inesperada, la
  app lo dice, y si algo tarda en descargarse, dice «Cargando…».
- Más rápida con muchos datos: Registros se abre más de tres veces antes con cientos de entrenos, y el Dashboard, un 30 % antes.
- La copia automática del día se hace también al volver a la app sin haberla cerrado.
- «Atrás» en un workout que estás editando pregunta si lo descartas, y en un grupo de la librería vuelve a los grupos.
- Las fotos de ejercicio dejan su sitio a las figuras: la app descarga unos 280 KB menos al instalarse.
- Registros va del día más reciente al más antiguo, también si apuntas un cardio con la fecha de otro día.
- Entreno: la figura de cada ejercicio queda arriba, junto a su nombre, y «RIR 1-2», «Descanso 3:00» o «Tempo 3/0/1/0» ya
  no se parten entre dos líneas.
- Evolución del peso: las fechas de la gráfica se leen («28 sept», «oct 2026»).

### Correcciones
- Actualizaciones: si alguna vez abriste la app con conexión desde un acceso directo del icono («Entreno de hoy», «Nutrición
  de hoy» o «Registrar el peso»), al publicarse una versión la app seguía abriendo la anterior, con el aviso de versión nueva
  una y otra vez, y podía dejar de arrancar. Ya no ocurre, y un móvil que se quedó así se arregla solo al abrirla con conexión.
- Con una versión nueva ya descargada, si cerrabas el aviso o estabas en mitad de un entreno, lo que se descarga al usarlo (el
  temporizador WOD, los consejos de un ejercicio, el análisis mensual, el PDF, el CSV, la búsqueda de alimentos en internet y
  el escáner) no se abría hasta actualizar.
- Nutrición: al reducir las comidas al día, lo anotado en las que ya no están se sigue viendo y contando. Y «ayer» ya no se
  salta un día tras el cambio de hora de marzo.
- Entreno: la duración no cuenta las pausas. Reanudar un entreno a medias tras cambiar los ejercicios del día sigue con los
  que empezó (antes no se podía guardar). Al cambiar un ejercicio por otro (Swap), las series hechas se quedan en el suyo.
- Récords: los ejercicios que se miden en metros o segundos ya no salen con un 1RM imposible, y una serie sin repeticiones, de
  más de 30 o un drop set no cuentan como marca. El aviso «Nuevo récord» sale una vez.
- La semana de descarga y el calentamiento, con pesos ligeros, ya no proponen más peso que el normal.
- Con las cargas en libras, el análisis mensual y su PDF van en libras.
- Dashboard: «Últimos 7 días» contaba un día de más de madrugada, y los kilómetros de cardio se redondean bien.
- Los objetivos calculados nunca bajan de 800 kcal ni dan porcentajes imposibles.
- Un workout sin terminar de crear ya no se queda vacío en la lista, un día sin ejercicios no ofrece empezar y un ejercicio
  nuevo con el nombre de otro no se duplica.
- Una copia de seguridad dañada o manipulada ya no puede dejar una pantalla en blanco: lo que no vale se descarta al abrir.
- En móviles estrechos, los grupos de la librería de ejercicios se salían por la derecha.
- Si fallaba la descarga de una parte de la app, no se podía reintentar sin cerrarla. La lista de copias automáticas podía
  fallar al volver a la app tras un rato en segundo plano.
- Con VoiceOver, la página de Ajustes se quedaba sin nombre al cambiar un ajuste.

### Interno
- Auditoría técnica de la V1.0.2 ([informe](docs/tecnica/auditoria-1.0.3.md)): diagnóstico por áreas, lo corregido y lo pendiente.
- `core/calc`: los cálculos (sumas de nutrición, objetivos, volumen, mejor marca, semanas), en un módulo sin estado, con
  `tests/calc.test.mjs` (21 pruebas sin navegador). El Dashboard, Nutrición y el análisis mensual suman con las mismas funciones.
- `tests/calc.py`: las sumas de Nutrición, los objetivos (Mifflin-St Jeor), el volumen de un entreno (kg y lb), el 1RM estimado,
  las fechas en los cambios de hora y la semana se comparan con la misma cuenta hecha aparte, con datos al azar; y la validación
  de lo que se escribe. `typedNum` (`core/util`), `nutriDate` (`core/state`) y `BIO_RANGES` (`core/calc`).
- `tests/contrast.py`: contraste de cada texto contra su fondo real (WCAG AA), 35.000 textos en 32 configuraciones. Colores de
  texto por nivel de Cristal (`css/90-glass`), degradado del acento para lo que lleva texto (`--ag`) y acento acotado detrás del
  texto (`--gmid`); un color propio elige el texto de encima con 4,5:1.
- `tests/samehtml.py`: compara el HTML de las 47 pantallas entre dos compilaciones.
- Fases 4 y 5 de la auditoría. `core/calc` reúne también las reglas del entreno: en qué se mide un ejercicio, qué serie cuenta
  para las marcas (`liftScore`, una sola regla para récords, gráficas, estancamiento, análisis y resumen), la duración sin
  pausas y la progresión (`progressionRule`, `nextWeight`, `deloadWeight`, `dropSetWeight`), con 13 pruebas sueltas más (34).
- `library/custom` (ejercicios propios). Cada entreno y sus series llevan la misma marca (`t`), para borrarlos juntos.
- `core/repair` valida más al arrancar: cada dato de los ejercicios del plan, las fechas y los números de entrenos, historial,
  récords, pesajes y medidas, y la forma de los workouts propios. `tests/security.py` restaura una copia manipulada entera.
- `tests/training.py` (76 comprobaciones del entreno) y `tests/dashboard.py` (39: cada cifra del Dashboard, los CSV y la copia
  de seguridad, frente a cuentas hechas aparte con cinco meses de datos al azar).
- Fases 6 y 7. `core/toast`: aviso con «Deshacer» y región `aria-live`. `core/lazy` (`lazyLoad`): «Cargando…» y reintento
  tras un fallo de descarga (Chrome guarda el fallo de un `import()` mientras dura la página: se reintenta con otra URL).
  Zonas táctiles con pseudo-elementos (`css/97-touch-targets`, clase `tz`): no cambian el dibujo de la pantalla.
- `tests/layout.py` (47 pantallas en 5 tamaños, de 320 a 1280 px: sin desbordes ni textos cortados, y sin saltos al arrancar),
  `tests/ux.py` (26 comprobaciones: avisos, deshacer, «atrás», cargas con mala cobertura) y `tests/a11y.py` mide la zona que
  responde de cada control, con la pantalla quieta (ninguno por debajo de 24 × 24 px; antes, 10).
- Integración continua: `npm audit` en cada subida (avisa, no detiene) y las pruebas también en Firefox (informativo).
- Rendimiento medido frente a la V1.0.2 ([Rendimiento](docs/tecnica/rendimiento.md)): `fmtDate` (`core/util`) reutiliza los
  formatos de fecha y `mondayKey` (`core/calc`) recuerda el lunes de cada día. `tests/perf.py` mide también abrir Registros.
  `tests/samehtml.py` ya no cuenta como distinto lo que depende del momento (Diagnóstico, la burbuja de la barra).
- El aviso breve no recoge los toques (`pointer-events`): con la letra de los ordenadores de GitHub, más ancha, tapaba el
  título de la página y el gesto de volver no empezaba. `tests/browser.py`: `SF_FONT` pone otra letra en toda la app, para
  repetir aquí lo que falla allí.
- Fase 3. `core/idb` (IndexedDB con promesas, para `core/persist` y `system/snapshots`), `core/parts` (cómo se reparte el
  estado en claves, sin estado, con `tests/parts.test.mjs`) y `cloud/docs` (qué va en cada documento de Firestore):
  `core/persist` pasa de 681 a 565 líneas y `cloud/sync`, de 627 a 509. Vistas partidas en funciones con nombre
  (`workout/day`, `profile/analysis`, `nutrition/goals`, `dashboard/reminder`); el análisis mensual y su PDF usan las mismas
  frases. Lo repetido entre módulos, en un solo sitio (`appBusy`, `syncBusy`, `programName`, `startPlanFromWeekOne`,
  `addOwnProgram`, `isPlan`, `mealList`, `readTextFile`, `saveBlob`, `dialogButtons`, `backRow`, `waitingView`…).
- `tests/samehtml.py --mas`: 106 estados (las 47 pantallas y subpáginas, avisos y estados de edición), idénticos antes y
  después de la fase 3.
- Service worker (`static/sw.js`): todo se guarda y se busca por su dirección sin parámetros (`keyOf`). Antes, abrir
  `./?a=peso` con conexión dejaba otra copia del documento con esa dirección, que no se actualizaba y salía antes que la buena
  (la caché devuelve la primera que coincide sin mirar los parámetros). Al activarse, el service worker nuevo borra esas copias:
  así se arreglan los móviles que venían de la V1.0.2 o anteriores. Lo encontró la prueba en Firefox, donde «sin conexión»
  no corta las peticiones del service worker. `tests/deploy.py` (54 comprobaciones) abre un acceso directo con conexión y
  actualiza desde el service worker anterior (`tests/sw-anterior.js`), con la caché HTTP caducada.
- El service worker conserva el código de la versión anterior hasta la siguiente actualización (anota en la caché cuál es
  el de cada versión, `codigo-actual.json`): antes lo borraba al activarse, y la página aún abierta de esa versión ya no
  podía cargar lo que no había usado. La limpieza de la activación no la deja a medias si algo falla (sin espacio, o con la
  nota ilegible). Las dos comprobaciones del WOD de `tests/deploy.py` miraban toda la página, donde «AMRAP» sale siempre: ahora
  miran la hoja.
- En WebKit, el texto de la opción elegida de un `select` cuenta como contenido que se sale si es más ancho que él: el
  desplegable corto del entreno (Tempo) ensanchaba la página a 446 px en las pruebas con móviles de 320 a 430. `.psel` lo
  recorta a lo ancho. `tests/layout.py` dice mejor quién ensancha la página (recorta cada hijo antes de ocultarlo).
- `tests/cloud.py` reconoce cómo dice Firefox que una petición no llegó por falta de conexión.
- App Check (I-05), listo para activarse en cuanto estén sus dos valores de la consola: la CSP abre también las peticiones
  propias de reCAPTCHA (lo piden sus preguntas frecuentes, y faltaba); entrar y sincronizar esperan su token 8 s como mucho y
  siguen sin él si reCAPTCHA falla, tarda o no hay conexión (antes podían quedarse esperando); el fallo se anota una vez en
  Diagnóstico; y el sello de reCAPTCHA no ocupa sitio. `tests/cloud.py` (111 comprobaciones) lo prueba sobre una compilación
  con App Check y su CSP de verdad (`build.py --appcheck`), con un reCAPTCHA de prueba para todas las pruebas
  (`tests/browser.py`). La batería entera pasa también con App Check configurado.
- App Check, activado con sus dos valores (`cloud/config`). Que reCAPTCHA no cargue (sin conexión, un bloqueador) no es un fallo
  de arranque: la pantalla de error de `src/index.html` solo cuenta el código de la propia app. Recién publicada la V1.0.3
  contaba cualquier script, y en modo avión salía «StrataFit no ha podido iniciarse» sobre la app, que funcionaba debajo;
  corregido el mismo día, sin cambiar el número de versión. Las pruebas usaban un reCAPTCHA simulado que nunca fallaba al
  cargar: `tests/browser.py` tiene ahora uno que falla (`__sfRecaptchaFail`), `tests/deploy.py` abre con él el paquete con
  conexión y en modo avión, y `tests/cloud.py` comprueba que la pantalla de error no sale con reCAPTCHA bloqueado.
- Figuras de ejercicio ([Figuras](docs/tecnica/figuras.md)): modelo articulado de perfil, de frente y de espaldas (`extras/rig`,
  `data/figure`, que genera `tools/figure.js`), material (`extras/gear`), 82 familias de movimiento (`extras/moves`) y la tabla
  de qué familia y qué variantes lleva cada ejercicio (`data/figposes`); el dibujo y el movimiento, en `extras/figure`. El codo
  y la rodilla doblan siempre hacia su lado y el brazo se ve en escorzo antes que cerrar el codo más de su tope. Las máquinas
  se mueven como máquinas (en la Smith la barra va por su guía; las palancas giran sobre su eje sin cambiar de largo: `gl`), en
  los pesos muertos la barra sube pegada a las piernas, quien se inclina echa la cadera atrás, en las dominadas el cuerpo sube
  recto y en las zancadas el paso se da por el aire. Lo que es un ciclo (correr, andar, pedalear, la elíptica, la escaladora,
  nadar, el trineo, los gateos, las cuerdas) se escribe como medio ciclo que se repite sin parar con los lados cambiados
  (`cycle`); una postura intermedia puede ser solo el camino (`via`) y no una fase que se enseñe; y una pieza del material
  puede deslizarse con el gesto (`slide`: los peldaños de la escaladora).
- Fuera `library/photo`, las 28 fotos (`src/img/ex`), su CSS y `tests/photos.py`; los otros nombres de búsqueda pasan a
  `data/aliases`. `tests/rig.test.mjs` (31 pruebas: figura, piezas, articulaciones dentro de su recorrido, manos y pies en su
  sitio, suelo, continuidad, guías, palancas, equilibrio, barras que no atraviesan el cuerpo y ciclos sin costuras, en los 551
  ejercicios) y `tests/figures.py` (145 comprobaciones en navegador).
- Listas con figuras: la figura quieta de cada ejercicio se calcula una vez para todos los tamaños, y una lista larga (un
  grupo de la librería, el buscador, «Añadir ejercicio», Swap) solo pinta las de las primeras filas; las demás llevan un hueco
  que se rellena al acercarse a la pantalla (`exPictureLater`, con `IntersectionObserver`) y, en cualquier caso, por tandas
  en el medio segundo siguiente. Abrir de nuevo el grupo de 64 ejercicios o escribir en el buscador cuesta la mitad. La
  figura grande no calcula nada durante la pausa de cada extremo del gesto.
- Repaso de la app (47 pantallas en claro, oscuro, móvil pequeño y tableta): en el análisis mensual y su PDF la línea del
  plan ya no tacha la cifra de una semana; la ficha de un ejercicio propio dice «Toca la imagen»; en una tableta, la cabecera
  fija del entreno (Cristal) lleva las esquinas redondeadas.

## [1.0.2] — 2026-11-12

### Novedades
- Aviso de espacio: si lo que guarda la app se acerca al límite del móvil, te lo dice (como mucho una vez a la semana) y te lleva
  a la copia de seguridad. Diagnóstico enseña el espacio usado.
- En un iPhone con el icono de antes del logo nuevo, la app explica cómo cambiarlo: sincronizar, quitarla de la pantalla de
  inicio y volver a añadirla desde Safari. También en Ajustes → App → El icono nuevo.

### Mejoras
- Tus entrenos, tu historial y tus comidas tienen sitio para años de uso: se guardan en la base de datos del navegador, sin el
  límite de unos 5 MB de antes. Pasan solos la primera vez que abres esta versión.
- Guardar va más rápido con muchos datos: anotar agua o una comida, o cambiar de pestaña o de día, ya no repasa todos tus datos.
- Con VoiceOver, cada hoja, página, aviso y menú se anuncia como ventana; el foco va a ella al abrirla y vuelve al cerrarla.
- La app abre sin volver a descargar su código, y una instalación o actualización nunca deja la página a medias.

### Correcciones
- Si los datos del móvil no se pueden leer, la app no guarda ni sincroniza nada (así no se borran en tu cuenta) y ofrece
  «Reintentar» y «Bajar de mi cuenta».
- Lo que se dañe en el móvil se vuelve a bajar de tu cuenta, en vez de borrarse también allí. Lo mismo al «Restablecer» desde la
  pantalla de error.
- Restaurar una copia con muchos datos ya no falla por falta de espacio.

### Interno
- Código claro (I-17): acciones (R1) y claves del estado (R2) con nombres que se entienden (T-23, [nombres](docs/tecnica/nombres.md));
  `core/schema` las traduce a las claves guardadas, que no cambian. Vistas largas partidas en piezas con nombre (R4). Comprobado
  con 282 capturas, el HTML de cada pantalla y el paseo aleatorio frente a la versión anterior. Los campos de dentro de cada dato
  (R3) no se renombran: obligaría a migrar cuentas, copias y códigos de programa.
- Datos (I-04, I-10): partes en IndexedDB (`ffdata`), con lista de partes en el núcleo (`_pk`), escritura en orden, `partsLost`,
  `savesDone`/`reloadApp`, pistas de `saveState` y repaso a los 2 s; copia previa a restaurar aparte; `system/space`.
  `cloud/sync` olvida las huellas de lo dañado y no sincroniza sin los datos del móvil.
- Rendimiento (T-26): `tests/perf.py` y [rendimiento](docs/tecnica/rendimiento.md), medido frente a la V1.0.1.
- Sin estilos en línea (I-14): clases de `css/99-utilities` y `data-style` con `core/dynstyle`; la CSP solo admite la hoja de la
  app; `tools/check.js` lo vigila.
- Accesibilidad (I-06): `role="dialog"`, `aria-modal` y foco en hojas, avisos, menú y WOD.
- Service worker (I-08, I-09): la instalación guarda la página solo con todo su código; el código sale de la caché.
- Nube: el índice se limpia solo de documentos que ya no existen (I-11); App Check preparado y apagado hasta configurarlo (I-05).
- GitHub Actions (T-24): al publicar, primero las reglas de Firestore y después la app. `tests/deploy.py` anota las peticiones si
  una recarga se queda colgada (I-13).
- Después de publicarla, con el mismo número y sin aviso: la sincronización junta los cambios y los sube como mucho 30 s después
  del primero (antes, 4 s después de cada uno) y al pasar la app a segundo plano, para gastar menos escrituras de Firestore.

## [1.0.1] — 2026-11-11

### Novedades
- Bienvenida al crear una cuenta: gracias por probar la app, aviso de que está en fase de pruebas y tus datos (sexo, edad,
  altura, peso, actividad y objetivo), con los que la app calcula tus calorías y te recomienda programas.
- Las cuentas nuevas empiezan sin programa: Workout te invita a elegir uno con «Seleccionar programa».
- Logo nuevo, también en el icono de la app; y cada acceso directo del icono tiene el suyo.
- Al completar un día pasas al siguiente. Si toca descanso, la app se queda en él hasta que lo marques como completado.
- Nutri-Score de los alimentos que buscas o escaneas.
- Lo que buscas o escaneas se guarda en «Mis alimentos», y cualquier alimento propio se puede borrar.
- Ajustes avanzados: el esfuerzo de cada serie (RPE) es opcional y viene desactivado. Al activarlo, una ventana te explica cómo
  funciona.
- Administración: cuántas cuentas usan iPhone y cuántas Android.

### Mejoras
- El color de partida es el azul del logo; si ya elegiste uno, lo conservas.
- Las series de trabajo se llaman WKT; en un drop set o un rest-pause, solo la fila de debajo lleva DS o RP.
- Al marcar con su casilla la última serie que faltaba sale «¿Guardar el entreno?».
- Los botones de cada ejercicio (Tips, Notas, Tempo, Descanso, Historial, Swap y Discos), con la misma altura y alineados.
- La barra de pestañas va más fluida al deslizar el dedo por ella.
- Elegir un color propio ya no frena la app.
- «Press inclinado en máquina» en lugar del convergente en Bro Split y Push Pull Leg.
- Aviso legal: uso gratuito durante la fase de pruebas, con riesgo de perder datos.
- Diagnóstico dice cuánto tarda en pintarse cada pantalla.
- Al volver a Administración se ve lo ya cargado mientras se actualiza.

### Correcciones
- En el iPhone, deslizar para volver ya no deja la pantalla en negro, tampoco en un entreno.
- El sonido vuelve al quitar el silencio del móvil, sin tener que salir de la app.
- La búsqueda de alimentos y el escáner de códigos ya no fallan a ratos: prueban otro servicio y lo reintentan, y dicen
  claramente si no hay conexión, si el servicio está saturado o si no hay resultados.

### Interno
- Atrás en iPhone (I-20): sin la entrada de más del historial (`core/back`, `core/platform`); mientras algo sigue al dedo, sin
  desenfoque de fondo; rastro de páginas en `core/ui` para ver debajo la página a la que se vuelve.
- Sonido (I-21): el `AudioContext` se reanuda antes de cada aviso, también desde «interrupted», y se suspende al acabar.
- Alimentos en línea (I-22): primero search-a-licious y `cgi/search.pl` de respaldo, reintento, caché de búsquedas y errores con
  nombre; `tests/foods.py` con Open Food Facts simulado. Escáner: cada apertura de la cámara y cada búsqueda por código llevan su
  número (`scanTry`), y lo que llega tarde se apaga o se ignora.
- Barra de pestañas (I-19): medidas guardadas, burbuja sin transición al arrastrar y pintado de la pestaña tras el siguiente
  fotograma. Color propio (I-18): vista previa por fotograma y un solo guardado.
- `system/welcome`, `core/brand`, `workout/rpe` y `tools/marca.py` (logo e iconos desde `src/img/brand`); claves nuevas `np`, `nw`,
  `mv` (cambios de datos de una versión a otra, `core/repair`), `rpe`, y `ns` y `ean` en `cf` y `bc`.
- Perfil de Firestore: campo `os` (T-28), en una escritura aparte; `firestore.rules` lo admite. *Desplegar reglas* ya no toca los
  índices (I-16) y sale `firestore.indexes.json`.
- Cada móvil anota la versión con la que empezó (`ffinst`): si es anterior a la 1.0.1, su icono es el de antes del logo nuevo.
- GitHub Actions prueba las ramas `desarrollo-*`. Publicar en Pages con `upload-pages-artifact@v5` y `deploy-pages@v5`, con
  Node.js 24 (I-07); las pruebas ya corren en Ubuntu 26.04.

## [1.0.0] — 2026-11-04

### Novedades
- Cuentas: entras con tu usuario y contraseña, sin ningún dato personal.
- Tus datos se guardan también en la nube: no los pierdes y puedes usar la app en varios móviles.
- Sin conexión todo sigue funcionando; lo que hagas se sube solo al volver la red.
- Ajustes → Cuenta: el estado de la sincronización, cambiar la contraseña y «Cerrar sesión».
- Programas nuevos: Full Body (entreno y descanso alternos), Glúteo y pierna, y un Push Pull Leg en ciclo de 10 días con un
  descanso tras cada dos entrenos.
- Programas recomendados según seas hombre o mujer, arriba en Programas.
- 10 técnicas de intensidad (pirámide, drop set, rest-pause, myo-reps, cluster, parciales, superserie antagonista, pre y
  post-agotamiento): cada serie enseña la suya.
- Semana de descarga en naranja: peso al 65 % y 2 repeticiones menos con las mismas series; la puedes omitir y, en tus programas,
  elegir cada cuántas semanas toca.
- Cada 5-6 semanas la app propone rotar los ejercicios accesorios por otra variante; también desde el menú de Workout.
- Cada ejercicio tiene su propio consejo en Tips y, al tocar su imagen, cómo se hace paso a paso.
- Superseries y triseries por rondas: tras cada serie, 10 s y la serie del siguiente ejercicio; al acabar la ronda, su descanso
  (2:30 si no eliges otro). Al acabar cada descanso, la pantalla pasa sola a la serie que toca.
- Peso sugerido: el peso que escribes en una serie pasa en gris a las siguientes (en una pirámide, un escalón más); si cambias
  una, las siguientes sugieren el nuevo.
- Al tocar la abreviatura de una serie (PIR, DS, WRK…) se abre una ventana con qué técnica es y cómo se hace.
- WOD: reloj circular con la cuenta en el centro, y la cuenta atrás inicial se puede saltar.
- Recordatorio de pesaje: cada 2 o 4 semanas, cada mes, cada 5 semanas o lo que elijas. Cuando toca, la app te dice «Día de
  pesarse», y puedes añadirlo al calendario del móvil para que te avise aunque la app esté cerrada.
- Perfil → Ver análisis mensual: tus entrenos, tu peso y tu alimentación de cada mes, con gráficas y una conclusión, y en PDF.
- Fallos y sugerencias: lo que envías desde «Informar de un fallo» le llega al administrador, y en Perfil ves si está pendiente,
  visto o contestado, con la respuesta.
- Ajustes → Ver nota de actualización: los cambios de la versión que tienes instalada.
- Copia de seguridad en la nube: una sola, que se hace sola cada semana y puedes restaurar cuando quieras.
- Más colores: 11 de serie (nuevos Rosa, Turquesa, Lima y Grafito) y uno propio, el que quieras, con vista previa; la app ajusta
  sus tonos para que todo se lea bien.
- Recorrido de la primera vez: 5 pasos por lo principal de la app, que puedes omitir. No vuelve a salir, tampoco en otro móvil, y
  está en Ajustes → Ver el recorrido.
- Desliza el dedo de izquierda a derecha para volver atrás en las páginas de dentro.
- Mantén pulsada la burbuja de la barra de pestañas y arrástrala hasta otra pestaña.
- En Android, el botón o gesto atrás cierra lo que tengas abierto en vez de salir de la app, y al mantener pulsado el icono salen
  accesos directos a Entreno, Nutrición y Peso.
- En iPhone, el icono de la app puede enseñar lo que tienes pendiente (el pesaje de hoy y las respuestas nuevas).

### Mejoras
- Más privacidad: la app ya no guarda nombre, email, teléfono ni fotos de progreso (ni sus dos logros).
- La foto de perfil se sube solo si das tu consentimiento, y la puedes quitar cuando quieras.
- La app ocupa algo menos: se han quitado código y estilos que ya no se usaban.
- Programas revisados: Bro Split y Torso / Pierna con técnicas de intensidad, y en el programa guiado «Otra variante» pasa a
  «Volver a generar», con su icono.
- Entreno más limpio: Tips y Discos con icono, y los desplegables de tempo y descanso solo dicen «Tempo» y «Descanso» (el valor
  está arriba, en el objetivo).
- La barra de atrás, pausa y avance va más baja, pegada al borde de abajo.
- WOD: un color para el trabajo y otro para el descanso, lo que viene después y el tiempo total, aviso del último minuto en el
  AMRAP y la cuenta al día nada más volver a la app.
- Sin descanso automático, la pantalla pasa enseguida al ejercicio que toca.
- El archivo de copia de seguridad se llama siempre igual (StrataFit-copia.json): cada copia sustituye a la anterior y no se
  acumulan en el teléfono.
- Administración avisa de cuántos fallos y sugerencias hay pendientes y deja contestarlos.
- Ajustes: «Al abrir la app» (la pestaña con la que se abre) y «Reducir animaciones».
- Tema claro más legible: más contraste en los textos de color (macros, estados, color de acento y el ✓ del nivel) y en el texto
  secundario, y el diálogo de confirmación casi opaco con Cristal.
- «Unir al anterior» (en el Overview, «Enlazar») y «Separar» funcionan igual en la semana y en el Overview: el bloque se parte por
  donde separas, al unir un ejercicio se lleva a su pareja y, de cuatro seguidos en adelante, es un circuito.

### Correcciones
- Al cambiar el descanso o el tempo durante el entreno, el objetivo de arriba no se actualizaba hasta salir.
- El historial de cada ejercicio se quedaba en sus 60 últimas sesiones y lo anterior se borraba: ahora se guarda entero.
- El Overview y el aviso de estancamiento describían la semana de descarga antigua («mitad de series»): ahora dicen lo que hace,
  peso al 65 % y 2 repeticiones menos.
- Al reanudar un entreno interrumpido, la pantalla seguía encendida aunque lo hubieras quitado en Ajustes o estuviera en pausa.
- «Volver a entrar», cuando caduca la sesión, también hace esperar tras cinco contraseñas fallidas.
- Fuera «Notificaciones activadas» de Ajustes → Sonido y avisos: no hacía nada.
- La sincronización ya no se queda «en marcha» si el servidor deja una respuesta a medias.

### Interno
- La numeración empieza de nuevo en la 1.0.0. Los móviles con la 1.24.0 la reciben igual: el service worker guarda el
  documento nuevo y la siguiente apertura ya es la 1.0.0 (el aviso de versión nueva compara números y no saldría, porque 1.0.0
  es menor que 1.24.0).
- Código muerto (T-03), comprobado en cada compilación por `tools/check.js`: declaraciones sin usar, exportaciones que nadie
  importa, acciones que nada lanza, iconos sin usar y CSS sin usar (clases, ids y animaciones). Quitados: 5 acciones, 1 manejador de
  cambios, 3 iconos, 10 exportaciones de más, 11 selectores y 3 animaciones de CSS.
- Las ayudas «?» pasan a su propio módulo, `core/help`.
- `tools/format.js` rehace la línea «Define:» de la cabecera de cada módulo con lo que declara de verdad y cuántas acciones
  registra: con `--check`, una cabecera desfasada falla como un archivo sin formatear (había 30 desfasadas).
- Documentación (T-19, T-20): README nuevo y dos carpetas, `docs/funcional` (qué hace la app, por pestañas, y datos y privacidad)
  y `docs/tecnica` (arquitectura y convenciones, mapa de módulos, estado, servidor, desarrollo, pruebas y versiones de prueba).
  `STATE.md` y `BACKEND.md` pasan a `docs/tecnica/estado.md` y `docs/tecnica/backend.md`, este con el diseño aprobado de Firebase.
- `tools/modindex.js` genera el mapa de módulos (`docs/tecnica/modulos.md`) a partir de las cabeceras; `tests/run.sh` comprueba
  que está al día.
- La rama `desarrollo-1.0.0` se prueba en GitHub (Chrome y Safari) en cada subida, sin etiquetar ni publicar nada.
- Pruebas: fuera `tests/compat.js` (solo servía para comparar con compilaciones anteriores a la 1.20). `tests/shots.py` empieza
  cada pantalla con el almacenamiento vacío, así una comparación no depende de lo que dejó guardado la pantalla anterior.
  `tests/deploy.py` comprueba que una versión con un número menor llega igual en la siguiente apertura.
- Firebase (M2, T-07 a T-12): cuentas con Authentication y datos en Firestore por su API REST, sin SDK (`cloud/`), con correo
  técnico `usuario@stratafit.app` (T-09) y roles por *custom claims* (T-08). Inicio de sesión, contraseña temporal, Ajustes →
  Cuenta y Administración en `account/`. La CSP se abre solo a Firebase.
- Sincronización sin conexión (`cloud/sync`): partes del estado por documento (núcleo, entrenos e historial por año, comidas por
  mes, foto), un índice de versiones que se escribe con ellas (todo o nada, con condición) y fusión a tres bandas por huellas
  (`cloud/merge`): entrenos y comidas se juntan elemento a elemento; en el resto gana el cambio más reciente.
- `core/repair` reúne las comprobaciones del estado (al arrancar y tras cada sincronización) y da un `id` a cada entreno. Fuera las
  lecturas de formatos de la serie de prueba (estado entero de la 1.20, firma del plan, tipo de día de la 1.23): no se migran.
- Seguridad (T-12): `firestore.rules` (cada cuenta lo suyo, con su forma y tamaño; el admin, perfiles y contraseñas temporales; solo
  cuentas con correo técnico), espera creciente tras cinco fallos al entrar, clave de administrador solo como secreto de GitHub.
- GitHub Actions: «Restablecer contraseña», «Asignar rol», «Desplegar reglas» (al fusionar en `main`) y «Comprobar Firebase»
  (`tools/admin`, con firebase-admin); en la CI, el trabajo «Reglas y nube» prueba las reglas y la app con el emulador de Firebase.
- Pruebas: `tests/cloud.py` (dos móviles contra un Firebase de prueba, `tests/fakefb.py`, o el emulador), `tests/merge.test.mjs` y
  `tests/rules.test.mjs`. Las pruebas abren también el archivo único por HTTP: con `file://`, Chromium a veces recargaba la página
  con el almacenamiento vacío.
- Programas (M3): `workout/week` (semana de 7 días sobre planes de cualquier longitud: `S.sl` día de la semana y `S.sel` día del
  plan; `done`, Nutrición y Dashboard siguen el ciclo), técnicas en el formato de los programas (`~DS`, `~DS/MYO` para el avanzado:
  `data/techniques`, `workout/technique`), descarga nueva (`workout/deload`, `dl` de cada programa propio), rotación
  (`data/rotation`, `programs/rotation`), programas preferentes por sexo (`PROGRAM_PREF`) y el nivel avanzado sin la superserie
  automática del final.
- Catálogo de ejercicios (T-05): `data/exinfo`, con el consejo y la ejecución de los 551 ejercicios, se descarga al usarlo
  (`core/lazy`, `library/howto`); `tests/exinfo.test.mjs` comprueba que están todos y que no hay dos textos iguales ni parecidos.
- Pruebas: `tests/programs.py` (ciclos, sexo, técnicas, descarga, rotación, «Volver a generar», consejo y ejecución).
- Pantalla de entrenamiento (M4): `workout/order` (orden de las series, por rondas dentro de un bloque: serie actual, «Anterior»
  y descanso tras cada serie), `restAt` y `blockEnd` en `workout/rest` (10 s dentro del bloque y el descanso de la ronda al
  cerrarlo), `restEnded` (al acabar un descanso, la pantalla va a la serie siguiente si es de otro ejercicio), peso sugerido con
  `ws` en cada serie y `suggestAfter` (`workout/progression`), `TECHNIQUES` con un tercer texto (qué hace la app) y sin prototipo,
  y el reloj del WOD con un anillo SVG que se pinta en cada fotograma (`extras/wod`). CSS nuevo: `74-workout-controls`.
- Pruebas: `tests/session.py` (iconos, desplegables, peso sugerido, técnicas, superseries y triseries, barra inferior y WOD).
- Perfil, ajustes y seguimiento (M5): `dashboard/reminder` (recordatorio de pesaje en `S.wr`, aviso al abrir o volver a la app,
  tarjeta del Dashboard y evento .ics que se repite), `profile/analysis` (análisis mensual, cargado al usarlo) y `system/pdf` (PDF
  A4 sin bibliotecas, con Helvetica en Windows-1252; también se carga al usarlo), `system/report` y `account/reports` (avisos en
  `reports/{uid}-{ms}` y `S.rp`, cola sin conexión, estados y respuesta), `cloud/backup` (copia en `users/{uid}/backup`: meta y
  trozos de 300.000 caracteres, gzip, huella, semanal sin pisar una copia con más datos; `S.cb`) y `cloud/hooks` (tareas tras cada
  sincronización). Fuera el aviso «Haz una copia de seguridad» del Dashboard: la copia ya es automática.
- Reglas de Firestore para la copia de seguridad y los fallos y sugerencias, con sus pruebas en `tests/rules.test.mjs`; el Firebase
  de prueba (`tests/fakefb.py`) entiende los avisos.
- Pruebas: `tests/followup.py` (recordatorio, análisis y PDF, nota de actualización, copia con nombre fijo y datos dañados) y, en
  `tests/cloud.py`, los avisos con el admin y la copia en la nube. Cuatro pantallas más en `tests/shots.py` (43): peso con el
  recordatorio, análisis, fallos y sugerencias, y nota de actualización.
- Experiencia y plataformas (M6): `core/tabbar` (barra de pestañas con la burbuja, su arrastre con eventos de puntero y la pestaña
  al abrir), `core/back` (qué cierra «atrás» y, mientras hay algo que cerrar, una entrada de más en el historial para el botón
  atrás del sistema), `core/swipe` (deslizar para volver; el gesto vertical sigue siendo del navegador con `touch-action: pan-y`),
  `system/tour` (recorrido), `system/phone` (accesos directos con `?a=` y globo con la API de insignias) y, en
  `profile/appearance`, el color propio (`customAccent`: tonos en HSL y texto por contraste WCAG) y reducir animaciones
  (`html.rm`). Preferencias nuevas en el perfil (`acx`, `rm`, `st0`, `tour`), comprobadas en `core/repair` y en las reglas. CSS
  nuevo: `77-experience`.
- Pruebas: `tests/experience.py` con gestos táctiles en Chrome y en Safari (personalización, burbuja, deslizar para volver,
  «atrás», recorrido, accesos directos, globo y descargas con la app instalada, T-06); en `tests/cloud.py`, el recorrido de una
  cuenta nueva y en el otro móvil, y el color propio; en `tests/deploy.py`, los accesos directos del manifiesto, también sin
  conexión; reglas de las preferencias nuevas en `tests/rules.test.mjs`. Cuatro pantallas más en `tests/shots.py` (47), que ahora
  entra con la sesión de prueba (desde las cuentas, M2, capturaba el inicio de sesión). Lista de comprobación para los móviles de
  verdad en `docs/tecnica/pruebas.md`.
- Cierre (M8, T-04, T-21, T-22): revisión final del código. Fuera código muerto (la descarga por los artefactos de Claude en
  `system/files`, `downloadAs` repetido en `extras/csv`, el resultado `'delivered'`, el segundo bloqueo de pantalla de
  `workout/session` y la preferencia `notif`, también de las reglas); `cloud/net` mide el límite de tiempo también al leer la
  respuesta; `workout/finish` guarda el historial entero; `workout/day: linkPrev`, una sola función para unir y separar bloques;
  colores de texto por tema en `css/00-base` (`--at`, `--ctx`, `--ptx`, `--gtx`, `--okx`, `--wnx`, `--erx` y `--snx`) y el diálogo
  del tema claro con Cristal al 84 % (`--pd`). Informe de issues en `docs/tecnica/issues.md`.
- CI: acciones con Node.js 24 (`checkout@v6`, `setup-node@v6` sin caché automática de paquetes, `setup-python@v6` y
  `setup-java@v5`).
- Pruebas: `tests/walk.py` y `tests/shots.py`, también por HTTP; en `tests/session.py`, unir y separar superseries; en
  `tests/cloud.py`, la espera al volver a entrar.
