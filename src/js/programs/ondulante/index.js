/* ═══ programs/ondulante ═══
   Versión de pruebas (pedido el 14-12-2026): el programa predefinido «Híbrido ondulante», sacado de la rutina del propietario
   («Entrenamiento híbrido (Ondulante)»). Tres semanas de tres días (tren inferior, tren superior y cuerpo entero), cada día
   con una cualidad (fuerza, potencia o hipertrofia) que rota de una semana a otra, y un final de EMOM o AMRAP. Va detrás de
   los programas de la app publicada: en PROGRAMS, PROGRAM_NAMES y PROGRAM_NOTES (data/library), en LEVEL_PROGRAM_NOTES
   (data/levels), con sus cambios de principiante en LEVEL_SWAPS y con su portada en PROGRAM_COVERS (data/photos). Un programa
   nuevo va siempre al final, porque S.program guarda su posición. Cómo sale de la rutina y lo que se ha decidido al pasarla,
   en README.md. Desde el 15-12-2026, con los ejercicios de la rutina que la librería no tenía (programs/ondulante/ejercicios y
   libreria) y con los finales como EMOM y AMRAP, en su tarjeta y con su reloj, y no como una serie gigante más
   (programs/ondulante/finales, tarjeta y reloj).
   Define: ONDULANTE, FUERZA, POTENCIA, HIPERTROFIA, AMRAP_MIN, FINALES, ONDULANTE_DAYS, ondulanteToken, ondulanteDay, week
*/
import { PROGRAM_NAMES, PROGRAM_NOTES, PROGRAMS } from '../../data/library.js';
import { LEVEL_PROGRAM_NOTES, LEVEL_SWAPS } from '../../data/levels.js';
import { PROGRAM_COVERS } from '../../data/photos.js';
import '../../i18n/en-hibrido-ondulante.js';
import './libreria.js';
import './bloques.js';
import './tarjeta.js';
import { defineFinishes } from './finales.js';
const ONDULANTE = 'Híbrido ondulante';
/* el descanso de cada cualidad: el más largo de los de la rutina (fuerza, de 2 a 3 min; potencia, de 90 s a 2 min) */
const FUERZA = 180;
const POTENCIA = 120;
const HIPERTROFIA = 90;
/* los minutos del AMRAP (los del EMOM salen de sus ejercicios y rondas: uno por cada uno) */
const AMRAP_MIN = 15;
/* los finales: cuatro ejercicios unidos en un bloque, con sus repeticiones y 4 rondas (sus series). En un EMOM de 16 min, un
   ejercicio al empezar cada minuto; en un AMRAP de 15 min, tantas rondas como se pueda: el plan propone 4. En el texto del
   programa llevan el descanso más corto del selector (30 s), pero en el entreno no descansan: los lleva su reloj
   (programs/ondulante/finales) */
const FINALES = {
  emom1: [['Flexiones', 25], ['Box jump', 15], ['Kettlebell swing', 20], ['Dominadas', 6]],
  emom2: [['Thruster', 10], ['Step up', 16], ['Flexiones', 25], ['Sit-ups', 25]],
  amrap1: [['Dominadas', 5], ['Flexiones', 20], ['Sentadilla sin peso', 15], ['Sit-ups', 25]],
  amrap2: [['Power clean', 10], ['Flexiones', 20], ['Box jump', 15], ['Russian twist', 20]]
};
/* los 21 días del ciclo: tres semanas de lunes a domingo, con entreno el lunes, el miércoles y el viernes. Cada día de entreno:
   su nombre, su descanso, sus ejercicios (nombre, series y repeticiones) y su final */
