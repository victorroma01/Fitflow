/* StrataFit · las cuentas del proyecto, contadas por su correo. Aquí va lo que no necesita firebase-admin: lo usan
   tools/admin/firebase.mjs y comprobar.mjs, y se prueba suelto (tests/cuentas.test.mjs) con una Authentication de mentira.
   Nada de lo que devuelve se escribe con usuarios ni correos: el registro de GitHub Actions es público. */

/** El dominio del correo técnico de las cuentas de usuario: el del propio proyecto de Firebase (el mismo que cloud/config). */
export const TECH_DOMAIN = 'stratafit-960ec.firebaseapp.com';
/** El de las cuentas hasta la V1.0.31. Las reglas de Firestore ya no lo admiten (desde el 25-12-2026, con todas pasadas al de ahora):
    una cuenta que aparezca con él no la ha creado la app. */
export const OLD_TECH_DOMAIN = 'stratafit.app';

const domainOf = email => String(email || '').toLowerCase().split('@')[1] || '';

/** Todas las cuentas del proyecto: [{ uid, email }]. */
export async function allAccounts(auth) {
  const out = [];
  let page;
  do {
    page = await auth.listUsers(1000, page && page.pageToken);
    out.push(...page.users.map(u => ({ uid: u.uid, email: String(u.email || '').toLowerCase() })));
  } while (page.pageToken);
  return out;
}

/** Reparte las cuentas por su correo: `tech`, las de usuario; `old`, con el dominio anterior, que no entran en nada; `mail`, con
    cualquier otro: las de correo personal (src/js/account/correo) o, sin su usuario como nombre, ninguna que la app use. */
export const sortAccounts = users => ({
  tech: users.filter(u => domainOf(u.email) == TECH_DOMAIN),
  old: users.filter(u => domainOf(u.email) == OLD_TECH_DOMAIN),
  mail: users.filter(u => ![TECH_DOMAIN, OLD_TECH_DOMAIN].includes(domainOf(u.email)))
});
