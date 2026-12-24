# El diagnóstico de Supabase (versión de pruebas)

Solo en la versión de pruebas (<https://victorroma01.github.io/Fitflow/pruebas/>), desde el 29-11-2026. Es una herramienta para el
propietario: comprueba que las cuentas de Firebase Authentication pueden usar la **Librería** de alimentos, que está en Supabase, y
mide cuánto tarda. No sustituye al buscador de alimentos de la app y la app publicada no la lleva. Está solo en español.

- **Dónde está:** en la cinta «Versión de prueba», abajo a la izquierda, sobre la barra de pestañas. Con la sesión iniciada es un
  botón, que abre la página del diagnóstico (hasta el 24-12-2026 decía «Pruebas · Supabase»). Lleva también el aviso de que hay [una página más nueva](#la-versión-del-panel).
- **Quién puede abrirlo:** cualquier cuenta, para validar también una normal (hasta el 29-11-2026, solo la de admin). No da
  permisos de admin a nadie, no abre nada más de la app y no cambia los claims de ninguna cuenta.
- **Qué hace:** [rondas](#las-rondas-la-api-v1) de siete llamadas a la API v1, [tandas](#las-tandas-la-api-v2) de la v2, y una
  [carga](#la-concurrencia) de dos minutos con varias cuentas a la vez. De todo da un informe que se copia y se manda.

## Dónde está cada cosa

| Archivo | Qué |
| --- | --- |
| `index.js` | La página, el informe y sus botones. Es lo que importa `pruebas/supabase.js`. |
| `comun.js` | Lo que comparten las demás: la dirección de Supabase, una llamada (`supaCall`), el token (`diagToken`), lo que hay en marcha (`diag`), las listas que se guardan en la pestaña (`tabList`) y los textos. |
| `ronda.js` | Las rondas de la API v1: las siete pruebas, sus comprobaciones y sus tiempos. |
| `tandas.js` | Las tandas de la API v2, el límite por minuto y las latencias. |
| `carga.js` | La prueba de concurrencia: el plan de llamadas, la espera, los cortes de red y su resumen. |
| `version.js` | La cinta y si la página es la última publicada. |
| `src/css/pruebas/supabase.css` | Los estilos de la cinta y de la página. |
| `tests/supabase_pruebas.py` | La prueba, con un Supabase de prueba. |

Las tres clases de pruebas van de una en una: mientras hay algo en marcha (`diagBusy`), los demás botones no responden. Cada parte
cambia `diag` y llama a `diag.repaint()`, que `index.js` define: así ninguna tiene que importar la página.

## Las rondas (la API v1)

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
  30-11-2026: las tres, con permiso para `admin`, `authenticated` y `anon`, que sin un token de Firebase válido rechazan). Sin
  ese rol, Supabase rechazaría las llamadas de esa cuenta; el diagnóstico enseña el claim y lo recuerda.
- **No cambia nada:** ni App Check, ni la restricción de las claves, ni la entrada, ni las reglas de Firestore, ni los permisos
  de Supabase, ni los datos de los usuarios. En Supabase, cada llamada a las funciones de la API (v1 y v2) cuenta para su
  límite, todas juntas. Firebase sigue en el plan Spark y Supabase en el Free.

## Las tandas (la API v2)

En tandas aparte de las rondas de la v1 (anexo 9A.8–9A.12, §6), una llamada detrás de otra y sin pasar de 50 llamadas con token por
minuto (si hace falta, esperan y lo dicen):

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

## La concurrencia

Desde el 30-11-2026. Cada cuenta, en su móvil o navegador, pone la misma hora de inicio (HH:MM) y pulsa «Esperar y empezar». A esa
hora de su reloj hace dos minutos de llamadas mezcladas, como las de alguien que usa la Librería: 48 por minuto (el servidor deja 60 a cada cuenta) y 96 en total, que son 32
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

## Cómo se pasa

### Con una cuenta normal

En la misma pestaña de principio a fin (las rondas se guardan en ella):

1. Entrar con la cuenta normal de pruebas, tocar la cinta «Versión de prueba» y «Hacer las 7 pruebas»: la ronda en frío.
2. «Medir en caliente: 5 rondas seguidas».
3. «Renovar el token y repetir».
4. Cerrar la sesión (Perfil → Ajustes → «Cerrar sesión», al final), volver a entrar y hacer otra ronda.
5. Si se quiere otra medida en frío: esperar más de 5 minutos sin llamadas y hacer otra ronda.
6. «Copiar el informe» y mandarlo.

### La API v2, con la cuenta normal y con la de admin

En la misma pestaña (las tandas se guardan en ella), con cada una de las dos cuentas:

1. Entrar, tocar la cinta «Versión de prueba» y hacer las tres tandas, de una en una: «Búsqueda v2 y fichas», «Las 16 categorías» y
   «Página 2, idioma y cursor incompleto» (la primera, en frío).
2. Repetir «Búsqueda v2 y fichas» una o dos veces (en caliente).
3. «Renovar el token y repetir» (la de la v1) y otra vez «Búsqueda v2 y fichas»; después, cerrar la sesión, volver a entrar y
   repetirla.
4. Con una de las dos, y aparte: «Límite de 60 por minuto y recuperación» (tarda alrededor de un minuto).
5. «Copiar el informe» y mandarlo.

### La concurrencia, con 2 a 5 cuentas

1. Reunir de 2 a 5 móviles o navegadores, cada uno con una **cuenta distinta**, la sesión iniciada en
   <https://victorroma01.github.io/Fitflow/pruebas/> y el diagnóstico abierto. Mejor si no están todos en la misma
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
   Supabase con esa hora: [docs/tecnica/pruebas.md](../../../../docs/tecnica/pruebas.md#concurrencia-de-la-librería-de-2-a-5-cuentas).
   En el plan Free los registros duran un día: hay que mirarlos antes de 24 horas.

## Pruebas

Lo prueba `tests/supabase_pruebas.py` (en la batería: `tests/run.sh`), con un Supabase y una renovación del token de prueba
que contestan como los de verdad, y también que la app publicada no lleva nada de esto.

## Para quitarlo

Cuando ya no haga falta: borrar esta carpeta, `pruebas/supabase.js`, `src/css/pruebas/supabase.css` y `tests/supabase_pruebas.py`, con
su línea en `tests/run.sh`; en `tools/check.js`, los tres módulos de esta carpeta en la tabla de la frontera con el sistema; y en
`tools/i18n.js`, `SPANISH_ONLY`. La cinta «Versión de prueba» va aquí: si la versión de pruebas sigue, `version.js` se queda (sin el
botón del diagnóstico).
