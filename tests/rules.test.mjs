// Prueba de las reglas de seguridad de Firestore (firestore.rules) con el emulador de Firebase. En la CI (pruebas.yml):
//   npx firebase emulators:exec --only auth,firestore --project demo-stratafit "node --test tests/rules.test.mjs"
// Habla con el emulador por la misma API REST que la app (cloud/firestore); «Bearer owner» es el acceso de administrador del
// emulador, que no pasa por las reglas (como la cuenta de servicio en GitHub Actions).
import { before, test } from 'node:test';
import assert from 'node:assert/strict';
import { execFile } from 'node:child_process';
import { createServer } from 'node:http';
import { promisify } from 'node:util';

const P = 'demo-stratafit';
const AUTH = 'http://127.0.0.1:9099';
const FS = 'http://127.0.0.1:8080';
const ROOT = 'projects/' + P + '/databases/(default)/documents';
const DOCS = FS + '/v1/' + ROOT;
// el dominio del correo técnico de las cuentas (cloud/config: TECH_DOMAIN) y el de antes de la V1.0.32, que las reglas ya no admiten
// (desde el 25-12-2026: todas las cuentas están en el de ahora)
const NEW = '@stratafit-960ec.firebaseapp.com';
const OLD = '@stratafit.app';

const call = async (url, { method = 'GET', body, token } = {}) => {
  const headers = { 'Content-Type': 'application/json' };
  if (token)
    headers.Authorization = 'Bearer ' + token;
  const r = await fetch(url, { method, headers, body: body === undefined ? undefined : JSON.stringify(body) });
  const t = await r.text();
  let j = {};
  try {
    j = t ? JSON.parse(t) : {};
  }
  catch (e) {
    j = { raw: t };
  }
  return { status: r.status, j };
};
const account = async (email, password = 'contraseña-1', up = true) => {
  const r = await call(AUTH + '/identitytoolkit.googleapis.com/v1/accounts:' + (up ? 'signUp' : 'signInWithPassword') + '?key=x', { method: 'POST', body: { email, password, returnSecureToken: true } });
  assert.equal(r.status, 200, JSON.stringify(r.j));
  return { uid: r.j.localId, t: r.j.idToken };
};
// una cuenta de correo personal (src/js/account/correo): su usuario va como nombre de la cuenta (displayName); el token de
// después de ponerlo lo lleva (name)
const named = async (email, name, password = 'contraseña-1') => {
  const a = await account(email, password);
  const r = await call(AUTH + '/identitytoolkit.googleapis.com/v1/accounts:update?key=x', { method: 'POST', body: { idToken: a.t, displayName: name, returnSecureToken: true } });
  assert.equal(r.status, 200, JSON.stringify(r.j));
  return { uid: a.uid, t: (await account(email, password, false)).t };
};
// lo que lleva un token (su segunda parte)
const claims = t => JSON.parse(Buffer.from(String(t).split('.')[1], 'base64url').toString());
// lo que hace el enlace de Firebase al cambiar el correo de una cuenta (VERIFY_AND_CHANGE_EMAIL), aquí con el acceso de
// administrador del emulador: el correo nuevo, confirmado
const changeEmail = async (who, email) => {
  const r = await call(AUTH + '/identitytoolkit.googleapis.com/v1/projects/' + P + '/accounts:update', { method: 'POST', token: 'owner', body: { localId: who.uid, email, emailVerified: true } });
  assert.equal(r.status, 200, JSON.stringify(r.j));
};
const enc = v => typeof v == 'string' ? { stringValue: v } : typeof v == 'boolean' ? { booleanValue: v } : Number.isInteger(v) ? { integerValue: String(v) } : typeof v == 'number' ? { doubleValue: v } : Array.isArray(v) ? { arrayValue: { values: v.map(enc) } } : v && typeof v == 'object' ? { mapValue: { fields: fields(v) } } : { nullValue: null };
const fields = o => Object.fromEntries(Object.entries(o).map(([k, v]) => [k, enc(v)]));
const get = (path, token) => call(DOCS + '/' + path, { token });
const commit = (token, writes) => call(DOCS + ':commit', { method: 'POST', token, body: { writes } });
const set = (path, data, token, o = {}) => commit(token, [Object.assign({ update: { name: ROOT + '/' + path, fields: fields(data) } }, o.pre ? { currentDocument: o.pre } : {}, o.mask ? { updateMask: { fieldPaths: o.mask } } : {})]);
const del = (path, token) => commit(token, [{ delete: ROOT + '/' + path }]);
const ownerSet = (path, data) => call(DOCS + '/' + path, { method: 'PATCH', token: 'owner', body: { fields: fields(data) } });
const part = (j, extra = {}) => Object.assign({ j, m: Date.now(), r: 'v1', v: 1, d: 'movil1' }, extra);
const allowed = r => r.status == 200;
const denied = r => r.status == 403 || r.status == 401;

let ana, bea, adm, ext, lia, old, mia, nom;
before(async () => {
  await call(FS + '/emulator/v1/projects/' + P + '/databases/(default)/documents', { method: 'DELETE' });
  await call(AUTH + '/emulator/v1/projects/' + P + '/accounts', { method: 'DELETE' });
  ana = await account('ana_1' + NEW);
  bea = await account('bea' + NEW);
  adm = await account('victoradmin_' + NEW);
  ext = await account('alguien@gmail.com');
  lia = await account('lia_5' + NEW);
  old = await named('vieja_1' + OLD, 'Ana_1');
  mia = await named('mia@example.com', 'Mia_2');
  nom = await named('nom@example.com', 'Nombre Apellido');
  const r = await call(AUTH + '/identitytoolkit.googleapis.com/v1/projects/' + P + '/accounts:update', { method: 'POST', token: 'owner', body: { localId: adm.uid, customAttributes: JSON.stringify({ role: 'admin' }) } });
  assert.equal(r.status, 200, JSON.stringify(r.j));
  adm.t = (await account('victoradmin_' + NEW, 'contraseña-1', false)).t;
});

test('perfil: se crea con el usuario de la propia cuenta y nada más', async () => {
  const now = Date.now();
  assert.ok(denied(await set('users/' + ana.uid, { u: 'Otra', ca: now, m: now }, ana.t, { pre: { exists: false } })), 'otro usuario');
  assert.ok(denied(await set('users/' + ana.uid, { u: 'Ana_1', email: 'x@y.z', ca: now, m: now }, ana.t, { pre: { exists: false } })), 'campo de más');
  assert.ok(denied(await set('users/' + bea.uid, { u: 'Ana_1', ca: now, m: now }, ana.t, { pre: { exists: false } })), 'el de otra cuenta');
  assert.ok(allowed(await set('users/' + ana.uid, { u: 'Ana_1', sx: 'F', pr: { theme: 'dark', acc: 2 }, ca: now, m: now }, ana.t, { pre: { exists: false } })));
  assert.ok(allowed(await set('users/' + bea.uid, { u: 'bea', sx: '', pr: {}, ca: now, m: now }, bea.t, { pre: { exists: false } })));
});

test('perfil: lo leen su dueño y el admin (también la lista); nadie más', async () => {
  assert.ok(allowed(await get('users/' + ana.uid, ana.t)));
  assert.ok(denied(await get('users/' + ana.uid, bea.t)));
  assert.ok(allowed(await get('users/' + ana.uid, adm.t)));
  assert.ok(allowed(await get('users', adm.t)), 'el admin lista las cuentas');
  assert.ok(denied(await get('users', ana.t)), 'un usuario no lista las cuentas');
});

test('cuántas cuentas hay, y cuántas con un sexo o un sistema (Administración, versión de pruebas): lo cuenta el admin y nadie más', async () => {
  const count = async (token, field, value) => {
    const where = field ? { where: { fieldFilter: { field: { fieldPath: field }, op: 'EQUAL', value: enc(value) } } } : {};
    const r = await call(DOCS + ':runAggregationQuery', { method: 'POST', token, body: { structuredAggregationQuery: { aggregations: [{ alias: 'n', count: {} }], structuredQuery: { from: [{ collectionId: 'users' }], ...where } } } });
    const x = Array.isArray(r.j) ? r.j.find(y => y.result || y.error) : r.j;
    return x && x.result ? +x.result.aggregateFields.n.integerValue : 'no: ' + (x && x.error ? x.error.status : r.status);
  };
  assert.deepEqual([await count(adm.t), await count(adm.t, 'sx', 'F'), await count(adm.t, 'sx', 'M'), await count(adm.t, 'os', 'ios')], [2, 1, 0, 0]);
  for (const [who, t] of [['un usuario', ana.t], ['una cuenta de correo', mia.t], ['nadie', undefined]])
    assert.match(String(await count(t)), /^no: (PERMISSION_DENIED|403)/, who);
});

