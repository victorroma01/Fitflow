/* ═══ account/cuentas ═══
   Versión de pruebas (pedido el 31-12-2026): Administración no dice quién es quién. En lugar de la lista de cuentas, con el sexo y el móvil de cada una, solo
   cuántas hay, cuántos hombres y mujeres, y cuántas usan iPhone o Android. Lo cuenta su README.md.
   Los números los saca el servidor (cloud/firestore, countDocs): a este móvil no llega el perfil de nadie.
   Define: countHooks, tally
*/
import { html } from '../../core/html.js';
import '../../i18n/en-cuentas.js';
const countHooks = globalThis.ffPruebas || (globalThis.ffPruebas = {});
/** Cuántas cuentas hay de cada. `count(colección, campo, valor)`: cuántos documentos (la pasa account/admin). */
countHooks.countAccounts = async (count) => {
  const [all, men, women, ios, android] = await Promise.all([count('users'), count('users', 'sx', 'M'), count('users', 'sx', 'F'), count('users', 'os', 'ios'), count('users', 'os', 'android')]);
  return { all, men, women, ios, android };
};
/* una fila de números; el último, los que no son ninguno de los otros, solo si hay */
const tally = (label, L, all, rest) => {
  const left = all - L.reduce((a, x) => a + x[1], 0);
  return html`
    <div class="card os-counts${left > 0 ? ' three' : ' two'}" aria-label="${label}">
      ${L.concat(left > 0 ? [[rest, left]] : []).map(([name, n]) => html`<div><b>${n}</b><small>${name}</small></div>`)}
    </div>`;
};
/** Lo que va en Administración, en el sitio de la lista. @param {{ all: number, men: number, women: number, ios: number, android: number }} c */
countHooks.accountTotals = c => html`
  <div class="section-label">Cuentas (${c.all})</div>
  ${tally('Hombres y mujeres', [['Hombres', c.men], ['Mujeres', c.women]], c.all, 'Sin dato')}
  ${tally('Sistema del móvil', [['iPhone', c.ios], ['Android', c.android]], c.all, 'Otro o sin dato')}`;
