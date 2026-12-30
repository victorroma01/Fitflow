# La ficha de un ejercicio, una sola (versión de pruebas)

Solo en la versión de pruebas (<https://victorroma01.github.io/Fitflow/pruebas/>), desde el 30-12-2026, cuando el propietario pidió juntar «Cómo se hace» y la
ficha de un ejercicio en una sola pantalla. La app publicada no cambia: sigue con las dos.

Eran dos pantallas del mismo ejercicio, y cada una tenía la mitad: el vídeo y cómo se hace, en una; el consejo, tu mejor marca y las variantes, en la otra. El
nombre, la imagen y los músculos salían en las dos, y para ir de una a otra había que tocar un botón o la imagen.

## Qué se ve

De arriba abajo:

1. **El ejercicio en movimiento**: su vídeo o, si aún no lo tiene, su figura 3D.
2. **Su nombre y sus etiquetas**: el grupo, el material y el tipo.
3. **Sus músculos**: el mapa en pequeño, de frente y de espaldas, a la izquierda, y al lado los nombres, con el color que llevan en él.
4. **Cómo se hace** y **el consejo**.
5. **Tu mejor marca**, si la hay.

| Dónde se toca | Cómo se abre | Qué tiene de más |
| --- | --- | --- |
| La imagen de un ejercicio en el entreno | En una ventana de abajo | — |
| La imagen de un ejercicio en Overview, también en los finales del Híbrido ondulante | Igual | — |
| Un ejercicio de la Librería | En su página, con «←» a la lista, que sigue donde estaba | Las variantes; «+ Al día», si el plan se puede cambiar; y en uno propio, «Renombrar» y «Eliminar» |

- **En Overview, la imagen no hacía nada.** El recorrido dice desde el principio que al tocarla se ve cómo se hace, y ahora es verdad. Al editar no la abre: ahí las tarjetas se
  mueven manteniéndolas pulsadas.
- **Un ejercicio propio** no tiene vídeo, músculos ni explicación. Empieza por su nombre, con su icono al lado, y lleva el consejo de su grupo.
- **El mapa grande ya no sale.** Se probó a ampliar el pequeño al tocarlo, y el propietario lo prefirió sin eso: se ve todo de una vez y es más simple.

## Cómo funciona por dentro

| Archivo | Qué |
| --- | --- |
| `index.js` | La ficha (`fichaBody`), la fila de arriba en la Librería (`fichaNav`) y abrirla (`ffPruebas.ficha`): con el índice de la Librería, en su página; con el nombre, en una ventana. |
| `src/css/pruebas/ficha.css` | Lo suyo. Lo demás es de siempre: el sitio del vídeo, `.howto-head` y `.howto-text`. |
| `pruebas/ficha.js` | La entrada de la versión de pruebas. |

Los parches (`pruebas/parches/25-ficha.json`) no tocan las dos pantallas de antes: solo cambian lo que se abre.

- `library/howto` y `library/browse`: `A.exerciseHowTo`, `A.exerciseDetail` y `A.exerciseDetailByName` abren la ficha.
- `workout/overview`: la imagen de cada ejercicio lleva `data-a="exerciseHowTo"`, como en el entreno. La de los finales está en `programs/ondulante/tarjeta`.

Los textos salen de donde salían (`exHow` y `exTip`, de `library/howto`), y las frases son las mismas: no hay ninguna que traducir. «+ Al día» lo decide `programs/fijos` (`addButton`), y el nombre
en pequeño de arriba, al bajar, `profile/cristal` (`rowTitle`).

## Pruebas

`tests/ficha.py`, en el navegador: la app publicada, igual; aquí, desde Overview, el entreno, los finales y la Librería, con toques y con el teclado; el orden de lo que lleva; las variantes, volver a
la lista y «+ Al día»; un ejercicio propio, uno sin vídeo y uno guardado con un nombre que ya no está; 320 px, el móvil tumbado y en inglés. Y compara 90 ejercicios con las dos pantallas de antes, que
salen al apagar el módulo: dice lo mismo que ellas, sin perder nada.

Falta verla en un iPhone y en un Samsung de verdad.

## Cómo volver atrás

Revertir la fusión de esta solicitud. O, para quitar solo la ficha, borrar esta carpeta, `pruebas/ficha.js`, `pruebas/parches/25-ficha.json`, `src/css/pruebas/ficha.css` y `tests/ficha.py`, con su línea en
`tests/run.sh`: vuelven las dos pantallas, tal como estaban. Entonces, además, conviene recuperar en [extras/mapa](../../extras/mapa/README.md) las imágenes del mapa grande, que si no se dibuja entero cada
vez, y lo que decían de él `tests/mapa.py` y `tests/nombres.py`. No hay datos guardados.

## Para llevarlo a la app publicada

Con autorización:

- que las tres acciones abran esta ficha y que la imagen de Overview lleve `exerciseHowTo`;
- borrar lo que ya no usa nadie: `howHead` y `howSheet` (`library/howto`), de `exDetailHead` a `exDetailSheet` (`library/browse`), `exAnatomyFull` (`extras/anatomy`), sus estilos y los parches de
  `01-fijos` y `16-cristal` para ellas;
- pasar el estilo a `src/css`;
- poner al día las pruebas de las dos pantallas (`tests/figures.py`, `tests/training.py`) y [las figuras](../../../../docs/tecnica/figuras.md).
