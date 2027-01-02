# Qué guarda StrataFit

Todo lo que la app recuerda está en el objeto `S` (`core/state`), que se guarda con `saveState()` (`core/persist`): el núcleo en la clave
`ff` de localStorage y las colecciones que más crecen (entrenos, historial y comidas) en partes propias, para escribir solo lo que
cambia. Desde la V1.0.2 esas partes viven en IndexedDB (I-04), que admite mucho más que los unos 5 MB de localStorage; la primera vez
que se abre la versión nueva pasan allí solas. Una acción puede decir qué partes ha tocado (`saveState('core')`,
`saveState(mealsPart(día))`): así solo esas se pasan a texto, y poco después se repasan todas por si acaso (I-10).
Desde la V1.0.2, en el programa cada clave de `S` y de `W` tiene un nombre que dice lo que guarda (`S.selectedDay`, `W.restEndsAt`),
pero se guarda con su clave corta de siempre (`sel`, `re`): en el móvil, en Firebase y en las copias de seguridad. `core/schema` es
el único módulo que conoce las dos y traduce al leer y al guardar, así que las claves guardadas **no se renombran** sin una
migración; un nombre del programa, en cambio, se puede mejorar cambiando solo `core/schema` y el código. Los campos de dentro de
cada dato (las series de un entreno, los alimentos de una comida…) siguen con sus claves cortas, descritas aquí.
`core/repair` deja el estado válido al arrancar y tras cada sincronización. Este documento es el diccionario de datos; si añades
una clave, añádela aquí y en `core/schema` (y, si es del dispositivo y no de la cuenta, en `LOCAL_ONLY` de `cloud/docs`).

Desde la V1.0.0 todo se sincroniza con Firebase ([Servidor: Firebase](backend.md)): el núcleo en `data/core`, los entrenos y el
historial por año, las comidas por mes, las preferencias en el perfil y la foto en su documento privado. No hay datos personales.

## Claves de almacenamiento (`Store.K`, `core/store`)

