# Los logros (versión de pruebas)

Solo en la versión de pruebas (<https://victorroma01.github.io/Fitflow/pruebas/>), desde el 24-12-2026. El propietario pidió llevar los logros
de Perfil al Dashboard, como en otra app de entrenamiento del iPhone; revisar los dibujos de las medallas y mejorarlos; y crear logros
exclusivos, «por ejemplo entrenar el Día 1 de nuevo año o el día de Navidad del año en curso». La app publicada no cambia: sigue con los logros en
Perfil, con su lista y sus medallas.

## Qué se ve

### En el Dashboard

Debajo de las cuatro cifras, el título **Logros**, con **Ver todos** a la derecha, y una tarjeta con la **última medalla**: su dibujo, su nombre, el día
en que se consiguió y cuántas se llevan, contando las exclusivas. (En la app que sirvió de modelo, ese número son puntos; StrataFit no tiene.) Sin
ninguna todavía, sale la primera, en gris, y cómo se consigue.

**La víspera y el día de una exclusiva**, debajo de la medalla hay una línea que lo avisa («Mañana: Navidad 2026»). Cuando se consigue, se va.

### La página

La abren «Ver todos» y la tarjeta. De arriba abajo:

- cuántos de los 25, cuántos exclusivos y el que más cerca está;
- la **próxima exclusiva**, en grande: qué día es y cuánto falta;
- **Conseguidos**, del último al primero, con su día;
- **Por conseguir**, en gris, con lo que se lleva de cada uno («41 / 100»);
- **Exclusivos**, los que vienen, por fecha.

Al tocar una medalla se abre en grande en una ventana, con cómo se consigue y cuándo se consiguió, cuánto falta o qué día es.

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

La forma y el color dicen de qué es cada una, como antes, y el metal, lo difícil que es. Ahora, además, cada nivel lleva más adorno que el
anterior: el bronce va liso; la plata, con puntos en el borde; el oro, con laurel; el platino, con laurel y una estrella; y la amatista (solo
«Leyenda», 250 entrenos), con una corona.

| Familia | Forma | Esmalte | Dibujo |
| --- | --- | --- | --- |
| Entrenos | Moneda con cinta | Violeta | Mancuerna |
| Toneladas | Hexágono | Carmesí | Pesa rusa |
| Rachas | Escudo | Naranja | Llama |
| Récords | Sello de dieciséis puntas | Verde | Trofeo |
| Cardio | Rombo | Azul | Corazón o zapatilla |
| WOD | Octógono | Acero | Cronómetro |
| Comidas | Gota | Lima | Cubiertos |
| Medidas y peso | Cuadrado de esquinas redondas | Rosa e índigo | Cinta métrica y báscula |
| Copia de seguridad | Escudo | Azul claro | Candado |

Las **exclusivas** son un blasón de metal oscuro con un filete del color de su día, un dibujo en dos tonos y una placa con el año. El propietario vio
tres versiones el mismo día y se quedó con la del medio: la primera, con el borde irisado en forma de flor, le pareció blanda, y la segunda, con púas de
acero, demasiado agresiva.

**Sin conseguir**, la misma medalla en gris. No es un filtro (el iPhone lo aplicaría en cada pintada): cada color se cambia por el gris de su luz.

## Cómo funciona por dentro

| Archivo | Qué |
| --- | --- |
| `index.js` | La sección del Dashboard (`medalCard`), la página (`medalsPage`), la ventana (`A.openMedal`) y los enganches que llaman los parches. |
| `exclusivos.js` | Los días señalados: cuándo cae cada uno, cuáles se han conseguido (`winSpecials`) y los próximos (`nextSpecials`). |
| `medallas.js` | Cómo se monta una medalla (`medalArt`): metales, esmaltes, formas, laurel, placa y blasón, y el gris de las que faltan. |
| `dibujos.js` | El dibujo del centro de las 25, del metal de cada una. |
| `escenas.js` | El de las exclusivas, a color. |
| `trazos.js` | La geometría: polígonos con las esquinas redondeadas, estrellas, puntos en un círculo. |
| `src/css/pruebas/logros.css` | Los estilos. |
| `src/js/i18n/en-logros.js` | El inglés. |
| `pruebas/logros.js` y `pruebas/parches/19-logros.json` | La entrada de la versión de pruebas y lo que cambia en `dashboard/home`, `extras/achievements`, `extras/medals` y `profile/analysis`. |

- **Lo guardado no cambia de sitio ni de forma.** Los 25 siguen en `S.achievements`, `{ clave: día }`, y los exclusivos se apuntan ahí mismo, con la clave
  del día y su año (`nav26`) y la fecha del entreno. La app publicada, que usa la misma cuenta, solo mira las claves que conoce: no los cuenta y no los
  borra. En el análisis mensual de la versión de pruebas sí salen, entre los del mes.
- **Una medalla es un SVG que se basta solo.** Cada una lleva sus degradados con un nombre propio, porque la misma puede estar a la vez en el Dashboard, en
  la página y en su ventana.
- **Lo que cuesta.** La página lleva unas cuarenta medallas de unas cuarenta piezas cada una. Al abrirla solo se dibujan las nueve primeras, que son las
  que se ven; las demás, cuando ya ha entrado, de nueve en nueve y sin esperar a que se pinte cada tanda (`drawRest`). Así se abre en la mitad de tiempo. Al
  cerrarla, las que no se ven se vacían antes de moverla (`dropUnseen`, en [`core/pantallas`](../../core/pantallas/README.md)). La del Dashboard se guarda
  dibujada y no se pinta otra vez mientras sea la misma.

**Para añadir un día señalado**: su fila en `SPECIAL_DAYS` (`exclusivos.js`), con una clave de tres letras que no se repita; sus colores en `SPECIAL_LOOKS`
(`medallas.js`); su dibujo en `escenas.js`; su inglés; y la tabla de arriba. Una clave no se cambia nunca: está guardada en las cuentas.

## Pruebas

`tests/logros.py`, con la fecha que toca en cada caso: el Dashboard, los avisos, cada día señalado (los bisiestos y el aniversario incluidos), la página,
las ventanas, los 39 dibujos en color y en gris, el análisis mensual, 320 px, el inglés, y que la app publicada sigue igual, también con un exclusivo
guardado. El recorrido enseña la sección (`tests/recorrido.py`), y `tests/perfil.py` comprueba que ya no está en Perfil.

## Volver atrás

Borrar `pruebas/logros.js` y `pruebas/parches/19-logros.json`, y en `profile/perfil` devolver la fila de los logros (`profileRows`), con su prueba y su
paso del recorrido. Los exclusivos que ya estén guardados no molestan: nadie los lee.

## Llevarlo a la app publicada

1. En `dashboard/home`, `extras/achievements` y `profile/analysis`, lo que dicen los parches, importando `index.js` en lugar de `ffP`.
2. Quitar lo que deja de usarse: `extras/medals` entero, la lista de `achievementsPage`, la fila de Perfil (`profile/home`) y sus estilos (`.achievement`,
   `.medal.off` y `.medal-row`).
3. Los estilos, a `src/css`; el inglés, con los demás; y `tests/logros.py`, a la parte de la app en `tests/run.sh`.
4. En `docs/funcional/perfil-y-ajustes.md`, los logros pasan a la página del Dashboard.
