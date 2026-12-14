# Híbrido ondulante (versión de pruebas)

Un programa predefinido nuevo, solo en la versión de pruebas (<https://victorroma01.github.io/Fitflow/pruebas/>). El
propietario lo pidió el 14-12-2026 a partir de su rutina «Entrenamiento híbrido (Ondulante)», en PDF. La app publicada no
cambia.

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
- **Los finales**, cada uno una serie gigante de 4 ejercicios: EMOM 1 (16 min: flexiones 25, saltos al cajón 15, kettlebell
  swings 20 y dominadas 6), EMOM 2 (16 min: thrusters 10, subidas al cajón 16, flexiones 25 y sit-ups 25), AMRAP 1 (15 min:
  dominadas 5, flexiones 20, sentadillas sin peso 15 y sit-ups 25) y AMRAP 2 (15 min: power cleans 10, flexiones 20, saltos al
  cajón 15 y russian twists 20).

El plan es un ciclo de 21 días (`workout/week`, planIndex): la semana 4 vuelve a empezar por la 1.

## Qué se ha decidido al pasarlo

- **Los días:** lunes, miércoles y viernes. La rutina no dice cuáles; con «Ordenar esta semana» se mueven los de la semana en
  curso.
- **El descanso:** el más largo de cada rango de la rutina (2-3 min → 3 min; 90-120 s → 2 min).
- **Los finales:** como series gigantes de 4 rondas. En el EMOM de 16 min salen 4 rondas, una por minuto. En el AMRAP de 15 min,
  las que se puedan: el plan propone 4. El entreno pone 10 s entre ejercicios y 30 s entre rondas, porque no lleva el reloj
  del EMOM ni el del AMRAP. Para cronometrarlos está el Temporizador WOD (`extras/wod`), y la nota del programa lo dice.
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
  | High pull (arrancada) | Clean pull: en la librería no hay high pull |
  | Femoral GHD | Curl nórdico: en la librería no está el glute-ham raise |
  | «abs», sin series ni repeticiones | Crunch en polea, 3 × 12-15 con 60 s, como en los demás programas |
  | Saltos al cajón | Box jump |
  | Subida al cajón con impulso, a una pierna | Step up |
  | Sentadillas sin peso | Sentadilla: en la librería no hay sentadilla sin peso |
  | Sit ups, power cleans, russian twists, thrusters | Sit-ups, Power clean, Russian twist, Thruster |

  El resto se llama igual. Como en todos los predefinidos, un ejercicio se puede cambiar por otro.
- **Las notas** de la rutina que son de sus cargas («a 6 reps», «3 reps», «rack»…) y la tabla de 1RM, vacía, no van en el plan.
- **Los niveles:** el intermedio es la rutina tal cual. El principiante y el avanzado salen como en los demás programas
  (`programs/levels`). En principiante, además, sin los finales: un parche hace que deje fuera los bloques de tres ejercicios o
  más, que solo tiene este programa. También cambia lo técnico o exigente que solo lleva este programa: las dominadas lastradas
  por asistidas, el clean pull por kettlebell swings y el curl nórdico por curl femoral (`LEVEL_SWAPS.ini`). El principiante
  pierde lo ondulante (8-10 repeticiones en casi todo); su nota lo dice.

## Dónde está

| Archivo | Qué |
| --- | --- |
| `index.js` | El programa: sus días, sus finales y cómo se escribe en `PROGRAMS`; su nota, las de sus niveles, sus cambios de principiante y su portada (crossfit). Lo añade al final de las listas al cargar, antes de que arranque la app. |
| `bloques.js` | En la vista de un programa, un bloque de tres ejercicios o más sale con su código (TS, SG, CIR) y no como superserie (SS). |
| `pruebas/ondulante.js` | Lo carga en la versión de pruebas. |
| `src/js/i18n/en-hibrido-ondulante.js` | El inglés: el nombre, los días y las notas. |

En `pruebas/parches.json`: el de `programs/levels` (principiante sin los finales) y los cuatro de `programs/create` (las
etiquetas de los bloques).

## Con la app publicada

La app publicada tiene siete programas. Si una cuenta elige este en la versión de pruebas (`S.program` 7) y abre la app
publicada, esta no lo conoce. Al arrancar pone el primero (Bro Split) en `S.program`, pero conserva el plan, que sigue siendo
el ondulante. En la versión de pruebas se arregla solo con el nivel intermedio (`core/repair`, repairPrograms). Con otro
nivel, hay que volver a elegirlo.

## Pruebas

`tests/ondulante.py`:
- la app publicada, sin él;
- el programa entero, día a día, contra la rutina;
- la tarjeta y la vista previa;
- elegirlo y el reparto de las semanas;
- Overview, fijo, y «Ordenar esta semana»;
- los niveles y sus notas;
- el inglés.

## Para llevarlo a la app publicada

Con autorización:
1. Su texto, al final de `PROGRAMS`, con su nota en `PROGRAM_NOTES`.
2. Sus notas de nivel en `LEVEL_PROGRAM_NOTES`, sus cambios de principiante en `LEVEL_SWAPS` y su portada en `PROGRAM_COVERS`.
3. En `programs/levels` y `programs/create`, lo que hacen los parches.
4. El inglés, en `i18n/en-programs`.
5. Borrar esta carpeta, `pruebas/ondulante.js`, sus parches y `src/js/i18n/en-hibrido-ondulante.js`.
6. Pasar la prueba a la batería de la app.
