// Prueba, sin navegador ni Firebase, de las cuentas del proyecto (tools/admin/cuentas.mjs): que el dominio de su correo técnico es el mismo
// en todas partes, y el recuento que escribe «Comprobar Firebase», con una Authentication de mentira:
//   node --test tests/cuentas.test.mjs
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { allAccounts, OLD_TECH_DOMAIN, sortAccounts, TECH_DOMAIN } from '../tools/admin/cuentas.mjs';

const read = f => readFileSync(new URL('../' + f, import.meta.url), 'utf8');

test('el dominio es el del proyecto, y el mismo en la app, las reglas, las herramientas y las pruebas', () => {
  const cfg = read('src/js/cloud/config.js');
  assert.equal((cfg.match(/export const TECH_DOMAIN = '([^']+)'/) || [])[1], TECH_DOMAIN, 'cloud/config');
  assert.equal(TECH_DOMAIN, (cfg.match(/projectId: '([^']+)'/) || [])[1] + '.firebaseapp.com', 'el del proyecto de Firebase');
  assert.equal((read('tools/admin/firebase.mjs').match(/export const PROJECT = '([^']+)'/) || [])[1], (cfg.match(/projectId: '([^']+)'/) || [])[1], 'tools/admin/firebase.mjs: PROJECT');
  const rules = read('firestore.rules').split('\n').filter(l => !/^\s*\/\//.test(l)).join('\n');
  const escaped = TECH_DOMAIN.split('.').join('[.]');
  assert.ok(rules.includes("matches('^[a-z0-9._-]{3,20}@" + escaped + "$')"), 'firestore.rules: techUser, solo ese');
  assert.ok(rules.includes("u.lower() + '@" + TECH_DOMAIN + "' == request.auth.token.email"), 'firestore.rules: ownName');
  assert.ok(!rules.includes('stratafit.app') && !rules.includes('stratafit[.]app'), 'firestore.rules: el anterior ya no vale');
  assert.ok(read('tests/fakefb.py').includes("DOMAIN = '" + TECH_DOMAIN + "'"), 'tests/fakefb.py');
  assert.ok(cfg.includes("apiKey: '@@FIREBASE_API_KEY@@'"), 'cloud/config: la clave web no está en el repositorio, solo su marca');
});

test('la lista de cuentas se lee entera, página a página', async () => {
  const all = ['ana_1', 'bea', 'carlos.m', 'dora-7', 'eva'].map((n, i) => ({ uid: 'uid' + i, email: n.toUpperCase() + '@' + TECH_DOMAIN }));
  const asked = [];
  const auth = {
    async listUsers(max, token) {
      asked.push([max, token]);
      const from = +token || 0;
      return { users: all.slice(from, from + 2), pageToken: from + 2 < all.length ? String(from + 2) : undefined };
    }
  };
  assert.deepEqual(await allAccounts(auth), all.map(u => ({ uid: u.uid, email: u.email.toLowerCase() })));
  assert.deepEqual(asked, [[1000, undefined], [1000, '2'], [1000, '4']]);
});

test('reparto: de usuario, de correo personal y con el dominio anterior', () => {
  const s = sortAccounts([
    { uid: 'a', email: 'ana_1@' + TECH_DOMAIN }, { uid: 'b', email: 'BEA@' + TECH_DOMAIN.toUpperCase() }, { uid: 'c', email: 'ana_1@' + OLD_TECH_DOMAIN },
    { uid: 'd', email: 'alguien@gmail.com' }, { uid: 'e', email: '' }, { uid: 'f', email: 'x@' + TECH_DOMAIN + '.otro.com' }
  ]);
  assert.deepEqual([s.tech, s.old, s.mail].map(l => l.map(u => u.uid).join('')), ['ab', 'c', 'def']);
});
