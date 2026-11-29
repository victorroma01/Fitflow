# Nutrición V5 (versión de pruebas)

El rediseño aprobado de Nutrición (paquete `StrataFit_Integracion_Nutricion_V5`) con la **Librería** de alimentos de Supabase
(especificación técnica del paso 9), pedido por el propietario el 29-11-2026. Solo está en la **versión de pruebas**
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
  - **Librería** (`library.js`): el buscador del catálogo de Supabase, las 16 tarjetas de `categorias.json` (en su orden, con
    sus iconos: `src/img/nutrition`), los elegidos hace poco y la ficha de cada producto, con la atribución de Open Food Facts
    (ODbL 1.0).
  - **Nuevo**: el formulario de siempre (nombre y, por 100 g, kcal, hidratos, proteínas, grasas, fibra y sal), que ahora dice
    qué falta o qué no vale; lo que se deja vacío cuenta como 0, como antes. Se guarda en «Mis alimentos».
  - **Platos guardados** (`dishes.js`): cada plato con sus kcal, cuántos alimentos, cuáles (con su cantidad) y sus macros;
    «Añadir plato» (el de siempre) y borrar, que pregunta antes y se puede deshacer. «Guardar un plato» (y la acción del centro
    del menú +) elige una comida de ese día con alimentos, enseña lo que lleva, propone su nombre y guarda con lo de siempre.
- **Escanear** (`scan.js`): la cámara y el lector de siempre (`extras/foods-online`, `scanCamera`), y el código, leído o
  escrito, se busca en la Librería (que resuelve los códigos alternativos). Sin cámara o sin permiso, lo dice el lector de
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
| `library.js` | La Librería: buscador, tarjetas, resultados, ficha de un producto y anotarlo. |
| `api.js` | Las llamadas a Supabase, sus errores, el límite propio y la caché. Lo que permite la API (`LIBRARY_API`). |
| `catalog.js` | Lo puro: qué devuelve la API (comprobado campo a campo), los nutrientes y cuándo se puede anotar. |
| `categories.js` | Las 16 tarjetas y sus búsquedas sugeridas; la tabla, vacía, con las categorías reales. |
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

- **API v1** (`stratafit_api`): `search_foods_v1` (`p_query`, `p_lang`, `p_limit` 30) y `lookup_food_v1` (`p_code`), por
  POST a `https://geczdfrycywzziphetfk.supabase.co/rest/v1/rpc/`, con `apikey` (la clave publicable), `Authorization` (Bearer
  y el token de Firebase de la sesión, `cloud/auth`), `Content-Type` y `Content-Profile`. Sin cookies, sin seguir
  redirecciones, sin caché del navegador. El token no se guarda ni se enseña.
- **Errores**: sin sesión, permisos, esquema, parámetros, 5xx, sin conexión, tiempo agotado y respuestas que no cuadran, cada
  uno con su texto; «Reintentar» donde tiene sentido. Un 401 de token caducado se repite una vez con uno nuevo; uno de
  permiso (42501), no. Un 429 espera lo que diga `Retry-After` (si el servidor lo deja leer) o hasta el minuto siguiente.
- **Límite propio**: 45 consultas por minuto entre búsqueda y escáner (el servidor deja 60 por cuenta).
- **Búsqueda**: al dejar de escribir (400 ms, como la especificación del paso 9: el diseño decía 250–350, y manda la de la API,
  que cuida el límite), desde 3 caracteres; la anterior se cancela y lo que llega tarde se descarta. Sin consultas por fila:
  kcal y Nutri-Score salen en la ficha.
- **Caché en memoria**: búsquedas 10 min, fichas 24 h (solo para consultar), hasta ~5 MB; se vacía al cambiar de cuenta. Sin
  conexión se enseña lo guardado, avisando. Antes de anotar, la ficha se pide otra vez al servidor; si ha cambiado, se enseña
  la nueva y no se anota.
