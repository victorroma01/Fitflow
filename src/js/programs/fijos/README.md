# Programas fijos (versión de pruebas)

Solo en la versión de pruebas (<https://victorroma01.github.io/Fitflow/pruebas/>), desde el 14-12-2026. Lo decidió el
propietario (la decisión 29 del informe), a raíz de un día que se quedaba sin ejercicios al editarlo y sin forma de volver a
llenarlo desde Workout. La app publicada no cambia hasta que lo autorice.

## Qué hace

- **Un programa predefinido no se modifica.** Solo se cambia un ejercicio por otro: «Cambiar» en Overview, el Swap del
  entreno y «Rotar ejercicios». Y se puede cambiar el orden de los ejercicios de un día y el de los días de la semana en curso
  ([más abajo](#el-orden-de-la-semana)), arrastrándolos (desde el 16-12-2026: [programs/arrastrar](../arrastrar/README.md)).
  - En Overview, al editar, de cada ejercicio solo quedan «Cambiar» y sus tres rayas para moverlo. No hay «+ Añadir ejercicio»,
    el nombre del día no se edita y arriba se explica qué se puede cambiar.
  - En la Librería de ejercicios no sale «+ Al día».
  - Lo que cambiaría el plan no hace nada y lo dice («En los programas predefinidos solo se cambian unos ejercicios por otros,
    su orden y el de los días de esta semana»): quitar ejercicios, series, superseries, el rango, el nombre, añadir ejercicios
    y editar la semana.
  - Durante el entreno, el tempo y el descanso de cada ejercicio se siguen eligiendo, como hasta ahora. Se quedan en el plan.
  - Un plan predefinido que ya se hubiera cambiado antes se queda como está: no se restaura nada.
  - Mientras dura un entreno de un día suelto (a la carta, rápido o un workout propio: `S.planBackup`), lo que se cambie se
    pierde al acabar, como siempre. Ahí no se bloquea nada.
- **En un programa propio** se edita todo, como hasta ahora. Quitar el último ejercicio de un día lo deja de descanso, así que
  antes se pregunta: «¿Pasar a día de descanso?», con Cancelar y Quitar. Quitado, se puede deshacer, como cualquier ejercicio.

## El orden de la semana

Con un programa predefinido, el menú de Workout tiene «Ordenar esta semana», entre «Rotar ejercicios» y «Reiniciar semana».

- La hoja enseña los siete días de la semana que se está viendo. Cada uno se mantiene pulsado y se arrastra a otro sitio
  ([programs/arrastrar](../arrastrar/README.md); hasta el 16-12-2026, con flechas). Un día ya hecho no se mueve, dice
  «Hecho ✓» y ningún otro ocupa su sitio. «Volver al orden del programa» lo deshace sin mover los días hechos. «Guardar orden»
  lo aplica, con «Deshacer».
- Vale solo para esa semana. La siguiente, otro nivel u otro programa vuelven al orden de siempre. Cambiar de programa o de
  nivel lo borra.
- Con un entreno en curso, o uno a medias por reanudar, no se abre.
- Se guarda con la cuenta, en `S.weekOrder = { k, w, o }`: `k`, el programa y su nivel («0:int»); `w`, la semana; `o`, los
  siete días, donde `o[j]` es el día de la semana, en el orden del programa, cuyo entreno toca el día `j`. Hay uno como mucho.
  La app publicada no lo conoce: lo conserva sin usarlo y enseña el orden de siempre.
- Lo aplica `planIndex` (`workout/week`), con su parche: todo lo que reparte la semana pasa por ahí (los botones de los días,
  el día elegido, la barra de la semana, el paso al día siguiente y el tipo de día de Nutrición). En un ciclo (Push Pull Leg, de
  10 días; Full Body, de 6) cambia el orden de los días de esa semana, no el del ciclo.

## Dónde está

| Archivo | Qué |
| --- | --- |
| `orden.js` | Si el plan es predefinido (`fixedPlan`), el orden de la semana (`weekSlot`, la hoja, que usa el motor de `programs/arrastrar`, y sus acciones) y la entrada del menú. |
| `index.js` | Lo que no se puede hacer en un predefinido, el aviso de un programa propio, lo que se ve en Overview y la Librería, y `globalThis.ffPruebas`. |
| `pruebas/programas.js` | Lo carga en la versión de pruebas. |
| `pruebas/parches/01-fijos.json` | Los cambios en módulos de la app publicada (abajo). |
| `src/js/i18n/en-programas-fijos.js` | El inglés. |

Los parches ([pruebas/README.md](../../../../pruebas/README.md#los-parches)) cambian cuatro módulos en la copia que compila
la versión de pruebas, y llaman a lo que `index.js` deja en `globalThis.ffPruebas`:

- `workout/week`: `planIndex` aplica el orden de la semana (`weekSlot`);
- `workout/overview`: al editar un predefinido, `swapOnly`, sin «+ Añadir ejercicio», el nombre sin campo y `fixedNote`;
- `library/browse`: «+ Al día», solo si el plan se puede cambiar (`addButton`);
- `core/ui`: la entrada del menú (`menuItems`).

## Pruebas

`tests/programas_fijos.py`: la app publicada, igual; un predefinido, fijo (salvo el orden de sus ejercicios); el orden de la
semana, también en un ciclo, al volver a abrir la app y con días hechos; el aviso de un programa propio; y el inglés.
`tests/arrastrar.py` hace el gesto de arrastrar de verdad. `tests/v5_fluidez.py` edita la semana con un programa propio.

## Para llevarlo a la app publicada

Con autorización: hacer en sus módulos lo que hacen los parches, con import en vez de `globalThis.ffPruebas`, y pasar aquí lo
de `index.js` a `workout/day`, `workout/overview` y `library/picker`. Después, borrar esta carpeta, `pruebas/programas.js`,
`pruebas/parches/01-fijos.json` y `src/js/i18n/en-programas-fijos.js`, y pasar la prueba a la batería de la app.
