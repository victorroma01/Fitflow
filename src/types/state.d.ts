/* StrataFit · la forma de los datos, para el comprobador de tipos (tools/types.js). No es código: no entra en la app.
   Dice lo mismo que docs/tecnica/estado.md, pero de manera que una máquina lo comprueba: si un módulo usa S.algo que no existe,
   o le da un valor de otro tipo, `node tools/types.js` falla. Al añadir una clave al estado, se añade aquí, en core/schema
   (su clave guardada) y en estado.md.
   Los nombres de S y W son los del programa; core/schema los traduce a las claves cortas con que se guardan. Los campos de
   dentro de cada dato (las series de un entreno, los alimentos de una comida…) ya son cortos en el programa. */

/** Un ejercicio de un día del plan. */
interface PlanExercise {
  /** nombre */
  n: string;
  /** series */
  s: number;
  /** repeticiones: mínimo y máximo (sin ellas, las de siempre: workout/targets) */
  rg?: number[];
  /** unidad si no son repeticiones: 's', 'min', 'm', 'km', 'cal' */
  u?: string;
  /** descanso, en segundos */
  r?: number;
  /** tempo */
  t?: string;
  /** bloque (superseries y triseries: los ejercicios seguidos con el mismo) */
  b?: number | string;
  /** técnica de intensidad (data/techniques) */
  tk?: string;
  /** en los programas predefinidos, la técnica del nivel avanzado (no llega a guardarse) */
  ta?: string;
  /** nombre original, si se cambió por otro (Swap) */
  o?: string;
  /** la unidad y las repeticiones originales, si el ejercicio por el que se cambió las tiene distintas (workout/targets) */
  ou?: { u?: string, rg: number[] };
  /** en un entreno a la carta (routines/ondemand), las repeticiones de cada serie: un número o 'AMRAP' (las máximas posibles) */
  rs?: (number | string)[];
  /** en un entreno a la carta, la variante de esa posición (postura, agarre o banco) */
  nt?: string;
}
/** Un día del plan; sin ejercicios, es de descanso. */
interface PlanDay {
  n: string;
  ex: PlanExercise[];
  /** 1 si es un workout personalizado (routines/builder), con su portada si la tiene */
  cu?: number;
  img?: string;
  /** la clave de su rutina, si es un entreno a la carta (routines/ondemand): su objetivo no lleva RIR */
  od?: string;
}
/** Un entreno hecho (S.logs). */
interface Log {
  /** lo pone core/repair a partir del contenido: identifica el entreno al juntar los de dos dispositivos */
  id?: string;
  /** día, 'AAAA-MM-DD' */
  d: string;
  /** nombre */
  n: string;
  /** volumen (kg) */
  v: number;
  /** series */
  s: number;
  /** minutos, sin las pausas */
  m: number;
  /** esfuerzo */
  q?: number;
  /** 'c' cardio, 'w' WOD; sin él, fuerza */
  k?: string;
  /** datos de cardio */
  c?: any;
  /** resumen */
  x?: any;
  /** nota */
  nt?: string;
  /** cuándo se guardó (ms): la marca del entreno */
  t?: number;
  /** 1 si fue en semana de descarga */
  dl?: number;
}
/** Una sesión del historial de un ejercicio: día, series [repeticiones, kg, RPE, extra (0 serie, 1 drop set, 2 rest-pause), técnica?] y la marca del entreno. */
interface HistoryEntry {
  d: string;
  s: any[][];
  t?: number;
}
/** Un alimento: nombre y lo que tiene por 100 g [kcal, hidratos, proteína, grasa, fibra, sal]. */
interface Food {
  n: string;
  b: number[];
  /** Nutri-Score ('a'…'e') y código de barras, si vienen de Open Food Facts */
  ns?: string;
  ean?: string;
}
/** La revisión quincenal de las kcal (versión de pruebas: nutrition/quincena). from: el día en que empezó la quincena en marcha; since: el día en que se empezó con el
    objetivo de ahora, o '' si es de antes de que hubiera revisiones; sig: ese objetivo, para saber si cambia; list: las hechas, de la última a la primera */
interface KcalReview { from: string, since: string, sig: string, list: KcalReviewDone[] }
/** Una revisión hecha. d: el día; a: cómo acabó ('ok', sin cambios; 'set', kcal nuevas; 'no', se propusieron y se dejó como estaba; 'skip', sin hacer, por falta de
    datos; 'off', se quitó el ajuste); k: las kcal de antes; n: las nuevas o las propuestas; r: el ritmo del peso, en kg por semana */