| Clave | Contenido |
|---|---|
| `ff` (`app`) | Núcleo del estado `S`: todo menos `logs`, `hist` y `meals`, que quedan como el nombre de su parte (`"logs": "ff:logs"`), más la marca `_parts` (2: las partes están en IndexedDB; 1: en localStorage, como hasta la V1.0.1 o si el navegador no tiene IndexedDB) y, con 2, `_pk`: la lista de partes que tiene que haber. Si al arrancar falta alguna o no se pueden leer, la app no guarda ni sincroniza nada y lo avisa (con «Reintentar» y «Bajar de mi cuenta»). Un `ff` sin la marca (el estado entero de la 1.20 y anteriores) no se lee: los datos de la serie de prueba no se migran. |
| `ff:logs` | Parte: `S.logs`. |
| `ff:hist` | Parte: `S.exerciseHistory` (guardado como `hist`). |
| `ff:meals:AAAA-MM` | Parte: los días de `S.meals` de ese mes (`ff:meals:otros` para claves que no son fechas). Un mes sin comidas no tiene parte. |
| `ffw` (`wip`) | Entreno en curso (`W` y el día), para reanudarlo si se cierra la app. |
| `ffpre` (`pre`) | Fecha del estado anterior a la última restauración de una copia (`{ t, v, a: 1 }`; permite deshacerla durante 30 días). La copia, `{ t, v, s, w }`, va aparte (`asideSet` de `core/persist`): en IndexedDB o, sin ella, en `ffaside:pre`. Hasta la V1.0.1 iba entera aquí, y así se sigue leyendo. |
| `ffrs` (`rs`) | Resumen pendiente de mostrar tras restaurar. |
| `fferr` (`err`) | Últimos 30 errores registrados en este dispositivo (`core/errors`). No es un dato del usuario. |
| `ffbad` (`bad`) | Copia de un estado que no se pudo leer al arrancar, apartada antes de empezar de cero. |
| `ffver` (`ver`) | Última versión de la app abierta en este dispositivo (para enseñar las novedades tras actualizar). |
| `ffseen` (`seen`) | Versión cuyas novedades ya se enseñaron, para no repetirlas. |
| `fficon` (`icon`) | 1 cuando ya se dio por visto el aviso del icono nuevo en el iPhone (`system/iconnotice`, F-48). |
| `ffinst` (`inst`) | Versión con la que empezó la app en este dispositivo (V1.0.1); si ya tenía otra, esa, y `0` si era anterior a la 1.19.0. Sirve para saber si el icono de la pantalla de inicio es el de antes del logo nuevo. |
| `fflang` (`lang`) | El idioma elegido en Ajustes → Idiomas para este dispositivo: `es` o `en`. Si falta, manda el idioma del móvil ([Idiomas](idiomas.md)). No se sincroniza y se conserva al cerrar sesión. |
| `ffacct` (`acct`) | Sesión de la cuenta: `{ uid, u: usuario, it: token de sesión, rt: token de renovación, exp, x: 1 si caducó o 2 si la cuenta ya no existe, mc: 1 o 2 si hay que cambiar una contraseña temporal, cs: lo aceptado (condiciones y consentimiento, como en el perfil), csu: 1 si falta subirlo }` (`cloud/session`, `cloud/consent`; [Condiciones y consentimiento](backend.md#condiciones-y-consentimiento)). Solo en la versión de pruebas (el correo personal, desde el 14-12-2026: [account/correo](../../src/js/account/correo/README.md)), además: `em`, el correo personal con el que se entra; `ev`, 1 si está confirmado; `pe`, el pedido y aún sin confirmar; `ea`, cuándo se apartó el aviso de añadirlo; `pu`, el usuario con el que consta la cuenta en su perfil, si no es el que le toca por su correo (la app publicada los conserva sin usarlos). No se sincroniza. |
| `ffown` (`own`) | uid de la cuenta cuyos datos hay en el móvil. Si entra otra, se borran antes de leer el estado. |
| `ffsync` (`sync`) | Sincronización (`cloud/sync`): `{ dev: id del dispositivo, base: { parte: { r: versión, h: huellas de cada elemento } }, lt: último cambio local por tipo, pt: de las preferencias, fresh: 1 tras entrar, last: última sincronización }`. |
| `fflgn` (`lgn`) | Intentos fallidos de entrar `{ n, t }`, para la espera creciente (`account/login`). |
| `ffgone` (`gone`) | 1 justo después de eliminar la cuenta en este dispositivo: al abrirse la app, ya sin sesión, lo dice una vez y lo borra (`account/privacy`). |
| `ffspace` (`space`) | Cuándo se avisó por última vez de que queda poco espacio (`system/space`, I-04): como mucho, una vez a la semana. No se sincroniza. |
| `ffac` | Solo en la versión de pruebas, desde el 22-12-2026: su token de App Check mientras vale (`{ t: el token, x: cuándo caduca, s: cuándo se guardó, a: la app de App Check }`; [cloud/appcheck-guardado](../../src/js/cloud/appcheck-guardado/README.md)). Es del dispositivo: no se sincroniza, no entra en las copias y se conserva al cerrar sesión. |
| `ffchat` | Solo en la versión de pruebas, desde el 25-12-2026: lo que el usuario ha escrito en el chat de Contacto y aún no ha salido (`{ uid, q: [{ t: texto, at: cuándo }] }`; [system/contacto](../../src/js/system/contacto/README.md)). Se quita al enviarse, y con lo demás de la cuenta. No se sincroniza ni entra en las copias. |
| `ffrev` (`rev`) | Marca de lo último guardado: cambia con cada guardado, y por ella una apertura de la app sabe si otra ha guardado después ([la app abierta dos veces](#la-app-abierta-dos-veces)). Empieza por el identificador de la apertura que la deja. No es un dato: no se sincroniza ni entra en las copias. |

En IndexedDB: `ffdata` (almacén `parts`: las partes del estado, con las mismas claves `ff:logs`, `ff:hist` y `ff:meals:AAAA-MM`, su
texto JSON tal cual; almacén `aside`: lo grande que no es del estado, como la copia previa a restaurar) y `ffsnap` (copias automáticas diarias, las 7 últimas; se borran al cerrar sesión). La base `ffph` de las
fotos de progreso de la serie de prueba se borra al arrancar.

En `sessionStorage` (de la pestaña: sobrevive a una recarga y no lo ven las demás): `ffbye`, el identificador de la apertura
de la app que se acaba de cerrar en esa pestaña, para que la que carga a continuación sepa que quien termina de guardar es su
anterior y no otra ventana ([una recarga no es otra ventana](#la-app-abierta-dos-veces)). Es un identificador al azar de esa
apertura: no dice nada de nadie. Y, solo en la versión de pruebas, `ffpr-nueva` (01-01-2027): la huella de la versión por la que esa
pestaña ya se ha recargado sola, para no hacerlo dos veces ([system/paquete](../../src/js/system/paquete/README.md#la-versión-nueva)).

En la caché del navegador (`caches`), lo que guarda el service worker para abrir sin conexión: `ff-app-2`, la app publicada, y
`ff-pruebas-1`, la versión de pruebas. Solo archivos de la app, iguales para todos: nada del usuario.

### Si un guardado falla

Cada guardado escribe primero las partes que cambian, después el núcleo y al final borra las que sobran: así el núcleo nunca
nombra una parte que no esté escrita (si la nombrara, al abrir la app faltaría y saldría «No se pudieron leer tus datos»). Los
guardados se deciden al momento, dando por escrito lo que el anterior todavía está escribiendo, y se escriben en orden. Por eso,
si uno falla (sin sitio, sobre todo), los que se decidieron detrás ya no se escriben: contaban con lo que no llegó a escribirse.
Lo que se sabe de cada clave vuelve a lo que hay escrito de verdad y el siguiente guardado lo mira todo otra vez (se reintenta
solo a los 5 s, hasta tres veces seguidas, y al salir de la app). Mientras tanto consta que hay cosas sin guardar
(`savesBroken`): la app lo avisa y la sincronización no apunta nada como sincronizado
([Sincronización](backend.md#sincronización-cloudsync)).

### La app abierta dos veces

La app puede estar abierta dos veces sobre lo mismo guardado: dos pestañas del navegador o, en Android, la app instalada y una
pestaña (en el iPhone, la app instalada guarda aparte de Safari). Cada apertura tiene su `S` en memoria, así que si las dos
guardaran, la segunda pisaría con lo suyo lo que guardó la primera. Por eso **guarda una sola cada vez** (`core/persist`):

- Lo guardado lleva una marca (`ffrev`) y cada apertura recuerda la última que leyó o dejó ella. Antes de escribir mira que la
  marca siga siendo esa y deja una nueva, al empezar a escribir y al terminar; si no lo es, otra ha guardado después y esta
  **se queda atrás** (`instanceStale`).
- La que se queda atrás no vuelve a escribir nada de lo que comparten: ni el estado, ni lo sincronizado (`ffsync`), ni el
  entreno en curso (`ffw`), ni la copia automática del día. Tampoco sincroniza.
- Se entera al momento (el evento `storage`, que llega a las demás ventanas cuando una escribe) o, si el navegador la tenía
  parada, al volver a ella o al ir a guardar. `core/boot` la recarga con lo último: sola, si no se estaba viendo; si se está
  viendo, con el aviso «La app está abierta en otra ventana», que solo se quita recargando.
- El entreno en curso lo lleva una sola: la que lo empieza o lo reanuda se queda con lo guardado (como si acabara de guardar)
  y la otra se queda atrás; al recargarse, se le ofrece reanudarlo, como cuando el móvil cierra la app.
- **Una recarga no es otra ventana.** Al recargar, la página anterior de la pestaña sigue viva un momento, y dos cosas
  suyas pueden llegarle a la nueva: el aviso (`storage`) de lo que guardó justo antes de cerrarse, y lo que termine de
  guardar con la nueva ya abierta (lo que va a IndexedDB no se escribe al instante). Lo primero no cuenta: si lo que el aviso
  anuncia es el núcleo que esta apertura leyó al arrancar, o el que ella dejó en su último guardado, nadie le ha cambiado
  nada. Lo segundo sí la deja atrás, y con razón (puede haber leído el núcleo de antes y las partes de después), pero no hay
  otra ventana: se recarga sola, sin aviso. Lo sabe porque cada marca empieza por el identificador de quien la deja y la
  página que se cierra deja dicho en la pestaña quién era (`ffbye`, en `sessionStorage`, que sobrevive a la recarga y no ven
  las demás pestañas): si la marca nueva es de la anterior, es una recarga (`savedByPredecessor`). Vale una vez por cierre.
  Antes, recargar a los pocos segundos de guardar algo enseñaba a veces «La app está abierta en otra ventana» con una sola
  abierta: la mitad de las veces, en la prueba, si quedaba pendiente el repaso con un cambio del núcleo.
- Cuando es la propia app la que se recarga (tras actualizar, entrar, cerrar sesión o restaurar: `reloadApp`), hace antes el
  repaso pendiente y espera a que quede escrito. Solo cuenta lo que ya se ha decidido guardar: una acción que guarda y recarga
  seguido tiene que usar `flushState`, y no `saveState`, que lo deja para cuando la acción termine. En la versión de pruebas
  valen los dos ([por qué](../../src/js/system/paquete/README.md#la-versión-nueva)).

Con una sola apertura, que es lo normal, nada de esto se nota: la marca son dos escrituras de 25 caracteres por guardado.

## El estado `S`

### Navegación y plan

| Clave guardada (nombre en el programa) | Tipo | Qué es |
|---|---|---|
| `tab` | número | Pestaña abierta: 0 Workout, 1 Nutrición, 2 Dashboard, 3 Perfil. |
| `prog` (`program`) | número | Programa predefinido activo (índice en `PROGRAMS`). |
| `np` (`noProgram`) | 1 | Sin programa elegido todavía (una cuenta nueva, I-24): el plan es una semana de descanso y Workout pide «Seleccionar programa». Lo pone el registro (`markNewAccount`) y lo quita elegir un programa (predefinido, propio o importado). |
| `nw` (`welcomePending`) | 1 | Bienvenida por ver (una cuenta nueva, I-23: `system/welcome`). Se quita al guardar los datos biométricos. |
| `cpi` (`ownProgramIndex`) | número | Programa propio activo (índice en `cp`); `-1` si el activo es uno predefinido. |
| `lv` (`level`) | `'ini'` \| `'int'` \| `'ava'` | Nivel del programa (principiante, intermedio, avanzado). |
| `plan` | día[] | Los días del plan: `[{ n: nombre, ex: [ejercicio del plan] }]`; un día sin ejercicios es descanso. Con 7 días es la semana; con otra longitud es un ciclo que sigue de una semana a otra (Push Pull Leg de 10 días, Full Body de 6: `workout/week`). |
| `wk` (`week`) | número | Semana en curso (empieza en 1). |
| `sl` (`selectedWeekday`) | 0-6 | Día elegido de la semana. No se sincroniza (`LOCAL_ONLY`). |
| `sel` (`selectedDay`) | número | Día del plan que le toca a `sl` en la semana `wk` (índice en `plan`; `syncSel`). |
| `done` (`doneDays`) | `{ 'semana-díaDeLaSemana': true }` | Días completados (el día es el de la semana, 0-6). Al completar uno se elige el siguiente sin completar (`advanceDay`, F-41). |
| `pbk` (`planBackup`) | `{ sel, day }` \| null | Día original guardado al lanzar un workout propio sobre el plan (se restaura al terminar). |
| `dl` / `dq` (`deloadWeeks` / `deloadDeclined`) | `{ semana: 1 \| 0 }` | Semanas de descarga activadas (1) u omitidas (0) a mano / en las que se dijo «Ahora no» a la sugerencia por esfuerzo (`workout/deload`). |
| `dls` (`deloadSheetWeek`) | número | Última semana de descarga cuya hoja de inicio ya salió. |
| `rw` / `rq` (`rotationWeek` / `rotationPostponed`) | número | Semana de la última rotación de ejercicios (o del inicio del plan) / en la que se aplazó la propuesta (`programs/rotation`). |

**Ejercicio del plan:** `{ n: nombre, s: series, rg: [mín, máx], u?: unidad ('s', 'min', 'm', 'km', 'cal'), r?: descanso en s,
t?: tempo, b?: bloque (superseries y triseries: los ejercicios seguidos con el mismo `b`; el `r` del último es el descanso de la
ronda, y si no tiene, 2:30), tk?: técnica de intensidad (`DS`, `RP`, `SS`, `CL`, `PAR`, `MYO`, `PRE`, `POST`, `PIR`,
`PIR+DS`, `PIR+PAR`: `data/techniques`), o?: nombre original si se cambió (swap), img?/cu?: portada propia }`. En los programas
predefinidos, `ta` es la técnica del nivel avanzado; `programs/levels` la aplica y la quita, y no llega a guardarse.
Un entreno a la carta (`routines/ondemand`), mientras dura, pone sobre el día del plan el de su rutina, que lleva además, en el
día, `od` (la clave de la rutina: su objetivo va sin RIR) y, en cada ejercicio, `rs` (las repeticiones de cada serie: un número
o `'AMRAP'`, las máximas posibles; su `rg` va de la menor a la mayor) y `nt?` (la variante de esa posición). `core/repair` los
comprueba (en el plan, en `planBackup` y en el entreno a medias); al acabar vuelve el día del plan, así que no se quedan en él.
En el entreno, una serie AMRAP sale con `r: ''` hasta que se apuntan las repeticiones, y sin ellas no se da por hecha.

**Serie del entreno en curso** (`W.x[ejercicio][serie]`): `{ r: reps, w: kg, ok, q?: esfuerzo (RPE, solo con `rpe`), k?: técnica de
la serie, t?: 1 fila del drop set, 2 bloque del rest-pause, ws?: 1 si el peso es sugerido (del historial o de la serie anterior) y aún
no registrado, n?: el ejercicio con el que se hizo, si después se cambió por otro (Swap): al guardar va al historial de ese }`. La etiqueta que se ve (`setLabel`) no se guarda: WKT en las series de trabajo, DS o RP en la fila extra y la
abreviatura en el resto de técnicas; la serie principal de un drop set sigue llevando `k: 'DS'`.
`W.dl = 1` en la semana de descarga. `W.ri` es la serie que empezó el descanso en curso y `W.re`, cuándo acaba. El orden en que se
hacen las series (por rondas dentro de un bloque) lo da `workout/order`; no se guarda.

**Técnicas** (`data/techniques`): `TECHNIQUES[código] = [nombre, cómo se hace, qué hace la app con ella]`, sin prototipo; los dos
últimos textos son los de la ventana que se abre al tocar la etiqueta de la serie (F-11).

### Registros

| Clave guardada (nombre en el programa) | Tipo | Qué es |
|---|---|---|
| `logs` | registro[] | Entrenos hechos: `{ id, d: 'AAAA-MM-DD', n, v: volumen kg, s: series, m: minutos (sin las pausas), q?: esfuerzo, k?: 'c' cardio \| 'w' WOD, c?: datos de cardio, x?: resumen, nt?: nota, t?: marca del entreno }`. El `id` (lo pone `core/repair` a partir del contenido) identifica cada entreno al juntar los de dos dispositivos. `t` (desde la V1.0.3, en los de fuerza) es cuándo se guardó, en milisegundos: la llevan también sus series en `hist`, y así al borrar el registro se borran con él (`dashboard/history`). |
| `hist` (`exerciseHistory`) | `{ ejercicio: [{ d, s: [[reps, kg, rpe, extra, técnica?]], t? }] }` | Historial por ejercicio, el más reciente primero, completo (hasta M8 se quedaba en las 60 últimas sesiones de cada ejercicio). `extra`: 0 serie, 1 drop set, 2 rest-pause; la técnica, si no fue una serie normal. `t`: la marca del entreno que las guardó (la de su registro en `logs`). Qué serie cuenta para las marcas (1RM estimado, récords, gráficas) lo dice `core/calc` (`liftScore`): con peso, de 1 a 30 repeticiones y sin las filas extra; los ejercicios que se miden en tiempo o distancia no tienen marcas. |
| `last` (`lastWeights`) | `{ ejercicio: kg }` | Último peso usado (para rellenar). |
| `pr` (`records`) | `{ ejercicio: { w, r, e } }` | Mejores marcas (peso, repeticiones, 1RM estimado). |
| `pc` (`recordCount`) | número | Récords batidos en total (para logros). |
| `notes` (`exerciseNotes`) | `{ ejercicio: texto }` | Notas por ejercicio. |
| `wl` (`weightLog`) | `[{ d, w }]` | Registro de peso corporal. |
| `ms` (`measures`) | `[{ d, v: { ci, br, pe… } }]` | Medidas corporales (cm). |
| `ach` (`achievements`) | `{ id: día }` | Logros conseguidos (ver `ACHIEVEMENTS`) y el día (`AAAA-MM-DD`; `-` si ya se tenía cuando llegaron a la app). La versión de pruebas apunta aquí también los exclusivos, con la clave de su día y el año (`nav26`: [extras/logros](../../src/js/extras/logros/README.md)); la app publicada no los conoce y los deja como están. |
| `stz` (`stagnationDismissed`) | `{ ejercicio: fecha (ms) }` | Avisos de estancamiento descartados. |
| `wr` (`weighReminder`) | `{ n, u: 'd' \| 'w' \| 'm', t, sh?, sn?, c? }` | Recordatorio de pesaje (`dashboard/reminder`): cada `n` días, semanas o meses, desde el último pesaje o desde `t` (cuándo se activó, ms) si es posterior; `sh` último día en que se avisó, `sn` pospuesto hasta ese día, `c` id del evento de calendario. Sin él, no hay recordatorio. |
| `rp` (`reports`) | `[{ id, k, a, t, ca, s, st?, rp?, ra?, sn?, dx? }]` | Fallos y sugerencias enviados desde la cuenta (`system/report`), los más nuevos primero (30 como mucho): id `uid-ms`, tipo (`f` fallo / `s` sugerencia / `p` privacidad y datos, desde la V1.0.4), dónde, texto, cuándo, `s` 1 si ya llegó a la nube, estado, respuesta y cuándo, `sn` 1 si la respuesta ya se vio y `dx` los datos técnicos hasta enviarlo. |

### Programas y ejercicios propios

| Clave guardada (nombre en el programa) | Tipo | Qué es |
|---|---|---|
| `cp` (`ownPrograms`) | programa[] | Programas propios: `{ n, plan, t: creado, src: 'mine' \| 'guide' \| 'import', o?: respuestas del guiado, d: descripción, dl?: semanas entre descargas (0 nunca; sin él, según el nivel) }`. |
| `cr` (`routines`) | rutina[] | «Mis workouts»: `{ n, bl: [{ ex: [nombres], s, r, … }], img? }`. |
| `cx` (`customExercises`) | ejercicio[] | Ejercicios creados por el usuario: `{ n, c, g: 'Propio', t, p, s, q }`. |

### Nutrición

| Clave guardada (nombre en el programa) | Tipo | Qué es |
|---|---|---|
| `nu` (`nutritionGoals`) | `{ k, c, p, f, n, dt?, man? }` | Objetivo: kcal (800–8000), % hidratos/proteína/grasa, número de comidas (2–8), tipo de dieta; `man: 1` si las kcal y los macros están puestos a mano (no se recalculan solos). `core/boot` los deja válidos (`cleanGoals`). En la versión de pruebas, desde el 02-01-2027, también `adj: { v, s }`: lo que las revisiones quincenales han corregido el gasto diario (kcal) y con qué sexo, altura y actividad se aprendió ([cómo](../../src/js/nutrition/quincena/README.md#lo-que-se-guarda)). La app publicada lo conserva sin usarlo. Y las kcal de un objetivo para perder peso no bajan de 1.200 en una mujer ni de 1.500 en un hombre ([el mínimo](../../src/js/nutrition/quincena/README.md#el-mínimo-de-kcal)). |
| `kcalReview` | `{ from, since, sig, list }` | Solo la versión de pruebas (la revisión quincenal, desde el 02-01-2027: `nutrition/quincena`): la quincena en marcha (el día en que empezó, desde cuándo es ese el objetivo y cuál es) y las 24 últimas revisiones, `{ d: día, a: cómo acabó, k: kcal de antes, n: las nuevas, r: kg por semana }`. No está en la tabla de `core/schema`: se guarda con su nombre, y la app publicada la conserva sin usarla. |
| `bio` (`biometrics`) | `{ age, h, w, sex, act, goal }` | Datos biométricos (edad, altura cm, peso kg, sexo `'M'` \| `'F'`, actividad, objetivo) para el gasto energético. El sexo ordena también los programas (`PROGRAM_PREF`) y va al perfil de Firebase (`sx`). |
| `meals` | `{ 'AAAA-MM-DD': { comida: [{ n, g, b: [kcal, hc, prot, grasa, fibra, sal por 100 g] }] } }` | Comidas del día. |
| `cf` (`myFoods`) | `[{ n, b, ns?, ean? }]` | «Mis alimentos»: los creados a mano y los buscados o escaneados en Open Food Facts al añadirlos a una comida (F-44), con su Nutri-Score (`ns`, `'a'`…`'e'`, F-43) y su código de barras. Se pueden borrar. |
| `lib` (`savedDishes`) | `[{ n, it }]` | Platos guardados (librería de comidas). |
| `tp` (`mealTemplates`) | `{ 't' \| 'r': { comida: [...] } }` | Plantillas de día de entreno / descanso. El tipo de cada día ya no se guarda: sale de la rutina (la semana de entreno va de lunes a domingo y sigue el ciclo del plan) y de los entrenos registrados (`nutrition/templates`, `dayInfo`); hasta la 1.23 se elegía a mano en `dt`, que se borra al arrancar. |
| `dayTemplate` | `{ comida: [...] }` | Solo la versión de pruebas (Nutrición V5, desde el 11-12-2026): la plantilla de comidas única (`nutrition/v5/template`). No está en la tabla de `core/schema`: se guarda con su nombre, y la app publicada la conserva sin usarla. Las de `tp` no se tocan. |
| `weekOrder` | `{ k, w, o }` | Solo la versión de pruebas (programas fijos, desde el 14-12-2026: `programs/fijos/orden`): en un programa predefinido, el orden de los días de una semana cambiado solo para ella. `k`, el programa y su nivel («0:int»); `w`, la semana; `o`, los siete días (`o[j]`: el día, en el orden del programa, que toca el día `j`). No está en la tabla de `core/schema`: se guarda con su nombre, y la app publicada la conserva sin usarla. |
| `fq` (`frequentFoods`) | `{ alimento: { c, t, b } }` | Alimentos frecuentes (hábitos). |
| `wt` (`water`) | `{ fecha: ml }` | Agua. |
| `bc` (`barcodeCache`) | `{ código: { n, b, t, ns? } }` | Caché de códigos de barras consultados (200 como mucho), con su Nutri-Score. |

### Ajustes

| Clave guardada (nombre en el programa) | Qué es |
|---|---|
| `theme` | `''` automático, `'dark'` o `'light'`. |
| `acc` (`accent`) | Color de acento: índice en `ACCENTS` (11 de serie), o `-1` con un color propio. |
| `acx` (`accentColor`) | El color propio, `'#rrggbb'` (con `acc: -1`); sus tonos y el color del texto encima se calculan (`customAccent`). |
| `gm` / `gl` / `gk` (`glassLevel` / `glassOn` / `glassLastLevel`) | Estilo Cristal: nivel 0–3, activado, último nivel elegido. |
| `rm` (`reduceMotion`) | 1 para reducir animaciones (`html.reduce-motion`). |
| `st0` (`startTab`) | Pestaña al abrir la app (0–3); sin ella, la última que se usó (`core/tabbar`). |
| `tour` (`tourSeen`) | 1 si ya se vio (o se omitió) el recorrido de la primera vez (`system/tour`). |
| `rpe` (`logRpe`) | 1 si se registra el esfuerzo de cada serie (RPE; Ajustes avanzados, F-42). Sin él, desactivado. Va con el núcleo, no con las preferencias del perfil. |
| `mv` (`migrationsDone`) | Cambios de los datos de una versión a otra ya hechos en la cuenta (`core/repair`, `MIGRATIONS`): 1, el de la V1.0.1 (F-45). |
| `bdg` (`iconBadge`) | 1 con el globo en el icono de la app (`system/phone`). Es de este móvil: no se sincroniza. |
| `un` (`units`) | `'kg'` o `'lb'`. |
| `rest` (`defaultRest`) | Descanso por defecto (s). |
| `ar` (`autoRest`) | 0 si el descanso no empieza solo al marcar una serie. |
| `snd` / `snt` / `vol` / `vib` (`sound` / `soundTone` / `volume` / `vibration`) | Sonido activado, tipo de pitido, volumen y vibración. |
| `awk` (`keepAwake`) | 0 para no mantener la pantalla encendida durante el entreno. |
| `pf` (`profile`) | Perfil: solo la foto (`img`, JPEG, PNG o WebP en base64) y `pc`, cuándo se dio el consentimiento para subirla (sin él, la foto no sale del móvil). Nombre, email y teléfono ya no existen: se borran al arrancar y al restaurar una copia. |
| `wdc` (`wodConfig`) | Última configuración del temporizador WOD. |
| `frp` (`fastPrefs`) | Últimas respuestas del entreno rápido (routines/fast): `m` minutos, `g` los grupos con su parte (`[['Hombros', 70], …]`), `l` dónde (`gym` o `home`) y `t` el material en casa (`bw` o `db`). |
| `rg` (`weightRange`) | Rango de la gráfica de peso: 0 semanas, 1 meses, 2 años. |

### Copias

| Clave guardada (nombre en el programa) | Qué es |
|---|---|
| `bkd` (`lastBackupDate`) | Fecha (ms) de la última copia de seguridad guardada en archivo. |
| `cb` (`cloudBackup`) | `{ at, lg, md }`: la última copia en la nube (cuándo, entrenos y días de comidas), para todos los móviles de la cuenta (`cloud/backup`). |
| `nbk` (`backupNoticeOff`) | 1 si se descartó el aviso «¿Ya usabas StrataFit?». |


## El entreno en curso `W`

`W` (`core/state`) solo existe durante un entreno. Se guarda en `ffw` con el día y la semana para reanudarlo (`workout/resume`),
con las claves cortas (`core/schema`). Con [la app abierta dos veces](#la-app-abierta-dos-veces), lo escribe y lo borra solo la
que lo lleva.

| Clave guardada (nombre en el programa) | Qué es |
|---|---|
| `t0` (`startedAt`) | Cuándo empezó (ms); al reanudar o al quitar la pausa se corre lo que estuvo parado. |
| `p` (`pausedAt`) | Cuándo se pausó (ms), o 0. |
| `re` (`restEndsAt`) | Cuándo acaba el descanso en marcha (ms), o 0. |
| `ri` (`restAfter`) | `[ejercicio, serie]` tras la que corre ese descanso. |
| `lb` (`lastBeep`) | Último segundo de la cuenta atrás que ya sonó (3, 2, 1). |
| `x` (`sets`) | Las series de cada ejercicio: `[[{ r: repeticiones, w: peso, ok: 1 hecha, ws: 1 peso sugerido (no escrito a mano), q: RPE, t: 1 bajada del drop set \| 2 bloque del rest-pause, n: ejercicio con el que se hizo si luego se cambió }]]`. |
| `o` (`openPanels`) | Paneles abiertos de cada ejercicio (consejo, notas…). |
| `fd` (`folded`) | Ejercicios plegados (al acabarlos se pliegan solos). |
| `lc` (`lastCurrent`) | Ejercicio que tocaba la última vez que se pintó (para plegar el anterior al pasar al siguiente). |
| `wu` (`warmupsDone`) | Series de calentamiento marcadas (`'ejercicio_serie'`). |
| `dl` (`deload`) | 1 en semana de descarga (peso al 65 % y 2 repeticiones menos). |

## Copia de seguridad

Un archivo JSON con `{ _sf: { app, fmt, ver, at, wip }, ...S }`: el estado completo y el entreno en curso (`system/backup`), que se
guarda siempre como `StrataFit-copia.json`. La copia en la nube (`cloud/backup`) y las copias automáticas del móvil usan el mismo
formato; la de la nube va comprimida (gzip, en base64) y partida en trozos ([Servidor: Firebase](backend.md)). Las fotos de progreso
de copias antiguas (`_sf.ph`) se ignoran.
