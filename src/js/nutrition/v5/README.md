# Nutrición V5 (versión de pruebas)

El rediseño aprobado de Nutrición (paquete `StrataFit_Integracion_Nutricion_V5`) con la **Librería** de alimentos de Supabase
(especificación técnica del paso 9), pedido por el propietario el 29-11-2026, y desde el 30-11-2026 con la **API v2** (anexo
9A.8–9A.12: las 16 categorías reales, kcal y Nutri-Score en las listas, la ficha exacta y los gramos y mililitros). Solo está
en la **versión de pruebas**
(`/pruebas/` de la web): la importa `pruebas/nutricion.js`, y `python3 build.py --pruebas` la compila en la página de esa
versión (sus iconos, aparte, en `img/nutrition/`). La app publicada no lleva nada de esto: solo unos enganches vacíos (más abajo) que no cambian lo que pinta.

## Qué ve el usuario de la versión de pruebas

- **El botón +** (`fab.js`): un círculo blanco de 44 px con un + negro, centrado encima de la barra de pestañas, solo en
  Nutrición (no durante un entreno, en Overview ni mientras se escribe en un campo de la pestaña; durante el recorrido de la
  versión de pruebas, debajo de su capa oscura, para que su paso lo ilumine). Al tocarlo, sus tres acciones
  salen en abanico desde el centro, en (−73, −45), (0, −80) y (73, −45) px: **Añadir**, **Guardar plato** y **Escanear**; el
  + gira −45° y se vuelve rojo (#ED303C). El fondo se oscurece con un degradado negro: más oscuro abajo, donde sale el menú, y
  cada vez más claro hasta arriba del todo (del 88 % al 22 %, con una curva suave). Desde el 16-12-2026, más fluido (lo pidió
  el propietario): al abrirse, las acciones salen con un pequeño rebote (420 ms, con la curva de la burbuja de la barra de
  pestañas), una tras otra con 35 ms de diferencia, y su nombre aparece cuando llegan; en un tercio de segundo están en su
  sitio (antes, medio segundo). Al cerrarse, vuelven juntas al + en 240 ms, sin rebote ni pasarse, y se apagan al llegar, no a
  mitad de camino. Si se toca el + mientras se cierra, vuelve a abrirse desde donde iba. Solo se animan transform y opacity
  (el navegador lo hace sin repintar), salvo el color de la X. Se cierra con la X, tocando fuera, al elegir una acción, con
  «atrás» y con Escape; sin animaciones si el usuario las ha quitado (Ajustes) o lo pide su sistema. El menú abierto va en la capa de los avisos (`#dg`):
  así «atrás» lo cierra, el foco entra en él y vuelve al botón al cerrarse.
- **Las comidas** se quedan sin botones: «Añadir», «Guardar plato» y «Scan» pasan al menú +, y «Buscar» (la búsqueda en
  internet de siempre) se quita, como pidió el propietario el 29-11-2026. Esa búsqueda sigue en la Librería («¿No está?») y en
  Alimentos, cuando lo buscado no está en la lista. Lo anotado se edita y se quita como siempre.
- **La hoja «Añadir alimento»** (`sheet.js`): la hoja inferior de siempre (con su fondo, que aquí desenfoca lo de detrás, su
  cierre, «atrás» y deslizar hacia abajo), al 85 % del alto, con la cabecera fija y el contenido que se desplaza. Arriba,
  **«Añadir a»** (las comidas del usuario, según sus objetivos, y el día si no es hoy) y las cuatro pestañas en el orden del
  diseño: **Alimentos | Librería | Nuevo | Platos guardados** (abre en Alimentos).
  - **Alimentos**: lo de siempre (`nutrition/add` y `nutrition/templates`): los habituales y «Repetir comida de ayer» con un
    toque, el buscador, los grupos y la lista con «Mis alimentos» y su borrado. Al elegir un alimento, su ficha (gramos y lo que
    lleva) se pinta en esta hoja; «Añadir» es el de siempre (también lo pone en los habituales) y dice a qué comida ha ido. La
    lista se enseña por tramos ([Fluidez](#fluidez)).
  - **Librería** (`library.js`; la ficha de un producto, `detail.js`): el buscador del catálogo de Supabase, las 16 categorías reales con las tarjetas de
    `categorias.json` (en su orden, con sus iconos: `src/img/nutrition`), cada una con su lista por páginas, los elegidos hace
    poco y la ficha de cada producto, con la atribución corta de Open Food Facts al pie («© Open Food Facts contributors ·
    ODbL», con su enlace y el de la licencia); la completa, con la copia de la base, está en el Aviso legal.
  - **Nuevo**: el formulario de siempre (nombre y, por 100 g, kcal, hidratos, proteínas, grasas, fibra y sal), que ahora dice
    qué falta o qué no vale; lo que se deja vacío cuenta como 0, como antes. Se guarda en «Mis alimentos».
  - **Platos guardados** (`dishes.js`): cada plato con sus kcal, cuántos alimentos, cuáles (con su cantidad) y sus macros;
    «Añadir plato» (el de siempre) y borrar, que pregunta antes y se puede deshacer. «Guardar un plato» (y la acción del centro
    del menú +) elige una comida de ese día con alimentos, enseña lo que lleva, propone su nombre y guarda con lo de siempre.
- **Escanear** (`scan.js`): la cámara y el lector de siempre (`extras/foods-online`, `scanCamera`), y el código, leído o
  escrito, se busca en la Librería con `lookup_food_v1` (que resuelve los códigos alternativos y, desde el cambio del servidor
  del 06-12-2026, las variantes de cada código: [más abajo](#los-códigos-de-fuera)). Sin cámara o sin permiso, lo dice el lector de
  siempre y queda el código escrito. Un UPC-E (8 cifras, de envases de Estados Unidos y Canadá) se busca por su UPC-A y por
  sus 8 cifras ([más abajo](#upc-e-y-los-códigos-de-8-cifras)).
- **En la pestaña** (`rows.js`): lo anotado desde la Librería en ml lleva «ml» junto a su cantidad, lo que no tiene dato sale
  con «—» y, si a algo del día le faltan kcal, hidratos, proteínas o grasas, bajo el resumen se avisa de que los totales están
  incompletos.
- **La plantilla** (`template.js`), desde el 11-12-2026: una sola, en vez de una para los días de entreno y otra para los de
  descanso ([más abajo](#la-plantilla-única)). Su tarjeta, «Plantilla», va bajo el resumen del día; la de siempre («Plantillas ·
  día de…») no se enseña. Con lo retirado el 09-12 ([pruebas/README.md](../../../../pruebas/README.md#lo-que-se-hace-solo-con-estilos)),
  Nutrición ya no dice el tipo de día por ningún lado.

## Módulos

| Módulo | Qué hace |
| --- | --- |
| `index.js` | La entrada: pone los enganches de `nutrition/home` y carga el resto. |
| `state.js` | Lo que recuerda la hoja, la comida de destino (y la que se propone), lo guardado de la Librería (`S.foodLib`), formatos e iconos. |
| `sheet.js` | La hoja: cabecera, pestañas, Alimentos, Nuevo, la ficha de un alimento de la lista y cómo se pinta. |
| `library.js` | La pestaña Librería: el buscador, las categorías (su lista por páginas) y los resultados. |
| `detail.js` | La ficha de un producto (de una lista, de los recientes o del escáner), la comprobación de la etiqueta y anotarlo. |
| `fix.js` | Corregir en la ficha los valores que no son los de la etiqueta, o pedir que se revise un producto verificado. |
| `label.js` | Lo puro de esos valores: cuáles no pueden ser, cuáles hay que mirar dos veces, la corrección de cada usuario y lo verificado. |
| `labelform.js` | El formulario con los valores de una etiqueta, el mismo para el usuario y para la administración. |
| `recent.js` | «Elegidos hace poco»: los últimos productos anotados, puestos al día una vez por versión del catálogo. |
| `messages.js` | Lo que se dice de la Librería: el texto de cada error, con «Reintentar» o «Volver a entrar», y la atribución. |
| `api.js` | Lo que se le puede preguntar a la Librería: buscar, las páginas de una categoría, una ficha y uno o varios códigos. |
| `request.js` | Cómo se pregunta: la petición a Supabase, el token, la espera, el límite propio, los reintentos y el nombre de cada error. |
| `cache.js` | Lo que se recuerda mientras la página está abierta (listas, fichas y códigos comprobados) y la versión del catálogo. |
| `catalog.js` | Lo puro: qué devuelve la API (comprobado campo a campo), el cursor, la huella de una ficha, los nutrientes y cuándo se puede anotar. |
| `categories.js` | Las 16 tarjetas, su categoría real (1–16) y su nombre en cada idioma. |
| `dishes.js` | Platos guardados y «Guardar plato». |
| `scan.js` | El escáner. |
| `reuse.js` | Que lo bloqueado en la Librería no vuelva a anotarse por otro camino: las copias de lo ya anotado (con los nombres de ahora) y lo que lleva código de barras. |
| `off.js` | El buscador de Open Food Facts en V5: el código de cada resultado tal cual, todos comprobados en la Librería en una llamada, y los textos de fuera limpios. |
| `fab.js` | El botón + y su menú. |
| `rows.js` | Lo que cambia en la pestaña: los botones de cada comida, las filas de lo anotado, el aviso de totales incompletos y dónde va la tarjeta «Plantilla». |
| `template.js` | La plantilla única: su tarjeta, guardarla, aplicarla (con la comprobación de `reuse.js`) y, con dos plantillas de antes distintas, elegir cuál se queda. |

Además: `src/js/i18n/en-nutricion5.js` (el inglés), `src/css/pruebas/nutricion5.css` (los estilos, oscuro como el diseño y
adaptado al tema claro) y `src/img/nutrition/*.webp` (los 16 iconos del paquete, tal cual).

De quien llama a quien, sin vueltas: la pantalla (`sheet.js`, `library.js`, `detail.js`, `scan.js`, `off.js`, `reuse.js`) pregunta a
`api.js`; `api.js` mira en `cache.js` y, si no está, llama con `request.js`; y todo lo que llega pasa por `catalog.js`, que no llama a
nadie. Hasta el 22-12-2026, `api.js` llevaba también `request.js` y `cache.js`, y `library.js`, la ficha, los recientes y los mensajes.

## Lo que toca de la app publicada

Solo enganches vacíos, que la versión de pruebas rellena, y lo que necesitan las herramientas para ver estos módulos:

- `nutrition/home`: `NUTRI_HOOKS` (`itemRow`, `afterTotals`, `mealButtons`). Vacío, se pinta lo de siempre (con los cuatro
  botones de cada comida).
- `nutrition/add`: `ADD_HOOKS.pick` (al elegir un alimento de la lista, su ficha va en la hoja V5) y `groupNames` exportado.
- `extras/foods-online`: `scanCamera` (abre la cámara en una hoja que ya tiene el vídeo y da el código leído a quien lo pide) y
  `stopScan` exportado. El escáner de siempre funciona igual.
- `build.py` (`--pruebas`: los módulos de `src/js` que solo importan los de `pruebas/`, su CSS de `src/css/pruebas` y los iconos
  en `MEDIA.nutri`), `tools/modules.js` (`pruebasTree`), `tools/check.js` (los analiza detrás de los de `main.js`, y el CSS sin
  usar también en `src/css/pruebas`) y `tools/format_css.js`.
- `src/types/state.d.ts`: los tipos de lo que V5 guarda con la cuenta (`foodLib` y `dayTemplate`). Son solo para el
  comprobador de tipos: no van en la app.

Comprobado el 29-11-2026 con `tests/samehtml.py --mas` (124 pantallas de la app publicada, frente a `main`): 122 iguales en
dos pasadas; las dos del entreno rápido salieron distintas por el momento en que se pintan sus figuras, y comparadas solas son
iguales.

## La Librería

- **API v2** (`stratafit_api`, anexo 9A, §3), por POST a `https://geczdfrycywzziphetfk.supabase.co/rest/v1/rpc/`, con `apikey`
  (la clave publicable), `Authorization` (Bearer y el token de Firebase de la sesión, `cloud/auth`), `Content-Type` y
  `Content-Profile`. Sin cookies, sin seguir redirecciones, sin caché del navegador. El token no se guarda ni se enseña.
  - `search_foods_v2` (`p_query`, `p_lang`, `p_limit` 20, `p_category_id` 1–16 o null): la búsqueda, en todo el catálogo
    (null: también lo que no está clasificado) o en la categoría abierta. Una llamada por lista, sin más páginas.
  - `browse_category_v1` (`p_category_id`, `p_lang`, `p_limit` 20 y, para la siguiente, `p_after_spain`, `p_after_bucket` y
    `p_after_pos`): la lista de una categoría, por páginas, en el orden del servidor (primero los de España; no es alfabético).
    El cursor sale de la última fila tal como llega (`catalog.parseBrowse`), los tres campos juntos; nunca se inventa. Se
    termina cuando llegan menos de 20; no se repiten filas y no hay dos cargas a la vez.
  - `get_food_v1` (`p_code`): la ficha de una fila de cualquier lista (y de los elegidos de una lista), con su código **tal
    cual**: de 1 a 64 cifras, sin rellenarlo ni pasarlo a número (hay de 8, 13, 14, 21 o 24 cifras).
  - `lookup_food_v1` (`p_code`): el escáner, el código escrito y lo que llega de fuera con código (de 1 a 64 cifras, tal cual),
    que resuelve los alternativos y las variantes ([más abajo](#los-códigos-de-fuera)).
  - `lookup_foods_v1` (`p_codes`, hasta 30): lo mismo para varios códigos en una llamada (una consulta por cada 10).
  - Cada fila de las listas trae sus kcal (`kcal_x10` / 10) y su Nutri-Score (1–5: A–E); null es «sin dato» («—» y sin
    Nutri-Score). Junto a las kcal, «referencia pendiente de confirmar» mientras `basis` sea 0: no se rotulan como por 100 g o
    por 100 ml. No se pide la ficha de cada fila.
  - **Listas más ligeras** (punto 21, desde el 05-12-2026): 20 filas en vez de 30 (el servidor tampoco da más) y solo las
    columnas que se usan, con el parámetro `select` de PostgREST (`LIST_COLS`, en `api.js`; las de una categoría, con su cursor): sin
    `original_name`, que en la búsqueda es igual que `display_name`, ni `auto_registration_allowed`, que siempre es false.
    Con las fichas sin sus campos vacíos (lo hace el servidor), un día normal pasa de unos 250 KB a unos 125 KB. Si el
    servidor no acepta el `select` (un 400 de PostgREST), se repite una vez sin él y ya no se manda en esa página. Las listas
    se guardan en memoria 30 minutos (antes 10).
- **Errores**: sin sesión, permisos, esquema, parámetros (400: también un cursor que el servidor no acepta), 5xx, sin conexión,
  tiempo agotado y respuestas que no cuadran, cada uno con su texto; «Reintentar» donde tiene sentido (en una página de una
  categoría, sin perder las anteriores). Un 401 de token caducado se repite una vez con uno nuevo; uno de permiso (42501), no.
  Un 429 espera lo que diga `Retry-After` (si el servidor lo deja leer) o hasta el minuto siguiente. Si el 429 es por
  tener demasiadas consultas en curso a la vez (desde el 03-12-2026 el servidor deja 6 por cuenta y a la séptima contesta
  `PT429` con el detalle `concurrent`), no es el límite del minuto: la app espera 0,4 s y la repite sola, y si hace falta
  otra vez a los 0,8 s; si sigue igual, lo dice y deja reintentar a los 2 s. Sin esto, escribir deprisa con el servidor
  lento dejaría la Librería parada hasta el minuto siguiente.
  Un 402, con el que Supabase contesta a todo si restringe el proyecto por pasarse de su cuota, y un 540 (desde el 22-12-2026), si
  el proyecto está en pausa, se enseñan como «La Librería no está disponible ahora mismo», sin «Reintentar».
  Si lo que falla es renovar el token de la sesión (lo hace Firebase, antes de preguntar a Supabase), el error dice por qué: sin
  conexión, sin respuesta o un fallo del servidor, con «Reintentar». «Tu sesión ha caducado» sale solo si Firebase dice que la sesión
  ya no vale. Hasta el 22-12-2026 salía siempre: con mala cobertura, la Librería pedía volver a entrar sin motivo.
  El cupo del día (decisión 9, desde el 04-12-2026): el servidor deja a cada cuenta 600 consultas por día de Madrid (3.000 a
  la de admin) y a la siguiente contesta `PT429` con el detalle `daily`. La app no pide nada más hasta las 00:00 de Madrid y
  dice «Has llegado al límite de consultas de hoy de la Librería. Mañana vuelve a funcionar…», sin «Reintentar».
  Los topes del punto 21 (desde el 05-12-2026): el de todas las cuentas juntas, 25.000 consultas por día de Madrid (`PT429`
  con el detalle `global`: la app no pide nada hasta las 00:00 de Madrid y dice «La Librería ha llegado hoy a su límite de
  consultas…», sin «Reintentar»); el de la conexión, 300 por minuto y 3.000 por día por IP, sumando todas sus cuentas
  (`global` e `ip` no frenan a la de admin; con `ip`, se espera al minuto siguiente: «Hay muchas consultas desde esta
  conexión. Espera … s»), y la lista de cuentas bloqueadas (403 con el detalle `blocked`: «Esta cuenta no puede usar ahora la
  Librería…», sin «Reintentar», y no se insiste en 10 minutos). Lo que falla en el servidor después del contador (parámetros
  que no valen, tiempo agotado) ya cuenta en los límites.
- **Límite propio**: 45 consultas por minuto entre las cuatro funciones (el servidor deja 60 por cuenta, todas juntas).
- **Despertar** (desde el 04-12-2026): tras un rato sin consultas, la primera tarda de 1 a 1,3 s más, porque la API abre su
  conexión con la base de datos y prepara la búsqueda. Se vio en las cuatro pruebas con dispositivos del 02-12 al 04-12-2026:
  la primera llamada de cada dispositivo tardó de 1 a 1,25 s en la pasarela de Supabase, y la primera búsqueda en una
  conexión recién abierta, de 0,4 a 0,5 s en el servidor (después, unos 0,15 s). Por eso, al enseñarse la Librería o el
  escáner, si la página lleva 5 minutos sin consultar, sale una búsqueda mínima: `search_foods_v2` con una fila de «zzqx», una
  palabra que no da resultados, que recorre en el servidor el mismo camino que una búsqueda de verdad y casi no cuesta. La
  primera consulta de verdad que salga mientras tanto la espera, 1,5 s como mucho, y así usa la conexión ya abierta. Cuenta
  como una consulta más, en el límite propio y en el del servidor; no enseña ni guarda nada, y si falla no se dice. Sin
  sesión, sin conexión o con el límite encima, no sale. Supabase no cambia.
- **Búsqueda**: al dejar de escribir (400 ms, como la especificación del paso 9: el diseño decía 250–350, y manda la de la API,
  que cuida el límite), desde 3 caracteres; la anterior se cancela y lo que llega tarde se descarta. Dentro de una categoría,
  busca en ella y ofrece «Buscar … en toda la Librería» (lo no clasificado no está en ninguna); al borrar lo escrito, vuelve la
  lista de la categoría tal como estaba.
- **Caché en memoria**: listas 30 min (antes 10), fichas 24 h (solo para consultar), hasta ~5 MB; se vacía al cambiar de
  cuenta. Sin conexión se enseña lo guardado, avisando. Antes de anotar, la ficha se pide otra vez al servidor por el mismo
  camino (`get_food_v1` o `lookup_food_v1`), salvo si la que se enseña llegó del servidor hace menos de 2 minutos (desde el
  05-12-2026: abrirla y anotarla seguido ya no son dos consultas) y desde entonces no ha llegado una versión del catálogo más
  nueva (07-12-2026); si ha cambiado, se enseña la nueva y no se anota.
- **Gramos y mililitros** (anexo 9A, §5): la referencia está sin confirmar en todo el catálogo (`basis` 0).
  - Los indicios de la fuente (`basis_hint` 11, 21 y 31 hacia g; 12, 22 y 32 hacia ml) solo se enseñan («Indicios de
    referencia en g; comprueba la etiqueta»), y solo si el grupo no tiene conflicto (`basis_group_flag` 0): con 0, 40, 50, 60
    o un conflicto, nada. Nunca eligen la unidad. En el escáner, el indicio es el del código leído, no el del canónico.
  - La primera vez que se anota un producto, el usuario marca que los valores de la ficha son los de su etiqueta y dice si
    son por 100 g o por 100 ml. Si no lo sabe, no se calcula ni se anota: se le ofrece crearlo a mano en «Nuevo». Si algún valor
    no coincide, [lo corrige](#corregir-un-valor).
  - Su confirmación se recuerda para ese **código físico** (el de la fila o el leído; un alias no la hereda, ni al revés), esa
    versión de los datos y la **huella** de la ficha (`catalog.foodPrint`: estado, referencia, conflicto y todos sus valores).
    Si la ficha cambia, deja de valer y se pide revisarla. En `review` (y con un conflicto) la unidad se recuerda, pero la
    comprobación de la etiqueta se pide cada vez. `hold` no se anota nunca. g y ml no se convierten; la cantidad se calcula
    como valor × cantidad / 100, sin redondear hasta enseñarla. `auto_registration_allowed` no se toca: anotar es siempre a
    mano.
- **Lo que se guarda**: en la comida, una copia (`catalog.snapshot`): `n`, `g` y `b` como siempre (con `null` sin dato), y
  `u` ('ml'), `src` ('off'), `c` y `sc` (los códigos), `q` (calidad), `ns`, `mi` (azúcares, saturadas, vitaminas y minerales),
  `rv` (versión de los datos), `fp` (la huella) y `at`. En la cuenta, `S.foodLib`, con el resto de sus datos privados (la
  parte core: en el móvil y en Firestore, `users/{uid}/data/core`, que solo su cuenta lee y escribe; las reglas no cambian),
  nunca en Supabase: la confirmación de cada código (`u`, `ok`, `rv`, `fp`, `at`; hasta 300), los elegidos hace poco (30,
  con `v`: por dónde se abren otra vez) y los valores que ha corregido el usuario (`x`; hasta 300 códigos). Lo anotado con alguno
  corregido lleva `fx`: cuáles. No va a los habituales: perderían la unidad y el «sin dato».
- **Cuánto ocupa** (medido el 02-12-2026 con `catalog.snapshot` y `catalog.confirmation`):
  - Una confirmación, 86 caracteres con un código de 14 cifras: las 300, unos 26 KB; con los 30 elegidos hace poco, unos
    29 KB (47 KB si todos los códigos tuvieran 64 cifras). Van en la parte core, que la app no sube si pasa de 900.000
    caracteres. Por encima de 300 se quitan las más antiguas por su `at` (no por el orden de las claves: un código de 8 cifras
    sin ceros delante es una clave numérica, y JavaScript las pone siempre primero).
  - Un alimento anotado desde la Librería, unos 218 caracteres (uno de la lista de siempre, unos 55); con todas sus vitaminas
    y minerales, hasta 1.154. Las comidas van en una parte por mes (`meals/{año-mes}`), con el mismo tope: un mes con 30
    alimentos al día son unos 203 KB.
  - Anotar un alimento de la Librería toca la parte del mes y la core (los elegidos hace poco), las mismas dos que al anotar
    uno de la lista (que apunta los habituales): no hay más escrituras en Firestore que antes.
- **Entre dos móviles**: `S.foodLib` va entero en la parte core, que se une clave a clave y, si una clave cambió en los dos,
  se queda la más reciente (`cloud/merge`). Si se confirman productos distintos en dos móviles antes de que sincronicen, las
  confirmaciones de uno se pierden (se pide la unidad otra vez); lo anotado no, porque las comidas se unen por día.

### Corregir un valor

Desde el 30-12-2026. Hasta entonces, si se escaneaba un producto que estaba en la Librería pero algún valor no era el de su etiqueta, la app solo dejaba crear otro
alimento, entero y a mano. El propietario pidió poder cambiar el valor que falla.

- **Dónde**: en la ficha, con «Corregir», al lado de los valores, o con «Algún valor de mi etiqueta es distinto: corregirlo», debajo de la comprobación. Vale igual al
  escanear, desde una lista y desde los elegidos hace poco.
- **Cómo**: los ocho valores de una etiqueta se convierten en campos, con lo que ya hay, y se dice si son por 100 g o por 100 ml. Se escribe solo en los que no coinciden; también se puede
  poner uno que faltaba o dejar uno vacío («—», sin dato). Lo que no puede ser se dice y no se guarda, y lo que es raro se pregunta antes
  ([qué se mira](../verificar/README.md#contra-los-valores-irreales-y-contra-el-abuso)). Se dice justo debajo de su campo, y con el teclado abierto se ven los dos: el navegador solo se ocupa
  de que se vea el campo (`showProblem`).
- **Después**: lo corregido sale resaltado, con el valor de la Librería tachado. La etiqueta queda comprobada, porque se acaba de mirar, y se recuerda para ese código:
  la ficha ya no pregunta a qué se refieren sus valores ni si coinciden, y se anota con un toque. La cantidad se calcula y se anota con lo corregido.
- **La próxima vez** ya sale así, y sus kcal, también en las listas. «Volver a los valores de la Librería» lo deshace.
- **Es de cada cuenta, hasta que se verifica.** La Librería no cambia: la app solo la puede leer. Se guarda en `S.foodLib.x`, por código, `{ v: { kcal: [2450, 2150] }, at }`: de cada
  valor, el de la Librería y el de su etiqueta, en las unidades de la API. Vale para ese código físico, como la confirmación de la unidad. A la vez se envía a revisar: cuando la
  administración lo verifica, sale así para todos, y ya no lo puede corregir ningún usuario, solo pedir que se revise otra vez ([nutrition/verificar](../verificar/README.md)).
- **Si la Librería cambia después** uno de esos valores, manda el suyo (`applyFix`): puede que lo hayan arreglado allí. La huella de la ficha también cambia, y la app pide
  comprobarla otra vez. Los demás valores siguen corregidos.
- **Crear a mano** sigue estando: si el código es de otro producto, si no se sabe la referencia, si no está o si está bloqueado (entonces no llega ningún valor que corregir).

Las reglas, sin pantalla, están en `label.js` (`applyFix`, `fixFrom`, `labelProblem`, `labelDoubts`, `energyOdd`; `tests/nutricion_v5.test.mjs`). Todo lo demás lo comprueban `tests/v5_corregir.py` y, con la nube y la administración,
`tests/verificar.py`.

### Valores corregidos

Desde el 30-12-2026, a petición del propietario: que los valores de cada producto sean los de su etiqueta. Los datos de la Librería los copia de los envases la gente que colabora en Open Food
Facts, y algunos llegan mal: los kJ en el sitio de las kcal, un cero de menos o una coma corrida. La app hace dos cosas.

- **Avisa si no cuadran.** Las kcal de una etiqueta salen de lo demás: 9 por gramo de grasa, 4 de hidratos y de proteínas, y 2 de fibra. Si las de la ficha se apartan en más de 25 kcal y de
  un quinto, dice las que saldrían, pone la etiqueta «Revisar con la etiqueta» y manda comparar (`label.energyOdd`). No avisa de lo que tiene su explicación: el alcohol de una bebida, la
  fibra que la ficha no dice y los edulcorantes, que van con los hidratos y dan menos. Tampoco si el usuario ya la ha corregido, si se ha revisado y estaba bien (`fix` 6) o si está
  [verificada](../verificar/README.md).
- **Dice cuáles ha corregido ya la Librería.** Una ficha corregida llega con tres campos más y los valores nuevos en su sitio: `fix` (por qué), `fix_at` (cuándo) y `fix_src` (la página de la que
  salen, si es de una web). Debajo de sus valores se lee «Valores de la web …, comprobados el …» o «Valores corregidos por StrataFit el …: en la Librería había un error»
  (`fix.fixNote`). Sin esos campos, la ficha es la de siempre. La tabla de abajo dice qué es cada `fix`.

| `fix` | Por qué se sabe |
|---|---|
| 1 | Es el mismo producto de la tienda (los códigos de lo que se pesa llevan el peso o el precio: cada envase tiene el suyo), y sus otras fichas dicen lo mismo entre ellas |
| 2 | La misma etiqueta está en otra ficha, y allí cuadra: el mismo nombre, las mismas kcal (o sus kJ) y, de los demás valores, tres o más iguales o con la coma corrida. Se copia de ella |
| 3 | Las kcal eran los kJ: divididas entre 4,184, son las que salen de sus datos |
| 4 | Un error al copiar la etiqueta, que los demás valores delatan: una coma corrida, una cifra de más, un valor convertido dos veces, dos filas cambiadas (las proteínas y la sal, sobre todo) o todo dividido entre la ración. También un valor que falta, o que no puede ser, y que sale de los demás: casi siempre las kcal, y a veces las proteínas. Y una sal imposible, más de cinco veces lo que suele llevar ese alimento, se queda sin dato |
| 5 | Los valores de la web de la marca o de la tienda (`fix_src`). Las del 30-12-2026 son de Dia, Eroski, Carrefour y El Corte Inglés |
| 6 | Se ha revisado y estaba bien (dulces sin azúcar, edulcorantes puros, vinagre): los valores no cambian, no se dice nada y no se avisa de sus kcal |
| 7 | Los que publica otra web, como los comparadores de la OCU, si la tienda no da la tabla en texto (`fix_src`) |
| 8 | Ponía cero en todo y no puede ser (un pan, un queso, un licor): esos ceros eran «sin dato». Llega sin ningún valor |
| 9 | Lo mismo, en un alimento que la app ya tiene en su propia base (`data/foods`): la fruta, la verdura, los huevos, la carne y el pescado frescos, el arroz, la miel o el vino. Llega con los de esa base, que son los de referencia |

- **Si no hay ningún valor** (8), la ficha lo dice («Sin valores») y solo deja ponerlos: son los campos de [arriba](#corregir-un-valor), vacíos, y al guardarlos la ficha es como las demás
  (`label.noValues`). Con los de referencia (9) se puede anotar, pero la ficha avisa de que no son los de su etiqueta (`detail.valuesNotice`).
- **Lo que no se puede demostrar, no se corrige**: se queda con su aviso, y el usuario lo cambia con su etiqueta delante ([arriba](#corregir-un-valor)). Y si un valor se ha sacado de los demás y
  queda alguna duda, la ficha llega corregida pero sigue pidiendo compararla con la etiqueta (`quality_status`: `review`).
- **Manda, por este orden**: lo verificado por la administración, lo que ha corregido el usuario, lo corregido en la Librería y lo que venía de Open Food Facts. Lo que el usuario corrigió antes que
  la Librería sigue lo de [arriba](#corregir-un-valor): el valor que ella cambia es ya el suyo. Y si después llegan otros datos de ese producto, la corrección deja de aplicarse sola.
- Los nombres, los códigos y las categorías no cambian. Lo ya anotado, tampoco. Si una ficha corregida se había confirmado antes, se pide comprobarla otra vez, porque su huella es otra.

Lo prueban `tests/nutricion_v5.test.mjs` y `tests/v5_corregir.py`.

### Que el proyecto no se pare

Supabase pone en pausa los proyectos gratuitos que pasan una semana con muy pocas consultas, y en pausa la Librería no funciona (la app
dice «La Librería no está disponible ahora mismo»). Los datos no se pierden: se reactiva en su panel, con «Resume project», y antes
avisa por correo ([sus condiciones](https://supabase.com/docs/guides/platform/free-project-pausing)).

Para que no pase, desde el 22-12-2026 un flujo de GitHub Actions, **Supabase activo** (`.github/workflows/supabase-activo.yml`,
`tools/supabase_activo.mjs`), hace cada día una llamada mínima a cada función de la API, con la clave publicable y sin sesión. Cada una
llega a la base de datos y vuelve rechazada por `require_firebase`: no lee ni escribe nada, no gasta el cupo de nadie y no necesita
secretos. Si el proyecto está en pausa, si la API no contesta o si alguna función contestara sin sesión, el flujo termina con error y
GitHub avisa por correo. También se lanza a mano (Actions → Supabase activo → *Run workflow*).

- Supabase no dice cuántas consultas bastan («unas pocas al día suele bastar»): el riesgo baja mucho, no desaparece. Si aun así
  llega su aviso, basta con abrir el proyecto en su panel.
- Si el repositorio pasa 60 días sin cambios, GitHub para las tareas con fecha y avisa por correo: se reactiva con un botón en Actions.
- Para quitarlo: borrar esos dos archivos, `tests/supabase_activo.test.mjs` y su línea en `tests/run.sh`.

## La plantilla única

Desde el 11-12-2026 (decisión del propietario, la 28 del informe), solo en la versión de pruebas. La app publicada sigue con
sus dos plantillas, una por tipo de día (`nutrition/templates`): la que se aplica y la que se guarda dependen de si ese día es
de entreno o de descanso según la rutina.

- **La tarjeta «Plantilla»** (`templateCardV5`): los dos botones de siempre, «Aplicar plantilla» y «Guardar día como
  plantilla», con su ayuda (que ya no habla del tipo de día), y debajo lo que hay guardado («Plantilla guardada · N kcal») o
  que todavía no hay. La tarjeta de siempre sigue en la página, porque la pinta `nutrition/home`, pero no se enseña
  (`nutricion5.css`). Las acciones son las de siempre (`A.templateApply` y `A.templateSave`), que `template.js` sustituye.
- **Dónde se guarda**: en `S.dayTemplate`, con la cuenta (en el núcleo). Es una clave propia, que la app publicada no conoce:
  la conserva tal cual (`core/schema`), no la usa y no la cuenta en sus copias de seguridad (que sí la llevan). Entre dos
  dispositivos se une aparte de las plantillas de siempre (`cloud/merge`, clave a clave): guardar la única en uno no pisa la
  de entreno o la de descanso guardada en otro con la app publicada.
- **Las plantillas de siempre no se tocan** (`S.mealTemplates`: `t`, la de los días de entreno; `r`, la de los de descanso):
  ni se cambian ni se borran, y la app publicada las sigue usando. Mientras no hay una única guardada:
  - con una sola de antes (o dos iguales), esa hace de plantilla, tal cual está;
  - con dos distintas, la app no elige por nadie: la tarjeta lo explica y pregunta cuál se queda («La de entreno · N kcal» o
    «La de descanso · N kcal»). Hasta entonces «Aplicar plantilla» no aplica nada. Elegir una la copia a la única, y se puede
    deshacer.
- **Guardar** escribe como única las comidas del día que tienen algo (una copia). Si había plantilla, la sustituye y se puede
  deshacer (vuelve a lo que había). Un día vacío no se guarda.
- **Aplicar** rellena solo las comidas vacías del día, con copias, y antes pasa por la comprobación de la Librería
  ([Lo bloqueado](#lo-bloqueado-en-la-librería)): con algo bloqueado no se copia nada; sin poder comprobarlo, se copia y se
  apunta para después.

Para llevarla a la app publicada (con autorización): pasar esto a `nutrition/templates` (la tarjeta en su sitio de siempre,
debajo de «Agua»), añadir `dayTemplate` a la tabla de `core/schema` (con su mismo nombre, para no migrar nada), contar la
única en la copia de seguridad (`system/backup`) y decidir qué se hace con las dos de antes.

## Lo bloqueado en la Librería

Un producto en `hold` no se anota nunca desde la Librería: sus datos tienen problemas o no está claro que sea un alimento
([abajo](#solo-comida-bebida-y-suplementos)). El servidor no manda su ficha (`get_food_v1` y `lookup_food_v1` contestan `hold` con el
código y nada más) y las listas no lo traen.

- **La ficha**: «No se puede anotar desde la Librería», con el código y el motivo en general, y «Crear a mano en "Nuevo"»,
  que abre el formulario vacío: no copia nada de la ficha (no ha llegado). Si el producto pasa a `hold` con su ficha ya abierta
  y su unidad confirmada, al anotar se pide otra vez, llega sin datos y no se anota.
- **Lo ya anotado** (`reuse.js`): un producto anotado antes de que lo bloquearan sigue en su día, y la app lo copiaba tal
  cual con «Repetir comida de ayer», «Aplicar plantilla» y «Añadir plato». Ahora, antes de copiar, se pregunta al servidor
  por todos los productos de la Librería que van en la copia en una sola llamada (`lookup_foods_v1`, sin caché; 30 productos
  distintos como mucho; antes, una `get_food_v1` por producto). Si alguno está en `hold`, no se copia nada y se dice cuál; si
  no, lo copiado lleva el nombre y la marca de ahora.
- **Sin poder comprobarlo** (decisión 7, desde el 04-12-2026): sin conexión, con el límite de consultas o el cupo del día, o
  sin respuesta de la Librería, se copia igual y se apunta para comprobarlo después (`S.foodLib.p`, con la cuenta: el día al
  que se copió, los códigos y sus nombres). Se comprueba al volver la conexión, al volver a la app y al enseñarse Nutrición,
  una vez por minuto como mucho. Si todo está bien, se olvida; si algo está bloqueado, Nutrición lo dice en ese día, con
  «Quitar de este día» (quita de ese día lo anotado de la Librería con esos códigos, y se puede deshacer) y «Dejarlo».
  Mientras no se ha comprobado, Nutrición también lo dice. Lo apuntado dura 30 días como mucho.
- **Lo que lleva código de barras**: lo buscado en internet en Open Food Facts y lo de «Mis alimentos» que guarda su
  código se miran en la Librería antes de añadirlos (`lookup_food_v1`, sin caché, con el código tal cual). En `hold`, no se
  añaden (ni pasan a «Mis alimentos»); si están en la Librería, se abre su ficha para anotarlos desde allí; si la Librería no
  los tiene, se añaden con su texto limpio ([más abajo](#los-códigos-de-fuera)). Si no se pueden mirar (sin conexión, por
  ejemplo), no se añaden y se pide repetirlo: esto no lo cambió la decisión 7, que es de las copias.
- **El buscador de Open Food Facts** (el de antes; decisión 8, del 04-12-2026): sigue en V5 como respaldo, para lo que no
  está en la Librería («¿No está? Búscalo en internet, en Open Food Facts»). Pregunta a Open Food Facts desde el móvil, por eso
  la política de privacidad tiene que decirlo. Desde el 06-12-2026, en V5 va por `off.js`: sus resultados se miran en la
  Librería y sus textos se limpian ([más abajo](#los-códigos-de-fuera)).
- **Lo que no se puede comprobar**: lo creado a mano y los habituales de antes del 07-12-2026 no llevan código (no se les pone
  uno por su nombre). Desde el 07-12-2026, lo anotado de Open Food Facts que no estaba en la Librería lleva su código tal cual
  llegó (`src: 'offx'`, `c`) y el habitual que deja, también (`e`): el habitual se mira en la Librería antes de añadirlo (si está
  en `hold` o no se puede mirar, no se añade), y las copias lo comprueban con lo de la Librería.
- **Sin sesión, o con la sesión caducada** (`sessionOk`, en `request.js`, desde el 07-12-2026; antes, sin sesión todo seguía como siempre,
  sin comprobar): no sale ninguna petición y no se puede comprobar nada. Un producto o un habitual con código no se añaden y se
  ofrece volver a entrar («Tu sesión ha caducado», con «Entrar»); una copia se hace y se apunta para comprobarla al volver a
  entrar, y Nutrición lo dice con «Volver a entrar»; el buscador de Open Food Facts y la Librería lo dicen y ofrecen volver a
  entrar. Sin conexión, un producto o un habitual con código tampoco se añaden (registrarlos sin conexión queda para más
  adelante).
- **Los nombres de las copias**: lo copiado que no es de la Librería comprobada en ese momento (lo de antes, lo de Open Food
  Facts, lo apuntado para comprobar después) se queda con su nombre sin lo que es claramente un dato de contacto o personal
  (`catalog.screenText`; sin un nombre que valga, «Alimento sin nombre»). Solo la copia y solo el nombre: el original, las
  cantidades y los valores no cambian.

### Solo comida, bebida y suplementos

Desde el 31-12-2026, a petición del propietario, en la Librería no debe haber nada más. Open Food Facts la escribe la gente, y entre sus productos se cuelan pienso, medicamentos, tabaco,
cuadernos, juguetes o detergentes, que alguien escaneó para probar o por broma. Se repasó entera y quedó así:

| Qué es | Qué se hace | Cuántas |
|---|---|---|
| Está claro que no es comida, bebida ni suplemento | Se borra del servidor | 680 |
| El nombre no es de comida, pero los valores sí lo parecen, o no se sabe qué es | `hold` | 269 |
| Una prueba de otra app («YUKA TEST»…) o una ficha sin un nombre que diga qué es | `hold` | 212 |
| Comida registrada con el código de barras de un libro | `hold`, desde el 05-12-2026 | 321 |

- **Está claro** si el nombre, con su marca, es de algo que no se come y, además, lo confirma otra cosa: los valores no son los de una comida (todo a cero, todo igual, unas kcal que no salen de lo
  demás) o el código de barras es de quien no vende comida (una marca de juguetes, de papelería o de detergente, los medicamentos, el ISBN de un libro). La comida para animales lleva sus valores de
  verdad: ahí basta con que el nombre o la marca lo digan. Siete que al principio solo se ocultaron (pañales, papel higiénico, film de cocina…) se borraron
  después, por decisión del propietario (31-12-2026).
- **Se quedan** los caramelos y los chocolates con nombre de otra cosa (Monopoly, Pokémon, lápices), y las vitaminas, la melatonina, la fibra o las sales de rehidratación aunque se vendan en la
  farmacia: son comida o suplementos.
- **Lo borrado** no sale al buscar y, al escanearlo, la app dice que no está en la Librería. Lo que cada uno tuviera anotado no cambia.
- **La búsqueda de respaldo**, en internet, no pasa por aquí: lo que la Librería no tiene se enseña como llega de Open Food Facts. No se guarda una lista de lo borrado para taparlo ahí, por
  decisión del propietario (31-12-2026).
- **Cómo se busca**, porque habrá que repetirlo si algún día se vuelve a importar el catálogo. Siempre se lee cada ficha antes de tocarla, con sus tres nombres (`name`, `name_es` y `name_en`): unas
  «Sacs congélation» llevaban en español «Champiñón entero al natural», y eran los champiñones.
  1. Los nombres con palabras de cosas que no se comen (unas mil, en los idiomas que más salen: jabón, *Zahnpasta*, *cahier*, *battery*).
  2. Los demás productos de los fabricantes que no venden comida, por el principio de su código de barras.
  3. Las fichas con todo a cero, con valores de relleno (1, 1, 1 y 1) o que no cuadran, si ninguna palabra de su nombre es de comida.

## Los códigos de fuera

Desde el 06-12-2026 (y con el cambio del servidor que lo acompaña, que se aplica en Supabase aparte):

- **El código tal como llega**: lo que trae un código de fuera (un resultado de Open Food Facts, lo de «Mis alimentos» con
  código, lo copiado) se comprueba en la Librería con su código tal cual (`catalog.offCode`: de 1 a 64 cifras, con sus ceros,
  sin recortarlo; el buscador de siempre lo recorta a 14). El catálogo guarda los EAN-8, UPC-A y EAN-13 válidos con 14 cifras,
  y tal cual los que no pasan la cifra de control (de 8 y de 13 cifras) y los de más de 14.
- **Sus variantes, en el servidor** (`lookup_food_v1` y `lookup_foods_v1`): el código tal cual; el mismo número con otros ceros
  delante, hasta 14 cifras; si no es un GTIN válido y con 8 cifras es un UPC-E válido, su UPC-A (unas 8 cifras que no pasan la
  cifra de control de un EAN-8 solo pueden ser un UPC-E); y si es un UPC-A que se puede comprimir, su UPC-E. Todas con los
  alias de siempre y con las claves de las tablas (sin recorrerlas). Si alguna variante está bloqueada, contesta `hold`; si no,
  la más fiel (la exacta, luego la de 14 cifras, luego las demás). Los códigos guardados no cambian.
- **Varios a la vez** (`lookup_foods_v1`, `api.lookupFoods`): hasta 30 códigos en una llamada, que cuenta una consulta por cada
  10 en los límites del servidor y en el propio. Lo que es cada uno: su fila de la Librería (nombre, marca, kcal, Nutri-Score),
  `hold` sin nada más, `not_found` o `invalid`. Lo usan el buscador de Open Food Facts (para enseñar; lo comprobado se recuerda
  10 minutos), las copias y lo copiado sin comprobar (sin caché: una llamada en vez de una por producto) y los elegidos hace
  poco.
- **La versión del catálogo** (`catalog_rev`, en `get_food_v1`, `lookup_food_v1` y `lookup_foods_v1`): sube cada vez que
  cambian nombres, marcas o estados de la Librería. En la página nunca baja (desde el 07-12-2026): una respuesta con una más
  vieja que la ya vista, o una lista (que no trae la suya) que salió antes de que llegara una más nueva, no se guarda, no se
  enseña y no sirve para anotar; se pide otra vez, una sola, y si vuelve a pasar se dice «La Librería se acaba de actualizar».
  Cada cosa guardada lleva la versión con la que llegó. Cuando una respuesta trae una más alta que la vista en la página, las
  listas, las fichas y lo comprobado de antes se olvidan; y los elegidos hace poco (`S.foodLib.h`) se ponen al día una vez por
  versión y cuenta (`S.foodLib.r`): con el nombre y la marca de ahora, y fuera los que ahora están bloqueados (es un atajo; lo
  anotado no se toca). Mientras el servidor no dé la versión (antes de aplicar su SQL) o no conteste, se intenta como mucho
  una vez cada 10 minutos, no en cada repintado.
- **El buscador de Open Food Facts** (`off.js`, solo en la versión de pruebas; el de la app publicada no cambia): pide lo mismo
  que el de siempre, y comprueba todos los resultados con código en una llamada. Lo bloqueado no se enseña (se dice cuántos). Lo
  que está en la Librería se enseña una vez, con su nombre y su marca de allí (sin marca si allí no la tiene: no se toma la de
  Open Food Facts) y la etiqueta «Librería», y al tocarlo se abre su ficha, con su referencia, su comprobación y su estado de
  calidad. Lo que no está, con su texto sin lo que es claramente un dato de contacto o personal (`catalog.screenText`: correos,
  también escritos con [at] o «arroba»; webs con http o www y perfiles de redes; teléfonos de 9 cifras o más, también con la O
  en lugar de un cero o escritos con palabras; @usuarios; IBAN, DNI y NIE solo si cuadra su control; un pasaporte; una dirección
  postal completa, y las etiquetas que se quedan sin su dato). No se toman por teléfono un código de producto válido, un número
  tras «lote» o «ref.» ni una cantidad con su unidad. Lo dudoso (un dominio suelto como «marca.com», algo que parece una
  dirección, una @marca al principio) se deja, porque puede ser el nombre comercial. Los mismos criterios se aplican al importar
  el catálogo (07-12-2026). Sin un nombre que valga, se dice y se ofrece «Nuevo», vacío. Si la Librería no contesta, el texto limpio y el
  aviso de que no se ha podido comprobar.
- **Al añadir algo con código** (`reuse.js`): se mira otra vez sin caché por su código tal cual. Bloqueado: no se añade (sin
  repetir su nombre). En la Librería: se abre su ficha para anotarlo desde allí. No está: se añade con el texto limpio (una
  copia: lo guardado en «Mis alimentos» no se toca). Si no se puede mirar, no se añade y se pide repetirlo.
- **Las copias** (comida de ayer, plantillas, platos): lo copiado de la Librería lleva el nombre y la marca de ahora; lo
  guardado en el día de origen, la plantilla o el plato no cambia.

## UPC-E y los códigos de 8 cifras

Un UPC-E son 8 cifras: el sistema (0 o 1), seis cifras y la de control, que es la del UPC-A de 12 cifras del que sale
(`catalog.upcA` lo recompone con la regla de GS1 y comprueba esa cifra). En el catálogo (02-12-2026):

- 84.540 fichas tienen 8 cifras y todas pasan la cifra de control de un EAN-8; 15.946 son además un UPC-E válido. Por las
  cifras solas no se sabe qué son.
- De las 381.396 fichas con un UPC-A de los sistemas 0 y 1, 4.110 admiten UPC-E, y 3.997 no tienen además una ficha con
  sus 8 cifras: un envase que lleve su UPC-E solo se encuentra recomponiendo el UPC-A.

Por eso:

- si la cámara dice que ha leído un UPC-E (`BarcodeDetector`), se busca su UPC-A y, si no está, sus 8 cifras;
- 8 cifras escritas (o leídas sin formato) se buscan como están y, si no están y son un UPC-E válido, por su UPC-A;
- la ficha se abre con el código que se encontró, y con ese se vuelve a pedir antes de anotar.

**El lector de la cámara**: con `BarcodeDetector` (Chrome en Android) lee EAN-13, EAN-8, UPC-A y UPC-E. Sin él (Safari en el
iPhone), el lector propio de la app (`extras/foods-online`) solo lee EAN-13 (y UPC-A, que es un EAN-13 con un 0 delante): un
EAN-8 o un UPC-E hay que escribirlos. En el catálogo, 8.261 de las 247.022 fichas del mercado español tienen 8 cifras (sobre
todo, marcas de Lidl y de Aldi). Ampliar el lector propio cambia un módulo de la app publicada: queda propuesto.

## Fluidez

Revisión del 09-12-2026. Medido con Chromium y la CPU frenada ×4 (como un móvil medio), a 390 px, antes y después, las dos
versiones alternadas en la misma máquina (cuatro pasadas de nueve medidas; de una a otra las cifras bailan un 20 %):

| Qué | Antes | Después |
| --- | --- | --- |
| Abrir la hoja (Alimentos) | unos 240 ms | unos 70 ms |
| Pintar la lista de Alimentos (495 filas) | unos 175 ms | unos 60 ms |
| Volver a la pestaña Alimentos | unos 150 ms | unos 70 ms |
| Cambiar la comida de destino (en Alimentos) | unos 150 ms | 3 ms |
| «Ver más» en una categoría (de 20 a 200 filas) | de 25 a 155 ms por toque, más cuanto más larga la lista, con tareas largas de hasta 340 ms | menos de 10 ms (el primero, unos 50), sin más tareas largas |
| Elegir la referencia o marcar la comprobación en una ficha | la ficha volvía arriba | se queda donde estaba |

- **La lista de Alimentos, por tramos** (`sheet.js`). La pinta lo de siempre (`nutrition/add`, `foodList`: sus casi 500
  filas de una vez), y casi todo lo que tardaba era medirlas y colocarlas. Aquí, tras cada pintado (`U.foodSearch`,
  `A.foodGroup` y `A.ownFoodDelete`, envueltas: fuera de esta hoja hacen lo de siempre), se dejan a la vista las 60 primeras (o
  las que llenen dos pantallas) y las demás se quedan en la página con `hidden`: se buscan y se cuentan igual, pero no se
  miden. Al acercarse al final de lo que se ve (a menos de dos pantallas) o al llegar con el foco a su última fila, 60 más. Al
  volver de la ficha de un alimento se enseñan las que había (`st.rows`), para que la lista quede donde estaba.
- **La comida de destino**: en Alimentos, de ella solo dependen los habituales y «Repetir comida de ayer», que van en su
  hueco (`#n5hab`): al cambiarla se pintan ellos, y la lista, lo buscado y por dónde va no se tocan.
- **«Ver más»** (`library.js`, `runBrowse`): el pie de la lista de una categoría va en su hueco (`#n5more`). Al pedir otra
  página cambia él y las filas nuevas se añaden al final (`appendRows`), sin volver a pintar las que ya estaban (antes se
  pintaba la lista entera dos veces por toque). Mientras carga, el pie es el mismo botón, apagado y sin acción («Cargando
  más…»): antes era una nota, que mide menos, y con la lista al final lo que se ve daba un salto (en Safari y Firefox se
  quedaba movido). Si cambia el aviso de «sin conexión», o la lista que hay no es la esperada, se pinta entera, como antes. Si
  la página falla, el foco pasa a «Reintentar».
- **Buscar**: «Buscando…» se pinta una vez, no a cada letra ni otra vez al salir la consulta (y el lector de pantalla no lo
  repite). Si se escribe otro texto con una búsqueda en marcha, lo que llega de ella ya no se pinta (antes se veía un momento,
  entre dos «Buscando…»); no se cancela hasta que sale la siguiente, así que si llega antes queda en la caché.
- **Los elegidos hace poco**, al ponerse al día (`freshHistory`): van en su hueco (`#n5hist`) y se pintan solo ellos (antes,
  la hoja entera, que volvía arriba y rehacía el buscador). El foco, si estaba en uno, pasa al que ocupa su sitio.
- **La ficha**: `ui.paint(true)` vuelve a pintarla sin moverla (elegir la referencia, marcar la comprobación, que ahora
  conserva el foco, y los avisos de «Añadir», que además se llevan a la vista: `paintNote`). Lo mismo al borrar un plato
  guardado o deshacerlo.
- **Por dentro**: los números se formatean con un `Intl.NumberFormat` por tope de decimales, creado una vez (`state.fmtNum`;
  antes, `toLocaleString` creaba uno en cada número); las 16 tarjetas se montan una vez (`categoryCards`: llevan sus iconos
  dentro del HTML); `mealOptions` solo cuenta los alimentos de cada comida si se le pide; y las 28 vitaminas y minerales
  juntas son una constante (`catalog.MICROS`).
- **Lo que no se ha tocado**: las llamadas a Supabase (la caché, el límite y el despertar), las reglas de `catalog.js`, el escáner, el botón
  + y las filas de la pestaña: medidos (la pestaña de Nutrición con 30 alimentos se pinta en unos 10 ms; la Librería, en unos
  15 ms; los platos, en menos de 10 ms) y sin nada que ganar. Lo que queda de la lista de Alimentos (unos 60 ms) es, sobre
  todo, montar el HTML de las 495 filas, que es de `nutrition/add` (la app publicada): se puede acortar allí cuando V5 pase a
  la app.
- En Chromium, si una lista se acorta (al buscar) y vuelve a crecer (al borrar lo buscado), el navegador la lleva otra vez a
  donde estaba; con los tramos llega igual, enseñando los que hagan falta.

## Decisiones que revisar

- **La comida que se propone** al abrir la hoja desde el +: la de lo último añadido desde la hoja si fue hace menos de 30
  minutos en ese día; si no, la primera vacía; si ninguna lo está, la última. Se ve y se cambia en «Añadir a», y cada «Añadir»
  dice a cuál va.
- **Los nombres en inglés de las categorías** son los del anexo 9A («Meat & poultry», «Ready meals»…), aunque los grupos de
  Alimentos digan «Fish and seafood» o «Prepared dishes»: por eso van con `trAs('categoría', …)`.
- **«Indicios de referencia en g/ml»**: se dice la unidad a la que apuntan (g o ml), no las dos.
- **La búsqueda sin más páginas**: si llegan 20 (antes 30; desde el 05-12-2026), se dice que son las primeras y que se afine la
  búsqueda (la v2 no las tiene).
- **La ficha de un producto de la Librería** es propia, no la de los alimentos de la lista: necesita la referencia, la
  comprobación de la etiqueta y el «sin dato», que la de siempre no tiene.
- **Los totales** cuentan como 0 lo que no tiene dato (como siempre, `core/calc`): Nutrición lo avisa; el Dashboard, todavía no.
- **Las confirmaciones entre dos móviles**: unirlas código a código (en vez de quedarse con las del más reciente) pide tocar
  `cloud/merge`, que es de la app publicada.
- **EAN-8 y UPC-E con la cámara del iPhone**: pide ampliar el lector propio (`extras/foods-online`), de la app publicada.
- **Lo que ocupa cada alimento anotado** desde la Librería (unas cuatro veces más que uno de la lista): se puede guardar más
  corto (`mi`, `rv`, `fp`) si el espacio en Firestore lo pidiera.
- **Dónde queda la tarjeta «Plantilla»**: encima de «Agua», y la de siempre iba debajo. Sale por el enganche `afterTotals`, que
  está antes del agua; ponerla debajo pide tocar `nutrition/home`, que es de la app publicada.
- **Las dos plantillas de antes** (entreno y descanso) siguen en la cuenta aunque se haya elegido una: borrarlas, o no, es una
  decisión para cuando la plantilla única llegue a la app publicada.

## Pruebas

- `tests/nutricion_v5.test.mjs` (sin navegador): las reglas del paso 9 y del anexo 9A en `catalog.js`, y el UPC-A de un
  UPC-E (seis casos de GS1 y lo que no lo es).
- `tests/nutricion_v5.py` (con navegador, un Supabase y un Firebase de prueba): todo lo de arriba, en inglés, a 320 y 820 px,
  y que la app publicada no lleva nada; lo bloqueado (la ficha, el formulario vacío, las tres copias y «Mis alimentos» con su
  código); lo copiado sin poder comprobarlo (sin respuesta, sin conexión y con el cupo del día: se copia, se apunta y al volver
  la conexión se comprueba; «Quitar de este día», con deshacer, y «Dejarlo»); el cupo del día en la Librería; el UPC-E escrito
  y leído por una cámara de prueba, y las 300 confirmaciones. Las dos, en
  `tests/run.sh`.
- `tests/v5_codigos.test.mjs` y `tests/v5_codigos.py`: los códigos de fuera, los textos de fuera (también los filtros del
  07-12-2026), la versión del catálogo (que nunca baja, y la ventana de 2 minutos), los habituales con código, los nombres de
  las copias y la sesión caducada.
- `tests/v5_fluidez.py`: lo de [Fluidez](#fluidez) (los tramos de la lista, la comida de destino, «Ver más», la búsqueda en
  marcha, los elegidos hace poco y la ficha que no vuelve arriba) y lo retirado solo en la versión de pruebas
  ([pruebas/README.md](../../../../pruebas/README.md#lo-que-se-hace-solo-con-estilos)), con la app publicada igual.
- `tests/v5_plantilla.py`: [la plantilla única](#la-plantilla-única) (la tarjeta, guardar, aplicar, deshacer, las plantillas de
  antes y la elección entre dos, la comprobación en la Librería y el inglés), y que la app publicada sigue con las suyas y
  conserva la única sin usarla ni contarla.

## Cómo quitarla

Quitar primero [los productos verificados](../verificar/README.md#cómo-volver-atrás), que dependen de ella. Después, borrar `src/js/nutrition/v5/`, `pruebas/nutricion.js`, `src/css/pruebas/nutricion5.css`, `src/img/nutrition/`,
`src/js/i18n/en-nutricion5.js` y sus pruebas (y sus líneas de `tests/run.sh`), y quitar los enganches (`NUTRI_HOOKS`,
`ADD_HOOKS`, `scanCamera`) si no se van a usar. `node tools/i18n.js --prune` quita lo que sobre del diccionario. Lo que V5
guardó en cada cuenta (`foodLib` y `dayTemplate`) se queda ahí sin que nada lo use, y sus tipos, en `src/types/state.d.ts`.
