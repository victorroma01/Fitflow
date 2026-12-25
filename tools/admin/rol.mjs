/* StrataFit · «Asignar rol» (GitHub Actions → Asignar rol → Run workflow).
     node tools/admin/rol.mjs <usuario> <admin|usuario>      (en el flujo, «-»: el que se escribió al lanzarlo; tools/admin/usuario.mjs)
   El rol va en el token de la sesión (custom claim role: 'admin'), así que la app no lo puede cambiar; las reglas de
   Firestore lo exigen para ver Administración. Tiene efecto la próxima vez que la persona abra la app.
   El registro de GitHub es público: no se escribe de quién es la cuenta, y menos aún quién administra. */
import { connect, fail, findUser } from './firebase.mjs';
import { askedUser } from './usuario.mjs';

const user = askedUser(process.argv[2]);
const role = process.argv[3];
if (!user || !['admin', 'usuario'].includes(role))
  fail('Falta el usuario o el rol. Uso: node tools/admin/rol.mjs <usuario> <admin|usuario>; o, en GitHub, Actions → Asignar rol → Run workflow.');
const { auth } = connect();
const rec = await findUser(auth, user);
await auth.setCustomUserClaims(rec.uid, role === 'admin' ? { role: 'admin' } : null);
console.log('Rol cambiado. Tiene efecto la próxima vez que esa persona abra la app.');
