# Abrir siempre en Workout (versión de pruebas)

Solo en la versión de pruebas (<https://victorroma01.github.io/Fitflow/pruebas/>), desde el 17-12-2026. El propietario pidió
quitar «Al abrir la app» de Ajustes: la app se abre siempre en Workout. La app publicada no cambia.

## Qué se ve

- **Al abrir la app cuando estaba cerrada**, siempre Workout. Da igual la pestaña que se usó la última vez y la que se eligió en
  «Al abrir la app» de la app publicada.
- **Al volver a la app sin haberla cerrado** (desde otra app o con el móvil bloqueado), sigue donde estaba. El móvil puede
  cerrar una app que lleva tiempo en segundo plano: entonces, al volver, se abre de nuevo en Workout.
- **Los accesos directos del icono** (Entreno, Comida y Peso, manteniendo pulsado el icono) siguen llevando a lo suyo.
- **Ajustes** ya no tiene «Al abrir la app». Estilo (antes, Tema y estilo), Color de acento e Idiomas siguen.

## Lo guardado no cambia

La pestaña que se eligió en la app publicada (`S.startTab`) se queda guardada como estaba, en el móvil y en la nube. La
versión de pruebas no la usa ni la cambia, y la app publicada la sigue usando.

## Cómo funciona por dentro

| Archivo | Qué |
| --- | --- |
| `index.js` | Deja `openTab` en `globalThis.ffPruebas`: la pestaña con la que se abre la app, Workout (la primera de la barra). |
| `pruebas/inicio.js` | La entrada de la versión de pruebas. |

Los parches de `pruebas/parches.json` (tres):

- `core/tabbar` (dos): al arrancar, `applyStartTab` pone la pestaña de `openTab` en lugar de la elegida en Ajustes. Lo que
  hacen después los accesos directos del icono (`system/phone`, `launchAction`) no cambia.
- `profile/settings` (uno): la lista de Ajustes, sin la fila «Al abrir la app». Su página (`inicio`) se queda, pero nada lleva a
  ella.

## Pruebas

`tests/inicio.py`, en el navegador:

- la app publicada, igual: se abre en la pestaña elegida y Ajustes tiene «Al abrir la app»;
- la versión de pruebas se abre en Workout, con una pestaña elegida y sin ella, y lo elegido se queda guardado;
- Ajustes, sin la fila;
- al volver sin cerrarla, sigue donde estaba;
- con el acceso directo «Comida», en Nutrición.

## Cómo volver atrás

Borrar esta carpeta, `pruebas/inicio.js` y los tres parches de `pruebas/parches.json` (los de «abrir siempre en Workout»). Lo
guardado no ha cambiado: cada uno vuelve a abrir la app en la pestaña que eligió.

## Para llevarlo a la app publicada

Con autorización: en `core/tabbar`, que `applyStartTab` ponga siempre Workout (`S.tab = 0`) y quitar `START_TABS`,
`startTabName`, `startTabCard` y `A.setStartTab`; en `profile/settings`, la fila y la página `inicio`. `S.startTab` puede
quedarse guardado o quitarse con una reparación (`core/repair`, que ya lo comprueba).
