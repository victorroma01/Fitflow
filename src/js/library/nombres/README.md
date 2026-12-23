# Los nombres de los lotes (versión de pruebas)

Solo en la versión de pruebas (<https://victorroma01.github.io/Fitflow/pruebas/>), desde el 16-12-2026. Con las animaciones
de los lotes 01 a 10 ([extras/animaciones](../../extras/animaciones/README.md)), el propietario pidió:

- que L08-04 («Cruce de poleas alto») fuera con el cruce de poleas de la librería, y que este se llamara «Cruce de poleas alto»;
- que L08-02 («Cruce de poleas») fuera un ejercicio nuevo de la librería, «Cruce de poleas», con su explicación y todo lo demás,
  como el resto;
- y que los demás ejercicios que se vincularon a mano (los que en la librería tenían otro nombre) se llamaran como en su lote.

La app publicada no cambia.

## Qué se ve

| Ficha | Ejercicio (su nombre de siempre) | Cómo se ve | En inglés |
| --- | --- | --- | --- |
| L01-02 | Flexiones con manos elevadas | Flexiones inclinadas | Incline push-ups |
| L01-03 | Flexiones con pies elevados | Flexiones declinadas | Decline push-ups |
| L01-04 | Press banca | Press banca con barra | Barbell bench press |
| L01-05 | Press inclinado barra | Press inclinado con barra | Incline barbell press |
| L01-06 | Press banca mancuernas | Press banca con mancuernas | Dumbbell bench press |
| L01-07 | Press inclinado mancuernas | Press inclinado con mancuernas | Incline dumbbell press |
| L01-08 | Aperturas mancuernas | Aperturas con mancuernas | Dumbbell flyes |
| L02-04 | Remo mancuerna | Remo con mancuerna | Dumbbell row |
| L08-02 | Cruce de poleas medio (nuevo) | Cruce de poleas | Cable crossover |
| L08-04 | Cruce de poleas | Cruce de poleas alto | High cable crossover |
| L09-01 | Fondos | Fondos en paralelas inclinado adelante | Forward-leaning parallel bar dips |

- **En toda la app** se ven con el nombre de su lote: en la librería, el buscador, el día, el entreno, la ficha, «Cómo se
  hace», los programas, el historial y lo demás. También en lo que se exporta a CSV, que lleva los nombres como se ven (en inglés,
  los suyos).
- **Se encuentran al buscarlos** por el nombre de su lote y también por el de siempre.
- **El cruce de poleas nuevo** es el de las poleas a la altura de los hombros: los brazos abiertos en cruz se cierran hasta
  juntar las manos delante del pecho. Está en Pecho, «Aperturas y cruces», entre las aperturas en polea y el cruce de poleas
  alto, con polea, el pectoral mayor como principal y el deltoides anterior y el bíceps como secundarios. Tiene su animación
  (L08-02), su consejo y cómo se hace (en español y en inglés) y la figura 3D de las aperturas en polea, el mismo movimiento,
  para donde no hay animación.
- **El cruce de poleas de siempre**, el de las poleas altas, sigue con su consejo y cómo se hace, que ya hablaban de las poleas
  altas, y ahora con la animación de L08-04.

- **El remo con mancuerna se cuenta como se ve.** Su animación (L02-04, corregida el 23-12-2026) lo enseña de pie, con los dos
  pies en el suelo y la mano libre en lo alto del respaldo del banco, a 45°. La librería cuenta otra variante, con la rodilla
  en un banco plano, que es la de la figura de la app publicada. Aquí, su consejo y cómo se hace son los de la suya
  (`LOT_HOWTO`): el texto es el de la entrega del propietario. El ejercicio es el mismo, con su nombre, sus músculos y su
  historial.

## Por qué no cambia el nombre de siempre

En StrataFit, el nombre de un ejercicio es lo que lo identifica: en el plan, el historial, los récords, las rutinas propias, los
programas y la nube. Si cambiara, el historial de «Press banca» se quedaría con un nombre que ya no está en la librería, y la
app publicada, que comparte la cuenta, no lo reconocería. Por eso solo cambia **cómo se ve**:

- Lo guardado no cambia. El press banca se sigue guardando como «Press banca», con sus récords y sus cargas propuestas, y la
  app publicada lo sigue viendo así.
- El cruce de poleas de siempre sigue siendo «Cruce de poleas». Lo que se guardó con él (que eran las poleas altas, como decía
  su explicación) sigue con él, ahora con el nombre «Cruce de poleas alto». Los programas que lo llevan, igual.
- El nuevo se guarda como «Cruce de poleas medio». En la app publicada, que no lo tiene, un entreno hecho con él se ve con ese
  nombre, que dice lo que es.

## Cómo funciona por dentro

| Archivo | Qué |
| --- | --- |
| `datos.js` | Solo datos: `LOT_NAMES` (nombre de siempre → el de su lote), `LOT_EXERCISES` (el ejercicio nuevo: sus datos, su figura, otros nombres para buscarlo, su consejo y cómo se hace) y `LOT_HOWTO` (el consejo y cómo se hace de los que se cuentan como en su animación). Los leen también `tools/animaciones.py` y `tools/pruebas_figuras.js`. |
| `index.js` | Añade el nuevo a la librería al cargar (`EXERCISES`, `EX_ALIASES` y `FIG_POSES`), los nombres de los lotes a lo que se busca (`EX_ALIASES`), y deja en `globalThis.ffPruebas` `exShown` y `lotExInfo` (el consejo y cómo se hace del nuevo y de los de `LOT_HOWTO`). |
| `src/js/i18n/en-nombres.js` | El inglés del nuevo (su nombre, su consejo y cómo se hace) y de los nombres de los lotes. |
| `pruebas/nombres.js` | La entrada de la versión de pruebas. |

**Cómo se ve.** Es lo mismo que en inglés traduce los nombres de los ejercicios ([core/i18n](../../core/i18n.js)): lo que se
pinta donde se lee texto pasa por `tr`. En español, `tr` no hacía nada; con los parches, pregunta a `exShown` cómo se ve. Así
cambia el nombre de los once allí donde se enseña y nada más:

- `core/i18n` (cuatro parches): `tr` en español pregunta a `exShown`; `say` en español pasa sus valores por `tr`; y
  `shownHoles` dice, una vez por plantilla, qué valores van donde se lee texto.
- `core/html` (tres parches): en español, esos valores de una plantilla pasan por `tr`, como en inglés; también los de
  `raw()`. Lo que va en un `value`, un `data-…` o una clase no cambia: ahí van las claves con las que trabaja la app.
- `i18n/en-library` (cinco parches): en inglés, el nombre de siempre de cinco de ellos dice lo mismo que el de su lote
  («Bench press» → «Barbell bench press»…); los otros seis ya lo decían.
- `library/howto` (uno): el consejo y cómo se hace del nuevo y de los de `LOT_HOWTO` (`lotExInfo`), detrás de los del Híbrido
  ondulante y en lugar de los de la librería.

**Un nombre que es de dos.** «Cruce de poleas» es el nombre de siempre del de las poleas altas y el que se ve del nuevo. Para que
el del nuevo no se convierta en «Cruce de poleas alto» si algo lo vuelve a pasar por `tr`, lleva un espacio duro antes de
«poleas»: se ve igual. Lo hace `index.js` con cualquier nombre de un lote que sea también el de siempre de otro.

**La figura y los encuadres.** La figura del nuevo es la de las aperturas en polea (`cross mid cable`). Sus encuadres van en el
parche de `data/figboxes`, que calcula `tools/pruebas_figuras.js`, junto con los del Híbrido ondulante.

**Las animaciones.** L08-02 pasó del de siempre al nuevo con `tools/animaciones.py --revincular`, con los mismos archivos, y
L08-04 se vinculó al de siempre con `--anadir`.

## Pruebas

- `tests/nombres.test.mjs`, sin navegador:
  - los once vinculados a mano se ven con el nombre de su lote, y solo esos;
  - ninguno de esos nombres es el de siempre de otro, salvo «Cruce de poleas», con su espacio duro;
  - se encuentran por el nombre de su lote;
  - en inglés, el de siempre dice lo mismo que el de su lote;
  - el nuevo, con sus datos, su sitio en la lista, su figura, su consejo y cómo se hace (que no se parecen a los de ningún
    otro) y su inglés;
  - la app publicada no lleva nada.
- `tests/nombres.py`, en el navegador:
  - la app publicada, igual;
  - las 11 fichas con el nombre de su lote y su animación, y su `data-n`, el de siempre;
  - el buscador, por el nombre del lote y por el de siempre;
  - la lista de Pecho, con los cruces en su sitio;
  - los dos cruces de poleas, con su animación y su explicación;
  - el día, la sesión y la ficha con un historial guardado con el nombre de siempre, que no cambia;
  - en inglés, sin frases sin traducir.
- `tests/animaciones.test.mjs` y `tests/animaciones.py` cuentan las 101 vinculadas y los 300 archivos.

## Cómo volver atrás

- **En la versión de pruebas.** Revertir la fusión de esta solicitud y dejar que GitHub la publique.
- **Quitar solo los nombres.** Borrar `LOT_NAMES` (o dejarlo vacío): los ejercicios se ven con su nombre de siempre. Quitar los
  parches de `core/i18n`, `core/html` e `i18n/en-library` deja todo como en la app publicada.
- **Quitar el cruce de poleas nuevo.** Quitarlo de `LOT_EXERCISES` y de `LOT_NAMES`, volver a vincular L08-02 con el de siempre
  o dejarla sin vincular, y volver a calcular los encuadres (`node tools/pruebas_figuras.js`). Un entreno ya hecho con él
  seguiría con su nombre, «Cruce de poleas medio».
- **Los datos de los usuarios no cambian en ningún caso.**

## Para llevarlo a la app publicada

Con autorización:

1. El nuevo, a `data/library` (con su línea en `data/exinfo` y en `i18n/en-exinfo`, su figura en `data/figposes` y sus
   encuadres con `tools/figboxes.js`).
2. Los nombres: decidir entre seguir con «cómo se ve» (llevar `exShown` y los parches de `core/i18n` y `core/html` a su sitio)
   o cambiar el nombre de siempre de los once. Esto último exige pasar lo guardado de cada cuenta al nombre nuevo (historial,
   récords, rutinas y planes, en el móvil y en la nube), como se hizo con los retirados (`data/aliases`, `EX_RETIRED`).
3. En inglés, los cinco nombres de `i18n/en-library`.
