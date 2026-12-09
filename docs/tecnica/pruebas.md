# Pruebas

`bash tests/run.sh` compila y pasa, en este orden, el formato, el mapa de módulos, las reglas de `tools/check.js`, los tipos
(`tools/types.js`) y todas las pruebas. Cualquier fallo hace que falle entero. Cada prueba tiene un tiempo máximo (15 minutos; `SF_LIMIT`, en segundos, lo
cambia): una que se quede colgada se para y falla con su nombre, en vez de agotar el tiempo del trabajo de GitHub sin decir
cuál era (pasó una vez con `tests/contrast.py`, sin que se haya podido repetir). Tras cada prueba dice lo que ha tardado y, al
final, la batería entera (en este ordenador, de dos núcleos, una media hora). Las pruebas abren la app en un navegador de verdad con Playwright: Chrome (Chromium)
por defecto o, con `SF_BROWSER=webkit`, el motor de Safari (con `SF_BROWSER=firefox`, el de Firefox), sirviendo la app por HTTP
como GitHub Pages (`tests/browser.py`). Con `SF_FONT="DejaVu Sans"` toda la app usa esa letra: el ancho de los textos cambia de
un sistema a otro (la de los ordenadores de GitHub es de las más anchas) y nada debe depender de él; sirve para repetir aquí lo
que falla allí.
Todas entran con una sesión de prueba y sin red hacia Firebase (`tests/init.js`); la cuenta y la nube se prueban aparte, con un
Firebase de prueba en memoria (`tests/fakefb.py`) y, en GitHub, con el emulador de Firebase. Como la app lee sus partes de IndexedDB
antes de pintar y las guarda sin esperar (I-04), `page.goto` y `page.reload` esperan antes a que lo guardado quede escrito
(`savesDone()`) y después a que la app arranque (`window.__ffready`); para leer lo guardado, `tests/init.js` trae `__stored()`.