test('perfil: sexo y preferencias, sí; cambiar el usuario o ponerse «debe cambiar la contraseña», no', async () => {
  assert.ok(allowed(await set('users/' + ana.uid, { sx: 'M', pr: { theme: 'light' }, m: Date.now() }, ana.t, { mask: ['sx', 'pr', 'm'] })));
  assert.ok(denied(await set('users/' + ana.uid, { u: 'Otra', m: Date.now() }, ana.t, { mask: ['u', 'm'] })), 'usuario');
  assert.ok(denied(await set('users/' + ana.uid, { sx: 'X', m: Date.now() }, ana.t, { mask: ['sx', 'm'] })), 'sexo desconocido');
  assert.ok(denied(await set('users/' + ana.uid, { pr: { email: 'a@b.c' }, m: Date.now() }, ana.t, { mask: ['pr', 'm'] })), 'preferencia desconocida');
  // M6: color propio, reducir animaciones, pestaña al abrir y recorrido visto (cloud/sync, PREF_KEYS)
  const pr = p => set('users/' + ana.uid, { pr: p, m: Date.now() }, ana.t, { mask: ['pr', 'm'] });
  assert.ok(allowed(await pr({ theme: 'dark', acc: -1, acx: '#ff2d55', rm: 1, st0: 2, tour: 1 })), 'las preferencias nuevas');
  assert.ok(denied(await pr({ acx: 'rojo' })), 'color propio que no es #rrggbb');
  assert.ok(denied(await pr({ acx: '#ff2d55' + 'x'.repeat(500) })), 'color propio con texto de más');
  assert.ok(denied(await pr({ st0: 7 })), 'pestaña que no existe');
  assert.ok(denied(await pr({ tour: 'sí' })), 'recorrido visto con otro valor');
  assert.ok(denied(await pr({ rm: 5 })), 'reducir animaciones con otro valor');
  // V1.0.1 (T-28): el sistema del último móvil, solo uno de los tres valores
  assert.ok(allowed(await set('users/' + ana.uid, { os: 'ios' }, ana.t, { mask: ['os'] })), 'sistema del móvil');
  assert.ok(allowed(await set('users/' + ana.uid, { os: 'android' }, ana.t, { mask: ['os'] })), 'otro sistema');
  assert.ok(denied(await set('users/' + ana.uid, { os: 'windows' }, ana.t, { mask: ['os'] })), 'sistema desconocido');
  assert.ok(denied(await set('users/' + ana.uid, { os: 'ios' }, bea.t, { mask: ['os'] })), 'el sistema de otra cuenta');
  assert.ok(denied(await set('users/' + ana.uid, { ro: 'admin', m: Date.now() }, ana.t, { mask: ['ro', 'm'] })), 'rol');
  assert.ok(denied(await set('users/' + ana.uid, { mc: true, m: Date.now() }, ana.t, { mask: ['mc', 'm'] })), 'mc a true');
  assert.ok(allowed(await ownerSet('users/' + ana.uid, { u: 'Ana_1', sx: 'M', pr: { theme: 'light' }, ca: 1, m: 2, mc: true })), 'GitHub Actions pone mc');
  assert.ok(allowed(await set('users/' + ana.uid, { pr: { theme: 'dark' }, m: Date.now() }, ana.t, { mask: ['pr', 'm'] })), 'con mc puesto, el resto se cambia igual');
  assert.ok(allowed(await set('users/' + ana.uid, { mc: false, m: Date.now() }, ana.t, { mask: ['mc', 'm'] })), 'quitarlo tras cambiar la contraseña');
  assert.ok(denied(await del('users/' + ana.uid, bea.t)), 'el perfil de otra cuenta no se borra');
});

test('perfil: la constancia de lo aceptado (condiciones y consentimiento), con su forma; con el perfil, la lee el admin', async () => {
  // V1.0.4 (cloud/consent): t, las condiciones de uso; h, el consentimiento para los datos de salud. De cada una, la versión
  // del texto, cuándo y, en el consentimiento, su estado (1 dado, 0 retirado) y, retirado, cuándo se había dado
  const cs = c => set('users/' + ana.uid, { cs: c }, ana.t, { mask: ['cs'] });
  const now = Date.now();
  assert.ok(allowed(await cs({ t: { v: '1.0', at: now }, h: { v: '1.0', at: now, st: 1 } })), 'aceptar y consentir');
  assert.ok(allowed(await cs({ t: { v: '1.0', at: now }, h: { v: '1.0', at: now + 5, st: 0, ga: now } })), 'retirar el consentimiento');
  assert.ok(allowed(await cs({ t: { v: '1.0', at: now } })), 'solo las condiciones');
  assert.ok(denied(await cs({ t: { v: '1.0', at: now }, x: { v: '1.0', at: now } })), 'otra cosa aceptada');
  assert.ok(denied(await cs({ t: { v: '1.0', at: now, ip: '1.2.3.4' } })), 'un dato de más en una marca');
  assert.ok(denied(await cs({ t: { v: 10, at: now } })), 'versión que no es texto');
  assert.ok(denied(await cs({ t: { v: '', at: now } })), 'versión vacía');
  assert.ok(denied(await cs({ t: { v: 'x'.repeat(13), at: now } })), 'versión larguísima');
  assert.ok(denied(await cs({ t: { v: '1.0', at: 'hoy' } })), 'momento que no es un número');
  assert.ok(denied(await cs({ t: { v: '1.0' } })), 'sin momento');
  assert.ok(denied(await cs({ h: { v: '1.0', at: now, st: 2 } })), 'estado desconocido');
  assert.ok(denied(await cs({ h: { v: '1.0', at: now, st: 0, ga: 'ayer' } })), 'cuándo se dio, que no es un número');
  assert.ok(denied(await cs('aceptado')), 'que no es un mapa');
  assert.ok(denied(await set('users/' + ana.uid, { cs: { t: { v: '1.0', at: now } } }, bea.t, { mask: ['cs'] })), 'la de otra cuenta');
  assert.ok(denied(await set('users/' + ana.uid, { cs: { t: { v: '1.0', at: now } } }, adm.t, { mask: ['cs'] })), 'ni el admin la de otra cuenta');
  assert.ok(allowed(await cs({ t: { v: '1.0', at: now }, h: { v: '1.0', at: now, st: 1 } })));
  const seen = await get('users/' + ana.uid, adm.t);
  assert.ok(allowed(seen), 'el admin lee el perfil');
  assert.equal(seen.j.fields.cs.mapValue.fields.h.mapValue.fields.st.integerValue, '1', 'con lo aceptado');
  assert.ok(allowed(await set('users/' + ana.uid, { sx: 'F', m: Date.now() }, ana.t, { mask: ['sx', 'm'] })), 'con ella puesta, el resto del perfil se cambia igual');
  // al crear el perfil no va: la app lo crea primero y la anota después, en una escritura aparte (cloud/consent: syncConsent)
  assert.ok(denied(await set('users/' + lia.uid, { u: 'Lia_5', ca: now, m: now, cs: { t: { v: '1.0', at: now } } }, lia.t, { pre: { exists: false } })), 'al crear el perfil');
  assert.equal((await get('users/' + lia.uid, lia.t)).status, 404, 'y el perfil no se ha creado');
});

test('partes del estado: cada cuenta las suyas, con la forma de la app', async () => {
  const core = 'users/' + ana.uid + '/data/core';
  assert.ok(allowed(await set(core, part('{"plan":[]}'), ana.t)));
  assert.ok(allowed(await get(core, ana.t)));
  assert.ok(denied(await get(core, bea.t)), 'otra cuenta no lo lee');
  assert.ok(denied(await get(core, adm.t)), 'el admin tampoco: nunca ve los datos');
  assert.ok(denied(await set(core, part('{}'), bea.t)), 'otra cuenta no lo escribe');
  assert.ok(denied(await set(core, part('{}', { x: 1 }), ana.t)), 'campo de más');
  assert.ok(denied(await set(core, Object.assign(part('{}'), { j: 5 }), ana.t)), 'j no es texto');
  assert.ok(denied(await set(core, part('x'.repeat(1000001)), ana.t)), 'más de 1 MB');
  assert.ok(denied(await set('users/' + ana.uid + '/data/otra', part('{}'), ana.t)), 'otro documento en data');
  assert.ok(allowed(await set('users/' + ana.uid + '/data/index', { p: { core: 'v1', 'logs:2026': 'v2' }, m: Date.now(), d: 'movil1' }, ana.t)));
  assert.ok(denied(await set('users/' + ana.uid + '/data/index', { p: {}, m: Date.now(), d: 'movil1', j: 'x' }, ana.t)), 'índice con campo de más');
});

test('entrenos, historial y comidas: solo documentos por año o por mes', async () => {
  const u = 'users/' + ana.uid + '/';
  assert.ok(allowed(await set(u + 'logs/2026', part('[]'), ana.t)));
  assert.ok(allowed(await set(u + 'hist/otros', part('{}'), ana.t)));
  assert.ok(allowed(await set(u + 'meals/2026-11', part('{}'), ana.t)));
  assert.ok(denied(await set(u + 'logs/abc', part('[]'), ana.t)));
  assert.ok(denied(await set(u + 'meals/2026', part('{}'), ana.t)));
  assert.ok(denied(await set(u + 'otra/2026', part('{}'), ana.t)), 'otra colección');
  assert.ok(denied(await get(u + 'logs/2026', bea.t)));
  assert.ok(denied(await del(u + 'logs/2026', bea.t)), 'otra cuenta no borra');
  assert.ok(allowed(await del(u + 'logs/2026', ana.t)), 'la propia, sí');
});

