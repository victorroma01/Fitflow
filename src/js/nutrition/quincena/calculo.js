/* ═══ nutrition/quincena/calculo ═══
   Versión de pruebas (pedido el 02-01-2027): las cuentas de la revisión quincenal y del mínimo de kcal, sin estado ni pantalla (tests/quincena.test.mjs). De dónde
   sale cada número, en su README.md.
   - minKcal y planSpend: las kcal más bajas para perder peso, y cómo se respetan al calcular un objetivo.
   - weightPace: a qué ritmo cambia el peso, con los pesajes de la quincena.
   - kcalCheck: con eso, con lo comido y con el objetivo, si las kcal siguen como están o se cambian, a cuántas y por qué.
   Define: REVIEW_DAYS, LOGGED_MIN, KG_WEEK, WEIGHT_AGE, WEIGHT_SPAN, WEIGHT_BACK, ROOM, FAST, CAP, SMALL, minKcal, planSpend, dayPlus, daysBetween, weightPace, offMark, kcalCheck
*/
import { dietPlan, macroTargets, nutritionPeriod } from '../../core/calc.js';
/** Los días que mira cada revisión, siempre ya terminados, y cuántos tienen que estar anotados para saber qué se come. */
export const REVIEW_DAYS = 15;
export const LOGGED_MIN = 10;
/* kcal al día que hay en un kilo por semana: 7700 kcal por kilo de peso corporal, entre siete días */
const KG_WEEK = 1100;
/* pesajes: el último, de hace tres días como mucho; entre el primero y el último, al menos diez; y el primero, de hace 21 como mucho */
const WEIGHT_AGE = 3;
export const WEIGHT_SPAN = 10;
const WEIGHT_BACK = 21;
/* cuánto se puede apartar el peso del ritmo previsto sin que cuente, en parte del peso corporal por semana: [con déficit o superávit, para mantenerse] */
const ROOM = [.0025, .0035];
/* más deprisa de esto (parte del peso por semana) no conviene bajar */
const FAST = .01;
/* lo que cambia una revisión: la mitad de la diferencia, un 10 % de las kcal como mucho y nunca menos de 50 */
const CAP = .1;
const SMALL = 50;
/** Las kcal más bajas que propone la app para perder peso: con menos hace falta la supervisión de un profesional. @param {string} [sex] */
export const minKcal = sex => sex == 'F' ? 1200 : 1500;
/** El gasto del que salen las kcal de un objetivo (core/calc, dietPlan): el de cada día, `td`; o, si al quitarle el déficit quedan menos del mínimo, el que deja justo el mínimo. A
    quien ya gasta menos que eso no se le quita nada: con un plan para perder peso no se puede ganar. Sin déficit, es siempre `td`.
    @param {number} td @param {any[]} diet @param {string} [sex] */
export const planSpend = (td, diet, sex) => Math.max(td, Math.min(td, minKcal(sex)) / diet[1]);
/** El día `n` días después de `k` (claves AAAA-MM-DD; con `n` negativo, antes). @param {string} k @param {number} n */
export const dayPlus = (k, n) => {
  const [y, m, d] = k.split('-').map(Number);
  return new Date(Date.UTC(y, m - 1, d + n)).toISOString().slice(0, 10);
};
/** Los días que van de `a` a `b`. @param {string} a @param {string} b */
export const daysBetween = (a, b) => Math.round((Date.parse(b) - Date.parse(a)) / 864e5);
/** A qué ritmo cambia el peso entre `from` y `today`: la recta que mejor pasa por todos los pesajes, para que uno suelto no mande. { list: los pesajes; rate: kg por
    semana; start: dónde empieza la recta; why: por qué no se sabe: 'none', sin pesajes; 'old', el último es de hace más de tres días; 'short', están muy juntos; 'odd',
    un cambio que no puede ser; o '' si se sabe }.
    @param {{ d: string, w: number }[]} log @param {string} from @param {string} today */
const weightPace = (log, from, today) => {
  const list = log.filter(p => p.d >= from && p.d <= today).sort((a, b) => a.d < b.d ? -1 : 1);
  const n = list.length;
  const last = list[n - 1];
  if (!last || daysBetween(last.d, today) > WEIGHT_AGE)
    return { list, rate: 0, start: 0, why: last ? 'old' : 'none' };
  const x = list.map(p => daysBetween(list[0].d, p.d));
  if (x[n - 1] < WEIGHT_SPAN)
    return { list, rate: 0, start: 0, why: 'short' };
  const mx = x.reduce((s, v) => s + v, 0) / n;
  const mw = list.reduce((s, p) => s + p.w, 0) / n;
  const day = list.reduce((s, p, i) => s + (x[i] - mx) * (p.w - mw), 0) / x.reduce((s, v) => s + (v - mx) ** 2, 0);
  return { list, rate: day * 7, start: mw - day * mx, why: Math.abs(day * 7) > last.w * .03 ? 'odd' : '' };
};
/** Lo comido frente a su objetivo: 0 si está a menos de `room` (parte del objetivo); si no, 1 (de más) o -1 (de menos). @param {number} v @param {number} goal @param {number} room */
const offMark = (v, goal, room) => !(goal > 0) || Math.abs(v - goal) <= goal * room ? 0 : v > goal ? 1 : -1;
/** La revisión, con los datos de ahora:
    - `today`, hoy; `from`, el día en que empezó la quincena; `first`, si es la primera con este objetivo;
    - `meals` y `weights`, lo anotado (S.meals, S.weightLog); `goals`, los objetivos (S.nutritionGoals), y `diet`, su tipo de dieta (DIET_TYPES);
    - `spend`, el gasto diario: bm, el metabolismo basal; base, lo que da la fórmula; td, con lo que corrigieron las revisiones anteriores;
    - `w` (kg), `h` (cm) y `sex`.
    Devuelve lo que se ha mirado (k, las kcal de ahora; days, food, targets, marks, weight, want, aim, side, quick) y qué hacer: act 'wait' (aún no toca), 'data' (faltan datos), 'keep' (las kcal siguen) o
    'adjust' (se cambian a `next`), con su porqué (why). En 'adjust', `fix` es la corrección del gasto con la que salen esas kcal y `plan`, los gramos que quedan.
    @param {{ today: string, from: string, first: boolean, meals: any, weights: { d: string, w: number }[], goals: { k: number, c: number, p: number, f: number, man?: number },
    diet: any[], spend: { bm: number, td: number, base: number }, w: number, h: number, sex?: string }} o */
