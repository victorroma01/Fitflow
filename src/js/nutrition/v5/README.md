# Nutrición V5 (versión de pruebas)

El rediseño aprobado de Nutrición (paquete `StrataFit_Integracion_Nutricion_V5`) con la **Librería** de alimentos de Supabase
(especificación técnica del paso 9), pedido por el propietario el 29-11-2026, y desde el 30-11-2026 con la **API v2** (anexo
9A.8–9A.12: las 16 categorías reales, kcal y Nutri-Score en las listas, la ficha exacta y los gramos y mililitros). Solo está
en la **versión de pruebas**
(`/pruebas/` de la web): la importa `pruebas/nutricion.js`, y `python3 build.py --pruebas` la compila en el archivo único de
esa versión. La app publicada no lleva nada de esto: solo unos enganches vacíos (más abajo) que no cambian lo que pinta.

## Qué ve el usuario de la versión de pruebas

- **El botón +** (`fab.js`): un círculo blanco de 44 px con un + negro, centrado encima de la barra de pestañas, solo en
  Nutrición (no durante un entreno, en Overview ni mientras se escribe en un campo de la pestaña). Al tocarlo, sus tres acciones
  salen en abanico desde el centro, en (−73, −45), (0, −80) y (73, −45) px: **Añadir**, **Guardar plato** y **Escanear**, con
  el fondo un poco oscurecido; el + gira −45° y se vuelve rojo (#ED303C). Animación de 360 ms con la curva del diseño y 20, 70
  y 120 ms de retraso; el color, 280 ms. Se cierra con la X, tocando fuera, al elegir una acción, con «atrás» y con Escape; sin
  animaciones si el usuario las ha quitado (Ajustes) o lo pide su sistema. El menú abierto va en la capa de los avisos (`#dg`):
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
    lleva) se pinta en esta hoja; «Añadir» es el de siempre (también lo pone en los habituales) y dice a qué comida ha ido.
  - **Librería** (`library.js`): el buscador del catálogo de Supabase, las 16 categorías reales con las tarjetas de
    `categorias.json` (en su orden, con sus iconos: `src/img/nutrition`), cada una con su lista por páginas, los elegidos hace
    poco y la ficha de cada producto, con la atribución de Open Food Facts (ODbL 1.0).
  - **Nuevo**: el formulario de siempre (nombre y, por 100 g, kcal, hidratos, proteínas, grasas, fibra y sal), que ahora dice
    qué falta o qué no vale; lo que se deja vacío cuenta como 0, como antes. Se guarda en «Mis alimentos».
  - **Platos guardados** (`dishes.js`): cada plato con sus kcal, cuántos alimentos, cuáles (con su cantidad) y sus macros;
    «Añadir plato» (el de siempre) y borrar, que pregunta antes y se puede deshacer. «Guardar un plato» (y la acción del centro
    del menú +) elige una comida de ese día con alimentos, enseña lo que lleva, propone su nombre y guarda con lo de siempre.
- **Escanear** (`scan.js`): la cámara y el lector de siempre (`extras/foods-online`, `scanCamera`), y el código, leído o
  escrito, se busca en la Librería con `lookup_food_v1` (que resuelve los códigos alternativos). Sin cámara o sin permiso, lo dice el lector de
  siempre y queda el código escrito.
- **En la pestaña** (`rows.js`): lo anotado desde la Librería en ml lleva «ml» junto a su cantidad, lo que no tiene dato sale
  con «—» y, si a algo del día le faltan kcal, hidratos, proteínas o grasas, bajo el resumen se avisa de que los totales están
  incompletos.

## Módulos