// una sola cuenta no puede llenar el espacio gratuito, que es de todas; y a nadie se le para la sincronización por un cardio con una
// fecha antigua o por un móvil con el reloj mal
test('tamaños: enteras, las partes de los años en los que hay app; las demás, un tope bajo', async () => {
  const u = 'users/' + ana.uid + '/';
  const y = new Date().getUTCFullYear();
  const size = n => part('x'.repeat(n));
  // 900.000 es lo más que sube la app en un documento (cloud/sync: push)
  for (const id of ['logs/2026', 'logs/' + y, 'logs/' + (y + 1), 'hist/' + y, 'meals/2026-01', 'meals/' + y + '-12', 'meals/' + (y + 1) + '-12'])
    assert.ok(allowed(await set(u + id, size(900000), ana.t)), id + ', entera');
  for (const [id, max] of [['logs/2025', 1e5], ['logs/1998', 1e5], ['logs/' + (y + 2), 1e5], ['logs/otros', 1e5], ['hist/2019', 1e5], ['logs/0026', 1000], ['logs/2199', 1000], ['meals/2025-12', 5e4], ['meals/1970-01', 5e4], ['meals/' + (y + 2) + '-01', 5e4], ['meals/otros', 5e4]]) {
    assert.ok(allowed(await set(u + id, size(max), ana.t)), id + ', con ' + max);
    assert.ok(denied(await set(u + id, size(max + 1), ana.t)), id + ', con uno más');
  }
  for (const id of ['meals/' + y + '-13', 'meals/' + y + '-00', 'meals/0026-12', 'meals/2150-01', 'logs/20261', 'hist/-2026'])
    assert.ok(denied(await set(u + id, size(10), ana.t)), id + ', que la app no puede tener');
  // un documento guardado antes con un nombre que ya no vale se puede borrar: la cuenta se elimina entera
  assert.ok(allowed(await ownerSet(u + 'meals/0026-12', part('{}'))));
  assert.ok(denied(await del(u + 'meals/0026-12', bea.t)), 'no por otra cuenta');
  assert.ok(allowed(await del(u + 'meals/0026-12', ana.t)), 'sí por la suya');
});

test('una copia grande, restaurada de una vez: trescientos documentos en una sola escritura', async () => {
  const u = 'users/' + bea.uid + '/';
  const ids = [];
  for (let y = 2002; ids.length < 260; y++)
    for (let m = 1; m <= 12; m++)
      ids.push('meals/' + y + '-' + String(m).padStart(2, '0'));
  for (let y = 2010; ids.length < 298; y++)
    ids.push('logs/' + y, 'hist/' + y);
  const p = Object.fromEntries(ids.map(x => [x.replace('/', ':'), 'v1']));
  const writes = ids.concat('data/core').map(id => ({ update: { name: ROOT + '/' + u + id, fields: fields(part('{}')) } }));
  writes.push({ update: { name: ROOT + '/' + u + 'data/index', fields: fields({ p, m: Date.now(), d: 'movil1' }) } });
  assert.ok(writes.length >= 300, String(writes.length));
  const r = await commit(bea.t, writes);
  assert.ok(allowed(r), JSON.stringify(r.j).slice(0, 400));
  assert.ok(allowed(await commit(bea.t, ids.map(id => ({ delete: ROOT + '/' + u + id })))), 'y borrada igual');
});

test('foto de perfil: solo private/avatar, de 150 KB como mucho, y solo la ve su dueño', async () => {
  const u = 'users/' + ana.uid + '/private/';
  assert.ok(allowed(await set(u + 'avatar', part(JSON.stringify({ img: 'data:image/jpeg;base64,AAAA', pc: 1 })), ana.t)));
  assert.ok(denied(await get(u + 'avatar', adm.t)), 'el admin no la ve');
  assert.ok(denied(await set(u + 'otra', part('{}'), ana.t)));
  assert.ok(denied(await set(u + 'avatar', part('x'.repeat(150001)), ana.t)));
});

test('adminInbox: solo el admin la lee y la borra; desde la app no se crea', async () => {
  assert.ok(allowed(await ownerSet('adminInbox/r1', { u: 'Ana_1', p: 'Temporal-1', t: 1, exp: Date.now() + 864e5 })), 'GitHub Actions la crea');
  assert.ok(allowed(await get('adminInbox', adm.t)));
  assert.ok(denied(await get('adminInbox/r1', ana.t)));
  assert.ok(denied(await get('adminInbox', ana.t)));
  assert.ok(denied(await set('adminInbox/r2', { u: 'x', p: 'y', exp: 1 }, adm.t)), 'ni el admin la crea desde la app');
  assert.ok(allowed(await del('adminInbox/r1', adm.t)));
});

test('cuentas con otro correo y sin un usuario como nombre, y peticiones sin sesión: nada', async () => {
  assert.ok(denied(await set('users/' + ext.uid, { u: 'alguien', ca: 1, m: 1 }, ext.t, { pre: { exists: false } })));
  assert.ok(denied(await get('users/' + ext.uid, ext.t)));
  assert.ok(denied(await set('users/' + ext.uid + '/data/core', part('{}'), ext.t)));
  assert.equal(claims(nom.t).name, 'Nombre Apellido');
  assert.ok(denied(await set('users/' + nom.uid, { u: 'Nombre Apellido', ca: 1, m: 1 }, nom.t, { pre: { exists: false } })), 'un nombre que no es un usuario');
  assert.ok(denied(await get('users/' + nom.uid, nom.t)));
  assert.ok(denied(await set('users/' + nom.uid + '/data/core', part('{}'), nom.t)));
  assert.ok(denied(await get('users/' + ana.uid)));
  assert.ok(denied(await get('adminInbox')));
});

test('copia de seguridad en la nube: meta y trozos c0…c23, solo de su dueño y con su forma', async () => {
  const u = 'users/' + ana.uid + '/backup/';
  const meta = { at: Date.now(), v: '1.0.0', n: 2, z: true, sz: 10, h: 'abc123', lg: 4, md: 9 };
  assert.ok(allowed(await commit(ana.t, [
    { update: { name: ROOT + '/' + u + 'c0', fields: fields({ j: 'H4sI', i: 0 }) } },
    { update: { name: ROOT + '/' + u + 'c1', fields: fields({ j: 'AAAA', i: 1 }) } },
    { update: { name: ROOT + '/' + u + 'meta', fields: fields(meta) } }
  ])), 'la copia entera en una escritura');
  assert.ok(allowed(await get(u + 'meta', ana.t)));
  assert.ok(allowed(await get(u + 'c1', ana.t)));
  assert.ok(denied(await get(u + 'meta', bea.t)), 'otra cuenta no la lee');
  assert.ok(denied(await get(u + 'meta', adm.t)), 'el admin tampoco');
  assert.ok(denied(await set(u + 'c0', { j: 'x', i: 0 }, bea.t)), 'otra cuenta no la escribe');
  assert.ok(denied(await set(u + 'meta', Object.assign({}, meta, { n: 25 }), ana.t)), 'más de 24 trozos');
  assert.ok(denied(await set(u + 'meta', Object.assign({}, meta, { email: 'a@b.c' }), ana.t)), 'campo de más');
  assert.ok(denied(await set(u + 'c24', { j: 'x', i: 24 }, ana.t)), 'el trozo 24 no existe');
  assert.ok(denied(await set(u + 'otra', { j: 'x', i: 0 }, ana.t)), 'otro documento');
  assert.ok(denied(await set(u + 'c2', { j: 'x'.repeat(300001), i: 2 }, ana.t)), 'trozo de más de 300.000');
  assert.ok(allowed(await del(u + 'c1', ana.t)), 'su dueño borra lo que sobra');
});

const report = (who, user, extra = {}) => {
  const ca = Date.now();
  return [who.uid + '-' + ca, Object.assign({ uid: who.uid, u: user, k: 'f', a: 'Algo se ve mal', t: 'Al abrir Nutrición no sale nada', dx: 'Versión 1.0.0', v: '1.0.0', ca, st: 'p', m: ca }, extra)];
};
test('fallos y sugerencias: cada cuenta crea los suyos, pendientes y con su usuario', async () => {
  const [id, d] = report(ana, 'Ana_1');
  assert.ok(allowed(await set('reports/' + id, d, ana.t, { pre: { exists: false } })));
  const [id2, d2] = report(ana, 'Ana_1', { k: 's', a: '', dx: '' });
  assert.ok(allowed(await set('reports/' + id2, d2, ana.t, { pre: { exists: false } })), 'una sugerencia');
  const [idp, dp] = report(ana, 'Ana_1', { k: 'p', a: '', dx: '', ca: d2.ca + 1, m: d2.ca + 1 });
  assert.ok(allowed(await set('reports/' + ana.uid + '-' + dp.ca, dp, ana.t, { pre: { exists: false } })), 'una consulta de privacidad (V1.0.4): ' + idp);
  const [id3, d3] = report(ana, 'bea');
  assert.ok(denied(await set('reports/' + id3, d3, ana.t)), 'con el usuario de otra cuenta');
  const [, d4] = report(ana, 'Ana_1');
  assert.ok(denied(await set('reports/' + bea.uid + '-' + d4.ca, d4, ana.t)), 'con el id de otra cuenta');
  const [id5, d5] = report(ana, 'Ana_1', { st: 'a' });
  assert.ok(denied(await set('reports/' + id5, d5, ana.t)), 'ya arreglado');
  const [id6, d6] = report(ana, 'Ana_1', { rp: 'Solucionado' });
  assert.ok(denied(await set('reports/' + id6, d6, ana.t)), 'con respuesta');
  const [id7, d7] = report(ana, 'Ana_1', { k: 'x' });
  assert.ok(denied(await set('reports/' + id7, d7, ana.t)), 'tipo desconocido');
  const [id8, d8] = report(ana, 'Ana_1', { t: 'corto' });
  assert.ok(denied(await set('reports/' + id8, d8, ana.t)), 'texto de menos de 10');
  const [id9, d9] = report(ana, 'Ana_1', { t: 'x'.repeat(1501) });
  assert.ok(denied(await set('reports/' + id9, d9, ana.t)), 'texto de más de 1500');
  const [id10, d10] = report(ana, 'Ana_1', { tel: '600' });
  assert.ok(denied(await set('reports/' + id10, d10, ana.t)), 'campo de más');
  const [id11, d11] = report(ext, 'alguien');
  assert.ok(denied(await set('reports/' + id11, d11, ext.t)), 'cuenta sin correo técnico');
});

