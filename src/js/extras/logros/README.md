# Los logros (versión de pruebas)

Solo en la versión de pruebas (<https://victorroma01.github.io/Fitflow/pruebas/>), desde el 24-12-2026. El propietario pidió llevar los logros
de Perfil al Dashboard, como en otra app de entrenamiento del iPhone, y crear logros exclusivos, «por ejemplo entrenar el Día 1 de nuevo año o
el día de Navidad del año en curso». Ese mismo día mandó sus propias medallas para los 39 (25 permanentes y 14 exclusivos), en el estilo que llama
«Elite Metal × Collector Edition». La app publicada no cambia: sigue con los logros en Perfil, con su lista y sus medallas.

## Qué se ve

### En el Dashboard

Debajo de las cuatro cifras, el título **Logros**, con **Ver todos** a la derecha, y una tarjeta con la **última medalla**: su imagen, su nombre, el día
en que se consiguió y cuántas se llevan, contando las exclusivas. (En la app que sirvió de modelo, ese número son puntos; StrataFit no tiene.) Sin
ninguna todavía, sale la primera, en gris, y cómo se consigue.

**La víspera y el día de una exclusiva**, debajo de la medalla hay una línea que lo avisa («Mañana: Navidad 2026»). Cuando se consigue, se va.

### La página

La abren «Ver todos» y la tarjeta. Arriba, la **próxima exclusiva**, en grande: qué día es y cuánto falta. Después, dos partes que no se confunden:

- **25 permanentes**: cuántos se llevan y el que más cerca está, y todos en el orden del catálogo, como en un álbum. Los conseguidos, a color y con su
  día; los que faltan, en gris y casi transparentes, para que se vea la silueta, con lo que se lleva de cada uno («41 / 100») y su barra.
- **14 exclusivos**, en una tarjeta con el filo dorado: primero los que se tienen, con su fecha, y después los que vienen, con un candado y la suya.
  Todos llevan el año en la placa.

Al tocar una medalla se abre en grande en una ventana, con su categoría, cómo se consigue y cuándo se consiguió, cuánto falta o qué día es. La de una que
ya se tiene lleva **Celebrar**, que repite su celebración.

### La celebración

Al ganar una medalla, se abre a pantalla completa y se celebra. Lo pidió el propietario el mismo día, primero para las exclusivas y después también para
las permanentes, y la vio en vídeo antes de publicarla.

- **La medalla sube girando**, en tres dimensiones: tiene grosor, y por detrás lleva grabados el logo, su nombre y la fecha. A las nueve décimas de segundo
  llega de frente, y en ese momento salta todo: la luz, los rayos y el confeti. La luz corre por el metal al girar, y al quedarse quieta es su imagen, tal cual.
- **Salta lo que le toca** (`PARTY`, en `confeti.js`): cada día señalado, lo suyo (copos en Navidad, corazones en San Valentín, pétalos en Primavera,
  murciélagos en Halloween, las pavesas de la hoguera en San Juan, fuegos artificiales en Año Nuevo y Nochevieja); y cada permanente, confeti de su metal,
  con fuegos artificiales para Leyenda. Lo que pasa por detrás de los textos se ve menos, para que se lean.
- **Se puede tocar**: con un toque da una vuelta entera, y con el dedo se gira hasta verle la otra cara; al soltarla, vuelve de frente.
- **A los dos segundos está todo**, y se puede cerrar desde el primero. A los seis y medio se para, y no vuelve a pintar hasta que se toca.
- **Cuándo**: al acabar un entreno, encima de su resumen, y también al registrar cardio, un WOD o unas medidas. Espera a que no haya otra ventana, ni un
  entreno en marcha, ni el recorrido.
- **Cuáles**: las exclusivas de hoy, todas, y de las permanentes que se ganen a la vez, solo la más difícil. Van una detrás de otra, y lo demás sale en el
  aviso de siempre al cerrar la última. Las de otros días, que se descubren después, solo avisan.
- **Con «Reducir animaciones»**, o si el navegador no puede con ella, la medalla en grande, quieta, con su luz detrás y sin confeti.
- Es una ventana de aviso más: el foco, «atrás» y el lector de pantalla van como en las demás.

### Los exclusivos

Uno por cada día señalado. Solo se consiguen **entrenando ese día**, y cada año trae el suyo, con el año en la medalla: el de Navidad de 2026 es uno, y
el de 2027, otro. Vale cualquier entreno registrado con esa fecha, también de cardio o un WOD.

| Día | Logro | Clave |
| --- | --- | --- |
| 1 de enero | Año Nuevo | `ano` |
| 6 de enero | Reyes | `rey` |
| 14 de febrero | San Valentín | `val` |
| 29 de febrero, los años bisiestos | Día bisiesto | `bis` |
| 20 de marzo | Primavera | `pri` |
| 6 de abril | Día del Deporte (el internacional, de la ONU) | `dep` |
| 1 de mayo | Día del Trabajo | `tra` |
| 24 de junio | San Juan | `sjn` |
| 15 de agosto | Pleno verano | `ver` |
| 31 de octubre | Halloween | `hal` |
| 24 de diciembre | Nochebuena | `nbu` |
| 25 de diciembre | Navidad | `nav` |
| 31 de diciembre | Nochevieja | `nvi` |
| El del primer entreno de la cuenta, desde el año siguiente | Tu aniversario | `ani` |

Se comprueban con los demás: al acabar un entreno, al registrar cardio, un WOD o unas medidas, al abrir la app y al abrir su página. Como se mira la fecha de los entrenos y no el día de hoy, **cuentan también los de antes**: quien entrenó la Navidad pasada
tiene ya la medalla de ese año.

## Las medallas

Son imágenes: `src/assets/badges/<id>.webp`, con los identificadores del catálogo del propietario, que `medallas.js` empareja con la clave de cada logro.
**Las saca de sus láminas `tools/logros.py`**: las encuentra solas, les quita el fondo y las deja todas a la misma escala.

```
python3 tools/logros.py ruta/a/la/carpeta/de/las/láminas --muestra muestra.png
```

- **Las 39 las ha hecho él** (24-12-2026), en láminas de cuatro, a unos 750 px cada una. Las láminas no están en el repositorio.
- **En dos tamaños**: `mini/` (264 px, unos 22 KB cada una) para la cuadrícula y el Dashboard, y la grande (800 px, unos 150 KB) solo al abrir una. La
  grande es la resolución de la lámina: más no hay.
- **El metal es la dificultad** que tiene cada permanente en su catálogo (bronce, plata, oro, platino o leyenda), y la ventana la dice junto a la
  categoría: «Volumen · Plata».
- **El año no va en la imagen.** La placa de una exclusiva está vacía, y el año lo pone la app encima (`.medal-year`) con las cifras de `cifras.webp`,
  grabadas en cada metal: hay una medalla nueva cada año, quien entrenó en Halloween de 2026 tiene la de 2026, y la misma imagen vale para siempre. Esa
  hoja también la hace `tools/logros.py` (`--letra`, con la letra que se quiera).
- **Sin conseguir**, la misma con `filter: grayscale(1) opacity(.35)`, como pidió el propietario.
- **Si una no llega** (sin conexión y sin haberla visto antes), queda una medalla lisa; si falta la grande, se ve la pequeña.
- **Dos arreglos** de lo que venía en las láminas: la primera de 50 km no se usa, que su zapatilla llevaba tres bandas, como las de una marca; y de la
  esfera de la báscula se borran los números, que no tenían sentido.

Al cambiar una imagen no hay que tocar nada más. Antes hubo unas dibujadas en SVG (#142, del mismo día): están en el historial del repositorio.

## Cómo funciona por dentro

| Archivo | Qué |
| --- | --- |
| `index.js` | La sección del Dashboard (`medalCard`), la página (`medalsPage`), la ventana (`A.openMedal`) y los enganches que llaman los parches. |
| `exclusivos.js` | Los días señalados: cuándo cae cada uno, cuáles se han conseguido (`winSpecials`) y los próximos (`nextSpecials`). |
| `medallas.js` | Qué imagen es la de cada logro, de qué metal es, y cómo se pone en la página (`medalArt`) o en la escena (`medalFace`, `medalCrest`), con el año de las exclusivas. |
| `celebracion.js` | Cuáles se celebran (`celebrateToday`) y la cola (`runParties`). Va con la app; lo que pinta la celebración lo pide entonces (`openParty`). |
| `fiesta.js` | La celebración: su ventana, sus textos y cuándo empieza cada cosa (`playParty`). Ella, `escena.js` y `confeti.js` se descargan la primera vez que hay algo que celebrar (28 KB, desde el 01-01-2027: [cómo](../../system/paquete/README.md#lo-que-se-carga-al-usarlo)). Si no llegan, la medalla avisa como las demás. |
| `escena.js` | La medalla en tres dimensiones, su luz y las piezas, pintadas con la tarjeta gráfica en un lienzo (`stageParty`). |
| `confeti.js` | Lo que salta en cada una (`PARTY`): las formas, los colores, de dónde sale cada pieza y a qué velocidad (`partyBits`). |
| `src/assets/badges/` | Las 39 imágenes, en sus dos tamaños, y las cifras del año. `build.py` (`badges_media`) las deja en `assets/badges/`, al lado de la página. |
| `src/css/pruebas/logros.css` | Los estilos. Lo que mide una medalla lo dice el sitio en el que está (`--m`). |
| `src/js/i18n/en-logros.js` | El inglés. |
| `pruebas/logros.js` y `pruebas/parches/19-logros.json` | La entrada de la versión de pruebas y lo que cambia en `dashboard/home`, `extras/achievements` (la página, los exclusivos y qué se celebra) y `profile/analysis`. |

- **Lo guardado no cambia de sitio ni de forma.** Los 25 siguen en `S.achievements`, `{ clave: día }`, y los exclusivos se apuntan ahí mismo, con la clave
  del día y su año (`nav26`) y la fecha del entreno. La app publicada, que usa la misma cuenta, solo mira las claves que conoce: no los cuenta y no los
  borra. En el análisis mensual de la versión de pruebas sí salen, entre los del mes.
- **Lo que cuesta.** Las pequeñas se descargan sin prisa al ver el Dashboard (`warmMedals`, 0,9 MB una vez): así la página se abre ya con ellas. Son
  imágenes sueltas y no miles de trazos, y abrir y cerrar la página cuesta la mitad que con los dibujos.
- **La escena, por qué así.** La primera versión movía capas de la página y pintaba el confeti en dos lienzos, y en el simulador del iPhone perdía uno de
  cada cuatro fotogramas. Ahora es un solo lienzo (WebGL 2) y **todo es función del tiempo**: dónde está la medalla (`poseAt`), la luz (`lightAt`) y cada
  pieza (`BIT_VS`), sin guardar nada de un fotograma al siguiente. El teléfono solo le dice la hora a la tarjeta gráfica. Además:
  - **se prepara antes de abrirse** (`stageParty`), por partes, mientras se ve el resumen del entreno, y la medalla no echa a andar hasta que el teléfono
    ha acabado de abrir la ventana;
  - **el lienzo y sus programas son siempre los mismos** (`keptStage`): un navegador solo deja tener unos pocos a la vez, y así la segunda medalla se abre
    antes. Al cerrar, se queda en un punto y suelta sus imágenes. Por eso va una escena detrás de otra (`stageFree`), y hay que cerrarlas todas (`end`);
  - si aun así va a trompicones, baja sola la resolución (`rough`).

  Medido en el simulador del iPhone, a la resolución completa (tres píxeles por punto): unos 7 ms por fotograma, de media, de los 16,7 que hay, y salen de
  280 a 299 de cada 300.
- **La medalla no es un modelo**: es su foto, por los dos lados de una pared que sigue su contorno (`outline`), así que vale para la redonda, la hexagonal y
  la de las mancuernas. La perspectiva la hace la tarjeta gráfica (`w`, en `MEDAL_VS`): calculada antes, estiraba la foto por la diagonal, y la medalla se
  doblaba al girar (lo vio el propietario en el vídeo; `tests/logros.py` comprueba que es rígida). Y la luz sale de lo clara que es la foto en cada punto, que dice hacia dónde mira el relieve: se le suma solo lo que cambia al
  girar, y por eso de frente es la imagen, sin tocar.

**Para añadir un día señalado**: su fila en `SPECIAL_DAYS` (`exclusivos.js`), con una clave de tres letras que no se repita; su imagen, con la placa
vacía, y su fila en `SPECIAL_BADGES` (`medallas.js`), con su metal; lo que salta al celebrarla, en `PARTY` (`confeti.js`); su inglés; y la tabla de arriba. Una clave no se
cambia nunca: está guardada en las cuentas.

## Pruebas

`tests/logros.py`, con la fecha que toca en cada caso: el Dashboard, los avisos, cada día señalado (los bisiestos y el aniversario incluidos), las dos
partes de la página, las ventanas, que las 39 imágenes llegan en sus dos tamaños, una que falta, una cuenta sin entrenos, el análisis mensual, la
celebración (cuáles, en qué orden, que espera; que la escena acaba siendo la imagen de la medalla y se para sola; el dedo, el giro del móvil, sin
memoria, sin WebGL 2 y con menos movimiento), 320 px, el inglés, y que la app publicada sigue igual, también con un exclusivo guardado. El recorrido enseña la sección (`tests/recorrido.py`), y
`tests/perfil.py` comprueba que ya no está en Perfil. **Las demás pruebas van sin la celebración** (`tests/init.js`): usan la fecha de verdad y, un día
señalado, se abriría encima de lo que se está probando.

## Volver atrás

Borrar `pruebas/logros.js` y `pruebas/parches/19-logros.json`, y en `profile/perfil` devolver la fila de los logros (`profileRows`), con su prueba y su
paso del recorrido. Los exclusivos que ya estén guardados no molestan: nadie los lee.

## Llevarlo a la app publicada

1. En `dashboard/home`, `extras/achievements` y `profile/analysis`, lo que dicen los parches, importando `index.js` en lugar de `ffP`.
2. Las imágenes, en el paquete (`build.py`) y en la precarga del service worker las pequeñas.
3. Quitar lo que deja de usarse: `extras/medals` entero, la lista de `achievementsPage`, la fila de Perfil (`profile/home`) y sus estilos (`.achievement`,
   `.medal.off` y `.medal-row`).
4. Los estilos, a `src/css`; el inglés, con los demás; y `tests/logros.py`, a la parte de la app en `tests/run.sh`.
5. En `docs/funcional/perfil-y-ajustes.md`, los logros pasan a la página del Dashboard.
