# Registrar cardio, en su página (versión de pruebas)

Solo en la versión de pruebas (<https://victorroma01.github.io/Fitflow/pruebas/>), desde el 30-12-2026. El propietario pidió revisar el apartado, ponerlo a la altura del resto de la
app y poder apuntar también las horas. La app publicada no cambia: sigue con su hoja, en minutos y segundos.

## Qué se ve

**Workout → Registrar cardio** abre una página, como el temporizador WOD o el entreno rápido:

- **La actividad**, con su icono: carrera, caminata, bici, remo, natación, elíptica, escaleras (nueva) y otro. Sale puesta la de la última vez.
- **El tiempo**, en grande: horas, minutos y segundos. Al tocar un campo se marca lo que hay, para escribir encima. Si se escriben 90 minutos, al salir pasan a ser 1 h 30 min.
- **La distancia**, si la hay: en kilómetros o, en natación y remo, en metros, que es como se dice en ellos. Al cambiar de actividad, lo escrito pasa a su unidad.
- **El ritmo o la velocidad**, que sale al escribir: por kilómetro a pie (y los km/h, que es lo que dice una cinta), por 100 m nadando, por 500 m en remo y en km/h en lo demás.
- **El día**: hoy, ayer u otro, que abre el calendario del móvil.
- **Las últimas sesiones**, tres. Al tocar una se rellena igual, para quien hace lo mismo cada semana: solo queda darle a «Guardar».

Hace falta al menos un minuto. Si algo no vale, se dice y se va a su campo.

En **Registros**, una sesión sin distancia dice «2 h 30 min» en lugar de «150 min», y las de natación y remo, los metros: 750 m salían como «0.8 km».

## Lo que se guarda

Lo de siempre, en `S.logs` (`k: 'c'`): el día, el nombre, los minutos y `c: { t, km, sec }`. La distancia va en kilómetros, también la que se escribe en metros, así que el Dashboard, los
logros, el análisis mensual y el CSV la suman igual. La app publicada lo lee sin cambios. Las escaleras (`t: 'stair'`), que no conoce, las enseña con su nombre, y en el CSV, como «Otro».

## Cómo funciona por dentro

| Archivo | Qué |
| --- | --- |
| `actividades.js` | Las ocho actividades: su clave, su nombre, su icono (dibujado aquí, con el trazo de los de la app) y si se mide en metros. |
| `index.js` | La página (`cardioPage`), lo que se está escribiendo (`cardioNow`) y guardarlo (`A.cdSave`). También, cuánto fue una sesión, para Registros (`cardioAmount`). |
| `src/css/pruebas/cardio.css` | Su aspecto. |
| `src/js/i18n/en-cardio.js` | El inglés. |
| `pruebas/cardio.js` | La entrada de la versión de pruebas. |

Los parches (`pruebas/parches/23-cardio.json`):

- `extras/cardio`: `A.openCardio` abre la página en lugar de la hoja; y «Escaleras», en la lista de actividades, para el CSV;
- `dashboard/history`: lo que va a la derecha de una sesión en Registros.

El ritmo lo calcula la función de siempre (`cardioPace`, en `extras/cardio`): lo que se ve al escribir es lo que se guarda.

## Pruebas

`tests/cardio.py`, con toques y teclado de verdad: el tiempo y cómo se reparte, el ritmo de cada actividad contra su cuenta, las unidades, el día, lo que se guarda campo a campo, Registros y
el Dashboard, las últimas sesiones, la app publicada con lo guardado aquí, a 320 px y en inglés. Las capturas, los tamaños y el contraste, con las demás pantallas (`tests/shots.py`).

Lo que solo hace el sistema se vio el 30-12-2026 en un iPhone (iOS 26.2) y en dos Android (14 y 16) simulados, con toques de verdad:

- al tocar un campo se abre el teclado de números y lo que había sale marcado: se escribe encima. En Android, sin su menú de copiar y pegar;
- en Android, «siguiente» lleva de un campo a otro y «listo» cierra el teclado; vale la coma; y «atrás» cierra el teclado, luego el calendario y luego la página;
- «Otro día» abre el calendario del móvil, con la fecha a la vista.

En un teléfono de verdad, falta.

## Cómo volver atrás

Borrar esta carpeta, `pruebas/cardio.js`, `pruebas/parches/23-cardio.json`, `src/css/pruebas/cardio.css`, `src/js/i18n/en-cardio.js` y `tests/cardio.py`, con su línea en `tests/run.sh`. Lo ya guardado
sigue valiendo.

## Para llevarlo a la app publicada

Con autorización: que `A.openCardio` abra esta página y borrar de `extras/cardio` su hoja (de `cardioState` a `A.cardioSave`), que ya no la usa nadie; «Escaleras», en `CARDIO_TYPES`; lo de Registros, en
`dashboard/history`; el estilo, a `src/css`; y poner al día [el cardio](../../../../docs/funcional/entrenamiento.md) en la documentación y las pruebas de la hoja (`tests/english.py`).
