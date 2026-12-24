# El mapa muscular, más ligero (versión de pruebas)

Solo en la versión de pruebas (<https://victorroma01.github.io/Fitflow/pruebas/>), desde el 24-12-2026, cuando el propietario pidió optimizar la app
al máximo. La ficha de un ejercicio era, con mucho, la página que más tardaba en abrirse, y lo que tardaba era dibujar su mapa. La app publicada
no cambia.

## Qué se ve

Lo mismo que antes: el cuerpo de frente y de espaldas, con los músculos principales en rojo y los secundarios en naranja. La ficha entra antes, y
también se va antes al volver.

## Cómo funciona por dentro

| Archivo | Qué |
| --- | --- |
| `index.js` | Hace las dos imágenes del cuerpo y deja en `globalThis.ffPruebas` la de cada lado (`bodyImage`). |
| `pruebas/mapa.js` | La entrada de la versión de pruebas. |
| `pruebas/parches/18-mapa.json` | Los dos cambios de `extras/anatomy`: el enganche y, en el mapa grande, la imagen en lugar del cuerpo dibujado. |

El mapa grande es un SVG con cuarenta músculos por dibujar, cada uno con su degradado y una trama de rayas. El cuerpo gris de debajo es siempre el
mismo; lo que cambia de un ejercicio a otro son los músculos en color, que son cinco o seis. El módulo dibuja el cuerpo una vez, con el mismo SVG,
en un lienzo con los píxeles del móvil, y lo guarda como imagen (PNG, en la memoria, mientras la app esté abierta). Los de color se siguen
dibujando encima.

- **Cuándo se hace**: al abrir la Librería, que es de donde se va a las fichas, o con la primera ficha que se abra sin pasar por ella. Una vez por
  sesión, y sin prisa: una a los 0,9 s, cuando ya no se mueve nada, y la otra, otros 0,9 s después.
- **Mientras no está**, el dibujo de siempre. Si el navegador no puede hacerla, también, y no se insiste (queda en el diagnóstico).
- **Lo que ocupa**: dos imágenes de 396 × 812 px con una pantalla de tres píxeles por punto, unos 2,5 MB de memoria en total.
- Los mapas pequeños (la ventana «Cómo se hace», los grupos de la Librería) no llevan trama y se siguen dibujando.

## Lo medido

En el simulador del iPhone, abrir la ficha de un ejercicio desde su grupo
([Rendimiento](../../../../docs/tecnica/rendimiento.md#la-versión-de-pruebas-al-máximo-el-24-12-2026)).

## Pruebas

`tests/mapa.py`, en el navegador, con tres píxeles por punto como un iPhone: la app publicada, igual; aquí, el dibujo hasta que las imágenes están, el
cuerpo como imagen después, con los mismos músculos en color, y que las dos fichas se ven igual, punto a punto; los mapas pequeños; y si el navegador
no puede hacerlas.

## Cómo volver atrás

Borrar esta carpeta, `pruebas/mapa.js`, `pruebas/parches/18-mapa.json` y `tests/mapa.py`. No hay datos guardados.

## Para llevarlo a la app publicada

Con autorización: lo que hace `index.js`, dentro de `extras/anatomy`, y en `anatomySvg`, lo que dice su parche. El tema claro usa el mismo dibujo, así que
sirven las mismas imágenes.
