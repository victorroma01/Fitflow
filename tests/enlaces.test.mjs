/* StrataFit: los enlaces de la documentación, sin navegador. En cada .md del repositorio, un enlace a otro archivo lleva a uno que
   existe, y uno a un apartado (#…), a un título que está en ese documento. Los nombres de los apartados son los que pone GitHub.
   Y ningún documento se ha quedado con las marcas de un conflicto de git sin resolver.
     node --test tests/enlaces.test.mjs */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { existsSync, readFileSync, statSync } from 'node:fs';
import { dirname, join, normalize, relative } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = fileURLToPath(new URL('..', import.meta.url));
/* los de git, y los nuevos que aún no están en él (sin lo que .gitignore deja fuera) */
const docs = execFileSync('git', ['ls-files', '-co', '--exclude-standard', '--', '*.md'], { cwd: ROOT, encoding: 'utf8' }).split('\n').filter(f => f && existsSync(join(ROOT, f)));
/* sin los bloques de código ni lo que va entre comillas invertidas: ahí un «[x](y)» es un ejemplo */
const prose = t => t.replace(/^(```|~~~)[^\n]*\n[\s\S]*?^\1[^\n]*$/gm, '').replace(/`[^`\n]*`/g, m => ' '.repeat(m.length));
/* el nombre que GitHub da a un título: en minúsculas, sin signos y con guiones en lugar de espacios; repetido, con -1, -2… */
const slug = h => h.trim().toLowerCase().replace(/<[^>]*>/g, '').replace(/\[([^\]]*)\]\([^)]*\)/g, '$1').replace(/[^\p{L}\p{N}\p{M} _-]/gu, '').replace(/ /g, '-');
const anchors = new Map();
const anchorsOf = f => {
  if (!anchors.has(f)) {
    const seen = new Map(), out = new Set();
    const t = readFileSync(join(ROOT, f), 'utf8').replace(/^(```|~~~)[^\n]*\n[\s\S]*?^\1[^\n]*$/gm, '');
    for (const [, h] of t.matchAll(/^#{1,6}\s+(.+?)\s*#*$/gm)) {
      const s = slug(h.replace(/`/g, '')), n = seen.get(s) || 0;
      seen.set(s, n + 1);
      out.add(n ? s + '-' + n : s);
    }
    for (const [, id] of t.matchAll(/<a\s+(?:name|id)="([^"]+)"/g)) out.add(id);
    anchors.set(f, out);
  }
  return anchors.get(f);
};

test('ningún documento lleva las marcas de un conflicto sin resolver', () => {
  assert.deepEqual(docs.filter(f => /^(<{7}|>{7}) /m.test(readFileSync(join(ROOT, f), 'utf8'))), []);
});

test('cada enlace de la documentación lleva a algo que existe', () => {
  assert.ok(docs.length > 25, 'se ven los documentos');
  const bad = [];
  for (const f of docs) {
    const t = prose(readFileSync(join(ROOT, f), 'utf8'));
    for (const [, , to] of t.matchAll(/(!?)\[(?:[^\]\[]|\[[^\]]*\])*\]\(<?([^)\s>]+)>?(?:\s+"[^"]*")?\)/g)) {
      if (/^[a-z][a-z0-9+.-]*:/i.test(to)) continue; /* otra web, un correo */
      const [path, hash] = to.split('#');
      const file = path ? normalize(join(dirname(f), decodeURI(path))) : f;
      if (!existsSync(join(ROOT, file))) bad.push(`${f}: ${to} (no existe ${relative('.', file)})`);
      else if (hash && file.endsWith('.md') && statSync(join(ROOT, file)).isFile() && !anchorsOf(file).has(decodeURIComponent(hash)))
        bad.push(`${f}: ${to} (no hay ese apartado)`);
    }
  }
  assert.deepEqual(bad, []);
});
