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

Al tocar una medalla se abre en grande en una ventana, con su categoría, cómo se consigue y cuándo se consiguió, cuánto falta o qué día es.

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

Se comprueban con los demás: al acabar un entreno, al registrar cardio, un WOD o unas medidas, al abrir la app y al abrir su página. Avisan igual
(«Logro: Navidad 2026»). Como se mira la fecha de los entrenos y no el día de hoy, **cuentan también los de antes**: quien entrenó la Navidad pasada
tiene ya la medalla de ese año.

## Las medallas

Son imágenes: `src/assets/badges/<id>.webp`, con los identificadores del catálogo del propietario (`logros_stratafit.json`), que `medallas.js` empareja
con la clave de cada logro. **Las saca de sus láminas `tools/logros.py`**: las encuentra solas, les quita el fondo y las deja todas a la misma escala.

```
python3 tools/logros.py ruta/a/la/carpeta/del/paquete --laminas ruta/a/las/láminas/ampliadas --tandas ruta/a/las/tandas --muestra muestra.png
```

- **En dos tamaños**: `mini/` (264 px, unos 15 KB cada una) para la cuadrícula y el Dashboard, y la grande (640 px, unos 45 KB) solo al abrir una.
- **Salen de dos sitios.** Las dos láminas del paquete miden 864 × 1152, y cada medalla, de 115 a 165 px: para verlas en grande se ampliaron cuatro
  veces con Real-ESRGAN (`realesrgan-x4plus`, de licencia BSD) antes de recortarlas. Las que el propietario rehízo después vienen en tandas de cuatro,
  a 750 px cada una, y sustituyen a las del paquete (`BATCHES`, en la herramienta): el 24-12-2026, quince.
- **El año no va en la imagen.** Cada exclusiva venía con el de su próxima edición, pero hay una medalla nueva cada año, y quien entrenó en Halloween de
  2026 tiene la de 2026. La herramienta borra el año de la placa y lo escribe la app encima (`.medal-year`): la misma imagen vale para siempre.
- **Sin conseguir**, la misma con `filter: grayscale(1) opacity(.35)`, como pidió el propietario.
- **Si una no llega** (sin conexión y sin haberla visto antes), queda una medalla lisa; si falta la grande, se ve la pequeña.

El metal de cada una es su dificultad en el catálogo (bronce, plata, oro, platino o leyenda), y la ventana la dice junto a la categoría: «Volumen ·
Plata». Al cambiar una imagen no hay que tocar nada más. **La de 50 km no es la de su tanda**: en esa, la zapatilla lleva tres bandas en el lateral, como
las de una marca, y no puede ir en la app. Se queda la del paquete hasta que haya otra.

Antes hubo unas dibujadas en SVG (#142, del mismo día): están en el historial del repositorio.

## Cómo funciona por dentro

| Archivo | Qué |
| --- | --- |
| `index.js` | La sección del Dashboard (`medalCard`), la página (`medalsPage`), la ventana (`A.openMedal`) y los enganches que llaman los parches. |
| `exclusivos.js` | Los días señalados: cuándo cae cada uno, cuáles se han conseguido (`winSpecials`) y los próximos (`nextSpecials`). |
| `medallas.js` | Qué imagen es la de cada logro y cómo se pone en la página (`medalArt`), con el año de las exclusivas. |
| `src/assets/badges/` | Las 39 imágenes, en sus dos tamaños. `build.py` (`badges_media`) las deja en `assets/badges/`, al lado de la página. |
| `src/css/pruebas/logros.css` | Los estilos. Lo que mide una medalla lo dice el sitio en el que está (`--m`). |
| `src/js/i18n/en-logros.js` | El inglés. |
| `pruebas/logros.js` y `pruebas/parches/19-logros.json` | La entrada de la versión de pruebas y lo que cambia en `dashboard/home`, `extras/achievements` y `profile/analysis`. |

- **Lo guardado no cambia de sitio ni de forma.** Los 25 siguen en `S.achievements`, `{ clave: día }`, y los exclusivos se apuntan ahí mismo, con la clave
  del día y su año (`nav26`) y la fecha del entreno. La app publicada, que usa la misma cuenta, solo mira las claves que conoce: no los cuenta y no los
  borra. En el análisis mensual de la versión de pruebas sí salen, entre los del mes.
- **Lo que cuesta.** Las pequeñas se descargan sin prisa al ver el Dashboard (`warmMedals`, 0,6 MB una vez): así la página se abre ya con ellas. Son
  imágenes sueltas y no miles de trazos, y abrir y cerrar la página cuesta la mitad que con los dibujos.

**Para añadir un día señalado**: su fila en `SPECIAL_DAYS` (`exclusivos.js`), con una clave de tres letras que no se repita; su imagen, con la placa
vacía, y su fila en `SPECIAL_BADGES` (`medallas.js`), con la altura de la placa y el color del año; su inglés; y la tabla de arriba. Una clave no se
cambia nunca: está guardada en las cuentas.

## Pruebas

`tests/logros.py`, con la fecha que toca en cada caso: el Dashboard, los avisos, cada día señalado (los bisiestos y el aniversario incluidos), las dos
partes de la página, las ventanas, que las 39 imágenes llegan en sus dos tamaños, una que falta, una cuenta sin entrenos, el análisis mensual, 320 px,
el inglés, y que la app publicada sigue igual, también con un exclusivo guardado. El recorrido enseña la sección (`tests/recorrido.py`), y
`tests/perfil.py` comprueba que ya no está en Perfil.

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
