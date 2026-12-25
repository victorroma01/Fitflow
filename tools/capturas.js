// Los datos inventados de las capturas de la documentación (tools/capturas.py): nueve semanas de alguien que hace el programa Bro Split,
// anota lo que come y se pesa cada semana. Se ejecutan dentro de la app, con su reloj parado: «hoy» es el jueves de la semana 9.
(() => {
  const DAY = 864e5;
  const now = new Date();
  const ago = n => dayKey(new Date(+now - n * DAY));
  const today = (now.getDay() + 6) % 7;
  const step = (x, s) => Math.round(x / s) * s;
  // el plan: lunes, pecho; martes, espalda; jueves, hombros; viernes, piernas; sábado, brazos
  Object.assign(S, { program: 0, level: 'int', week: 9, rotationWeek: 6, selectedWeekday: today, doneDays: {} });
  for (let j = 0; j < today; j++)
    S.doneDays['9-' + j] = true;
  syncSel();
  // los entrenos de esas semanas, cada una con un poco más de volumen: [volumen, series, minutos]
  const WEEK = { 0: ['Pecho', 7400, 17, 60], 1: ['Espalda', 8200, 17, 64], 3: ['Hombros', 5200, 19, 53], 4: ['Piernas', 12600, 20, 69], 5: ['Brazos (bíceps y tríceps)', 4300, 22, 50] };
  S.logs = [];
  for (let n = 60; n >= 1; n--) {
    const d = WEEK[((today - n) % 7 + 7) % 7];
    if (d)
      S.logs.push({ d: ago(n), n: d[0], v: Math.round(d[1] * (1 + Math.floor((60 - n) / 7) * 0.022) + n * 37 % 260), s: d[2], m: d[3] + n % 5, q: 7 + n % 3 / 2 });
  }
  const run = (n, km, sec, pace) => ({ d: ago(n), n: 'Cardio · Carrera', v: 0, s: 0, m: Math.round(sec / 60), q: 0, k: 'c', x: `${km} km · ${Math.floor(sec / 60)}:${String(sec % 60).padStart(2, '0')} · ${pace} /km`, c: { t: 'run', km, sec } });
  S.logs.push(run(4, 6.1, 2050, '5:36'), run(11, 5.4, 1880, '5:48'), { d: ago(9), n: 'WOD · AMRAP 12 min', v: 0, s: 0, m: 12, q: 0, k: 'w', x: '7 rondas + 5 reps', w: { md: 'amrap', r: 7 } });
  S.logs.sort((a, b) => a.d < b.d ? -1 : a.d > b.d ? 1 : 0);
  // el historial de los ejercicios, una sesión por semana: [ejercicio, día, kg de la primera, cuánto sube cada semana, repeticiones]
  const LIFTS = [['Press banca', 0, 72.5, 1.25, [10, 9, 8, 7]], ['Press inclinado mancuernas', 0, 26, 0.5, [10, 10, 9]], ['Dominadas', 1, 5, 0.6, [8, 8, 7]],
    ['Remo con barra', 1, 65, 1.25, [10, 10, 9]], ['Press militar barra', 3, 42.5, 0.7, [8, 8, 7, 6]], ['Press hombro mancuernas', 3, 20, 0.5, [10, 10, 9]],
    ['Elevaciones laterales', 3, 9, 0.25, [15, 14, 12]], ['Pájaros mancuernas', 3, 8, 0.25, [15, 15, 13]], ['Face pull', 3, 22.5, 0.6, [15, 15, 14]],
    ['Encogimientos', 3, 30, 0.6, [12, 12, 12]], ['Sentadilla', 4, 90, 2, [8, 8, 7, 6]], ['Prensa', 4, 160, 4, [12, 11, 10]],
    ['Peso muerto rumano', 4, 80, 1.8, [10, 10, 9]], ['Curl con barra Z', 5, 30, 0.6, [12, 11, 10]], ['Press francés', 5, 27.5, 0.6, [12, 11, 10]]];
  Object.assign(S, { exerciseHistory: {}, records: {}, lastWeights: {}, recordCount: 14 });
  for (const [n, j, first, up, reps] of LIFTS) {
    const days = [0, 1, 2, 3, 4, 5, 6, 7].map(k => [k, ((today - j) % 7 + 7) % 7 + 7 * k]).filter(x => x[1]);
    const kg = k => step(first + up * (7 - k), first > 25 ? 2.5 : first > 12 ? 1 : 0.5);
    S.exerciseHistory[n] = days.map(([k, back]) => ({ d: ago(back), s: reps.map(r => [r, kg(k), 0]) }));
    const w = kg(days[0][0]);
    S.lastWeights[n] = w;
    S.records[n] = { w, r: reps[0], e: Math.round(w * (1 + reps[0] / 30) * 10) / 10, d: ago(days[0][1]) };
  }
  S.exerciseNotes = { 'Press militar barra': 'Codos algo por delante de la barra' };
  // el cuerpo
  S.biometrics = { age: 31, h: 179, w: 79.8, sex: 'M', act: 2, goal: 0 };
  S.weightLog = [82.6, 82.1, 81.9, 81.4, 81.2, 80.7, 80.5, 80.1, 79.8].map((w, i) => ({ d: ago((8 - i) * 7 + 1), w }));
  S.measures = [[58, 87, 101, 36.5, 58.5, 38, 98, 119, 38.5], [30, 85, 102, 37, 59, 38, 97, 120, 38.5], [2, 83, 103, 37.8, 59.5, 38.4, 96.5, 121, 38.5]]
    .map(([n, ci, pe, br, mu, ge, ca, ho, cu]) => ({ d: ago(n), v: { ci, pe, br, mu, ge, ca, ho, cu } }));
  // la comida: alimentos de la app, con sus valores
  S.nutritionGoals = { k: 2300, c: 45, p: 30, f: 25, n: 4, dt: 2 };
  applyDiet(true);
  const B = Object.fromEntries(FOODS_SRC.map(f => [f.n, f.b]));
  const meal = (...L) => L.map(([n, g]) => {
    if (!B[n])
      throw new Error('tools/capturas.js: no hay ningún alimento que se llame «' + n + '»');
    return { n, g, b: B[n] };
  });
  const oats = meal(['Copos de avena integral', 70], ['Leche semidesnatada', 250], ['Plátano', 120], ['Proteína whey', 25]);
  const chicken = meal(['Pechuga de pollo', 180], ['Arroz cocido', 220], ['Brócoli cocido', 150], ['Aceite de oliva virgen extra', 10]);
  const DAYS = [
    { 0: meal(['Pan integral', 100], ['Huevos revueltos', 160], ['Aguacate', 70]), 1: meal(['Salmón a la plancha', 180], ['Patata cocida', 330], ['Espinacas cocidas', 120]),
      2: meal(['Yogur proteico natural', 250], ['Manzana', 180], ['Nueces', 15]), 3: meal(['Pavo pechuga', 180], ['Pasta integral cocida', 300], ['Tomate', 150], ['Aceite de oliva virgen extra', 12]) },
    { 0: meal(['Copos de avena integral', 90], ['Leche semidesnatada', 300], ['Proteína whey', 30]), 1: meal(['Ternera magra', 180], ['Arroz integral cocido', 280], ['Tomates cherry', 100]),
      2: meal(['Queso cottage', 200], ['Plátano', 130]), 3: meal(['Atún al natural', 130], ['Pasta cocida', 290], ['Aceite de oliva virgen extra', 14]) }];
  S.meals = { [ago(0)]: { 0: oats, 1: chicken, 2: meal(['Yogur griego', 170], ['Arándanos', 80], ['Nueces', 20]) } };
  S.water = { [ago(0)]: 1750 };
  for (let n = 1; n < 47; n++) {
    S.meals[ago(n)] = n % 9 == 5 ? { 0: DAYS[0][0], 1: DAYS[1][1], 3: DAYS[0][3] } : DAYS[n % 2];
    S.water[ago(n)] = 2500 + n % 3 * 250;
  }
  S.savedDishes = [{ n: 'Avena con plátano', it: oats }, { n: 'Pollo con arroz', it: chicken }];
  S.frequentFoods = Object.fromEntries([['Pechuga de pollo', 180], ['Arroz cocido', 220], ['Yogur griego', 170], ['Plátano', 120], ['Proteína whey', 25]].map(([n, g], i) => [n, { c: 20 - i, g, b: B[n], t: +now }]));
  // y lo demás: la copia de la nube y el aspecto de una cuenta nueva, en oscuro
  S.cloudBackup = { at: +now - 2 * DAY, lg: S.logs.length, md: 46 };
  Object.assign(S, { wodConfig: { m: 'amrap' }, accent: 1, theme: 'dark', glassOn: 1, glassLevel: 2 });
  delete S.achievements;
  saveState();
})();
