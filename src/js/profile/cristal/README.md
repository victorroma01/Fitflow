# El estilo Cristal, como el Liquid Glass del iPhone (versión de pruebas)

Solo en la versión de pruebas (<https://victorroma01.github.io/Fitflow/pruebas/>), desde el 23-12-2026. El propietario pidió revisar el
estilo Cristal: más integrado, «como el Liquid Glass de iOS», más fluido y optimizado para la app. Esa noche mandó una grabación de una app
de entrenamiento del iPhone para que se estudiara su barra de menú y se aplicara aquí. En ella casi nada lleva vidrio, y le pareció buena
estrategia para que la app vaya más fluida. Al día siguiente pidió quitar los niveles: Cristal es siempre el que era «Máximo». La app
publicada no cambia, ni el estilo Clásico de la de pruebas.

## Qué se ve

- **El vidrio, solo en la barra**: la de pestañas y, durante el entreno, la de sus mandos, que está en el mismo sitio.
- **Casi no desenfoca.** Lo que pasa por debajo se intuye, algo más oscuro: así se nota que es vidrio y lo de encima se lee. Va quieta: ni
  se encoge al bajar ni se funde nada debajo de ella. (La primera versión de ese día se encogía; la de la grabación, no, y así trabaja menos.)
- **Al tocarla, la marca de la pestaña abierta se vuelve una gota de vidrio** ([más abajo](#la-gota)).
- **Todo lo demás, liso**: las tarjetas, las filas, las páginas, las ventanas de abajo, los avisos, el menú del nivel, los filtros, el botón de
  volver y la tarjeta fija de Nutrición. Detrás de una ventana o de un aviso, solo más oscuro. **El menú ☰ se queda como era**, con su velo a
  toda la altura (lo decidió el propietario).
- **El botón de volver** es un círculo que se queda arriba. Cuando el título grande de la página pasa por debajo, sale en pequeño al lado. En
  Overview, «Atrás» y «Editar», igual. Lo que sube se funde con el fondo antes de llegar a él.
- **Las ventanas de abajo** van separadas del borde, con las esquinas como las del móvil.
- **Las casillas de Ajustes**, como los interruptores del iPhone. **Lo que se toca, responde**: crece, se enciende o se estira. En un mando
  partido («Bajo, Medio, Alto»), lo elegido es una pieza clara.
- **Sin niveles** (24-12-2026). En Ajustes → Estilo solo se elige entre Cristal y Clásico. La app publicada sí los lleva, y es la misma cuenta:
  el nivel que cada uno tenga guardado (`S.glassLevel`) no se toca, tampoco al pasar por Clásico y volver.

## La gota

Es lo que hace la barra del iPhone, visto fotograma a fotograma en la grabación (60 por segundo):

1. **Al poner el dedo**, la marca gris se apaga y en su sitio aparece una gota de vidrio, más ancha que la pestaña y más alta que la barra. La
   barra crece un poco y se aclara alrededor del dedo.
2. **Al soltarlo en otra pestaña**, primero se pinta la pantalla nueva y después la gota viaja hasta allí. Al correr se alarga y se aplana.
3. **Lo que tiene dentro** sale más grande y del color de la pestaña abierta. En el canto, la luz se dobla y se separa en colores; y el borde de
   la barra, visto a través de ella, se mete hacia dentro.
4. **Al llegar**, se encoge y vuelve la marca gris.

Si el dedo no se levanta, la gota va con él, y se abre la pestaña en la que se suelta.

| | En la grabación | Aquí |
| --- | --- | --- |
| La barra | 62 puntos de alto, a 16 de abajo | 62 px; en un iPhone, a 24, por encima de la raya de inicio |
| Lo que desenfoca | 2,5 puntos | 2,5 px |
| Cuánto se ve lo de debajo | un 34 % | un 34 % |
| Los nombres de las demás pestañas | gris medio: sobre algo claro casi no se leen | casi blancos, para que se lean siempre |
| Lo que crece al tocarla | un 4,5 % | lo mismo |
| La gota | un 27 % más ancha y un 38 % más alta que la marca | lo mismo |
| Lo que amplía | un 21 % | lo mismo |
| El viaje a la pestaña de al lado | 0,2 s; a los 0,07, por la mitad | lo mismo |
| De tocar a posarse | medio segundo | lo mismo |
| La pestaña abierta | blanca | del color de acento, que en esta app lo elige cada uno |

**Dónde llega y dónde no.** Una web no puede doblar lo que tiene detrás: haría falta `backdrop-filter:url(#…)`, que Safari no pinta (error
245510 de WebKit). Lo que sí es de la app son los iconos, los nombres y el borde de la barra, y es lo que se ve deformarse dentro de la gota.
Lo que hay debajo de la barra se ve a través de ella, pero sin doblarse.

**Cómo se dibuja.** Con la tarjeta gráfica (WebGL): un lienzo del tamaño de la barra y un programa de unas 60 líneas que, para cada punto,
calcula a qué distancia está del borde de la gota y de dónde coge el color. **Solo trabaja mientras se toca la barra**: quieta, el lienzo no se
ve y no hay nada que se mueva. Los iconos y los nombres los saca de la propia barra, con sus trazos, su letra, su idioma y sus colores. Mientras
dura, los pone el lienzo; al salir y al irse están un fotograma los dos, para que no haya ninguno sin ellos. El primer dibujo, que es el que más
tarda, se hace al abrir la app, sin que se vea: así el primer toque va como los demás.

**Cómo se mueve.** Con muelles (posición, tamaño y estiramiento), en pasos de 4 ms. Un fotograma largo, mientras la app pinta la pestaña nueva,
no la hace saltar: sigue desde donde iba.

**Cuándo no sale.** Con Clásico, con Reducir animaciones, si el móvil pide menos movimiento o menos transparencia, o sin WebGL (por ejemplo, con
el modo de aislamiento del iPhone). Entonces la marca es la burbuja de siempre (`core/tabbar`), que se desliza, y al cogerla crece.

## Las reglas, y de dónde salen

| Regla | Quién lo dice | Aquí |
| --- | --- | --- |
| El vidrio, solo en los controles y la navegación, que flotan. En lo que se lee, no, ni un vidrio encima de otro. | Apple: [HIG, Materials](https://developer.apple.com/design/human-interface-guidelines/materials) | Solo en la barra. Apple lo pone también en ventanas y menús; la app de la grabación, no, y aquí tampoco. |
| Se tiene que leer con cualquier cosa detrás. | Es lo que Apple ha ido corrigiendo: «Tintado» en [iOS 26.1](https://support.apple.com/en-us/123075) y, en iOS 27, [un regulador](https://www.gearpatrol.com/tech/iphone-ios-27-liquid-glass-slider/) de muy transparente a tintado del todo | Con todo blanco por debajo, los nombres conservan un contraste de 4,5 y los iconos, de 3. |
| Lo que se desplaza se funde antes de llegar arriba. | [WWDC25, 219](https://developer.apple.com/videos/play/wwdc2025/219/) | Un degradado bajo la fila de volver y bajo la banda de arriba. |
| Las esquinas van a la par: la de dentro es la de fuera menos lo que las separa. | [WWDC25, 219](https://developer.apple.com/videos/play/wwdc2025/219/) | Las ventanas y los avisos, de 40 px; sus botones, a 14 y 15 px del borde, de 26 y 25. |
| Al tocarlo se enciende y se flexiona, y un menú sale de su botón. | [WWDC25, 219](https://developer.apple.com/videos/play/wwdc2025/219/) | La gota, «Lo que se toca, responde» y el menú del nivel. |

## La fluidez

Un desenfoque de fondo es lo que más trabajo da al móvil: se calcula en cada fotograma mientras algo se mueve detrás. Con el vidrio solo en la
barra, en ninguna pantalla pasa de un 7 % de lo que se ve, salvo con el menú ☰ abierto. El detalle y cómo se mide, en
[Rendimiento](../../../../docs/tecnica/rendimiento.md#el-estilo-cristal-de-la-versión-de-pruebas-el-23-12-2026).

| | Desenfocado, antes | Ahora | Juntar las capas | Fotogramas por segundo, antes | Ahora |
| --- | ---: | ---: | ---: | ---: | ---: |
| Bajar por Workout | 7 % | 7 % | −18 % | 60 | 60 |
| Bajar por Nutrición | 21 % | 7 % | −53 % | 59 | 60 |
| Bajar por el entreno en marcha | 7 % | 7 % | −22 % | 60 | 60 |
| Bajar por una página | 1 % | nada | −30 % | | |
| Abrir una ventana de abajo | 79 % | 7 % | | 54 | 56 |
| Un aviso | 22 % | 7 % | | 60 | 60 |
| Cambiar de pestaña, con la gota | 7 % | 7 % | | 52 | 48 |

«Antes» es la versión de pruebas de esa misma tarde. Los fotogramas son del simulador del iPhone (60 es el máximo). Al cambiar de pestaña se
pierden algunos mientras se pinta la nueva, con la gota esperando; dibujarla no llega a una décima de milisegundo.

- **La sombra y el desenfoque, en capas distintas.** Una sombra en el mismo elemento que el `backdrop-filter` costaba, en el simulador del
  iPhone, más de un cuarto de los fotogramas al bajar. En Chromium no se nota.
- **Lo que no se ve no trabaja**: debajo de una página, la barra de pestañas no desenfoca.
- **Lo que se mueve, se mueve con `transform` y `opacity`**, que el navegador anima sin volver a colocar ni pintar; y la gota, en su lienzo.
- **Cada tarjeta se pinta con dos filos** de menos de un píxel; antes, con cuatro sombras, dos de ellas muy difuminadas.

## Cómo funciona por dentro

| Archivo | Qué |
| --- | --- |
| `src/css/pruebas/cristal.css` | Todo el aspecto. Cuelga de `html.glass` y va detrás de `css/90-glass` y `css/93-glass-shapes`, que siguen poniendo los colores del texto y las esquinas. |
| `gota.js` | Cómo se mueve la gota: el dedo, los muelles y cuándo empieza y acaba. |
| `lienzo.js` | Cómo se pinta: la tarjeta gráfica, lo que mide la barra y el dibujo. No sabe nada del gesto. |
| `index.js` | Lo que depende de por dónde va la pantalla: saber qué ha pasado por debajo de lo de arriba (`pageScrolled`). Y los textos de Ajustes → Estilo. |
| `src/js/i18n/en-cristal.js` | El inglés de esos textos. |
| `pruebas/cristal.js` | La entrada de la versión de pruebas. |

**La receta de la barra:**

| Valor | Qué es |
| --- | --- |
| `--vf` | El relleno |
| `--vg` | Lo que pasa por debajo: apenas desenfocado, con sus colores algo más vivos y más oscuro |
| `--vk` | El color de las pestañas que no están abiertas: claro, para que se lean aunque pase algo blanco |
| `--vi` y `--vd` | La luz del borde; y por fuera, un filo oscuro de medio píxel, que la separa de lo claro, y la sombra |

Los números van a la par: cuanto más se ve lo de debajo, más claros tienen que ser los nombres. La marca es gris y densa por lo mismo: con un
blanco translúcido, el nombre de la pestaña abierta no se leería sobre algo claro.

**Lo que no sirve para poner un tope a lo claro**: dos `brightness` seguidos, uno que aclara y otro que oscurece. En Chromium, lo que pasa del
blanco se pierde en el primero, y lo claro no molesta; el iPhone los junta en uno y no se pierde nada. Se vio en el simulador.

**La luz y la sombra de una barra** van en su `::after`, que es una capa aparte (`will-change:transform`). No es un capricho: ver «La fluidez».

**Quién dice dónde está la marca**: `core/tabbar`, que ya la movía. Un parche avisa a `gota.js` cada vez que la pone en un sitio (`bubble`), con el
dedo o sin él. Lo demás (mantener pulsado, abrir la pestaña de debajo, vibrar en Android) sigue siendo suyo.

**El título en pequeño** lo pone `core/ui` en la fila de volver (`rowTitle`), ya en el idioma de la app, y los lectores de pantalla no lo leen dos
veces. Sale con la clase `cr-titled` de la página, que se pone al desplazarla. La clase va en la página y no en la fila porque un ajuste que
cambia vuelve a pintar la fila.

**La banda de arriba del iPhone** (`#edge`, css/77-experience) sigue lisa y de lado a lado, que es lo que evita el difuminado del sistema. El
fundido va debajo de ella, en su `::after`.

Los parches (`pruebas/parches/16-cristal.json`; `node tools/parches.js` los lista): la fila de volver en `core/ui`, `library/browse`,
`library/custom` y `library/howto`; su título en `nutrition/goals` y `routines/builder`; la cabecera de `workout/overview` y `dashboard/weight`;
dónde está la marca y dónde empieza la barra, en `core/tabbar`; y en `profile/appearance`, los textos de Estilo y que no haya niveles
(`glassOne`).

## Quien pide otra cosa

- **Menos transparencia** (en los ajustes del móvil): la barra, opaca y sin desenfoque, y sin gota.
- **Más contraste**: con un contorno marcado.
- **Menos movimiento**, o Ajustes → Reducir animaciones: todo cambia de golpe, también la marca.
- **Un navegador sin desenfoque**: la barra, opaca.

## Pruebas

- `tests/cristal.py`, en el navegador y con datos sintéticos: la app publicada, igual; qué lleva vidrio en cada pantalla, y que lo demás es opaco;
  la barra, que no se mueve al desplazarse; las páginas, el botón de volver y su título; las ventanas y el menú ☰; que todo se lee con blanco
  puro detrás; lo que hace al tocarlo; las esquinas; que la barra es la misma con cualquier nivel guardado, que no cambia; Clásico, sin
  animaciones y con menos transparencia; en inglés y en 320 px.
- `tests/gota.py`, con el reloj de la página parado y movido fotograma a fotograma: el toque, el arrastre y el gesto que se cancela; que la
  pestaña se pinta antes del viaje; un fotograma largo; lo que dibuja, comparado con la barra; sin WebGL; y si el móvil se queda sin memoria
  gráfica a medias.
- El contraste, las zonas táctiles y los tamaños, en `tests/contrast.py`, `tests/a11y.py` y `tests/layout.py`, que recorren todas las pantallas.

## Cómo volver atrás

Borrar esta carpeta, `src/js/i18n/en-cristal.js`, `src/css/pruebas/cristal.css`, `pruebas/cristal.js`, `pruebas/parches/16-cristal.json`,
`tests/cristal.py` y `tests/gota.py`. Vuelve el Cristal de la app publicada. No hay datos guardados que cambien. Para quitar solo la gota, basta
con no cargar `gota.js` en `index.js`: queda la burbuja.

## Para llevarlo a la app publicada

Con autorización: los parches, en sus módulos, con `import` en lugar de `ffP`; `index.js`, `gota.js` y `lienzo.js`, a `profile/`; y los estilos,
en `css/90-glass` y `css/93-glass-shapes`, en lugar de los que sustituyen. Los niveles, fuera del todo: `GLASS_LEVELS`, `GLASS_INFO` y
`A.glassLevel` de `profile/appearance`, sus frases en inglés y `S.glassLastLevel`; `S.glassLevel` se queda en 0 o en 3. Antes hay que decidir el tema claro: aquí solo hay oscuro
([profile/tema](../tema/README.md)), y estos valores están pensados para él.
