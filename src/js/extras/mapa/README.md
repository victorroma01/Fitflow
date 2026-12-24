# Los mapas musculares, más ligeros (versión de pruebas)

Solo en la versión de pruebas (<https://victorroma01.github.io/Fitflow/pruebas/>), desde el 24-12-2026, cuando el propietario pidió optimizar la app
al máximo. La ficha de un ejercicio era, con mucho, la página que más tardaba en abrirse, y lo que tardaba era dibujar su mapa. La app publicada
no cambia.

## Qué se ve

Lo mismo que antes: el cuerpo de frente y de espaldas, con los músculos principales en rojo y los secundarios en naranja. La ficha, «Cómo se hace» y
los grupos de la Librería entran antes, y también se van antes al volver.

## Cómo funciona por dentro

| Archivo | Qué |
| --- | --- |
| `index.js` | Hace las imágenes y deja en `globalThis.ffPruebas` las de cada mapa (`bodyImages`). |
| `pruebas/mapa.js` | La entrada de la versión de pruebas. |
| `pruebas/parches/18-mapa.json` | Los cambios de `extras/anatomy`: el enganche y, si las imágenes están, el cuerpo y la trama como imágenes. |

Un mapa es un SVG con cuarenta músculos por dibujar, cada uno con su degradado y, en el grande, una trama de rayas. El cuerpo gris es siempre el mismo;
lo que cambia de un ejercicio a otro son los músculos en color, que son cinco o seis. El módulo dibuja lo que no cambia una vez, con las mismas piezas,
en un lienzo con los píxeles del móvil, y lo guarda como imagen (PNG, en la memoria, mientras la app esté abierta). Un mapa queda en tres capas:

1. **El cuerpo**, como imagen: grande para la ficha y pequeño para los demás.
2. **Los músculos en color**, dibujados, como siempre.
3. **La trama** de todos los músculos, en otra imagen, solo en la ficha.

**Por qué la trama va aparte.** En Safari, para rellenar una forma con una trama, la página le pide al proceso que dibuja un trozo de lienzo y se
queda parada hasta que le contesta: una vez por músculo en color, cada vez que se pinta la ficha. Y los degradados redondos, como los del cuerpo,
eran la mitad de lo que tardaba en dibujarse una página ([lo medido](#lo-medido)).

- **Cuándo se hacen**: al abrir la Librería, que es de donde se va a las fichas, o con el primer mapa que salga en otro sitio; primero, las de ese
  tamaño. Una vez por sesión y sin prisa: la primera a los 0,9 s, cuando ya no se mueve nada, y las demás, cada 0,4 s.
- **Mientras no están**, el dibujo de siempre. Si el navegador no puede hacerlas, también, y no se insiste (queda en el diagnóstico).
- **Un mapa más ampliado** que ellas (la figura de un ejercicio propio, en grande) se sigue dibujando: como imagen quedaría borroso.
- **Lo que ocupan**: seis imágenes, unos 6,5 MB de memoria en total con una pantalla de tres píxeles por punto.

## Lo medido

En el simulador del iPhone, abrir la ficha de un ejercicio desde su grupo, y en qué se va el tiempo al dibujarla
([Rendimiento](../../../../docs/tecnica/rendimiento.md#la-versión-de-pruebas-al-máximo-el-24-12-2026)).

## Pruebas

`tests/mapa.py`, en el navegador, con tres píxeles por punto como un iPhone: la app publicada, igual; aquí, el dibujo hasta que las imágenes están, y
después el cuerpo y la trama como imágenes, con los mismos músculos en color; que la ficha, «Cómo se hace» y un grupo se ven igual, punto a punto;
un mapa más ampliado, dibujado; y si el navegador no puede hacerlas.

## Cómo volver atrás

Borrar esta carpeta, `pruebas/mapa.js`, `pruebas/parches/18-mapa.json` y `tests/mapa.py`. No hay datos guardados.

## Para llevarlo a la app publicada

Con autorización: lo que hace `index.js`, dentro de `extras/anatomy`, y en `anatomySvg`, lo que dicen sus parches. El tema claro usa el mismo dibujo,
así que sirven las mismas imágenes.
