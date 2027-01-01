# Los mapas musculares, más ligeros (versión de pruebas)

Solo en la versión de pruebas (<https://victorroma01.github.io/Fitflow/pruebas/>), desde el 24-12-2026, cuando el propietario pidió optimizar la app
al máximo. La ficha de un ejercicio era, con mucho, la página que más tardaba en abrirse, y lo que tardaba era dibujar su mapa. La app publicada
no cambia.

Desde el 30-12-2026, solo el mapa pequeño: el grande era el de la ficha de antes, y en la de ahora ([library/ficha](../../library/ficha/README.md)) ya no sale.

## Qué se ve

Lo mismo que antes: el cuerpo de frente y de espaldas, con los músculos principales en rojo y los secundarios en naranja. La ficha de un ejercicio y
los grupos de la Librería entran antes, y también se van antes al volver.

## Cómo funciona por dentro

| Archivo | Qué |
| --- | --- |
| `index.js` | Hace las imágenes y deja en `globalThis.ffPruebas` la de cada mapa (`bodyImage`). |
| `pruebas/mapa.js` | La entrada de la versión de pruebas. |
| `pruebas/parches/18-mapa.json` | Los cambios de `extras/anatomy`: el enganche y, si la imagen está, el cuerpo como imagen. |

Un mapa es un SVG con cuarenta músculos por dibujar, cada uno con su degradado. El cuerpo gris es siempre el mismo; lo que cambia de un ejercicio a otro
son los músculos en color, que son cinco o seis. El módulo dibuja lo que no cambia una vez, con las mismas piezas, en un lienzo con los píxeles del móvil, y
lo guarda como imagen (PNG, en la memoria, mientras la app esté abierta). Un mapa queda en dos capas: el cuerpo, como imagen, y encima los músculos en
color, dibujados como siempre. Los degradados redondos, como los del cuerpo, eran la mitad de lo que tardaba en dibujarse una página
([lo medido](#lo-medido)).

- **Cuándo se hacen**: al abrir la Librería, el Overview de un día o un entreno, que es de donde se va a las fichas (los dos últimos, desde el 01-01-2027: antes, la
  primera ficha que se abría desde ellos se dibujaba entera). Una vez por sesión y sin prisa: la primera a los 0,9 s, cuando ya no se mueve nada, y la otra, 0,4 s
  después.
- **Mientras no están**, el dibujo de siempre. Si el navegador no puede hacerlas, también, y no se insiste (queda en el diagnóstico).
- **Un mapa más ampliado** que ellas se sigue dibujando: como imagen quedaría borroso.
- **Lo que ocupan**: dos imágenes, 1,3 MB de memoria en total con una pantalla de tres píxeles por punto. Con las del mapa grande, el cuerpo y su trama de rayas, eran seis y 6,5 MB.

## Lo medido

En el simulador del iPhone, con la ficha de antes y su mapa grande: abrirla desde su grupo, y en qué se va el tiempo al dibujarla
([Rendimiento](../../../../docs/tecnica/rendimiento.md#la-versión-de-pruebas-al-máximo-el-24-12-2026)).

## Pruebas

`tests/mapa.py`, en el navegador, con tres píxeles por punto como un iPhone: la app publicada, igual; aquí, el dibujo hasta que las imágenes están, y
después el cuerpo como imagen, con los mismos músculos en color; que la ficha y un grupo se ven igual, punto a punto; un mapa más ampliado, dibujado; que no
se hace ninguna de más; y si el navegador no puede hacerlas.

## Cómo volver atrás

Borrar esta carpeta, `pruebas/mapa.js`, `pruebas/parches/18-mapa.json` y `tests/mapa.py`. No hay datos guardados.

## Para llevarlo a la app publicada

Con autorización: lo que hace `index.js`, dentro de `extras/anatomy`, y en `anatomySvg`, lo que dicen sus parches. El tema claro usa el mismo dibujo,
así que sirven las mismas imágenes. Si la ficha de la app publicada sigue con su mapa grande, hacen falta también las suyas: el cuerpo y, en otra, la trama de rayas
(estaban aquí hasta el 30-12-2026).