- **Reglas** (especificación del paso 9): la referencia de los valores está sin confirmar en todo el catálogo (`basis` 0), así
  que el usuario dice si su etiqueta es por 100 g o por 100 ml («No lo sé»: no se calcula ni se anota, y se ofrece crearlo a
  mano). Su confirmación vale para ese código físico y esa versión de los datos; un alias no la hereda. `hold` no se anota;
  `review` (y un grupo con conflicto) pide marcar que se ha comprobado la etiqueta. Sin dato no es cero; no se redondea hasta
  enseñarlo; g y ml no se convierten.
- **Lo que se guarda**: en la comida, una copia (`catalog.snapshot`): `n`, `g` y `b` como siempre (con `null` sin dato), y
  `u` ('ml'), `src` ('off'), `c` y `sc` (los códigos), `q` (calidad), `ns`, `mi` (azúcares, saturadas, vitaminas y minerales),
  `rv` (versión de los datos) y `at`. En la cuenta, `S.foodLib`: la referencia confirmada de cada código (hasta 300) y los
  elegidos hace poco (30). No va a los habituales: perderían la unidad y el «sin dato».

## Preparado para `search_foods_v2`

El propietario prepara las 16 categorías reales y `search_foods_v2`, que filtrará por categoría y dará kcal y Nutri-Score en
cada fila. La interfaz ya está hecha para eso; con el contrato, se cambia solo esto:

1. `api.js`: `LIBRARY_API` (la función y lo que permite: `category`, `rowKcal`, `rowNutri`, `pages`) y `searchBody` (sus
   parámetros: la categoría y la página).
2. `catalog.js`: `parseSearch` (si las filas o la respuesta cambian de forma; hoy lee `kcal_x10` y `nutriscore` de cada fila
   solo si `LIBRARY_API` lo permite).
3. `categories.js`: `CATEGORY_API`, la categoría real de cada tarjeta.

Con eso, una tarjeta busca dentro de su categoría (el buscador lo dice y deja de avisar de que no filtra), cada fila enseña sus
kcal (por 100 g, por 100 ml o «por 100 g o ml» si la referencia está sin confirmar) y su Nutri-Score, y «Ver más» pide la
página siguiente. Mientras tanto, nada de eso se enseña ni se supone.

## Decisiones que revisar

- **La comida que se propone** al abrir la hoja desde el +: la de lo último añadido desde la hoja si fue hace menos de 30
  minutos en ese día; si no, la primera vacía; si ninguna lo está, la última. Se ve y se cambia en «Añadir a», y cada «Añadir»
  dice a cuál va.
- **Las categorías no filtran** (la v1 no tiene categorías): abren búsquedas sugeridas en todo el catálogo, y así se dice.
- **Sin más páginas** (la v1 no las tiene): si llegan 30, se dice que son las primeras y que se afine la búsqueda.
- **La ficha de un producto de la Librería** es propia, no la de los alimentos de la lista: necesita la referencia, la
  comprobación de la etiqueta y el «sin dato», que la de siempre no tiene.
- **Los totales** cuentan como 0 lo que no tiene dato (como siempre, `core/calc`): Nutrición lo avisa; el Dashboard, todavía no.
- **UPC-E** no se convierte (no hay una regla comprobada con el catálogo): se pide el EAN.

## Pruebas

- `tests/nutricion_v5.test.mjs` (sin navegador): las reglas del paso 9 en `catalog.js`.
- `tests/nutricion_v5.py` (con navegador, un Supabase y un Firebase de prueba): todo lo de arriba, en inglés, a 320 y 820 px,
  y que la app publicada no lleva nada. Las dos, en `tests/run.sh`.

## Cómo quitarla

Borrar `src/js/nutrition/v5/`, `pruebas/nutricion.js`, `src/css/pruebas/nutricion5.css`, `src/img/nutrition/`,
`src/js/i18n/en-nutricion5.js` y las dos pruebas (y sus líneas de `tests/run.sh`), y quitar los enganches (`NUTRI_HOOKS`,
`ADD_HOOKS`, `scanCamera`) si no se van a usar. `node tools/i18n.js --prune` quita lo que sobre del diccionario.
