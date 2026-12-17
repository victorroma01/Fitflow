#!/usr/bin/env node
/* StrataFit · versión de pruebas: las figuras 3D de los ejercicios que solo lleva la versión de pruebas
   (src/js/programs/ondulante/ejercicios.js y src/js/library/nombres/datos.js). La app publicada calcula los encuadres de las suyas con tools/figboxes.js
   (src/js/data/figboxes.js); los de estos van en un parche de pruebas/parches.json, el de data/figboxes.js, que los añade a
   FIG_BOXES en la copia que compila la versión de pruebas. Se calculan igual que los de la app (boxesOf, de tools/figboxes.js),
   con el motor tal como va en la versión de pruebas: el de build.py (motor3d_js) con los parches de pruebas/parches.json que lo
   cambian (los de extras/motor3d.js: las variantes nuevas de sus familias).
   Uso:  node tools/pruebas_figuras.js            (calcula los encuadres y escribe su parche)
         node tools/pruebas_figuras.js --check    (falla si el parche no está al día con el motor o los ejercicios)
         node tools/pruebas_figuras.js --html f   (una página con cada figura en cinco momentos, para revisarlas a ojo) */
const fs = require('fs'), path = require('path');
const { ROOT, JS } = require('./modules');
const { boxesOf, MOMENTS } = require('./figboxes.js');
const read = f => fs.readFileSync(f, 'utf8');
const PARCHES = path.join(ROOT, 'pruebas', 'parches.json');
const NEW = [['programs/ondulante/ejercicios.js', 'NEW_EXERCISES'], ['library/nombres/datos.js', 'LOT_EXERCISES']];
const BOXES = 'data/figboxes.js';
const ANCHOR = 'export const FIG_BOXES = {';
const PARA = 'Híbrido ondulante y nombres de los lotes: los encuadres de las figuras de los ejercicios nuevos (programs/ondulante/ejercicios.js y library/nombres/datos.js), que calcula tools/pruebas_figuras.js (no se edita a mano)';
// un módulo de datos de la app (sin dependencias): sus exportaciones
const data = (f, names) => Function(read(path.join(JS, f)).replace(/^export /gm, '') + '\nreturn { ' + names.join(', ') + ' };')();
const text = v => Array.isArray(v) ? v.join('\n') : v;

/** El motor de la versión de pruebas: el de build.py (motor3d_js), con los parches de extras/motor3d.js. */
const engine = parches => {
  const files = [...read(path.join(ROOT, 'build.py')).match(/^FIG3D_FILES = \(([^)]*)\)$/m)[1].matchAll(/'([^']+)'/g)].map(m => m[1]);
  const END = '})(window);';
  let src = 'export const motor3d = (FIG_MAP, FIG_REG) => {\nconst G = { FIG_MAP, FIG_REG };\n' + files.map(f => {
    const t = read(path.join(ROOT, 'src', 'fig3d', f)).trimEnd();
    if (!t.endsWith(END)) throw new Error(f + ' no acaba en ' + END);
    return t.slice(0, -END.length) + '})(G);';
  }).join('\n') + '\nreturn G.Fig3D;\n};';
  for (const p of parches.filter(x => x.archivo == 'extras/motor3d.js')) {
    const busca = text(p.busca), n = src.split(busca).length - 1;
    if (n != 1) throw new Error('el parche del motor «' + p.para + '» busca un texto que está ' + n + ' veces');
    src = src.replace(busca, () => text(p.pon));
  }
  const motor3d = Function('"use strict";\n' + src.replace('export const motor3d = ', 'return '))();
  const { AN_R, AN_S, AN_H, AN_PA } = data('data/anatomy.js', ['AN_R', 'AN_S', 'AN_H', 'AN_PA']);
  const REG = Function('return ' + read(path.join(JS, 'extras', 'anatomy.js')).match(/^export const MUSCLE_REGIONS = (\{.*\});$/m)[1])();
  return motor3d({ R: AN_R, S: AN_S, H: AN_H, PA: AN_PA }, REG);
};

const parches = () => JSON.parse(read(PARCHES));
const exercises = () => NEW.flatMap(([f, k]) => data(f, [k])[k]);
const make = (F3, e) => F3.make(e.n, e.fig, e.p.split(','), e.s.split(','));
/** El parche de data/figboxes.js con los encuadres de ahora. */
const patchNow = () => {
  const P = parches(), F3 = engine(P.parches);
  const rows = exercises().map(e => {
    const ex = make(F3, e);
    if (!ex) throw new Error('sin figura: ' + e.n + ' (' + e.fig + ')');
    return '  ' + JSON.stringify(e.n) + ': [' + boxesOf(F3, ex).join(', ') + '],';
  });
  return { archivo: BOXES, para: PARA, busca: ANCHOR, pon: [ANCHOR, ...rows] };
};

if (require.main === module) {
  const P = parches();
  const at = P.parches.findIndex(x => x.archivo == BOXES && text(x.busca) == ANCHOR);
  const want = patchNow();
  if (process.argv.includes('--check')) {
    if (at < 0 || JSON.stringify(P.parches[at]) != JSON.stringify(want)) {
      console.error('ERROR: los encuadres de las figuras de la versión de pruebas no están al día (pruebas/parches.json): node tools/pruebas_figuras.js');
      process.exit(1);
    }
    console.log('Encuadres de las figuras de la versión de pruebas al día (' + exercises().length + ' ejercicios)');
  }
  else if (process.argv.includes('--html')) {
    const out = process.argv[process.argv.indexOf('--html') + 1];
    const F3 = engine(P.parches);
    let n = 0;
    const cells = exercises().map(e => {
      const ex = make(F3, e);
      const cam = F3.camera(ex.yaw, ex.pitch), side = F3.camera(ex.side ? ex.side[0] : -72, ex.side ? ex.side[1] : 0);
      const fit = c => { const b = F3.frameBox(ex, c, MOMENTS), k = .06 * Math.max(b[2], b[3]); return [b[0] - k, b[1] - k, b[2] + 2 * k, b[3] + 2 * k].map(v => v.toFixed(1)).join(' '); };
      const row = c => [0, .25, .5, .75, 1].map(t => `<div class="c"><svg width="220" height="220" viewBox="${fit(c)}">${F3.draw(ex, t, c, 'k' + n++)}</svg><i>${t}</i></div>`).join('');
      return `<h3>${e.n} · ${e.fig}</h3><div class="g">${row(cam)}</div><div class="g">${row(side)}</div>`;
    }).join('\n');
    fs.writeFileSync(out, '<!DOCTYPE html><html><head><meta charset="utf-8"><style>body{margin:0;background:#000;color:#ccd;font:12px sans-serif}h3{margin:8px}.g{display:grid;grid-template-columns:repeat(5,220px);gap:6px;padding:6px}.c{background:radial-gradient(120% 90% at 50% 0,#262a3e,#0c0d12 78%);border-radius:10px;position:relative}.c svg{display:block}.c i{position:absolute;right:6px;top:4px;color:#8a90a8;font-style:normal}</style></head><body>'
      + `<svg width="0" height="0" style="position:absolute"><defs>${F3.DEFS}</defs></svg>` + cells + '</body></html>');
    console.log(out);
  }
  else {
    if (at < 0) P.parches.push(want);
    else P.parches[at] = want;
    fs.writeFileSync(PARCHES, JSON.stringify(P, null, 2) + '\n');
    console.log('pruebas/parches.json: los encuadres de ' + exercises().length + ' ejercicios');
  }
}
module.exports = { engine, patchNow };
