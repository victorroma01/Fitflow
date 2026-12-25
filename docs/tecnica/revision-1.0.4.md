# Revisión de la V1.0.4 antes de publicarla

Repaso técnico y funcional de la V1.0.4 mientras espera a publicarse (26 de noviembre de 2026), en la rama `pulido-1.0.4`, que
sale de `desarrollo-1.0.32`. Se miró el código, la seguridad, los datos, el rendimiento y el funcionamiento de toda la app, con
más detalle en lo que ha cambiado desde la [revisión de la V1.0.32](revision-1.0.32.md): el motor de las figuras 3D
(`src/fig3d`, unas 9.100 líneas), los textos legales con la aceptación, el consentimiento y «Eliminar cuenta», el inglés, el
equipamiento, la librería en tarjetas y Workout. Lo que aquí se da por comprobado se ejecutó; lo que no, se dice.

En corto: el código sigue limpio, legible y medido, y la app instalable es más rápida que la 1.0.31 publicada. Salió **un fallo
de funcionamiento**, anterior a esta versión y ya corregido: en un día de descanso no se veían la barra de la semana ni los
avisos de la semana de descarga y de rotar los ejercicios.

Después, con la revisión fusionada (#76), un **[segundo repaso](#segundo-repaso)**, más funcional: cada pantalla mirada a
320 y 390 px, en español y en inglés, los nombres largos, más paseos al azar y la memoria al abrir y cerrar lo más pesado.
Salió un fallo de esta versión, sin publicar, en la tarjeta del día de un móvil pequeño, y cuatro detalles de 320 px.

## Qué se miró y cómo

1. **Todo `src/js` con TypeScript**, sin tocar el código y con la búsqueda de variables sin usar dentro de las funciones
   (`noUnusedLocals`): ninguna. Los 150 avisos que da sin los tipos del proyecto no son de fondo: tipos que no puede deducir
   sin anotar (los de `docs/tecnica/tipos.md`), restas de fechas (`Date - Date`, que en JavaScript valen) y `webkitAudioContext`.
   Con los tipos del proyecto (`node tools/types.js`), los 151 módulos, correctos.
2. **Búsqueda de lo frágil** en el código nuevo: cada `JSON.parse` (todos con su `try` o con el `catch` en quien llama), las
   fechas (por día local, `dayKey`), las escuchas y los temporizadores (las de `extras/pictures` se ponen una vez, al cargar el
   módulo), las direcciones `blob:` (las de las miniaturas se guardan para la sesión, como mucho una por ejercicio; las de la
   figura grande se sueltan al terminar) y cada `raw(…)` con algo que no es un literal (solo HTML ya escapado; los textos de
   la gente van escapados, también los de Fallos y sugerencias y Administración).
3. **Código sin usar**: nada (`tools/check.js` en cada compilación; TypeScript, que mira además lo de dentro de las funciones,
   tampoco). Toda acción, cambio y tecla que nombra el HTML (`data-a`, `data-c`, `data-u`, `data-enter`) tiene su manejador.
4. **Tamaño de las funciones**: en `src/js`, 3.032, de las que 55 pasan de 40 líneas y 8 de 80, como en la 1.0.32: el dibujo
   del PDF y de la imagen del resumen, y el guardado y la sincronización, que se leen de arriba abajo. En el motor de las
   figuras, las largas son las familias de posturas (una función por familia, con sus variantes): dibujo, comprobado lote a
   lote con `tools/figuras3d`.
5. **Seguridad**: la prueba de inyección (`tests/security.py`, código HTML en cada texto y número de 52 pantallas, y en una
   copia de seguridad), la política de seguridad (CSP) y los cambios de las reglas de Firestore desde la 1.0.32: la constancia
   de lo aceptado, borrar el propio perfil y los propios avisos, y listar solo los propios.
6. **Datos**: las pruebas al azar del guardado y la sincronización (`tests/syncfuzz.py`) con 50 semillas más que las de la
   batería (de la 11 a la 60, 80 pasos cada una): ningún dato perdido, nada borrado que vuelva, los dos móviles y la nube
   iguales y sin errores. Y el paseo al azar de `tests/walk.py` con dos semillas nuevas.
7. **Rendimiento**: `tests/perf.py` (1,3 MB de datos, 5 vueltas) con la 1.0.31 publicada y con esta, en el paquete que se
   publica y en el archivo único ([abajo](#comprobado)).
8. **Funcionamiento**: Workout en los siete días de la semana, en semanas de descarga y de rotar y editando, con el HTML de
   antes y después de cada cambio comparado; las tarjetas en inglés a 320 y 390 px.

## Lo encontrado

| Id | Prioridad | Qué pasaba | Corrección |
| --- | --- | --- | --- |
| R6 | Medium | **En un día de descanso no salían la barra de la semana ni los avisos de la semana.** Workout añadía la barra («Esta semana · 1 de 5 entrenos»), la tarjeta de la semana de descarga (con «Omitir») y la propuesta de rotar buscando en el HTML la tarjeta del día de entreno; la de descanso es otra y no la encontraba. Al pasar de un día de entreno a uno de descanso, la barra desaparecía y lo de debajo saltaba; y si la semana de descarga se abría en un día de descanso, su hoja de bienvenida no salía hasta tocar un día de entreno. Viene de antes: está igual en la 1.0.31 publicada. | Workout se compone directamente, pieza a pieza (`workoutTab`, en `workout/day`): los días, la barra, los avisos de la semana y la tarjeta del día, sea de entreno o de descanso. En un día de entreno y al editar, el HTML es el mismo que antes (comparado en 17 estados); en uno de descanso, sale lo que faltaba. Prueba fija en `tests/programs.py`, que falla sin la corrección. |
| O2 | — | **Las piezas de Workout se metían buscando un trozo de HTML** (`withWeekBar` y la tarjeta de la descarga: `h.replace('<div class="card hero…')`): cualquier cambio en la tarjeta del día las dejaba fuera sin avisar, que es lo que pasó con la de descanso (R6). | La composición directa de R6: sin buscar en el HTML, cada pieza en su sitio. Sale una función menos (`workoutDayBase`). |
| O3 | — | **Una prueba de las figuras fallaba con el ordenador cargado** («Carrera 1 km: no se detiene en ningún momento del ciclo», una vez, con otra prueba larga a la vez). No es de la app: tras cada dibujo, la figura espera el doble de lo que le ha costado (así un móvil lento no se atasca), y con el reloj de prueba en marcha ese coste es tiempo de verdad: un dibujo más largo que un paso de la medida (52 ms) daba dos momentos iguales. | El ciclo se mide con el reloj de prueba quieto (`tests/figures.py`); sus pasos ya avanzaban a mano. Comprobado alargando cada dibujo a propósito (unos 180 ms, como con el ordenador muy cargado): la medida de antes daba momentos iguales y la de ahora no. |

## Lo que no hacía falta tocar

- **Rendimiento de la app que se publica**: ya es más rápida que la 1.0.31 ([abajo](#comprobado)).
- **El archivo único** (`dist/stratafit.html`) tarda más en pintar la primera vez (189 ms frente a 138): lleva incrustadas, en
  el código, las 38 portadas de los días, las ilustraciones de la librería y los iconos del material (2,9 MB, antes 1,2). No es
  lo que se publica (eso es el paquete, que las descarga aparte y pinta en 119 ms); sirve para las pruebas y para abrir la app
  sin servidor. Sacar las imágenes del código complicaría la compilación para algo que nadie usa a diario.
- **Las funciones largas del motor de las figuras**: partirlas no las haría más claras (son las posturas de cada familia, una
  detrás de otra) y obligaría a volver a verificar los 529 ejercicios.
- **El perfil de la nube lo puede borrar su dueño** (para «Eliminar cuenta»). Una cuenta con una contraseña temporal podría
  borrarlo y crearlo de nuevo para no tener que cambiarla: solo se perjudica a sí misma (el administrador conoce esa
  contraseña) y hace falta hacerlo a mano contra el servidor. No compensa complicar las reglas.

## Comprobado

- **Las pruebas nuevas fallan sin la corrección**: con la compilación de antes, la de R6 falla («en un día de descanso de esa
  semana, también la barra de la semana y la tarjeta con «Omitir»»).
- **Lo mismo que antes donde no debía cambiar nada**: el HTML de Workout en 17 estados (los siete días de una semana normal,
  días de entreno y de descanso de semanas de descarga y de rotar, y editando un día de entreno y uno de descanso) es idéntico
  salvo en los días de descanso, que ganan la barra y los avisos.
- **Rendimiento** (`tests/perf.py`, 1,3 MB de datos, 5 vueltas, en el mismo ordenador):

  | En el paquete que se publica | V1.0.31 | Ahora |
  | --- | --- | --- |
  | Primer pintado | 130 ms | 119 ms |
  | Guardar, mirándolo todo | 9,3 ms | 8,0 ms |
  | Guardar, solo el núcleo | 0,6 ms | 0,6 ms |
  | Ver qué hay que subir | 25,0 ms | 13,1 ms |
  | Buscar en la Librería (cada letra) | 4,8 ms | 2,5 ms |
  | Abrir Registros | 49,0 ms | 46,2 ms |

  Pintar cada pestaña sigue entre 0,5 y 7 ms. El motor de las figuras (unos 350 KB) solo se descarga al dibujar una figura.
- **Datos**: las 50 semillas más de `tests/syncfuzz.py`, correctas.
- **Batería completa** y GitHub (Chrome, Safari, Firefox y el emulador de Firebase), con la
  [solicitud #76](https://github.com/victorroma01/Fitflow/pull/76).

## Lo que no se pudo comprobar

- **En un iPhone y un Android de verdad** (I-01): todo lo de aquí es el navegador de prueba con el tamaño de un móvil.
- **«Eliminar cuenta» contra el servidor de verdad**: se prueba con el emulador de Firebase (`tests/cloud.py`), que no tiene
  el ajuste de Authentication que la permite ([pendiente](#pendiente-antes-de-publicar)).

## Segundo repaso

Tras fusionar la revisión (#76), en la rama `repaso-1.0.4` ([solicitud #77](https://github.com/victorroma01/Fitflow/pull/77)).

### Qué se miró

1. **Cada pantalla, a ojo**: las 52 de `tests/shots.py` a 320 × 568 (en español y en inglés) y a 390 × 844 con el tema claro,
   y además el resumen al terminar un entreno, un grupo de la librería, la hoja del ejercicio de nombre más largo, la semana de
   descarga y la rotación, a 320 y 390 px y en los dos idiomas. Buscando textos cortados, cosas fuera de sitio o una encima de
   otra.
2. **Los nombres largos**: los de los días de todos los programas, en los dos idiomas, a 320 px (ocupan dos líneas como mucho),
   y uno larguísimo, como el de un workout propio.
3. **Robustez**: paseos al azar nuevos (`tests/walk.py`, semillas 21 a 26, 220 pasos cada una) y abrir y cerrar muchas veces lo
   más pesado, midiendo nodos, escuchas y memoria tras recoger la basura.
4. **Código**: las fechas (todas por calendario, también el día del cambio de hora), los números escritos con coma, las
   escuchas y los temporizadores (se ponen una vez, o se quitan al cerrar), y el inglés (`tools/i18n.js --todo`: nada).

### Lo encontrado

| Id | Prioridad | Qué pasaba | Corrección |
| --- | --- | --- | --- |
| R7 | Medium | **A 320 px, los botones de la tarjeta del día quedaban medio fuera** con un nombre de dos líneas, y los hay en los programas («Brazos (bíceps y tríceps)» de Bro Split, «Torso B (hipertrofia)»): 24 px recortados. La tarjeta tenía la forma de su foto con `aspect-ratio` y recortaba lo que no cabía. Es de esta versión (la tarjeta más alta, #75), sin publicar. Y desde 440 px, el tope de 320 px de alto la estrechaba (403 px de ancho, las demás tarjetas 532). | La forma de la foto es su alto mínimo (`min-height`, con el ancho de la página): crece lo justo y, desde 440 px, ocupa el ancho de la página como las demás. Con `overflow: clip` crecía en Chrome, pero no en Safari. El nombre, en dos líneas como mucho, con «…»: uno larguísimo no tapa la foto ni echa los botones. El final de su sombra va en un borde transparente, para que no asome una tercera línea. |
| R8 | Low | **Ajustes, a 320 px: los valores se cortaban a media letra** («Oscuro · C», «Azu»), en inglés casi enteros. El valor era `inline-flex` y `text-overflow: ellipsis` no hace nada en flex. Ya pasaba en la 1.0.31. | El valor es un bloque: lo que no cabe acaba en «…». La muestra del color de acento, a 4 px de su nombre: con 6, «Azul eléctrico» no cabía a 390 px con Inter por un píxel. |
| R9 | Low | **Mi nutrición, a 320 × 568: la fila «Objetivo» se leía a través de «Ajustar a mano»**, translúcido en Cristal, con los dos textos uno encima del otro. Ya pasaba en la 1.0.31. | Los dos botones de abajo van sobre el fondo de la página. |
| R10 | Low | **Recorrido, a 320 × 568: el primer paso tapaba la tarjeta del día.** Con la tarjeta más alta no cabía la explicación ni debajo ni encima, y se ponía encima de lo que explica. | Si la explicación no cabe ni debajo ni encima, se desplaza la página, lo justo para que quepa debajo. |
| R11 | Low | **El texto de ayuda de un campo se cortaba a media letra** (el buscador de la Librería a 320 px: «…músculo o equi»). | Lo que no cabe en un campo acaba en «…». |
| O4 | — | **Dos pruebas no veían lo que decían.** La de la forma de la tarjeta del día daba por buenos los botones a menos de 30 px del borde, también fuera (distancia negativa); y la de los valores de Ajustes exigía «Azul eléctrico» entero a 390 px, que depende de la letra del sistema (en GitHub falló en los tres navegadores). | Los botones, dentro (y prueba nueva con nombres de dos líneas y larguísimos a 320, 390 y 768 px); los valores, enteros o con «…». |

### Lo que se queda como está

- **Los decimales** se quedaron para el propietario, que eligió el punto (26-11-2026): ya van con punto en toda la app,
  también el análisis mensual y su PDF (`fmtN`), Diagnóstico y cuatro textos que los ponían con coma. Los CSV en español
  siguen con coma decimal, la que espera Excel en español.
- **La fecha de «Registrar peso», a 320 px en Chromium**, se corta un poco: el campo de fecha de Chromium calcula su ancho
  menor de lo que ocupa con la letra de la app. Darle su ancho no bastó y en Safari ese campo es otro: se mirará en la prueba
  en Android (I-01).
- **El menú lateral**: sus opciones largas («Rotar ejercicios») pasan por encima del nombre del día, que se ve detrás. Es su
  diseño (un degradado de izquierda a derecha) y se lee (`tests/contrast.py`).

### Comprobado

- **Cada corrección con su prueba, que falla con la compilación de antes**: los valores de Ajustes, el fondo de los botones de
  Mi nutrición, los campos de texto y la tarjeta del día con nombres largos (`tests/features.py`), y el primer paso del
  recorrido a 320 × 568 (`tests/experience.py`).
- **Paseos al azar**: las semillas 22 a 26, sin errores. La 21 se cortó por una recarga de la página mientras el ordenador
  hacía otra prueba; repetida sola, terminó sin errores.
- **Memoria**: 30 vueltas de abrir y cerrar cada una de las 8 pantallas más pesadas (la hoja con figura, la Librería, el
  Overview, Registros, el análisis, Ajustes, empezar y descartar un entreno y las pestañas) y 90 de la hoja con figura (con 6
  ejercicios distintos): los nodos y las escuchas vuelven a lo mismo (1.417 y 68) y la memoria se queda plana (de 6,05 a
  6,32 MB en 75 vueltas: las miniaturas que se guardan para la sesión).
- **Rendimiento**, igual que antes (`tests/perf.py`, 5 vueltas, el paquete que se publica): primer pintado 108 y 104 ms,
  abrir Registros 37 y 35 ms; el resto, dentro del ruido.
- **Con la tarjeta nueva**: el contraste de cada portada (`tests/covers.py`) y de los 40.248 textos de 32 configuraciones
  (`tests/contrast.py`), los tamaños de pantalla (`tests/layout.py`) y el recorrido (`tests/experience.py`), correctos.
- **Batería completa** y GitHub (Chrome, Safari, Firefox y el emulador de Firebase), con la solicitud #77.

## Optimización y limpieza

El 27 de noviembre, a petición del propietario y en la rama `optimizacion-1.0.4`: quitar lo que no se usa, revisar el código
y las herramientas, dejar la base lista para llevar la app a iOS y Android y tenerlo documentado.

**Lo que no se usaba.** En `src/js` no había nada: `tools/check.js` y `tools/types.js` ya hacen fallar la compilación con
cualquier declaración, importación, acción, icono o clase CSS sin usar. Tampoco sobraba ningún dato (consejos, ejecuciones,
nombres en inglés, otros nombres o figuras de ejercicios que no están en la librería), ninguna imagen ni ningún archivo de las
pruebas, de `static/` o de la documentación. Sí en el motor de las figuras (`src/fig3d`), que no pasaba por esas reglas: 90
declaraciones que nunca se leían (nombres desestructurados de más, variables y funciones que quedaron de los ajustes de los
lotes) y tres sumas que no hacían nada (`+ x * 0`). Se quitaron, y la huella de todo lo que dibuja el motor (los 529
ejercicios en 16 momentos y con dos cámaras, el dibujo completo y el ligero, y las posturas) es la misma antes y después; los
encuadres ya calculados también (solo cambia su huella). La regla 14 de `tools/check.js` lo vigila desde ahora y
`tools/figuras3d/huella.js` sirve para demostrarlo en el próximo cambio así.

**Código repetido.** Buscado con un programa (funciones con el mismo cuerpo y trozos de 60 piezas iguales en dos sitios): las
cifras de la portada de un día (ejercicios, series y minutos) estaban tres veces (el día, Overview y la vista previa de un
entreno a la carta) y el relleno y el borde de rectángulos y círculos, dos en el PDF. Ahora, una (`dayStats`, `daySets` y
`fillStroke`). Lo que se parece en `cloud/backup` son dos frases distintas para quien la lee, y se quedan.

**La base para iOS y Android.** Lo que dentro de una app nativa se hace de otra forma (guardar en el dispositivo, compartir y
copiar, avisos y globo, el service worker, la pantalla encendida, la vibración, «atrás», la cámara, App Check y qué
dispositivo es) ya estaba casi todo en su módulo. Faltaba «Compartir» en dos sitios y el portapapeles en uno (ahora en
`system/files`), IndexedDB en cuatro (ahora con `core/idb`), el almacenamiento persistente en `core/boot` (ahora en
`system/space`) y la conexión y el navegador en otros dos (ahora en `core/platform`). La regla 15 de `tools/check.js` no deja
usarlos fuera de su módulo, y [Llevarla a iOS y Android](movil.md) cuenta qué cambia en cada uno y los pasos.

**Herramientas.** `tests/perf.py` mide también el paquete que se publica (con su service worker), que es lo que abre quien
usa la app, y no solo el archivo único: [medido](rendimiento.md#medido-en-la-v104) después de la limpieza, igual o algo mejor
que la 1.0.31 en todo. `tests/run.sh` dice lo que tarda cada prueba y la batería entera.

**Después, Registros y la comprobación de los datos.** A petición del propietario, Registros se pinta por tandas de 60 (con
700 entrenos, abrirla pasa de unos 32 ms a 4, y de unos 70 a 15 hasta verse pintada) y la comprobación de los datos al abrir
tarda la mitad (de 2,8 ms a 1,5), sin dejar de hacerse entera cada vez ([lo medido](rendimiento.md#medido-en-la-v104)).

**Lo que se queda como está.** Hacer que se descarguen al usarlos el mapa muscular (`data/anatomy`, 29 KB) o las posturas
(`data/figposes`, 21 KB), que van al arrancar: los usan cosas que se pintan sin esperar (los iconos de los grupos musculares,
el material de Overview) y habría que esperarlos; el ahorro, de unos milisegundos, no compensa ese riesgo en esta versión.

## Pendiente antes de publicar

Del propietario, en las consolas (no se puede hacer desde el código):

1. **Firebase → Authentication → Settings → User actions**: comprobar que cada usuario puede eliminar su cuenta. Si no,
   «Eliminar cuenta» borra los datos pero no la cuenta, y lo dice (`ADMIN_ONLY_OPERATION`).
2. **Después de publicar, en GitHub → Actions → «Limpieza de cuentas»**: un `simulacro` a mano antes de su primera pasada de
   verdad, para mirar los recuentos ([Limpieza de cuentas](backend.md#limpieza-de-cuentas)). Solo se puede lanzar desde `main`.
3. **GitHub → Settings → General → «Automatically delete head branches»**, para que las ramas fusionadas se borren solas.
4. **La lista de comprobación en el iPhone** con la versión publicada ([pruebas](pruebas.md), del 30 al 46).
5. **Después de publicar, en GitHub → Actions → «Pasar las cuentas al dominio nuevo»**: `simulacro` y, si dice que las
   sesiones se conservan, `aplicar`; después, «Comprobar Firebase» ([cómo](backend.md#el-dominio-de-las-cuentas)). Faltaba en esta lista.

El propietario tiene estos pasos, detallados y en el orden de hacerlos, en un documento aparte.

Al publicar (con «publica»):

6. La fecha de los textos legales (`LEGAL`, en `cloud/consent`), que es la del día de publicación.
7. Fusionar `desarrollo-1.0.32` en `main`, comprobar que GitHub publica la app y despliega las reglas nuevas de Firestore
   (la constancia de lo aceptado, borrar el propio perfil y los propios avisos), y la etiqueta y la nota de la versión.

Sin fecha y fuera de esta versión: exigir App Check (I-05, ya configurado; exigido el 28-11, después de la 1.0.4.2), la prueba en un Android (I-01), editar las series
de un entreno guardado y el modelo 3D propio en GLB.

## Publicada

El 27 de noviembre de 2026, a las 17:58: las pruebas de GitHub en verde, la etiqueta v1.0.4 con su nota, las reglas de
Firestore desplegadas y la web publicada. Después, el simulacro de «Pasar las cuentas al dominio nuevo» dio las reglas y el
ensayo correctos y 6 cuentas por pasar, pero «Las sesiones abiertas se conservan: Sin comprobar (PERMISSION_DENIED)»: la
cuenta de prueba no pudo entrar por la API pública desde GitHub. Como un navegador, la app dice venir solo del origen
(`https://victorroma01.github.io/`) y la tarea decía la dirección entera; ahora (`tools/admin/web.mjs`) dice primero el origen
y, si la clave no lo admite, la dirección entera, y si aun así no puede, el resumen da el motivo de Google. Las cuentas no se
pasan hasta saber que nadie tendrá que volver a entrar.

Ese arreglo va con la **1.0.4.1**, la primera revisión de la 1.0.4, que además deja más claro e impersonal el texto de
«Condiciones y privacidad», a petición del propietario: «acepta las condiciones y da tu consentimiento para tratar los datos de
salud». Y otro arreglo que vio el propietario en su iPhone: durante un entreno, al deslizar hacia abajo «Cómo se hace» para
quitarla, se movía el entreno de detrás. La figura grande se dibuja de nuevo en cada fotograma; si el dedo empezaba sobre ella,
el navegador dejaba de contar sus movimientos a la ventana y los convertía en desplazamiento, que pasaba a la página de detrás.
Ahora el dedo toca el sitio de la figura y no el dibujo (`pointer-events: none`), la ventana no pasa el desplazamiento a lo de
detrás (`overscroll-behavior: contain`), arrastrar en el fondo oscuro no mueve nada (`touch-action: none`) y deslizar hacia
abajo cierra las ventanas que suben desde abajo (`core/swipe`). La tarjeta de la revisión se titula «Corrección de errores» y
enseña sus dos correcciones encima de las novedades de la 1.0.4.

La 1.0.4.1 se publicó el mismo día, a las 21:04. Con ella, las 6 cuentas pasaron al dominio nuevo (20:03), «Comprobar Firebase»
las dio todas con el de ahora y el simulacro de la limpieza, nada que limpiar.

### Después, sin cambiar de versión

Lo que vio el propietario en su iPhone con la 1.0.4.1 se arregló y se publicó sin otra versión ni aviso, a petición suya: la app
sigue diciendo 1.0.4.1 y su nota no cambia (lo apunta **Interno** en `CHANGELOG.md`). Llega sola: el service worker ve que el
documento ha cambiado, `version.json` dice la misma versión, así que no sale el aviso (`system/updates`), y la app abre con lo
nuevo la siguiente vez.

- **Deslizar para volver enseñaba un hueco en negro** debajo de Overview (y de Evolución del peso): son pantallas que van en
  lugar de la pestaña, y al moverlas no había nada debajo. Ahora `core/swipe` pone debajo la pestaña a la que se vuelve
  (`core/render`, `screenBelow`), con su barra de pestañas y en el punto en que se dejó, y la pantalla que se mueve lleva su
  fondo, su botón de abajo y una sombra; en Chrome de Android, que agrandaba el área de lo fijo al salirse la página por un lado,
  la página ya no ensancha la pantalla (`overflow-x: clip`). Overview y Evolución del peso se abren arriba del todo y, al volver,
  la pestaña queda donde estaba (`openPage`, `closePage`). Y en un paso con su «‹ …» dentro (un grupo de la librería, el editor
  de un workout), debajo se ve el paso al que se vuelve (`core/ui`, `stepBelow`), no la pestaña. La barra de debajo es aparte
  (`core/tabbar`, `tabbarCopy`): la de la página solo marca sus botones (`tabButtons`), y si se vuelve a marcar en pleno gesto
  (al cambiar el tamaño de la ventana), la de debajo no pierde su pestaña (en Firefox, a veces, se quedaba sin ella).
- **El título y los botones de arriba, borrosos por arriba**: es el difuminado que iOS 26 pone bajo la barra de estado de una app
  instalada. Una banda fija del color del fondo en ese borde (`#edge`, solo en el iPhone y el iPad) hace que el sistema alargue
  ese color en vez de difuminar ([detalle](movil.md#lo-que-ya-está)).
- **La leyenda de los colores de la librería**: cada línea iba centrada por su cuenta y las rayas de color no coincidían. Ahora
  van alineadas por la izquierda, centradas juntas.
- **Los iconos de Isquios y glúteos y de Pecho**, cortados por un lado desde el paquete del rediseño, se completaron reflejando
  su lado bueno. Al verlo, el propietario pidió quitar el icono pequeño de todas las tarjetas: cada una dice solo el nombre del
  grupo y su número, sobre su ilustración (el modelo con el músculo resaltado). Con el icono se van la raya inclinada que lo
  separaba del nombre, el «+» de «Mis ejercicios», los 14 iconos de `src/img/catalog`, su ancho en `data/catalog`,
  `MEDIA.catIcon`, el tono `--acd` de `profile/appearance` (solo lo usaban el icono y la raya) y lo que la herramienta
  `tools/catalogo.py` hacía con ellos.
- **Las miniaturas de los ejercicios, más definidas**: se marcan sus bordes al dibujarlas (`extras/figure3d`, `sharpen`) y,
  como la huella de las figuras (`data/figstamp`) lleva también lo que las dibuja, las guardadas en el móvil se dibujan otra
  vez.
- **Más fotos en las tarjetas de los días**, para que no salgan siempre las mismas: el propietario mandó 30 (hechas con IA, en
  blanco y negro). `tools/variantes.py` prepara 29 como las demás portadas (recorte de 1,6:1, gris, 704 × 440, los claros
  bajados si hace falta para el texto blanco, WebP): de 3,6 MB quedan en 434 KB. La que el catálogo del paquete no deja elegir
  sola (la tercera de la cinta, con otra cara) se queda fuera. En la del trineo, la marca HYROX de la pared se borra antes
  (`BORRAR`: la pared de alrededor, con su grano), porque es una marca registrada; STRATAFIT, en la ropa y el trineo, se queda. Cada una va con la portada de lo que se ve en ella: pecho,
  espalda, torso, hombros, brazos, trineo, carrera y descanso con el modelo; espalda, piernas, glúteo, hombros, carrera y
  descanso con la modelo. `workout/images` elige cuál lleva cada día: otra cada semana del programa y, en la misma semana, una
  distinta para cada día con la misma portada (`dayVariant`); en Entrenos a la carta, una para cada rutina (`odVariant`).
- **Programas, con fotos**: cada programa es una tarjeta con su foto, como las de Entrenos a la carta (`programs/manager`,
  `programCard`): la de serie, la de `PROGRAM_COVERS` (`data/photos`); uno propio, la de su primer día de entreno, en otra foto
  que los de serie si la hay. Con ella se va el botón a lo ancho (`wide-btn`), que ya no usaba nada más.
- **Lo que pesa**: el paquete guarda para usar sin conexión 434 KB más (las 29 fotos, una vez); el código, apenas nada (las
  listas de las fotos). La app que se publica tarda lo mismo en pintar por primera vez, con muchos datos (`tests/perf.py`, cinco
  vueltas: 100 ms antes y 112 después, y en otra medida 145 y 119: lo que varía de una vez a otra), y lo demás no cambia.
- **Las filas extra de las técnicas, en AMRAP**, como las de Entrenos a la carta (lo pidió el propietario): la bajada de un
  drop set (D) y el bloque de un rest-pause (+), que llegan al fallo. `workout/targets` dice cuáles (`amrapSet`: las AMRAP de una
  rutina a la carta y, en un programa, las filas extra); `workout/progression` las deja en blanco y `workout/session` les pone
  «AMRAP» y no las da por hechas sin las repeticiones (`amrapPending`). Antes, la bajada salía con las repeticiones de su serie y
  el bloque con un tercio, como si hubiera que hacer justo esas. La serie de antes sale con sus repeticiones, como las demás:
  primero también iba en AMRAP (y la última de unas parciales), pero el propietario la quiere con su número. En la descarga no
  hay técnicas: ninguna va en AMRAP. La ventana del drop set y la del rest-pause lo dicen («…, en AMRAP: apunta las repeticiones
  que salgan»).
## La 1.0.4.2

El 28 de noviembre, a petición del propietario: el **Entreno rápido** (la sexta tarjeta de Workout) y la página nueva del
**Temporizador WOD**, con lo que eligió entre las propuestas, se fusionaron (#90) y salieron sin cambiar de versión. Después, la
app se optimizó (rama `optimizacion-1.0.4.2`) y se publicó como la **1.0.4.2**, con su tarjeta de actualización como la de la
1.0.4.1: su titular («Entreno rápido») y sus novedades y mejoras encima de las de la 1.0.4.1 y la 1.0.4.

### Optimización

- **Lo que se carga al arrancar**, medido módulo a módulo en el paquete: los entrenos a la carta y el entreno rápido, que solo se
  usan al abrir su tarjeta, iban al arrancar (17 KB entre los dos, con las rutinas de `data/ondemand` y lo que monta el entreno
  rápido, `routines/fastplan`). Ahora se cargan al abrirlos, como el temporizador WOD (`core/lazy`, con todas sus acciones,
  porque las pruebas y las capturas las llaman seguidas). `build.py` no admitía un módulo que solo importa uno diferido (pedía
  que lo importara `main.js`): ahora sí, y lo cuenta entre los que se cargan al usarlos. Al arrancar, 540 KB de código, frente a
  546 en la 1.0.4.1 y 557 con los dos dentro. Lo demás que se usa poco y va al arrancar (el resumen del entreno, las medidas,
  Fallos y sugerencias, «Crear programa», la visita guiada) lo importan módulos que arrancan: llevarlo aparte pide cambiar quién
  lo llama, y unos 40 KB más no compensan ese riesgo en una revisión.
- **Código repetido**, buscado con un programa (trozos de 60 y de 40 piezas iguales en dos sitios): la lista de bloques de la
  vista previa de un entreno a la carta y de la propuesta de un entreno rápido, y empezar un entreno suelto sobre el día del plan
  en los entrenos a la carta, el rápido y el workout personalizado. Ahora, uno de cada (`workout/day`, `blockList`;
  `routines/builder`, `startOneOff`). El workout personalizado no devolvía antes el día del plan si quedaba otro puesto encima,
  ni miraba si había un entreno en marcha, como los otros dos: ahora sí (lo prueba `tests/training.py`). Lo que se parece en
  `cloud/backup` son dos frases distintas, como en la 1.0.4, y en `extras/wod`, dos manejadores con su caso cada uno.
- **El temporizador WOD**: el − y el + en su tope no se podían tocar, pero se veían igual; ahora, apagados, como en el entreno
  rápido.
- **Lo que no hacía falta tocar**: el entreno rápido monta su propuesta en 0,3 ms de mediana (32 casos de 15 a 90 min; el más
  lento, 4 ms); las páginas nuevas se pintan cambiando solo lo distinto (`core/morph`); las 165 fotos (1.287 KB) ya van
  comprimidas y se descargan al verse; y nada sin usar (`tools/check.js` y `tools/types.js`, en cada compilación).

### Comprobado

- `tests/perf.py`, el paquete de la 1.0.4.1 publicada frente al de la 1.0.4.2, cinco vueltas: igual en todo
  ([lo medido](rendimiento.md#medido-en-la-v1042)).
- Paseos al azar diferenciales (`tests/walk.py`, 150 pasos) con cuatro semillas nuevas, la compilación de antes de optimizar
  frente a la de después: con las semillas 101, 102 y 103, iguales paso a paso (el HTML, los datos guardados y los pitidos) y
  sin errores. La 104 se separa en el paso 7 por un milisegundo en una hora guardada (al empezar un entreno), y lo mismo hace la
  compilación de antes comparada consigo misma: es del paseo, no del cambio.
- La tarjeta de actualización, vista desde la 1.0.4.1 instalada: «Versión 1.0.4.2», su titular, «Novedades de la 1.0.4.2» y
  «Mejoras de la 1.0.4.2» y, debajo, las de la 1.0.4.1 y la 1.0.4; en inglés, las mismas desde `CHANGELOG.en.md`.
- La batería entera (`tests/run.sh`) y las pruebas de GitHub, en verde. Después, un quinto paseo (semilla 105), también igual
  paso a paso.

### Publicada

El 28 de noviembre de 2026, a las 20:05: las pruebas de GitHub en verde, la etiqueta v1.0.4.2 con su nota y la web publicada
(#91). Quien tenga la 1.0.4.1 ve la tarjeta de la 1.0.4.2 al abrir la app.

### Después: App Check, exigido

El 28 de noviembre, hacia las 23:54, el propietario exigió App Check en Cloud Firestore y en Authentication (I-05), después de
mirar en la consola las métricas de los siete días anteriores: 732 de 733 peticiones verificadas en Firestore y 11 de 13 en
Authentication, ninguna de clientes desactualizados ([Activar App Check](backend.md#activar-app-check)). La app no cambia:
desde la 1.0.3 envía su token en cada petición.

## Revisión técnica del 29 de noviembre

A petición del propietario («revisa el código en busca de fallos y corrígelos, y optimiza la app a nivel interno y técnico»),
en la rama `revision-tecnica`, que sale de `main` con la 1.0.4.2 publicada. Cada arreglo lleva su prueba, y cada prueba falla
con el código de antes. Publicada el mismo día sin cambiar de versión, con el visto bueno del propietario (#93).

### Qué se miró

- Los relojes (el del entreno, el descanso, el WOD y la pantalla encendida), el sonido, las fechas y las semanas, el service
  worker con los archivos que se cargan al usarlos, el borrado de la cuenta y las listas de Firestore por páginas: sin fallos,
  salvo el reloj de la cabecera (abajo).
- Lo que lee datos guardados (cada `JSON.parse`): todo, con su `try` o con un valor por defecto.
- Los escuchadores de eventos y los intervalos: se apuntan una vez, al cargar su módulo, o se quitan al cerrar lo que los abre
  (la burbuja de ayuda); ninguno se acumula al pintar.
- Las unidades: un peso escrito en libras se lee igual (se guarda en kg con dos decimales, y la ida y vuelta no cambia la
  décima de libra).
- Las directrices de la app: ni datos personales en el código ni emojis en la interfaz (solo los signos ✓, ✕ y ☾ de siempre).
- El nivel estricto de tipos, ahora también en toda la nube, en la reparación del estado y en el entreno: 29 módulos
  ([tipos.md](tipos.md)). Al pasar cada módulo salen los sitios donde algo puede faltar; de ahí, los arreglos 4 y 5.

### Lo encontrado y corregido

1. **Entreno rápido**: lo elegido que llega a medias (un grupo repetido o un reparto que no va por escalones, de otro
   dispositivo o escrito a medias) se tomaba tal cual. Ahora cada grupo va una vez y, si el reparto no vale, se reparte por
   igual (`routines/fast`, `fastPrefs`; `tests/fast.py`).
2. **El descanso, en dos relojes**: la cuenta atrás de la tarjeta iba cinco veces por segundo y la del botón «Descanso» de la
   cabecera, cuatro, en otro reloj que despertaba la app aunque no hubiera entreno; a ratos se veían con un segundo de
   diferencia. Ahora van en el mismo paso (`core/boot`; `tests/session.py`).
3. **App Check**: si Google rechaza la entrada por App Check (exigido desde el 28 de noviembre), la app daba un error genérico;
   ahora dice qué pasa y qué mirar (`APP_CHECK`, en `cloud/net` y `cloud/auth`, en español y en inglés). El Firebase falso de
   las pruebas puede exigirlo como el de verdad (`tests/fakefb.py`), y `tests/cloud.py` lo prueba.
4. **Reanudar un entreno guardado sin su semana** (de otra versión, o escrito a medias) dejaba la semana sin valor, y la app
   fallaba al pintar el día. Ahora sigue en la semana de ahora, y un día de la semana que no sea un entero de 0 a 6 sale del
   día del plan (`workout/resume`; `tests/training.py`).
5. **Un toque que llega sin entreno** (el botón de una pantalla que se quedó atrás, o el cambio de una casilla al salir de
   ella): pausa, siguiente y anterior, marcar una serie, plegar, RPE, ± serie, el descanso y las casillas de repeticiones y peso
   fallaban a medias. Ahora no hacen nada (`workout/session`, `workout/order` y `workout/progression`; `tests/session.py`).
6. **Dos módulos que las herramientas no veían**: `routines/fastplan` y `data/ondemand` solo los importa un módulo que se carga
   al usarlo, y el formateador, la comprobación del inglés y el mapa de módulos solo miraban los de `main.js` y `core/lazy`
   (el mapa decía 152 módulos; son 154). Ahora `tools/modules.js` los sigue, como `build.py`.

### Optimización

- **Administración se carga al abrirla** (`account/admin` y `account/reports`, en `core/lazy`): solo la abre la cuenta con rol de
  admin. Al arrancar, 535 KB de código, frente a 542 en la 1.0.4.2. En el paquete, comprobado: no se pide al arrancar y, al
  abrirla, se descarga y se pinta.
- Un reloj menos, el de la cabecera (arriba).
- Lo demás que va al arrancar y se usa poco (la visita guiada y la bienvenida, las novedades, «Crear programa», la copia de
  seguridad) lo importan módulos que arrancan, o lo llaman las pruebas al momento: llevarlo aparte pide cambiar quién lo llama,
  y no compensa el riesgo por menos de 40 KB.

### Comprobado

- La batería entera (`tests/run.sh`, 29 min), en verde.
- Cada prueba nueva, con el código de antes: falla (la semana sin valor al reanudar; los once toques sin entreno, cada uno con
  su error), y con el de ahora pasa.
- Un paseo al azar diferencial (`tests/walk.py`, 120 pasos, semilla 11), la 1.0.4.2 publicada frente a la revisión: los mismos
  datos guardados en cada paso, sin errores, y el mismo HTML salvo en cuatro pasos, en la cuenta atrás de la cabecera (un
  segundo: el arreglo 2).
- En el paquete (`dist/app`): Administración no se pide al arrancar y, al abrirla, se descarga y se pinta; `tests/deploy.py`
  lo mira también para el temporizador WOD, los entrenos a la carta y el entreno rápido.
- `tests/perf.py`, la 1.0.4.2 publicada frente a la revisión: igual en todo ([lo medido](rendimiento.md#medido-en-la-revisión-técnica-del-29-11-2026)).
- Las pruebas de GitHub (#93): Chrome, Safari (WebKit), Firefox, el emulador de Firebase y la comparación con la versión
  anterior, en verde.

### Publicada, sin cambiar de versión

El propietario eligió publicarla sin otra versión ni aviso, como lo de después de la 1.0.4.1: los arreglos los puede notar quien
use la app (el 2, cualquiera que descanse entre series; los demás, solo en casos raros), pero nada cambia de cómo se usa. La app
sigue diciendo 1.0.4.2 y su nota no cambia (lo apunta **Interno** en `CHANGELOG.md`). Llega sola: el service worker ve que el
documento ha cambiado, `version.json` dice la misma versión, así que no sale el aviso, y la app abre con lo nuevo la siguiente
vez. La etiqueta `v1.0.4.2` ya existe, así que GitHub no hace otra.

### Después: la prueba de Firefox

Al publicarla, la prueba informativa de Firefox falló en `main` (y una vez en #93, que al repetirla pasó): en el entreno rápido,
al elegir «En casa» y «Peso corporal», los grupos sin ejercicios se apagaban, pero la prueba no encontraba la frase que lo dice.
Con el mismo código había pasado otras veces; en Chrome y en Safari, siempre. Se investigó en una rama aparte, con la
comprobación tomando todo de una vez y repitiendo el cambio 72 veces en Firefox: la frase está en la página y se ve (dos
líneas, visible), y una segunda lectura del texto la trae; la primera, justo después del cambio, da el texto sin lo recién
añadido (Gecko aún no lo ha colocado): 69 de 72. Leyendo con la página ya colocada (`offsetHeight` antes), 0 de 48, en la
misma ejecución.

No es un fallo de la app: lo que se ve está bien, y la app no lee `innerText`. El arreglo va en cómo leen el texto las pruebas
en Firefox (`tests/browser.py`, `GECKO_TEXT_JS`), y `tests/fast.py` lo repite ahora seis veces seguidas.

## La 1.0.4.3

El 25 de diciembre, el propietario pidió analizar la app y el código, y arreglar lo que se pudiera. Lo que fallaba en la app publicada se arregló primero
en la versión de pruebas y se publicó después como la **1.0.4.3**, sin nada de lo nuevo que lleva esa versión.

### Qué fallaba

| Qué pasaba | Dónde | Cómo queda |
| --- | --- | --- |
| **Entreno rápido no enseñaba la propuesta.** La primera vez no hay ningún grupo elegido y «Ver propuesta» sale apagado. Al elegir uno, la página se pinta otra vez y salía un botón encendido debajo del de antes, que seguía apagado y lo tapaba: tocarlo no hacía nada. | `core/ui`, `routines/fast` | El botón nuevo ocupa el sitio del de antes. |
| **En el temporizador WOD, lo mismo**: un segundo «Empezar» al cambiar cualquier cosa, que coincidía con el otro. | `core/ui`, `extras/wod` | El mismo arreglo. |
| **Un mensaje de «Privacidad y datos» se perdía.** Es el contacto de privacidad de los textos legales. Al repasar los datos solo valían los fallos y las sugerencias, así que se borraba al volver a abrir la app o al sincronizar: no se veía la respuesta y, escrito sin conexión, no llegaba a enviarse. | `core/repair`, `system/report` | Se guarda y se envía como los demás. Los que se borraron, si llegaron a la nube, vuelven con su respuesta al abrir «Fallos y sugerencias». |
| **«Texto copiado» sin haberse copiado.** Al copiar la copia de seguridad como texto no se esperaba a saber si el portapapeles la aceptaba, y se daba por hecha también la fecha de la última copia. | `system/files` | Lo dice, y cambia la fecha, solo si se ha copiado; si no, deja el texto seleccionado. |
| **El día de ayer, por la mañana.** Si el iPhone dejaba la app en segundo plano toda la noche, Nutrición seguía enseñando como «Hoy» la comida y el agua del día anterior hasta que se tocaba algo. | `system/newday`, nuevo | Al volver a la app, y a medianoche si se está viendo, se pinta el día nuevo. Quien miraba otro día sigue en esa fecha, y con un entreno en marcha no se toca nada. |
| **Dos toques seguidos, dos veces.** Con mala conexión, «Enviar» mandaba dos veces el mismo aviso, y «Cambiar contraseña» podía decir que la de antes no era correcta cuando ya se había cambiado. | `system/report`, `account/account` | `oneAtATime` (`core/registry`): no empieza otra vez hasta que acaba. |
| **Un arranque lento.** Si el móvil tardaba más de 7 segundos en leer lo guardado, salía «StrataFit no ha podido iniciarse» y ahí se quedaba, aunque la app arrancara después por detrás. Se vio en el simulador del iPhone. | `core/boot` | Esa pantalla se quita sola al arrancar. |
| **La etiqueta partida.** En una de cada tres fichas de ejercicio, la última etiqueta (el tipo) se partía en dos renglones. | `css/60-exercise-library` | Pasa entera al renglón de abajo. |
| **Con el menú abierto**, al arrastrar el dedo se movía la página de detrás. | `css/77-experience` | Se queda quieta, como con una ventana. Deslizar hacia la derecha lo sigue cerrando. |
| **Con el móvil tumbado**, el menú no cabía en un iPhone pequeño y no se llegaba a su última opción; ni a los botones de un aviso largo. | `css/50-dialogs-menus`, `core/ui` | Se desplazan. De pie, igual que siempre. |
| **En un móvil estrecho** (360 px), «Borrar», en las opciones de un workout personalizado, se salía por la derecha; en 320 px, además, se cortaban los números del filtro de equipo y, en Safari, Ajustes se movía de lado, porque «Ver nota de actualización» no cabía por dos píxeles. | `css/60-exercise-library`, `css/99-profile` | Caben. |
| **Con un lector de pantalla**, las filas de ejercicios (al buscar en la Librería, al cambiar uno o al añadirlo) se leían como texto, sin decir que se pueden tocar, y con el teclado no se llegaba a ellas; el botón de borrar de «Mis alimentos» iba dentro de otro botón; y la página no decía cuál es su parte principal. | `library/model`, `library/picker`, `library/swap`, `routines/builder`, `nutrition/add`, `src/index.html` | Las filas son botones (`role="button"`). El de borrar va al lado del otro, y toda la fila sigue eligiendo el alimento. `#app` lleva `role="main"`. |

### El botón fijo de abajo

Una página con un botón fijo (`.sticky-btn`) lo lleva fuera de la hoja: `core/ui` lo saca de ella al pintarla (`sheetBarFix`). Entreno rápido y el
temporizador WOD vuelven a pintar su página cambiando solo lo distinto (`core/morph`), sin pasar por ahí: como el botón ya no estaba en la hoja,
`morph` creaba otro. Ahora `sheetDialog`, que se llama siempre después de `morph`, hace lo que falta: si el nuevo es igual que el que hay, lo quita; si
no, lo pone en su sitio. Quien pinte una página con `morph` no tiene que hacer nada más.

### Comprobado

- `tests/arreglos.py`, en las dos versiones, con un Firebase de prueba. Toca los botones **en su sitio de la pantalla**, no con `.click()`: así se nota si
  algo los tapa. Por eso no lo vio `tests/fast.py`, que pasa por las mismas pantallas.
- `tests/layout.py`, ahora con el móvil tumbado, las etiquetas partidas y lo que se toca (que se llegue y que nada lo tape) también en la app publicada: 69
  pantallas en seis tamaños.
- En el simulador del iPhone, con toques de verdad (XCUITest): «Ver propuesta» y el temporizador WOD, en las dos versiones, y el menú, de pie y tumbado, en
  la de pruebas. Que el menú se desplace con el dedo solo se ve ahí: un navegador automático lo desplaza también cuando el iPhone no lo haría.
