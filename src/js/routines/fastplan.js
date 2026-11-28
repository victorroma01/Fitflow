/* ═══ routines/fastplan ═══
   Entreno rápido: el entreno que se monta con el tiempo que hay, los grupos que se quieren trabajar, cuánto del tiempo va a
   cada uno y dónde se entrena. Sin estado ni pantalla: recibe las respuestas y devuelve el día (como uno del plan), así que se
   prueba suelto (tests/fast.test.mjs). Las preguntas y la propuesta son de routines/fast.
   Cómo se monta:
   - El tiempo se cuenta como el del día en workout/targets (dayMinutes): 5 min para calentar y cambiar de ejercicio y, en cada
     serie, sus repeticiones a 3 s más 12 s y su descanso (10 s dentro de una superserie). Lo que queda se reparte entre los
     grupos según su porcentaje.
   - Cada grupo tiene sus movimientos en orden (MOVES): primero el básico (un press, un remo, una sentadilla) y después los
     aislamientos. De cada movimiento se coge uno de sus primeros ejercicios que se pueda hacer donde se entrena (en casa, sin
     máquinas, poleas ni barras de dominadas; con peso corporal, sin pesas), sin unilaterales (piden el doble de tiempo) ni los
     que se miden en tiempo. Antes, los que ya tienen historial: salen con su peso.
   - Descansos cortos: 1:30 en los básicos, 1:15 en los accesorios y 1:00 en los aislamientos.
   - Van de dos en dos en superserie (10 s entre ellos y el descanso al acabar la ronda) los básicos de pecho y espalda (empuje y
     tirón) y los aislamientos: de grupos opuestos (bíceps y tríceps), si no del mismo grupo con otro movimiento (laterales y
     pájaros) y si no de otros grupos. El que queda solo va suelto.
   - Las series (de 2 a 4) se ajustan hasta que el tiempo cuadra: se ponen en el grupo al que más le falta de su parte y se quitan
     del que más se pasa. Si no llega, un ejercicio más del grupo al que más le falta; si sobra, uno menos.
   - Fuera de principiante, el último aislamiento suelto del grupo principal lleva drop set (gimnasio) o parciales (casa).
   - «Otra propuesta» (vr): en cada movimiento, otro de sus primeros ejercicios.
   Define: FAST_GROUPS, MOVES, ROLES, HIGH_REPS, SLOW, NOT_HOME, FAST_EQUIP, FAST_OPPOSITES, opposite, PICKS, candidates, fastAvailable, workSeconds, restIn, fastSeconds, COST, MAX_PER_GROUP, pickItems, pairs, blocksOf, groupSeconds, fitSets, fastDay
*/
import { EXERCISES } from '../data/library.js';
import { unitFromName } from '../core/calc.js';
/** Los grupos que se pueden elegir, en el orden de la librería. */
export const FAST_GROUPS = ['Pecho', 'Espalda', 'Hombros', 'Bíceps', 'Tríceps', 'Cuádriceps', 'Isquios y glúteos', 'Gemelos', 'Abdomen', 'Antebrazos'];
/* los movimientos de cada grupo, en el orden en que se eligen (un movimiento repetido es otro ejercicio de ese movimiento; dos
   juntos, cualquiera de los dos) y su papel: M básico, A accesorio, I aislamiento */
