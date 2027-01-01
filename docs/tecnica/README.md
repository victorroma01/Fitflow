# Documentación técnica

Cómo está hecha STRATAFIT Training & Nutrition (StrataFit, para abreviar, en toda la documentación y en el código) y dónde está cada cosa.
**Si es la primera vez que abres el repositorio, empieza por [Empezar a programar en StrataFit](empezar.md).** Para saber qué hace la app desde el punto de vista de quien la usa, ver la
[documentación funcional](../funcional/README.md).

| Documento | Qué cuenta |
| --- | --- |
| [Empezar](empezar.md) | La guía de entrada: ponerla en marcha, cómo está organizado el código, qué pasa al tocar un botón, dónde están los datos y por dónde se empieza cada cambio. |
| [Este archivo](#cómo-está-hecha) | Arquitectura, principios del código, convenciones y estructura del repositorio. |
| [Mapa de módulos](modulos.md) | Qué hace cada módulo de `src/js`, qué declara y cuántas acciones registra. Se genera solo. |
| [Nombres de la V1.0.2](nombres.md) | Los nombres de antes y de ahora de las acciones y de las claves del estado, para leer código, issues o commits anteriores. |
| [Clases CSS](clases.md) | Cómo se nombran las clases CSS, cómo se renombra una sin romper nada y cómo se llamaban antes las que han cambiado. |
| [Estado y datos](estado.md) | Diccionario de datos: cada clave de `S` y del almacenamiento, y qué entra en la copia de seguridad. |
| [Tipos comprobados](tipos.md) | Cómo se comprueban los tipos del código (JavaScript con sus tipos en comentarios), qué detecta, los dos niveles y por dónde seguir. |
| [Servidor: Firebase](backend.md) | El servidor: cuentas, roles, documentos de Firestore, sincronización sin conexión, reglas de seguridad y administración desde GitHub. |
| [Desarrollo](desarrollo.md) | Requisitos, comandos, cómo añadir una función, reglas de calidad y cómo se publica una versión. |
| [Pruebas](pruebas.md) | Qué comprueba cada prueba, en qué navegadores y cuándo se pasan. |
| [Qué se puede mejorar](mejoras.md) | Los sitios del código donde más cuesta entrar, con lo que haría en cada uno y cómo comprobarlo sin riesgo. |
| [Rendimiento](rendimiento.md) | Cómo se mide (arranque, guardar y pintar con muchos datos) y lo medido en cada versión desde la V1.0.2 (T-26). |
| [Llevarla a iOS y Android](movil.md) | La frontera con el sistema (qué módulo hace cada cosa que cambia dentro de una app nativa), lo que ya está y los pasos para meterla en una app de iOS y de Android. |
| [Auditoría de la V1.0.3](auditoria-1.0.3.md) | Auditoría técnica completa de la V1.0.2: diagnóstico por áreas, lo corregido en la V1.0.3, lo pendiente y las recomendaciones. |
| [Revisión de la V1.0.32](revision-1.0.32.md) | Repaso de la V1.0.32 antes de publicarla: qué se miró, los dos casos de pérdida de datos encontrados y corregidos, lo comprobado y lo que queda por decidir. |
| [Revisión de la V1.0.4](revision-1.0.4.md) | Repaso de la V1.0.4 antes de publicarla: código, seguridad, datos, rendimiento y funcionamiento; el fallo encontrado y corregido (en un día de descanso faltaban la barra y los avisos de la semana) y lo pendiente antes de publicar. |
| [Informe de issues](issues.md) | Lo encontrado en la revisión final (M8, T-22): lo corregido y lo que queda abierto, con su prioridad, el orden recomendado y su coste en puntos función. |
| [Figuras de ejercicio](figuras.md) | El modelo anatómico haciendo cada uno de los 529 ejercicios, en lugar de fotos: cómo está hecho, cómo se escribe una postura, cómo se añade un ejercicio, lo que pesa y cómo se prueba. |
| [Idiomas](idiomas.md) | El inglés: cómo decide la app en qué idioma sale, cómo se traduce al pintar con el español de clave, cómo se añade una frase, la nota de cada versión en inglés y qué se comprueba. |
| [La versión de pruebas](../../pruebas/README.md) | Qué lleva hoy lo que aún no está en la app publicada, cómo funciona (entradas, estilos y parches) y cómo se añade o se publica algo. |
| [Historia del proyecto](historia.md) | Lo que trajo cada versión, por milestones. |
| [Versiones de prueba](versiones-de-prueba.md) | Historial de la serie 1.19 – 1.24, anterior a la V1.0.0. |

## Cómo está hecha

StrataFit es una **aplicación web instalable (PWA)** escrita en JavaScript sin frameworks ni dependencias en tiempo de ejecución. Se
instala desde Safari en iPhone y desde Chrome en Android, y funciona sin conexión. Las cuentas y la copia de los datos en la nube van
con [Firebase](backend.md) (Authentication y Firestore), por su API REST. El código son módulos ES pequeños dentro de `src/`;
`build.py` los compila con [esbuild](https://esbuild.github.io/) (unidos y comprimidos) en la app que se publica. Lo poco usado
(temporizador WOD, entrenos a la carta, entreno rápido, análisis mensual, exportar a CSV, escáner de códigos, textos legales…) y lo que
pesa (los consejos de los ejercicios y el motor de sus figuras) va en archivos aparte que se descargan la primera vez que se abren.

```mermaid
flowchart LR
  subgraph fuente["src/ · código fuente"]
    JS["js/ · módulos ES<br/>(entrada: main.js)"]
    CSS["css/ · trozos NN-nombre.css"]
    IMG["img/ · portadas de día, logo,<br/>material y tarjetas de la librería"]
  end
  CL["CHANGELOG.md<br/>(novedades de cada versión)"]
  B(["build.py + esbuild"])
  JS --> B
  CSS --> B
  IMG --> B
  CL --> B
  B --> APP["dist/app/ · se publica<br/>index.html · js/ · sw.js · version.json · img/"]
  B --> ONE["dist/stratafit.html<br/>archivo único, todo incrustado"]
  APP --> PAGES["GitHub Pages"]
  PAGES --> PHONE["Móvil<br/>(service worker: abre al instante y sin conexión)"]
  PHONE <-->|"sincronización (cloud/sync)"| FB["Firebase<br/>Authentication · Firestore"]
  GHA["GitHub Actions<br/>reglas · contraseña temporal · rol"] --> FB
```

El paquete `dist/app/` es lo que se publica. El archivo único `dist/stratafit.html` lleva todo dentro (código, estilos y fotos) y es
el que usan la mayoría de las pruebas. La [versión de pruebas](../../pruebas/README.md), `dist/pruebas/`, sale en el mismo formato que
el paquete y se publica a su lado, en `/pruebas/`, con su propio service worker.

## Principios del código

- **Estado único `S`**, guardado con `saveState()`; el entreno en curso es `W` y `R()` pinta la pantalla. Se guarda por partes
  (`core/persist`): solo se escribe lo que cambia y todos los guardados de una acción se agrupan en uno. Cómo se reparte en
  claves lo dice `core/parts` (sin estado, con pruebas sin navegador) y a IndexedDB se llega por `core/idb`.
- **Eventos delegados**: el HTML lleva `data-a`, `data-c` o `data-u` y un único listener (`core/events`) llama al manejador
  `A.nombre`, `C.nombre` o `U.nombre`, escrito junto a la función que lo usa.
- **HTML seguro por defecto**: las pantallas se escriben con plantillas ``html`…${valor}…` `` (`core/html`), que escapan cada valor
  insertado. Lo que ya es HTML de la app va tal cual (otra plantilla o una lista de ellas); cualquier otra excepción se marca con
  `raw(…)`, así que todo lo que no se escapa está a la vista. Una plantilla larga va en varias líneas, sangrada como HTML: esos
  saltos de línea no llegan a la app ([Plantillas HTML](desarrollo.md#plantillas-html)).
- **Solo su propio código**: una política de seguridad (CSP) en una etiqueta `<meta>` (`build.py`) solo deja ejecutar el código de la
  app y el de reCAPTCHA (App Check), usar su hoja de estilo (sin estilos en línea desde la V1.0.2: clases de `css/99-utilities` y
  `core/dynstyle`) y conectar con su propia web, con Firebase, con reCAPTCHA y con Open Food Facts.
- **El móvil manda** (*offline-first*): las pantallas leen y escriben siempre en local; `cloud/sync` sube y baja los cambios cuando hay
  red y junta lo de varios dispositivos. Sin sesión, la app solo enseña el inicio de sesión (`account/login`).
- **Pintar sin rehacer**: `R()` compara la pantalla nueva con la que hay y cambia solo lo distinto (`core/morph`): se conservan el foco,
  lo escrito y el desplazamiento, y el resultado es el mismo HTML que pintando de cero.
- **Módulos ES con dependencias explícitas**: cada módulo importa lo que usa. Un módulo no puede asignar una variable de otro: para eso
  exporta un `setX()`. `src/js/main.js` fija el orden de carga y `core/lazy` lo que se carga al usarlo.
- **Persistencia solo a través de `Store`** (`core/store`) y de `core/persist`. Ninguna otra parte toca `localStorage` ni las partes
  del estado en IndexedDB (las copias automáticas, `system/snapshots`, tienen su propia base, también con `core/idb`), y de cada parte que cambia se avisa a la sincronización con [Firebase](backend.md) (`Store.remote`). Con la app abierta dos veces (dos
  pestañas), guarda una sola cada vez y la otra se recarga con lo último ([cómo](estado.md#la-app-abierta-dos-veces)).
- **Accesible**: un botón sin texto (un icono, ☰, ✕) lleva `aria-label`; cada campo, su etiqueta; lo que se toca sin ser un `<button>`,
  `role="button"` y `tabindex="0"`. En el entreno, todo responde en 44 × 44 px (`css/97-touch-targets`).
- **Errores visibles**: lo inesperado se registra con `logError()` y se consulta en Ajustes → Diagnóstico; un `catch` vacío solo se
  permite con un comentario que explique por qué el fallo es esperable.
- **Arranque explícito**: todo lo que se ejecuta al cargar (leer de IndexedDB las partes del estado, comprobar los datos con
  `core/repair`, reanudar un entreno, primer render y empezar a sincronizar) vive en `core/boot`, en orden. El resto de módulos solo define y registra sus manejadores y escuchas
  (eventos, gestos de `core/tabbar` y `core/swipe`, historial de `core/back`), salvo `cloud/session`, que antes de leer el estado
  borra los datos de otra cuenta.
- **Sin código muerto**: `tools/check.js` falla si algo declarado, exportado, registrado o dibujado no se usa, incluidos el CSS
  y el motor de las figuras 3D ([reglas](desarrollo.md#reglas-de-calidad)).
- **La frontera con el sistema**: lo que dentro de una app nativa (iOS, Android) se hace de otra forma (guardar en el
  dispositivo, compartir y copiar, avisos y globo, el service worker, la pantalla encendida, la vibración, «atrás», la cámara,
  App Check, qué dispositivo es) va en un solo módulo por cosa, y `tools/check.js` falla si lo usa otro
  ([Llevarla a iOS y Android](movil.md)).
- **Tipos comprobados**: `tools/types.js` falla si un módulo usa una clave del estado que no existe, le da un valor de otro
  tipo o llama a una función con lo que no es; en el guardado y la sincronización, además, todo lleva su tipo
  ([cómo](tipos.md)).

## Convenciones

- Nombres descriptivos en inglés y camelCase (`toast`, `saveState`, `confirmDialog`, `exRowHtml`); constantes de datos en mayúsculas
  (`EXERCISES`, `PROGRAMS`). Se mantienen las letras del núcleo: `S`, `W`, `R`, `A`/`C`/`U`, `X` (escapar HTML), `$` e `IC`.
- Las acciones (`A`, `C` y `U`) llevan un verbo que dice lo que hacen: `A.openSettings`, `A.toggleSetDone`, `C.setReps`
  ([nombres anteriores a la V1.0.2](nombres.md)).
- Las claves de `S` y `W` también dicen lo que guardan (`S.customExercises`, `W.restEndsAt`), pero se guardan con las claves cortas
  de siempre (`cx`, `re`), que están en los datos de cada usuario: `core/schema` traduce al leer y al guardar, y una clave guardada
  no se cambia sin una migración ([Estado y datos](estado.md)).
- Cada módulo empieza con una cabecera `/* ═══ área/nombre ═══ qué hace … Define: … */`. La línea «Define:» la mantiene el
  formateador, y de las cabeceras sale el [mapa de módulos](modulos.md).
- Formato automático: una instrucción por línea y sangría de 2 espacios (`npm run format`).
- Textos de la app, comentarios y documentación en español; sin emojis en la interfaz (iconos de línea dibujados en `core/icons`).

## Estructura del repositorio

```
├── src/
│   ├── index.html          plantilla: cabecera, pantalla de error de arranque y marcadores @@CSS@@ / @@JS@@
│   ├── js/
│   │   ├── main.js         punto de entrada: importa los módulos en orden de carga
│   │   ├── core/           utilidades, plantillas, estado, guardado, pintado, eventos, avisos, hojas, ayudas «?», barra de
│   │   │                   pestañas, gestos (deslizar para volver), «atrás» y arranque
│   │   ├── data/           ejercicios, programas, alimentos, técnicas, entrenos a la carta, fotos (media), novedades
│   │   │                   (release), anatomía, textos legales y qué figura lleva cada ejercicio (figposes)
│   │   ├── library/        modelo de ejercicios, filtros, librería, cómo se hace, cambio de ejercicio y selector
│   │   ├── routines/       workouts personalizados, entrenos a la carta y entreno rápido
│   │   ├── workout/        pestaña Workout y entreno en curso (series, descansos, progresión, discos, descarga…)
│   │   ├── programs/       crear programa, niveles, gestor y compartir por código
│   │   ├── nutrition/      resumen, dieta, Mi nutrición, agua, añadir alimentos, plantillas y la semana
│   │   ├── dashboard/      tarjetas, registro y calendario, progreso y peso corporal
│   │   ├── profile/        Perfil, página de Ajustes, apariencia, unidades, sonido y vibración, textos legales y análisis
│   │   │                   mensual
│   │   ├── system/         archivos, copias de seguridad, diagnóstico, actualizaciones, informe de fallos, PDF, bienvenida de
│   │   │                   una cuenta nueva, recorrido de la primera vez e integración con el móvil (accesos directos y globo)
│   │   ├── extras/         WOD, resumen, estancamiento, cardio, medidas, alimentos en línea, logros, medallas, CSV, anatomía y
│   │   │                   el dibujo de las figuras de ejercicio (el motor está en src/fig3d)
│   │   ├── cloud/          Firebase por REST: configuración, peticiones, sesión, cuentas, Firestore, fusión y sincronización
│   │   ├── account/        inicio de sesión y registro, la cuenta en Ajustes y Administración
│   │   └── i18n/           el inglés: un diccionario español → inglés por tema (en-ui, en-library, en-foods, en-legal…)
│   ├── css/                trozos NN-nombre.css (el número fija el orden de la cascada)
│   ├── fig3d/              el motor de las figuras 3D: el modelo, el material y las familias de movimiento
│   ├── types/              los tipos del estado y de los datos guardados, para el comprobador (tools/types.js)
│   ├── img/                day/ (portadas, order.txt; las de mujer, en mujer/), brand/ (el logo: fuentes y
│   │                       lo que genera tools/marca.py), equipment/ (los iconos del material: tools/equipamiento.py) y
│   │                       catalog/ (las tarjetas de los grupos de la librería: tools/catalogo.py)
│   ├── assets/             badges/ (las medallas de los logros, en dos tamaños: tools/logros.py) y support-avatar.webp (el avatar del chat de
│   │                       soporte); solo en la versión de pruebas
│   └── media/              ejercicios/ (las animaciones de los ejercicios, solo en la versión de pruebas: tools/animaciones.py)
├── pruebas/                la versión de pruebas (README): sus entradas, una por cosa, y sus parches en módulos de la app
├── static/                 sw.js (plantilla), manifiesto, iconos de la app y de los accesos directos (tools/marca.py)
├── tools/                  abrir.py (ver la app en este ordenador con una cuenta de prueba); comprobaciones: check.js (reglas, con globals.json), types.js (tipos), classes.js (clases CSS),
│                           i18n.js (el inglés, con i18n-skip.json), same.js (un cambio de formato no cambia el programa);
│                           format.js y format_css.js (formato) y modindex.js (cabeceras y mapa de módulos); para compilar,
│                           templates.js (plantillas HTML) y modules.js (el orden de los módulos); figboxes.js (encuadres de
│                           las figuras 3D); imágenes: marca.py (logo e iconos), fondo.py (el fondo del inicio de sesión),
│                           portadas.py y variantes.py (las portadas de los días y sus otras fotos), equipamiento.py (los
│                           iconos del material), catalogo.py (las tarjetas de la librería), logros.py (las medallas) y
│                           animaciones.py (las animaciones de los ejercicios); capturas.py y capturas.js (las capturas de la
│                           documentación); parches.js y pruebas_figuras.js (la versión de pruebas); rename.js (renombrar
│                           globales), pages.py (GitHub Pages) y supabase_activo.mjs (que Supabase no se pare: cada día)
│   ├── figuras3d/          las pruebas y la página de revisión de las figuras 3D por lotes, y huella.js (README)
│   └── admin/              scripts de administración de Firebase para GitHub Actions (contraseña temporal, rol, comprobar,
│                           limpieza de cuentas sin usar y reglas)
├── tests/                  pruebas, run.sh y compare.sh
├── docs/
│   ├── funcional/          qué hace la app, pantalla a pantalla
│   ├── tecnica/            esta documentación
│   └── img/                las capturas, de la versión publicada (las hace tools/capturas.py)
├── .github/workflows/      pruebas y publicación automáticas, los flujos de Firebase (reglas y administración) y el de Supabase
├── firestore.rules · firebase.json · .firebaserc     reglas y proyecto de Firebase
└── build.py · package.json · CHANGELOG.md · LICENSE
```