test('fallos y sugerencias: cada uno lee los suyos; el admin, todos, y solo cambia el estado y la respuesta', async () => {
  const [id, d] = report(bea, 'bea');
  assert.ok(allowed(await set('reports/' + id, d, bea.t, { pre: { exists: false } })));
  assert.ok(allowed(await get('reports/' + id, bea.t)), 'quien lo envió');
  assert.ok(denied(await get('reports/' + id, ana.t)), 'otra cuenta');
  assert.equal((await get('reports/' + bea.uid + '-1', bea.t)).status, 404, 'uno que no existe: no encontrado, no denegado (la app pregunta por los suyos)');
  assert.ok(denied(await get('reports', bea.t)), 'un usuario no lista los de todos');
  assert.ok(allowed(await get('reports', adm.t)), 'el admin los lista');
  assert.ok(allowed(await get('reports/' + id, adm.t)));
  assert.ok(denied(await set('reports/' + id, { st: 'a', m: Date.now() }, bea.t, { mask: ['st', 'm'] })), 'el usuario no cambia el estado');
  assert.ok(denied(await set('reports/' + id, { t: 'Ya no pasa nada raro', m: Date.now() }, bea.t, { mask: ['t', 'm'] })), 'ni el texto');
  assert.ok(allowed(await set('reports/' + id, { st: 'v', sa: Date.now(), m: Date.now() }, adm.t, { mask: ['st', 'sa', 'm'], pre: { exists: true } })), 'visto');
  assert.ok(allowed(await set('reports/' + id, { st: 'a', rp: 'Arreglado en la 1.0.1', ra: Date.now(), m: Date.now() }, adm.t, { mask: ['st', 'rp', 'ra', 'm'] })), 'arreglado y contestado');
  assert.ok(denied(await set('reports/' + id, { st: 'x', m: Date.now() }, adm.t, { mask: ['st', 'm'] })), 'estado desconocido');
  assert.ok(denied(await set('reports/' + id, { t: 'Otra cosa distinta', m: Date.now() }, adm.t, { mask: ['t', 'm'] })), 'el admin no cambia el texto');
  assert.ok(denied(await set('reports/' + id, { rp: 'x'.repeat(1501), m: Date.now() }, adm.t, { mask: ['rp', 'm'] })), 'respuesta de más de 1500');
  assert.ok(denied(await del('reports/' + id, ana.t)), 'otra cuenta no lo borra');
  assert.ok(allowed(await del('reports/' + id, adm.t)), 'el admin, sí');
});

// los avisos de una cuenta, pedidos como los pide la app al eliminarla (cloud/firestore: queryDocs)
const reportsOf = (uid, token) => call(DOCS + ':runQuery', { method: 'POST', token, body: { structuredQuery: { from: [{ collectionId: 'reports' }], where: { fieldFilter: { field: { fieldPath: 'uid' }, op: 'EQUAL', value: { stringValue: uid } } }, limit: 500 } } });
// (una consulta denegada puede llegar como error HTTP o, al ir por partes, como un error dentro de la respuesta)
const refused = r => denied(r) || Array.isArray(r.j) && r.j.some(x => x && x.error);
const found = r => (Array.isArray(r.j) ? r.j : []).filter(x => x && x.document).map(x => x.document.name.split('/').pop());
test('«Eliminar cuenta»: cada cuenta encuentra y borra sus avisos, y solo los suyos', async () => {
  const [a1, d1] = report(ana, 'Ana_1', { ca: Date.now() + 50, m: Date.now() + 50 });
  const ida = ana.uid + '-' + d1.ca;
  assert.ok(allowed(await set('reports/' + ida, d1, ana.t, { pre: { exists: false } })), a1);
  const [idb, db] = report(bea, 'bea');
  assert.ok(allowed(await set('reports/' + idb, db, bea.t, { pre: { exists: false } })));
  const mine = await reportsOf(ana.uid, ana.t);
  assert.ok(allowed(mine) && !refused(mine), 'pedir los propios: ' + JSON.stringify(mine.j).slice(0, 200));
  assert.ok(found(mine).includes(ida) && found(mine).every(x => x.startsWith(ana.uid + '-')), 'salen los suyos y ninguno de otra cuenta: ' + found(mine));
  assert.ok(refused(await reportsOf(bea.uid, ana.t)), 'pedir los de otra cuenta');
  assert.ok(refused(await call(DOCS + ':runQuery', { method: 'POST', token: ana.t, body: { structuredQuery: { from: [{ collectionId: 'reports' }], limit: 500 } } })), 'pedirlos todos');
  assert.ok(refused(await reportsOf(ana.uid)), 'sin sesión');
  const all = await reportsOf(bea.uid, adm.t);
  assert.ok(allowed(all) && !refused(all) && found(all).includes(idb), 'el admin, los de cualquiera');
  assert.ok(denied(await del('reports/' + idb, ana.t)), 'no borra el de otra cuenta');
  for (const id of found(mine))
    assert.ok(allowed(await del('reports/' + id, ana.t)), 'borra cada uno de los suyos');
  assert.deepEqual(found(await reportsOf(ana.uid, ana.t)), [], 'y no le queda ninguno');
  assert.ok(allowed(await get('reports/' + idb, bea.t)), 'el de la otra cuenta sigue');
});