const MOVES = {
  'Pecho': [['Press plano', 'M'], ['Press inclinado', 'M'], ['Aperturas y cruces', 'I'], ['Fondos y flexiones', 'A'], ['Press inclinado', 'A'], ['Aperturas y cruces', 'I']],
  'Espalda': [['Remo horizontal', 'M'], [['Jalón vertical', 'Dominadas'], 'M'], ['Aislamiento dorsal', 'I'], ['Remo horizontal', 'A'], ['Trapecio y escápulas', 'I']],
  'Hombros': [['Press vertical', 'M'], ['Elevación lateral', 'I'], ['Deltoides posterior', 'I'], ['Elevación lateral', 'I'], ['Elevación frontal', 'I']],
  'Bíceps': [[['Curl con barra', 'Curl con mancuernas'], 'I'], ['Martillo y braquial', 'I'], [['Curl en polea', 'Curl predicador'], 'I'], ['Curl con mancuernas', 'I']],
  'Tríceps': [[['Extensión en polea', 'Sobre la cabeza'], 'I'], [['Sobre la cabeza', 'Patadas'], 'I'], ['Press y fondos', 'A'], ['Patadas', 'I']],
  'Cuádriceps': [['Sentadilla', 'M'], ['Prensa y hack', 'M'], ['Zancadas y unilateral', 'A'], ['Extensión', 'I']],
  'Isquios y glúteos': [['Bisagra de cadera', 'M'], ['Empuje de cadera', 'M'], ['Curl femoral', 'I'], ['Zancada atrás', 'A'], ['Abducción', 'I']],
  'Gemelos': [['Gemelo (pierna recta)', 'I'], ['Sóleo (pierna flexionada)', 'I']],
  'Abdomen': [['Flexión de tronco', 'I'], ['Elevación de piernas', 'I'], ['Rotación', 'I'], ['Flexión de tronco', 'I']],
  'Antebrazos': [['Flexión de muñeca', 'I'], ['Braquiorradial', 'I'], ['Extensión de muñeca', 'I']]
};
/* cada papel: sus repeticiones y su descanso (s); los aislamientos de músculos pequeños, a 12-15 */
const ROLES = { M: [[8, 10], 90], A: [[10, 12], 75], I: [[10, 12], 60] };
const HIGH_REPS = /Elevaci|Pájaros|Face pull|Gemelo|Crunch|muñeca|Abducción|Encogimientos|Russian|Leñador/i;
/* lo que se deja fuera: los unilaterales y los muy técnicos, que piden más tiempo */
const SLOW = /unilateral|a una mano|a una pierna|una pierna|Pistol|arquer|Dragon flag|Curl nórdico/i;
/* en casa, sin barra de dominadas, paralelas, anillas ni banco de hiperextensiones */
const NOT_HOME = /Dominadas|pull-up|colgad|paralelas|anillas|^Fondos$|Hiperextensiones|Sissy/i;
const FAST_EQUIP = { bw: ['Peso corporal'], db: ['Mancuernas', 'Banda', 'Peso corporal'] };
/* superseries de grupos opuestos */
const FAST_OPPOSITES = [['Bíceps', 'Tríceps'], ['Pecho', 'Espalda'], ['Cuádriceps', 'Isquios y glúteos']];
const opposite = (a, b) => FAST_OPPOSITES.some(([x, y]) => a == x && b == y || a == y && b == x);
/* de cada movimiento, entre cuántos de sus primeros ejercicios se elige */
const PICKS = 4;
/** Los ejercicios del movimiento `t` (o de cualquiera de los de una lista) del grupo `g` que se pueden hacer con `o` (l: 'gym'
    | 'home'; t: 'bw' | 'db'), en el orden de la librería (los de siempre primero). */
const candidates = (g, t, o) => {
  const ts = [].concat(t);
  const eq = o.l == 'home' ? FAST_EQUIP[o.t] || FAST_EQUIP.bw : null;
  return EXERCISES.filter(e => e.g == g && ts.includes(e.t) && !SLOW.test(e.n) && !unitFromName(e.n)
    && (!eq || eq.includes(e.q) && !NOT_HOME.test(e.n)));
};
/** ¿Hay algo del grupo `g` que se pueda hacer con `o`? (con peso corporal, ni hombros ni bíceps) */
export const fastAvailable = (g, o) => !!MOVES[g] && MOVES[g].some(([t]) => candidates(g, t, o).length > 0);
/** Segundos de cada serie del ejercicio `e`, sin el descanso: sus repeticiones (la media de su rango) a 3 s y 12 s más. */
const workSeconds = e => (e.rg[0] + e.rg[1]) / 2 * 3 + 12;
/* el descanso tras cada serie del ejercicio `i`: 10 s si le sigue otro de su bloque, el de la ronda al cerrarlo y si no, el suyo */
const restIn = (ex, i) => {
  const e = ex[i];
  const n = ex[i + 1];
  if (e.b != null && n && n.b == e.b)
    return 10;
  return e.r;
};
/** Segundos del entreno `ex`, como los cuenta workout/targets (dayMinutes) antes de redondear: 5 min y cada serie con su descanso. */
const fastSeconds = ex => 300 + ex.reduce((t, e, i) => t + e.s * (workSeconds(e) + restIn(ex, i)), 0);
/* lo que cuesta un ejercicio de 3 series de cada papel (los aislamientos, en superserie), para saber cuántos caben en un grupo */
const COST = { M: 3 * (39 + 90), A: 3 * (45 + 75), I: 3 * (45 + 40) };
/* los ejercicios que puede llevar un grupo como mucho */
const MAX_PER_GROUP = 8;
/** Los ejercicios de cada grupo, en el orden de los grupos: { n, g, t, role, s, rg, r }. Cada grupo lleva los que caben en su
    parte del tiempo (al menos uno) o, si `want[g]` lo dice, ese número. Acabados sus movimientos, vuelve a empezar por ellos
    con otros ejercicios (en casa, con poco material, es lo que deja llenar el tiempo). */
