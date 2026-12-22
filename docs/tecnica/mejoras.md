# Qué se puede mejorar

Lo que salió en la revisión del 22-12-2026 y sigue como estaba, porque va en módulos de la app publicada, que solo cambia con permiso del
propietario. **Nada de esto es un fallo**: funciona y está probado. Son los sitios donde más cuesta entrar, con lo que haría en cada
uno y las pruebas que dicen si algo se ha roto. Las líneas se contaron ese día.

| Dónde | Qué pasa | Qué haría | Qué lo comprueba |
| --- | --- | --- | --- |
| `profile/analysis` (`analysisPdf`, 186 líneas) y `system/pdf` (`pdfDoc`, 140) | Una sola función dibuja el PDF entero | Una función por bloque de la página: portada, entrenos, peso y alimentación | `followup.py`, `experience.py` |
| `extras/summary` (`summaryImage`, 126 líneas) | Una sola función dibuja la imagen que se comparte al acabar | Una función por zona de la imagen | `english.py` y mirarla: ninguna prueba compara cómo queda |
| `core/persist` (853 líneas) y `cloud/sync` (707) | El guardado y la sincronización: lo más delicado de la app, con funciones de casi 100 líneas (`writeIdb`, `loadSavedState`, `syncRound`) | Sacar a su módulo lo que ya es independiente (leer al arrancar, escribir, dos ventanas a la vez), sin cambiar el orden de nada | `storage.py`, `cloud.py`, `syncfuzz.py` con más semillas |
| `programs/create`, `workout/session` y `extras/wod` (unas 600 líneas cada uno) | Cada uno lleva varias pantallas | Un módulo por pantalla, como en `nutrition/v5` | `programs.py`, `session.py`, `training.py` |
| `core/render` y las pantallas | `R()` importa las pestañas y las pestañas importan `R()`: 62 módulos se necesitan en círculo. No da problemas, porque nada se usa hasta que todo ha cargado, pero no se puede entender uno sin los demás | Que cada pestaña se registre, como hacen las acciones con `A`, `C` y `U`, y que `core/render` no importe ninguna | `tools/check.js` (de paso, que no deje crear círculos nuevos), `smoke.py`, `render.py` |
| `extras/foods-online` y `nutrition/v5/off`; `nutrition/templates` y `nutrition/v5/template` | El buscador de Open Food Facts y la plantilla del día están dos veces: lo de la app publicada y lo de la versión de pruebas | Nada ahora: al publicar Nutrición V5, lo nuevo sustituye a lo de antes ([cómo](../../src/js/nutrition/v5/README.md)) | `nutricion_v5.py`, `v5_plantilla.py` |

## Cómo hacerlo sin riesgo

1. **Un sitio cada vez**, en su rama, sin mezclarlo con cambios que se vean.
2. **La etiqueta `refactor`** en la solicitud de fusión: GitHub compara la app con la anterior (un paseo al azar y capturas de cada pantalla)
   y falla si algo cambia ([Pruebas](pruebas.md#en-github)).
3. **El mismo paseo, aquí**, antes de pedir la fusión:
   `python3 tests/walk.py run ANTERIOR.html NUEVA.html 0,1,2,3 150`. Vale también para dos versiones de pruebas.

Al terminar uno, se quita de esta lista.
