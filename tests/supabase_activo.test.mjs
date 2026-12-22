/* «Supabase activo» (tools/supabase_activo.mjs, el flujo .github/workflows/supabase-activo.yml), sin red: con un Supabase de mentira
   que contesta lo que toque. Que llama a las cinco funciones de la API con la dirección, la clave y el esquema de la app y sin
   sesión; que rechazar es lo correcto; que contestar sin sesión, la pausa o no contestar terminan con error, y qué se reintenta;
   que no escribe la clave ni la dirección en el registro, que es público; y que el flujo sale cada día, sin secretos.
     node --test tests/supabase_activo.test.mjs */
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { CALLS, ping, settings, summary, TIMES, verdict } from '../tools/supabase_activo.mjs';

const read = p => readFileSync(new URL('../' + p, import.meta.url), 'utf8');
const SRC = read('src/js/nutrition/v5/request.js');
const api = settings(SRC);
const denied = { code: '42501', message: 'Firebase authentication required' };
/* un Supabase de mentira: `reply(fn, vez)` da [código, cuerpo], o lanza (sin red) */
const fake = reply => {
  const calls = [];
  const waits = [];
  const ask = async (url, o) => {
    calls.push({ url, o });
    const fn = url.slice(api.base.length);
    const [status, body] = reply(fn, calls.filter(c => c.url == url).length);
    return { status, json: async () => {
      if (body === undefined)
        throw new SyntaxError('no es JSON');
      return body;
    } };
  };
  return { calls, waits, o: { ask, wait: async ms => waits.push(ms) } };
};

test('la dirección, la clave publicable y el esquema, los de la app', () => {
  assert.match(api.base, /^https:\/\/[a-z]+\.supabase\.co\/rest\/v1\/rpc\/$/);
  assert.match(api.key, /^sb_publishable_/);
  assert.equal(api.schema, 'stratafit_api');
  assert.throws(() => settings(SRC.replace("const KEY = '", "const OTRA = '")), /No encuentro KEY/);
});

test('las cinco funciones que usa la app, ni una más', () => {
  const used = [...SRC.match(/LIBRARY_API = Object\.freeze\(\{([^}]+)\}/)[1].matchAll(/'([a-z_]+_v\d)'/g)].map(m => m[1]);
  assert.deepEqual(CALLS.map(c => c[0]).sort(), used.sort());
});

test('una llamada a cada una, sin sesión, y rechazar es lo correcto', async () => {
  const f = fake(() => [401, denied]);
  const rows = await ping(api, f.o);
  assert.equal(f.calls.length, CALLS.length);
  assert.ok(rows.every(r => r.ok && r.status == 401 && r.tries == 1));
  for (const { url, o } of f.calls) {
    assert.ok(url.startsWith(api.base));
    assert.equal(o.method, 'POST');
    assert.equal(o.headers.apikey, api.key);
    assert.equal(o.headers['Content-Profile'], 'stratafit_api');
    assert.ok(!Object.keys(o.headers).some(h => /authorization/i.test(h)), 'sin token');
  }
  assert.deepEqual(f.waits, CALLS.slice(1).map(() => TIMES.between));
});

test('si una contesta sin sesión, falla: sería un fallo de seguridad', async () => {
  const rows = await ping(api, fake(fn => fn == 'get_food_v1' ? [200, []] : [401, denied]).o);
  assert.deepEqual(rows.filter(r => !r.ok).map(r => r.fn), ['get_food_v1']);
  assert.match(rows.find(r => !r.ok).text, /SIN SESIÓN/);
});

test('en pausa, lo dice y no insiste', async () => {
  const f = fake(() => [540, undefined]);
  const rows = await ping(api, f.o);
  assert.ok(rows.every(r => !r.ok && /en pausa/.test(r.text) && r.tries == 1));
});

test('un fallo pasajero se repite; uno que sigue, falla', async () => {
  const ok = fake((fn, n) => n == 1 ? [503, null] : [401, denied]);
  assert.ok((await ping(api, ok.o)).every(r => r.ok && r.tries == 2));
  const down = fake(() => {
    throw new TypeError('fetch failed');
  });
  const rows = await ping(api, down.o);
  assert.ok(rows.every(r => !r.ok && r.tries == TIMES.tries && r.text == 'no contesta'));
});

test('un rechazo que no es de la base de datos (la clave no vale) no cuenta como correcto', () => {
  assert.equal(verdict(401, { message: 'Invalid API key' }).ok, false);
  assert.equal(verdict(403, denied).ok, true);
  assert.equal(verdict(402, null).ok, false);
  assert.equal(verdict(404, { code: 'PGRST202' }).again, false);
});

test('el resumen, que es público, sin la clave ni la dirección', async () => {
  const text = summary(await ping(api, fake(fn => fn == 'search_foods_v2' ? [540, undefined] : [401, denied]).o));
  assert.ok(!text.includes(api.key) && !text.includes(new URL(api.base).host));
  assert.equal(text.split('\n').filter(l => l.startsWith('| `')).length, CALLS.length);
  assert.match(text, /\*\*Falla\*\*/);
});

test('el flujo sale cada día, a mano y al cambiar, y no lleva secretos', () => {
  const y = read('.github/workflows/supabase-activo.yml');
  assert.match(y, /schedule:\s+- cron: '\d+ \d+ \* \* \*'/);
  assert.match(y, /workflow_dispatch:/);
  assert.match(y, /run: node tools\/supabase_activo\.mjs/);
  assert.ok(!/secrets\./.test(y));
  assert.match(y, /permissions:\s+contents: read/);
});
