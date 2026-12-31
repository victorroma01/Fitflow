/* StrataFit · «Fallos de la app» (GitHub Actions → Fallos de la app; solo, cada mañana).
     node tools/admin/errores.mjs <recoger|probar>
   Los móviles de quien lo permite dejan sus fallos en Firestore (appErrors: src/js/system/errores). «recoger» los lee, junta los iguales sin decir de
   qué cuenta son (tools/admin/fallos.mjs), los manda al repositorio privado stratafit-errores, que los guarda y los lunes manda un correo con los de la
   semana, y los borra de Firestore. «probar» no toca Firestore: manda un fallo inventado, para ver que llega.
   Los manda con el secreto ERRORES_TOKEN: un token de GitHub que solo vale para ese repositorio. Sin él no se manda nada, y lo que lleve más de 30 días en
   Firestore se borra, que es lo que dice la Política de privacidad.
   El registro de GitHub es público: aquí solo se escriben recuentos, nunca un fallo, una cuenta ni el token.
   En las pruebas, con el emulador de Firebase, ERRORES_API es la dirección de un GitHub de mentira. */
import { appendFileSync } from 'node:fs';
import { groupFails, splitFails } from './fallos.mjs';
import { connect, EMULATOR, fail } from './firebase.mjs';

const REPO = 'victorroma01/stratafit-errores';
const KEEP = 30 * 864e5;
/* como mucho, los avisos de una pasada: los que falten se recogen en la siguiente */
const MAX_REPORTS = 1000;
const mode = process.argv[2];
if (!['recoger', 'probar'].includes(mode))
  fail('Uso: node tools/admin/errores.mjs <recoger|probar>');
const token = process.env.ERRORES_TOKEN || '';
const api = EMULATOR && process.env.ERRORES_API || 'https://api.github.com';
const now = Date.now();

/* qué ha pasado si GitHub no lo acepta, en una frase */
const WHY = {
  401: 'el token ya no vale o está mal pegado',
  403: 'el token no tiene el permiso «Contents: Read and write»',
  404: 'el token no ve ese repositorio: tiene que ser suyo o estar elegido al crearlo'
};
const send = async errores => {
  const r = await fetch(api + '/repos/' + REPO + '/dispatches', {
    method: 'POST',
    headers: { Authorization: 'Bearer ' + token, Accept: 'application/vnd.github+json', 'X-GitHub-Api-Version': '2022-11-28', 'Content-Type': 'application/json', 'User-Agent': 'stratafit' },
    body: JSON.stringify({ event_type: 'errores', client_payload: { errores } })
  }).catch(() => ({ status: 0 }));
  if (r.status != 204)
    fail('No se han podido mandar los fallos a ' + REPO + ' (' + (r.status || 'sin conexión') + (WHY[r.status] ? ': ' + WHY[r.status] : '') + '). Siguen en Firestore: se vuelve a intentar mañana.');
};
const say = rows => {
  const out = ['## Fallos de la app', '', ...rows].join('\n');
  console.log(out);
  if (process.env.GITHUB_STEP_SUMMARY)
    appendFileSync(process.env.GITHUB_STEP_SUMMARY, out + '\n');
};

if (mode == 'probar') {
  if (!token)
    fail('Falta el secreto ERRORES_TOKEN (GitHub → Settings → Secrets and variables → Actions).');
  /* (su seña la conoce semana.mjs, en el otro repositorio: dice que ha llegado y no lo guarda) */
  await send([{ i: 'prueba0', w: 'prueba', m: 'prueba', s: '', n: 1, u: 1, v: [], b: [], d: {}, a: now, z: now }]);
  say(['Fallo de prueba enviado: en un par de minutos, el flujo «Fallos de la semana» de ' + REPO + ' dice «Prueba recibida».']);
}
else {
  const { db } = connect();
  const { docs } = await db.collection('appErrors').limit(MAX_REPORTS).get();
  /* se borra lo que se ha leído: si un móvil ha dejado otro mientras tanto, ese se queda para mañana */
  const drop = async list => {
    const done = await Promise.all(list.map(d => d.ref.delete({ lastUpdateTime: d.updateTime }).then(() => 1, () => 0)));
    return done.reduce((a, b) => a + b, 0);
  };
  if (token) {
    const fails = groupFails(docs.map(d => d.data()), now);
    const calls = splitFails(fails);
    for (const c of calls)
      await send(c);
    const gone = await drop(docs);
    say(['| Qué | Cuántos |', '| --- | --- |', '| Avisos de los móviles | ' + docs.length + ' |', '| Fallos distintos | ' + fails.length + ' |', '| Mandados | ' + calls.flat().length + ' |', '| Avisos borrados de Firestore | ' + gone + ' |']);
  }
  else {
    const gone = await drop(docs.filter(d => now - d.updateTime.toMillis() > KEEP));
    say(['Falta el secreto ERRORES_TOKEN: no se manda nada.', '', '| Qué | Cuántos |', '| --- | --- |', '| Avisos esperando | ' + (docs.length - gone) + ' |', '| Borrados, de hace más de 30 días | ' + gone + ' |']);
  }
}
