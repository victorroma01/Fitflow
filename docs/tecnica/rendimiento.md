# Rendimiento

Cómo se mide el rendimiento de StrataFit y lo medido en la V1.0.2 (T-26, dentro de I-17), frente a la V1.0.1, y en las
siguientes, cada una frente a la anterior (la última, la V1.0.4.2, y la revisión técnica del 29-11-2026, publicada sin cambiar
de versión); y la versión de pruebas, antes y después de su revisión del 16-12-2026, de optimizar la fluidez entre pantallas y
la del recorrido, el 22-12-2026, de rehacer el estilo Cristal, el 23-12-2026, de optimizarla al máximo, el 24-12-2026, y de partirla en archivos, el 01-01-2027.

## Cómo se mide

`python3 tests/perf.py A.html B.html` abre cada compilación en Chromium, le pone muchos datos (unos 700 entrenos, el historial de
150 ejercicios con 120 registros cada uno y tres años de comidas: 1,3 MB, varios años de uso diario) y mide:

- **Primer pintado**: desde que empieza a cargar la página hasta que la app se ve (`window.__ffok`), mediana de cinco aperturas.
- **Guardar**: lo que tarda un toque que guarda (el agua del día), sin contar lo que IndexedDB escribe después sin frenar la
  pantalla; mirándolo todo y, desde la V1.0.2, diciendo que solo cambió el núcleo (`saveState('core')`, I-10).
- **Ver qué hay que subir**: lo que calcula la sincronización antes de hablar con Firebase (las huellas de cada elemento).
- **Pintar cada pestaña**: lo que tarda `R()` en volver a pintar la pestaña (con `core/morph`, cambiando solo lo distinto).
- **Abrir Registros** (desde la V1.0.3): la página más larga de la app, con una fila por entreno (700).

`python3 tests/perf_uso.py A.html B.html` (01-01-2027) dice **en qué se va el tiempo**: al abrirla, con 4G y sin contar la red; en 26 acciones seguidas, cuánto es del
código y cuánto del navegador (calcular estilos, colocar, pintar) y la tarea más larga; y si hace algo sin tocarla. Para la versión de pruebas hay otras dos, del paso entre
pantallas (`tests/perf_pantallas.py`) y del estilo Cristal (`tests/perf_cristal.py`).

No es una prueba que pase o falle: los números dependen del ordenador, así que solo valen para comparar dos compilaciones medidas
seguidas en el mismo. Por eso las mide por turnos (A, B, A, B…) y da la mediana de las vueltas (`PERF_ROUNDS`, 3 si no se dice).
Una compilación anterior a la V1.0.2 recibe los mismos datos con sus claves cortas (`hist`, `wt`…). En un iPhone, todo tarda varias
veces más.

## Medido en la V1.0.2

Medido el 12 de noviembre de 2026 en el ordenador de desarrollo (Chromium en Linux), con 1,3 MB de datos: mediana de 5 vueltas,
alternando la V1.0.1 y la V1.0.2. Por debajo de 1 ms, la diferencia entre dos vueltas es mayor que la que hay entre versiones.

| Medida | V1.0.1 | V1.0.2 | Diferencia |
| --- | ---: | ---: | --- |
| Primer pintado | 86 ms | 98 ms | +12 ms: las partes se leen de IndexedDB, que es asíncrono (I-04) |
| Guardar, mirándolo todo | 6,7 ms | 6,9 ms | Igual |
| Guardar, diciendo qué cambió | — | 0,4 ms | Unas 17 veces menos: el agua, las comidas, la pestaña, el día elegido, el peso y la apariencia (I-10) |
| Ver qué hay que subir | 2,6 ms | 2,8 ms | Igual |
| Pintar Workout | 0,6 ms | 0,9 ms | Igual (menos de 1 ms) |
| Pintar Nutrición | 0,6 ms | 0,8 ms | Igual (menos de 1 ms) |
| Pintar Dashboard | 7,1 ms | 5,8 ms | Igual o algo menos |
| Pintar Perfil | 1,0 ms | 1,1 ms | Igual |

En resumen: lo que más se repite al usar la app (anotar agua o una comida, cambiar de pestaña o de día) guarda en menos de 1 ms
aunque haya años de datos, y escribir en IndexedDB ya no frena la pantalla; pintar sigue igual de rápido. A cambio, abrir la app
tarda unos 12 ms más (en un iPhone, del orden de 50 ms) porque las partes se leen de IndexedDB, que no tiene el límite de unos
5 MB de localStorage. Durante un entreno, marcar series guarda solo el entreno en curso (`workout/resume`), como antes.

## Medido en la V1.0.3

Medido el 13 de noviembre de 2026 en el mismo ordenador y con los mismos datos: mediana de 5 vueltas, alternando la V1.0.2 y la
V1.0.3. La auditoría de la V1.0.3 ([informe](auditoria-1.0.3.md)) añadió cálculos (una sola regla para las marcas, la semana de
Nutrición, la validación de los datos al arrancar), así que se midió para ver que nada fuera más lento, y con el perfil de CPU
de Chromium se buscó en qué se iba el tiempo.

| Medida | V1.0.2 | V1.0.3 | Diferencia |
| --- | ---: | ---: | --- |
| Primer pintado | 111 ms | 112 ms | Igual (en 20 aperturas alternas: 106 y 106 ms), con más datos validados al arrancar |
| Guardar, mirándolo todo | 7,0 ms | 6,6 ms | Igual |
| Guardar, diciendo qué cambió | 0,5 ms | 0,5 ms | Igual |
| Ver qué hay que subir | 3,1 ms | 3,1 ms | Igual |
| Pintar Workout | 1,0 ms | 1,0 ms | Igual |
| Pintar Nutrición | 0,7 ms | 1,0 ms | +0,3 ms: la semana (siete barras y las medias) |
| Pintar Dashboard | 6,1 ms | 4,3 ms | Un 30 % menos |
| Pintar Perfil | 1,0 ms | 1,1 ms | Igual |
| Abrir Registros (700 entrenos) | 115 ms | 35 ms | Más de 3 veces menos |