const ONDULANTE_DAYS = [
  ['Fuerza · Tren inferior', FUERZA, [['Sentadilla', 4, '3-4'], ['Peso muerto rumano', 3, '3-4'], ['Sentadilla búlgara', 3, '3-4'], ['Gemelo a una pierna', 3, '3-4']], 'emom1'],
  ['Potencia · Tren superior', POTENCIA, [['Press banca', 3, '4-6'], ['Remo mancuerna', 3, '4-6'], ['Press militar sentado con barra', 3, '4-6'], ['Dominadas', 3, '4-6']], 'amrap2'],
  ['Hipertrofia · Full Body', HIPERTROFIA, [['Press banca mancuernas', 3, '8-10'], ['Hack squat', 3, '8-10'], ['Elevaciones laterales a una mano en polea', 3, '8-10'], ['Gemelo de pie', 3, '15']], 'emom2'],
  ['Potencia · Tren inferior', POTENCIA, [['Prensa unilateral', 3, '4-6'], ['Hip thrust', 3, '4-6'], ['Peso muerto con barra hexagonal', 3, '4-6'], ['Zancadas', 3, '4-6']], 'amrap1'],
  ['Hipertrofia · Tren superior', HIPERTROFIA, [['Press banca mancuernas', 3, '8-10'], ['Press Arnold', 3, '8-10'], ['Remo con barra', 3, '8-10'], ['Dominadas', 3, '8-10']], 'emom1'],
  ['Fuerza · Full Body', FUERZA, [['Press banca', 3, '3-4'], ['Sentadilla', 3, '3-4'], ['Dominadas lastradas', 3, '3-4'], ['Peso muerto con barra hexagonal', 3, '3-4']], 'amrap2'],
  ['Hipertrofia · Tren inferior', HIPERTROFIA, [['Sentadilla', 3, '8-10'], ['Curl femoral sentado', 3, '8-10'], ['Peso muerto rumano mancuernas', 3, '8-10'], ['Zancadas', 3, '6-8'], ['Abducción en máquina', 3, '8-10']], 'emom2'],
  /* «abs», sin series ni repeticiones en la rutina: un crunch en polea de 3 × 12-15, como en los demás programas */
  ['Fuerza · Tren superior', FUERZA, [['Press banca', 3, '3-4'], ['Remo con barra', 3, '3-4'], ['Press militar barra', 3, '3-4'], ['Dominadas lastradas', 3, '4-6'], ['Crunch en polea', 3, '12-15', 60]], 'amrap2'],
  ['Potencia · Full Body', POTENCIA, [['Snatch high pull', 3, '4-6'], ['Press hombro mancuernas', 3, '4-6'], ['Hip thrust', 3, '4-6'], ['Glute-ham raise', 3, '4-6'], ['Crunch en polea', 3, '12-15', 60]], 'emom1']
];
/** Un ejercicio en el texto de un programa (data/library: «Nombre*series/repeticiones@descanso»). @param {string} n
    @param {number} s @param {string|number} r @param {number} d */
const ondulanteToken = (n, s, r, d) => n + '*' + s + '/' + r + '@' + d;
/** Un día de entreno en el texto de un programa: sus ejercicios y su final, unido («+») en un bloque. @param {any[]} x */
const ondulanteDay = ([n, d, ex, f]) => n + ':' + ex.map(([e, s, r, rd]) => ondulanteToken(e, s, r, rd || d)).concat(FINALES[f].map(([e, r], i) => (i ? '+' : '') + ondulanteToken(e, 4, r, 30))).join(',');
/* cada semana, lunes, miércoles y viernes; los demás días, descanso */
const week = (/** @type {any[][]} */ w) => [ondulanteDay(w[0]), 'Descanso', ondulanteDay(w[1]), 'Descanso', ondulanteDay(w[2]), 'Descanso', 'Descanso'];
if (!PROGRAM_NAMES.includes(ONDULANTE)) {
  PROGRAMS.push(ONDULANTE + '#' + [0, 3, 6].flatMap(i => week(ONDULANTE_DAYS.slice(i, i + 3))).join('|'));
  PROGRAM_NAMES.push(ONDULANTE);
  PROGRAM_NOTES.push('Periodización ondulante en ciclos de 3 semanas, con 3 días por semana: tren inferior, tren superior y cuerpo entero. Cada día se centra en una cualidad, que cambia de una semana a otra: fuerza (3-4 repeticiones al 90-100 % del 1RM), potencia (4-6 al 75-90 %, mejor 75-80 %) o hipertrofia (8-10 al 75 %). Cada sesión acaba con un EMOM de 16 min (un ejercicio al empezar cada minuto, 4 rondas) o un AMRAP de 15 min (tantas rondas como puedas; el plan propone 4), cada uno con su reloj en el entreno.');
  LEVEL_PROGRAM_NOTES.push({ ini: 'Las mismas sesiones de lunes, miércoles y viernes, sin los EMOM y AMRAP finales: 2-3 series por ejercicio, 8-10 repeticiones en casi todo (sin las cargas máximas de fuerza y potencia), variantes guiadas como la prensa, las máquinas y las dominadas asistidas, y descansos de hasta 2 min.',
    ava: 'Una serie más en los tres primeros ejercicios de cada día (hasta 5), 3-5 repeticiones en los dos primeros de fuerza y potencia y 7-9 en los de hipertrofia, 30 s más de descanso en fuerza y potencia y variantes más exigentes: dominadas lastradas, sentadilla búlgara y rueda abdominal.' });
  /* en principiante, en lugar de lo más técnico o exigente que solo lleva este programa (ningún otro lo tiene en su plan base) */
  Object.assign(LEVEL_SWAPS.ini, { 'Dominadas lastradas': 'Dominadas asistidas en máquina', 'Snatch high pull': 'Kettlebell swing', 'Glute-ham raise': 'Curl femoral' });
  PROGRAM_COVERS[ONDULANTE] = ['boxjumps', 0];
}
/* el final de cada día: EMOM o AMRAP, con los minutos del AMRAP */
defineFinishes(Object.fromEntries(ONDULANTE_DAYS.map(([n, , , f]) => [n, [String(f).startsWith('emom') ? 'emom' : 'amrap', AMRAP_MIN]])));