const pickItems = (o, want) => {
  const total = o.m * 60 - 300;
  const sum = o.g.reduce((s, x) => s + x[1], 0) || 1;
  const used = new Set();
  const items = [];
  o.g.forEach(([g, p]) => {
    const budget = total * p / sum;
    let spent = 0;
    const mine = [];
    const moves = MOVES[g] || [];
    for (let k = 0; k < moves.length * 3 && mine.length < MAX_PER_GROUP; k++) {
      const [t, role] = moves[k % moves.length];
      const list = candidates(g, t, o).filter(e => !used.has(e.n)).slice(0, PICKS);
      if (!list.length)
        continue;
      if (want[g] != null ? mine.length >= want[g] : mine.length && spent + COST[role] / 2 > budget)
        break;
      const known = o.known || new Set();
      const ordered = list.filter(e => known.has(e.n)).concat(list.filter(e => !known.has(e.n)));
      const e = ordered[(o.vr || 0) % ordered.length];
      used.add(e.n);
      const [rg, r] = ROLES[role];
      mine.push({ n: e.n, g, p, t: e.t, role, s: 3, rg: role == 'I' && HIGH_REPS.test(e.n) ? [12, 15] : rg.slice(), r });
      spent += COST[role];
    }
    items.push(...mine);
  });
  return items;
};
/* pares de una lista: primero los de grupos opuestos; después, del mismo grupo con otro movimiento; después, de otros grupos */
const pairs = (list, rules) => {
  const left = list.slice();
  const out = [];
  rules.forEach(ok => {
    for (let i = 0; i < left.length; i++) {
      const k = left.findIndex((y, j) => j > i && ok(left[i], y));
      if (k > 0) {
        out.push([left[i], left[k]]);
        left.splice(k, 1);
        left.splice(i, 1);
        i--;
      }
    }
  });
  return { out, left };
};
/** El orden del día y sus superseries (b): primero los básicos y accesorios, por grupo, con pecho y espalda de dos en dos
    (empuje y tirón) si tienen partes parecidas (como mucho 15 puntos de diferencia: en una superserie los dos llevan las mismas
    series); después los aislamientos de dos en dos: de grupos opuestos, si no del mismo grupo con otro movimiento y si no de
    otros grupos. El que queda solo va suelto. Cada bloque, en el sitio de su primer ejercicio. */
const blocksOf = items => {
  const at = x => items.indexOf(x);
  const big = pairs(items.filter(x => x.role != 'I'), [(x, y) => opposite(x.g, y.g) && x.g != 'Cuádriceps' && x.g != 'Isquios y glúteos' && Math.abs(x.p - y.p) <= 15]);
  const iso = pairs(items.filter(x => x.role == 'I'), [(x, y) => opposite(x.g, y.g), (x, y) => x.g == y.g && x.t != y.t, (x, y) => x.g != y.g]);
  const blocks = big.out.concat(big.left.map(x => [x]));
  const blocksI = iso.out.concat(iso.left.map(x => [x]));
  const sort = a => a.sort((p, q) => at(p[0]) - at(q[0]));
  let b = 0;
  return sort(blocks).concat(sort(blocksI)).flatMap(k => {
    if (k.length < 2)
      return [Object.assign({}, k[0])];
    b++;
    return k.map(x => Object.assign({}, x, { b }));
  });
};
/** Segundos de cada grupo en el entreno `ex`: sus series con su descanso; en una superserie, los descansos de la ronda (los
    10 s y el del final), a partes iguales entre sus ejercicios. */
const groupSeconds = ex => {
  const t = {};
  ex.forEach((e, i) => {
    const mates = e.b != null ? ex.map((x, j) => j).filter(j => ex[j].b == e.b) : [i];
    const rest = mates.reduce((s, j) => s + restIn(ex, j), 0) / mates.length;
    t[e.g] = (t[e.g] || 0) + e.s * (workSeconds(e) + rest);
  });
  return t;
};
/** Ajusta las series (de 2 a `max`) para acercarse a los segundos que hay: una más en el grupo al que más le falta de su parte,
    una menos en el que más se pasa. En una superserie, las dos a la vez. Devuelve lo que se aparta al final (s). */
