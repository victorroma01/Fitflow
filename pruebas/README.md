# Versión de pruebas (temporal)

Una copia de la app con lo que hay en esta carpeta, para probar cosas sin tocar la app publicada. Hoy lleva quince cosas,
pedidas por el propietario entre el 29-11-2026 y el 17-12-2026:

- el **diagnóstico de la integración entre Firebase Authentication y Supabase** (la biblioteca de alimentos: `supabase.js`);
- **Nutrición V5** (`nutricion.js`): el rediseño de Nutrición con el botón +, la hoja «Añadir alimento» de cuatro pestañas y la
  **Librería** de alimentos de Supabase, para revisarlo aquí antes de llevarlo a la app. Su código está en
  [src/js/nutrition/v5](../src/js/nutrition/v5/README.md), que dice qué hace, qué pide a Supabase y qué queda por decidir;
- **dos cosas retiradas** ([más abajo](#lo-retirado-solo-aquí)): en un día de descanso, «+ Convertir en día de entreno»; en
  Nutrición, el tipo de día de la cabecera;
- **los programas fijos** (`programas.js`): un programa predefinido solo cambia un ejercicio por otro, el orden de los
  ejercicios de un día y el de los días de la semana en curso, y en uno propio se pregunta antes de que un día se quede sin
  ejercicios. Su código está en
  [src/js/programs/fijos](../src/js/programs/fijos/README.md). Desde el 16-12-2026, en Programas, las tarjetas de los
  programas son más grandes: casi 16:9, con más foto y el nombre de 24 px (`src/css/pruebas/programas.css`). Lo que cambia en
  módulos de la app publicada va en `parches.json` ([más abajo](#los-parches));
- **el correo personal en las cuentas** (`cuenta.js`): crear la cuenta con correo, usuario y contraseña; entrar con el correo;
  recuperar la contraseña con un enlace; un aviso, que no obliga, para que las cuentas de antes lo añadan; y la página «Cuenta»,
  mejorada, con los textos legales de la versión 1.0.1. Su código está en [src/js/account/correo](../src/js/account/correo/README.md).
  Necesita las reglas de Firestore de su misma rama, que se despliegan al fusionar (autorizado por el propietario el 14-12-2026);
- **el programa predefinido «Híbrido ondulante»** (`ondulante.js`), de la rutina del propietario: tres semanas de tres días,
  cada día con una cualidad (fuerza, potencia o hipertrofia) que rota de una semana a otra y un final de EMOM o AMRAP. Desde
  el 15-12-2026 por la tarde, los finales van en su tarjeta, sin tempo ni descanso y con un reloj pequeño, y lleva tres
  ejercicios nuevos, con su figura (snatch high pull, glute-ham raise y sentadilla sin peso). Desde el 16-12-2026, su portada
  es la foto de box jumps. Su código está en [src/js/programs/ondulante](../src/js/programs/ondulante/README.md);
- **mover días y ejercicios arrastrando** (`programas.js`): en «Ordenar esta semana», en los días de un programa propio y en
  Overview al editar (también en los predefinidos), se mantiene pulsada la tarjeta y se arrastra, con tres rayas a su derecha,
  en lugar de flechas; el EMOM y el AMRAP del Híbrido ondulante no se mueven y van siempre al final. Su código está en
  [src/js/programs/arrastrar](../src/js/programs/arrastrar/README.md);
- **las animaciones de los ejercicios** (`animaciones.js`): las masculinas de los lotes 01 a 10 (101 ejercicios), en lugar de
  la figura 3D: su portada como miniatura y su vídeo, en bucle y sin sonido, en «Cómo se hace». Sus archivos van aparte, en
  `media/ejercicios/`, y cada vídeo se descarga al verse y se guarda en el móvil. Las correcciones del 16-12 de los lotes 01,
  09 y 10 sustituyen los archivos de 16 de ellas, por su ID. Su código está en
  [src/js/extras/animaciones](../src/js/extras/animaciones/README.md), con las correcciones y cómo volver atrás;
- **los nombres de los lotes** (`nombres.js`): los ejercicios vinculados a mano a una animación se ven con el nombre de su lote
  («Press banca con barra», «Cruce de poleas alto»…), sin cambiar su nombre de siempre, que es lo que guarda la app; y un
  ejercicio nuevo, el cruce de poleas con las poleas a la altura de los hombros (L08-02). Su código está en
  [src/js/library/nombres](../src/js/library/nombres/README.md);
- **solo el tema oscuro** (`tema.js`): la app siempre en oscuro y Ajustes sin elegir el tema: la fila es «Estilo», con
  «Cristal» o «Clásico»; el icono de la app sigue al tema del móvil. El tema elegido en la app publicada se queda guardado. Su
  código está en [src/js/profile/tema](../src/js/profile/tema/README.md);
- **abrir siempre en Workout** (`inicio.js`): al abrir la app cerrada, siempre Workout, y Ajustes sin «Al abrir la app». Lo
  elegido en la app publicada se queda guardado. Su código está en [src/js/profile/inicio](../src/js/profile/inicio/README.md);
- **Datos biométricos, con las medidas dentro** (`biometricos.js`): en Perfil, Medidas es un apartado de Datos biométricos, que
  se ve más claro: cerrado, la edad, la altura y el peso; abierto, el sexo en dos botones, los datos con su unidad, la
  actividad y el objetivo con lo que significan, el gasto diario en una barra y Medidas con la fecha de la última. Los datos
  son los de siempre. Su código está en [src/js/profile/biometricos](../src/js/profile/biometricos/README.md);
- **el recorrido nuevo** (`recorrido.js`): treinta pasos en seis apartados (Workout, Programas, Nutrición, Dashboard, Perfil y
  Ajustes), con lo nuevo de la versión de pruebas y abriendo él solo Overview, Programas y Ajustes; fluido (el foco se desliza,
  el texto cambia con un fundido, la página se desplaza suave) y con «Omitir» siempre arriba, «Atrás», las marcas de cada
  apartado, deslizar la tarjeta y «atrás» del sistema. Lo visto se guarda como el de antes. Su código está en
  [src/js/system/recorrido](../src/js/system/recorrido/README.md);
- **Entrenos a la carta, como las tarjetas de Programas** (`carta.js`): cada rutina, una tarjeta del tamaño de las de
  Programas, con más foto, el nombre de 24 px con su nivel a la derecha y debajo sus grupos y sus cifras; dentro, en su vista
  previa, la portada igual de alta, con las cifras abajo. Las fotos, encuadradas en lo que importa (la cara y lo que se
  levanta) en lugar de por el centro. Su código está en [src/js/routines/carta](../src/js/routines/carta/README.md);
- **la protección de datos al día** (`privacidad.js`): la Política de privacidad 1.0.2, que explica la Librería de alimentos en
  Supabase (qué se envía, los contadores y cuánto duran, que no se guarda lo que se busca) y lo que guarda Nutrición V5, y un
  consentimiento para los datos de salud más detallado, como en otras apps de entrenamiento: el 1.0.1, con qué datos son, para
  qué y para qué no, que es aparte de las condiciones y cómo retirarlo. Su casilla dice qué abarca y que se puede retirar, y se
  vuelve a pedir a quien dio el de antes. Y la edad mínima de 18 años (antes, 16), con las condiciones de uso 1.0.2, que se
  vuelven a aceptar, y la Política de privacidad 1.0.3. Siguen siendo borradores. Su código está en
  [src/js/account/privacidad](../src/js/account/privacidad/README.md).

Lo que se anota en Nutrición con la versión de pruebas va a la misma cuenta que la app: se ve también en la app publicada (lo
de la Librería, con sus valores; lo que no tiene dato, como 0, que es como la app cuenta siempre lo que falta).

- **Dónde:** <https://victorroma01.github.io/Fitflow/pruebas/>, en la misma web que la app. Por eso entra con la misma cuenta,
  App Check y la restricción de la clave de Firebase (`https://victorroma01.github.io/*`) la dejan pasar igual, y no hay que
  tocar nada de eso. En el iPhone, Safari no comparte la sesión con la app instalada en la pantalla de inicio: se entra con el
  usuario y la contraseña de siempre.
- **Qué es:** la app en una sola página (sin service worker) con los módulos de aquí dentro, una cinta «Versión de pruebas»
  sobre la barra de pestañas y, en su CSP, la dirección de Supabase. No sale en los buscadores (`noindex`). Sus fotos e iconos
  van aparte, en `img/`, como en el paquete de la app publicada, y cada uno se descarga al verse: hasta el 16-12-2026 iban dentro
  y la página pesaba el doble (3,8 MB; 2 MB comprimida, ahora 0,66), [más abajo](#el-rendimiento).
- **Quién:** cualquiera que abra la dirección ve la app de siempre con la cinta. Con la sesión iniciada, la cinta es el botón
  «Pruebas · Supabase», que abre el diagnóstico. Hasta el 29-11-2026 solo se abría con la cuenta de admin; desde entonces, con
  cualquier cuenta, para validar también una normal mientras duren las pruebas. No da permisos de admin a nadie, no abre nada
  más de la app y no cambia los claims de ninguna cuenta.

## El diagnóstico de Supabase (`supabase.js`, `supabase.css`)

Cada ronda son siete llamadas, una detrás de otra, a `https://geczdfrycywzziphetfk.supabase.co/rest/v1/rpc/<función>` (POST),
con las cabeceras `apikey` (la clave publicable), `Authorization: Bearer` y el token de Firebase de la sesión, `Content-Type:
application/json` y `Content-Profile: stratafit_api`. La séptima va sin `Authorization`, como la haría alguien que no ha entrado:

| # | Función | Parámetros | Tiene que dar |
| --- | --- | --- | --- |
| 1 | `search_foods_v1` | `p_query: atun`, `p_lang: es` | una lista de alimentos |
| 2 | `search_foods_v1` | `p_query: almond`, `p_lang: en` | una lista de alimentos |
| 3 | `lookup_food_v1` | `p_code: 8410090051363` | su ficha (estado `pass`) |
| 4 | `lookup_food_v1` | `p_code: 00000000050968` | su ficha (estado `pass`; lleva a otro código, el canónico) |
| 5 | `lookup_food_v1` | `p_code: 00000000002820` | estado `hold`, sin ficha nutricional |
| 6 | `search_foods` | `p_query: atun` | acceso denegado (401 o 403) |
| 7 | `search_foods_v1`, sin sesión | `p_query: atun`, `p_lang: es` | acceso denegado (401: `require_firebase` pide una sesión de Firebase) |

De cada una enseña el estado HTTP, el tiempo de respuesta, cuántos resultados (una búsqueda: las filas; un código: 1 si trae
la ficha) y el error de Supabase si lo hay, y si **pasa**, **falla** o queda **sin decidir** (un error distinto del que se
espera, o el límite de llamadas). Lo que tienen que dar las pruebas 3 a 5 sale de la biblioteca (`off_2m.scan_quality`,
consultada el 29-11-2026).

- **Rondas y tiempos:** «Hacer las 7 pruebas» hace una ronda; «Medir en caliente», cinco seguidas; «Renovar el token y
  repetir», una con un token nuevo. Una ronda es **en frío** si es la primera de la página o llega tras más de 5 minutos sin
  llamadas (conexión nueva y, si ha pasado rato, quizá Supabase ya sin nada en caché); si no, **en caliente**. La tabla de tiempos da,
  de cada prueba, la mediana en frío y en caliente. Cada ronda gasta 5 de las 60 llamadas por minuto que Supabase deja a cada
  cuenta (`stratafit_api.check_rate_limit`; la 6 se deniega antes de llegar a la función y la 7 no lleva cuenta): «Medir», 25.
- **Sesión y token:** cada ronda apunta si es la cuenta de admin o una normal (por el claim `role`), la sesión (cambia si
  cambia la hora en que se entró, `auth_time`: al volver a entrar, o con otra cuenta) y si el token se renovó: a petición, o
  lo hizo la app, que lo renueva al empezar a sincronizar tras abrirse y cuando le quedan menos de 5 minutos (cambia su `iat`).
- **Dónde se guardan:** en `sessionStorage` de la pestaña (`ffpruebas-supabase`, como mucho 40 rondas). Siguen al recargar,
  al cerrar la sesión y al volver a entrar, y se van al cerrar la pestaña. No llevan el token, ni el uid, ni el usuario, ni el
  correo: de la cuenta, solo si es la de admin y las horas de su sesión y de su token.
- **El informe:** «Copiar el informe» (también se ve en «Ver el informe») da en texto las comprobaciones (cuenta de admin,
  cuenta normal, sin sesión, renovación del token, volver a entrar, en frío y en caliente), los tiempos y cada ronda con sus
  siete pruebas, sin tokens, contraseñas ni datos personales. «Borrar los resultados» los quita.
- **El token:** sale de `cloud/auth` (`idToken`, el `getIdToken()` de la app: lo renueva si le quedan menos de 5 minutos;
  «Renovar el token» lo pide nuevo aunque no toque) y solo va en la cabecera `Authorization`. No se enseña, no se guarda y no
  se escribe en ningún registro; un error que lo repita sale con `[token]`. Del token solo se leen, en memoria, los datos que
  mira Supabase (si es de este proyecto, por el emisor y la audiencia, como exige `stratafit_api.require_firebase`; el
  proveedor y el claim `role`) y sus horas: `auth_time`, `iat` y `exp`.
- **El claim `role`:** Supabase lo usa como rol de Postgres; sin él, `anon`. Las cuentas normales no lo llevan. La de admin
  lleva `role: admin` (así la reconoce la app, y las reglas de Firestore), así que en Supabase hay un rol de Postgres `admin`,
  creado por el propietario el 29-11-2026: sin privilegios administrativos, sin heredar de otros roles y con permiso solo para
  `search_foods_v1` y `lookup_food_v1` (comprobado ese día en el catálogo de Postgres, como que las funciones privadas y las
  tablas siguen cerradas) y, desde la v2, también para `search_foods_v2`, `browse_category_v1` y `get_food_v1` (comprobado el
  30-11-2026: las tres, con permiso para `admin`, `authenticated` y `anon`, que sin un token de Firebase válido rechazan). Sin ese rol, Supabase rechazaría las llamadas de esa cuenta; el diagnóstico enseña el claim y lo
  recuerda.
- **No cambia nada:** ni App Check, ni la restricción de las claves, ni la entrada, ni las reglas de Firestore, ni los permisos
  de Supabase, ni los datos de los usuarios. En Supabase, cada llamada a las funciones de la API (v1 y v2) cuenta para su
  límite, todas juntas. Firebase sigue en el plan Spark y Supabase en el Free.
- **La API v2 de la Librería** (anexo 9A.8–9A.12, §6), en tandas aparte de las rondas de la v1, una detrás de otra y sin
  pasar de 50 llamadas con token por minuto (si hace falta, esperan y lo dicen):
  - **Búsqueda v2 y fichas** (26 pruebas): `search_foods_v2` con `atun` en todo el catálogo y en la categoría 2, `almond` en
    inglés, `tostarica` (un caso real con productos sin clasificar), una búsqueda corta (sin filas) y la categoría 17 (error
    400); `get_food_v1` de la primera fila de la primera búsqueda y de la primera sin clasificar (sus kcal, Nutri-Score y
    categoría tienen que ser los de la fila, también los null), los ejemplos del anexo (pass, review y hold, con su código tal
    cual), `invalid-code` (400) y 64 nueves (not_found); `lookup_food_v1` (el código de barras, el alias y el hold); las tres
    funciones nuevas sin sesión (401 o 403), una función privada y el esquema `off_2m` (no expuesto). De cada fila se mira el
    contrato: el código como texto de 1 a 64 cifras, `kcal_x10` entero o null, `nutriscore` 1–5 o null, `category_id` 1–16 o
    null, el estado y `auto_registration_allowed`.
  - **Las 16 categorías** (16 pruebas): la primera página de cada una, con 30 filas de esa categoría, los tres campos del
    cursor en cada fila, el orden del servidor (España primero, bucket de mayor a menor, pos de menor a mayor) y sin repetir.
  - **Página 2, idioma y cursor incompleto** (8 pruebas): la página 2 de las categorías 2, 11 y 14, con el cursor de la última
    fila de la 1 tal como llegó (sin repetir filas y empezando después de ella); la categoría 2 en inglés (las mismas filas, en
    el mismo orden, con sus nombres); y un cursor con un solo campo, que tiene que dar 400.
  - **Límite de 60 por minuto y recuperación** (aparte, pregunta antes): `get_food_v1` de un código que no está, una llamada
    detrás de otra, hasta el 429 (`PT429`; 75 como mucho), y una más al minuto siguiente, que tiene que pasar. Gasta las 60
    llamadas del minuto de esa cuenta: mientras, su Librería no responde.
  - Lo que se ve y va al informe: cada prueba (lo que tiene que dar, el estado HTTP, el tiempo, cuántas filas, lo que no cuadra
    con el contrato), las comprobaciones (cada tanda con la cuenta normal y con la de admin, sin sesión, lo privado, el límite
    y si se hizo tras renovar el token o volver a entrar), las **latencias** de cada función (p50 y p95, en frío y en
    caliente: de las rondas de la v1 y de las tandas, sin las del límite) y cuántas **peticiones** hubo y cómo acabaron (2xx,
    negativas esperadas, errores no esperados, 429 y sin respuesta). Se guardan en `sessionStorage` (`ffpruebas-supabase-v2`,
    60 tandas como mucho), igual que las rondas.
- **Concurrencia, de 2 a 5 cuentas a la vez** (aparte, desde el 30-11-2026): cada cuenta, en su móvil o navegador, pone la
  misma hora de inicio (HH:MM) y pulsa «Esperar y empezar». A esa hora de su reloj hace dos minutos de llamadas mezcladas,
  como las de alguien que usa la Librería: 48 por minuto (el servidor deja 60 a cada cuenta) y 96 en total, que son 32
  búsquedas (8 dentro de una categoría), 24 listas de categoría (las 16 primeras páginas y 8 páginas 2, con el cursor de su
  página 1), 32 fichas (`get_food_v1`, de 16 productos reales) y 8 del escáner (un código normal, un alias, uno en `hold` y
  uno que no está). Cada llamada sale a su hora, una cada 1,25 s, aunque la anterior no haya contestado; a los 37,5 s de
  cada minuto salen cuatro juntas.
  - De cada llamada se guarda la función, cuándo salió y con cuánto retraso, lo que tardó, el estado HTTP, los bytes
    recibidos (sin comprimir) y cómo acabó: bien, 429 del límite del minuto, 429 por ir demasiadas a la vez (desde el
    03-12-2026 el servidor deja 6 llamadas en curso por cuenta y a la séptima contesta con el detalle `concurrent`), 429 del
    cupo del día (desde el 04-12-2026: 600 llamadas por día de Madrid, 3.000 la cuenta de admin; detalle `daily`), 429 del
    tope de todas las cuentas o del de la conexión (desde el 05-12-2026: 25.000 llamadas por día de Madrid entre todas, y 300
    por minuto y 3.000 por día por IP, sin la cuenta de admin; detalles `global` e `ip`; el informe los cuenta aparte si los
    hay), otro error HTTP, sin respuesta (la red la cortó o no la dejó salir, o pasaron 20 s sin contestar) o una respuesta que no es
    JSON.
  - El informe da, de cada carga, el p50 y el p95 de todas las llamadas y de cada función, los errores, lo recibido en KB,
    cuántas llamadas hubo a la vez como mucho en ese móvil y el retraso de salida (p95). Lleva una marca anónima de la
    cuenta (6 cifras del SHA-256 de su uid, que no lo descubren): si dos cargas llevan la misma, eran la misma cuenta y
    compartían el límite.
  - **Los cortes de red** (desde el 04-12-2026). En la prueba del 03-12-2026, 32 de 288 llamadas no llegaron a Supabase: la
    red de cada móvil se cortó de 10 a 15 s (en dos, al cambiar de red), y el servidor contestó bien las 254 que le
    llegaron. Desde entonces el informe dice qué se quedó sin respuesta y cuándo: cada tramo de llamadas seguidas, con su
    hora, si las cortó la red o pasaron 20 s sin contestar y lo que esperaron; y lo que avisó el navegador mientras tanto
    (sin conexión, la página oculta). Esas llamadas, y las páginas 2 que por eso no se pudieron pedir, **se repiten una
    vez al acabar** (40 como mucho), cuando ya cuentan en un minuto nuevo del límite, una cada 1,25 s y las de una ráfaga
    juntas; van aparte, con su p50 y su p95, y no entran en los de la carga.
  - **Las ráfagas**: de las cuatro que salen juntas en cada minuto, cuántas contestó el servidor y lo que pasó desde que
    salió la primera hasta que llegó la última respuesta. Si el servidor las atendiera en fila (como hasta el 03-12-2026,
    por el bloqueo del contador del límite), eso sería la suma de lo que tarda cada una; a la vez, lo que tarda la más
    lenta.
  - La pantalla se mantiene encendida si el navegador lo permite (`wakeLock`; si la página deja de estar delante y vuelve,
    se pide otra vez), y la página tiene que quedarse delante. Las cargas se guardan en `sessionStorage`
    (`ffpruebas-supabase-carga`, 10 como mucho), sin el token ni datos de la cuenta.

Lo prueba `tests/supabase_pruebas.py` (en la batería: `tests/run.sh`), con un Supabase y una renovación del token de prueba
que contestan como los de verdad, y también que la app publicada no lleva nada de esto.

## Lo retirado, solo aquí

Desde el 09-12-2026, a petición del propietario. La app publicada no cambia hasta que lo autorice, así que aquí se hace solo
con estilos de la versión de pruebas (`src/css/pruebas/retirado.css`), sin tocar los módulos de la app:

- **Workout, un día de descanso:** sin «+ Convertir en día de entreno». La tarjeta («Día de descanso», «Completar descanso»)
  queda seguida de los atajos, con la separación de siempre. «+ Añadir ejercicio», al editar un día de entreno o desde su
  overview, sigue. Ese botón era la única forma de añadir ejercicios a un día vacío desde la pestaña: sin él, un día al que se
  le quitan todos sus ejercicios se queda en descanso. Desde el 14-12-2026, eso ya no pasa sin querer: en un programa
  predefinido no se quitan ejercicios, y en uno propio se pregunta antes (los programas fijos).
- **Nutrición, la cabecera del día:** sin «Día de entreno» / «Día de descanso». «Mi nutrición» se queda a la derecha.
- **Nutrición, las plantillas** (desde el 11-12-2026): una sola, en vez de una por tipo de día, con su tarjeta «Plantilla»; la
  de siempre («Plantillas · día de…») no se enseña. Esto no va solo con estilos: es de Nutrición V5 (`nutrition/v5/template`,
  [su README](../src/js/nutrition/v5/README.md#la-plantilla-única)). Con ello, Nutrición ya no dice el tipo de día por ningún
  lado, aunque por dentro sigue existiendo (`nutrition/templates`, y la app publicada lo usa).

Para llevarlo a la app publicada (con autorización): quitar el botón de `restDayCard` (`workout/day`) y el `.day-type` de
`nutritionDayHead` (`nutrition/home`, con su CSS de `98-nutrition.css` y la prueba de `tests/features.py` que lo mira), y
borrar `src/css/pruebas/retirado.css`. Lo prueba `tests/v5_fluidez.py`, que comprueba también que la app publicada sigue igual.
La plantilla única tiene sus pasos en el README de V5, y la prueba `tests/v5_plantilla.py`.

## Los parches

Desde el 14-12-2026. Lo que la versión de pruebas cambia en módulos de la app publicada (`src/js`), y no se puede hacer desde
fuera con lo que ellos ofrecen (las acciones de `A` y `C`, los enganches como los de Nutrición, o estilos), va en
`parches.json`. Cada parche dice su módulo, para qué es, qué texto busca y qué pone en su lugar. `build.py --pruebas` los aplica
a la copia que compila (`pruebas_parches`), así que `src/js` no cambia y la app publicada sale igual, byte a byte. Si lo que busca
un parche no está en su módulo una sola vez, la compilación para y dice cuál: el módulo ha cambiado y hay que revisarlo.

El código que ponen no importa nada: llama a lo que los módulos de aquí dejan en `globalThis.ffPruebas` (con esto,
`tools/check.js` y `tools/types.js`, que no ven los parches, siguen comprobando todo lo demás). Hoy son ciento cincuenta y nueve: doce
de los programas fijos, en `workout/week`, `workout/overview`, `library/browse` y `core/ui` ([su README](../src/js/programs/fijos/README.md));
treinta y cuatro del correo personal: catorce en `account/login`, `account/account` y `cloud/auth`, y veinte en los textos
legales (`data/legal`, `i18n/en-legal` y su versión en `cloud/consent`: [su README](../src/js/account/correo/README.md#los-textos-legales-de-la-versión-de-pruebas));
y veintisiete del Híbrido ondulante, en `programs/levels`, `programs/create`, `workout/overview`, `workout/session`,
`workout/resume`, `workout/technique`, `workout/targets`, `library/howto`, el motor de las figuras 3D (`extras/motor3d`, el que
compone `build.py`) y los encuadres de sus figuras (`data/figboxes`, que calcula `tools/pruebas_figuras.js`, con la del cruce
de poleas nuevo): la tabla, en
[su README](../src/js/programs/ondulante/README.md#cómo-funciona-por-dentro); dos del rendimiento, en `core/util`
([más abajo](#el-rendimiento)); diez de mover arrastrando, en `programs/create`, `workout/overview` y `core/swipe`
([su README](../src/js/programs/arrastrar/README.md#dónde-está)); y cinco de las animaciones de los ejercicios, en
`extras/pictures` ([su README](../src/js/extras/animaciones/README.md#cómo-funciona-por-dentro)); y treinta y dos de la
protección de datos y la edad: veinticuatro en los textos legales (`data/legal` e `i18n/en-legal`), cuatro en sus versiones
(`cloud/consent`) y cuatro en `account/login`, las casillas y los avisos ([su README](../src/js/account/privacidad/README.md#dónde-está));
trece de los nombres de los lotes, en `core/i18n`, `core/html`, `i18n/en-library` y `library/howto`
([su README](../src/js/library/nombres/README.md#cómo-funciona-por-dentro)); once de solo el tema oscuro, en `core/state`,
`profile/settings`, `profile/appearance` y `system/updates` ([su README](../src/js/profile/tema/README.md#cómo-funciona-por-dentro));
tres de abrir siempre en Workout, en `core/tabbar` y `profile/settings` ([su README](../src/js/profile/inicio/README.md#cómo-funciona-por-dentro));
tres de Datos biométricos con las medidas dentro, en `profile/home` ([su README](../src/js/profile/biometricos/README.md#cómo-funciona-por-dentro));
cuatro del recorrido nuevo, en `system/tour` ([su README](../src/js/system/recorrido/README.md#cómo-funciona-por-dentro));
y tres de Entrenos a la carta, en `routines/ondemand` ([su README](../src/js/routines/carta/README.md#cómo-funciona-por-dentro)).
Al llevar algo a la app publicada, se hace en su módulo, con import, y se quita su parche.

`tests/enganches.test.mjs` comprueba, sin compilar, que cada enganche que usa un parche o un módulo lo pone un módulo de aquí,
y uno solo (si no, el parche no haría nada y nadie lo diría), que no queda ninguno sin usar y que cada parche dice para qué es.

## El rendimiento

Desde el 16-12-2026, medido con `tests/perf.py` y, con la CPU cuatro veces más lenta (como un móvil), con una sonda de cada
pantalla, con los datos de muchos años de uso de `tests/perf.py` (los números, en
[docs/tecnica/rendimiento.md](../docs/tecnica/rendimiento.md#la-versión-de-pruebas-el-16-12-2026)):

- **La página, la mitad.** Las 181 fotos e iconos (las portadas de los días, el material, las categorías, los de la Librería
  de Nutrición V5…: 1,3 MB) van en `img/`, al lado de la página, y no dentro: la página pasa de 3,8 a 2 MB, y comprimida, que
  es lo que se descarga, de 2 MB a 0,66. Cada foto se descarga al verse y el navegador la guarda.
- **Las fechas** (`core/util`, dos parches): `fmtDate` recuerda el formato de cada objeto de opciones en vez de pasarlas a texto
  en cada fecha, y la primera fecha de la sesión, que carga los datos del idioma (17 ms en Chromium; unos 60 con la CPU lenta),
  se escribe en un rato libre poco después de arrancar, y no al abrir Dashboard, Registros o Peso. Con la CPU lenta, abrir
  Dashboard la primera vez baja de 93 a 74 ms (la peor vez, de 143 a 85); el resto de pantallas, igual.
- **Lo revisado sin cambios:** ni código muerto (de las 761 exportaciones de la app, solo `Html`, de `core/html`, no la importa
  nadie, y se usa dentro de su módulo; ninguna función, acción, enganche o clase de CSS de la versión de pruebas queda sin uso),
  ni fallos en cuatro paseos al azar de 150 pasos (`tests/walk.py trace`). Lo que más tarda la primera vez, las miniaturas de las figuras 3D, se dibuja una vez y queda
  guardado en el móvil (`extras/pictures`).

## La versión del panel

Desde el 04-12-2026. La app publicada tiene un service worker cuyo alcance, `/Fitflow/`, incluye `/pruebas/`: en un navegador
donde se ha abierto la app, guarda también esta página y la enseña al momento mientras descarga la nueva, sin avisar (la
nueva sale al recargar otra vez). Así, el 04-12-2026, Chrome hizo una prueba de concurrencia con el panel anterior. Sin
service worker, el navegador también puede tenerla guardada: GitHub Pages le deja hacerlo 10 minutos.

- `build.py --pruebas` pone en la página su **huella** (`<meta name="ff-pruebas">`: las 10 primeras cifras del SHA-256 de la
  página y sus fotos, la misma si no cambia nada) y la escribe en `dist/pruebas/version.json`; la publicación lo copia a
  `/pruebas/version.json`, al lado de la página.
- El panel pide `version.json` sin caché (el service worker no lo toca: lo deja ir a la red) al abrir la página, al volver a
  ella o abrir el panel (una vez por minuto como mucho, y no con una prueba en marcha) y al pulsar «Esperar y empezar».
- Si la publicada no es esta, la cinta lleva al lado «Versión nueva · recargar»; arriba del panel sale un aviso con las dos
  huellas y «Recargar»; y la prueba de concurrencia no empieza (si se sabe mientras espera su hora, no llega a empezar). Las
  rondas y las tandas no se bloquean.
- **«Recargar»**: con el service worker de la app, antes pide la página a la red con `?fresh=`, que él guarda en lugar de la
  vieja (lo que hace «Actualizar» en la app); después recarga. Con una prueba en marcha, no recarga.
- En el panel, «Versión del panel» da la huella y «la última», «hay una nueva» o «sin comprobar» (sin conexión con GitHub
  Pages: ni aviso ni bloqueo). El informe lo dice en su segunda línea, y cada carga, con qué huella se hizo.
- El service worker de la app publicada (`static/sw.js`) no cambia: es producción. Que deje de guardar `/pruebas/` se haría,
  con autorización, en la próxima publicación de la app.

## La validación con una cuenta normal

En la misma pestaña de principio a fin (las rondas se guardan en ella):

1. Entrar con la cuenta normal de pruebas, tocar «Pruebas · Supabase» y «Hacer las 7 pruebas»: la ronda en frío.
2. «Medir en caliente: 5 rondas seguidas».
3. «Renovar el token y repetir».
4. Cerrar la sesión (Perfil → Ajustes → «Cerrar sesión», al final), volver a entrar y hacer otra ronda.
5. Si se quiere otra medida en frío: esperar más de 5 minutos sin llamadas y hacer otra ronda.
6. «Copiar el informe» y mandarlo.

## La validación de la API v2 (con la cuenta normal y con la de admin)

En la misma pestaña (las tandas se guardan en ella), con cada una de las dos cuentas:

1. Entrar, tocar «Pruebas · Supabase» y hacer las tres tandas, de una en una: «Búsqueda v2 y fichas», «Las 16 categorías» y
   «Página 2, idioma y cursor incompleto» (la primera, en frío).
2. Repetir «Búsqueda v2 y fichas» una o dos veces (en caliente).
3. «Renovar el token y repetir» (la de la v1) y otra vez «Búsqueda v2 y fichas»; después, cerrar la sesión, volver a entrar y
   repetirla.
4. Con una de las dos, y aparte: «Límite de 60 por minuto y recuperación» (tarda alrededor de un minuto).
5. «Copiar el informe» y mandarlo.

## La prueba de concurrencia (de 2 a 5 cuentas)

1. Reunir de 2 a 5 móviles o navegadores, cada uno con una **cuenta distinta**, la sesión iniciada en
   <https://victorroma01.github.io/Fitflow/pruebas/> y «Pruebas · Supabase» abierto. Mejor si no están todos en la misma
   wifi (alguno, con los datos del móvil). Si la cinta o el panel dicen «Versión nueva», «Recargar» antes de seguir; en el
   panel, «Versión del panel» tiene que decir «la última».
2. **Cada móvil, en una sola red**, desde un minuto antes: el que va con wifi, con los datos móviles apagados; el que va
   con datos, con la wifi apagada. Un móvil que cambia de red a mitad (al despertar pasa de datos a wifi, o va y viene
   con poca cobertura de wifi) pierde de 10 a 15 s de llamadas, que no llegan a Supabase.
3. Acordar una hora de inicio a 2 o 3 minutos vista (la página propone una) y escribirla **igual en todos**. En cada uno,
   «Esperar y empezar»: la cuenta atrás va con el reloj de ese móvil. Si en alguno no da tiempo, se cancela en todos y se
   pone otra hora: las ráfagas solo coinciden si todos empiezan en el mismo minuto.
4. Dejar la pantalla encendida y la página delante hasta que termine, sin usar la Librería con esas cuentas mientras tanto
   (gastaría llamadas del mismo minuto). Son los dos minutos y, si alguna llamada se quedó sin respuesta, unos segundos
   más mientras se repiten.
5. Al terminar, «Copiar el informe» en cada uno y mandarlos todos, con la hora de inicio.
6. Lo del servidor (el tiempo de la base de datos, las peticiones y los errores de sus registros, las conexiones) se mira en
   Supabase con esa hora: [docs/tecnica/pruebas.md](../docs/tecnica/pruebas.md#concurrencia-de-la-librería-de-2-a-5-cuentas).
   En el plan Free los registros duran un día: hay que mirarlos antes de 24 horas.

## Cómo quitarla

0. Nutrición V5, si no ha pasado a la app: lo que dice su [README](../src/js/nutrition/v5/README.md#cómo-quitarla). Los
   programas fijos, el correo personal, el Híbrido ondulante, la protección de datos, los nombres de los lotes, el tema y abrir
   en Workout, igual
   ([el de los programas](../src/js/programs/fijos/README.md#para-llevarlo-a-la-app-publicada),
   [el del correo](../src/js/account/correo/README.md#para-llevarlo-a-la-app-publicada),
   [el del ondulante](../src/js/programs/ondulante/README.md#para-llevarlo-a-la-app-publicada),
   [el de la protección de datos](../src/js/account/privacidad/README.md#para-llevarlo-a-la-app-publicada),
   [el de los nombres](../src/js/library/nombres/README.md#para-llevarlo-a-la-app-publicada),
   [el del tema](../src/js/profile/tema/README.md#para-llevarlo-a-la-app-publicada) y
   [el de abrir en Workout](../src/js/profile/inicio/README.md#para-llevarlo-a-la-app-publicada)).
1. Borrar esta carpeta (`pruebas/`, con `parches.json`), `tests/supabase_pruebas.py` y `tests/enganches.test.mjs`; y `src/css/pruebas/retirado.css`, si lo
   retirado no ha pasado a la app.
2. En `build.py`, la opción `--pruebas`: su línea de la cabecera, `PRUEBAS_DIR`, `PRUEBAS_CONNECT`, `PRUEBAS_ID` y
   `PRUEBAS_PARCHES`, el parámetro `pruebas` de `stage` (y su bloque), `pruebas_parches` y el de `main`. El parámetro `connect`
   de `csp_meta` y `page` puede quedarse.
3. En `tests/run.sh`, las líneas de la versión de pruebas; en `.github/workflows/pruebas.yml`, el paso «Versión de pruebas»
   (copia la página, su `version.json` y sus fotos).
4. En `docs/tecnica/pruebas.md`, su fila. Con la siguiente publicación, `/pruebas/` deja de estar en la web.
