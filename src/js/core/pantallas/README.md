# El paso de una pantalla a otra, con fluidez (versión de pruebas)

Solo en la versión de pruebas (<https://victorroma01.github.io/Fitflow/pruebas/>), desde el 22-12-2026. El propietario pidió
optimizar la fluidez entre pantallas (y el recorrido: [system/recorrido](../../system/recorrido/README.md)), y el 24-12, optimizar la app
al máximo: entonces se midió cada cambio en el simulador del iPhone y se rehízo lo que más tardaba ([más abajo](#lo-medido)). La app
publicada no cambia: en ella, casi todo cambia de golpe.

## Qué se ve

| Cambio | Antes | Ahora |
| --- | --- | --- |
| De una pestaña a otra | De golpe, y la nueva salía a la altura a la que estaba la otra | Al momento, como en las apps del iPhone: lo que se mueve es la marca de la barra. Al volver a una con la barra, sigue donde se dejó; la que se abre por primera vez, o desde otro sitio (una tarjeta, «atrás»), sale desde arriba |
| Overview y Evolución del peso | De golpe | Entran por la derecha (0,38 s), con la pestaña debajo; al volver (0,34 s), se van por donde vinieron y la pestaña está debajo, quieta, donde se dejó |
| Una página (Programas, Librería, Registros, Ajustes…) | Entraba, con cada tarjeta moviéndose por su cuenta; al cerrarla, desaparecía | Entra entera y, al cerrarla, se va por la derecha |
| De una página a otra suya (Ajustes → Estilo, un programa, un grupo de la Librería) y de vuelta | De golpe | Entra por encima de la de antes y, al volver, se va y la descubre, en el mismo punto |
| El botón fijo de una página («Cambiar plan de entrenamiento», «Crear workout»…) | Aparecía poco a poco, también cada vez que se tocaba algo de la página | Entra y se va con su página, y al tocar algo se queda quieto |
| Una ventana de abajo (la ficha de un ejercicio, cambiarlo, apuntar una medida…) | Subía al abrirse y, al cerrarla, desaparecía | Baja al cerrarse. Si solo cambia lo de dentro, no vuelve a subir |
| Empezar un entreno y salir de él | De golpe | La pantalla nueva sale de lo oscuro: un velo que se aclara (0,2 s) |
| Elegir algo en el menú ☰ | El menú desaparecía, se veía la pestaña un instante y entraba la página | El menú se queda debajo hasta que la página llega; si no abre ninguna, se cierra como con su ✕ |
| Contestar un aviso («¿Salir sin guardar?») | Desaparecía | Se apaga (0,16 s) mientras empieza lo que se ha elegido |

Además:

- **Nada espera a la animación.** La pantalla nueva está puesta desde el primer momento, como siempre: se puede tocar mientras llega.
  Con otro toque a medias, el cambio en curso acaba al momento y empieza el siguiente.
- **Deslizar para volver** (`core/swipe`) sigue igual: la página va con el dedo y, al soltarla, no se anima otra vez. Overview y Evolución del
  peso van ahora como las demás, sin que el iPhone tenga que pintarlas en cada movimiento del dedo ([cómo](#lo-que-el-iphone-pinta-de-más)).
- **En una pantalla más ancha que la app** (un iPad, un ordenador, el móvil tumbado), donde la app va en el centro, Overview sale también de
  un velo y las páginas se funden: deslizándose, empezarían ya a la vista, a un lado, y las de debajo asomarían por el otro.
- **En la Librería**, al volver de la ficha de un ejercicio, la lista sigue donde estaba, por abajo que esté (antes volvía arriba del todo).
- **Con el recorrido abierto**, las pantallas cambian sin moverse: es él quien lleva la vista de un sitio a otro.
- **Sin animaciones**, de golpe, como antes: si el usuario las ha quitado (Ajustes → Reducir animaciones) o lo pide su sistema.

## Cómo funciona por dentro

| Archivo | Qué |
| --- | --- |
| `index.js` | El motor (`ptRun`), lo que se va (`screenLayer`, `pageApart`) y dónde se ve mientras tanto (`ptStage`), qué paso toca en cada cambio (`ptHow`) y los enganches que llaman los parches, en `globalThis.ffPruebas`. |
| `src/css/pruebas/pantallas.css` | Las capas y sus niveles, y lo que se quita mientras algo se mueve: la animación de cada tarjeta y los desenfoques. |
| `pruebas/pantallas.js` | La entrada de la versión de pruebas. |

**Cómo se pasa de una a otra.** La app pinta la pantalla nueva en su sitio, igual que siempre (`#app` o `#sh`). Lo que había no se
borra: se queda a la vista sin que se pueda tocar, sin el foco y sin que lo lean los lectores de pantalla (`inert`, `aria-hidden`). Después
se mueven las dos a la vez y, al acabar, lo de antes se quita. Así el resto de la app no se entera: `#app`, `#sh`, «atrás» y el foco están ya
como van a quedar.

**Lo que se va, según qué sea:**

- **Una página que deja su sitio a otra** no cambia de sitio ni de aspecto. Es la nueva la que se pinta en otro elemento, igual y por delante en
  `#sh` (`pageApart`), para que sea la que encuentra quien busque la página (`$('#sh .sheet')`). Así la de antes conserva su capa, que ya está
  pintada, y solo hay que moverla. Hasta el 24-12-2026 sus nodos pasaban a una capa nueva, y el iPhone la pintaba otra vez entera justo al
  empezar a moverse.
  **WebKit también la pinta entera si cambia su nivel (`z-index`), su sombra o si se marca como `inert`**, aunque no se note nada: por eso el nivel se
  le pone a la nueva (`oldPage`: uno más si la tapa, uno menos si queda debajo; del 9 al 11), la sombra del borde la llevan siempre, también
  quietas, y lo que evita que se toque es una capa transparente, encima de ella y con ella. `tests/pantallas.py` comprueba que nada cambia en la que
  se deja.
- **La pestaña debajo de Overview y de Evolución del peso, y lo que se cierra** sí pasan a una capa fija (`screenLayer`, `sheetWill`), colocados igual y en
  el mismo punto: `#app` y `#sh` tienen que seguir siendo los mismos elementos. Lo que se cierra y el velo se ven en `ptStage`, una capa que está
  siempre y que no pinta nada suyo.
- **De una pestaña a otra no hay capa**, ni nada que se mueva: se pinta la nueva y ya está.
- **El entreno sale de un velo** del color del fondo (`screenVeil`). Un fundido entre las dos pantallas obligaba a pintarlas en capas suyas y
  la nueva, otra vez al acabar; el velo es un color liso, que no hay que pintar.

**Por qué no se atasca:**

- Solo se mueven `transform` y `opacity` de capas ya pintadas, con la API de animaciones del navegador: no se coloca ni se pinta nada en
  cada fotograma, y duran lo mismo a 60 fotogramas por segundo que a 30 (el modo de bajo consumo del iPhone).
- Una página, o una ventana de abajo, se mueve entera. Antes, cada tarjeta y cada fila tenían su animación: abrir Registros eran más de 800
  pintados, y en «Añadir alimento» había sesenta filas animándose a la vez, cada una en su capa.
- Sin desenfoques mientras algo se mueve: en el iPhone, mover una capa con `backdrop-filter` puede dejarla en negro (I-20).

### Lo que el iPhone pinta de más

WebKit, el motor de Safari, pinta otra vez cosas que no han cambiado, y en un cambio de pantalla eso es casi todo el tiempo. Se midió el 24-12-2026 en
el simulador del iPhone, parando el programa cada vez que pintaba algo grande y mirando quién lo había pedido
([los números](../../../../docs/tecnica/rendimiento.md#lo-que-se-pintaba-de-más)). Al tocar este módulo o sus estilos:

- **Una página no puede medir un %** (`height:100%`). Cada cosa que se añade o se quita a su lado en `#sh`, como la página de la que se viene, la da por
  cambiada, y se pinta entera. Mide lo que la pantalla por sus bordes (`top:0` y `bottom:0`).
- **Cuando una capa aparece o se quita, se pinta lo que hay debajo.** Por eso `#sh` y `ptStage` son en el iPhone dos capas que están siempre: lo de
  debajo son ellas, que no pintan nada, y no la pestaña. Y cada cosa que llevan va en una capa suya (`will-change`); si no, se pintaría en la de ellas.
  Solo en el iPhone y el iPad (`html.ios`): en Chrome no hace falta, y el texto de las ventanas perdería nitidez. **Sin nada dentro no miden nada**:
  `core/swipe` escucha en `#sh` el dedo que baja una ventana, y si ocupara la pantalla, el iPhone esperaría a la app cada vez que se empieza a
  desplazar una pestaña.
- **Al colocar algo que se acaba de cambiar de sitio, también se pinta lo que hay debajo**, sin contar con esas capas. `offStage` lo coloca fuera de la
  pantalla, donde no hay nada, y lo devuelve a su sitio antes de que se vea.
- **Nada puede ir por debajo de todo** (`z-index:-1`). La pestaña que se ve debajo de Overview iba ahí, y entonces `<html>` y `<body>` necesitan una capa
  cada uno, tan altas como la página. Va en el 0, y Overview, en el 1.
- **Cambiarle el estilo a `<html>` o a `<body>`** (`overflow`, el fondo) pinta la página entera.
- **Lo que entra por su cuenta se pinta dos veces**: en una capa suya al empezar y, al llegar, en la de quien lo lleva. Pasaba con las opciones del menú ☰, que entran de
  una en una: casi todo lo que tardaba en abrirse. Desde el 01-01-2027 cada una va en su capa desde que sale (`will-change`), y quien las lleva, con la opacidad entera:
  con una milésima menos, había que juntarlas aparte en cada fotograma. Se ve igual, comparado imagen a imagen, y el tirón más largo al abrirlo es la mitad
  ([los números](../../../../docs/tecnica/rendimiento.md#al-usarla)).
- **Mover `#app` con `left`**, como hace la app publicada para que su botón siga fijo mientras se desliza con el dedo, obliga a colocarla y a pintarla en
  cada movimiento. Aquí va con `transform`, con el botón y su fundido dentro (`screenGrab`, `pinFixed`).

Y dos cosas que valen en cualquier navegador:

- **Preguntar lo que mide algo, o ponerle `scrollTop`, obliga a colocar la página en ese momento.** Lo que mide la que se deja se mira antes de tocar nada
  (`pageWill`), y a una recién puesta no se le pide que suba: ya está arriba (`pageAtTop`).
- **Una regla como `.clase *`, o algo que se hereda como `pointer-events`**, hace calcular otra vez los estilos de todo lo que lleva la página. En el
  iPhone, además, pinta otra vez cada cosa que tenga una foto de fondo, como las tarjetas de Programas. A la que se deja no se le cambia nada, y a la
  que se ve otra vez se le pone `still` antes de que se calcule nada (`pageReady`).

**Con Cristal, una página tapa la pestaña de la que sale**, como las del iPhone: su fondo es liso. Hasta el 23-12-2026 dejaba ver un
14 % de la pestaña, desenfocada, y al deslizarse iba lisa. En el iPhone del propietario, al llegar no volvía el desenfoque y Perfil se
leía detrás de Datos biométricos. El vidrio queda para lo que flota: la barra, las ventanas de abajo, los avisos.

**`ptNow`** es el cambio en curso, y solo hay uno. `ptSettle` lo acaba ya; `fresh` dice que aún no se ha pintado su primer fotograma, y
`whole`, que lo que se va tapa la pantalla. Sirven para un caso: cerrar una página y cambiar de pestaña en el mismo toque (el recorrido
lo hace) se ve como un solo cambio, el de la página. Si el navegador no avisa del final, porque la app pasa a segundo plano a medias, un
temporizador lo acaba igual.

**Lo que se va, para la app ya no está** (`pick`, desde el 25-12-2026). La app publicada da por hecho que la página que se cierra o que deja su sitio a otra
desaparece en el momento. Muchas piden algo a la nube y, al llegar, se pintan otra vez solo si aún se encuentran (`if ($('#adm')) sheet(…)`). Aquí siguen a la vista
un tercio de segundo, y si la respuesta llegaba justo entonces, la página volvía a salir encima de la nueva: pasaba al ir deprisa de Cuenta a «Eliminar cuenta».
Por eso `$` (`core/util`, con un parche) no encuentra nada de lo que se va. Quien lo busque de otra forma (`document.querySelector`) sí lo ve.

**Los botones fijos de abajo.** El de Overview («Empezar entreno») está dentro de `#app`, y un elemento fijo dentro de una capa que se
mueve deja de serlo: mientras se desliza se queda en su sitio dentro de la página (`pinFixed`) y después vuelve a quedar fijo. Los de las
páginas los pone `core/ui` fuera de ellas, en `#sh`, y al cambiar de página los quita: `pageWill` los guarda antes, y se mueven con la suya,
en la capa que va encima de ella (`oldPage`).

**Las listas largas** no saltan. El navegador no coloca las filas que no se ven: cuenta con un alto aproximado hasta que se ven (`.item-split`,
con `content-visibility`, en `css/61-anatomy-folds`), y lo que medían lo olvida al mover una página de sitio o pintarla otra vez. Con muchas
filas por encima, la lista quedaba dos o tres más abajo. Antes de cada cambio se apunta lo que mide cada una (`rowSizes`) y después se le pone
(`keepRows`); medirlas todas de nuevo costaría unos 100 ms con 700 entrenos en Registros.

**El menú ☰ y los avisos** no llevan parches: el módulo amplía sus acciones, `A.menuItem` y `A.dialogAnswer`. Lo que queda a la vista es una
copia, y no el aviso mismo, porque `core/boot` espera a que uno de los suyos se quite de la página para recargarla.

Los parches (`pruebas/parches/15-pantallas.json`, veintitrés):

| Módulo | Enganche | Cuándo |
| --- | --- | --- |
| `core/render` | `paintScreen(h, from, to)` | `R()` pinta una pantalla distinta de la de antes |
| `core/ui` | `sheetWill(s, p, h)` | Antes de abrir, cambiar o cerrar una hoja |
| `core/ui` y `routines/builder` | `pageOpen(s)` | Se abre una página desde una pestaña («Workout personalizado» se abre por su cuenta, sin `fullPage`) |
| `core/ui` | `pageWill(p, same, h)` | Va a cambiar lo que lleva la página abierta: apunta lo que hace falta de la de antes y dice en qué elemento se pinta |
| `core/ui` | `pageNew(p, nodes)` | Otra página en lugar de la abierta: dónde se pinta, y adónde van los nodos de la de antes cuando deje de verse |
| `core/ui` | `pageReady(p, back)` | La página nueva ya tiene lo suyo y aún no ha recibido el foco: si es la de antes, que se ve otra vez, queda tal cual |
| `core/ui` | `pageAtTop(p)` | Alguien pide que la página suba arriba del todo: si se acaba de poner, ya lo está |
| `core/ui` | `pageIn(p)` y `pageBack(p, y)` | Se ha entrado en una subpágina, o se ha vuelto de ella (al punto `y`) |
| `core/ui` | `pageStep(p)` | La misma página se ha pintado de nuevo: si con eso entra en un paso suyo (`data-back`), o vuelve de él, se pasa como entre dos páginas |
| `core/swipe` | `settle` y `byFinger(go)` | Empieza un gesto; y lo que hace al soltarlo, que ya no hay que animar |
| `core/swipe` | `screenGrab(app, off)` | El dedo coge Overview o Evolución del peso: van en su capa, con su botón dentro |
| `library/browse` | — | La «←» de la ficha de un ejercicio ya no lleva la lista arriba del todo |

Sin el módulo, cada parche deja la app como estaba, salvo el de la Librería.

## Lo medido

- El 24-12-2026, en el simulador del iPhone, cada cambio de pantalla: los fotogramas que se pierden, antes y después, y qué se probó y no
  sirvió ([Rendimiento](../../../../docs/tecnica/rendimiento.md#la-versión-de-pruebas-al-máximo-el-24-12-2026)).
- El 22-12-2026, antes y después, con muchos datos y la CPU cuatro veces más lenta, como un móvil
  ([Rendimiento](../../../../docs/tecnica/rendimiento.md#la-fluidez-de-la-versión-de-pruebas-el-22-12-2026)). Se repite con
  `python3 tests/perf_pantallas.py`.

## Pruebas

`tests/pantallas.py`, en el navegador y con la cuenta de prueba. Cada cambio se mira en el acto, a medias (con la animación parada en un
punto) y al acabar:

- la app publicada, de golpe y sin capas;
- Overview y Evolución del peso, las pestañas, las páginas, las subpáginas, los grupos de la Librería, las ventanas de abajo y el
  entreno: de dónde viene cada cosa, dónde se queda la de antes y que al acabar no queda nada de ella;
- la página que se deja, que es el mismo elemento de antes y no una copia; y las filas de una ventana, que no se animan una a una;
- lo que obligaría al iPhone a pintar de más: las páginas llevan siempre un `transform`, miden lo que la pantalla sin un % y no se colocan antes de tiempo;
  `#sh` y `ptStage`, con la clase del iPhone, están siempre, vacías y sin estorbar;
- la lista de la Librería, muy abajo y con un alto aproximado que no acierta, no salta al abrir una ficha, al volver ni al irse;
- mientras una página se mueve, ni desenfoque ni tarjetas animándose una a una; con Cristal, tapa la pestaña también al llegar; su botón
  fijo, con ella;
- el menú ☰, quieto debajo de la página que abre o cerrándose como con su ✕, y sus opciones, cada una en su capa; y un aviso contestado, que se apaga;
- toques seguidos, veinticuatro rondas al azar de seis, la mitad con las capas del iPhone: siempre acaba en la pantalla del último y sin restos;
- en una pantalla de 1180 px, Overview, con el velo, y las páginas, con un fundido, sin moverse;
- deslizar para volver, también si se empieza con la página a medio entrar; y Overview y Evolución del peso, que van con el dedo en su capa, con su botón y
  la pestaña debajo;
- sin animaciones, por el sistema y por Ajustes: ninguna capa y todo en su sitio; sin errores de página.

## Cómo volver atrás

Borrar esta carpeta, `src/css/pruebas/pantallas.css`, `pruebas/pantallas.js` y `pruebas/parches/15-pantallas.json`. Vuelven los cambios
de golpe. El recorrido sigue funcionando igual.

## Para llevarlo a la app publicada

Con autorización: este módulo y lo que dicen sus parches. El módulo importa `core/ui`, así que no se puede importar desde él sin cerrar un
ciclo: los enganches seguirían en un objeto (como los registros `A`, `C` y `U` de `core/registry`) en lugar de en `ffPruebas`, y en
`routines/builder` bastaría con abrir la página con `fullPage`. Sus estilos, detrás de los de las hojas y de Cristal (`css/90-glass`).