// el chat de Contacto (versión de pruebas, desde el 25-12-2026: src/js/system/contacto). La conversación `m` ([quién, texto, cuándo]…), con
// lo último de `m` al final
const talk = (u, m, extra = {}) => {
  const [w, , at] = m[m.length - 1];
  return Object.assign({ u, m: m.map(([w, t, at]) => ({ w, t, at })), at, p: w == 'u' ? 'a' : 'u' }, extra);
};
const FIRST = { pre: { exists: false } };
test('chat de Contacto: lo empieza su cuenta, con un mensaje suyo y con su usuario', async () => {
  const id = 'chats/' + ana.uid;
  const hi = [['u', 'Hola, tengo una duda', 1]];
  assert.equal((await get(id, ana.t)).status, 404, 'sin conversación: no encontrada, no denegada (la app lo pregunta)');
  for (const [d, why] of [
    [talk('bea', hi), 'con el usuario de otra cuenta'],
    [talk('Ana_1', [['a', 'Hola', 1]]), 'con un mensaje de la administración'],
    [talk('Ana_1', hi, { p: 'u' }), 'como si lo que falta por leer fuera suyo'],
    [talk('Ana_1', hi, { at: 2 }), 'con otra hora'],
    [talk('Ana_1', hi, { x: 1 }), 'con un campo de más'],
    [talk('Ana_1', [...hi, ['u', 'Y otra', 2]]), 'con dos mensajes de golpe'],
    [talk('Ana_1', hi, { m: [] }), 'sin ninguno'],
    [talk('Ana_1', hi, { m: 'H' }), 'con otra cosa en lugar de los mensajes'],
    [talk('Ana_1', [['u', '', 1]]), 'con un mensaje vacío'],
    [talk('Ana_1', [['u', 'x'.repeat(1001), 1]]), 'con uno de más de 1000 letras'],
    [talk('Ana_1', hi, { m: [{ w: 'u', t: 'Hola', at: 1, y: 1 }] }), 'con un mensaje con algo de más']
  ])
    assert.ok(denied(await set(id, d, ana.t, FIRST)), why);
  assert.ok(denied(await set(id, talk('Ana_1', hi), bea.t, FIRST)), 'otra cuenta no la empieza');
  assert.ok(denied(await set(id, talk('Ana_1', hi), adm.t, FIRST)), 'el admin, tampoco');
  assert.ok(denied(await set(id, talk('Ana_1', hi), ext.t, FIRST)), 'ni una cuenta sin usuario');
  assert.ok(denied(await set(id, talk('Ana_1', hi), undefined, FIRST)), 'ni nadie sin sesión');
  assert.ok(allowed(await set(id, talk('Ana_1', [['u', 'á'.repeat(1000), 1]]), ana.t, FIRST)), 'la suya, sí, también con el mensaje más largo');
  assert.ok(allowed(await del(id, ana.t)), 'y la borra');
});
test('chat de Contacto: cada parte añade los suyos, de uno en uno, y ninguna toca lo ya escrito', async () => {
  const id = 'chats/' + bea.uid;
  const m = [['u', 'Hola', 1]];
  assert.ok(allowed(await set(id, talk('bea', m), bea.t, FIRST)));
  assert.ok(denied(await get(id, ana.t)), 'otra cuenta no la lee');
  assert.ok(denied(await get('chats', bea.t)), 'ni nadie lista las de todos');
  assert.ok(allowed(await get(id, bea.t)) && allowed(await get(id, adm.t)), 'la leen su cuenta y el admin');
  assert.ok(allowed(await get(id + '?mask.fieldPaths=p', bea.t)), 'también solo quién tiene algo sin leer');
  const bad = [
    [talk('bea', [...m, ['a', 'Soy la administración', 2]]), bea.t, 'el usuario no escribe como la administración'],
    [talk('bea', [...m, ['u', 'Soy bea', 2]]), adm.t, 'ni la administración como el usuario'],
    [talk('bea', [...m, ['u', 'Yo también', 2]]), ana.t, 'otra cuenta no escribe'],
    [talk('bea', [['u', 'No he dicho eso', 1], ['u', 'Otra cosa', 2]]), bea.t, 'el usuario no cambia lo que escribió'],
    [talk('bea', [['u', 'Me rindo', 1], ['a', 'Vale', 2]]), adm.t, 'ni la administración lo del usuario'],
    [talk('bea', [['u', 'Solo queda este', 2]]), bea.t, 'ni quita los de antes'],
    [talk('bea', [...m, ['u', 'Uno', 2], ['u', 'Dos', 3]]), bea.t, 'ni dos de golpe'],
    [talk('Ana_1', [...m, ['u', 'Con otro nombre', 2]]), bea.t, 'ni cambia el usuario'],
    [talk('bea', [...m, ['a', 'Hola', 2]], { p: '' }), adm.t, 'ni se da por leído lo que se acaba de escribir'],
    [talk('bea', m, { p: '' }), bea.t, 'el usuario no marca como leído lo de la administración']
  ];
  for (const [d, t, why] of bad)
    assert.ok(denied(await set(id, d, t)), why);
  assert.ok(allowed(await set(id, { p: '' }, adm.t, { mask: ['p'], pre: { exists: true } })), 'el admin lo ha leído');
  assert.ok(denied(await set(id, { p: 'a' }, adm.t, { mask: ['p'] })), 'y no lo vuelve a poner sin leer');
  m.push(['a', 'Hola, bea. ¿Qué necesitas?', 2]);
  assert.ok(allowed(await set(id, talk('bea', m), adm.t)), 'y contesta');
  assert.ok(denied(await set(id, { p: '' }, adm.t, { mask: ['p'] })), 'lo que ha escrito él lo marca el usuario');
  assert.ok(denied(await set(id, { p: '', at: 9 }, bea.t, { mask: ['p', 'at'] })), 'que al leer no cambia nada más');
  assert.ok(allowed(await set(id, { p: '' }, bea.t, { mask: ['p'] })), 'leído');
  m.push(['u', 'Cambiar de programa', 3]);
  assert.ok(allowed(await set(id, talk('bea', m), bea.t)), 'y sigue');
  m.push(['u', 'Y ya está', 4]);
  assert.ok(allowed(await set(id, talk('bea', m), bea.t)), 'dos seguidos, de uno en uno');
  assert.ok(denied(await del(id, ana.t)), 'otra cuenta no la borra');
  assert.ok(allowed(await del(id, adm.t)), 'el admin, sí');
});
test('chat de Contacto: con 200 mensajes, los más antiguos dejan sitio; y si la conversación ha cambiado, no se pisa', async () => {
  const id = 'chats/' + bea.uid;
  const m = Array.from({ length: 199 }, (x, i) => [i % 2 ? 'a' : 'u', 'x'.repeat(1000), i + 1]);
  assert.ok(allowed(await ownerSet(id, talk('bea', m))));
  m.push(['u', 'El 200', 200]);
  assert.ok(allowed(await set(id, talk('bea', m), bea.t)), 'hasta 200 caben');
  assert.ok(denied(await set(id, talk('bea', [...m, ['u', 'Uno más', 201]]), bea.t)), 'el 201, no');
  assert.ok(denied(await set(id, talk('bea', [...m.slice(-50), ['u', 'Uno más', 201]]), bea.t)), 'ni quitar más de la mitad');
  assert.ok(denied(await set(id, talk('bea', [...m.slice(0, 150), ['u', 'Uno más', 201]]), bea.t)), 'ni quitar los últimos');
  assert.ok(allowed(await set(id, talk('bea', [...m.slice(-150), ['u', 'Uno más', 201]]), bea.t)), 'los 150 últimos y el nuevo');
  // dos a la vez: el segundo parte de una versión que ya no es la de la nube, y la app la vuelve a leer (addMessage)
  const now = (await get(id, bea.t)).j;
  const L = [...m.slice(-150), ['u', 'Uno más', 201]];
  assert.ok(allowed(await set(id, talk('bea', [...L, ['a', 'Dime', 202]]), adm.t, { pre: { updateTime: now.updateTime } })));
  const late = await set(id, talk('bea', [...L, ['u', 'Y otra cosa', 203]]), bea.t, { pre: { updateTime: now.updateTime } });
  assert.ok(late.status != 200, 'con la versión de antes, no');
  assert.match(late.j.error.status, /^(FAILED_PRECONDITION|PERMISSION_DENIED|ABORTED)$/, 'y lo dice con uno de los códigos que la app entiende: ' + JSON.stringify(late.j).slice(0, 300));
  assert.ok(allowed(await del(id, bea.t)));
});
// las que esperan respuesta, como las pide la app para el admin
const waiting = token => call(DOCS + ':runQuery', { method: 'POST', token, body: { structuredQuery: { from: [{ collectionId: 'chats' }], where: { fieldFilter: { field: { fieldPath: 'p' }, op: 'EQUAL', value: { stringValue: 'a' } } }, limit: 500 } } });
test('chat de Contacto: el admin ve las de todos y cuáles esperan; una cuenta de correo firma con su arroba', async () => {
  const cam = await named('cam@example.com', 'Cam_6');
  assert.ok(denied(await set('chats/' + cam.uid, talk('@Cam_6', [['u', 'Hola', 1]]), cam.t, FIRST)), 'antes de tener perfil, no');
  assert.ok(allowed(await set('users/' + cam.uid, { u: '@Cam_6', ca: 1, m: 1 }, cam.t, FIRST)));
  assert.ok(denied(await set('chats/' + cam.uid, talk('Cam_6', [['u', 'Hola', 1]]), cam.t, FIRST)), 'sin la arroba, parecería una cuenta de usuario');
  assert.ok(allowed(await set('chats/' + cam.uid, talk('@Cam_6', [['u', 'Hola', 1]]), cam.t, FIRST)));
  assert.ok(allowed(await set('chats/' + lia.uid, talk('Lia_5', [['u', 'Hola', 1]]), lia.t, FIRST)));
  const all = await get('chats', adm.t);
  assert.ok(allowed(all) && all.j.documents.length >= 2, 'la lista');
  const r = await waiting(adm.t);
  assert.ok(!refused(r) && found(r).includes(cam.uid) && found(r).includes(lia.uid), 'las que esperan');
  assert.ok(refused(await waiting(cam.t)), 'una cuenta no las pide');
  assert.ok(allowed(await set('chats/' + cam.uid, { p: '' }, adm.t, { mask: ['p'] })));
  assert.deepEqual(found(await waiting(adm.t)).filter(x => [cam.uid, lia.uid].includes(x)), [lia.uid], 'leída, ya no espera');
  assert.ok(allowed(await del('chats/' + cam.uid, cam.t)) && allowed(await del('chats/' + lia.uid, lia.t)));
  assert.ok(allowed(await del('chats/' + lia.uid, lia.t)), 'borrar una que ya no está no falla: «Eliminar cuenta» se puede repetir');
});

// los productos de la Librería que corrigen los usuarios (src/js/nutrition/verificar). Los ocho valores de una etiqueta van en décimas de
// kcal y centésimas de gramo: energía, grasas, saturadas, hidratos, azúcares, fibra, proteínas y sal
const CREAM = [5390, 3090, 1060, 5750, 5630, 340, 630, 11];
const product = (who, u, more = {}) => ({ uid: who.uid, u, c: '3017620422003', n: 'Crema de cacao', b: 'Una marca', g: 'g', l: CREAM, p: CREAM.with(3, 5800), k: 'c', at: 1, st: 'p', ...more });
const send = (who, slot, data) => set('foodReviews/' + who.uid + '-' + slot, data, who.t);
test('productos corregidos: cada cuenta propone en sus diez huecos y con su usuario', async () => {
  assert.ok(allowed(await send(ana, 0, product(ana, 'Ana_1'))), 'la primera');
  assert.ok(allowed(await send(ana, 9, product(ana, 'Ana_1', { c: '20724696', g: 'ml', k: 'r' }))), 'la última, por 100 ml y pidiendo que se revise');
  assert.ok(allowed(await send(ana, 0, product(ana, 'Ana_1', { p: CREAM.with(3, 5810) }))), 'y cambia la suya');
  for (const slot of [10, 'a', '00', '-1', ''])
    assert.ok(denied(await send(ana, slot, product(ana, 'Ana_1'))), 'hueco «' + slot + '»');
  assert.ok(denied(await set('foodReviews/' + ana.uid, product(ana, 'Ana_1'), ana.t)), 'sin hueco');
  assert.ok(denied(await set('foodReviews/' + bea.uid + '-1', product(ana, 'Ana_1'), ana.t)), 'el hueco de otra');
  assert.ok(denied(await send(ana, 1, product(bea, 'bea'))), 'en nombre de otra');
  assert.ok(denied(await send(ana, 1, product(ana, 'bea'))), 'con el usuario de otra');
  assert.ok(denied(await set('foodReviews/' + ext.uid + '-0', product(ext, 'alguien'), ext.t)), 'una cuenta sin usuario');
  assert.ok(denied(await set('foodReviews/' + ana.uid + '-1', product(ana, 'Ana_1'))), 'sin sesión');
});

