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
  - Con el dedo: se mantiene pulsada la tarjeta en cualquier parte (300 ms) y se arrastra. Mientras se mantiene, se hunde un
    poco, para que se vea que va a pasar algo. Si antes de eso el dedo se mueve más de 8 px, es desplazar la página y no se
    levanta nada. Sobre las tres rayas se levanta al momento.
  - Al levantarse, crece poco a poco y se le ponen su color y su sombra; sigue al dedo sin retraso. Las demás le dejan el sitio
    cuando las cubre hasta la mitad y se apartan deslizándose (220 ms, con la curva de iOS). La página no se desplaza con el
    dedo: cuando el dedo lleva la tarjeta cerca del borde de arriba o de abajo, se desplaza sola, más deprisa cuanto más cerca
    (si se levanta ya junto al borde, no se desplaza hasta que el dedo se mueve). Al levantarse, el móvil vibra un poco, y da
    un toque muy corto cada vez que la tarjeta pasa a otro sitio, si puede y si la vibración está activada en Ajustes (en el
    iPhone, la web no puede).
  - Al soltar, la tarjeta se posa deslizándose en su sitio, y el orden se guarda. Nada salta ni parpadea: ni las tarjetas ni la
    página se mueven al quedar en su orden nuevo. El toque que suelta no pulsa nada: soltar sobre «Cambiar» no lo abre. Un
    toque normal sí lo pulsa, como siempre.
  - Con «Reducir animaciones» (en Ajustes o en el sistema), todo pasa igual pero sin deslizarse: al soltar, la tarjeta queda en
    su sitio al momento.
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

El motor (`arrastre.js`) escucha una sola vez en el documento (el dedo; el ratón; `click`, en la fase de captura, para el toque que
suelta; y el teclado en las tres rayas). Con el dedo es todo pasivo, menos una cosa: el `touchmove` que impide que la página se desplace
mientras hay una tarjeta levantada. Donde hay uno así, el navegador espera a la app cada vez que se empieza a desplazar algo, así que va solo en las
listas que se pueden ordenar (`holdLists`, al pintar cada una) y no en el documento, donde frenaba todas las páginas (hasta el 25-12-2026).

**Mientras se arrastra, nada cambia de sitio en la página** (rehecho el 16-12-2026, para que vaya más fluido). Las tarjetas de
la lista han de estar en el mismo contenedor. Al levantar una, se mide una sola vez dónde está cada una dentro de su contenedor,
su alto y el hueco entre ellas. Después, en cada fotograma (`requestAnimationFrame`) solo se mira dónde está el contenedor en la
pantalla (`origin`: su borde, menos lo que lleve desplazado si es él el que se desplaza), y todo se mueve con `translate`, que el
navegador mueve sin recolocar nada:

- La levantada va donde está el dedo, menos por dónde se agarró.
- Su sitio: le quita el sitio a la de al lado cuando su borde pasa el centro de esa (el de abajo al bajar, el de arriba al
  subir), más 6 px para que no tiemble en la frontera, y puede pasar varias en un fotograma. Las fijas se quedan en su sitio y
  se pasa por encima de ellas.
- `layout` calcula dónde va cada una con el orden nuevo (cada una a continuación de la anterior, con el hueco que había en ese
  sitio) y desplaza las demás hasta allí (`.drag-shift`: se deslizan en 220 ms con `cubic-bezier(.2,.8,.2,1)`; si cambian de
  destino a medio camino, siguen desde donde van).
- Cerca del borde (80 px) de lo que se desplaza (la primera zona con más contenido que alto o la página, nada en una capa fija
  que cabe entera), se desplaza según el tiempo pasado (hasta 1,1 px por ms, más cuanto más cerca, igual a 60 que a 120
  fotogramas por segundo), con el desplazamiento suave de la app quitado mientras.