| Módulo | Qué hace |
| --- | --- |
| `index.js` | La entrada: pone los enganches de `nutrition/home` y carga el resto. |
| `state.js` | Lo que recuerda la hoja, la comida de destino (y la que se propone), lo guardado de la Librería (`S.foodLib`), formatos e iconos. |
| `sheet.js` | La hoja: cabecera, pestañas, Alimentos, Nuevo, la ficha de un alimento de la lista y cómo se pinta. |
| `library.js` | La Librería: buscador, categorías (su lista por páginas), resultados, ficha de un producto y anotarlo. |
| `api.js` | Las llamadas a Supabase (las cuatro funciones de la v2), sus errores, el límite propio y la caché. |
| `catalog.js` | Lo puro: qué devuelve la API (comprobado campo a campo), el cursor, la huella de una ficha, los nutrientes y cuándo se puede anotar. |
| `categories.js` | Las 16 tarjetas, su categoría real (1–16) y su nombre en cada idioma. |
| `dishes.js` | Platos guardados y «Guardar plato». |
| `scan.js` | El escáner. |
| `fab.js` | El botón + y su menú. |
| `rows.js` | Lo que cambia en la pestaña: los botones de cada comida, las filas de lo anotado y el aviso de totales incompletos. |

Además: `src/js/i18n/en-nutricion5.js` (el inglés), `src/css/pruebas/nutricion5.css` (los estilos, oscuro como el diseño y
adaptado al tema claro) y `src/img/nutrition/*.webp` (los 16 iconos del paquete, tal cual).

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

Comprobado el 29-11-2026 con `tests/samehtml.py --mas` (124 pantallas de la app publicada, frente a `main`): 122 iguales en
dos pasadas; las dos del entreno rápido salieron distintas por el momento en que se pintan sus figuras, y comparadas solas son
iguales.

## La Librería

- **API v2** (`stratafit_api`, anexo 9A, §3), por POST a `https://geczdfrycywzziphetfk.supabase.co/rest/v1/rpc/`, con `apikey`
  (la clave publicable), `Authorization` (Bearer y el token de Firebase de la sesión, `cloud/auth`), `Content-Type` y
  `Content-Profile`. Sin cookies, sin seguir redirecciones, sin caché del navegador. El token no se guarda ni se enseña.
  - `search_foods_v2` (`p_query`, `p_lang`, `p_limit` 30, `p_category_id` 1–16 o null): la búsqueda, en todo el catálogo
    (null: también lo que no está clasificado) o en la categoría abierta. Una llamada por lista, sin más páginas.
  - `browse_category_v1` (`p_category_id`, `p_lang`, `p_limit` 30 y, para la siguiente, `p_after_spain`, `p_after_bucket` y
    `p_after_pos`): la lista de una categoría, por páginas, en el orden del servidor (primero los de España; no es alfabético).
    El cursor sale de la última fila tal como llega (`catalog.parseBrowse`), los tres campos juntos; nunca se inventa. Se
    termina cuando llegan menos de 30; no se repiten filas y no hay dos cargas a la vez.
  - `get_food_v1` (`p_code`): la ficha de una fila de cualquier lista (y de los elegidos de una lista), con su código **tal
    cual**: de 1 a 64 cifras, sin rellenarlo ni pasarlo a número (hay de 8, 13, 14, 21 o 24 cifras).
  - `lookup_food_v1` (`p_code`): solo el escáner y el código escrito (8, 12, 13 o 14 cifras), que resuelve los alternativos.
  - Cada fila de las listas trae sus kcal (`kcal_x10` / 10) y su Nutri-Score (1–5: A–E); null es «sin dato» («—» y sin
    Nutri-Score). Junto a las kcal, «referencia pendiente de confirmar» mientras `basis` sea 0: no se rotulan como por 100 g o
    por 100 ml. No se pide la ficha de cada fila.
- **Errores**: sin sesión, permisos, esquema, parámetros (400: también un cursor que el servidor no acepta), 5xx, sin conexión,
  tiempo agotado y respuestas que no cuadran, cada uno con su texto; «Reintentar» donde tiene sentido (en una página de una
  categoría, sin perder las anteriores). Un 401 de token caducado se repite una vez con uno nuevo; uno de permiso (42501), no.
  Un 429 espera lo que diga `Retry-After` (si el servidor lo deja leer) o hasta el minuto siguiente.