test('productos corregidos: con su forma, pendientes y con valores que puedan ser los de un alimento', async () => {
  const no = async (more, why) => assert.ok(denied(await send(ana, 1, product(ana, 'Ana_1', more))), why);
  await no({ st: 'v' }, 'ya verificada');
  await no({ rp: 'Vale' }, 'ya contestada');
  await no({ k: 'x' }, 'de otra clase');
  await no({ g: 'kg' }, 'por otra cosa que 100 g o 100 ml');
  await no({ c: '30176A' }, 'un código con letras');
  await no({ c: '' }, 'sin código');
  await no({ c: '1'.repeat(65) }, 'un código larguísimo');
  await no({ n: 'x'.repeat(121) }, 'un nombre larguísimo');
  await no({ b: 'x'.repeat(61) }, 'una marca larguísima');
  await no({ at: 'hoy' }, 'sin saber cuándo');
  await no({ p: CREAM.slice(1) }, 'con siete valores');
  await no({ p: CREAM.concat(0) }, 'con nueve');
  await no({ p: CREAM.with(7, '11') }, 'un valor que es un texto');
  await no({ p: CREAM.with(7, 1.5) }, 'un valor con decimales');
  await no({ p: CREAM.with(7, -2) }, 'un valor negativo');
  await no({ p: CREAM.with(7, 10001) }, 'más de 100 g de sal');
  await no({ p: [9001, 9900, 0, 0, 0, 0, 0, 0] }, 'más de 900 kcal');
  await no({ l: CREAM.with(0, 10001) }, 'lo que había, con más de lo que admite la Librería');
  const { n, ...rest } = product(ana, 'Ana_1');
  assert.ok(n && denied(await send(ana, 1, rest)), 'sin nombre');
  // lo que no puede ser
  await no({ p: CREAM.with(2, 3100) }, 'más saturadas que grasas');
  await no({ p: CREAM.with(4, 5800) }, 'más azúcares que hidratos');
  await no({ p: CREAM.with(6, 1300) }, 'más de 100 g por 100 g');
  await no({ p: [3350, 0, 0, 1000, 0, -1, 1000, 0] }, 'los kJ como kcal');
  await no({ p: [900, 1000, 100, 0, 0, 0, 2000, 0] }, 'menos kcal de las que dan sus grasas y proteínas');
  await no({ g: 'ml', p: [9000, 0, 0, 0, 0, 0, 0, 0] }, 'más kcal que el alcohol puro');
  // y lo que parece raro y puede ser
  const yes = async (more, why) => assert.ok(allowed(await send(ana, 1, product(ana, 'Ana_1', more))), why);
  await yes({ p: [8990, 9990, 1500, 0, 0, 0, 0, 0] }, 'un aceite');
  await yes({ p: [2400, 0, 0, 9900, 0, 0, 0, 0] }, 'un edulcorante: sus hidratos casi no dan kcal');
  await yes({ g: 'ml', p: [2310, 0, 0, 10, 10, 0, 0, 0] }, 'un licor: casi todo es alcohol');
  await yes({ g: 'ml', p: [0, 0, 0, 0, 0, 0, 0, 0] }, 'agua');
  await yes({ p: [-1, 100, -1, -1, -1, -1, -1, -1] }, 'casi sin datos');
  await yes({ p: [2000, 170, 40, 7, 0, 8000, 200, 1] }, 'casi todo fibra');
  // en la Librería hay fichas con cifras que no pueden ser: son las primeras que hay que poder corregir
  await yes({ l: [10000, 10000, 10000, 10000, 10000, 10000, 10000, 10000] }, 'lo que había, imposible');
});

test('productos corregidos: lo que admite la app lo admiten las reglas, y lo que rechaza por mucho, no', async () => {
  const { labelProblem, packValues } = await import('../src/js/nutrition/v5/label.js');
  // siempre los mismos números, para que un fallo se pueda repetir
  let seed = 20261230;
  const rnd = max => {
    seed = seed * 48271 % 2147483647;
    return Math.round(seed / 2147483647 * max * 10) / 10;
  };
  let ok = 0;
  let wrong = 0;
  for (let i = 0; i < 260; i++) {
    const g = i % 3 ? 'g' : 'ml';
    const fat = rnd(i % 2 ? 40 : 100);
    const carbs = rnd(100 - fat);
    const protein = rnd(100 - fat - carbs);
    const near = 9 * fat + 4 * carbs + 4 * protein;
    const v = { kcal: Math.round(Math.min(900, near * (0.55 + rnd(100) / 100))), fat, sat: rnd(fat), carbs, sugar: rnd(carbs), fiber: i % 4 ? rnd(100 - fat - carbs - protein) : null, protein, salt: rnd(3) };
    const good = !labelProblem(v, [], g);
    const r = await send(ana, 1, product(ana, 'Ana_1', { g, p: packValues(v) }));
    if (good) {
      ok++;
      assert.ok(allowed(r), 'la app lo admite y las reglas no: ' + g + ' ' + JSON.stringify(v));
    }
    else if (denied(r))
      wrong++;
  }
  // (los que la app rechaza por menos de 1 kcal los admiten las reglas, que tienen ese margen)
  assert.ok(ok > 60 && wrong > 40, ok + ' que valen y ' + wrong + ' que no');
});

test('productos corregidos: los ven su cuenta y el admin, que es quien los resuelve', async () => {
  const id = 'foodReviews/' + ana.uid + '-0';
  const mine = (uid, token) => call(DOCS + ':runQuery', { method: 'POST', token, body: { structuredQuery: { from: [{ collectionId: 'foodReviews' }], where: { fieldFilter: { field: { fieldPath: 'uid' }, op: 'EQUAL', value: { stringValue: uid } } }, limit: 500 } } });
  assert.ok(allowed(await get(id, ana.t)) && allowed(await get(id, adm.t)));
  assert.ok(denied(await get(id, bea.t)), 'otra cuenta, no');
  assert.ok(allowed(await get('foodReviews/' + bea.uid + '-7', bea.t)) == false && !denied(await get('foodReviews/' + bea.uid + '-7', bea.t)), 'un hueco suyo sin usar: no hay nada, y se le dice');
  assert.ok(allowed(await mine(ana.uid, ana.t)), 'cada una pide las suyas');
  assert.ok(denied(await mine(ana.uid, bea.t)), 'las de otra, no');
  assert.ok(denied(await get('foodReviews', ana.t)), 'ni las de todas');
  assert.ok(allowed(await get('foodReviews', adm.t)), 'el admin, sí');
  const settle = (st, token, more = {}, mask = ['st', 'rp', 'ra']) => set(id, { st, rp: '', ra: 5, ...more }, token, { mask });
  assert.ok(denied(await settle('v', ana.t)), 'nadie verifica la suya');
  assert.ok(denied(await settle('v', bea.t)), 'ni la de otra');
  assert.ok(denied(await settle('x', adm.t)), 'un estado que no existe');
  assert.ok(denied(await settle('n', adm.t, { rp: 'x'.repeat(301) })), 'una respuesta larguísima');
  assert.ok(denied(await settle('v', adm.t, { p: CREAM }, ['st', 'rp', 'ra', 'p'])), 'el admin no cambia lo que propuso');
  assert.ok(allowed(await settle('n', adm.t, { rp: 'No se lee la etiqueta' })), 'el admin la resuelve');
  assert.ok(allowed(await send(ana, 0, product(ana, 'Ana_1'))), 'y el hueco se vuelve a usar');
});

test('productos verificados: los lee cualquier cuenta y solo los escribe el admin; ya no se corrigen, solo se pide que se revisen', async () => {
  const id = 'foodVerified/index';
  const verify = (token, code, line, m = 1) => set(id, { p: line ? { [code]: line } : {}, m }, token, { mask: ['p.`' + code + '`', 'm'] });
  const LINE = '5390,3090,1060,5800,5630,340,630,11,1,1798640000000';
  assert.ok(denied(await verify(ana.t, '3017620422003', LINE)), 'una cuenta cualquiera, no');
  assert.ok(allowed(await verify(adm.t, '3017620422003', LINE)), 'el admin, sí');
  assert.ok(allowed(await verify(adm.t, '20724696', LINE)), 'y otro, sin tocar el primero');
  assert.ok(denied(await set(id, { p: {}, m: 1, x: 1 }, adm.t)), 'con otra cosa');
  assert.ok(denied(await set('foodVerified/otro', { p: {}, m: 1 }, adm.t)), 'en otro documento');
  const r = await get(id, bea.t);
  assert.ok(allowed(r) && Object.keys(r.j.fields.p.mapValue.fields).length == 2, JSON.stringify(r.j));
  assert.ok(denied(await get(id, ext.t)) && denied(await get(id)), 'sin una cuenta de la app, no');
  assert.ok(denied(await del(id, adm.t)), 'ni el admin lo borra entero');
  assert.ok(denied(await send(ana, 2, product(ana, 'Ana_1'))), 'un producto verificado ya no se corrige');
  assert.ok(allowed(await send(ana, 2, product(ana, 'Ana_1', { k: 'r' }))), 'pero se puede pedir que se revise');
  assert.ok(allowed(await send(ana, 3, product(ana, 'Ana_1', { c: '3017620422004' }))), 'y los demás se corrigen');
  assert.ok(allowed(await verify(adm.t, '3017620422003', '')), 'el admin le quita la verificación');
  assert.ok(allowed(await send(ana, 2, product(ana, 'Ana_1'))), 'y se vuelve a poder corregir');
});