interface KcalReviewDone { d: string, a: string, k: number, n: number, r: number }
/** Un alimento de una comida: el alimento y sus gramos. Los de la Librería de Nutrición V5 (solo la versión de pruebas:
    src/js/nutrition/v5/catalog.js, snapshot) llevan además de dónde salen, para que lo anotado no cambie aunque cambie el
    catálogo; en `b`, null es «sin dato». */
interface FoodItem extends Food {
  g: number;
  /** 'ml' si la cantidad va en ml (si no, en g) */
  u?: 'ml';
  /** de dónde sale ('off': Open Food Facts, por la Librería; 'offx': de Open Food Facts sin estar en ella, con su código tal cual
      llegó, desde el 07-12-2026), el código de su ficha y el leído (si era otro) */
  src?: string;
  c?: string;
  sc?: string;
  /** calidad al anotarlo ('pass' o 'review'), versión de los datos, huella de la ficha y cuándo se anotó (ms) */
  q?: string;
  rv?: string;
  fp?: string;
  at?: number;
  /** azúcares, saturadas, vitaminas y minerales que tenía, por 100 (en g, mg o µg, como los enseña) */
  mi?: Record<string, number>;
}
/** Las comidas de un día: la lista de alimentos de cada comida (0, 1, 2…). */
type DayMeals = Record<string, FoodItem[]>;
/** Un programa propio. */
interface OwnProgram {
  n: string;
  plan: PlanDay[];
  /** cuándo se creó (ms) */
  t?: number;
  src?: 'mine' | 'guide' | 'import' | string;
  /** respuestas del creador guiado */
  o?: any;
  /** descripción */
  d?: string;
  /** semanas entre descargas (0: nunca; sin él, según el nivel) */
  dl?: number;
  lv?: string;
}
/** Un workout de «Mis workouts»: bloques de ejercicios. */
interface Routine {
  n: string;
  bl: any[];
  img?: string;
  cu?: string;
}
/** Un ejercicio creado por el usuario. */
interface CustomExercise {
  n: string;
  c: string;
  g: string;
  t: string;
  p: string[];
  s: string[];
  q: string;
}
/** Un fallo o una sugerencia enviados desde la cuenta (system/report). */
interface Report {
  id: string;
  k: string;
  a: string;
  t: string;
  ca: number;
  s?: number;
  st?: string;
  rp?: string;
  ra?: number;
  sn?: number;
  dx?: any;
}

