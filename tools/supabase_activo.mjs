/* StrataFit · «Supabase activo» (GitHub Actions, cada día): que Supabase no ponga en pausa el proyecto de la Librería de alimentos.
   Lo autorizó el propietario el 22-12-2026.
     node tools/supabase_activo.mjs
   El plan gratuito para los proyectos que pasan una semana con muy pocas consultas y, en pausa, la Librería no funciona. Aquí sale
   una llamada mínima a cada función de su API (CALLS), con la clave publicable de la app y SIN sesión: llega a la base de datos y
   vuelve rechazada, porque todas empiezan por pedir una sesión de Firebase (require_firebase). Así que no lee ningún dato, no escribe
   nada, no gasta el cupo de nadie y no necesita ningún secreto. De paso comprueba tres cosas, y si una falla, el flujo termina con error
   (y GitHub avisa por correo): que el proyecto no está en pausa, que la API contesta y que sigue sin contestar a quien no tiene sesión.
   Supabase no dice cuántas consultas bastan («unas pocas al día suele bastar»): baja mucho el riesgo, no lo quita.
   Lo prueba tests/supabase_activo.test.mjs. */
import { appendFileSync, readFileSync } from 'node:fs';
import { pathToFileURL } from 'node:url';

/** La dirección, la clave publicable y el esquema: los de la app, para que estén en un solo sitio.
    @param {string} src el código de src/js/nutrition/v5/request.js */
export const settings = src => {
  const read = name => {
    const m = new RegExp("const " + name + " = '([^']+)'").exec(src);
    if (!m)
      throw new Error('No encuentro ' + name + ' en nutrition/v5/request.js');
    return m[1];
  };
  return { base: read('BASE'), key: read('KEY'), schema: read('SCHEMA') };
};

/** Las llamadas: cada función de la API v2 de la Librería, con lo mínimo que admite. */
export const CALLS = [
  ['search_foods_v2', { p_query: 'agua', p_lang: 'es', p_limit: 1, p_category_id: null }],
  ['browse_category_v1', { p_category_id: 1, p_lang: 'es', p_limit: 1 }],
  ['get_food_v1', { p_code: '0' }],
  ['lookup_food_v1', { p_code: '0' }],
  ['lookup_foods_v1', { p_codes: ['0'] }]
];

/** Cuántas veces se intenta cada llamada y lo que se espera entre intentos y entre llamadas (ms). */
export const TIMES = { tries: 3, retry: 20e3, between: 5e3, limit: 15e3 };

/** Qué significa una respuesta: { ok, again (vale la pena repetir), text }. @param {number} status @param {any} body */
export const verdict = (status, body) => {
  const code = String(body && body.code || '');
  if ((status == 401 || status == 403) && code == '42501')
    return { ok: true, again: false, text: 'llega a la base de datos y rechaza sin sesión' };
  if (status >= 200 && status < 300)
    return { ok: false, again: false, text: 'HA CONTESTADO SIN SESIÓN: revisa require_firebase en esa función' };
  if (status == 540)
    return { ok: false, again: false, text: 'el proyecto está en pausa: ábrelo en https://supabase.com/dashboard y pulsa «Resume project»' };
  if (status == 402)
    return { ok: false, again: false, text: 'Supabase ha restringido el proyecto por pasarse de su cuota' };
  return { ok: false, again: !status || status == 429 || status >= 500, text: status ? 'respuesta inesperada' + (code ? ' (' + code + ')' : '') : 'no contesta' };
};

/** Hace todas las llamadas. Devuelve una fila por función: { fn, status, ok, text, tries }.
    @param {{ base: string, key: string, schema: string }} api
    @param {{ ask?: typeof fetch, wait?: (ms: number) => Promise<any>, times?: typeof TIMES }} [o] */
export const ping = async (api, o = {}) => {
  const ask = o.ask || fetch;
  const wait = o.wait || (ms => new Promise(r => setTimeout(r, ms)));
  const t = o.times || TIMES;
  const rows = [];
  for (const [fn, args] of CALLS) {
    if (rows.length)
      await wait(t.between);
    let status = 0;
    let v = verdict(0, null);
    let n = 0;
    do {
      if (n)
        await wait(t.retry);
      n++;
      try {
        const res = await ask(api.base + fn, { method: 'POST', headers: { apikey: api.key, 'Content-Type': 'application/json', 'Content-Profile': api.schema }, body: JSON.stringify(args), redirect: 'error', signal: AbortSignal.timeout(t.limit) });
        status = res.status;
        v = verdict(status, await res.json().catch(() => null));
      }
      catch (e) {
        status = 0;
        v = verdict(0, null);
      }
    } while (v.again && n < t.tries);
    rows.push({ fn, status, ok: v.ok, text: v.text, tries: n });
  }
  return rows;
};

/** El resumen del flujo, en Markdown. El registro de GitHub es público: solo lleva nombres de funciones y códigos de respuesta.
    @param {Awaited<ReturnType<typeof ping>>} rows */
export const summary = rows => ['### Supabase activo', '', '| Función | Resultado | Respuesta |', '| --- | --- | --- |']
  .concat(rows.map(r => '| `' + r.fn + '` | ' + (r.ok ? 'Correcto' : '**Falla**') + ' | ' + (r.status || '—') + ': ' + r.text + (r.tries > 1 ? ' (intento ' + r.tries + ')' : '') + ' |')).join('\n') + '\n';

if (process.argv[1] && import.meta.url == pathToFileURL(process.argv[1]).href) {
  const rows = await ping(settings(readFileSync(new URL('../src/js/nutrition/v5/request.js', import.meta.url), 'utf8')));
  const text = summary(rows);
  console.log(text);
  if (process.env.GITHUB_STEP_SUMMARY)
    appendFileSync(process.env.GITHUB_STEP_SUMMARY, text);
  if (rows.some(r => !r.ok))
    process.exitCode = 1;
}