test('«Eliminar cuenta»: también los productos que corrigió, y solo los suyos', async () => {
  assert.ok(allowed(await send(bea, 4, product(bea, 'bea', { c: '5449000000996' }))));
  assert.ok(denied(await del('foodReviews/' + ana.uid + '-0', bea.t)), 'los de otra, no');
  assert.ok(allowed(await del('foodReviews/' + bea.uid + '-4', bea.t)));
  assert.ok(allowed(await del('foodReviews/' + bea.uid + '-4', bea.t)), 'borrar uno que ya no está no falla');
  assert.ok(allowed(await del('foodReviews/' + ana.uid + '-9', adm.t)), 'y el admin, cualquiera');
});

// los fallos de la app que cada cuenta deja enviar (src/js/system/errores): uno al día, sin nada de la persona, y no los lee nadie desde la app
const H = 36e5;
const failing = (o = {}) => ({ v: '1.0.4.3', b: 'pruebas 0a1b2c3d4e', d: 'iPhone · iOS 18.6 · Safari 18', l: 'es', c: Date.now() - H, at: Date.now(),
  e: JSON.stringify([{ w: 'guardar ff:logs', m: 'QuotaExceededError', s: 'x (index:1:2)', v: '1.0.4.3', n: 2, a: Date.now() - H, z: Date.now() - 1000 }]), ...o });

test('fallos de la app: cada cuenta deja el suyo, con su forma y sin nada de más; ni ella ni el admin los leen', async () => {
  const id = 'appErrors/' + ana.uid;
  assert.ok(denied(await set(id, failing(), bea.t)), 'en nombre de otra');
  assert.ok(denied(await set(id, failing())), 'sin sesión');
  assert.ok(denied(await set('appErrors/' + ext.uid, failing(), ext.t)), 'una cuenta sin usuario');
  for (const [what, o] of [['con el usuario', { u: 'Ana_1' }], ['sin la hora', { at: undefined }], ['con la hora de ayer', { at: Date.now() - 30 * H }], ['con la de mañana', { at: Date.now() + 30 * H }], ['sin permiso', { c: 0 }],
    ['con un permiso posterior', { c: Date.now() + 5 * H }], ['en otro idioma', { l: 'fr' }], ['demasiado largo', { e: 'x'.repeat(8001) }], ['vacío', { e: '[]' }], ['con una lista de verdad', { e: ['x'] }], ['con otra versión', { v: '1.0.4.3 y más cosas' }]])
    assert.ok(denied(await set(id, Object.fromEntries(Object.entries(failing(o)).filter(x => x[1] !== undefined)), ana.t)), what);
  assert.ok(allowed(await set(id, failing(), ana.t)));
  for (const [who, t] of [['su cuenta', ana.t], ['otra', bea.t], ['el admin', adm.t]]) {
    assert.ok(denied(await get(id, t)), 'no lo lee ' + who);
    assert.ok(denied(await get('appErrors', t)), 'ni los lista ' + who);
  }
});

test('fallos de la app: como mucho, uno cada 20 horas; los borra su cuenta y nadie más', async () => {
  const id = 'appErrors/' + ana.uid;
  assert.ok(denied(await set(id, failing(), ana.t)), 'otro enseguida');
  assert.ok(allowed(await ownerSet(id, failing({ at: Date.now() - 19 * H, c: 1 }))));
  assert.ok(denied(await set(id, failing(), ana.t)), 'a las 19 horas');
  assert.ok(allowed(await ownerSet(id, failing({ at: Date.now() - 21 * H, c: 1 }))));
  assert.ok(allowed(await set(id, failing(), ana.t)), 'a las 21');
  assert.ok(denied(await del(id, bea.t)), 'otra no lo borra');
  assert.ok(denied(await del(id, adm.t)), 'el admin, tampoco');
  assert.ok(allowed(await del(id, ana.t)));
  assert.ok(allowed(await del(id, ana.t)), 'borrar uno que ya no está no falla');
});

test('los recoge el flujo de GitHub: junta los iguales sin decir de quién son, los manda y los borra; si GitHub no los acepta, se quedan', async () => {
  const calls = [];
  let status = 401;
  const git = createServer((q, r) => {
    let b = '';
    q.on('data', x => b += x);
    q.on('end', () => {
      calls.push({ url: q.url, auth: q.headers.authorization, body: JSON.parse(b) });
      r.writeHead(status).end();
    });
  });
  await new Promise(r => git.listen(0, '127.0.0.1', r));
  const collect = (token, mode = 'recoger') => promisify(execFile)('node', ['tools/admin/errores.mjs', mode], { env: { ...process.env, FIREBASE_AUTH_EMULATOR_HOST: '127.0.0.1:9099', FIRESTORE_EMULATOR_HOST: '127.0.0.1:8080',
    ERRORES_API: 'http://127.0.0.1:' + git.address().port, ERRORES_TOKEN: token, GITHUB_STEP_SUMMARY: '' } }).then(x => ({ code: 0, out: x.stdout + x.stderr }), e => ({ code: e.code, out: e.stdout + e.stderr }));
  const left = async () => ((await call(DOCS + '/appErrors', { token: 'owner' })).j.documents || []).length;
  assert.ok(allowed(await set('appErrors/' + ana.uid, failing(), ana.t)));
  assert.ok(allowed(await set('appErrors/' + bea.uid, failing({ d: 'Android 15 · Chrome 143', b: 'pruebas ffffffffff' }), bea.t)));
  assert.ok(allowed(await ownerSet('appErrors/raro', { ...failing(), e: 'esto no es una lista' })));
  let r = await collect('secreto-de-prueba');
  assert.equal(r.code, 1, r.out);
  assert.match(r.out, /401: el token ya no vale/);
  assert.equal(await left(), 3, 'sin mandarlos no se borra nada');
  status = 204;
  r = await collect('secreto-de-prueba');
  git.close();
  assert.equal(r.code, 0, r.out);
  assert.equal(await left(), 0);
  assert.equal(calls.length, 2);
  const { url, auth, body } = calls[1];
  assert.equal(url, '/repos/victorroma01/stratafit-errores/dispatches');
  assert.equal(auth, 'Bearer secreto-de-prueba');
  assert.equal(body.event_type, 'errores');
  assert.equal(body.client_payload.errores.length, 1);
  const [x] = body.client_payload.errores;
  assert.deepEqual([x.w, x.m, x.n, x.u, x.d, x.b], ['guardar ff:logs', 'QuotaExceededError', 4, 2, { 'iPhone · iOS 18.6 · Safari 18': 1, 'Android 15 · Chrome 143': 1 }, x.b]);
  for (const who of [ana.uid, bea.uid, 'Ana_1', 'raro'])
    assert.ok(!JSON.stringify(body).includes(who) && !r.out.includes(who), 'ni en lo que manda ni en el registro: ' + who);
  assert.ok(!/secreto-de-prueba|QuotaExceeded|iPhone/.test(r.out), r.out);
});

test('el dominio anterior ya no vale: con él, nadie lleva el usuario de otra cuenta', async () => {
  // una cuenta creada hoy con «ana_1@stratafit.app» se podía hacer pasar por Ana_1 en su perfil y en sus avisos. Ahora es una cuenta
  // de correo como otra: lo que ve el admin es «@Ana_1»
  const now = Date.now();
  const alone = await account('zoe_1' + OLD);
  assert.ok(denied(await set('users/' + alone.uid, { u: 'zoe_1', ca: now, m: now }, alone.t, { pre: { exists: false } })), 'sin nombre, no entra en nada');
  assert.ok(denied(await get('users/' + alone.uid, alone.t)));
  assert.ok(denied(await set('users/' + alone.uid + '/data/core', part('{}'), alone.t)));
  for (const u of ['Ana_1', 'ana_1', 'vieja_1'])
    assert.ok(denied(await set('users/' + old.uid, { u, ca: now, m: now }, old.t, { pre: { exists: false } })), 'el perfil, como ' + u);
  const [id, d] = report(old, 'Ana_1');
  assert.ok(denied(await set('reports/' + id, d, old.t, { pre: { exists: false } })), 'un aviso, como Ana_1');
  assert.ok(allowed(await set('users/' + old.uid, { u: '@Ana_1', ca: now, m: now }, old.t, { pre: { exists: false } })), 'como @Ana_1, sí');
  await new Promise(r => setTimeout(r, 5));
  const [id2, d2] = report(old, 'Ana_1');
  assert.ok(denied(await set('reports/' + id2, d2, old.t, { pre: { exists: false } })), 'y sus avisos, tampoco como Ana_1');
});

test('un correo que solo se parece al técnico no entra en nada', async () => {
  for (const email of ['ana_1' + NEW + '.otro.com', 'ana_1@otro-proyecto.firebaseapp.com', 'ana_1@firebaseapp.com', 'ana_1' + OLD + '.es', 'ana_1@stratafit-960ecxfirebaseappxcom.com',
    'zz-prueba-del-dominio-1a2b3c4d' + NEW, 'ab' + NEW]) {
    const x = await account(email);
    const name = email.split('@')[0];
    assert.ok(denied(await set('users/' + x.uid, { u: name, ca: 1, m: 1 }, x.t, { pre: { exists: false } })), email + ': perfil');
    assert.ok(denied(await get('users/' + x.uid, x.t)), email + ': leer');
    assert.ok(denied(await set('users/' + x.uid + '/data/core', part('{}'), x.t)), email + ': datos');
    const [id, d] = report(x, name);
    assert.ok(denied(await set('reports/' + id, d, x.t)), email + ': aviso');
  }
});

