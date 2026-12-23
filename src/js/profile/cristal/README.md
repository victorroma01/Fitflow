# El estilo Cristal, más cerca del Liquid Glass del iPhone (versión de pruebas)

Solo en la versión de pruebas (<https://victorroma01.github.io/Fitflow/pruebas/>), desde el 23-12-2026. El propietario pidió revisar el
estilo Cristal: más integrado, «como el Liquid Glass de iOS», más fluido y optimizado para la app. Después pidió investigar cómo lo hacen
Apple y las demás apps y aplicarlo a lo que ya había. La app publicada no cambia, ni el estilo Clásico de la de pruebas.

## Qué se ve

**El vidrio es de lo que flota** sobre lo que se lee, no de lo que se lee. Antes lo llevaba casi todo, con brillos y sombras en cada
tarjeta.

- **La barra de pestañas** es una cápsula separada de los bordes. La pestaña abierta va en una burbuja neutra, con su icono y su nombre
  del color de acento. Al cogerla con el dedo se despega: una gota de vidrio más grande que la barra. **Al bajar por la pantalla, la
  barra se encoge** y deja solo los iconos; al subir, al llegar arriba y al tocarla vuelve entera.
- **El botón de volver** de una página es un círculo de vidrio que se queda arriba. Cuando el título grande pasa por debajo, sale en
  pequeño al lado. En Overview, «Atrás» y «Editar», igual.
- **Lo que pasa por debajo de una barra se funde con el fondo**, arriba y abajo, en lugar de cortarse o de leerse detrás.
- **Las ventanas de abajo** van separadas del borde, con las esquinas como las del móvil. La de añadir comida, que ocupa casi toda la
  pantalla, va opaca.
- **El menú del nivel y los filtros de la Librería** son ventanas de vidrio que salen de su botón. **El menú ☰ se queda como era**, con su
  velo a toda la altura. Se probó en una ventana como esas y el propietario prefirió el de antes.
- **Los avisos** (los que preguntan y los breves), con el mismo vidrio.
- **El entreno**: sus mandos, en una barra como la de las pestañas; la cabecera, fundida con el fondo.
- **Las tarjetas, las filas y las páginas**, lisas. Los campos y los botones se ven por su relleno, sin contorno. En un mando partido
  («Bajo, Medio, Alto»), lo elegido es una pieza clara; el color de acento queda para lo que importa: el día, el botón principal.
- **Las casillas de Ajustes**, como los interruptores del iPhone, a la derecha de su fila.
- **Lo que se toca, responde**: el botón de volver y los mandos del entreno crecen y se encienden, la pieza de un interruptor se estira,
  y lo elegido en un mando partido se aclara.
- **Los tres niveles** (Ajustes → Estilo) siguen: de Mínimo, casi opaco, a Máximo, el más transparente.

## Las reglas, y de dónde salen

| Regla | Quién lo dice | Aquí |
| --- | --- | --- |
| El vidrio, solo en los controles y la navegación, que flotan. En lo que se lee, no, ni un vidrio encima de otro. | Apple: [HIG, Materials](https://developer.apple.com/design/human-interface-guidelines/materials) | La lista de arriba. |
| Se tiene que leer con cualquier cosa detrás. | Es lo que Apple ha ido corrigiendo: «Tintado» en [iOS 26.1](https://support.apple.com/en-us/123075) y, en iOS 27, [un regulador](https://www.gearpatrol.com/tech/iphone-ios-27-liquid-glass-slider/) de muy transparente a tintado del todo | El vidrio oscurece lo que deja pasar. Con todo blanco por debajo, y en los tres niveles, el texto conserva un contraste de 4,5 y los iconos, de 3. |
| Lo que se desplaza se funde antes de llegar al borde. | [WWDC25, 219](https://developer.apple.com/videos/play/wwdc2025/219/) | Un degradado bajo la barra, la fila de volver y la banda de arriba. |
| Las esquinas van a la par: la de dentro es la de fuera menos lo que las separa. | [WWDC25, 219](https://developer.apple.com/videos/play/wwdc2025/219/) | Las ventanas y los avisos, de 40 px; sus botones, a 14 y 15 px del borde, de 26 y 25. |
| Al tocarlo se enciende y se flexiona, y un menú sale de su botón. | [WWDC25, 219](https://developer.apple.com/videos/play/wwdc2025/219/) | «Lo que se toca, responde», y el menú del nivel. |
| La barra de pestañas se encoge al bajar y vuelve al subir o al tocarla. | [WWDC25, 284](https://developer.apple.com/videos/play/wwdc2025/284/) | Igual, con una diferencia a propósito: en el iPhone queda solo la pestaña abierta; aquí siguen los cuatro iconos, para cambiar con un toque. |
| Una ventana que crece se vuelve opaca. | [Adopting Liquid Glass](https://developer.apple.com/documentation/TechnologyOverviews/adopting-liquid-glass) | La de añadir comida y todas las páginas. |

**El vidrio no dobla lo de detrás** como el de Apple. En una web haría falta `backdrop-filter:url(#…)`, que Safari no pinta (error 245510 de
WebKit), y simularlo con más capas iría en contra de la fluidez.

## La fluidez

Un desenfoque de fondo es lo que más trabajo da al móvil: se calcula en cada fotograma mientras algo se mueve detrás. Así va en el simulador
del iPhone, en fotogramas por segundo (60 es el máximo), y lo que ocupan de la pantalla las capas que lo llevan (se suma cada una: dos a
pantalla completa son un 200 %). El detalle y cómo se mide, en
[Rendimiento](../../../../docs/tecnica/rendimiento.md#el-estilo-cristal-de-la-versión-de-pruebas-el-23-12-2026).

| | Antes | Ahora | Desenfocado, antes | Ahora |
| --- | ---: | ---: | ---: | ---: |
| Bajar por Workout | 60 | 57 | 9 % | 7 % |
| Bajar por el entreno en marcha | 34 | 52 | 18 % | 7 % |
| Bajar por una página | 59 | 61 | 9 % | 1 % |
| Abrir una ventana de abajo | 26 | 41 | 180 % | 79 % |
| Cambiar de pestaña | 14 | 48 | 9 % | 7 % |
| Un aviso | | | 124 % | 22 % |
| Añadir comida | | | 208 % | 21 % |

- **La sombra y el desenfoque, en capas distintas.** Una sombra en el mismo elemento que el `backdrop-filter` costaba, en el simulador del
  iPhone, más de un cuarto de los fotogramas al bajar. En Chromium no se nota.
- **Nada a pantalla completa lleva desenfoque**, salvo el velo del menú ☰. El fondo oscuro de las ventanas y los avisos oscurece, sin más.
- **Lo que no se ve no trabaja**: debajo de una página, la barra de pestañas no desenfoca.
- **Lo que se mueve, se mueve con `transform` y `opacity`**, que el navegador anima sin volver a colocar ni pintar. La barra encogida es la
  misma, a escala: así va fluida aunque la pantalla esté cargada.
- **Lo que sigue al dedo o entra y sale con una página va sin desenfoque**, como ya se hacía: en el iPhone, mover una capa que lo lleva
  puede dejarla en negro (I-20).
- **Cada tarjeta se pinta con dos filos** de menos de un píxel; antes, con cuatro sombras, dos de ellas muy difuminadas.

## Cómo funciona por dentro

| Archivo | Qué |
| --- | --- |
| `src/css/pruebas/cristal.css` | Todo el aspecto. Cuelga de `html.glass` y va detrás de `css/90-glass` y `css/93-glass-shapes`, que siguen poniendo los colores del texto y las esquinas. |
| `index.js` | Lo que depende de por dónde va la pantalla: encoger la barra (`minTabs`) y saber qué ha pasado por debajo de lo de arriba (`tabScrolled`, `pageScrolled`). |
| `pruebas/cristal.js` | La entrada de la versión de pruebas. |

**Una sola receta.** Cada pieza de vidrio lleva los mismos valores:

| Valor | Qué es |
| --- | --- |
| `--vf`; en las ventanas, `--vh` | El relleno |
| `--vg`; en las ventanas, `--vw` | Lo de detrás: desenfocado (`--vb`), con sus colores más vivos (`--vs`) y más oscuro (`--vn`) |
| `--vi` | La luz del borde |
| `--ve` y `--vd` | Por fuera, un filo oscuro de medio píxel, que la separa de lo claro, y la sombra |

Los niveles solo cambian los números: cuánto relleno, cuánto desenfoque, cuánto se oscurece lo de detrás y cuánta luz lleva el borde.

**La luz del borde** son sombras interiores, sin imágenes ni capas. Una sombra corrida 3 px y encogida otros 3 no se ve en lo recto y
asoma en la esquina: así queda viva arriba a la izquierda y abajo a la derecha, como en el iPhone.

**La sombra y la luz de lo que está siempre a la vista** (la barra, los mandos del entreno y la tarjeta fija de Nutrición) van en su
`::after`, que es una capa aparte (`will-change:transform`). No es un capricho: ver «La fluidez».

**Encoger la barra.** Un solo aviso de desplazamiento, pasivo, que pone o quita la clase `cr-min` de `<html>` cuando se han recorrido 22 px
seguidos hacia el mismo lado. Solo cuenta lo que mueve el usuario (el dedo, su inercia o la rueda): al cambiar de pestaña o volver de
Overview, la app se desplaza sola y la barra no se toca. Con un toque corto espera a que acabe para crecer; si no, un toque en el borde de
una pestaña caería en la de al lado. Al arrastrar la burbuja, `core/tabbar` cuenta desde dónde empieza la barra entera, y no la encogida.

**El título en pequeño** lo pone `core/ui` en la fila de volver (`rowTitle`), ya en el idioma de la app, y los lectores de pantalla no lo
leen dos veces. Sale con la clase `cr-titled` de la página, que se pone al desplazarla. La clase va en la página y no en la fila porque un
ajuste que cambia vuelve a pintar la fila.

**La banda de arriba del iPhone** (`#edge`, css/77-experience) sigue lisa y de lado a lado, que es lo que evita el difuminado del sistema.
El fundido va debajo de ella, en su `::after`.

Los parches (`pruebas/parches/16-cristal.json`; `node tools/parches.js` los lista): la fila de volver en `core/ui`, `library/browse`,
`library/custom` y `library/howto`; su título en `nutrition/goals` y `routines/builder`; la cabecera de `workout/overview` y
`dashboard/weight`; y el nombre de cada pestaña y dónde empieza la barra, en `core/tabbar`.

## Quien pide otra cosa

- **Menos transparencia** (en los ajustes del móvil): las piezas de vidrio van opacas y sin desenfoque.
- **Más contraste**: con un contorno marcado.
- **Menos movimiento**, o Ajustes → Reducir animaciones: todo cambia de golpe, también la barra.
- **Un navegador sin desenfoque**: opacas.

## Pruebas

`tests/cristal.py`, en el navegador y con datos sintéticos:

- la app publicada, igual;
- qué lleva desenfoque en cada pantalla y cuánto ocupa;
- la barra: cuándo se encoge y cuándo no, el toque y el arrastre con ella encogida;
- las páginas: el botón de volver, el título, y que siguen bien tras pintarse otra vez y al volver a ellas;
- las ventanas, al abrirse, con el dedo y al cerrarse; el menú ☰, igual que en la app publicada; los interruptores;
- que todo el vidrio se lee con blanco puro detrás, en los tres niveles; lo que hace al tocarlo; y las esquinas, a la par;
- los tres niveles, Clásico, sin animaciones y con menos transparencia; en inglés y en 320 px.

El contraste, las zonas táctiles y los tamaños, en `tests/contrast.py`, `tests/a11y.py` y `tests/layout.py`, que recorren todas las pantallas.

## Cómo volver atrás

Borrar esta carpeta, `src/css/pruebas/cristal.css`, `pruebas/cristal.js`, `pruebas/parches/16-cristal.json` y `tests/cristal.py`. Vuelve el
Cristal de la app publicada. No hay datos guardados que cambien.

## Para llevarlo a la app publicada

Con autorización: los parches, en sus módulos, con `import` en lugar de `ffP`; `index.js`, a `profile/`; y los estilos, en `css/90-glass` y
`css/93-glass-shapes`, en lugar de los que sustituyen. Antes hay que decidir el tema claro: aquí solo hay oscuro
([profile/tema](../tema/README.md)), y estos valores están pensados para él.