Lo que se encontró con el perfil y se corrigió:

- **Registros** tardaba 115 ms en abrirse con 700 entrenos (en un iPhone, del orden de medio segundo): casi dos tercios se iban
  en escribir las fechas, porque `toLocaleDateString` crea un formato de fecha nuevo en cada llamada, y hay dos por entreno.
  Ahora cada formato se crea una vez y se reutiliza (`fmtDate`, en `core/util`).
- **Dashboard**: en cada pintado se calculaba el lunes de la semana de cada entreno guardado (para la racha), creando dos fechas
  y un texto por entreno. El lunes de un día no cambia nunca: ahora se recuerda (`mondayKey`, en `core/calc`). Las fechas de la
  línea de récords y de la gráfica usan también el formato reutilizado.

El resultado que se pinta es el mismo carácter a carácter: `tests/samehtml.py` compara el HTML de las 47 pantallas antes y después,
y `tests/calc.test.mjs` compara `fmtDate` con `toLocaleDateString` y `mondayKey` con la cuenta directa en todos los días de dos años.

Además, al arrancar con datos nada da un salto en la pantalla (layout shift 0, que comprueba `tests/layout.py`).

## Medido en la V1.0.32

Medido el 17 de noviembre de 2026 con los mismos datos: mediana de 5 vueltas, alternando la V1.0.31 publicada y la V1.0.32. Este
ordenador no es el de la V1.0.3: solo valen comparadas entre sí las dos columnas. La V1.0.32 trae 25 fotos de portada nuevas y
el fondo del inicio de sesión. En el archivo único van incrustadas (pesa 1,58 MB, unos 420 KB más); en el paquete instalable
son archivos aparte, que el service worker guarda en la primera actualización (unos 315 KB más) y que no se cargan al arrancar.
Desde esta versión se mide también el buscador de la Librería.

| Medida | V1.0.31 | V1.0.32 | Diferencia |
| --- | ---: | ---: | --- |
| Primer pintado | 115 ms | 113 ms | Igual |
| Guardar, mirándolo todo | 7,1 ms | 6,6 ms | Igual |
| Guardar, diciendo qué cambió | 0,5 ms | 0,5 ms | Igual |
| Ver qué hay que subir | 20,7 ms | 9,9 ms | La mitad: la huella de cada elemento se recuerda con su texto |
| Pintar Workout | 1,0 ms | 1,0 ms | Igual |
| Pintar Nutrición | 1,0 ms | 1,0 ms | Igual |
| Pintar Dashboard | 4,9 ms | 5,0 ms | Igual |
| Pintar Perfil | 1,1 ms | 1,1 ms | Igual |
| Buscar en la Librería (cada letra) | 3,9 ms | 3,2 ms | Un 18 % menos: el texto de búsqueda y el ejercicio de cada fila, sin recorrer la lista |
| Abrir Registros (700 entrenos) | 33 ms | 33 ms | Igual |

Con el perfil de CPU de Chromium: mirar qué hay que subir se iba casi todo en recalcular la huella de cada elemento (recorrer su
texto entero), aunque no hubiera cambiado; buscar un ejercicio por su nombre juntaba la biblioteca con los propios y la
recorría entera, en doce sitios, una vez por fila en las listas y en las figuras; y el buscador quitaba otra vez las tildes de
los 551 ejercicios en cada letra. Lo que se pinta es lo mismo carácter a carácter: `tests/samehtml.py` compara el HTML de 106
pantallas antes y después. El arranque no ha cambiado: casi todo es esperar a IndexedDB y lo que hace el navegador (leer el
código, los estilos y colocar la página), no el código de la app.

## Medido en la V1.0.4

