/* StrataFit · módulos en orden de carga: los «import './…';» de src/js/main.js (lo comparten las herramientas).
   lazyTree() son los que se cargan al usarlos: los import('…') de src/js/core/lazy.js y, de lo que estos importan, lo que
   main.js no importa, que va con ellos (como en build.py: lazy_tree). allModules() son todos. */
const fs = require('fs'), path = require('path');
const ROOT = path.join(__dirname, '..'), JS = path.join(ROOT, 'src', 'js');
const modules = () => fs.readFileSync(path.join(JS, 'main.js'), 'utf8').split('\n').map(l => /^import '\.\/([^']+)';$/.exec(l.trim())).filter(Boolean).map(m => m[1]);
const lazyModules = () => [...fs.readFileSync(path.join(JS, 'core', 'lazy.js'), 'utf8').matchAll(/import\('([^']+)'\)/g)].map(m => path.posix.normalize(path.posix.join('core', m[1])));
const lazyTree = () => {
  const main = new Set(modules()), seen = new Set(), todo = lazyModules();
  for (let k = 0; k < todo.length; k++) {
    const m = todo[k];
    if (seen.has(m) || main.has(m)) continue;
    seen.add(m);
    for (const x of fs.readFileSync(path.join(JS, m), 'utf8').matchAll(/^import (?:[^;]*? from )?'([^']+)';/gm))
      todo.push(path.posix.normalize(path.posix.join(path.posix.dirname(m), x[1])));
  }
  return [...seen];
};
const allModules = () => modules().concat(lazyTree());
module.exports = { ROOT, JS, modules, lazyModules, lazyTree, allModules };
