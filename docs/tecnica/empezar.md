# Empezar a programar en StrataFit

Para quien abre este repositorio por primera vez. En veinte minutos de lectura: qué es, cómo se pone en marcha, cómo está organizado
el código, qué pasa cuando se toca un botón y cómo se hacen los cambios más habituales. El detalle de cada tema está en su documento, y
aquí se enlaza.

1. [Qué es](#1-qué-es)
2. [Ponerla en marcha](#2-ponerla-en-marcha)
3. [Cómo está organizado el código](#3-cómo-está-organizado-el-código)
4. [Qué pasa al tocar un botón](#4-qué-pasa-al-tocar-un-botón)
5. [Dónde están los datos](#5-dónde-están-los-datos)
6. [Firebase y Supabase, quién hace qué](#6-firebase-y-supabase-quién-hace-qué)
7. [La versión de pruebas](#7-la-versión-de-pruebas)
8. [Quiero cambiar…](#8-quiero-cambiar)
9. [Reglas que sorprenden al principio](#9-reglas-que-sorprenden-al-principio)
10. [Antes de pedir la fusión](#10-antes-de-pedir-la-fusión)
11. [Glosario](#11-glosario)

## 1. Qué es

Una app de entrenamiento y nutrición que se instala desde el navegador del móvil (una PWA). Está escrita en **JavaScript, sin
frameworks y sin ninguna librería** en tiempo de ejecución: lo que se publica es solo código de este repositorio.

- Funciona **sin conexión**: lee y guarda siempre en el móvil, y sincroniza con la nube cuando puede.
- Hay **dos versiones** en la misma web: la [app publicada](https://victorroma01.github.io/Fitflow/) y la
  [versión de pruebas](https://victorroma01.github.io/Fitflow/pruebas/), con lo que aún no se ha aprobado. La publicada solo cambia con
  la autorización del propietario.
- El código, los comentarios, la documentación y los textos de la app están **en español**. Los nombres de funciones y variables, en
  inglés. La app sale también en inglés, traducida al pintar.

## 2. Ponerla en marcha

Hace falta Python 3.10, Node 18 y, para las pruebas, Playwright.

```bash
npm install
pip install -r tests/requirements.txt && python -m playwright install chromium

python3 tools/abrir.py              # la app en http://localhost:8123, con una cuenta de prueba y datos inventados
python3 tools/abrir.py --pruebas    # lo mismo con la versión de pruebas
```

`tools/abrir.py` no habla con Firebase ni con Supabase: no hace falta ninguna clave y no se toca ningún dato de verdad. Edita un archivo de
`src/`, recarga la página y se compila sola. Ábrela en una ventana estrecha (unos 390 px) o con las herramientas de móvil del navegador.

Otras órdenes que se usan a diario:

| Orden | Para qué |
| --- | --- |
| `python3 build.py` | Compila la app: `dist/app/` (lo que se publica) y `dist/stratafit.html` (todo en un archivo, para las pruebas). |
| `python3 build.py --pruebas` | Compila la versión de pruebas, en `dist/pruebas/`. |
| `npm run format` | Da formato al código y pone al día las cabeceras y el [mapa de módulos](modulos.md). |
| `python3 build.py --check` | Compila y pasa las [reglas de calidad](desarrollo.md#reglas-de-calidad). |
| `python3 tests/smoke.py dist/stratafit.html` | Una prueba suelta: todas se lanzan así. |
| `bash tests/run.sh` | Todas las comprobaciones y pruebas (una media hora). |

Para probar con cuentas y nube de verdad, en local, está el emulador de Firebase: `python3 build.py --emulador` y
[cómo se usa](desarrollo.md#comandos). La lista completa de órdenes también está ahí.

## 3. Cómo está organizado el código

Todo el JavaScript está en `src/js`, en módulos pequeños repartidos por áreas:

| Carpeta | Qué hay |
| --- | --- |
| `core/` | La base: el estado, guardar, pintar, los eventos, las hojas y avisos, los iconos, el idioma y el arranque. |
| `workout/` `programs/` `routines/` `library/` | Entrenar: la pestaña Workout y el entreno en curso, los programas, los workouts propios y la librería de ejercicios. |
| `nutrition/` | Nutrición. Dentro, `v5/` es la de la versión de pruebas. |
| `dashboard/` `profile/` `account/` | Las otras pestañas, Ajustes y la cuenta. |
| `cloud/` | Todo lo de Firebase. |
| `system/` | Lo que toca el móvil: archivos, copias de seguridad, actualizaciones, avisos. |
| `extras/` | Funciones sueltas (temporizador WOD, cardio, logros, medidas…) y las figuras de los ejercicios. |
| `data/` | Los datos: ejercicios, programas, alimentos, textos legales. Sin lógica. |
| `i18n/` | El inglés. |

`src/js/main.js` carga los módulos en orden y el último, `core/boot`, arranca la app. Cada módulo empieza con una **cabecera** que dice qué
hace; todas juntas forman el [mapa de módulos](modulos.md), que es el mejor sitio para buscar dónde está algo.

Unas pocas letras aparecen en todas partes. Son las únicas abreviaturas que hay que aprenderse:

| Nombre | Qué es | Dónde |
| --- | --- | --- |
| `S` | El **estado**: todo lo que la app recuerda (plan, entrenos, comidas, ajustes). | `core/state` |
| `W` | El **entreno en curso**, o `null`. | `core/state` |
| `R()` | **Pinta** la pantalla que toca. | `core/render` |
| `A`, `C`, `U` | Las **acciones**: al tocar (`data-a`), al cambiar un campo (`data-c`) y al escribir (`data-u`). | `core/registry` |
| `$` | Busca un elemento de la página. | `core/util` |
| ``html`…` ``, ``say`…` `` | Una plantilla de HTML segura y una frase traducible con valores. | `core/html`, `core/i18n` |

## 4. Qué pasa al tocar un botón

El agua de Nutrición (`src/js/nutrition/water.js`) son cuarenta líneas y enseña el patrón que se repite en toda la app.

```js
// 1. La pantalla es una función que devuelve HTML. El botón lleva el nombre de su acción y su dato
html`<button data-a="addWater" data-i="250">+250 ml</button>`

// 2. La acción se escribe en el mismo archivo: cambia el estado, guarda y pinta
A.addWater = i => {
  const k = dayKey(nutriDate());
  S.water[k] = Math.max(0, (S.water[k] || 0) + i);
  saveState('core');
  R();
};
```

```mermaid
sequenceDiagram
  participant U as Quien usa la app
  participant E as core/events
  participant A as A.addWater
  participant P as core/persist
  participant R as core/render
  participant C as cloud/sync
  U->>E: toca «+250 ml»
  E->>A: busca data-a y llama a la acción
  A->>P: cambia S y llama a saveState()
  A->>R: R() pinta la pestaña otra vez
  R-->>U: solo cambia lo que es distinto
  P-->>C: avisa de qué parte ha cambiado
  C-->>C: la sube a Firebase, como mucho 30 s después
```

- **Un solo sitio escucha los toques** (`core/events`). Por eso el HTML no lleva `onclick` y una acción nueva no hay que registrarla en
  ningún otro sitio.
- **Se pinta entera, se cambia lo justo.** `R()` hace el HTML de toda la pantalla y `core/morph` lo compara con lo que hay: se conservan
  el foco, lo escrito y la posición. No hay que pensar en actualizar trozos.
- **Las hojas y páginas** que se abren encima van aparte: `sheet(html)` y `fullPage(html)`, de `core/ui`.

## 5. Dónde están los datos

```mermaid
flowchart LR
  S["S · en memoria"] -->|saveState| L["localStorage<br/>el núcleo"]
  S -->|saveState| I["IndexedDB<br/>entrenos, historial y comidas"]
  L --> Y["cloud/sync"]
  I --> Y
  Y <--> F["Firestore<br/>la copia de la cuenta"]
```

- **El móvil manda.** La app lee y escribe siempre en local; la nube es la copia y el punto de encuentro entre dispositivos.
- **Los nombres del código no son los que se guardan.** `S.selectedDay` se guarda como `sel`, la clave de siempre: `core/schema` traduce.
  Una clave guardada no se cambia sin una migración, porque está en los datos de cada usuario.
- **`core/repair`** deja válido el estado al arrancar y después de sincronizar. Lo que llega de fuera (la nube, una copia) pasa por ahí.
- El diccionario completo, clave a clave, está en [Estado y datos](estado.md). Si añades una, se apunta ahí.

## 6. Firebase y Supabase, quién hace qué

| | Firebase | Supabase |
| --- | --- | --- |
| Para qué | Las **cuentas** (Authentication) y la **copia de los datos** de cada una (Firestore). | La **Librería**: un catálogo de alimentos de solo lectura. |
| Quién lo usa | La app publicada y la versión de pruebas. | Solo la versión de pruebas. |
| Código | `src/js/cloud/` | `src/js/nutrition/v5/` (`request.js`, `api.js`) |
| Cómo se protege | Las reglas de `firestore.rules` (cada cuenta solo ve lo suyo) y App Check. | Pide el token de Firebase en cada llamada y tiene límites por minuto y por día. |
| Plan | Spark, gratis. | Free. |
| Documento | [Servidor: Firebase](backend.md) | [Nutrición V5](../../src/js/nutrition/v5/README.md#la-librería) y [el diagnóstico](../../src/js/system/supabase/README.md) |

Las dos se llaman por su API, con `fetch`, sin SDK. Ninguna prueba habla con ellas: usan servidores de mentira (`tests/fakefb.py`) o el
emulador. La clave web de Firebase no está en el repositorio ([por qué](backend.md#la-clave-web-de-firebase)); sin ella se compila igual
para probar.

## 7. La versión de pruebas

Lo nuevo no toca la app publicada hasta que el propietario lo aprueba. Mientras tanto va en su propia carpeta y solo lo lleva la versión de
pruebas, que es la app de siempre más unos módulos, unos estilos y unos **parches** (cambios pequeños en módulos de la app, que solo se
aplican al compilarla). Qué lleva hoy, cómo funciona y cómo se añade algo está en [pruebas/README.md](../../pruebas/README.md). Se abre, se
guarda en el móvil y se pone al día como la publicada, con su propio service worker ([system/paquete](../../src/js/system/paquete/README.md)).

La comprobación que lo sostiene: tras un cambio en la versión de pruebas, `dist/stratafit.html` y `dist/app/` tienen que salir **iguales,
byte a byte**, que antes.

## 8. Quiero cambiar…

| Quiero… | Empieza por |
| --- | --- |
| **un texto de la app** | Búscalo en `src/js` y cámbialo. Es la clave de su traducción: `node tools/i18n.js --check` dice qué falta en inglés ([Idiomas](idiomas.md#añadir-o-cambiar-una-frase)). |
| **algo de una pantalla** | El [mapa de módulos](modulos.md) para encontrarla, o buscar en `src/js` un texto que se vea en ella. |
| **una función nueva** | [Añadir una función](desarrollo.md#añadir-una-función), paso a paso. Si es para probarla antes, [en la versión de pruebas](../../pruebas/README.md#añadir-algo-probarlo-y-llevarlo-a-la-app-publicada). |
| **un estilo** | `src/css`, en trozos que se aplican por orden de número. Sin `style="…"`: hay clases para casi todo en `99-utilities` ([Clases CSS](clases.md)). |
| **un ejercicio o un programa** | [Programas, técnicas y catálogo de ejercicios](desarrollo.md#programas-técnicas-y-catálogo-de-ejercicios). |
| **lo que se guarda** | [Estado y datos](estado.md) y, si va a la nube, `firestore.rules` y su prueba. |
| **una foto, un icono o el logo** | [Fotos](desarrollo.md#fotos) y [Logo e iconos](desarrollo.md#logo-e-iconos). |
| **publicar una versión** | [Publicar una versión](desarrollo.md#publicar-una-versión). |
| **mejorar el código que ya hay** | [Qué se puede mejorar](mejoras.md), con lo que haría en cada sitio. |

## 9. Reglas que sorprenden al principio

`tools/check.js` las comprueba y dice cuál se ha incumplido y dónde ([todas](desarrollo.md#reglas-de-calidad)).

- **Los nombres de nivel superior son únicos en toda la app**, no solo en su módulo. Así, buscar un nombre lleva a un solo sitio.
- **No puede quedar código sin usar**: ni funciones, ni exportaciones, ni acciones, ni clases CSS.
- **En ``html`…` ``, un salto de línea no es un espacio.** Solo ordena el código. Si hace falta un espacio, va dentro de la línea
  ([Plantillas HTML](desarrollo.md#plantillas-html)).
- **Todo lo que se inserta en ``html`…${valor}…` `` se escapa.** Lo que ya es HTML de la app pasa tal cual; cualquier otra excepción se
  marca con `raw(…)`.
- **Sin estilos en línea**: la política de seguridad de la página los bloquea. Lo que depende de un dato va en `data-style`.
- **Un módulo no asigna una variable de otro.** Para eso el otro exporta un `setX()`.
- **`localStorage`, `navigator.share`, el portapapeles…** solo se usan desde su módulo: es lo que permitirá llevar la app a las tiendas
  ([la frontera con el sistema](movil.md)).
- **Lo que se guarda va siempre en español**, aunque la app esté en inglés: se traduce al pintar.
- **Un `catch` vacío** lleva dentro un comentario que explica por qué ese fallo es normal.

## 10. Antes de pedir la fusión

1. `npm run format`.
2. Las comprobaciones y las pruebas que toquen lo que has cambiado; al final, `bash tests/run.sh`. Qué mira cada una, en
   [Pruebas](pruebas.md). Si arreglas un fallo, añade la comprobación que lo habría visto.
3. Si el cambio no debe alterar la app publicada, comprueba que sale igual, byte a byte.
4. La documentación: la cabecera del módulo, su README si lo tiene, la [funcional](../funcional/README.md) si lo ve quien usa la app, y una
   línea en `CHANGELOG.md`.
5. Rama propia y solicitud de fusión. GitHub Actions pasa todo en Chrome, Safari y Firefox; al llegar a `main` publica la versión de pruebas y
   la app, que solo cambia si ha cambiado su código.

## 11. Glosario

| Palabra | Qué quiere decir aquí |
| --- | --- |
| **acción** | Una función de `A`, `C` o `U`, que se lanza desde el HTML con `data-a`, `data-c` o `data-u`. |
| **parte** | Un trozo del estado que se guarda aparte: los entrenos, el historial o las comidas de un mes. |
| **hoja**, **página** | Lo que se abre sobre una pestaña: una hoja sube desde abajo; una página lo tapa todo. |
| **Overview** | La vista de un día del plan antes de empezarlo, donde también se edita. |
| **plan**, **programa** | El programa es el catálogo (o uno propio); el plan (`S.plan`), la copia de sus días que cada uno sigue y puede cambiar. |
| **Librería** | Con mayúscula, el catálogo de alimentos de Supabase. En minúscula, la librería de ejercicios (`library/`). |
| **parche**, **enganche** | En la versión de pruebas: un cambio en un módulo de la app, y la función que ese cambio llama ([Los parches](../../pruebas/README.md#los-parches)). |
| **huella** | El principio del SHA-256 de una página: si coincide, es la misma. |
| **F-…, T-…, I-…** | Funciones, tareas e incidencias del desarrollo de la V1.0.0, citadas en los comentarios ([Informe de issues](issues.md)). |
