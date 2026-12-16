# Mover arrastrando (versión de pruebas)

Solo en la versión de pruebas (<https://victorroma01.github.io/Fitflow/pruebas/>), desde el 16-12-2026. Lo pidió el
propietario: los días de un programa y los ejercicios de un día se mueven **manteniéndolos pulsados y arrastrándolos**, no con
flechas, también en los entrenos predefinidos, con tres rayas horizontales a la derecha de cada tarjeta, y sin que haga falta
pulsar justo en ellas. En el Híbrido ondulante, el EMOM y el AMRAP no se mueven: van siempre al final. La app publicada no
cambia hasta que lo autorice.

## Qué hace

- **Dónde.** En las tres listas que antes tenían flechas o no se podían ordenar:
  - «Ordenar esta semana», en un programa predefinido (`programs/fijos/orden.js`). Un día ya hecho no se mueve: no tiene las
    tres rayas, dice «Hecho ✓» y ningún otro ocupa su sitio.
  - Los días de un programa propio: la propuesta guiada, la hecha con mis workouts y «Ordenar semana» (`programs/create`, con
    los parches). Los días y los descansos se mueven igual.
  - Overview, al pulsar «Editar» (`workout/overview`, con los parches): cada ejercicio lleva sus tres rayas a la derecha. Se
    mueve el bloque entero (serie A, B…): una superserie o una serie gigante va con todos sus ejercicios. Vale en un programa
    propio y en uno predefinido, cuyo día por lo demás solo cambia unos ejercicios por otros (`programs/fijos`). Lo movido se
    guarda como lo demás de editar: «Listo» pregunta si guardar los cambios o descartarlos.
- **El gesto.**
  - Con el dedo: se mantiene pulsada la tarjeta en cualquier parte (350 ms) y se arrastra. Si antes de eso el dedo se mueve más
    de 8 px, es desplazar la página y no se levanta nada. Sobre las tres rayas se levanta al momento.
  - Levantada, la tarjeta sigue al dedo, algo más grande y con sombra. Las demás se deslizan a su sitio nuevo. La página no se
    desplaza con el dedo: se desplaza sola cerca del borde de arriba o de abajo. Al levantarse, el móvil vibra un poco, si
    puede y si la vibración está activada en Ajustes (en el iPhone, la web no puede).
  - Al soltar, la tarjeta se queda en su sitio y el orden se guarda. El toque que suelta no pulsa nada: soltar sobre «Cambiar»
    no lo abre. Un toque normal sí lo pulsa, como siempre.
  - Deslizar para volver (`core/swipe`) no se queda con un dedo que ha levantado una tarjeta (con su parche): mover la tarjeta
    hacia un lado no cierra la página.
  - Con el ratón, igual. Con el teclado, en las tres rayas (un botón con nombre: «Mover Día 2 · Pecho», «Mover Sentadilla»),
    las flechas arriba y abajo la mueven un sitio, saltando lo que no se mueve, y el foco sigue en ella.
- **El Híbrido ondulante.** Su final, el EMOM o el AMRAP de cada día (`programs/ondulante/finales`, `finishOf`), no tiene las
  tres rayas, no se levanta y nada pasa por debajo de él: va siempre el último. Al editar, su tarjeta lo dice: «Va siempre al
  final del entreno: no se mueve.». Y la portada del programa es la foto de box jumps (CrossFit), en lugar de la ilustración.
- **Los textos.** Donde se explicaba con flechas, ahora: «Mantén pulsado un día o un descanso y arrástralo para moverlo.» (la
  propuesta guiada, «Ordenar semana» y «Ordenar esta semana»), «Alterno grupos musculares para que descanses cada zona. Mantén
  pulsado un día y arrástralo para cambiar el orden.» (la hecha con mis workouts) y, en Overview de un programa propio con más
  de un bloque, «Mantén pulsado un ejercicio y arrástralo para cambiar el orden.». En un predefinido lo dice su nota
  (`programs/fijos`, `fixedNote`), y su aviso es ahora «En los programas predefinidos solo se cambian unos ejercicios por otros,
  su orden y el de los días de esta semana».

## Cómo funciona por dentro

Una lista son las tarjetas con el mismo `data-drag` (el nombre de la acción que la reordena, en el registro `A`) y su `data-i`
(su sitio, de 0 en adelante). Una tarjeta con `data-drag-fixed` no se mueve ni deja que otra ocupe su sitio. Al soltar, el
motor llama a `A[data-drag](orden)`, con `orden[k]` = el `data-i` de la tarjeta que queda en el sitio `k`. La acción comprueba
el orden (`validOrder`: una permutación, y lo fijo en su sitio), cambia los datos y repinta; si no vale, repinta sin cambiar
nada.

- `weekOrderMove` (`programs/fijos/orden.js`): `o[j] = o[orden[j]]`, en el orden que se está montando.
- `createDayMove` (`programs/create`, en su parche): los días del borrador, en su orden nuevo.
- `overviewMove` (`index.js`): los bloques del día, en su orden nuevo, con `reblock`: si dos bloques con la misma marca de
  bloque (`b`) quedan seguidos, el segundo pasa a tener una suya, para que no se junten en uno.

El motor (`arrastre.js`) escucha una sola vez en el documento (`touchstart`, que es pasivo; `touchmove`, que no lo es, para
que la página no se desplace mientras hay una tarjeta levantada; el ratón; `click`, en la fase de captura, para el toque que
suelta; y el teclado en las tres rayas). Sigue al dedo en cada fotograma (`requestAnimationFrame`): busca el sitio de la tarjeta
por los centros de las demás, medidos donde están en la página (`offsetTop`) y no donde se ven mientras se deslizan, para que no
vaya y venga, y las recoloca en el DOM con las fijas en su sitio. Las que cambian de sitio salen de donde se veían y se deslizan
al nuevo (`.drag-slide`, 160 ms; sin animación con «Reducir animaciones»). Mientras, `<html>` lleva la clase `dragging`: sin el
desplazamiento suave de la app, que haría saltar el desplazamiento automático, y con la mano que agarra del ratón.

La tarjeta levantada (`.drag-lifted`) es opaca y sin desenfoque de fondo con cualquier tema (en el iPhone, mover una capa con
desenfoque la deja en negro a ratos, I-20). Su margen de color es una sombra, así que no mueve nada. Lo que se mantiene pulsado
no selecciona texto ni abre el menú de la imagen.

## Dónde está

| Archivo | Qué |
| --- | --- |
| `arrastre.js` | El motor: el gesto, el teclado, `validOrder` y las tres rayas (`dragHandle`). |
| `index.js` | Overview (`dragBlock`, `exerciseHandle`, `editHint`, `overviewMove`), los textos de `programs/create` (`daysHint`) y `globalThis.ffPruebas`. |
| `src/css/pruebas/arrastrar.css` | Las tres rayas, la tarjeta levantada y las que se deslizan. |
| `src/js/i18n/en-arrastrar.js` | El inglés. |
| `pruebas/programas.js` | Lo carga en la versión de pruebas, con los programas fijos. |
| `pruebas/parches.json` | Los cambios en módulos de la app publicada (abajo). |

`programs/fijos/orden.js` usa el motor directamente («Ordenar esta semana» solo existe en la versión de pruebas), y
`programs/ondulante/tarjeta.js` dice, al editar, que su final no se mueve. Los diez parches
([pruebas/README.md](../../../../pruebas/README.md#los-parches)) cambian tres módulos en la copia que compila la versión de
pruebas, y llaman a lo que `index.js` deja en `globalThis.ffPruebas`:

- `programs/create`: cada día es una tarjeta que se arrastra; sus tres rayas en lugar de las flechas; `createDayMove` en lugar de
  `createDayUp` y `createDayDown`; y los tres textos (`daysHint`);
- `workout/overview`: al editar, las tres rayas de cada ejercicio (`exerciseHandle`), cada bloque como tarjeta (`dragBlock`) y
  el texto de un programa propio (`editHint`);
- `core/swipe`: deslizar para volver deja el dedo que ha levantado una tarjeta.

`tools/check.js` cuenta `data-drag` como `data-a`: avisa si una lista nombra una acción que no existe y no da por muerta una
acción que solo nombra una lista.

## Pruebas

`tests/arrastrar.py`, con el gesto de verdad (los eventos táctiles de Chrome, el ratón y el teclado): la app publicada, igual
(con sus flechas); «Ordenar esta semana» (con el dedo, desde las tres rayas, un desplazamiento que no levanta nada, un día
hecho, el teclado y el ratón); Overview (cualquier parte de la tarjeta, el toque que suelta, deslizar para volver, «Listo», una
superserie, dos bloques con la misma marca); los tres sitios de un programa propio; el Híbrido ondulante (la portada y el
final, que no se mueve); y el inglés. `tests/programas_fijos.py` mueve los días y los ejercicios con sus acciones.

## Para llevarlo a la app publicada

Con autorización: pasar `arrastre.js` a `core` (o a `programs/create`), hacer en sus módulos lo que hacen los parches, con
import en vez de `globalThis.ffPruebas`, y quitar las flechas (`.create-move`, `createDayUp`, `createDayDown`). Después, borrar
esta carpeta, su parte de `pruebas/parches.json`, `src/css/pruebas/arrastrar.css` y `src/js/i18n/en-arrastrar.js`, y pasar la
prueba a la batería de la app.
