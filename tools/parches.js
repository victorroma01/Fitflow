#!/usr/bin/env node
/* StrataFit · versión de pruebas: los parches (pruebas/parches/, un archivo por cosa), para las herramientas y las pruebas que los
   leen. build.py (pruebas_parches) los aplica, en el orden de los nombres de sus archivos, a la copia que compila.
   Uso:  node tools/parches.js              (qué módulos de la app publicada cambia cada cosa, y con cuántos parches)
         node tools/parches.js core/util    (los parches de un módulo: de quién son y para qué) */
const fs = require('fs'), path = require('path');
const { ROOT } = require('./modules');
const DIR = path.join(ROOT, 'pruebas', 'parches');
/** Un texto de un parche: se escribe tal cual o como una lista de líneas. */
const text = v => Array.isArray(v) ? v.join('\n') : String(v || '');
/** Los archivos, en su orden: [{ file: '01-fijos.json', data }]. */
const patchFiles = () => fs.readdirSync(DIR).filter(f => f.endsWith('.json')).sort()
  .map(file => ({ file, data: JSON.parse(fs.readFileSync(path.join(DIR, file), 'utf8')) }));
/** Todos los parches, en el orden en que se aplican: { file, n (su número en el archivo), archivo, para, busca, pon }, con «busca»
    y «pon» en texto. */
const allPatches = () => patchFiles().flatMap(({ file, data }) => (data.parches || []).map((p, i) => ({ ...p, file, n: i + 1, busca: text(p.busca), pon: text(p.pon) })));

if (require.main === module) {
  const want = (process.argv[2] || '').replace(/^src\/js\//, '').replace(/\.js$/, '');
  if (want)
    for (const p of allPatches().filter(x => x.archivo == want + '.js')) console.log(p.file + ', ' + p.n + ' · ' + p.para);
  else
    for (const { file, data } of patchFiles()) {
      const by = new Map();
      for (const p of data.parches) by.set(p.archivo, (by.get(p.archivo) || 0) + 1);
      console.log(file + ' · ' + data.parches.length + ' · ' + data['qué es'] + '\n    ' + [...by].map(([m, n]) => m.replace(/\.js$/, '') + (n > 1 ? ' (' + n + ')' : '')).join(', '));
    }
}
module.exports = { DIR, patchFiles, allPatches, text };
