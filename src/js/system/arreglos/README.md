# Los arreglos del análisis técnico (versión de pruebas)

Solo en la versión de pruebas (<https://victorroma01.github.io/Fitflow/pruebas/>). El 25-12-2026 el propietario pidió analizar la app y el código, y
arreglar lo que se pudiera. Aquí está lo que falla también en la **app publicada**: se arregla primero en la versión de pruebas, y en la app
publicada seguirá igual hasta que él lo autorice. Lo que solo fallaba en cosas de la versión de pruebas está arreglado en su sitio
([el correo](../../account/correo/README.md), [los logros](../../extras/logros/README.md)).

## Qué fallaba

| Qué pasaba | Dónde | Cómo queda |
| --- | --- | --- |
| **Entreno rápido no enseñaba la propuesta.** La primera vez no hay ningún grupo elegido y «Ver propuesta» sale apagado. Al elegir uno, la página se pinta otra vez y salía un botón encendido debajo del de antes, que seguía apagado y lo tapaba: tocarlo no hacía nada. | `core/ui`, `routines/fast` | El botón nuevo ocupa el sitio del de antes. |
| **En el temporizador WOD, lo mismo**: un segundo «Empezar» al cambiar cualquier cosa. En la app publicada coincide con el otro y no se nota; en la de pruebas, donde las páginas llevan su propia capa, subía con la página y tapaba la cuenta atrás en un móvil pequeño. | `core/ui`, `extras/wod` | El mismo arreglo. |
| **Un mensaje de «Privacidad y datos» se perdía.** Es el contacto de privacidad de los textos legales. Al repasar los datos solo valían los fallos y las sugerencias, así que se borraba al volver a abrir la app o al sincronizar: no se veía la respuesta y, escrito sin conexión, no llegaba a enviarse. | `core/repair`, `system/report` | Se guarda y se envía como los demás. Los que se borraron, si llegaron a la nube, vuelven con su respuesta al abrir «Fallos y sugerencias». |
| **«Texto copiado» sin haberse copiado.** Al copiar la copia de seguridad como texto no se esperaba a saber si el portapapeles la aceptaba, y se daba por hecha también la fecha de la última copia. | `system/files` | Lo dice, y cambia la fecha, solo si se ha copiado; si no, deja el texto seleccionado. |
| **El día de ayer, por la mañana.** Si el iPhone dejaba la app en segundo plano toda la noche, Nutrición seguía enseñando como «Hoy» la comida y el agua del día anterior hasta que se tocaba algo. | (en ningún sitio se miraba) | `dia.js`: al volver a la app, y a medianoche si se está viendo, se pinta el día nuevo. Quien miraba otro día sigue en esa fecha, y con un entreno en marcha no se toca nada. |
| **Dos toques seguidos, dos veces.** Con mala conexión, «Enviar» mandaba dos veces el mismo aviso, y «Cambiar contraseña» podía decir que la de antes no era correcta cuando ya se había cambiado. | `system/report`, `account/account` | `toques.js`: no empieza otra vez hasta que acaba. |
| **La etiqueta partida.** En la mitad de las fichas de ejercicio, la última etiqueta (el tipo) se partía en dos renglones. | `library/browse` | Pasa entera al renglón de abajo. |
| **Con el menú abierto**, al arrastrar el dedo se movía la página de detrás. | `css/50-dialogs-menus` | Se queda quieta, como con una ventana. Deslizar hacia la derecha lo sigue cerrando. |
| **Con el móvil tumbado**, el menú no cabía y no se llegaba a sus últimas opciones; ni a los botones de un aviso largo. | `css/50-dialogs-menus` | Se desplazan. De pie, igual que siempre. |
| **En un móvil estrecho** (360 px), «Borrar», en las opciones de un workout personalizado, se salía por la derecha; en 320 px, además, se cortaban los números del filtro de equipo y, en Safari, Ajustes se movía de lado, porque «Ver nota de actualización» no cabía por dos píxeles. | `css/60-exercise-library`, `css/99-utilities`, `css/99-profile` | Caben. |
| **Con un lector de pantalla**, las filas de ejercicios (al buscar en la Librería, al cambiar uno o al añadirlo) se leían como texto, sin decir que se pueden tocar, y con el teclado no se llegaba a ellas; el botón de borrar de «Mis alimentos» iba dentro de otro botón; y la página no decía cuál es su parte principal. | `library/model`, `library/picker`, `library/swap`, `routines/builder`, `nutrition/add`, `src/index.html` | Las filas son botones (`role="button"`). El de borrar va al lado del otro, y toda la fila sigue eligiendo el alimento. `#app` lleva `role="main"`. |

## Cómo funciona por dentro

| Archivo | Qué |
| --- | --- |
| `pruebas/arreglos.js` | La entrada de la versión de pruebas. |
| `index.js` | Carga los otros dos, le da su papel a la pantalla (`role="main"`) y, con el móvil tumbado, cierra el menú al tocar un hueco. |
| `dia.js` | El cambio de día. Recuerda con qué día se pintó la app; al volver a ella (`visibilitychange`, `pageshow`, `focus`) y un segundo después de medianoche, mira si ha cambiado. El día que enseña Nutrición se cuenta desde hoy (`nutriDayOffset`): si era otro, lo corrige para que siga siendo la misma fecha. |
| `toques.js` | `oneAtATime(acción)`: mientras la anterior no ha acabado, otro toque no empieza nada. |
| `pruebas/parches/20-arreglos.json` | Lo que cambia dentro de módulos de la app publicada: la copia como texto, los mensajes de privacidad, las filas para los lectores de pantalla y el botón fijo de abajo. |
| `src/css/pruebas/arreglos.css` | Las etiquetas, el menú abierto, el menú y los avisos con el móvil tumbado, y los móviles estrechos. |

**El botón fijo de abajo.** Una página con un botón fijo (`.sticky-btn`) lo lleva fuera de la hoja: `core/ui` lo saca de ella al pintarla
(`sheetBarFix`). Entreno rápido y el temporizador WOD vuelven a pintar su página cambiando solo lo distinto (`core/morph`), sin pasar por ahí: como el
botón ya no estaba en la hoja, `morph` creaba otro. Ahora `sheetDialog`, que se llama siempre después de `morph`, hace lo que falta: si el nuevo es igual
que el que hay, lo quita; si no, lo pone en su sitio. Quien pinte una página con `morph` no tiene que hacer nada más.

## Pruebas

- `tests/arreglos.py`, en el navegador y con un Firebase de prueba (`tests/fakefb.py`). Toca los botones **en su sitio de la pantalla**, no con
  `.click()`: así se nota si algo los tapa. De la app publicada comprueba que lo de Entreno rápido y lo de los mensajes de privacidad siguen
  fallando; al arreglarlo allí, esas dos comprobaciones avisan de que hay que cambiarlas.
- Que el menú se desplace con el dedo se comprobó en el simulador del iPhone, con toques de verdad (XCUITest): un navegador automático lo desplaza
  también cuando el iPhone no lo haría.
- `tests/layout.py` mira en todas las pantallas de la versión de pruebas, también con el móvil tumbado, que ninguna etiqueta se parta, que se
  llegue a todo lo que se toca y que nada lo tape. `tests/a11y.py`, que todo lo que se toca se anuncie como un botón.

## Cómo volver atrás

Borrar esta carpeta, `pruebas/arreglos.js`, `pruebas/parches/20-arreglos.json` y `src/css/pruebas/arreglos.css`; y, en `tests/layout.py`, lo que se mira
solo en la versión de pruebas (`SCAN_TOUCH` y `LOW`).

## Para llevarlo a la app publicada

Con autorización: lo que dicen los parches, en sus módulos; `dia.js` y `toques.js`, importados desde `src/js/main.js`; `role="main"`, en
`src/index.html`; los estilos, en sus hojas; y en `tests/arreglos.py` y `tests/layout.py`, que las comprobaciones valgan para las dos (en
`layout.py`, sin `KNOWN`).