/** El estado de la app, S (core/state). Con los nombres del programa: docs/tecnica/estado.md los explica uno a uno. */
interface State {
  /* ── navegación y plan ── */
  tab: number;
  program: number;
  noProgram?: number;
  welcomePending?: number;
  ownProgramIndex?: number;
  level?: string;
  plan: PlanDay[];
  week: number;
  selectedWeekday: number;
  selectedDay: number;
  doneDays: Record<string, boolean | number>;
  planBackup?: { sel: number, day: PlanDay } | null;
  deloadWeeks?: Record<string, number>;
  deloadDeclined?: Record<string, number>;
  deloadSheetWeek?: number;
  rotationWeek?: number;
  rotationPostponed?: number;
  /* ── seguimiento ── */
  logs: Log[];
  exerciseHistory: Record<string, HistoryEntry[]>;
  lastWeights: Record<string, number>;
  records: Record<string, { w: number, r: number, e: number, d?: string }>;
  recordCount?: number;
  exerciseNotes: Record<string, string>;
  weightLog: { d: string, w: number }[];
  measures: { d: string, v: Record<string, number> }[];
  achievements?: Record<string, any>;
  stagnationDismissed?: Record<string, number>;
  weighReminder?: { n: number, u: string, t: number, sh?: string, sn?: string, c?: string };
  reports?: Report[];
  /* ── lo creado por el usuario ── */
  ownPrograms: OwnProgram[];
  routines: Routine[];
  customExercises: CustomExercise[];
  /* ── nutrición ── */
  /** adj, solo en la versión de pruebas, desde el 02-01-2027 (nutrition/quincena): lo que las revisiones quincenales han corregido el gasto diario. v, en kcal al
      día; s, el sexo, la altura y la actividad con los que se aprendió («M|178|2»): con otros no vale */
  nutritionGoals: { k: number, c: number, p: number, f: number, n: number, dt?: number, man?: number, adj?: { v: number, s: string } };
  /** Versión de pruebas, desde el 02-01-2027 (nutrition/quincena): la quincena en marcha y las revisiones hechas */
  kcalReview?: KcalReview;
  /** edad, altura (cm), peso (kg), sexo ('M' o 'F'), actividad y objetivo; los números, como número o como el texto que se escribió */
  biometrics: { age?: any, h?: any, w?: any, sex?: string, act?: any, goal?: any };
  meals: Record<string, DayMeals>;
  myFoods: Food[];
  savedDishes: { n: string, it: FoodItem[] }[];
  /** las plantillas de comidas de siempre, una por tipo de día: t, la de los días de entreno; r, la de los de descanso */
  mealTemplates?: Record<string, DayMeals>;
  /** Nutrición V5 (solo la versión de pruebas, desde el 11-12-2026): la plantilla de comidas única (nutrition/v5/template). Las de
      mealTemplates no se tocan */
  dayTemplate?: DayMeals;
  /** Versión de pruebas, desde el 14-12-2026 (programs/fijos/orden): en un programa predefinido, el orden de los días de una
      semana cambiado solo para ella. k: el programa y su nivel («0:int»); w: la semana; o: los siete días, o[j] el día del
      programa (0-6, en su orden de siempre) que se hace el día j */
  weekOrder?: { k: string, w: number, o: number[] };
  /** los habituales: cuántas veces, cuándo, valores y gramos; e, el código del producto (Nutrición V5, desde el 07-12-2026: los que
      deja lo anotado con código de barras, para comprobarlo en la Librería al volver a añadirlo) */
  frequentFoods?: Record<string, { c: number, t: number, b: number[], g?: number, e?: string }>;
  water: Record<string, number>;
  barcodeCache?: Record<string, { n: string, b: number[], t: number, ns?: string }>;
  /** Nutrición V5 (solo la versión de pruebas): de cada código leído de la Librería, la referencia que confirmó el usuario
      ('g' o 'ml'), si comprobó la etiqueta (1 o 0), la versión de los datos y cuándo; los elegidos hace poco; lo copiado sin comprobar; y los
      valores que ha corregido ([el de la Librería, el de su etiqueta]), con r, en qué va su revisión (nutrition/verificar/propuestas) */
  foodLib?: { c: Record<string, { u: string, ok: number, rv: string, fp?: string, at: number }>, h: { c: string, n: string, u: string, g: number, at: number, v?: string }[], p?: { at: number, d: string, c: string[], n?: Record<string, string>, f?: string[] }[], x?: Record<string, { v?: Record<string, (number | null)[]>, r?: { s: string, k: string, i?: number, m?: string, w?: number, d?: Record<string, any> }, at: number }> };
  /* ── apariencia y ajustes ── */
  theme: string;
  accent?: number;
  accentColor?: string;
  glassLevel?: number;
  glassOn?: number;
  glassLastLevel?: number;
  reduceMotion?: number;
  startTab?: number;
  tourSeen?: number;
  logRpe?: number;
  migrationsDone?: number;
  iconBadge?: number;
  units?: string;
  defaultRest: number;
  autoRest?: number;
  sound?: number;
  soundTone?: number;
  volume?: number;
  vibration?: number;
  keepAwake?: number;
  profile: { img?: string, pc?: number };
  wodConfig?: Record<string, any>;
  /** Las últimas respuestas del entreno rápido (routines/fast): minutos, grupos con su parte y dónde. */
  fastPrefs?: { m: number; g: [string, number][]; l: string; t: string };
  weightRange?: number;
  /* ── copias de seguridad ── */
  lastBackupDate?: number;
  cloudBackup?: { at: number, lg: number, md: number };
  backupNoticeOff?: number;
  /* ── claves de versiones anteriores, que core/repair borra al arrancar ── */
  dt?: any;
  v?: any;
  notif?: any;
}

/** S, para leer o poner una clave cuyo nombre se calcula (S[stateName(clave guardada)]): ahí el comprobador no sabe cuál es. */
type StateByKey = Record<string, any>;

/** Una serie del entreno en curso. */
interface WorkoutSet {
  /** repeticiones y peso: un número o el texto que hay escrito en su casilla */
  r: any;
  w: any;
  /** hecha (0 o 1 al crearla; true o false al marcarla) */
  ok: number | boolean;
  /** esfuerzo (RPE): un número o el texto de su casilla */
  q?: any;
  /** técnica de la serie */
  k?: string;
  /** 1: fila del drop set; 2: bloque del rest-pause */
  t?: number;
  /** 1 si el peso es sugerido y aún no se ha registrado */
  ws?: number;
  /** el ejercicio con el que se hizo, si después se cambió por otro */
  n?: string;
}
/** El entreno en curso, W (core/state); solo existe durante un entreno. */
interface Workout {
  startedAt: number;
  restEndsAt: number;
  pausedAt?: number;
  sets: WorkoutSet[][];
  openPanels: Record<string, any>;
  folded?: Record<string, any>;
  warmupsDone?: Record<string, any>;
  restAfter?: [number, number];
  lastBeep?: number;
  lastCurrent?: number;
  deload?: number;
}
