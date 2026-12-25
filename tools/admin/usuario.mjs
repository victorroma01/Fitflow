/* StrataFit · de quién es la cuenta que se va a cambiar («Restablecer contraseña» y «Asignar rol», en GitHub Actions).
   El registro de GitHub es público, y lo que un flujo pasa a un paso como argumento o como variable de entorno queda escrito en
   él. Por eso el flujo pasa «-» y el usuario se lee del archivo del evento, donde está lo que se escribió al lanzarlo.
   No usa firebase-admin, para poder probarlo sin él (tests/flujos.test.mjs). */
import { readFileSync } from 'node:fs';

/** El usuario: `arg`, lo que se ha escrito al lanzar el script, o, con «-», lo que se escribió al lanzar el flujo
    (inputs.usuario, en GITHUB_EVENT_PATH); '' si no ha llegado ninguno. En el flujo, además, le pide a GitHub que lo tape si algo
    lo llegara a escribir (::add-mask::), como se ha escrito y en minúsculas, que es como va en el correo técnico.
    @param {string | undefined} arg
    @param {Record<string, string | undefined>} [env]
    @param {(line: string) => void} [say] */
export function askedUser(arg, env = process.env, say = console.log) {
  if (arg !== '-')
    return String(arg || '').trim();
  let user = '';
  try {
    const inputs = JSON.parse(readFileSync(env.GITHUB_EVENT_PATH || '', 'utf8')).inputs || {};
    /* en una sola línea: un salto de línea en un «::add-mask::» sería otra orden para GitHub */
    user = String(inputs.usuario || '').replace(/\s+/g, ' ').trim();
  }
  catch (e) {
    /* sin el archivo del evento (no lo ha lanzado GitHub Actions): no hay usuario */
  }
  if (user)
    [...new Set([user, user.toLowerCase()])].forEach(x => say('::add-mask::' + x));
  return user;
}