// (la última: borra el perfil de una de las cuentas de las pruebas)
test('«Eliminar cuenta»: cada cuenta lista y borra sus documentos y, al final, su perfil; nadie los de otra', async () => {
  const u = 'users/' + ana.uid;
  assert.ok(allowed(await set(u + '/logs/2026', part('[]'), ana.t)));
  for (const c of ['data', 'logs', 'hist', 'meals', 'private', 'backup']) {
    assert.ok(allowed(await get(u + '/' + c, ana.t)), 'lista lo suyo: ' + c);
    assert.ok(denied(await get(u + '/' + c, bea.t)), 'otra cuenta no lo lista: ' + c);
    assert.ok(denied(await get(u + '/' + c, adm.t)), 'ni el admin: ' + c);
  }
  const names = async c => ((await get(u + '/' + c, ana.t)).j.documents || []).map(d => d.name.split('/documents/')[1]);
  const mine = (await Promise.all(['data', 'logs', 'hist', 'meals', 'private', 'backup'].map(names))).flat();
  assert.ok(mine.includes(u + '/data/core') && mine.includes(u + '/data/index') && mine.includes(u + '/logs/2026') && mine.includes(u + '/private/avatar') && mine.includes(u + '/backup/meta'), String(mine));
  assert.ok(denied(await commit(bea.t, mine.map(p => ({ delete: ROOT + '/' + p })))), 'otra cuenta no los borra');
  assert.ok(allowed(await commit(ana.t, mine.map(p => ({ delete: ROOT + '/' + p })))), 'todos los suyos, en una sola escritura');
  for (const c of ['data', 'logs', 'hist', 'meals', 'private', 'backup'])
    assert.deepEqual(await names(c), [], 'no queda nada en ' + c);
  assert.ok(denied(await del(u, bea.t)), 'el perfil: otra cuenta, no');
  assert.ok(denied(await del(u, adm.t)), 'ni el admin, desde la app');
  assert.ok(denied(await del(u)), 'ni sin sesión');
  assert.ok(allowed(await del(u, ana.t)), 'la propia, sí');
  assert.equal((await get(u, ana.t)).status, 404, 'ya no está');
  assert.ok(allowed(await del(u, ana.t)), 'repetirlo no falla: si la eliminación se quedó a medias, se vuelve a pedir');
  assert.ok(allowed(await get('users/' + bea.uid, bea.t)), 'el de la otra cuenta sigue');
});

// las cuentas de correo personal (versión de pruebas, desde el 14-12-2026: src/js/account/correo)
test('correo personal: con su usuario como nombre de la cuenta, como una de usuario: su perfil, sus datos y sus avisos', async () => {
  const now = Date.now();
  assert.equal(claims(mia.t).name, 'Mia_2', 'el token lleva el nombre de la cuenta');
  assert.ok(denied(await set('users/' + mia.uid, { u: 'Otra', ca: now, m: now }, mia.t, { pre: { exists: false } })), 'con otro usuario');
  assert.ok(denied(await set('users/' + mia.uid, { u: '@mia_2', ca: now, m: now }, mia.t, { pre: { exists: false } })), 'el nombre va tal cual');
  assert.ok(denied(await set('users/' + mia.uid, { u: 'Mia_2', ca: now, m: now }, mia.t, { pre: { exists: false } })), 'sin la @, parecería una cuenta de usuario');
  assert.ok(denied(await set('users/' + mia.uid, { u: '@Mia_2', em: 'mia@example.com', ca: now, m: now }, mia.t, { pre: { exists: false } })), 'el correo no va al perfil');
  const [id0, d0] = report(mia, '@Mia_2');
  assert.ok(denied(await set('reports/' + id0, d0, mia.t, { pre: { exists: false } })), 'un aviso, antes de tener perfil');
  assert.ok(allowed(await set('users/' + mia.uid, { u: '@Mia_2', sx: 'F', pr: {}, ca: now, m: now }, mia.t, { pre: { exists: false } })), 'su perfil');
  assert.ok(allowed(await get('users/' + mia.uid, mia.t)));
  assert.ok(allowed(await set('users/' + mia.uid, { sx: '', m: now + 1 }, mia.t, { mask: ['sx', 'm'] })), 'lo cambia como cualquiera');
  assert.ok(denied(await set('users/' + mia.uid, { u: 'Otra', m: now + 2 }, mia.t, { mask: ['u', 'm'] })), 'pero no su usuario');
  const core = 'users/' + mia.uid + '/data/core';
  assert.ok(allowed(await set(core, part('{"plan":[]}'), mia.t)), 'sus datos');
  assert.ok(allowed(await get(core, mia.t)));
  assert.ok(denied(await get(core, ana.t)), 'otra cuenta no los lee');
  assert.ok(denied(await get('users/' + ana.uid, mia.t)), 'ni ella lo de otra');
  assert.ok(denied(await get('users', mia.t)), 'ni la lista de cuentas');
  assert.ok(allowed(await get('users/' + mia.uid, adm.t)), 'el admin ve su perfil, como el de todas');
  await new Promise(r => setTimeout(r, 5));
  const [id, d] = report(mia, '@Mia_2');
  assert.ok(allowed(await set('reports/' + id, d, mia.t, { pre: { exists: false } })), 'un aviso con su usuario');
  assert.ok(allowed(await get('reports/' + id, mia.t)));
  await new Promise(r => setTimeout(r, 5));
  for (const u of ['Ana_1', '@Ana_1', 'Mia_2', 'mia_2']) {
    const [id2, d2] = report(mia, u);
    assert.ok(denied(await set('reports/' + id2, d2, mia.t, { pre: { exists: false } })), 'un aviso como ' + u);
  }
  assert.ok(allowed(await del('reports/' + id, mia.t)), 'y, al eliminar su cuenta, borra los suyos');
});

test('una cuenta de usuario que pasa a su correo personal sigue con lo suyo: datos, perfil, avisos y rol', async () => {
  const leo = await account('leo_3' + NEW);
  const now = Date.now();
  assert.ok(allowed(await set('users/' + leo.uid, { u: 'Leo_3', ca: now, m: now }, leo.t, { pre: { exists: false } })), 'antes, con su correo técnico');
  const core = 'users/' + leo.uid + '/data/core';
  assert.ok(allowed(await set(core, part('{"plan":[1]}'), leo.t)));
  // la app pone el usuario como nombre de la cuenta y Firebase cambia el correo al abrir el enlace; la sesión se vuelve a abrir
  // con el correo nuevo
  const r = await call(AUTH + '/identitytoolkit.googleapis.com/v1/accounts:update?key=x', { method: 'POST', body: { idToken: leo.t, displayName: 'Leo_3', returnSecureToken: true } });
  assert.equal(r.status, 200, JSON.stringify(r.j));
  await changeEmail(leo, 'leo@example.com');
  const now2 = await account('leo@example.com', 'contraseña-1', false);
  assert.equal(now2.uid, leo.uid, 'la misma cuenta, con la misma contraseña');
  assert.equal(claims(now2.t).email, 'leo@example.com');
  assert.ok(allowed(await get(core, now2.t)), 'lee lo que escribió antes');
  assert.ok(allowed(await set(core, part('{"plan":[2]}'), now2.t)), 'y lo cambia');
  assert.ok(allowed(await set('users/' + leo.uid, { sx: 'M', m: Date.now() }, now2.t, { mask: ['sx', 'm'] })), 'su perfil, creado con el correo técnico');
  const [id, d] = report(now2, 'Leo_3');
  assert.ok(allowed(await set('reports/' + id, d, now2.t, { pre: { exists: false } })), 'un aviso con su usuario, el de su perfil');
  // aunque cambie el nombre de la cuenta por el de otra, su perfil y sus avisos siguen con el suyo
  await call(AUTH + '/identitytoolkit.googleapis.com/v1/accounts:update?key=x', { method: 'POST', body: { idToken: now2.t, displayName: 'Ana_1', returnSecureToken: true } });
  const now3 = await account('leo@example.com', 'contraseña-1', false);
  assert.equal(claims(now3.t).name, 'Ana_1');
  for (const u of ['Ana_1', '@Ana_1']) {
    await new Promise(r => setTimeout(r, 5));
    const [id3, d3] = report(now3, u);
    assert.ok(denied(await set('reports/' + id3, d3, now3.t, { pre: { exists: false } })), 'un aviso como ' + u);
  }
  // un admin que pasa a su correo sigue siendo admin (el rol va en la cuenta, no en el correo)
  const jefa = await account('jefa_4' + NEW);
  const ra = await call(AUTH + '/identitytoolkit.googleapis.com/v1/projects/' + P + '/accounts:update', { method: 'POST', token: 'owner', body: { localId: jefa.uid, displayName: 'Jefa_4', customAttributes: JSON.stringify({ role: 'admin' }) } });
  assert.equal(ra.status, 200, JSON.stringify(ra.j));
  await changeEmail(jefa, 'jefa@example.com');
  const jt = (await account('jefa@example.com', 'contraseña-1', false)).t;
  assert.ok(allowed(await get('users', jt)), 'el admin lista las cuentas');
  assert.ok(allowed(await get('adminInbox', jt)), 'y lee las contraseñas temporales');
  assert.ok(denied(await get(core, jt)), 'pero no los datos de nadie');
});