const fitSets = (ex, o, max) => {
  const target = o.m * 60;
  const sum = o.g.reduce((s, x) => s + x[1], 0) || 1;
  const share = Object.fromEntries(o.g.map(([g, p]) => [g, p / sum]));
  const mates = i => ex[i].b != null ? ex.map((e, j) => j).filter(j => ex[j].b == ex[i].b) : [i];
  for (let n = 0; n < 80; n++) {
    const d = target - fastSeconds(ex);
    if (Math.abs(d) <= 75)
      break;
    const gs = groupSeconds(ex);
    const used = Object.values(gs).reduce((s, x) => s + x, 0) || 1;
    /* lo que le falta a cada grupo (positivo) o le sobra (negativo) de su parte */
    const gap = g => share[g] - (gs[g] || 0) / used;
    const order = ex.map((e, i) => i).sort((a, b) => d > 0 ? gap(ex[b].g) - gap(ex[a].g) : gap(ex[a].g) - gap(ex[b].g));
    const i = order.find(k => d > 0 ? ex[k].s < max(ex[k]) : ex[k].s > 2);
    if (i == null)
      break;
    const step = mates(i).reduce((s, j) => s + workSeconds(ex[j]) + restIn(ex, j), 0);
    /* sin pasarse más de lo que se arregla */
    if (Math.abs(d) < step / 2)
      break;
    mates(i).forEach(j => {
      ex[j].s += d > 0 ? 1 : -1;
    });
  }
  return o.m * 60 - fastSeconds(ex);
};
/** El entreno rápido de las respuestas `o`: m, los minutos (10-90); g, los grupos con su parte ([['Hombros', 70], …]); l, 'gym'
    o 'home'; t, en casa: 'bw' (peso corporal) o 'db' (mancuernas y bandas); lv, el nivel ('ini', 'int' o 'ava'); vr, la
    propuesta (0, 1…); known, los ejercicios con historial. Da el día: { n: 'Entreno rápido', ex, cu: 1 }, con cada ejercicio
    como uno del plan (n, s, rg, r y, en superserie, b; tk, la técnica), y los grupos que no tenían nada (skip). */
export const fastDay = o => {
  const g = o.g.filter(([x, p]) => p > 0 && fastAvailable(x, o));
  const q = Object.assign({}, o, { g });
  const max = e => e.role == 'M' && q.lv == 'ava' ? 5 : 4;
  /* cuántos ejercicios lleva cada grupo: los que caben por su parte; si con todas sus series no llega, uno más al que más le
     falta, y si con las mínimas se pasa, uno menos al que más le sobra (nunca menos de uno) */
  const want = {};
  let best = null;
  for (let round = 0; round < 8; round++) {
    const items = pickItems(q, want);
    const ex = blocksOf(items);
    const left = fitSets(ex, q, max);
    if (!best || Math.abs(left) < Math.abs(best.left))
      best = { ex, left };
    if (Math.abs(left) <= 150)
      break;
    const counts = {};
    items.forEach(x => {
      counts[x.g] = (counts[x.g] || 0) + 1;
    });
    const gs = groupSeconds(ex);
    const used = Object.values(gs).reduce((s, x) => s + x, 0) || 1;
    const sum = g.reduce((s, x) => s + x[1], 0) || 1;
    const gap = x => x[1] / sum - (gs[x[0]] || 0) / used;
    const sorted = g.slice().sort((a, b) => gap(b) - gap(a));
    const k = left > 0 ? sorted.find(x => counts[x[0]] < (MOVES[x[0]] || []).length) : sorted.slice().reverse().find(x => counts[x[0]] > 1);
    if (!k)
      break;
    want[k[0]] = counts[k[0]] + (left > 0 ? 1 : -1);
  }
  const ex = best ? best.ex : [];
  /* la técnica: en el último aislamiento suelto del grupo principal, fuera de principiante */
  if (q.lv != 'ini' && g.length) {
    const main = g.slice().sort((a, b) => b[1] - a[1])[0][0];
    const last = ex.map((e, i) => i).filter(i => ex[i].g == main && ex[i].role == 'I' && ex[i].b == null).pop();
    if (last != null)
      ex[last].tk = q.l == 'gym' ? 'DS' : 'PAR';
  }
  return {
    n: 'Entreno rápido',
    cu: 1,
    ex: ex.map(e => {
      const x = { n: e.n, s: e.s, rg: e.rg, r: e.r };
      if (e.b != null)
        x.b = e.b;
      if (e.tk)
        x.tk = e.tk;
      return x;
    }),
    skip: o.g.filter(([x, p]) => p > 0 && !fastAvailable(x, o)).map(x => x[0])
  };
};