- **Límite propio**: 45 consultas por minuto entre las cuatro funciones (el servidor deja 60 por cuenta, todas juntas).
- **Búsqueda**: al dejar de escribir (400 ms, como la especificación del paso 9: el diseño decía 250–350, y manda la de la API,
  que cuida el límite), desde 3 caracteres; la anterior se cancela y lo que llega tarde se descarta. Dentro de una categoría,
  busca en ella y ofrece «Buscar … en toda la Librería» (lo no clasificado no está en ninguna); al borrar lo escrito, vuelve la
  lista de la categoría tal como estaba.
- **Caché en memoria**: listas 10 min, fichas 24 h (solo para consultar), hasta ~5 MB; se vacía al cambiar de cuenta. Sin
  conexión se enseña lo guardado, avisando. Antes de anotar, la ficha se pide otra vez al servidor por el mismo camino
  (`get_food_v1` o `lookup_food_v1`); si ha cambiado, se enseña la nueva y no se anota.
- **Gramos y mililitros** (anexo 9A, §5): la referencia está sin confirmar en todo el catálogo (`basis` 0).
  - Los indicios de la fuente (`basis_hint` 11, 21 y 31 hacia g; 12, 22 y 32 hacia ml) solo se enseñan («Indicios de
    referencia en g; comprueba la etiqueta»), y solo si el grupo no tiene conflicto (`basis_group_flag` 0): con 0, 40, 50, 60
    o un conflicto, nada. Nunca eligen la unidad. En el escáner, el indicio es el del código leído, no el del canónico.
  - La primera vez que se anota un producto, el usuario marca que los valores de la ficha son los de su etiqueta y dice si
    son por 100 g o por 100 ml. Si no lo sabe, o si no coinciden («Los valores de mi etiqueta son distintos»), no se calcula
    ni se anota: se le ofrece crearlo a mano en «Nuevo».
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
  nunca en Supabase: la confirmación de cada código (`u`, `ok`, `rv`, `fp`, `at`; hasta 300) y los elegidos hace poco (30,
  con `v`: por dónde se abren otra vez). No va a los habituales: perderían la unidad y el «sin dato».

## Decisiones que revisar

- **La comida que se propone** al abrir la hoja desde el +: la de lo último añadido desde la hoja si fue hace menos de 30
  minutos en ese día; si no, la primera vacía; si ninguna lo está, la última. Se ve y se cambia en «Añadir a», y cada «Añadir»
  dice a cuál va.
- **Los nombres en inglés de las categorías** son los del anexo 9A («Meat & poultry», «Ready meals»…), aunque los grupos de
  Alimentos digan «Fish and seafood» o «Prepared dishes»: por eso van con `trAs('categoría', …)`.
- **«Indicios de referencia en g/ml»**: se dice la unidad a la que apuntan (g o ml), no las dos.
- **La búsqueda sin más páginas**: si llegan 30, se dice que son las primeras y que se afine la búsqueda (la v2 no las tiene).
- **La ficha de un producto de la Librería** es propia, no la de los alimentos de la lista: necesita la referencia, la
  comprobación de la etiqueta y el «sin dato», que la de siempre no tiene.
- **Los totales** cuentan como 0 lo que no tiene dato (como siempre, `core/calc`): Nutrición lo avisa; el Dashboard, todavía no.
- **UPC-E** no se convierte (no hay una regla comprobada con el catálogo): se pide el EAN.

## Pruebas

- `tests/nutricion_v5.test.mjs` (sin navegador): las reglas del paso 9 y del anexo 9A en `catalog.js`.
- `tests/nutricion_v5.py` (con navegador, un Supabase y un Firebase de prueba): todo lo de arriba, en inglés, a 320 y 820 px,
  y que la app publicada no lleva nada. Las dos, en `tests/run.sh`.

## Cómo quitarla

Borrar `src/js/nutrition/v5/`, `pruebas/nutricion.js`, `src/css/pruebas/nutricion5.css`, `src/img/nutrition/`,
`src/js/i18n/en-nutricion5.js` y las dos pruebas (y sus líneas de `tests/run.sh`), y quitar los enganches (`NUTRI_HOOKS`,
`ADD_HOOKS`, `scanCamera`) si no se van a usar. `node tools/i18n.js --prune` quita lo que sobre del diccionario.