| Prueba | Qué comprueba |
| --- | --- |
| `tools/format.js --check` y `tools/format_css.js --check` | Que el código y el CSS están formateados, que las [plantillas HTML](desarrollo.md#plantillas-html) largas están repartidas en líneas y que la línea «Define:» de cada módulo está al día. |
| `tools/classes.js --check` | Que toda clase CSS que el código pone o busca, y toda la que buscan las pruebas, existe en `src/css`: avisa de una mal escrita y de una renombrada que vuelve con su nombre viejo ([Clases CSS](clases.md)). |
| `tools/modindex.js --check` | Que el [mapa de módulos](modulos.md) está al día. |
| `tools/i18n.js --check` | El inglés ([Idiomas](idiomas.md)): que cada frase que la app va a buscar está en el diccionario (o apuntada como que no se traduce) y no sobra ninguna; que ninguna traducción pierde un valor, un número o una etiqueta; y que nada se escribe en la página sin pasar por el diccionario (un `textContent` sin `tr()`, una plantilla con texto al cargar un módulo, un `raw()` de una clase que es una frase). |
| `tools/figboxes.js --check` | Que los encuadres de las [figuras de ejercicio](figuras.md) ya calculados (`data/figboxes`) y su huella (`data/figstamp`) están al día con el motor, los ejercicios y lo que las dibuja. |
| `tools/check.js` | Sintaxis, importaciones, orden de carga, identificadores sin declarar, duplicados, acciones sin manejador, botones sin nombre, código muerto (también en el motor 3D), CSS sin usar, estilos en línea y la frontera con el sistema ([reglas](desarrollo.md#reglas-de-calidad)). |
| `tools/types.js` | Los tipos de todos los módulos, con el comprobador de TypeScript ([Tipos comprobados](tipos.md)): claves de `S` y campos de los datos que existen y con su tipo, funciones llamadas con lo que piden y, en el guardado y la sincronización (nivel estricto), todo con su tipo y nada que pueda ser `null` sin mirarlo. |
| `tests/changelog.py` | Cómo lee `build.py` el [historial de cambios](../../CHANGELOG.md) y compone la tarjeta de cada versión, sin navegador: los apartados que ve el usuario, las revisiones (la 1.1.0.1, con su cuarta cifra, enseña lo que arregla y, debajo, lo de la 1.1.0, que ya no sale aparte; las de la 1.0.3, que lo dicen en su entrada), lo que detiene la compilación y el historial de verdad. |
| `tests/aviso.test.mjs` | El aviso de versión nueva en un móvil con la 1.0.31, sin navegador: el comparador de versiones de aquella app, copiado tal cual, tiene que ver como más nueva la versión que `build.py` escribe en `version.json` (`legacy_version`) para la 1.0.4 y las siguientes hasta la 1.0.30, con cualquier fecha; y como no más nuevas, las anteriores. |
| `tests/templates.test.mjs` | Las [plantillas HTML](desarrollo.md#plantillas-html) en varias líneas (`tools/templates.js`), sin navegador: un salto de línea no llega al HTML y entre dos atributos es su espacio; se rechaza donde se esperaría un espacio (entre dos palabras, entre un texto y su `${…}`…), con el archivo y la línea; el formateador deja cada caso como debe, y los módulos de la app, repartidos con cinco anchos distintos, siguen siendo el mismo código. |
| `tests/classes.test.mjs` | El renombrado de [clases CSS](clases.md) (`tools/classes.js`), sin navegador y sobre un proyecto de juguete: cambia el nombre en los selectores del CSS, en el código solo donde es una clase (no en un texto, una clave o un valor que se llamen igual) y en los selectores de las pruebas; sigue de dónde sale una clase (una constante, una tabla, lo que se le pasa a una función, los botones de un aviso); lo que no sabe decidir lo dice y no lo toca; y `--check` avisa de una clase que el código o una prueba usan y que no está en el CSS. |
| `tests/merge.test.mjs` | La fusión de datos entre dispositivos (`cloud/merge`), sin navegador: cada lado gana lo suyo, comidas e historial se juntan, lo borrado se borra. |
| `tests/exinfo.test.mjs` | El catálogo de ejercicios (T-05), sin navegador: cada ejercicio de la librería tiene su consejo y su ejecución, y no hay dos iguales ni parecidos (más de la mitad de las secuencias de tres palabras en común), ni un consejo igual a una ejecución. Y el catálogo en inglés (`i18n/en-exinfo`): los mismos 529 ejercicios, con sus tres campos, en inglés y de una longitud parecida. |
| `tests/library.test.mjs` | La librería de ejercicios y todo lo que nombra uno, sin navegador: los 529, sin nombres repetidos y cada uno con su grupo, su material, sus músculos y su figura; los programas, los cambios y los días por nivel, las plantillas del programa guiado, los grupos de rotación y los otros nombres del buscador solo nombran ejercicios que están; y los ejercicios juntados (`EX_RETIRED`): el nombre que se quita ya no está ni deja figura ni otros nombres, el que queda sí está, y lo guardado con el nombre quitado se mide en lo mismo que el que queda (minutos, metros o repeticiones; el arrastre con cuerda, que se contaba en repeticiones, sigue así). |
| `tests/ondemand.test.mjs` | Los [entrenos a la carta](../funcional/entrenamiento.md#entrenos-a-la-carta), sin navegador: las diez rutinas del propietario tal como vienen (sus claves, 73 posiciones y 269 series y lo de cada una, las pirámides, las AMRAP, los tempos, las posiciones repetidas, el calentamiento) y que cada ejercicio está en la librería y tiene figura. |
| `tests/fast.test.mjs` | El [entreno rápido](../funcional/entrenamiento.md#entreno-rápido), sin navegador: el ejemplo del propietario (35 min, hombros 70 %, bíceps y tríceps: el press primero, bíceps y tríceps en superserie, un drop set en hombros), que todo sale de la librería con sus series, repeticiones y descansos, el tiempo (nunca más de minuto y medio de más) y el reparto, en casa con su material, sin unilaterales ni ejercicios en tiempo, las superseries, la técnica y que la misma respuesta da el mismo entreno («Otra propuesta», otro). |
| `tests/i18n.test.mjs` | El motor del inglés (`core/i18n` y `core/html`), sin navegador: de una plantilla se traducen el texto entre etiquetas y los atributos que se leen, con sus valores en su sitio, y nunca un `value`, un `data-…`, una clase o un `<textarea>`; `say`, `tr` (tal cual, con sus números, por partes y en lista), `trAs` y las listas; lo que escribe el usuario se escapa igual; y en español todo sale como está escrito, sin buscar nada. |
| `tests/calc.test.mjs` | Los cálculos (`core/calc` y lo que usa de `core/util`), sin navegador: lo que suma un alimento, un día y un periodo, los objetivos (Mifflin-St Jeor y el reparto de macros, con 5.000 casos al azar), el volumen de una sesión, la mejor marca, el lunes de una semana y las fechas en los cambios de hora, y lo que escribe el usuario (`typedNum`). También las reglas del entreno: en qué se mide un ejercicio, qué serie cuenta para las marcas (de 1 a 30 repeticiones, sin drop sets), la duración sin pausas, la progresión (3.000 sesiones al azar: sube, baja o mantiene, y cada serie parte de su peso), la descarga y el drop set (nunca más que el peso normal) y la suma de kilómetros. Y lo que se reutiliza para ir más rápido: el lunes de cada día (`mondayKey`) y los formatos de fecha (`fmtDate`), iguales a la cuenta directa en todos los días de dos años. |
| `tests/parts.test.mjs` | Cómo se reparte lo guardado en claves (`core/parts`), sin navegador: qué va en el núcleo y qué en cada parte, las comidas por meses, que partir y volver a juntar deja el estado igual, y que una parte dañada o que falta no se da por buena. |
| `tests/fig3d.test.mjs` | El motor de las [figuras de ejercicio](figuras.md) sin navegador, tal como va en la app (compuesto como lo hace `build.py`, en modo estricto): hace los 529 ejercicios, cada uno se dibuja en nueve momentos del gesto sin números rotos y ocupa lo que una figura, lo que usa cada dibujo lo define él o el motor, y su reloj va de 0 a 1. También `Fig3D.bounds` con casos hechos a mano, y los encuadres ya calculados (`data/figboxes`): uno por ejercicio, con su forma, y uno de cada veinte vuelto a calcular. |
| `tests/dominio.test.mjs` | El paso de las cuentas al [dominio nuevo](backend.md#el-dominio-de-las-cuentas) de su correo técnico (`tools/admin/cuentas.mjs`), sin navegador ni Firebase, con una Authentication de mentira que, como Firebase, da por caducadas las sesiones al cambiar el correo: el simulacro no cambia ninguna cuenta y dice si las sesiones se conservan; «aplicar» las pasa todas con su mismo identificador, su contraseña, su rol y sus sesiones abiertas (también si Firebase solo deja devolver su validez en una petición aparte: el ensayo lo nota y las de verdad se pasan así, sin probar otra cosa) y no pasa ninguna si no se conservarían o no se ha podido comprobar; «aplicar-todo» las pasa de todos modos; se puede repetir; sin las reglas nuevas publicadas o si el ensayo falla no se toca ninguna; un usuario ya ocupado no se pasa solo; lo escrito no lleva usuarios ni correos, y los dominios, la clave y los modos son los de la app, las reglas, el servidor de prueba y el flujo de GitHub. Y la entrada por la API pública (`tools/admin/web.mjs`): primero dice venir del origen de la app, como un navegador, y si la clave no lo admite, de la dirección entera; renueva con la que valió; si no vale ninguna, el error lleva el código y el motivo de Google, sin el mensaje. |
| `tests/limpieza.test.mjs` | La [limpieza de cuentas](backend.md#limpieza-de-cuentas) (`tools/admin/inactivas.mjs`), sin navegador ni Firebase, con una Authentication y un Firestore de mentira: se elimina la cuenta con dos años sin entrar ni renovar la sesión, con sus datos y sus avisos, y no la que entró o escribió algo después, ni la de un administrador, ni una sin fechas; los dos años, por el calendario; los restos de una cuenta que ya no existe se borran y los de una que sí existe (aunque no saliera en la lista) no; las contraseñas temporales caducadas; el simulacro no borra nada y dice lo que borraría; con más cuentas o más restos que el tope, o sin ninguna cuenta en Authentication, no se borra nada y falla; un fallo al borrar una no para las demás; lo escrito no lleva usuarios, y los modos y el plazo son los del flujo de GitHub y los de la Política de privacidad. |
| `tests/legal.test.mjs` | Los textos legales (`data/legal`, `i18n/en-legal`) y su paso a HTML (`profile/legaltext`), sin navegador: título, lema, apartados numerados, listas, negritas y enlaces; solo enlaces `https` y a las pantallas de la app, y nada de lo escrito se cuela como HTML; sin marcadores por rellenar, correos, NIF ni direcciones de la app; lo decidido está escrito (16 años, dos años sin actividad, sin delegado, eliminar cuenta, el contacto dentro de la app); el inglés tiene los mismos apartados, las mismas listas y los mismos enlaces, y dice que vale el español; y las versiones de `cloud/consent` son las que aceptan las cuentas de las pruebas. |
| `tests/equipment.test.mjs` | «Equipamiento» en el Overview (`workout/equipmap`, `data/equipment`), sin navegador: cada ejercicio de la librería pide material que la app conoce, sin repetir; el que no pide ninguno es solo la máquina cualquiera; un ejercicio quitado pide lo mismo que el que lo sustituye y uno del usuario, nada; el material de algunos ejercicios y el de un día (por orden de aparición, «Peso corporal» solo si no hace falta nada más); y los iconos: cada material con el suyo y ningún archivo de más, los del catálogo en WebP sin pérdida de 192 × 120 y los dibujados en SVG del mismo tamaño, solo en su gris y sin nada que cargar ni ejecutar. |
| `tests/catalog.test.mjs` | Las tarjetas de los grupos de la librería (`data/catalog`), sin navegador: una por grupo con ejercicios, en el orden aprobado (el de `GROUPS`), ninguna de más; cada una con su id, y solo Funcional y Cardio anchas; y sus imágenes de `src/img/catalog`: la ilustración en WebP con transparencia y el icono sin pérdida, del tamaño que dicen los datos, y ninguna de más. |
| `tests/smoke.py` | Arranque, pestañas, entreno completo, comidas, hojas, actualizaciones, política de seguridad y persistencia, en el archivo único y en el paquete; el color de la barra del sistema y el fondo de la app, liso (negro en oscuro), con Cristal y sin él. |
| `tests/figures.py` | Las [figuras de ejercicio](figuras.md) en la app: las 529 miniaturas dibujadas como imagen de su tamaño; las listas (la figura en cada fila, los huecos del mismo tamaño que se llenan con la lista abierta, al momento al volver a abrirla y, tras recargar, de lo guardado en el móvil sin descargar el motor; lo guardado con otra huella de las figuras se tira y se dibuja otra vez); la ficha; la hoja «Cómo se hace» de un ejercicio de cada clase (figura grande arriba en 4:3, músculos en pequeño y texto, que se mueve y sigue dibujada tras varios gestos; los ciclos no se paran; fuera de la vista no se dibuja); a 320 y 768 px; con «Reducir animaciones», las posturas quietas; los colores pintados de verdad; el entreno; sin errores de JS ni choques con la CSP. |
| `tests/security.py` | Nombres, foto de perfil y datos con HTML malicioso en 55 pantallas, también desde una copia manipulada: no debe ejecutarse nada, ni siquiera sin la CSP; y con la CSP, que lo inyectado no se ejecuta ni conecta con otros sitios. Y una copia de seguridad manipulada entera (código HTML en cada texto, en lugar de cada número y en claves nuevas, con todos los tipos de datos): la app arranca y ninguna de sus 70 pantallas y avisos lo ejecuta ni falla. |
| `tests/a11y.py` | Accesibilidad en 55 pantallas: botones con nombre, campos con etiqueta, lo que se toca anunciado como botón, cada hoja, página, aviso o menú anunciado como ventana con nombre y la zona táctil de cada control, medida tocando y con la pantalla quieta (cuenta la zona que responde, aunque el botón se vea más pequeño, y falla si otro control se la quita): en el entreno (a 390 y 320 px), 44 × 44 px; en el resto, ninguno por debajo de 24 × 24 px (WCAG 2.2 AA), y dice cuántos llegan a 44 (el 39 % de 1.865; el 85 % sin las filas de la lista de alimentos, que son más de la mitad). Aparte, que el foco va a cada ventana al abrirla y vuelve a lo que la abrió al cerrarla, también cuando tocar un botón no le da el foco, como en Safari (I-06). También, que la CSP no bloquea nada de la app. |
| `tests/layout.py` | Tamaños de pantalla (auditoría de la V1.0.3): las 55 pantallas a 320 × 568 (iPhone SE), 360 × 740, 430 × 932, 768 × 1024 (tableta) y 1280 × 800 (portátil). En cada una, la página y la ventana de encima no se desplazan en horizontal, nada visible se sale por un lado y ningún texto queda cortado sin puntos suspensivos; en pantallas grandes, el contenido va en una columna centrada. En Chromium, además, que al arrancar con datos nada da un salto (layout shift). Si la página sale más ancha que la pantalla, dice quién la ensancha, también cuando no tiene caja propia (en WebKit, el texto elegido de un `select` cuenta como contenido que se sale): recorta el contenido de cada hijo, de fuera adentro, y se queda con el que más la estrecha. |
| `tests/contrast.py` | Contraste de los textos (WCAG AA: 4,5:1; 3:1 los grandes y los signos que hacen de icono) contra lo que tienen detrás de verdad: dos capturas de cada pantalla, una con las letras transparentes. Los dos temas en las 55 pantallas y, en las principales, sin Cristal, con el Cristal suave y el intenso, y con cada color de acento y uno propio: unos 35.000 textos en 32 configuraciones. Solo en Chromium (los colores son los mismos en cualquier navegador). |
| `tests/features.py` | Nutrición (tipo de día según la rutina, ayudas, botones de cada comida, objetivos a mano que no se pisan, alimentos por grupos), Perfil y Ajustes (sin datos personales, con «Cerrar sesión»), medallas e informe de fallos. |
| `tests/foods.py` | Alimentos en línea con Open Food Facts simulado (ninguna petición sale a internet; I-22): buscador nuevo primero y el antiguo de respaldo, sin los signos de la sintaxis de búsqueda, reintento, caché, un mensaje para cada fallo (sin conexión, saturado, tarda demasiado, sin resultados, sin datos nutricionales) y el código de barras (las dos consultas y su reintento; una cámara que se abre o falla tarde y una respuesta que llega con la hoja ya cerrada no pisan nada). Nutri-Score (F-43) y «Mis alimentos» (F-44): guardar al añadir, sin repetir, borrar, y datos dañados. |
| `tests/programs.py` | Los programas de M3: ciclos de Push Pull Leg y Full Body (semanas que siguen el ciclo, Workout y Nutrición), programas según el sexo, técnicas en los programas y en el entreno (pirámide, drop set, rest-pause, myo-reps; las filas extra del drop set y del rest-pause, en AMRAP: en blanco, sin darse por hechas hasta apuntar las repeticiones, la serie de antes con las suyas y ninguna en la descarga), semana de descarga (aviso, hoja, 65 % y 2 repeticiones menos, omitir, configurable), rotación de ejercicios, «Volver a generar» y consejo y ejecución de cada ejercicio. |
| `tests/session.py` | La pantalla de entrenamiento de M4: Tips y Discos con icono, desplegables cortos de tempo y descanso (y que el valor de arriba cambia), peso sugerido (gris, se propaga, pirámide, drop set, historial, registrado al marcar), ventana de cada técnica, superseries y triseries por rondas (10 s, descanso de la ronda, 2:30 por defecto, «Saltar», «Anterior», sin descanso automático, a qué serie va la pantalla; unir y separar, y circuito de cuatro o más), barra inferior pegada al borde y reloj del WOD (anillo, saltar la cuenta atrás, pausa, último minuto, Tabata, EMOM y For time). De la V1.0.1: las herramientas de cada ejercicio alineadas (I-26), WKT y DS/RP (I-25, I-27), «¿Guardar el entreno?» al marcar la última serie (I-28), el paso al día siguiente sin saltar descansos (F-41) y el RPE opcional con su explicación (F-42). De la 1.0.4.2: la página del WOD antes de empezar (la esfera de AMRAP, EMOM y For time, el mapa del Tabata con su línea, − y + a su paso y en sus límites, lo escrito, el EMOM partido en rondas, sin límite en el For time, la cuenta atrás con un toque, el foco que se queda y lo guardado de cada modo). De la revisión técnica del 29-11-2026: las dos cuentas atrás del descanso, la de la tarjeta y la de la cabecera, a la vez, y que sin entreno en marcha ningún toque del entreno (pausa, series, descanso, casillas) falle ni cambie nada. |
| `tests/training.py` | El entreno a fondo (auditoría de la V1.0.3): guardar en pausa no cuenta la pausa; reanudar un entreno a medias con el día del plan cambiado (o sin él) sigue con sus ejercicios y guarda cada serie en el suyo; un Swap a mitad deja las series hechas en el ejercicio con el que se hicieron; los arrastres con peso no tienen récords; una serie sin repeticiones, de más de 30 o un drop set no dan marca; la progresión, con cada serie desde su peso y frente a la regla escrita aparte en 60 sesiones al azar; la descarga y el calentamiento, nunca más pesados que la serie; ejercicios propios (sin duplicados, renombrar con todo lo suyo, eliminar; buscar uno por su nombre da lo mismo que recorrer la lista); workouts a medio crear, nombres vacíos y días sin ejercicios; y borrar un registro con sus series. Y reanudar uno guardado sin su semana (de otra versión): sigue en la de ahora. |
| `tests/ondemand.py` | Los entrenos a la carta en la app: su tarjeta de Workout, la lista, la vista previa (bloques, series, repeticiones, tempo y variante) y el entreno: su día sobre el del plan, el objetivo serie a serie y sin RIR, la serie gigante y sus descansos, las AMRAP (en blanco y sin darse por hechas hasta apuntar las repeticiones), guardar (con el nombre de la rutina, sin completar el día del plan), reanudar y el inglés. |
| `tests/fast.py` | El entreno rápido en la app: la última tarjeta de Workout y su icono, las preguntas (el tiempo de 5 en 5 y sus límites, los grupos que caben, el reparto de 5 en 5 % que siempre suma 100 con sus minutos, en casa con peso corporal sin hombros, bíceps ni antebrazos, «Ver propuesta» sin grupos), la propuesta (cifras, reparto, superserie, drop set, descansos, «Otra propuesta»), el entreno (sobre el día del plan, guardado como «Entreno rápido», sin completar el día), que las respuestas se recuerdan y el inglés. |
| `tests/followup.py` | Perfil, ajustes y seguimiento de M5: recordatorio de pesaje (intervalos, «Otro» con tope, cuándo toca, aviso una vez al día, «Mañana», tarjeta del Dashboard, ciclo nuevo al pesarse y el evento .ics), análisis mensual (desde el primer mes, mes por defecto, cifras y comparación, entrenos por semanas, récords, peso y objetivo, alimentación, otros datos, conclusión, ‹ › y el PDF: cabecera, páginas, pie, texto en Windows-1252 y tabla de objetos), nota de actualización con «Cerrar», archivo de copia con nombre fijo y datos dañados. |
| `tests/experience.py` | La experiencia de uso de M6, con gestos táctiles (eventos de puntero, como el dedo) y el reloj de prueba: colores de serie y propio (con su contraste), vista previa, reducir animaciones y pestaña al abrir (F-31); la burbuja de la barra (bajo su pestaña, mantener pulsado y arrastrar, deslizar sin esperar, vibración, cancelar; F-38); deslizar para volver (la página sigue al dedo, cuándo vuelve y cuándo no, dónde no empieza, en qué pantallas vale; F-37); «atrás» del sistema, accesos directos del icono y globo del icono (F-39); el recorrido (cuándo sale, textos, los 5 pasos con su foco, también en un iPhone pequeño, «¡Listo!», solo una vez, desde Ajustes; F-36); y las descargas con la app instalada, que en el móvil abren «Compartir» (PDF del análisis, copia y evento del pesaje; T-06). De la V1.0.1: sin negro al volver deslizando (página de debajo, sin desenfoque mientras se mueve, sin entrada de más del historial en iPhone; I-20; y, desde la 1.0.4.1, la pestaña debajo de Overview y de Evolución del peso, en el punto en que se dejó, y los grupos debajo de un grupo de la librería), la banda de arriba del iPhone contra el difuminado del sistema (iOS 26), el sonido tras el silencio o una interrupción (I-21, con un AudioContext simulado), el color propio sin repintar la app en cada tono (I-18), la barra sin medir en cada movimiento (I-19), la bienvenida y los datos de una cuenta nueva y Workout sin programa (I-23, I-24), el logo según el tema y el azul de partida (F-40) y el sistema del móvil (T-28). Con toques de verdad (Chromium), también deslizar hacia abajo para cerrar «Cómo se hace» durante un entreno, empezando sobre la figura, sin que el entreno de detrás se mueva (ni al arrastrar en el fondo oscuro). |
| `tests/ux.py` | Avisos, deshacer y «atrás» (auditoría de la V1.0.3): un aviso largo cabe en la pantalla a 320 y a 390 px, no recoge los toques (lo de debajo sigue respondiendo), lo leen los lectores de pantalla y dura más con «Deshacer»; lo que se quita sin preguntar (un alimento de una comida, un ejercicio del día, un plato guardado, una serie ya hecha, las marcas de la semana y la plantilla que se sustituye) vuelve tal como estaba; «atrás» en un grupo de la librería vuelve a los grupos; y, en el paquete, lo que se descarga al usarlo dice «Cargando…» si tarda, avisa si no llega y se puede volver a intentar. |
| `tests/safety.py` | Registro de errores, aviso al usuario de un error que nadie recoge (como mucho uno cada 30 s), datos dañados, aviso al no poder guardar, copias automáticas (una al día, también al volver a la app sin haberla cerrado; si el navegador cierra la conexión con ellas, se vuelve a abrir, y no bloquea a otra pestaña) y pantalla de error de arranque. |
| `tests/storage.py` | Guardado por partes: formato (el núcleo en localStorage y las partes en IndexedDB, con la lista de las que tiene que haber), paso desde localStorage (la V1.0.1) sin perder nada, datos de la serie de prueba (no se migran), escribir solo lo que cambia y en orden (una parte nueva antes de nombrarla, una que sobra después), las partes que la acción dice haber tocado y el repaso de después (también al salir de la app), partes dañadas o que faltan (no se guarda ni se sincroniza nada hasta poder leerlas), sin IndexedDB (todo en localStorage), aviso de espacio y Diagnóstico, falta de espacio, un guardado que falla con otro decidido detrás (el núcleo no nombra la parte que no se escribió, y al volver a abrir los datos se leen), restaurar y borrar (sin conexión, no borra nada), la pantalla de error y la app abierta dos veces (dos páginas sobre lo mismo guardado: la marca de cada guardado, quién se queda atrás, el aviso y la recarga, sin estar a la vista, sin haberse enterado, y el entreno en curso, que lleva una sola). Y la recarga, que no es otra ventana: el aviso que llega tarde de lo que la página ya leyó (o de lo que ella guardó) no la deja atrás; si quien guarda después es la página anterior de la pestaña, la nueva se recarga sola, sin aviso, una vez por cierre; con la marca de otra, el aviso de siempre; y catorce recargas seguidas con el repaso pendiente, sin que salga nunca el aviso ni se rompa nada. |
| `tests/calc.py` | Cálculos y validación: el total del día y de cada comida frente a la suma de sus alimentos (30 días al azar, también con comidas fuera del reparto del día) y frente al Dashboard; objetivos de kcal y macros (Mifflin-St Jeor, 300 perfiles al azar); gramos, alimento nuevo, peso y datos biométricos imposibles; volumen de un entreno en kg y en lb; 1RM estimado; «Últimos 7 días», y el día anterior y siguiente en los cambios de hora (zona Europe/Madrid). |
| `tests/dashboard.py` | El Dashboard frente a los registros (auditoría de la V1.0.3): con cinco meses de entrenos, cardio, WOD, pesajes, comidas e historial al azar, cada cifra y cada gráfica se compara con la misma cuenta hecha aparte: resumen, columnas de volumen, calendario, semana y rachas, récords y línea de récords, progreso de un ejercicio en sus tres medidas, cardio, peso (con su historial y borrar), Registros (también por tandas, con 150 entrenos más: al llegar al final y con «Ver más registros»), la nutrición de 7 días y el estancamiento; todo se pone al día al guardar y al borrar un entreno. Además, cada CSV exportado (una fila por dato, con sus valores) y la copia de seguridad: restaurada sobre otros datos, deja el estado idéntico. |
| `tests/render.py` | Pintar con cambios mínimos: cada pantalla queda igual que pintada de cero y se conservan foco, texto escrito y desplazamiento. |
| `tests/english.py` | El inglés en el navegador ([Idiomas](idiomas.md)): qué idioma sale con cada móvil (inglés, español, otro, varios) y con cada elección guardada, y que la página dice lo mismo que la app; Ajustes → Idiomas (cambiar recarga y se recuerda; Automático vuelve al del móvil); las 119 pantallas en inglés sin un texto en español a la vista ni uno que la app sabría traducir; fechas, buscadores, consejos, nota de la versión, CSV, nombres de archivo y pantalla de error del arranque; que con los mismos pasos (entreno, cardio, tres WOD, un alimento) se guarda lo mismo en inglés que en español; y que en español no cambia nada ni se busca en el diccionario. `SF_ENGLISH_SCREENS=10` deja el paseo en diez pantallas. |
| `SF_LOCALE=en-US` con `tests/layout.py` y `tests/a11y.py` | Las mismas dos pruebas con la app en inglés, donde los textos miden otra cosa: ningún desborde ni texto cortado en los cinco tamaños, y los nombres, los roles y las zonas táctiles de cada control (así salió que «Skip», más corto que «Saltar», se quedaba en 38 px de zona). El foco en las ventanas, que se comprueba por su nombre en español, solo se pasa en español. |
| `tests/cloud.py` | La cuenta y la nube con dos móviles: registro e inicio de sesión, sincronización (también sin conexión y con cambios en los dos; un cambio hecho en su sitio cuenta como pendiente), preferencias (también el color propio), recorrido de la primera vez (sale en la cuenta nueva y no en el otro móvil), borrar en uno, un índice que nombra documentos que ya no existen (I-11), cambios seguidos en una sola subida (como mucho 30 s después del primero, y ya al pasar a segundo plano), datos del móvil dañados (se vuelven a bajar, sin borrarlos en la nube) o que faltan (no se sincroniza y «Bajar de mi cuenta» los recupera), el móvil sin poder guardar (lo subido y lo bajado sin guardar no se apuntan como sincronizados y, al volver a abrir, bajan de la nube; al volver a haber sitio, todo queda guardado y apuntado, sin adelantarse a una sincronización a medias), la misma cuenta en dos pestañas del mismo móvil (la que se queda atrás no sube lo suyo ni borra nada de la nube), espera tras cinco fallos, cerrar sesión con un guardado todavía en marcha (no deja datos a medias: sale el inicio de sesión y se puede volver a entrar), Administración, contraseña temporal y sesión caducada (también la espera tras cinco fallos al volver a entrar), el dominio de las cuentas (una cuenta nueva se crea con el de ahora; una con el anterior entra igual y, al pasarla, su sesión sigue abierta y lo que no había subido llega a la nube; si las sesiones no se pudieran conservar, su móvil vuelve a entrar con la contraseña de siempre sin perder nada; el correo técnico no se ve en ningún sitio), fallos y sugerencias (enviar, sin conexión, vista, respuesta y arreglado, también en Perfil), copia de seguridad en la nube (la primera y la semanal solas, a mano, sin pisar una copia con más datos, restaurar), foto con consentimiento, cerrar sesión y borrar todos los datos (también la copia, el sexo del perfil y las copias automáticas del móvil), y lo de la V1.0.4: lo aceptado al crear la cuenta llega al perfil; una cuenta sin ello ve la pantalla que lo pide y no baja ni sube nada hasta aceptar, y al aceptar en un móvil el otro sigue; el contacto de privacidad; en un móvil recién entrado, «Exportar una copia» baja de la nube lo de la cuenta solo para el archivo (también si la app se cerró en esa pantalla) y al aceptar lo de partida del móvil no pisa nada; unas condiciones de una versión posterior, aceptadas con una app más nueva, valen también y no se pisan, y unas que ya no valen se piden de nuevo sin tocar los datos; retirar el consentimiento (borra los registros, la cuenta sigue y el otro móvil, al sincronizar, borra también los suyos y lo pide de nuevo); y «Eliminar cuenta» (contraseña equivocada y, con el Firebase de prueba, un fallo a medias que deja la cuenta y se puede repetir y el servidor que no deja borrarla; al terminar no queda nada suyo en la nube ni en el móvil, ya no se entra con ese usuario, y el otro móvil dice que la cuenta ya no existe, no devuelve nada a la nube y borra lo suyo al cerrar la sesión); sin código inyectado ni choques con la CSP. App Check, sobre una compilación con él configurado y su CSP de verdad (`python3 build.py --appcheck`) y con reCAPTCHA y el cambio de tokens simulados: cada petición lleva su token, que se pide una vez por hora; la CSP admite el código, el marco y las peticiones de reCAPTCHA; su sello no se ve ni ocupa sitio; y sin conexión, con reCAPTCHA bloqueado o sin responder, la app entra y sincroniza igual, sin token (el fallo queda anotado una vez). Con el Firebase de prueba (`tests/fakefb.py`) o, con `SF_CLOUD=emulador`, con el emulador; con él, además, la limpieza de cuentas de verdad (`tools/admin/limpieza.mjs`): el simulacro cuenta sin borrar ni nombrar a nadie; «aplicar» borra los restos de una cuenta que ya no existe y una contraseña temporal caducada, sin tocar las cuentas con actividad; y, como si hubieran pasado dos años, elimina las cuentas con todos sus datos, menos la del administrador. Y con App Check exigido, como en Firebase desde el 28-11-2026: con reCAPTCHA, la app sincroniza igual; sin él, la nube no la deja sincronizar, lo del móvil sigue entero y, al entrar, el aviso dice por qué. |
| `tests/syncfuzz.py` | Pruebas al azar del guardado y la sincronización ([más abajo](#pruebas-al-azar-del-guardado-y-la-sincronización)): dos móviles de la misma cuenta, con una o dos pestañas cada uno, hacen una secuencia aleatoria de acciones, sincronizaciones y recargas, con fallos por medio (el móvil sin sitio de cinco formas, sin red, la app cerrada de golpe y abierta dos veces). Al final se comprueba que no falta nada de lo que quedó guardado o subido, que no vuelve nada de lo borrado, que los dos móviles y la nube tienen lo mismo y que volver a abrir no cambia nada. |
| `tests/login.py` | El aspecto del inicio de sesión (F-33): la foto del gimnasio detrás, ya cargada, a toda la pantalla y sin deformarse; siempre en oscuro, también con el móvil en claro, y con el tema del móvil en cuanto se entra; a diez tamaños (del móvil más estrecho a un ordenador, y tumbado), sin nada que se salga de ancho y con cada texto por encima del contraste AA contra lo que tiene detrás de verdad, al entrar y al crear cuenta; debajo de la tarjeta, al entrar, cómo recuperar la contraseña, los enlaces a Privacidad y al Aviso legal y, con App Check, «Protegido por reCAPTCHA.» (sin nombrar las condiciones de Google, tampoco en Privacidad); al crear cuenta (V1.0.4), las dos casillas sin marcar, con sus enlaces, que abren los textos sin sesión y vuelven al formulario sin perder lo escrito, y sin las dos no se crea; la pantalla de la aceptación de una cuenta que ya existía, a tres tamaños y con su contraste; en el paquete, la foto es un archivo que el service worker guarda. |
| `tests/covers.py` | Las portadas de los días (`data/photos`, `workout/images`): la de cada día de los programas, por su nombre, con el perfil de hombre y con el de mujer (las de la modelo; la de competición, la del trineo mientras no haya otra); el descanso propio de las semanas con CrossFit, Hyrox o funcional; los días cuyo nombre no dice nada (Full Body), por su primer ejercicio y sin repetir portada en la semana; los workouts personalizados y su selector, con las fotos del perfil; las otras fotos de las portadas (`tools/variantes.py`): las del modelo con el perfil de hombre y las de la modelo con el de mujer, sin mezclar, otra cada semana y distintas para dos días con la misma portada en una semana (Push A y Push B, los descansos), la misma al volver a pintar y en el Overview, una para cada rutina de Entrenos a la carta y la de cada programa en Programas (sin repetir mientras quede otra); que todas cargan y el paquete las guarda; y que el texto de la tarjeta del día se lee (AA) sobre cada foto de las 22 portadas, de hombre y de mujer (73). |
| `tests/deploy.py` | Paquete servido por HTTP: con App Check, si reCAPTCHA no carga (con conexión o en modo avión) la app abre igual y la pantalla de error de arranque queda solo para el código de la propia app; service worker (el código sale de la caché sin volver a pedirlo y lo demás se revalida; si un trozo de código no llega al instalarse, no se guarda una página a medias y se reintenta), manifiesto con los accesos directos del icono (que abren su pantalla sin conexión y con ella, sin dejar en la caché otra copia de la app con su dirección), sin conexión, código y fotos en caché, carga diferida (WOD, CSV, escáner y el catálogo de ejercicios), aviso de versión nueva (publicando de verdad otra versión), novedades, la revisión de la versión instalada (una cuarta cifra), que se anuncia, llegada de una versión con un número menor (como la 1.0.0 tras la 1.24.0) y de una corrección con el mismo número (sin aviso ni novedades). Al activarse una versión, el código de la anterior se conserva y el de dos versiones atrás se borra. Si el motor de las figuras no se puede descargar (sin service worker, con el servidor negándolo): la app sigue, las miniaturas esperan en su hueco, se pide una vez y otra al rato (no una por miniatura), abrir «Cómo se hace» lo pide una sola vez y, al volver la conexión, la figura se pone sola y las miniaturas se dibujan. Y la actualización de un móvil que viene del service worker anterior ([`tests/sw-anterior.js`](../../tests/sw-anterior.js), el de hasta la V1.0.2) con la copia vieja que dejaba un acceso directo, con la caché HTTP caducada: el service worker nuevo la borra, «Actualizar» carga la versión nueva, la app sigue abriendo y, mientras tanto, la página abierta de la versión anterior aún carga lo que no había usado. |
| `tests/supabase_pruebas.py` | La versión de pruebas (temporal: [pruebas/README.md](../../pruebas/README.md)), con un Supabase y una renovación del token de prueba: sin sesión, la cinta «Versión de pruebas» y nada más; con cualquier cuenta, el diagnóstico de Supabase hace las siete llamadas de cada ronda, en orden y por POST, con sus cabeceras (`apikey`, `Authorization` salvo en la séptima, `Content-Type` y `Content-Profile`) y parámetros, y enseña de cada una el estado HTTP, el tiempo, cuántos resultados y el error; la primera ronda de la página es en frío y las demás en caliente, con la tabla de tiempos; «Renovar el token» pide uno nuevo y la ronda va con él; al cerrar la sesión y volver a entrar, las rondas siguen y la siguiente es de una sesión nueva; el informe junta las comprobaciones, los tiempos y las rondas sin tokens, ni el uid, ni el usuario, ni el correo (lo guardado en la pestaña, tampoco); con un error que repite el token, un rol que no existe, una respuesta que no es JSON, el límite de llamadas o sin conexión, lo dice. Las tandas de la API v2 (anexo 9A, §6), con una cuenta normal y con la de admin: búsqueda v2 y fichas (26 llamadas en orden, con sus parámetros, el token salvo en las de «sin sesión» y el esquema off_2m), las 16 categorías, la página 2 con el cursor de la última fila tal cual, el inglés y un cursor incompleto; lo que no cuadra con el contrato falla y lo dice; el límite (429) y su recuperación, preguntando antes; las comprobaciones, las latencias (p50 y p95), las peticiones y el informe, sin tokens ni datos de la cuenta. La concurrencia (de 2 a 5 cuentas, [más abajo](#concurrencia-de-la-librería-de-2-a-5-cuentas)): una hora mal escrita se rechaza; la cuenta atrás y, a su hora, las 96 llamadas de los dos minutos con su reparto (32 búsquedas, 8 de ellas dentro de una categoría; 24 listas de categoría, 8 de ellas la página 2 con su cursor; 32 fichas y 8 del escáner); el informe, con el p50 y el p95 de cada función, los errores y lo recibido, las dos ráfagas con lo que pasó hasta su última respuesta, y sin el token ni datos de la cuenta. Con un corte de red como el de la prueba del 03-12-2026 (la red se lleva nueve llamadas seguidas, entre ellas la primera página de dos categorías) y un 429 por ir demasiadas a la vez (`PT429` con el detalle `concurrent`): el informe dice qué se quedó sin respuesta, cuándo y que lo cortó la red, lo que avisó el navegador, y cuenta ese 429 aparte del del minuto; las nueve y las dos páginas 2 que no se pudieron pedir se repiten al acabar, con el cursor de su página 1 repetida. La versión del panel (desde el 04-12-2026): la página lleva la huella de su `version.json`; con otra publicada (una copia vieja, como la que enseña el service worker de la app), la cinta y el panel lo avisan con «Recargar», la carga no empieza (tampoco si se sabe mientras espera su hora) y el informe lo dice; «Recargar», con un service worker, pide antes la página con `?fresh=`; sin poder saberlo, «sin comprobar», sin aviso ni bloqueo; y cada carga dice con qué huella se hizo. El 429 del cupo del día (detalle «daily», desde el 04-12-2026): una carga lo cuenta aparte y no lo repite, y una ronda lo explica; y los del 05-12-2026, el del tope de todas las cuentas (`global`) y el de la conexión (`ip`), también. Y la app publicada no lleva nada de esto. |
| `tests/nutricion_v5.py` | Nutrición V5 en la versión de pruebas ([src/js/nutrition/v5](../../src/js/nutrition/v5/README.md)), con un Supabase y un Firebase de prueba: el botón + (44 px, centrado encima de la barra, solo en Nutrición) y su menú (las tres acciones en su sitio, la X roja girada −45°, cerrarlo con la X, tocando fuera, con Escape y sin animación); las comidas sin botones (los tres pasan al + y «Buscar» se quita); la hoja al 85 % con sus cuatro pestañas y «Añadir a» (y la comida que propone); Alimentos con lo de siempre (un habitual, la lista, los gramos, «Añadir» y los habituales), Nuevo (lo que falta o no vale, y «Mis alimentos»), la Librería con la API v2 (las 16 categorías reales, la búsqueda con sus cabeceras y parámetros —también lo no clasificado—, una sola llamada al escribir deprisa, la caché, kcal y Nutri-Score en las filas sin consultas por fila, la lista de una categoría por páginas con el cursor de la última fila, sin repetir, sin dos cargas a la vez y con el error de una página, buscar dentro y en toda la Librería, sin resultados, el límite de consultas y sin conexión), la ficha (con get_food_v1 y el código exacto de la fila; su categoría, los indicios de la referencia que no eligen nada, confirmar la etiqueta y la unidad la primera vez, recordarlo, los nutrientes con «—» sin dato, anotar otra vez desde el servidor por el mismo camino, lo que se guarda con su huella, review cada vez, hold, un código que no está, un alias que no hereda la confirmación y la ficha que cambia y deja de valer), el escáner con el código escrito, los platos guardados (guardar, añadir, borrar preguntando y deshacer), lo anotado en ml y sin dato en la pestaña; el proyecto restringido por su cuota (402); lo bloqueado en la Librería (la ficha en hold y el formulario «Nuevo» vacío; un producto que pasa a hold con su ficha abierta, que al anotar ya no se anota; añadir un plato, repetir la comida de ayer y aplicar una plantilla con un producto bloqueado, que no copian nada y dicen cuál; sin conexión, tampoco; con todo bien, se copia; y «Mis alimentos» con un código bloqueado, que no se añade), el UPC-E (escrito, que prueba sus 8 cifras y su UPC-A, y leído por una cámara de prueba, que busca primero el UPC-A; en WebKit, que no reproduce un lienzo como cámara, esa lectura no se prueba) y las 300 confirmaciones, que al pasarse quitan la más antigua; en inglés, a 320 y 820 px; sin errores, y la app publicada sin nada de esto. Y el 429 por tener demasiadas consultas en curso a la vez (`PT429` con el detalle `concurrent`), en una página nueva: no es el límite del minuto, así que la consulta se repite sola y salen los resultados; si sigue igual tras dos repeticiones, lo dice con una espera de 2 s y, pasados, «Reintentar» busca. Y el despertar de la Librería, en dos páginas nuevas: con la hoja en Alimentos no sale nada; al enseñar la Librería sale una búsqueda mínima con la sesión (`search_foods_v2`, una fila de «zzqx», en todo el catálogo), sin que se note; la primera búsqueda de verdad espera a que conteste y sale justo después; volver a la Librería o abrir otra vez la hoja no despierta otra vez; y si el despertar no contesta, la búsqueda sale igual a los 1,5 s, y que falle no se dice. Lo copiado sin poder comprobarlo (decisión 7, desde el 04-12-2026): sin respuesta de la Librería, sin conexión y con el cupo del día se copia igual, se apunta (`S.foodLib.p`) y Nutrición lo dice en ese día; al volver la conexión se comprueba: si está bien se olvida, y si está bloqueado lo avisa con «Quitar de este día» (que se puede deshacer) y «Dejarlo». El cupo del día en la Librería (429 con el detalle «daily»): lo dice, sin «Reintentar», y no vuelve a llamar. Desde el 05-12-2026 (punto 21): las listas piden 20 filas y solo las columnas que se usan (`select`); si el servidor no acepta el `select`, se repite una vez sin él y ya no se manda; la ficha recién pedida (menos de 2 minutos) vale para anotar sin volver a pedirla, y una más antigua se pide otra vez; el tope de la conexión (429 «ip»), con su espera y «Reintentar»; el de todas las cuentas (429 «global»), sin «Reintentar», sin volver a llamar y con el plato que se copia igual; y la cuenta bloqueada (403 «blocked»), sin «Reintentar» ni volver a llamar. |
| `tests/nutricion_v5.test.mjs` | Lo puro de la Librería de Nutrición V5 (`nutrition/v5/catalog`), sin navegador: las unidades (kcal_x10, ×100, mg y µg), null frente a 0, la referencia por 100 g o 100 ml que confirma el usuario (con la huella de la ficha, que cambia con sus valores o su calidad), alias, hold y review, la copia de lo anotado, los códigos como texto (de 1 a 64 cifras en las listas, tal cual), las cantidades, el Nutri-Score, las filas de la v2 (kcal, Nutri-Score, categoría), el cursor de la navegación (el de la última fila), la ficha de get_food_v1, los indicios de la referencia (que no eligen nada; en el escáner, los del código leído), que las respuestas de la API que no cuadran se rechazan y el UPC-A de un UPC-E (seis casos de la regla de GS1, y lo que no lo es). |
| `tests/v5_codigos.py` | Lo de después de la depuración de la Librería, en la versión de pruebas, con el Supabase de prueba de `tests/nutricion_v5.py` y un Open Food Facts de prueba (datos inventados): el buscador de Open Food Facts de V5 (una llamada a `lookup_foods_v1` con los códigos tal cual; lo bloqueado no se enseña; lo de la Librería, con su nombre y su marca de allí y su ficha; lo demás, sin datos de contacto; «Nuevo» si no queda un nombre), lo que se añade de él, la Librería sin contestar, las copias con los nombres de ahora, la versión del catálogo (cachés y elegidos hace poco; con el servidor antes de su SQL, estos se intentan una vez y no en cada repintado; desde el 07-12-2026, que nunca baja —una ficha con una versión más vieja se pide otra vez, una sola, y no se usa— y que la ventana de 2 minutos no vale si ha llegado una más nueva), lo anotado de fuera con su código y el habitual que deja (que se mira antes de añadirlo: bloqueado, no se añade), una plantilla con algo de fuera bloqueado (no se copia), los nombres de lo copiado sin código (sin el dato de contacto; la plantilla no cambia), la sesión caducada (sin peticiones; el buscador lo dice, un producto o un habitual con código no se añaden y se ofrece entrar, una copia se hace y se apunta, y Nutrición y la Librería ofrecen volver a entrar), en inglés y a 320 px. |
| `tests/v5_codigos.test.mjs` | Lo puro de los códigos de fuera y de los textos de Open Food Facts (`nutrition/v5/catalog`), sin navegador: el código tal cual (de 1 a 64 cifras), la respuesta de `lookup_foods_v1` y la de `lookup_food_v1` con códigos que no son de 14 cifras, la versión del catálogo y la limpieza de los textos (lo claro se quita; lo comercial y lo dudoso, no; desde el 07-12-2026, también correos escritos de otra forma, perfiles de redes, IBAN, DNI y NIE con su control, un pasaporte, una dirección completa y teléfonos con la O o escritos con palabras, sin tomar por teléfono un código de producto, un lote, una referencia o una cantidad). |
| `tests/v5_fluidez.py` | La fluidez de la hoja de Nutrición V5 y lo retirado solo en la versión de pruebas (09-12-2026), con el Supabase de prueba de `tests/nutricion_v5.py`, que aquí además retiene las llamadas que la prueba quiere contestar más tarde. La lista de Alimentos por tramos: todas las filas en la página, a la vista las 60 primeras y, al bajar o al llegar con el teclado, las siguientes, hasta todas; al volver de un alimento queda donde estaba; buscar y elegir un grupo la dejan en su primer tramo; cambiar la comida de destino solo pinta los habituales. La Librería: «Ver más» añade sus filas sin volver a pintar las que estaban (ni el buscador), deja la lista donde estaba (también mientras carga: el pie conserva su alto) y lleva el foco a la primera nueva, o a «Reintentar» si falla; con una búsqueda en marcha, lo que llega de ella al escribir otro texto no se pinta (ni se repinta «Buscando…») y queda guardado; los elegidos hace poco se ponen al día pintándose solo ellos, con el foco en su sitio. La ficha: elegir la referencia y marcar la comprobación no la devuelven arriba y conservan el foco, y el aviso de una ficha que ha cambiado sale a la vista. Lo retirado ([pruebas/README.md](../../pruebas/README.md#lo-retirado-solo-aquí)): en un día de descanso no está «+ Convertir en día de entreno» (la tarjeta, seguida de los atajos; «Completar descanso» y «+ Añadir ejercicio» al editar un día de entreno siguen) y la cabecera de Nutrición no dice el tipo de día («Mi nutrición» sigue a la derecha y las plantillas, por tipo de día, funcionan); en la app publicada, las dos cosas siguen. |

## Pruebas al azar del guardado y la sincronización

Las pruebas de `tests/storage.py` y `tests/cloud.py` siguen guiones fijos: comprueban los casos que a alguien se le ocurrieron.
`tests/syncfuzz.py` busca los que no: con cada semilla, dos móviles de la misma cuenta hacen una secuencia distinta de

- **acciones**: anotar y borrar entrenos, anotar comidas e historial de ejercicios, cambiar un ajuste;
- **fallos**: el móvil sin sitio (IndexedDB falla al momento, o tarda y al final falla; localStorage lleno; el sitio se acaba
  justo antes o justo después de apuntar lo sincronizado), sin red, la app cerrada de golpe y la app abierta en dos pestañas;
- **sincronizaciones y recargas**, y de vez en cuando una racha de las que más riesgo tienen (bajar algo sin poder guardarlo y
  cerrar, subir con el guardado a medias, borrar sin red lo recién bajado, sincronizar desde la pestaña que se quedó atrás).

Mientras, lleva la cuenta de qué tiene que acabar estando (lo que quedó guardado en el móvil o subido) y qué no (lo borrado). Al
final se arregla todo y comprueba que no falta nada, que no vuelve nada de lo borrado, que los dos móviles y la nube tienen lo
mismo, sin repetidos, y que volver a abrir y sincronizar no cambia nada. Que vuelva algo borrado solo se perdona en el caso
conocido de [lo que puede volver a aparecer](backend.md#lo-que-puede-volver-a-aparecer); que falte algo, nunca.

Una semilla que falla se repite igual: `python3 tests/syncfuzz.py dist/stratafit.html 7 80 -v` enseña sus pasos, y con `-vv`,
además, lo que cada pestaña tiene en memoria, guardado y apuntado tras cada paso. En la batería van diez semillas de 80 pasos
(unos dos minutos); para buscar más a fondo, cualquier otro rango (`20-200`).

### Qué fallos detectan

Unas pruebas que nunca fallan no dicen nada. Para saber si estas encuentran fallos de verdad, se quitó cada protección del
guardado y de la sincronización, una cada vez, y se pasaron las diez semillas de la batería y las pruebas fijas:

| Protección que se quita | Semillas que fallan (de 10) | Prueba fija que también falla |
| --- | --- | --- |
| Lo sincronizado no se apunta si el móvil no ha podido guardar (`saveMeta`) | 9 | `tests/cloud.py` |
| Lo bajado se apunta cuando ya está escrito (`pull`) | 8 | `tests/cloud.py` |
| La pestaña que se quedó atrás no sincroniza ni apunta | 7 | `tests/cloud.py` |
| Una sola apertura de la app guarda cada vez (la marca `ffrev`) | 7 | `tests/storage.py` |
| Una recarga no es otra ventana: el aviso tardío de lo ya leído y lo que la página anterior termina de guardar | — | `tests/storage.py` |
| Tras un guardado fallido, lo que no se escribió no se da por escrito | 10 | `tests/storage.py` |
| Lo subido se apunta cuando el móvil ha terminado de guardarlo (`push`) | 3 | `tests/cloud.py` |
| Un fallo al guardar cuenta como «sin guardar» (`savesBroken`) | 10 | `tests/cloud.py` |
| Al volver a poder guardar, se apunta lo sincronizado que esperaba | 7 | `tests/cloud.py` |
| Un guardado decidido antes de que fallara el anterior no se escribe | 3 | `tests/storage.py` |
| Lo sincronizado no se apunta por delante de lo que aún se está escribiendo | 6 | `tests/cloud.py` |

Las dos últimas protecciones no existían: las pruebas al azar encontraron el fallo que tapa la penúltima (`core/persist`, desde
la V1.0.2) y, al corregir otro caso suyo, el riesgo que tapa la última. Sin fallos provocados, pasan las 90 semillas probadas (de la 1 a la 90).


## Comparar dos versiones

`bash tests/compare.sh vieja.html nueva.html` compara dos compilaciones del archivo único:

| Prueba | Qué compara |
| --- | --- |
| `tests/perf.py` | No pasa ni falla: mide con muchos datos (1,3 MB) el arranque hasta el primer pintado, lo que tarda un guardado, lo que tarda en pintarse cada pestaña, cada letra del buscador de la Librería y lo que tarda en abrirse Registros, para comparar dos compilaciones en el mismo ordenador ([Rendimiento](rendimiento.md)). |
| `tests/walk.py` | Paseo aleatorio diferencial: la misma secuencia de toques en las dos; compara pantalla, datos guardados y sonidos paso a paso. Por HTTP, como el resto. De las figuras 3D compara qué figura va en cada sitio, no si ya está dibujada: la grande, cuál es y no en qué postura se la pilla; de cada miniatura, que está y de qué tamaño, sea aún su hueco o ya su imagen (con una dirección `blob:` distinta en cada pasada); y los degradados que el motor pone en la página al llegar no cuentan. Todo eso depende de lo que tarden el motor y los dibujos, no de la compilación. Antes de mirar, espera a que el navegador haya avisado a las pequeñas de las listas. Donde dos pasos difieren, enseña las líneas distintas del HTML (una etiqueta por línea; cada imagen incrustada, por su tipo y su huella) o si lo distinto son los datos o los pitidos. Con `window.__ffHintCheck`, cada guardado que dice qué partes tocó se comprueba en vez de repasarlo después (I-10): si cambió otra, el paso queda anotado como error. |
| `tests/shots.py` | 55 pantallas × 6 configuraciones (temas, cristal, tamaños de iPhone), píxel a píxel. |
| `tests/samehtml.py` | El HTML de las 55 pantallas en las dos (`python3 tests/samehtml.py antes.html despues.html`): más rápido y preciso que las capturas cuando el cambio es interno; dice el primer carácter distinto. Con `--mas`, 116 estados: además, las subpáginas de Ajustes, los avisos y los estados de edición. Lo que depende del momento (los tiempos de Diagnóstico, la clase que anima la burbuja de la barra) no se compara: dos compilaciones iguales dan 0 distintas. |

Sirve para demostrar que un cambio interno (una limpieza, un cambio de estructura) no altera nada de lo que se ve ni de lo que se guarda.
Si la versión vieja tiene otros nombres de acciones (de antes de la V1.0.2), un quinto argumento con el mapa de nombres
([`tests/nombres-1.0.2.txt`](../../tests/nombres-1.0.2.txt)) hace que `tests/walk.py` traduzca los suyos a los nuevos para tocar lo
mismo y comparar la misma pantalla, y que `tests/shots.py` abra las pantallas de la vieja con sus nombres. Con las clases CSS
renombradas en la V1.0.32 pasa lo mismo: con [`tests/clases-1.0.32.txt`](../../tests/clases-1.0.32.txt), las clases de la versión
vieja se traducen a las nuevas antes de comparar ([Clases CSS](clases.md)). En GitHub, la comparación de cada solicitud de
fusión lo lleva puesto.

## En GitHub

GitHub Actions pasa `tests/run.sh` en Chrome y en Safari en cada cambio de `main`, de las ramas de desarrollo (`desarrollo-*`) y de cada solicitud de
fusión, y el trabajo **Reglas y nube** arranca el emulador de Firebase (Authentication y Firestore, con `firestore.rules`) para
probar las reglas (`tests/rules.test.mjs`: qué puede leer y escribir cada cuenta y el admin, también la copia de seguridad y los fallos y sugerencias; lo aceptado en el perfil, con su forma; que cada cuenta lista y borra sus documentos, sus avisos y su perfil, y nadie los de otra; una cuenta con el dominio anterior, antes y después de pasarla, y ningún correo que solo se parezca al técnico) y la app entera contra él
(`tests/cloud.py` sobre `dist/emu/stratafit.html`, con el script de verdad de la contraseña temporal). En las solicitudes de fusión, además, compara con la versión anterior (paseo aleatorio y capturas). La comparación es
informativa salvo con la etiqueta **`refactor`**, que exige que no cambie nada.

Desde la V1.0.3, además: el trabajo de Chrome pasa `npm audit` a las dependencias de desarrollo (la app publicada no lleva ninguna
librería de terceros); si encuentra una vulnerabilidad alta o crítica, deja un aviso en la ejecución, sin detenerla. Y el trabajo
**Probar en Firefox** pasa la misma batería con el motor Gecko: es informativo (no detiene la publicación), porque la app se usa
instalada en iPhone (Safari) y en Android (Chrome), y sirve para saber si algo depende de un solo motor. Ya sirvió: en Firefox,
«sin conexión» no corta las peticiones del service worker, y así salió el fallo de las actualizaciones tras abrir un acceso
directo ([auditoría](auditoria-1.0.3.md), SW1), que con los otros dos motores no se veía. Una rareza suya al escribir pruebas:
un contexto de Playwright con rutas (`route`) no abre sin conexión una página que sirve su service worker; por eso lo que
todas las pruebas necesitan simulado (reCAPTCHA) va en un guion de inicio y no en una ruta (`tests/browser.py`). Otra: leído
justo después de cambiar la página, `innerText` da el texto sin lo que se acaba de añadir, que Gecko aún no ha colocado (lo que
se ve en pantalla está bien, y una segunda lectura ya lo trae). Salió en el entreno rápido, con la frase que sale al elegir
«Peso corporal», que fallaba una de cada dos veces; por eso, en Firefox, las pruebas leen el texto después de pedir el alto
(`offsetHeight`), que lo coloca (`GECKO_TEXT_JS`, desde el 29-11-2026).

Los ordenadores de GitHub no tienen la letra de este entorno: la suya (DejaVu Sans) es más ancha. Si algo falla allí y no aquí,
`SF_FONT="DejaVu Sans" python3 tests/….py` lo repite aquí. Y WebKit y Firefox solo están allí: un fallo de uno de esos motores se
lee en el registro del trabajo (las pruebas dicen qué ven al fallar).

Una rareza de WebKit al escribir pruebas: en cada captura (`screenshot`), Playwright mete y quita una hoja de estilos vacía para
acompasar las animaciones, y la política de seguridad de la app la rechaza con un aviso en la consola. Una prueba que capture en
WebKit y vigile la consola tiene que descartar ese aviso mientras captura, y también su bloqueo, que queda apuntado en
`window.__csp` (`capture` en `tests/figures.py`); por lo mismo, las demás solo capturan si se les pide una carpeta de capturas.

Otras dos, que salieron al pasar la V1.0.4 por Safari:

- Si la página se recarga con la lectura de un Blob a medias (la app lee cada miniatura de figura para guardarla en el
  móvil), WebKit apunta «Cannot load blob:… due to access control checks.» y Playwright lo da como error de página. No es un
  error del código: esa miniatura se dibuja otra vez la próxima. `tests/browser.py` no se lo pasa a quien escucha los errores de
  página (`BLOB_NOISE`), y solo eso: un fallo de red de verdad lleva otra dirección y sigue contando.
- Antes de recargar o de ir a otra dirección, `tests/browser.py` le pide a la app lo que hace al cerrarse (el repaso de lo
  pendiente de guardar) y espera a que quede escrito. Si no, la página anterior lo termina con la nueva ya abierta, que
  entonces se recarga sola ([una recarga no es otra ventana](estado.md#la-app-abierta-dos-veces)) en mitad de la prueba.
  `tests/a11y.py` fallaba así una de cada varias veces, con el aviso tapando la pantalla («129 pequeños»).
- Sin service worker (en estas pruebas, WebKit), nadie guarda el código de la versión anterior. En `tests/deploy.py`, que
  publica otras versiones con la página abierta, esa página puede pedir un archivo que ya no está (el motor de las figuras lo
  pide ella sola al rato de abrirse): su 404 no cuenta, y solo el de un archivo de código de otra versión. Con service worker
  sale de su caché, y ahí sí cuenta.

## Concurrencia de la Librería (de 2 a 5 cuentas)

La prueba se lanza desde la versión de pruebas, con una cuenta distinta en cada móvil
([cómo](../../pruebas/README.md#la-prueba-de-concurrencia-de-2-a-5-cuentas)). Cada móvil mide lo suyo: el p50 y el p95 de
cada función, los errores y lo recibido. Lo del servidor se mira después en Supabase, con la hora de inicio; en el plan Free
los registros duran un día.

Con 5 cuentas son 480 llamadas en dos minutos: 4 por segundo de media y, a los 37,5 s de cada minuto, 20 a la vez. Cada cuenta
hace 48 por minuto, por debajo de las 60 que deja el servidor: no tiene que haber ningún 429, ni ningún 5xx.

Un «sin respuesta» en el informe de un móvil no es, sin más, un fallo del servidor. En la prueba del 03-12-2026 hubo 32 en
288 llamadas y ninguna llegó a Supabase: su pasarela anotó las otras 254, todas con estado 200, y de esas 32 no hay rastro.
Cada móvil perdió un solo tramo de 10 a 15 s; en dos de los tres, la IP de salida era una antes del tramo y otra después (el
móvil cambió de red), y mientras tanto el servidor seguía contestando a los demás. Por eso, desde el 04-12-2026, el informe
dice de cada tramo cuándo fue, si lo cortó la red o pasaron 20 s sin contestar y lo que avisó el navegador, y repite esas
llamadas al acabar ([pruebas/README.md](../../pruebas/README.md)). Para saber de quién fue, se cuentan en los registros de
la pasarela las peticiones de ese rato: lo que no está, no llegó. Las repetidas llegan pasados los dos minutos, así que `FIN`
tiene que ser tres minutos y medio después del inicio para verlas.

**Antes y después** de la prueba, en el editor SQL de Supabase. El tiempo de base de datos de cada función va acumulado: lo
de la prueba es la diferencia entre las dos lecturas.

```sql
select regexp_replace(query, '.*"stratafit_api"\."([a-z0-9_]+)".*', '\1') funcion, sum(calls) llamadas,
       round(sum(total_exec_time)) total_ms, round((sum(total_exec_time) / nullif(sum(calls), 0))::numeric, 2) media_ms,
       round(max(max_exec_time)) peor_ms
from extensions.pg_stat_statements
where query like '%"stratafit_api"."%'
group by 1 order by 1;

select pg_size_pretty(sum(pg_database_size(datname))) todas_las_bases from pg_database;
select state, count(*) from pg_stat_activity group by 1;
```

De referencia, con una sola cuenta (30-11-2026, 515 llamadas): de media, `search_foods_v2` 57 ms, `search_foods_v1` 90 ms,
`browse_category_v1` 26 ms, `lookup_food_v1` 2 ms y `get_food_v1` 1,3 ms; la peor búsqueda, en frío, 509 ms.

**Después**, en los registros de Supabase (Logs → Explorer). `INICIO` y `FIN` son la hora de inicio en UTC y dos minutos y
medio después, por ejemplo `2026-12-03T18:00:00` y `2026-12-03T18:02:30` (en invierno, la hora de España menos una):

```sql
-- peticiones por función y estado, y de cuántas cuentas distintas
select log_attributes['request.path'] ruta, log_attributes['response.status_code'] estado, count() n,
       uniqExact(log_attributes['request.sb.auth_user']) cuentas
from logs
where source = 'edge_logs' and timestamp >= 'INICIO' and timestamp < 'FIN'
group by ruta, estado order by n desc;

-- el tiempo de cada función visto desde la pasarela, en ms
select log_attributes['request.path'] ruta, count() n,
       quantile(0.5)(toInt32OrZero(log_attributes['response.origin_time'])) p50,
       quantile(0.95)(toInt32OrZero(log_attributes['response.origin_time'])) p95,
       max(toInt32OrZero(log_attributes['response.origin_time'])) peor
from logs
where source = 'edge_logs' and timestamp >= 'INICIO' and timestamp < 'FIN'
group by ruta order by ruta;

-- los segundos con más peticiones
select toStartOfSecond(timestamp) segundo, count() n
from logs
where source = 'edge_logs' and timestamp >= 'INICIO' and timestamp < 'FIN'
group by segundo order by n desc limit 5;

-- errores de la base de datos en ese rato
select timestamp, log_attributes['parsed.sql_state_code'] codigo, substring(event_message, 1, 160) mensaje
from logs
where source = 'postgres_logs' and timestamp >= 'INICIO' and timestamp < 'FIN'
  and match(log_attributes['parsed.error_severity'], 'ERROR|FATAL|PANIC')
order by timestamp limit 50;
```

Los registros de la pasarela no dicen cuántos bytes salieron: eso lo da el informe de cada móvil (sin comprimir) y, en
conjunto, la página de uso de la organización en Supabase.

## En los móviles de verdad (T-06)

Las pruebas automáticas pasan en el motor de Android (Chrome) y en el del iPhone (Safari, WebKit), pero hay cosas que solo hace el
sistema del móvil: el gesto atrás de Android, los accesos directos del icono, el globo del iPhone, la vibración, «Compartir» y el
calendario. Antes de publicar la versión se repasan con la app instalada desde [la dirección de la app](https://victorroma01.github.io/Fitflow/)
(en iPhone, con Safari → Compartir → Añadir a pantalla de inicio; en Android, con Chrome → Instalar app):

| Qué | iPhone | Android |
| --- | --- | --- |
| Recorrido: sale la primera vez con la cuenta nueva, los 5 pasos se ven bien (el foco sobre su parte, la tarjeta sin tapar nada importante), «Omitir» y «¡Listo!»; no vuelve a salir al cerrar y abrir la app, ni en otro móvil con la misma cuenta | ☐ | ☐ |
| Deslizar para volver: desde el borde izquierdo y desde el medio de la pantalla, en una página de Ajustes, en el menú, en Overview y en Evolución del peso; nada en las pestañas principales ni en el entreno; deslizar hacia arriba o abajo desplaza la página con normalidad | ☐ | ☐ |
| Android: el gesto atrás del sistema desde el borde vuelve una sola vez (no dos) y, desde Workout sin nada abierto, sale de la app; en el entreno no sale | — | ☐ |
| Burbuja: mantener pulsado Perfil y arrastrar hasta Nutrición, Dashboard y Workout; deslizar el dedo por la barra; la burbuja sigue al dedo y al soltar abre la pestaña; en Android vibra un poco al pasar por cada pestaña; no salta el menú del sistema al mantener pulsado | ☐ | ☐ |
| Accesos directos: mantener pulsado el icono de la app → Entreno de hoy, Nutrición de hoy y Registrar el peso (también sin conexión) | — | ☐ |
| Actualización (V1.0.3): con la versión anterior instalada y habiendo abierto un acceso directo con conexión, al publicar la nueva sale el aviso; «Actualizar» abre la versión nueva (el aviso puede salir una segunda vez si se pulsa nada más verlo) y la app sigue abriendo después. En iPhone, sin acceso directo: el aviso y «Actualizar» | ☐ | ☐ |
| Globo en el icono: Ajustes → Sonido y avisos → «Globo en el icono de la app» pide permiso de avisos; con el pesaje de hoy pendiente, al salir de la app el icono enseña 1 | ☐ | — |
| Recordatorio de pesaje (F-25): el aviso «Día de pesarse» al abrir la app; «Añadir al calendario del móvil» abre el evento en Calendario con su repetición y su aviso a las 9:00 | ☐ | ☐ |
| Descargas (F-26, F-30): «Descargar PDF» del análisis mensual y «Guardar archivo» de la copia abren «Compartir» (en iPhone, «Guardar en Archivos») y el archivo se abre bien; cancelar no da error | ☐ | ☐ |
| Personalización: un color de serie y uno propio con el selector del sistema; «Reducir animaciones»; «Al abrir la app» con otra pestaña, al cerrar la app del todo y volverla a abrir | ☐ | ☐ |

### La V1.0.3 en el iPhone del propietario

Hecha el 16-11-2026 en un **iPhone 17 Pro con iOS 27.2.1**, al publicar la V1.0.3, con la lista de abajo. Un Android de verdad
no hay: el caso de los accesos directos del icono está probado con el paquete real de la V1.0.2 en Chromium.

| Puntos | Resultado |
| --- | --- |
| 1-3 (antes, con la V1.0.2) | El tempo más largo no movía la pantalla de lado (L2 no se veía en este iPhone). «Entrenos totales» apuntado y copia guardada. |
| 4-5 | Bien: sale la tarjeta de la versión nueva, «Actualizar» abre la V1.0.3 y los datos son los mismos. |
| 6 | **Fallo, corregido el mismo día.** No repetía la tarjeta, pero en modo avión salía «StrataFit no ha podido iniciarse»: con App Check, el script de reCAPTCHA no carga sin conexión y la pantalla de arranque tomaba por fallo cualquier script que no cargara. Ahora solo cuenta el código de la propia app ([Servidor](backend.md)); las pruebas no lo veían porque el reCAPTCHA simulado nunca fallaba al cargar, y ya lo simulan. Publicado como corrección de la misma versión y comprobado por el propietario. |
| 7-14 | Bien. En el 10, borrar un pesaje pide confirmación y no trae «Deshacer»: la lista decía otra cosa y está corregida. |
| 15 | Bien: con App Check configurado, entrar y sincronizar van como siempre y Diagnóstico no enseña errores «App Check». |
| 16-19, 22, 23 | Bien. |
| 20 | Funciona. Al lanzar la lista muy deprisa, hacia abajo o hacia arriba, se ve unas milésimas la zona aún sin pintar, en negro, antes de que salgan las filas. No se ha tocado: ver [lo que queda fuera](figuras.md#lo-que-queda-fuera). |
| 21 | Los ciclos, bien; **el remo, la comba, el saco de boxeo, el SkiErg y la bici de aire había que pulirlos**: es la revisión V1.0.31 ([figuras](figuras.md)). |
| 24-29 (la V1.0.31, ese mismo día) | Bien los seis. Sale la tarjeta «Versión 1.0.31», con lo que arregla delante y lo de la V1.0.3 debajo, y tras «Actualizar» Perfil pone V1.0.31. El remo, el SkiErg, el saco de boxeo, la bici de aire y las tres combas hacen lo que tienen que hacer y **se mueven con soltura**; con «Reducir animaciones», la comba enseña «Inicio» y «Salto». |

App Check quedó configurado ese día (la clave de reCAPTCHA Enterprise y la app web registrada en Firebase) y **sin exigir**: falta
mirar en la consola que las peticiones salen verificadas ([cómo](backend.md#activar-app-check)). Las alertas de Dependabot están
activadas en el repositorio.

**Antes de publicar, con la V1.0.2 instalada**

1. Modelo de iPhone y versión de iOS (con iOS 15, el arreglo de L2 no se aplica).
2. En un entreno, en un ejercicio, «Tempo» → la opción más larga («3/1/X/0 · Pausa abajo y subida explosiva»). Arrastrar la
   pantalla hacia la izquierda: ¿se mueve de lado y deja un hueco a la derecha? (dice si L2 se veía en un iPhone). Después,
   devolver el tempo que tenía, porque se guarda en el programa, y «Salir y descartar».
3. Apuntar «Entrenos totales» del Dashboard y guardar una copia (Ajustes → Copia de seguridad → Guardar archivo).

**Al publicar la V1.0.3** (antes no se puede instalar en el móvil)

4. Abrir con conexión: sale la tarjeta «Versión 1.0.3»; «Actualizar»; en Perfil pone V1.0.3.
5. Los mismos «Entrenos totales», las comidas de hoy y el último peso.
6. Cerrar del todo y abrir: sigue en 1.0.3 y no repite la tarjeta. En modo avión también abre.
7. Repetir el punto 2: ya no debe moverse. Marcar una serie, dejar correr el descanso, terminar y guardar.
8. Quitar un alimento de una comida: el aviso sale arriba con «Deshacer», no lo tapa la isla o el notch, se lee bien aunque
   quede sobre el título «Hoy» (con Cristal es translúcido: el desenfoque de detrás solo se ve en un móvil de verdad) y
   «Deshacer» lo devuelve.
9. Nutrición enseña la semana, y el Dashboard, «Nutrición · 7 días».
10. Dashboard → Evolución del peso → Historial: borrar un pesaje (pide confirmación; no trae «Deshacer»).
11. Librería: crear un ejercicio propio, renombrarlo y eliminarlo.
12. Descargas: el PDF del análisis mensual, «Guardar archivo» de la copia y el CSV abren «Compartir» y el archivo se abre bien.
13. Ajustes → Copia de seguridad: sale la lista de «Copias automáticas en este móvil», también al volver tras un rato con la app
    en segundo plano.
14. Con el tema y el color del propietario, ¿algún texto que cueste leer?
15. Si entra App Check: entrar y sincronizar van como siempre, y en Ajustes → Diagnóstico no hay errores «App Check».

**Las figuras de ejercicio** (salen en la misma actualización; en Safari de iPhone solo las había visto la integración continua)

16. En un entreno y en la librería, cada ejercicio lleva su figura en la miniatura; ninguno lleva foto.
17. Tocar la figura de un ejercicio de máquina o de polea (Jalón al pecho, Prensa, Cruce de poleas): la figura grande se mueve
    con soltura, del inicio al final y vuelta, y el cable sigue a la mano.
18. Uno de varias fases (Burpees, Clean & jerk) y uno que se mantiene (Plancha): el primero pasa por su postura intermedia y
    el segundo se queda quieto.
19. Ajustes → «Reducir animaciones»: en la misma hoja salen las posturas quietas, con su rótulo (dos en un peso muerto o
    una zancada; tres en un burpee).
20. Al deslizar deprisa una lista larga de la librería (Espalda, 64 ejercicios), ¿va fluida? Las figuras de las filas de
    abajo se ponen al acercarse: ¿llega a verse alguna fila con el recuadro vacío?
21. Uno que no para (Bicicleta, Escaladora, Carrera 1 km): gira o da pasos seguido, sin pausa ni vuelta atrás, y en la
    escaladora los peldaños bajan con el pie.
22. En un entreno, la figura del ejercicio queda arriba, junto al nombre, también con el calentamiento desplegado.
23. Registros: los entrenos van del más reciente al más antiguo y cada mes sale una vez.

**Al publicar la V1.0.31**, la revisión con esos arreglos (publicada el 16-11-2026 y pasada ese día en el mismo iPhone: bien)

24. Abrir con conexión: sale la tarjeta «Versión 1.0.31», que enseña primero «Correcciones de la 1.0.31» y, al deslizarla,
    lo de la 1.0.3; «Actualizar»; en Perfil pone V1.0.31.
25. Remo 1000 m: la palada va seguida, sin pararse; primero las piernas, después el tronco y al final los brazos, y el asiento
    corre por su guía.
26. SkiErg 1000 m y Saco de boxeo: las asas bajan por delante del cuerpo hasta los muslos; en el saco, guardia, directo y
    cruzado, con los pies en el suelo.
27. Assault bike calorías: los brazos van y vienen con sus palancas mientras giran los pedales.
28. Comba, Double unders y Comba boxeo: la cuerda da la vuelta entera y pasa bajo los pies en cada salto (dos veces en los
    dobles); en la de boxeo, un pie y después el otro. ¿Se mueve con soltura?
29. Con «Reducir animaciones», la comba enseña «Inicio» y «Salto».

**Al publicar la V1.0.4** (la que iba a ser la 1.0.32: la segunda revisión, que además pone el fondo del inicio de sesión, deja
liso el fondo de la app, trae las fotos nuevas de los días y pasa las cuentas a su [dominio nuevo](backend.md#el-dominio-de-las-cuentas))

30. Abrir con conexión: sale la tarjeta «Versión 1.0.4» con sus novedades; «Actualizar». Pide aceptar las Condiciones de uso y
    el tratamiento de los datos de salud (las dos casillas); después, en Perfil → Ajustes, «Actualizaciones» pone V1.0.4.
31. Empezar un entreno y bajar hasta el final: el botón blanco pone «Guardar entreno» (antes, «Log out») y cabe entero junto a
    «Salir y descartar». Al pulsarlo pregunta «¿Guardar el entreno?»; «Cancelar» vuelve al entreno.
32. Antes de pasar las cuentas, con la V1.0.32 ya puesta: Ajustes → Cuenta → «Sincronizar ahora» dice «Todo al día».
33. En GitHub, «Pasar las cuentas al dominio nuevo» con `simulacro`: «Las sesiones abiertas se conservan: Sí». Después, con
    `aplicar`: el resumen acaba en «Quedan en el dominio anterior: 0».
34. Cerrar la app del todo y abrirla: entra como siempre, **sin pedir la contraseña**; los entrenos y las comidas siguen ahí y
    Ajustes → Cuenta dice «Todo al día». En Perfil sigue «Administración».
35. Cerrar sesión: el inicio de sesión sale en oscuro, sobre la foto del gimnasio (el rótulo de la pared a la izquierda), y
    todo el texto se lee. Debajo de la tarjeta, solo «¿Has olvidado la contraseña?…» y «Protegido por reCAPTCHA.»; en «Crear
    cuenta», sin nota. Entrar con el usuario y la contraseña de siempre: entra y bajan los datos.
36. Con Cristal (cualquier intensidad) y en oscuro, el fondo de todas las pestañas es negro liso, sin brillos de color, y no se
    distingue de la franja de arriba con la hora y la batería. En Ajustes → Tema y estilo, la vista previa de Cristal, igual.
37. Con el Hyrox / CrossFit: cada día lleva su foto (SkiErg, la carga de granjero, el thruster, la competición) y los descansos,
    la de sentado en el cajón. En Perfil → Datos biométricos, Sexo: Mujer: las fotos pasan a ser las de la modelo, también en
    Bro Split (el día de brazos, el tríceps en polea) y en los descansos (por la calle). Volver a Hombre deja las de antes.
38. En un día de descanso, los nombres de la barra de pestañas (Nutrición, Dashboard, Perfil) se leen igual de bien que en un
    día de entreno. (En el Safari de las pruebas de GitHub se midieron más tenues ese día; en Chromium, no.)

**Y lo nuevo de la V1.0.4**

39. Workout: la tarjeta del día, más alta, con la foto entre el nombre y los botones, y los cinco atajos en tarjetas de dos en
    dos (el último, «Entrenos a la carta», con la mancuerna en trazo); en un día de descanso, también la barra «Esta semana».
40. Figuras 3D: cada ejercicio con su figura en la librería y en el entreno; en «Cómo se hace» se mueve (Carrera 1 km, un
    trote) y, con «Reducir animaciones», posturas quietas.
41. Librería en tarjetas, con su imagen; un grupo abre su lista y «‹ Grupos» vuelve. Al final de un Overview, «Equipamiento».
42. Ajustes → Idiomas → English: toda la app en inglés; volver a Español.
43. Un peso con decimales escrito en un entreno (62,5 o 62.5, según el teclado) se guarda y se ve 62.5; el análisis mensual,
    también con punto.
44. «Eliminar cuenta» con una cuenta de prueba: desaparece de Authentication → Users (si no, falta permitirlo en Firebase,
    Authentication → Settings → User actions).
45. Antes del día 3 del mes, en GitHub, «Limpieza de cuentas» con `simulacro`: los recuentos cuadran con la consola.
46. Entrenos a la carta: las diez rutinas, con su portada; Chest Crusher se ve antes de empezar (la serie gigante, «Agarre
    prono», las AMRAP) y empieza; una serie AMRAP no se marca sin apuntar las repeticiones; al guardar, el día del plan sigue
    igual y sin marcar, y el entreno sale en Registros como «Chest Crusher». El calentamiento: sus cinco figuras se mueven en
    «Cómo se hace».