export const kcalCheck = o => {
  const { goals, spend } = o;
  const days = Math.max(0, Math.min(REVIEW_DAYS, daysBetween(o.from, o.today)));
  const food = nutritionPeriod(o.meals, Array.from({ length: days }, (_, i) => dayPlus(o.today, i - days)), goals.k);
  const targets = macroTargets(goals);
  /* las kcal, a ±10 %, como en toda la app; los hidratos y las grasas, a ±15 %; la proteína, solo si falta: de más no estorba */
  const marks = [offMark(food.avg[0], goals.k, .1), offMark(food.avg[1], targets[1], .15), Math.min(0, offMark(food.avg[2], targets[2], .15)), offMark(food.avg[3], targets[3], .15)];
  const weight = weightPace(o.weights, [dayPlus(o.from, -WEIGHT_AGE), dayPlus(o.today, -WEIGHT_BACK)].sort()[1], o.today);
  /* lo previsto: lo que se aparta el objetivo del gasto, en kilos por semana. Con las kcal a mano, sus kcal mandan */
  const factor = goals.man ? goals.k / spend.td : o.diet[1];
  const aim = factor < .97 ? -1 : factor > 1.03 ? 1 : 0;
  const want = (goals.k - spend.td) / KG_WEEK;
  /* con el mínimo de kcal puesto (planSpend) se come más de lo que pide el déficit: bajar hasta a ese otro ritmo también está bien */
  const fast = aim < 0 ? Math.min(want, (factor - 1) * spend.td / KG_WEEK) : want;
  const room = ROOM[aim ? 0 : 1] * o.w;
  /* 1, pesa más de lo previsto; -1, menos */
  const side = weight.why ? 0 : weight.rate > want + room ? 1 : weight.rate < fast - room ? -1 : 0;
  const quick = !weight.why && !side && weight.rate < want - room;
  const seen = { k: goals.k, days, due: days == REVIEW_DAYS, food, targets, marks, weight, want, aim, side, quick };
  /** @param {string} act @param {string} why */
  const result = (act, why, next = goals.k, fix = 0, plan = targets) => ({ ...seen, act, why, next, fix, plan });
  if (!seen.due)
    return result('wait', '');
  if (weight.why)
    return result('data', weight.why);
  const thin = o.w / (o.h / 100) ** 2 < 18.5;
  /* quien ya pesa poco para su altura no tiene que bajar más, aunque vaya al ritmo previsto */
  if (thin && aim < 0)
    return result('keep', 'thin');
  if (!side)
    return result('keep', 'good');
  if (food.logged < LOGGED_MIN)
    return result('data', 'days');
  /* sin comer lo previsto no se sabe si las kcal están bien: primero, llegar a ellas (o anotarlo todo) */
  if (side > 0 && marks[0])
    return result('keep', marks[0] > 0 ? 'more' : 'notes');
  if (side < 0 && marks[0] < 0)
    return result('keep', 'less');
  /* la primera quincena con déficit se pierde también agua */
  if (side < 0 && aim < 0 && o.first && weight.rate >= -FAST * o.w)
    return result('keep', 'water');
  /* lo que se ha gastado de verdad: lo comido menos lo que ha ganado el cuerpo. El objetivo va hacia las kcal que salen de ahí, pero solo la mitad del camino */
  const spent = food.avg[0] - weight.rate * KG_WEEK;
  const top = goals.k * CAP;
  const floor = Math.ceil(Math.max(spend.bm, minKcal(o.sex)) / 10) * 10;
  let next = Math.round((goals.k + Math.max(-top, Math.min(top, (spent * factor - goals.k) / 2))) / 10) * 10;
  if (side > 0 && goals.k - next >= SMALL) {
    if (thin)
      return result('keep', 'thin');
    next = Math.max(next, floor);
    if (goals.k - next < SMALL)
      return result('keep', 'floor');
  }
  else if (side > 0 || next - goals.k < SMALL)
    return result('keep', 'small');
  else if (aim < 0 && !goals.man)
    next = Math.max(next, minKcal(o.sex));
  return result('adjust', side > 0 ? 'down' : 'up', next, next / factor - spend.base, macroTargets(goals.man ? { ...goals, k: next } : dietPlan(next / factor, o.w, o.diet)));
};
