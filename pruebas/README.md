# Versión de pruebas (temporal)

Una copia de la app con cosas nuevas, para probarlas en un móvil antes de llevarlas a la app publicada. Está en
<https://victorroma01.github.io/Fitflow/pruebas/> y la hace `python3 build.py --pruebas`.

**La app publicada no lleva nada de esto y no cambia**: ni el código de aquí ni los parches tocan `src/js` al compilarla, y el paquete
que se publica es el mismo, byte a byte. Lo nuevo pasa a ella solo con la autorización del propietario.

- [Qué lleva hoy](#qué-lleva-hoy)
- [Cómo está hecha](#cómo-está-hecha)
- [Los parches](#los-parches)
- [Añadir algo, probarlo y llevarlo a la app publicada](#añadir-algo-probarlo-y-llevarlo-a-la-app-publicada)
- [Borrar los datos](#borrar-los-datos)
- [Lo que se hace solo con estilos](#lo-que-se-hace-solo-con-estilos) y [el rendimiento](#el-rendimiento)
- [Cómo quitarla](#cómo-quitarla)

## Qué lleva hoy

Todo lo pidió el propietario. Cada cosa tiene su carpeta en `src/js`, con un README que cuenta qué se ve, cómo funciona, cómo se prueba,
cómo volver atrás y qué hay que hacer para llevarla a la app publicada.

| Qué | Desde | Entrada | Código | Parches | Prueba |
| --- | --- | --- | --- | --- | --- |
| **Nutrición V5**: el botón +, «Añadir alimento» en cuatro pestañas y la Librería de alimentos de Supabase, en la que se puede corregir un valor que no es el de la etiqueta | 29-11-2026 (corregir, 30-12) | `nutricion.js` | [nutrition/v5](../src/js/nutrition/v5/README.md) | — | `nutricion_v5.py`, `v5_codigos.py`, `v5_fluidez.py`, `v5_plantilla.py`, `v5_corregir.py` |
| **Productos verificados**: los valores que corrige un usuario en un producto de la Librería los verifica la administración, en Administración → Productos por revisar; una vez verificados salen así para todos y ya no los cambia ningún usuario | 30-12-2026 | `verificar.js` | [nutrition/verificar](../src/js/nutrition/verificar/README.md) | `24-verificar` | `verificar.py`, `rules.test.mjs` |
| **La revisión quincenal**: cada 15 días se comprueba el peso, si se va hacia el objetivo y si se cumplen las kcal y los macros, y se proponen kcal nuevas si hacen falta. Y el mínimo de kcal de los objetivos para perder peso | 02-01-2027 | `quincena.js` | [nutrition/quincena](../src/js/nutrition/quincena/README.md) | `29-quincena` | `quincena.py`, `quincena.test.mjs` |
| **En el formato de la app publicada**: partida en archivos y con su service worker, que la abre al momento y sin conexión; y la cinta «Versión de prueba», que dice si hay una más nueva | 01-01-2027 (la cinta, 29-11-2026) | `paquete.js` | [system/paquete](../src/js/system/paquete/README.md) | `28-paquete` | `paquete.py` |
| **El diagnóstico de Supabase**, al tocar la cinta | 29-11-2026 | — (lo abre `paquete.js`) | [system/supabase](../src/js/system/supabase/README.md) | — | `supabase_pruebas.py` |
| **Dos cosas retiradas**: «+ Convertir en día de entreno» y el tipo de día de Nutrición | 09-12-2026 | — | [solo estilos](#lo-que-se-hace-solo-con-estilos) | — | `v5_fluidez.py` |
| **Los programas fijos**: uno predefinido solo cambia un ejercicio por otro y el orden | 14-12-2026 | `programas.js` | [programs/fijos](../src/js/programs/fijos/README.md) | `01-fijos` | `programas_fijos.py` |
| **El correo personal en las cuentas** y la página «Cuenta» | 14-12-2026 | `cuenta.js` | [account/correo](../src/js/account/correo/README.md) | `02-correo` | `cuenta_correo.py` |
| **El programa «Híbrido ondulante»**, con sus finales de EMOM y AMRAP | 15-12-2026 | `ondulante.js` | [programs/ondulante](../src/js/programs/ondulante/README.md) | `03-ondulante` | `ondulante.py` |
| **Mover días y ejercicios arrastrando** | 16-12-2026 | `programas.js` | [programs/arrastrar](../src/js/programs/arrastrar/README.md) | `05-arrastrar` | `arrastrar.py` |
| **Las animaciones de los ejercicios** (lotes 01 a 20 y el remo alto en máquina) en lugar de la figura 3D | 16-12-2026 (lotes 11 a 20 y el remo alto, 30-12) | `animaciones.js` | [extras/animaciones](../src/js/extras/animaciones/README.md) | `06-animaciones` | `animaciones.py` |
| **La protección de datos al día**, el consentimiento de salud y la edad mínima de 18 años (borradores) | 16-12-2026 | `privacidad.js` | [account/privacidad](../src/js/account/privacidad/README.md) | `07-privacidad` | `privacidad.py` |
| **Los nombres de los lotes** en los ejercicios vinculados a mano (y los cinco «pull over», separado), los tres que la librería no tenía y los que se cuentan como en su animación | 16-12-2026 (lotes 11 a 20, 30-12; «pull over», 31-12) | `nombres.js` | [library/nombres](../src/js/library/nombres/README.md) | `08-nombres` | `nombres.py` |
| **Las tarjetas de Programas**, más grandes | 16-12-2026 | — | [solo estilos](#lo-que-se-hace-solo-con-estilos) | — | `ondulante.py` |
| **Solo el tema oscuro** | 16-12-2026 | `tema.js` | [profile/tema](../src/js/profile/tema/README.md) | `09-tema` | `tema.py` |
| **Abrir siempre en Workout** | 17-12-2026 | `inicio.js` | [profile/inicio](../src/js/profile/inicio/README.md) | `10-inicio` | `inicio.py` |
| **Perfil, más simple**, con Información y «Cerrar sesión» al final; en Ajustes, Soporte, con **Fallos y sugerencias** en una sola página, y Datos, lo último, con **«Borrar todos los datos»** aparte y con una palabra que escribir; **Datos biométricos**, en la suya; y **Medidas**, sobre el modelo del propietario | 22-12-2026 (los datos, 17-12; Soporte y Medidas, 23-12; una sola página de avisos, 25-12; Datos al final, 30-12) | `perfil.js` | [profile/perfil](../src/js/profile/perfil/README.md) | `11-perfil` | `perfil.py`, `avisos.py`, `medidas.py`, `borrado.py` |
| **Borrar los datos, sin que vuelvan**: lo que se borra de la cuenta no puede volver a subir por una sincronización a la vez | 30-12-2026 | — | [solo parches](#borrar-los-datos) | `22-borrado` | `borrado.py` |
| **Contacto**, en Perfil: un chat con la administración («Soporte técnico», con su avatar), que contesta desde Administración → Mensajes, y el correo de la app. El chat tiene su página, con el que hay o el botón «Iniciar Chat» | 25-12-2026 (su página, 30-12; el avatar, 31-12) | `contacto.js` | [system/contacto](../src/js/system/contacto/README.md) | `20-contacto` | `contacto.py` |
| **Los fallos de la app, que llegan solos**: si la persona lo permite, su móvil los envía sin decir quién es, y los lunes, si hay, sale un correo con todos | 31-12-2026 | `errores.js` | [system/errores](../src/js/system/errores/README.md) | `26-errores` | `errores.py`, `errores.test.mjs` |
| **Administración, sin nombres**: cuántas cuentas hay, cuántos hombres y mujeres y cuántas usan iPhone o Android, en lugar de la lista | 31-12-2026 | `cuentas.js` | [account/cuentas](../src/js/account/cuentas/README.md) | `27-cuentas` | `cuentas_totales.py` |
| **Compartir App**, en Perfil: el enlace de la app publicada y su código QR | 25-12-2026 | `compartir.js` | [system/compartir](../src/js/system/compartir/README.md) | — | `compartir.py`, `qr.test.mjs` |
| **En Android, como en el iPhone**: «atrás» las veces que haga falta, la versión de pruebas instalable y las páginas sin esperas al desplazarlas | 25-12-2026 | `android.js` | [system/android](../src/js/system/android/README.md) | `21-android` | `android.py` |
| **Los logros en el Dashboard**, con las medallas del propietario, y los exclusivos de los días señalados | 24-12-2026 | `logros.js` | [extras/logros](../src/js/extras/logros/README.md) | `19-logros` | `logros.py` |
| **El recorrido nuevo**, de 33 pasos | 17-12-2026 | `recorrido.js` | [system/recorrido](../src/js/system/recorrido/README.md) | `12-recorrido` | `recorrido.py` |
| **Registrar cardio**, en su página, con las actividades con su icono y el tiempo en horas, minutos y segundos | 30-12-2026 | `cardio.js` | [workout/cardio](../src/js/workout/cardio/README.md) | `23-cardio` | `cardio.py` |
| **Entrenos a la carta**, con las tarjetas como las de Programas, y la foto encuadrada, también en Entreno rápido | 17-12-2026 | `carta.js` | [routines/carta](../src/js/routines/carta/README.md) | `13-carta` | `carta.py` |
| **El token de App Check, guardado**: al volver a abrir la app no se carga reCAPTCHA otra vez | 22-12-2026 | `appcheck.js` | [cloud/appcheck-guardado](../src/js/cloud/appcheck-guardado/README.md) | `14-appcheck` | `appcheck_guardado.py` |
| **La fluidez entre pantallas**: las pestañas cambian al momento, y las páginas entran y se van deslizándose | 22-12-2026 (al máximo, 24-12) | `pantallas.js` | [core/pantallas](../src/js/core/pantallas/README.md) | `15-pantallas` | `pantallas.py` |
| **La ficha de un ejercicio, una sola**: «Cómo se hace» y la ficha, en la misma pantalla. Se abre al tocar su imagen, también en Overview, o desde la Librería | 30-12-2026 | `ficha.js` | [library/ficha](../src/js/library/ficha/README.md) | `25-ficha` | `ficha.py` |
| **Los mapas musculares** (la ficha de un ejercicio, los grupos), con el cuerpo ya dibujado: se ven igual y todo eso se abre antes | 24-12-2026 (solo el pequeño, 30-12) | `mapa.js` | [extras/mapa](../src/js/extras/mapa/README.md) | `18-mapa` | `mapa.py` |
| **El nombre nuevo**, STRATAFIT Training & Nutrition: en los textos legales y donde la app se presenta | 24-12-2026 | `nombre.js` | [system/nombre](../src/js/system/nombre/README.md) | `17-nombre` | `nombre.py` |
| **El estilo Cristal**, como el Liquid Glass del iPhone: el vidrio, solo en la barra de abajo, con una gota que va con el dedo; y sin niveles | 23-12-2026 (sin niveles, 24-12) | `cristal.js` | [profile/cristal](../src/js/profile/cristal/README.md) | `16-cristal` | `cristal.py`, `gota.py` |

Quien abre la dirección ve la app de siempre con lo nuevo y una cinta, «Versión de prueba», sobre la barra de pestañas. Entra con la
**misma cuenta** que en la app publicada, y lo que haga aquí se ve también allí: los datos son los mismos. Lo de la Librería sale con sus
valores; lo que no tiene dato, como 0, que es como la app cuenta siempre lo que falta. En el iPhone, Safari no comparte la sesión con
la app instalada en la pantalla de inicio: hay que entrar otra vez.

## Cómo está hecha

La versión de pruebas es la app de siempre más cuatro cosas, que `build.py --pruebas` junta en una copia (`dist/.stage`):

```mermaid
flowchart LR
  APP["src/js · src/css<br/>la app publicada"] --> ST["dist/.stage<br/>una copia"]
  IN["pruebas/*.js<br/>una entrada por cosa"] --> ST
  MOD["src/js/área/cosa/<br/>el código nuevo"] --> ST
  CSS["src/css/pruebas/*.css<br/>sus estilos, los últimos"] --> ST
  PAR["pruebas/parches/*.json<br/>cambios en módulos de la app"] --> ST
  ST --> OUT["dist/pruebas/<br/>index.html · js/ · sw.js · version.json<br/>img/ · assets/ · media/"]
```

1. **Las entradas** (`pruebas/*.js`). Solo importan el `index.js` de cada cosa. Se cargan al final, justo antes del arranque
   (`core/boot`), así que lo nuevo encuentra la app ya definida. Quitar una cosa empieza por borrar su entrada.
2. **El código nuevo** (`src/js/<área>/<cosa>/`). Son módulos normales, con las mismas [reglas](../docs/tecnica/desarrollo.md#reglas-de-calidad)
   que los demás. Van en `src/js` porque importan cosas de la app y porque ahí se quedarán cuando se publiquen. Siempre que se puede,
   cambian la app con lo que ella ofrece: sustituyen una acción (`A.algo = …`) o se apuntan a un enganche.
3. **Los estilos** (`src/css/pruebas/*.css`), que van detrás de los de la app y por eso mandan.
4. **Los parches**, para lo que no se puede cambiar desde fuera ([abajo](#los-parches)).

Se publica en la misma web que la app. Por eso entra con la misma cuenta, y App Check y la restricción de la clave de Firebase
(`https://victorroma01.github.io/*`) la dejan pasar igual. Su CSP admite además la dirección de Supabase, y no sale en los buscadores
(`noindex`).

Desde el 01-01-2027 sale **en el mismo formato que la app publicada**: el código partido en archivos (`js/`), con lo poco usado aparte, y su
propio service worker, que la abre al momento y también sin conexión. `version.json` lleva su huella: si la página que se abre no es la
última, se cambia sola o, si ya se está usando, lo dice la cinta. Cómo funciona, y cómo se quitaría, en
[system/paquete](../src/js/system/paquete/README.md).

## Los parches

Lo que la versión de pruebas cambia en módulos de la app publicada va en `pruebas/parches/`, un archivo por cosa. `build.py` los aplica a
la copia que compila, en el orden del número de su nombre (uno puede cambiar lo que puso otro anterior). Cada parche dice:

```json
{
  "archivo": "routines/ondemand.js",
  "para": "Entrenos a la carta (17-12): la tarjeta de cada rutina",
  "busca": "el texto del módulo que se cambia: tiene que estar una sola vez",
  "pon": "lo que va en su lugar (un texto o una lista de líneas)"
}
```

- **Si el módulo cambia** y el texto de `busca` ya no está una sola vez, la compilación para y dice qué parche hay que revisar.
- **El código que ponen no importa nada.** Llama a un enganche: algo que el módulo nuevo deja en `globalThis.ffPruebas` (en los parches,
  `ffP`). Si el enganche no está, el parche tiene que dejar la app como estaba: ``${ffP.odHero ? ffP.odHero(d) : html`…lo de antes…`}``.
  Así `tools/check.js` y `tools/types.js`, que no ven los parches, siguen comprobando todo lo demás.
- **Cada enganche lo pone un solo módulo** y lo usa alguien: lo comprueba `tests/enganches.test.mjs`, sin compilar.
- `node tools/parches.js` dice qué módulos cambia cada cosa, y `node tools/parches.js core/util`, qué parches tiene ese módulo. Conviene
  mirarlo antes de tocar uno de la app.
- El de `data/figboxes` (los encuadres de las figuras de los ejercicios nuevos) lo escribe `node tools/pruebas_figuras.js`: no se edita a
  mano.

## Añadir algo, probarlo y llevarlo a la app publicada

1. Crea `src/js/<área>/<cosa>/index.js`, con su cabecera, y su `README.md` (qué se ve, cómo funciona, pruebas, cómo volver atrás y qué
   hacer para llevarlo a la app publicada). Lo que se use poco, en un archivo aparte que se cargue al usarlo
   ([cómo](../src/js/system/paquete/README.md#lo-que-se-carga-al-usarlo)): así no lo lee el móvil cada vez que se abre la app.
2. Crea su entrada, `pruebas/<cosa>.js`, con una sola línea de código: `import '../<área>/<cosa>/index.js';` (`build.py` la pone en
   `js/pruebas/`, y por eso la ruta empieza en `../`).
3. Si hace falta: sus estilos en `src/css/pruebas/<cosa>.css`; sus frases en inglés en `src/js/i18n/en-<cosa>.js`, que se importa desde
   `en-pruebas.js`, y no desde el módulo ([Idiomas](../docs/tecnica/idiomas.md#añadir-o-cambiar-una-frase)); y sus parches en
   `pruebas/parches/NN-<cosa>.json`, con el número siguiente.
4. Escribe `tests/<cosa>.py`: que funciona aquí y que la app publicada sigue igual. Apúntala en `tests/run.sh` y en
   [Pruebas](../docs/tecnica/pruebas.md), y la cosa, en la tabla de arriba y en el `CHANGELOG.md` («Sin publicar»).
5. `npm run format`, `python3 build.py && python3 build.py --pruebas` y `bash tests/run.sh`. Al fusionarse en `main`, GitHub Actions
   la publica en `/pruebas/`.

**Para llevarla a la app publicada**, con la autorización del propietario: lo que dice su README. En general, hacer en cada módulo lo que
dicen sus parches, con `import` en lugar de `ffP`; importar su `index.js` en `src/js/main.js`; pasar sus estilos a `src/css`; borrar su
entrada y su archivo de parches; y pasar su prueba a la parte de la app en `tests/run.sh`.

## Borrar los datos

Desde el 30-12-2026, solo con parches (`22-borrado.json`), sin módulo propio. Es un fallo de antes, que **está también en la app publicada**.

**Qué pasaba.** «Borrar todos los datos», «Retirar el consentimiento» y «Eliminar cuenta» borran primero lo de la nube, en varias escrituras seguidas, y después lo del móvil. Mientras,
la app seguía sincronizando:

- si justo entonces le tocaba subir algo (hasta 30 segundos después de un cambio, al volver la red o al salir de la app), veía que en la nube no había nada y **volvía a subir todos los
  registros**, con el consentimiento ya retirado;
- si la app se cerraba entre lo uno y lo otro, al abrirla hacía lo mismo;
- si en ese momento sincronizaba otro móvil de la cuenta, entre el borrado y la retirada, dejaba en la nube los datos de partida; y si estaba guardando la copia de seguridad semanal, la copia.

Hacía falta que coincidiera en un segundo o dos. Salió porque una de las pruebas del emulador fallaba de vez en cuando.

**Cómo queda:**

- **Primero se para todo** (`holdCloud`): se espera a la sincronización y a la copia que estén en marcha, y no empieza otra hasta que la app se abre de nuevo. Si no se ha podido borrar, siguen.
- **Se borra de una vez** (`eraseDocs`): todos los documentos, el índice y, en la misma escritura, lo que cambia en el perfil: el sexo y la retirada del consentimiento, o el perfil entero. Los demás
  dispositivos ven lo de antes o que ya no hay nada, nunca algo a medias. Se listan los documentos que hay, sin bajarlos, en lugar de fiarse del índice.
- **Lo sincronizado no se olvida** hasta borrar lo del móvil: si la app se cierra a medias, al abrirla ve que ya no está en la nube y acaba de borrarlo.
- **Otro dispositivo** que no encuentra el índice lee el perfil después, siempre, antes de subir nada. Al saber de la retirada borra lo suyo y mira que no haya dejado nada en la nube.

Sin conexión sigue sin borrarse nada, y se dice. `tests/borrado.py` hace coincidir cada cosa a propósito, y falla en la versión de antes; `tests/syncfuzz.py` se pasa también en esta versión.

**Para llevarlo a la app publicada**, con autorización: hacer en `cloud/sync`, `cloud/backup`, `cloud/firestore`, `cloud/erase` y `account/privacy` lo que dicen los parches, poner al día sus cabeceras y
«Borrar», en [backend.md](../docs/tecnica/backend.md#borrar), borrar `22-borrado.json`, pasar `tests/borrado.py` a la parte de la app (sin la palabra) y quitar de `tests/cloud.py` lo que deja quieto al otro móvil.

## Lo que se hace solo con estilos

Cuatro cosas no tienen módulo: se hacen con CSS de la versión de pruebas, sin tocar los módulos de la app.

- **Workout, un día de descanso, sin «+ Convertir en día de entreno»** (`retirado.css`). La tarjeta («Día de descanso», «Completar
  descanso») queda seguida de los atajos. «+ Añadir ejercicio» sigue al editar un día de entreno. Ese botón era la única forma de añadir
  ejercicios a un día vacío desde la pestaña. Desde el 14-12-2026 un día no se queda vacío sin querer: en un programa predefinido no se
  quitan ejercicios, y en uno propio se pregunta antes.
- **Nutrición, la cabecera del día, sin «Día de entreno» / «Día de descanso»** (`retirado.css`). «Mi nutrición» se queda a la derecha. Con
  la plantilla única de Nutrición V5 ([cómo](../src/js/nutrition/v5/README.md#la-plantilla-única)), Nutrición ya no dice el tipo de día por
  ningún lado, aunque por dentro sigue existiendo (`nutrition/templates`, que la app publicada usa).
- **Programas, con las tarjetas más grandes** (`programas.css`): casi 16:9, con más foto y el nombre de 24 px.
- **El entreno en marcha, sin gastar mientras no pasa nada** (`entreno.css`, 24-12-2026): las flechas de la serie en curso se encienden igual que antes,
  pero con la opacidad de una copia, que no obliga a pintar la página en cada fotograma. Lo comprueba `tests/pantallas.py`.

Para llevar `entreno.css` a la app publicada: lo mismo, en `css/81-set-tools`, en lugar de lo que sustituye. Para llevar lo retirado: quitar el botón de `restDayCard` (`workout/day`) y el `.day-type` de `nutritionDayHead`
(`nutrition/home`, con su CSS de `98-nutrition.css` y la prueba de `tests/features.py` que lo mira), y borrar `retirado.css`.

## El rendimiento

Desde el 16-12-2026, medido con `tests/perf.py` y, con la CPU cuatro veces más lenta (como un móvil), pantalla a pantalla
([los números](../docs/tecnica/rendimiento.md#la-versión-de-pruebas-el-16-12-2026)):

- **La página, la mitad.** Las fotos e iconos van en `img/`, al lado de la página, y no dentro. Comprimida, que es lo que se descarga, pasa
  de 2 MB a 0,66; cada foto se descarga al verse y el navegador la guarda.
- **Las fechas** (`core/util`: `04-rendimiento.json`, sin módulo propio). `fmtDate` recuerda el formato de cada objeto de opciones, y la
  primera fecha de la sesión, que carga los datos del idioma, se escribe en un rato libre poco después de arrancar. Con la CPU lenta,
  abrir Dashboard la primera vez baja de 93 a 74 ms.
- **Al abrir la app** (22-12-2026): sin reCAPTCHA si el token de App Check guardado aún vale
  ([cloud/appcheck-guardado](../src/js/cloud/appcheck-guardado/README.md)).
- **Al cambiar de pantalla y en el recorrido** (22-12-2026): se mueven capas ya pintadas en lugar de cada tarjeta, y un paso del recorrido
  tarda la mitad ([core/pantallas](../src/js/core/pantallas/README.md); se mide con `tests/perf_pantallas.py`).
- **Partida en archivos y con su service worker** (01-01-2027, [system/paquete](../src/js/system/paquete/README.md)): se descarga la mitad y se abre de lo
  guardado, también sin conexión. Con la CPU lenta, de 594 a 361 ms. Empezar un entreno pinta la pantalla una vez, y no dos (`workout/session`, en
  `04-rendimiento.json`): las series salen ya con los pesos de la última vez. Y el vídeo de una ficha espera a que la ficha entre
  ([los números](../docs/tecnica/rendimiento.md#la-versión-de-pruebas-partida-en-archivos-el-01-01-2027)).
- **Al máximo** (24-12-2026): medida cada cosa en el simulador del iPhone, las pestañas cambian al momento, al pasar de una página a otra solo se pinta lo
  que cambia, los mapas musculares no se dibujan enteros cada vez, las filas de una ventana no se animan una a una y el entreno en
  marcha no trabaja mientras no pasa nada ([los números](../docs/tecnica/rendimiento.md#la-versión-de-pruebas-al-máximo-el-24-12-2026)).
- **El estilo Cristal** (23-12-2026): solo desenfocan la barra de abajo y, abierto, el menú ☰. Con un aviso, los desenfoques ocupan un 7 % de
  la pantalla, y en la app publicada, un 124 % ([profile/cristal](../src/js/profile/cristal/README.md); se mide con `tests/perf_cristal.py`). La gota
  de la barra solo trabaja mientras se toca.

## Cómo quitarla

1. Antes que nada, publicar en `/pruebas/sw.js` un service worker que se quite a sí mismo, y dejarlo un tiempo
   ([el código](../src/js/system/paquete/README.md#si-algún-día-hay-que-quitarlo)). Sin eso, los móviles que ya la han abierto seguirían
   viendo la copia guardada.
2. Lo que haya pasado a la app publicada o ya no se quiera, cosa por cosa, como dice su README.
3. Borrar esta carpeta, `src/css/pruebas/`, `tools/parches.js`, `tools/pruebas_figuras.js` y `tests/enganches.test.mjs`.
4. En `build.py`, la opción `--pruebas`: su parte de la cabecera, lo que empieza por `PRUEBAS_`, `pruebas_tree`, `pruebas_media`,
   `pruebas_parches`, `pruebas_install`, `pruebas_build`, `anim_media`, `badges_media`, el parámetro `pruebas` de `stage` y el bloque de
   `main`. Los parámetros `connect`, `head` y `t` de `csp_meta`, `page`, `deploy_page` y `service_worker` pueden quedarse.
5. En `tests/run.sh`, las líneas de la versión de pruebas; en `.github/workflows/pruebas.yml`, el paso «Versión de pruebas»; y en
   `docs/tecnica/pruebas.md`, sus filas. Con la siguiente publicación, `/pruebas/` deja de estar en la web.