Medido el 27 de noviembre de 2026 con los mismos datos, después de la [optimización](revision-1.0.4.md#optimización-y-limpieza):
mediana de 5 vueltas, alternando la V1.0.31 publicada y la V1.0.4. Desde esta versión se mide **el paquete que se publica**
(`dist/app/index.html`, con su service worker), que es lo que abre quien usa la app; el archivo único lleva ahora incrustados
el motor de las figuras 3D, el inglés y las 150 fotos (pesa 2,9 MB) y tarda más en pintar la primera vez (167 ms frente a 139
en una medida de 3 vueltas), pero solo lo usan las pruebas. En el paquete, lo que se carga al arrancar es algo menos que en la
V1.0.31 (540 KB de código frente a 562); el motor 3D (unos 350 KB) y el inglés se descargan la primera vez que hacen falta.

| Medida | V1.0.31 | V1.0.4 | Diferencia |
| --- | ---: | ---: | --- |
| Primer pintado | 101 ms | 88 ms | Algo menos |
| Guardar, mirándolo todo | 7,2 ms | 7,1 ms | Igual |
| Guardar, diciendo qué cambió | 0,5 ms | 0,5 ms | Igual |
| Ver qué hay que subir | 19,2 ms | 9,8 ms | La mitad (desde la V1.0.32) |
| Pintar Workout | 0,5 ms | 0,5 ms | Igual |
| Pintar Nutrición | 1,0 ms | 1,0 ms | Igual |
| Pintar Dashboard | 4,5 ms | 4,9 ms | Igual (menos de medio milisegundo) |
| Pintar Perfil | 1,0 ms | 1,1 ms | Igual |
| Buscar en la Librería (cada letra) | 3,7 ms | 2,1 ms | Un 43 % menos (desde la V1.0.32) |
| Abrir Registros (700 entrenos) | 34,2 ms | 33,6 ms | Igual |

El primer pintado varía mucho de una medida a otra: en otra de 3 vueltas, con el ordenador más ocupado, salió al revés (114 y
127 ms). Por debajo de unos 15 ms, la diferencia entre dos medidas es mayor que la que hay entre versiones. Con el perfil de
CPU de Chromium (que lo hace todo algo más lento), casi todo el arranque es del navegador (leer el código y los estilos,
colocar la página y pintarla); de la app, unos 25 ms: leer de IndexedDB las partes del estado (unos 9), comprobar los datos
(`core/repair`, unos 6) y el primer pintado (`R()`, unos 8).

Después de esa medida, a petición del propietario, dos cambios más (el mismo día, con los mismos datos; mediana de 9 a 15
veces):

| Medida | Antes | Después |
| --- | ---: | ---: |
| Abrir Registros (700 entrenos): el código | 32,4 ms | 4,3 ms |
| Abrir Registros: hasta que se ve pintada | unos 70 ms | unos 15 ms |
| Comprobar los datos al abrir (`core/repair`) | 2,8 ms | 1,5 ms |

Registros se pinta por tandas de 60 (al llegar al final, o con «Ver más registros», la siguiente): abrirla ya no depende de
cuántos entrenos hay, y con todas las tandas el HTML es el mismo que antes, carácter a carácter. La comprobación de los datos
no se salta, aunque nada haya cambiado: casi todo su tiempo era el historial de cada ejercicio (todas sus series), donde ahora
cada valor solo se reescribe si no es ya un número válido y las técnicas se buscan en un `Set` hecho una vez. Con lo poco que
tarda, saltarla ahorraría un milisegundo y dejaría sin revisar unos datos que pudo cambiar otra versión de la app.
`tests/perf.py` la mide ahora suelta («comprobar los datos»).

## Medido en la V1.0.4.2

Medido el 28 de noviembre de 2026 con los mismos datos, después de la [optimización](revision-1.0.4.md#la-1042): mediana de 5
vueltas, alternando el paquete de la V1.0.4.1 publicada y el de la V1.0.4.2. Al arrancar se cargan 540 KB de código (546 en la
V1.0.4.1): los entrenos a la carta y el entreno rápido se descargan al abrirlos.

| Medida | V1.0.4.1 | V1.0.4.2 | Diferencia |
| --- | ---: | ---: | --- |
| Primer pintado | 100 ms | 92 ms | Igual (en otra medida, 120 y 106) |
| Guardar, mirándolo todo | 7,7 ms | 8,2 ms | Igual |
| Guardar, diciendo qué cambió | 0,6 ms | 0,7 ms | Igual |
| Ver qué hay que subir | 11,3 ms | 11,9 ms | Igual |
| Pintar Workout | 0,6 ms | 0,7 ms | Igual |
| Pintar Nutrición | 1,0 ms | 1,1 ms | Igual |
| Pintar Dashboard | 4,5 ms | 4,8 ms | Igual |
| Pintar Perfil | 1,4 ms | 1,2 ms | Igual |
| Buscar en la Librería (cada letra) | 2,3 ms | 1,5 ms | Igual |
| Abrir Registros (700 entrenos) | 4,2 ms | 3,9 ms | Igual |
| Comprobar los datos | 1,7 ms | 2,1 ms | Igual |

Todas las diferencias están por debajo de lo que cambia una medida de otra. Lo nuevo de la versión no se nota en estas medidas:
el entreno rápido monta su propuesta en 0,3 ms de mediana (32 casos de 15 a 90 min, en Node; el más lento, 4 ms), y sus
preguntas y la página del temporizador WOD se pintan cambiando solo lo distinto (`core/morph`).

## Medido en la revisión técnica del 29-11-2026

Con los mismos datos, después de la [revisión técnica](revision-1.0.4.md#revisión-técnica-del-29-de-noviembre), antes de publicarla:
mediana de 7 vueltas, alternando el paquete de la V1.0.4.2 publicada, el de la revisión y otra vez el publicado (una copia del
mismo), para ver cuánto cambia una medida de otra con la misma compilación. Al arrancar se cargan 535 KB de código (542 en la
V1.0.4.2): Administración se descarga al abrirla.

| Medida | V1.0.4.2 | Revisión | V1.0.4.2, otra vez | Diferencia |
| --- | ---: | ---: | ---: | --- |
| Primer pintado | 97 ms | 100 ms | 112 ms | Igual: la misma compilación da 15 ms de diferencia |
| Guardar, mirándolo todo | 7,4 ms | 7,4 ms | 7,5 ms | Igual |
| Guardar, diciendo qué cambió | 0,5 ms | 0,6 ms | 0,6 ms | Igual |
| Ver qué hay que subir | 10,6 ms | 11,6 ms | 11,3 ms | Igual |
| Pintar Workout | 0,6 ms | 0,7 ms | 0,6 ms | Igual |
| Pintar Nutrición | 1,1 ms | 1,1 ms | 0,9 ms | Igual |
| Pintar Dashboard | 4,6 ms | 5,6 ms | 5,4 ms | Igual |
| Pintar Perfil | 1,4 ms | 1,1 ms | 1,0 ms | Igual |
| Buscar en la Librería (cada letra) | 1,5 ms | 1,8 ms | 2,5 ms | Igual |
| Abrir Registros (700 entrenos) | 4,1 ms | 4,2 ms | 5,0 ms | Igual |
| Comprobar los datos | 2,4 ms | 1,9 ms | 2,2 ms | Igual |

La revisión no buscaba ir más deprisa en estas medidas, que ya eran pequeñas, sino arreglar fallos, dar tipos estrictos a lo que
guarda y entrena, y cargar menos al arrancar; y no las empeora. Y hay un reloj menos: el de la cuenta atrás de la cabecera, que
despertaba la app cuatro veces por segundo aunque no hubiera entreno (la cuenta va ahora en el paso del otro reloj).

## La versión de pruebas, el 16-12-2026

Medido el 16 de diciembre de 2026 antes y después de su [revisión](../../pruebas/README.md#el-rendimiento): la versión de pruebas
publicada (huella 7fa2c20c65) y la nueva, por turnos, con los datos de `tests/perf.py`. Es lo que abre quien prueba, la app en una
sola página y sin service worker; quien usa la app abre el paquete, que no cambia. Con la CPU 4 veces más lenta (como un móvil),
el arranque se mide hasta que la app se ve, y cada pantalla, desde el toque hasta que se ve pintada, en caliente (las miniaturas
de las figuras ya dibujadas y guardadas), alternando las dos.

| Medida | Antes | Después | Diferencia |
| --- | ---: | ---: | --- |
| La página | 3,78 MB | 1,98 MB | La mitad: las 181 fotos e iconos (1,3 MB) van aparte, en `img/` |
| Lo que se descarga (la página, comprimida) | 2,00 MB | 0,66 MB | Un 67 % menos; cada foto, al verse |
| Primer pintado | 199 ms | 150 ms | Un 25 % menos |
| Primer pintado, CPU x4 (mediana de 5) | 756 ms | 511 ms | Un 32 % menos |
| Primer pintado, CPU x4 y red 4G (9 Mbps y 85 ms, sin comprimir; mediana de 3) | 4.270 ms | 2.293 ms | Casi la mitad |
| Abrir Dashboard la primera vez, CPU x4 (mediana de 6; la peor) | 93 ms (143) | 74 ms (85) | Los datos del idioma ya no se cargan ahí |

Lo demás queda igual: guardar, ver qué hay que subir, pintar cada pestaña, buscar en la Librería, abrir Registros y comprobar los
datos (`tests/perf.py`, mediana de 5), y, con la CPU x4, abrir el Overview, la Librería, Programas o Registros y empezar un
entreno (las diferencias, menores que lo que cambia una medida de otra de la misma compilación).

Lo que más tarda la primera vez que se hace en un móvil es dibujar las miniaturas de las figuras 3D: con la CPU x4, cada una,
de 50 a 100 ms, y arrancar el motor, unos 250 ms. Se dibuja cada una una sola vez y queda guardada (`extras/pictures`), así que
no se ha tocado.

## La fluidez de la versión de pruebas, el 22-12-2026

Medido el 22 de diciembre de 2026 antes y después de optimizar el [paso entre pantallas](../../src/js/core/pantallas/README.md) y el
[recorrido](../../src/js/system/recorrido/README.md): la versión de pruebas publicada ese día (huella 3c8a4307e1) y la nueva
(b50afec21e), por turnos, con `python3 tests/perf_pantallas.py ANTES DESPUÉS`: los datos de `tests/perf.py` y la CPU 4 veces más lenta,
como un móvil. Los números, de la medida más baja a la más alta de las repetidas. «Pintados» y «pintar» se miden sin frenarla.

| Medida | Antes | Después | Diferencia |
| --- | ---: | ---: | --- |
| Un paso del recorrido, hasta que todo se queda quieto | 721-735 ms | 359-364 ms | La mitad |
| Un paso del recorrido, hasta que se ve el texto nuevo | 166-169 ms | 21-28 ms | El texto está puesto en el acto |
| Abrir Registros: veces que se pinta | 757-786 | 12 | Se mueve la página, y no cada tarjeta |
| Abrir Registros: lo que se tarda en pintar | 50-72 ms | 9-11 ms | Unas seis veces menos |
| Abrir Programas y Ajustes: veces que se pinta | 22 y 12 | 4 y 4 | Lo mismo que en Registros, con menos tarjetas |
| El primer fotograma tras tocar, en los 14 cambios medidos | 20-57 ms | 18-78 ms | Parecido |
| Fotogramas perdidos en todo el recorrido (28 cambios de paso) | 37-50 | 28-59 | Igual: cambia más de una medida a otra que de una versión a otra |
| Fotogramas perdidos en un cambio de pantalla, de media | 1,4 | 2,4 | Uno más, con la CPU frenada |

En ninguna de las dos hay tareas largas (más de 50 ms sin poder contestar a un toque) en esos cambios.

**Lo que cuesta.** Lo que antes cambiaba de golpe (las pestañas, Overview, volver y cerrar una página) ahora se anima, con dos pantallas a
la vez durante un cuarto de segundo o algo más: de ahí el fotograma perdido de más, casi siempre al empezar, y de 2 a 5 ms más de pintado en
cada cambio. Al abrir Dashboard son unos 9 ms, porque Chromium repinta en cada fotograma el desplegable de «Progreso por ejercicio». La
pantalla nueva se puede tocar igual de pronto que antes.

**Dónde se iba el tiempo.** En el recorrido, el foco perseguía a lo iluminado un 20 % en cada fotograma, después de cambiar el texto y de
desplazarse la página, y su capa oscura era una sombra enorme que se repintaba entera cada vez. En las páginas, cada tarjeta tenía su
animación de entrada. No se ha probado en un iPhone de verdad: los números sirven para comparar las dos versiones en el mismo ordenador.

## El estilo Cristal de la versión de pruebas, el 23-12-2026

Se rehízo dos veces ese día ([cómo es ahora](../../src/js/profile/cristal/README.md)). Por la mañana, con el vidrio en lo que flota: la barra,
las ventanas, los avisos y el botón de volver. Por la noche, solo en la barra. Todo está medido en el nivel Medio.

### Por la noche: el vidrio, solo en la barra

Antes es la versión de pruebas de esa tarde (huella 8ecf74562a). La segunda y la tercera columna son lo que ocupan de la pantalla todas las capas
con desenfoque, sumadas; la cuarta y la quinta, lo que cuesta juntar las capas durante 90 fotogramas seguidos de desplazamiento
(`PERF_ROUNDS=2 python3 tests/perf_cristal.py ANTES DESPUÉS`, en Chromium y sin tarjeta gráfica: vale la proporción, no el número).

| Pantalla | Desenfocado, antes | Ahora | Juntar las capas, antes | Ahora |
| --- | ---: | ---: | ---: | ---: |
| Workout | 7 % | 7 % | 256 ms | 210 ms |
| Nutrición | 21 % | 7 % | 472 ms | 221 ms |
| Dashboard | 7 % | 7 % | 264 ms | 212 ms |
| Entreno en marcha | 7 % | 7 % | 263 ms | 205 ms |
| Programas | 1 % | nada | 167 ms | 116 ms |
| Librería, un grupo | 1 % | nada | 164 ms | 118 ms |
| Ventana de abajo | 79 % | 7 % | | |
| Aviso | 22 % | 7 % | | |
| Añadir comida | 21 % | 7 % | | |
| Menú ☰ (el mismo) | 191 % | 191 % | | |

En el simulador del iPhone 17 Pro con iOS 26.2, en un Mac con chip de Apple de GitHub y con datos inventados: fotogramas por segundo (60 es el
máximo), la mediana de entre 8 y 12 vueltas. Esta vez tocó una máquina más rápida que por la mañana: vale comparar las columnas, no las dos tablas.

| Qué | App publicada | Antes | Ahora |
| --- | ---: | ---: | ---: |
| Bajar por Workout, por el Dashboard o por el entreno en marcha | 60 | 60 | 60 |
| Bajar por Nutrición | 57 | 59 | 60 |
| Bajar por la lista de añadir comida | 49 | 60 | 60 |
| Abrir una ventana de abajo | 6 | 54 | 56 |
| Cerrarla | 47 | 55 | 57 |
| Abrir un aviso | 60 | 60 | 60 |
| Cambiar de pestaña con un toque | 57 | 52 | 48 |
| Arrastrar por la barra | 60 | 60 | 60 |

Al cambiar de pestaña se pierden unos fotogramas mientras se pinta la nueva. La gota espera a que acabe y viaja después, para que se note menos.
Mandarla dibujar le cuesta al procesador menos de una décima de milisegundo por fotograma. El primer dibujo, que tarda más, se hace al abrir la
app, sin que se vea: en este ordenador, sin tarjeta gráfica, el del primer toque baja de unos 23 ms a unos 8, como los demás.

### Por la mañana: el vidrio, en lo que flota

Antes es la versión de pruebas con la huella dbbd57d187.

**En el navegador.** En el ordenador de desarrollo, con `PERF_ROUNDS=2 python3 tests/perf_cristal.py ANTES DESPUÉS`, en 402 × 844. El porcentaje es lo que
ocupan de la pantalla todas las capas con desenfoque, sumadas. Los milisegundos, lo que cuesta juntar las capas durante 90 fotogramas
seguidos de desplazamiento; aquí no hay tarjeta gráfica, así que vale la proporción, no el número.

| Pantalla | Capas y pantalla, antes | Ahora | Juntar las capas, antes | Ahora |
| --- | ---: | ---: | ---: | ---: |
| Workout | 1, 9 % | 1, 7 % | 138 ms | 113 ms |
| Nutrición | 2, 23 % | 2, 21 % | 273 ms | 226 ms |
| Dashboard | 1, 9 % | 1, 7 % | 145 ms | 117 ms |
| Entreno en marcha | 2, 18 % | 1, 7 % | 219 ms | 120 ms |
| Programas | 1, 9 % | 1, 1 % | 193 ms | 69 ms |
| Librería, un grupo | 1, 9 % | 1, 1 % | 190 ms | 69 ms |
| Ventana de abajo | 3, 180 % | 2, 79 % | | |
| Menú ☰ (el mismo) | 3, 193 % | 3, 191 % | | |
| Aviso | 3, 124 % | 2, 22 % | | |
| Añadir comida | 4, 208 % | 2, 21 % | | |

**En el simulador del iPhone.** El navegador de aquí es Chromium, y el del iPhone, WebKit, que junta las capas a su manera. Por eso se ha medido también en el simulador del
iPhone 17 Pro con iOS 26.2, en un Mac con chip de Apple de GitHub, con la app a pantalla completa y datos inventados. Son fotogramas por
segundo (60 es el máximo), la mediana de entre 3 y 12 vueltas.

| Qué | App publicada | Antes | Ahora |
| --- | ---: | ---: | ---: |
| Bajar por Workout | 60 | 60 | 57 |
| Bajar por el Dashboard | 60 | 59 | 55 |
| Bajar por Nutrición | 34 | 28 | 34 |
| Bajar por el entreno en marcha | 30 | 34 | 52 |
| Bajar por la lista de añadir comida | 33 | 60 | 60 |
| Bajar por una página (Programas) | 61 | 59 | 61 |
| Abrir una ventana de abajo | 3 | 26 | 41 |
| Cerrarla | 36 | 40 | 49 |
| Volver de una página | 54 | 50 | 55 |
| Cambiar de pestaña | 51 | 14 | 48 |

En Workout y en el Dashboard se perdían unos pocos mientras la barra se encogía o volvía a crecer, que ya no lo hace; el resto del tiempo iba
a 60.

**La sombra, en su capa.** La primera versión del Cristal nuevo iba más lenta que la de antes al bajar por las pestañas, aunque en Chromium
fuera al revés. Quitando cosas de una en una en el simulador (un Mac sin tarjeta gráfica, que lo exagera), salió la causa: la sombra de la
barra estaba en el mismo elemento que su desenfoque. Con la sombra y la luz del borde en una capa suya (su `::after`), se ve igual:

| Fotogramas por segundo al bajar | Workout | Dashboard | Entreno |
| --- | ---: | ---: | ---: |
| La sombra, con el desenfoque | 34 | 31 | 24 |
| En una capa suya | 46 | 46 | 33 |
| Sin sombra | 49 | 48 | 35 |

No se ha probado en un iPhone de verdad. El simulador sirve para comparar versiones entre sí.

## La versión de pruebas, al máximo, el 24-12-2026

El propietario pidió optimizarla al máximo. Esta vez se midió cada cambio de pantalla en el simulador del iPhone 17 Pro con iOS 26.2, en un Mac con
chip de Apple de GitHub y con datos inventados, porque el iPhone usa WebKit y tarda en cosas distintas que Chromium. Antes es la versión de pruebas del
día anterior (huella 6bd5adaa3b).

Lo que cuenta la tabla es **el tiempo que la pantalla se queda parada** en cada cambio: lo que se retrasa, sumado, cada fotograma que tarda más de 25 ms
(lo normal son 16,7). Es la mediana de las vueltas de cada versión, por turnos: ocho en cada uno de dos Mac. Se hizo en dos partes; estos son los
números después de la segunda, que quitó [lo que se pintaba de más](#lo-que-se-pintaba-de-más).

| Cambio | Antes | Ahora |
| --- | ---: | ---: |
| Cambiar a Nutrición | 293 ms | 54 ms |
| Cambiar a Dashboard | 284 ms | 65 ms |
| Cambiar a Perfil | 206 ms | 44 ms |
| Cambiar a Workout | 262 ms | 46 ms |
| Empezar un entreno | 268 ms | 98 ms |
| Marcar una serie | 38 ms | 56 ms |
| Marcar otra | 26 ms | 36 ms |
| Acabarlo | 260 ms | 74 ms |
| Abrir Overview | 142 ms | 134 ms |
| Moverlo con el dedo | 466 ms | 90 ms |
| Volver de Overview | 106 ms | 86 ms |
| Evolución del peso | 106 ms | 94 ms |
| Volver de ella | 171 ms | 78 ms |
| Abrir Programas | 114 ms | 68 ms |
| Abrir uno de ellos | 154 ms | 64 ms |
| Volver a la lista | 146 ms | 56 ms |
| Cerrar Programas | 62 ms | 36 ms |
| Abrir la Librería | 90 ms | 50 ms |
| Abrir un grupo | 220 ms | 72 ms |
| Abrir la ficha de un ejercicio | 434 ms | 84 ms |
| Volver al grupo | 294 ms | 40 ms |
| Volver a los grupos | 189 ms | 52 ms |
| Cerrar la Librería | 66 ms | 53 ms |
| La ventana «Cómo se hace» | 136 ms | 127 ms |
| Cerrarla | 53 ms | 40 ms |
| Abrir el menú ☰ | 266 ms | 307 ms |
| Abrir Ajustes | 69 ms | 32 ms |
| Ajustes → Estilo | 114 ms | 36 ms |
| Estilo → Ajustes | 71 ms | 36 ms |
| Cerrar Ajustes | 41 ms | 25 ms |
| Abrir «Añadir alimento» | 690 ms | 70 ms |
| Cerrarla | 78 ms | 66 ms |
| **Todos juntos** | **5 931 ms** | **2 280 ms** |

**No es un iPhone de verdad.** Es un simulador en una máquina virtual, que no dibuja como la tarjeta gráfica de un móvil, y de una vuelta a otra una
misma versión cambia hasta un 30 %. Los números sirven para comparar las dos columnas, no para saber cuánto tarda un iPhone. Abrir Overview y el menú ☰
tardan lo mismo que antes: ahí la diferencia es solo lo que varía la máquina.

**Marcar una serie tarda más: uno o dos fotogramas, también al repetirlo.** Se pinta lo mismo que antes. Probado por partes, solo desaparece si las
flechas de la serie en curso vuelven a pintar la página sin parar, como hacían; quitarlas del todo no lo cambia. Lo más probable es que sea lo que le
cuesta a la máquina volver a dibujar cuando estaba parada. A cambio, el entreno en marcha no gasta mientras no pasa nada, así que se queda así.

### Dónde se iba el tiempo

En WebKit, casi todo es **pintar**, y se pintaba lo mismo dos y tres veces:

- **Al fundir dos pantallas**, cada una se pinta en una capa suya y la nueva, otra vez al acabar, cuando la capa se quita. Las pestañas ya no se
  funden y el entreno sale de un velo de color liso ([core/pantallas](../../src/js/core/pantallas/README.md)).
- **Al mover los nodos de una página a otro elemento**, la página se pinta entera otra vez. Ahora la que se deja se queda en el suyo y la nueva va en
  otro. También se pinta entera si a su elemento le cambian el nivel (`z-index`), la sombra o `inert`, aunque no se note: no se le cambia nada, y lo que
  evita que se toque es una capa transparente puesta encima.
- **Al empezar a moverse algo sin `transform`, y al pararse**: si un elemento pasa de no tener ninguno a tenerlo, o al revés, también se pinta entero.
  Las páginas, las ventanas y las piezas del menú ☰ llevan ahora siempre uno que no las mueve. Al abrir Programas o «Añadir alimento», eso solo quita,
  de media, más de un tercio de lo que se perdía.
- **El mapa muscular** de la ficha de un ejercicio son ochenta formas rellenas con degradados y tramas: entre 100 y 300 ms cada vez que se abría o se
  volvía de ella. El cuerpo gris y la trama se dibujan una vez y se guardan como imagen ([extras/mapa](../../src/js/extras/mapa/README.md)). (Desde el
  30-12-2026 la ficha lleva solo el mapa pequeño, sin trama: [library/ficha](../../src/js/library/ficha/README.md).)
- **En «Añadir alimento»**, sesenta filas se animaban a la vez, cada una en su capa. Sube la ventana, de una pieza.
- **La barra**, al crecer con `scale` al tocarla, se pintaba otra vez con cada toque. Creciendo hacia el que mira (`perspective` y `translateZ`), se amplía
  lo que ya está pintado: se ve igual y cambiar de pestaña pierde un tercio menos.
- **El entreno en marcha** pintaba la página entera unas cincuenta veces por segundo mientras no pasaba nada, por las flechas de la serie en curso, que
  cambiaban de color y de sombra. Ahora se enciende una copia, solo con su opacidad (`css/pruebas/entreno`). En Chromium, de 168 ms de trabajo por
  segundo a 4.

### Lo que se pintaba de más

Con lo anterior ya publicado, pasar de una página a otra seguía pintando entre cuatro y seis pantallas enteras, y solo hace falta una. `lldb`, el depurador de
Apple, para el programa cada vez que WebKit va a pintar un trozo grande y dice quién lo ha pedido. En pantallas de móvil pintadas en cada cambio:

| Cambio | Antes | Ahora |
| --- | ---: | ---: |
| Abrir un grupo de la Librería | 4,5 | 2,8 |
| Abrir la ficha de un ejercicio | 6,3 | 2,8 |
| Volver al grupo | 6,4 | 2,8 |
| Cerrar la Librería | 4,4 | 3,6 |
| Cerrar Programas | 6,0 | 3,9 |
| La ventana «Cómo se hace» | 2,1 | 2,1 |
| Cerrarla | 3,9 | 1,6 |

Lo que quedaba por encima de una era siempre lo mismo pintado otra vez, y casi nunca por algo que se viera cambiar: una altura en %, una capa que aparece, una
página recién puesta que se coloca encima de otra, un `z-index` negativo o un estilo heredado. Cada causa y lo que se hizo, en
[core/pantallas](../../src/js/core/pantallas/README.md#lo-que-el-iphone-pinta-de-más). Deslizar para volver de Overview, que recolocaba la página en cada
movimiento del dedo, va ahora como las demás.

### Qué hace el iPhone mientras tanto

`sample`, de macOS, mira mil veces por segundo qué está haciendo un programa. En el simulador, con los dos procesos de Safari que intervienen (el de la
página y el que dibuja), entrando y saliendo de la ficha de un ejercicio durante veinte segundos (unas trece vueltas):

| En qué se va el tiempo | Antes de mirarlo | Ahora |
| --- | ---: | ---: |
| La página, parada hasta que el que dibuja le da un lienzo para cada trama | 301 ms | 0 ms |
| La página, preparando lo que hay que pintar (con lo anterior) | 314 ms | 24 ms |
| El que dibuja, en total | 1.333 ms | 731 ms |
| De eso, los degradados redondos | 520 ms | 45 ms |

Los degradados redondos estaban en los músculos y detrás de cada foto de ejercicio, donde no se veían: la foto los tapa enteros. «Antes de mirarlo» es
la versión nueva sin estos dos cambios.

### Lo que se probó y se dejó como estaba

- **Quitar el desenfoque del menú ☰**: se abriría entre un 15 y un 35 % antes, pero se ve distinto, y el menú se queda como es. (Lo que más tardaba eran sus opciones:
  [el 01-01-2027](#al-usarla) se arregló sin que se vea distinto.)
- **No colocar lo que no se ve** (`content-visibility`) en la lista de alimentos y en las tarjetas de Programas: la primera iba peor; la segunda, igual.
- **Quitar trabajo al cambiar de página** (lo que miden las filas, la capa de los botones, las clases de `<html>`, el paralaje de la de debajo): cada
  cosa por su lado, y juntas, cambian menos que la máquina de una vuelta a otra.
- **La sombra del borde de Overview**, en una tira de degradado en lugar de `box-shadow`; **recortar la pestaña de debajo**, y **pasar de golpe a la
  página nueva, sin deslizarla**: alternadas en la misma página, tardan lo mismo. La animación no cuesta nada; lo que cuesta es pintar.
- **Overview sin su copia de la barra de abajo**: abriría unos 30 ms antes, pero la barra desaparecería de golpe.
- **Partir el código en archivos**, como en la app publicada. Ese día no, porque la dirección de la versión de pruebas está dentro de la que atiende el service worker de la
  publicada, que buscaría esos archivos en otra carpeta y serviría copias viejas. [Se hizo el 01-01-2027](#la-versión-de-pruebas-partida-en-archivos-el-01-01-2027), con un
  service worker propio.

Al arrancar no hay nada nuestro que sobre: se va en leer el código y en pintar la primera pantalla.

## La versión de pruebas, partida en archivos, el 01-01-2027

El propietario pidió revisar el código entero y optimizar la app todo lo posible, en el iPhone y en Android, sin quitar ninguna función. Antes es la versión de
pruebas del día anterior.

### Abrirla

Era una sola página de 2,3 MB, que el móvil leía entera cada vez. Ahora va en el formato de la app publicada, partida en archivos y con su service worker
([system/paquete](../../src/js/system/paquete/README.md)). Hasta que se ve la app, con la CPU 4 veces más lenta, como un móvil modesto, y 1,3 MB de datos
guardados; la mediana de siete veces, por turnos (`tests/perf_uso.py --solo=abrir`):

| Qué | Antes | Ahora | La app publicada |
| --- | ---: | ---: | ---: |
| La primera vez, con 4G (9 Mbps y 85 ms) | 1.134 ms | 784 ms | 609 ms |
| Lo que se descarga para abrirla | 784 KB | 388 KB | 245 KB |
| Las siguientes, con 4G | 594 ms | 361 ms | 290 ms |
| Sin conexión | no abre | 361 ms | 290 ms |

Antes, la página se pedía a la red en cada apertura, para saber si había cambiado. Ahora sale de lo guardado, y eso se mira por detrás.

Con la misma CPU, en qué se iba el tiempo, sin contar la red: leer la página (177 ms, y ahora 55) y preparar su código (39 ms, y ahora 43, pero de la parte que hace
falta). Lo que se descarga al abrir pasa de 1.003 a 851 KB de código, sin comprimir, al dejar para cuando se usan el inglés (en español no se descarga), el diagnóstico de
Supabase y la celebración de las medallas. Lo que queda es casi todo del navegador: calcular los estilos y colocar y pintar la primera pantalla.

En los móviles simulados, con todo guardado y sin que la red cuente, depende de lo rápido que vaya el ordenador que los simula. En los lentos abre antes: de 1.416 a 1.190 ms
en Android y de 320 a 277 en un iPhone. En los iPhone de los Mac rápidos, igual: 119 y 119 en uno, y entre 102 y 120 en el otro, antes y ahora. Con un procesador rápido,
leer la página entera se notaba poco: ahí lo que se gana es no depender de la red.

### Al usarla

Para saber en qué se iba el tiempo, cada cosa se midió en iPhone simulados (WebKit, en tres Mac de GitHub) y en un Android simulado quitándole piezas de una en una, por
turnos. Como en [la vez anterior](#la-versión-de-pruebas-al-máximo-el-24-12-2026), lo que se cuenta es el tiempo que la pantalla se queda parada.

| Qué | Por qué | Qué se hizo |
| --- | --- | --- |
| Abrir la ficha de un ejercicio | Su vídeo se preparaba a mitad de la entrada: con él, 146 ms parada en un iPhone y 766 en el Android; sin él, 41 y 422 | El vídeo espera a que la ficha haya llegado; mientras, su portada, que es su primer fotograma ([extras/animaciones](../../src/js/extras/animaciones/README.md#carga-caché-y-memoria)) |
| Abrir el menú ☰ | Cada opción entra por su cuenta, y el iPhone la pintaba dos veces: en una capa suya y, al llegar, en la del menú. Con ellas, 278 ms parada en un iPhone y 568 en otro; sin ellas, 48 y 94 | Van en su capa desde que salen. Se ve igual ([core/pantallas](../../src/js/core/pantallas/README.md#lo-que-el-iphone-pinta-de-más)) |
| La primera ficha que se abría desde Overview o el entreno | Dibujaba su mapa muscular entero: las imágenes solo se preparaban al abrir la Librería | Se preparan también al abrir un Overview o un entreno ([extras/mapa](../../src/js/extras/mapa/README.md)) |
| Empezar un entreno | La pantalla se pintaba dos veces: una sin los pesos de la última vez y otra con ellos | Se rellena antes y se pinta una ([pruebas](../../pruebas/README.md#el-rendimiento)) |
| Cada vez que cambiaban los estilos de la página | La cinta «Versión de prueba» preguntaba por un menú en toda la página (`body:has(…)`): un tercio de lo que costaba mirar qué estilo toca a cada cosa | Pregunta solo donde puede estar |

Cómo queda, con el recorrido entero de 54 cambios de pantalla en los dos iPhone de Mac rápido, que son los que más se parecen a uno de verdad: **el tirón más largo** de esos
dos cambios, la mitad. Lo demás queda como estaba: sumado todo, la pantalla se queda parada lo mismo que antes (2.070 y 2.052 ms en uno; 2.691 y 2.650 en el otro).

| El fotograma más largo | Antes | Ahora |
| --- | ---: | ---: |
| Abrir una ficha desde Overview | 126 y 113 ms | 68 y 72 ms |
| Abrir el menú ☰ | 190 y 273 ms | 97 y 129 ms |

En el iPhone del Mac más lento, con un procesador de Intel, el menú no mejora: unas veces daba un tirón de 700 ms y otras casi ninguno, y ahora da siempre uno de 300. Y en
Android no se nota ninguna de las dos cosas: aquel simulador pinta sin tarjeta gráfica, y va a tirones en todo.

### Lo que se miró y está bien

- **El trabajo de cada pantalla.** En 26 acciones seguidas (las pestañas, Overview, una ficha, un entreno, la Librería, Registros, Ajustes…), con la CPU 4 veces más lenta, el
  código de la versión de pruebas trabaja 216 ms, y el de la publicada, 549; calcular los estilos, colocar y pintar, 984 y 1.576. La tarea más larga, que es lo que la app
  tardaría en contestar a otro toque, es la de empezar un entreno, 54 ms; las demás, 41 como mucho.
- **Sin tocarla, no hace nada**: en trece pantallas, ni un pintado en cuatro segundos, salvo el vídeo de una ficha y el reloj de un entreno.
- **La memoria** no crece al usarla (`tests/memoria.py`), y las búsquedas de la Librería en Supabase tardan 128 ms de media en el servidor (744 la que más).
- **Lo que espera** (a la red, a lo guardado o a un reloj) no toca después una pantalla que ya no está: se buscó en todos los módulos.
- **Hace lo mismo que antes**: ocho paseos al azar de 110 pasos, la misma secuencia en las dos versiones, dejan la misma página y los mismos datos en cada paso. Y otros 28, con
  toques de verdad (en español y en inglés, como iPhone y como Android, con una cuenta normal y con la de administración), unos 4.300 pasos, sin un error.

## Qué se hizo

- **Mirar qué hay que subir (V1.0.32)**: `cloud/sync` recuerda, de cada elemento (un entreno, un día de comidas, el historial
  de un ejercicio…), su texto y su huella. Si el texto es el mismo, la huella también, y no se vuelve a recorrer (`hashText`).
  Un cambio hecho en su sitio cambia el texto y se nota igual (`tests/cloud.py`).
- **Buscar un ejercicio por su nombre (V1.0.32)**: `exByName` (`library/model`) tiene la biblioteca en un índice por nombre,
  que no cambia después de arrancar; los propios, que se renombran en su sitio, se buscan en su lista, que es corta. Da lo mismo
  que recorrer las dos listas (`tests/training.py`).
- **El buscador de la Librería (V1.0.32)**: el texto en el que busca cada ejercicio de la biblioteca (nombre, material, músculos
  y otros nombres, también sin tildes) se calcula una vez; el de los propios, cada vez.
- **Guardar solo lo que cambia (I-10)**: antes, cada guardado pasaba a texto todo el estado para saber qué había cambiado; ahora la
  acción dice qué partes tocó y solo esas se pasan a texto (las demás, en un repaso 2 s después, con la app parada).
- **IndexedDB (I-04)**: escribir las partes ya no frena la pantalla (va en segundo plano y en orden). Leerlas al arrancar es asíncrono:
  el primer pintado espera a tenerlas.
- **Service worker (I-09)**: el código sale de la caché sin volver a pedirlo, así que abrir la app instalada no espera a la red.
- **Pintar sin rehacer** (desde la V1.0.0, `core/morph`) y **estilos sin `style="…"`** (I-14): lo que depende de un dato se aplica
  con el CSSOM al terminar de pintar (`core/dynstyle`).