Al soltar, la tarjeta se desliza a su sitio (`.drag-settle`, 220 ms) y, cuando llega, en un solo paso: se quitan las clases y
los desplazamientos, las tarjetas se colocan en su orden nuevo en el DOM (donde ya se veían, así que no se mueve nada), y se
llama a la acción, que repinta. Al repintarse, las tarjetas de una ventana harían su entrada (aparecer y subir 10 px,
`rsi` en `css/40-sheets-motion`): `noEntry` la da por acabada (las de esa lista y lo que llevan dentro, al momento y en el
fotograma siguiente). Si al repintar la página ha vuelto arriba, se deja donde estaba. Mientras se posa, no se levanta otra.

La tarjeta levantada crece con `scale` (1,03, en 200 ms) y se hunde con `scale` (0,985) mientras se mantiene. Su color (opaco,
con cualquier tema), su margen de color y su sombra van en una capa por debajo de lo que lleva dentro (`::after`), que aparece y
se va cambiando solo su opacidad: así nada se repinta en cada fotograma, como pasaría animando la sombra o el fondo. Sin
desenfoque de fondo (en el iPhone, mover una capa con desenfoque la deja en negro a ratos, I-20). Mientras se arrastra, `<html>`
lleva la clase `dragging` (deslizar para volver no se queda con el dedo, y la mano que agarra del ratón). Con «Reducir
animaciones», las reglas de la app quitan las transiciones y el motor no espera a que se pose. Lo que se mantiene pulsado no
selecciona texto ni abre el menú de la imagen. Sin `translate` y `scale` por separado (Safari anterior a la 14.1), va con
`transform` y sin crecer.

Medido con Chromium y la CPU 4 veces más lenta (arrastrar un día cinco sitios en «Ordenar esta semana», mediana de 5 pasadas,
con las miniaturas 3D de la app ya pintadas), frente al motor anterior: un 30 % menos de trabajo en el hilo principal (815 ms
frente a 1168), la mitad de script (120 ms frente a 247) y de recálculos de estilo (190 frente a 359), 3 recolocaciones de la
página en lugar de 7, y 13 fotogramas largos (más de 25 ms) en lugar de 22.

## Dónde está

| Archivo | Qué |
| --- | --- |
| `arrastre.js` | El motor: el gesto, el teclado, `validOrder` y las tres rayas (`dragHandle`). |
| `index.js` | Overview (`dragBlock`, `exerciseHandle`, `editHint`, `overviewMove`), los textos de `programs/create` (`daysHint`) y `globalThis.ffPruebas`. |
| `src/css/pruebas/arrastrar.css` | Las tres rayas, la tarjeta que se hunde, la levantada (con su capa de color y sombra), las que se apartan y la que se posa. |
| `src/js/i18n/en-arrastrar.js` | El inglés. |
| `pruebas/programas.js` | Lo carga en la versión de pruebas, con los programas fijos. |
| `pruebas/parches/05-arrastrar.json` | Los cambios en módulos de la app publicada (abajo). |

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
hecho, el teclado y el ratón); la fluidez, fotograma a fotograma (se hunde y crece poco a poco; mientras se arrastra, nada cambia
de sitio en la página y la tarjeta va bajo el dedo; la de al lado se desliza; al soltar se posa y nada salta ni parpadea; cerca
del borde la página se desplaza sola, y no al levantarla allí; y con «Reducir animaciones», al momento); Overview (cualquier parte de la tarjeta, el toque que suelta, deslizar para volver, «Listo», una
superserie, dos bloques con la misma marca); los tres sitios de un programa propio; el Híbrido ondulante (la portada y el
final, que no se mueve); y el inglés. `tests/programas_fijos.py` mueve los días y los ejercicios con sus acciones.

## Para llevarlo a la app publicada

Con autorización: pasar `arrastre.js` a `core` (o a `programs/create`), hacer en sus módulos lo que hacen los parches, con
import en vez de `globalThis.ffPruebas`, y quitar las flechas (`.create-move`, `createDayUp`, `createDayDown`). Después, borrar
esta carpeta, `pruebas/parches/05-arrastrar.json`, `src/css/pruebas/arrastrar.css` y `src/js/i18n/en-arrastrar.js`, y pasar la
prueba a la batería de la app.
