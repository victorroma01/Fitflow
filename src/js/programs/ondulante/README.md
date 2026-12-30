# Híbrido ondulante (versión de pruebas)

Un programa predefinido nuevo, solo en la versión de pruebas (<https://victorroma01.github.io/Fitflow/pruebas/>). El
propietario lo pidió el 14-12-2026 a partir de su rutina «Entrenamiento híbrido (Ondulante)», en PDF. El 15-12-2026 pidió
mejorarlo: crear los ejercicios que la librería no tenía, y que los EMOM y AMRAP se vean como lo que son, con un reloj y sin
tempos. El 16-12-2026, que su portada fuera una foto de CrossFit o Hyrox (ahora, la de box jumps, `boxjumps`, en lugar de la
ilustración `crossfit`) y que sus ejercicios se pudieran ordenar arrastrándolos, salvo el EMOM y el AMRAP, que van siempre al
final ([programs/arrastrar](../arrastrar/README.md)). La app publicada no cambia.

## Cómo es

Es una periodización ondulante en ciclos de 3 semanas, con 3 días por semana: tren inferior, tren superior y cuerpo entero.
Cada día se centra en una cualidad, que cambia de una semana a otra, y acaba con un EMOM o un AMRAP:

| Semana | Lunes: tren inferior | Miércoles: tren superior | Viernes: full body |
| --- | --- | --- | --- |
| 1 | Fuerza · EMOM 1 | Potencia · AMRAP 2 | Hipertrofia · EMOM 2 |
| 2 | Potencia · AMRAP 1 | Hipertrofia · EMOM 1 | Fuerza · AMRAP 2 |
| 3 | Hipertrofia · EMOM 2 | Fuerza · AMRAP 2 | Potencia · EMOM 1 |

- **Fuerza:** 3-4 repeticiones (90-100 % del 1RM), 3 min de descanso.
- **Potencia:** 4-6 repeticiones (75-90 %, mejor 75-80 %), 2 min.
- **Hipertrofia:** 8-10 repeticiones (75 %), 90 s.
- **Los finales**, cada uno de 4 ejercicios: EMOM 1 (16 min: flexiones 25, saltos al cajón 15, kettlebell swings 20 y
  dominadas 6), EMOM 2 (16 min: thrusters 10, subidas al cajón 16, flexiones 25 y sit-ups 25), AMRAP 1 (15 min: dominadas 5,
  flexiones 20, sentadillas sin peso 15 y sit-ups 25) y AMRAP 2 (15 min: power cleans 10, flexiones 20, saltos al cajón 15 y
  russian twists 20).

El plan es un ciclo de 21 días (`workout/week`, planIndex): la semana 4 vuelve a empezar por la 1.

## Qué se ha decidido al pasarlo

- **Los días:** lunes, miércoles y viernes. La rutina no dice cuáles; con «Ordenar esta semana» se mueven los de la semana en
  curso.
- **El descanso:** el más largo de cada rango de la rutina (2-3 min → 3 min; 90-120 s → 2 min).
- **Los finales:** en el plan, sus 4 ejercicios unidos en un bloque, con 4 series (sus rondas). No se ven como una serie gigante
  más, sino en su tarjeta, con su reloj ([más abajo](#los-finales-emom-y-amrap)).
- **Las cargas:** no van en el programa. Los kilos de la rutina son los del propietario. La app propone las de cada persona
  con su historial, y la nota da el porcentaje del 1RM de cada cualidad.
- **Los ejercicios**, de la librería:

  | En la rutina | En el programa |
  | --- | --- |
  | Elevación de gemelos unilateral | Gemelo a una pierna |
  | Remo mancuerna unilateral | Remo mancuerna |
  | Press militar sentado (semana 1) | Press militar sentado con barra |
  | Press militar (semana 3, fuerza) | Press militar barra |
  | Press militar con mancuernas (semana 3, potencia) | Press hombro mancuernas |
  | Press banca con mancuernas | Press banca mancuernas |
  | Elevaciones laterales con polea, unilateral | Elevaciones laterales a una mano en polea |
  | Peso muerto hexagonal | Peso muerto con barra hexagonal |
  | Remo (semana 2) | Remo con barra |
  | Abductor | Abducción en máquina |
  | High pull (arrancada) | Snatch high pull, nuevo (hasta el 15-12-2026, clean pull) |
  | Femoral GHD | Glute-ham raise, nuevo (hasta el 15-12-2026, curl nórdico) |
  | «abs», sin series ni repeticiones | Crunch en polea, 3 × 12-15 con 60 s, como en los demás programas |
  | Saltos al cajón | Box jump |
  | Subida al cajón con impulso, a una pierna | Step up |
  | Sentadillas sin peso | Sentadilla sin peso, nuevo (hasta el 15-12-2026, la sentadilla con barra) |
  | Sit ups, power cleans, russian twists, thrusters | Sit-ups, Power clean, Russian twist, Thruster |

  El resto se llama igual. Como en todos los predefinidos, un ejercicio se puede cambiar por otro.
- **Las notas** de la rutina que son de sus cargas («a 6 reps», «3 reps», «rack»…) y la tabla de 1RM, vacía, no van en el plan.
- **Los niveles:** el intermedio es la rutina tal cual. El principiante y el avanzado salen como en los demás programas
  (`programs/levels`). En principiante, además, sin los finales: un parche hace que deje fuera los bloques de tres ejercicios o
  más, que solo tiene este programa. También cambia lo técnico o exigente que solo lleva este programa: las dominadas lastradas
  por asistidas, el snatch high pull por kettlebell swings y el glute-ham raise por curl femoral (`LEVEL_SWAPS.ini`). El
  principiante pierde lo ondulante (8-10 repeticiones en casi todo); su nota lo dice.

## Los ejercicios nuevos

Tres ejercicios de la rutina que la librería no tenía, desde el 15-12-2026 y solo en la versión de pruebas:

| Ejercicio | Grupo | Músculos (principales; secundarios) | Material | Figura | Se encuentra también por |
| --- | --- | --- | --- | --- | --- |
| Snatch high pull | CrossFit, halterofilia | glúteo, isquios y trapecio superior; deltoides lateral y posterior, erectores, cuádriceps, gemelos y antebrazos | barra | `oly snatch pull high bar`: el tirón de la arrancada que, tras la extensión, sube los codos altos y por fuera y lleva la barra al pecho | high pull de arrancada, high pull, tirón alto de arrancada |
| Glute-ham raise | Isquios y glúteos, curl femoral | isquios; glúteo, gemelos y erectores | peso corporal | `legCurl nordic ghd`: el curl nórdico en alto, sobre el GHD (acolchado bajo las rodillas, rodillos en los tobillos, plataforma de los pies), del cuerpo erguido a la horizontal | GHR, femoral en GHD, curl femoral en GHD |
| Sentadilla sin peso | Cuádriceps, sentadilla | cuádriceps y glúteo; isquios, aductores y core | peso corporal | `squat air`: la sentadilla sin barra, con los brazos estirados al frente | air squat, sentadilla al aire, sentadilla con peso corporal |

Cada uno va en la lista junto al ejercicio del que es variante, con su consejo y cómo se hace, y su nombre en inglés (Snatch
high pull, Glute-ham raise y Air squat). Sus datos están en `ejercicios.js`, que no importa nada: así los lee también
`tools/pruebas_figuras.js`. `libreria.js` los pone en la librería al cargar. Sus figuras son del motor 3D de la app
(`src/fig3d`), con tres variantes nuevas: el high pull en la familia de halterofilia, la sentadilla sin peso en la de
sentadilla y el GHD en la del curl femoral.

## Los finales: EMOM y AMRAP

Desde el 15-12-2026, con sus estilos en `src/css/pruebas/ondulante.css`:

- **En el Overview**, el final va en su tarjeta: el reloj quieto en su duración, «EMOM · 16 min» o «AMRAP · 15 min», lo que se
  hace y sus ejercicios en filas cortas, con su imagen (que abre [su ficha](../../library/ficha/README.md), desde el 30-12), sus repeticiones y, en el EMOM, su minuto (Min 1, Min 2…). No lleva tempo, RIR ni
  descanso. Al editar (como predefinido, solo «Cambiar»), cada fila lleva sus botones. Los demás ejercicios del día se mueven
  arrastrándolos ([programs/arrastrar](../arrastrar/README.md)); el final no (sin las tres rayas y fijo en la lista): va siempre
  el último, y su tarjeta lo dice: «Va siempre al final del entreno: no se mueve.».
- **En el entreno**, la tarjeta lleva su reloj y sus ejercicios en filas: la imagen (al tocarla, su ficha), «Cambiar», las
  repeticiones y, si lleva peso que apuntar (no los de peso corporal), el peso, para todas sus rondas, y una casilla por
  ronda. «− Ronda» y «+ Ronda» quitan o añaden una a todos sus ejercicios. Sus series no lanzan el descanso: lo lleva el reloj.
- **El reloj del EMOM:** 5 s para prepararse y, después, minuto a minuto (16: uno por ejercicio y ronda), con la cuenta atrás
  del minuto, cuál es («Min 3/16»), la ronda y el ejercicio que toca, resaltado en su fila. Suena al empezar cada minuto (con
  vibración) y en sus 3 últimos segundos. El minuto que acaba deja hecho su ejercicio (se puede desmarcar). Al acabar, todo
  hecho y el anillo en verde; si con eso está todo el entreno, pregunta si se guarda, como con la última serie.
- **El del AMRAP:** 5 s para prepararse y la cuenta atrás de los 15 min, con «+1 ronda», que apunta una ronda entera (si ya
  estaban las del plan, añade otra), y las rondas hechas (también las de la ronda empezada). Al acabar, el tiempo y las rondas.
- **Los dos** se paran y siguen («Pausa», «Seguir»), se reinician (preguntándolo; las rondas marcadas se quedan) y vuelven a
  empezar al acabar («Otra vez»). Al parar el entreno se paran también, y siguen al seguirlo. Cuentan el tiempo de verdad: con
  la pantalla bloqueada siguen y, al volver, se ponen al día. Si la app se cierra y se reanuda el entreno, esperan parados
  donde iban: el tiempo con la app cerrada no cuenta, como en el cronómetro del entreno. Los sonidos y la vibración siguen los
  ajustes de la app.
- **Los minutos del día** cuentan los del final (16 o 15) en lugar de sus series.
- **En la vista del programa**, sus ejercicios llevan su código, EMOM o AMRAP, con su leyenda, y sin descanso.

## Cómo funciona por dentro

`pruebas/ondulante.js` importa `index.js` al cargar la versión de pruebas, antes de que arranque la app. Con él se cargan los
demás módulos de la carpeta: cada uno pone en las listas de la app lo suyo o deja sus enganches en `globalThis.ffPruebas`.

| Módulo | Qué hace |
| --- | --- |
| `index.js` | El programa: sus días, sus finales y cómo se escribe en `PROGRAMS`; su nota, las de sus niveles, sus cambios de principiante y su portada. Lo añade al final de las listas y dice a `finales.js` qué final lleva cada día. |
| `ejercicios.js` | Los datos de los ejercicios nuevos (solo datos). |
| `libreria.js` | Pone los ejercicios nuevos en la librería (`EXERCISES`, `EX_ALIASES`, `FIG_POSES`) y su consejo y cómo se hacen en el catálogo (`moreExInfo`). |
| `bloques.js` | Los códigos de los bloques de tres ejercicios o más en la vista de un programa (TS, SG o CIR; EMOM o AMRAP en los finales), con su leyenda. |
| `finales.js` | Qué es un final: su modo, sus ejercicios, sus minutos y rondas, y lo que se hace en él. Un final es el bloque de tres ejercicios o más de un día del programa, y qué final es sale del nombre del día. Así vale también para un plan elegido antes de este cambio, sin marcas nuevas en lo guardado. |
| `reloj.js` | El reloj: lo que enseña en cada momento, sus avisos, el minuto del EMOM que deja hecho, y empezar, parar, seguir y reiniciar. Su estado va en el entreno en curso (`W.wodClock`), que se guarda con lo demás. Mientras corre, cambia en la pantalla solo lo que cambia, cuatro veces por segundo, sin volver a pintarla. |
| `tarjeta.js` | La tarjeta del final en el Overview y en el entreno, y las rondas (+1 ronda, «− Ronda», «+ Ronda», repeticiones y peso). Las series siguen siendo las de siempre (`W.sets`, una fila por ronda): el historial, los récords y guardar el entreno no cambian. |

La app publicada no sabe nada de esto: sus módulos llaman a esos enganches solo en la versión de pruebas, por los parches de
`pruebas/parches/03-ondulante.json`, que `build.py --pruebas` aplica a la copia que compila. Son veintisiete:

| Módulo de la app | Parches | Para qué |
| --- | --- | --- |
| `programs/levels` | 1 | Principiante, sin los bloques de tres ejercicios o más (los finales). |
| `programs/create` | 5 | En la vista de un programa: los códigos y la leyenda de los bloques (`bigBlock`, `techCode`, `blockLegend`) y los finales sin descanso (`inFinish`). |
| `workout/overview` | 1 | El final en su tarjeta (`finishOverview`). |
| `workout/session` | 3 | El final en su tarjeta (`finishSession`) y el reloj, que se para y sigue con el entreno (`workoutPause`). |
| `workout/resume` | 2 | Al reanudar un entreno de la app cerrada, el reloj espera parado (`resumeClocks`). |
| `workout/technique` | 2 | Sin descanso tras las series de un final (`inFinish`). |
| `workout/targets` | 2 | Los minutos del día, con los del final (`finishSeconds`, `inFinish`). |
| `library/howto` | 2 | El consejo y cómo se hacen los ejercicios nuevos (`moreExInfo`). |
| `extras/motor3d` | 8 | Las tres variantes nuevas del motor de las figuras (el motor que compone `build.py` con `src/fig3d`). |
| `data/figboxes` | 1 | Los encuadres de las figuras nuevas. Los calcula `tools/pruebas_figuras.js`, como `tools/figboxes.js` los de la app: no se edita a mano. |

`node tools/pruebas_figuras.js` rehace el parche de los encuadres. Con `--check` (en la batería) falla si no está al día con el
motor o los ejercicios. Con `--html archivo` hace una página con cada figura en cinco momentos, para revisarlas a ojo.

Otros archivos: `pruebas/ondulante.js`, que lo carga; `src/css/pruebas/ondulante.css`, los estilos de los finales; y
`src/js/i18n/en-hibrido-ondulante.js`, el inglés (el nombre, los días, las notas, los finales y los ejercicios nuevos).

## Con la app publicada

La app publicada tiene siete programas. Si una cuenta elige este en la versión de pruebas (`S.program` 7) y abre la app
publicada, esta no lo conoce. Al arrancar pone el primero (Bro Split) en `S.program`, pero conserva el plan, que sigue siendo
el ondulante. En la versión de pruebas se arregla solo con el nivel intermedio (`core/repair`, repairPrograms). Con otro
nivel, hay que volver a elegirlo.

La app publicada tampoco conoce los ejercicios nuevos ni los finales como EMOM y AMRAP. En ella, los finales se ven como una
serie gigante, y un ejercicio nuevo que esté en el plan o en el historial sale como uno que no está en la librería, sin figura
ni músculos. Lo guardado no cambia: al volver a la versión de pruebas se ve como antes. Un plan elegido antes del 15-12-2026
lleva los ejercicios de entonces (clean pull, curl nórdico y la sentadilla con barra): sus finales ya se ven como EMOM y
AMRAP, y los ejercicios nuevos salen al volver a elegir el programa.

## Pruebas

`tests/ondulante.py`, 51 comprobaciones:
- la app publicada, sin el programa ni los ejercicios nuevos;
- el programa entero, día a día, contra la rutina, todo de la librería;
- los ejercicios nuevos: en la librería, con su grupo, su material, sus músculos, su figura, cómo se hacen y sus otros nombres;
- la tarjeta del programa y su vista previa (la nota, los días, los finales con su código y sin descanso, y la nota de cada
  nivel), elegirlo y el reparto de las semanas;
- el Overview, con el final en su tarjeta, sin tempo, RIR ni descanso; como predefinido, fijo, y «Ordenar esta semana»; los
  minutos del día (que el final no se mueve al arrastrar, y la portada, en `tests/arrastrar.py`);
- en el entreno, el EMOM: su tarjeta, sin tempo ni descanso; las repeticiones para todas sus rondas; el reloj minuto a minuto,
  lo que deja hecho, su pausa, la del entreno, reanudarlo con la app cerrada, el final y reiniciarlo;
- el AMRAP: +1 ronda, rondas de más o de menos, las rondas hechas y el final;
- los niveles y sus notas;
- el inglés, también la tarjeta del final; y sin errores de página.

Además, `node tools/pruebas_figuras.js --check`, en la batería.

## Para llevarlo a la app publicada

Con autorización:
1. Su texto, al final de `PROGRAMS`, con su nota en `PROGRAM_NOTES`.
2. Sus notas de nivel en `LEVEL_PROGRAM_NOTES`, sus cambios de principiante en `LEVEL_SWAPS` y su portada en `PROGRAM_COVERS`.
3. En `programs/levels` y `programs/create`, lo que hacen sus parches.
4. Los ejercicios nuevos, en `data/library` (`EX_DETAILS`), `data/aliases`, `data/figposes` y `data/exinfo`, y en inglés, en
   `i18n/en-library` e `i18n/en-exinfo`. Las variantes de sus figuras, en `src/fig3d` (lo que ponen los parches de
   `extras/motor3d`), y sus encuadres con `node tools/figboxes.js`. Después, borrar `tools/pruebas_figuras.js`.
5. Los finales: `finales.js`, `reloj.js` y `tarjeta.js` en `workout`, sus estilos en `src/css`, y lo de sus parches en
   `workout/session`, `workout/overview`, `workout/resume`, `workout/technique` y `workout/targets`, con import.
6. El inglés, en `i18n/en-programs` (y lo de la interfaz, en `i18n/en-ui`).
7. Borrar esta carpeta, `pruebas/ondulante.js`, sus parches, `src/css/pruebas/ondulante.css` y
   `src/js/i18n/en-hibrido-ondulante.js`, y quitar de `tools/i18n-skip.json` lo que ya no se busque (`node tools/i18n.js --prune`).
8. Pasar la prueba a la batería de la app.
