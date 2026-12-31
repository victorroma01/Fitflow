"""Firebase de prueba, en memoria, para tests/cloud.py: lo justo de Authentication y Firestore (sus API REST) que usa la app.

Se engancha a un contexto de Playwright con `install(contexto)`: las peticiones a *.googleapis.com las contesta este objeto,
sin red. Dos contextos con el mismo FakeFirebase son dos móviles con la misma nube.
También lo del correo personal de la versión de pruebas (account/correo): el nombre de la cuenta (displayName), el correo
confirmado o no, y los enlaces que Firebase manda (sendOobCode: confirmar el correo, recuperar la contraseña y cambiar el
correo), que quedan en `mails` y se «abren» con `open_link`. Como en Firebase con la protección contra la enumeración de
correos, el correo no se cambia con accounts:update y pedir un enlace para un correo que no es de nadie responde igual.
Las reglas de verdad (firestore.rules) se prueban aparte con el emulador (tests/rules.test.mjs); aquí solo se aplica lo
esencial: cada cuenta lo suyo, con su usuario (con una @ delante si es de correo) y el tope de cada documento; el admin además los
perfiles y adminInbox; y los avisos (reports): cada cuenta crea los suyos (id con su uid, y el usuario de su perfil), los lee, los
busca (runQuery, solo pidiendo los suyos) y los borra; el admin los lista, los cambia y los borra; el chat de Contacto (chats): cada parte
añade un mensaje suyo al final o marca lo que ha leído, y nada más; los fallos de la app que cada cuenta deja enviar (appErrors: uno cada 20 horas, que nadie lee desde la app); y los productos que corrigen los usuarios (foodReviews: cada cuenta, en sus diez
huecos, y el admin los resuelve) y los verificados (foodVerified/index: los leen todas y los escribe el admin). Una cuenta se puede eliminar a sí
misma (accounts:delete), como en Firebase. `set_offline(contexto, True)` corta la red de un móvil (como sin cobertura).
"""
import json, base64, secrets, time, re
from urllib.parse import urlparse, parse_qs, unquote

PROJECT = 'stratafit-960ec'
DB = 'projects/%s/databases/(default)/documents' % PROJECT
DOMAIN = 'stratafit-960ec.firebaseapp.com'  # el del correo técnico de las cuentas (cloud/config: TECH_DOMAIN)


# como firestore.rules (appUser): una cuenta de usuario, con su correo técnico, o una de correo personal con su usuario como
# nombre (name en el token); otra no entra en nada
TECH_RE = re.compile(r'^[a-z0-9._-]{3,20}@stratafit-960ec\.firebaseapp\.com$')
NAME_RE = re.compile(r'^[A-Za-z0-9._-]{3,20}$')


def _app_user(c):
    e = str(c.get('email', ''))
    return bool(TECH_RE.match(e)) or (bool(e) and bool(NAME_RE.match(str(c.get('name', '')))))


def _own_name(c, u):
    """Como ownName: el usuario de la cuenta. El de una de correo, que lo elige su móvil, lleva una @ delante."""
    e = str(c.get('email', ''))
    return str(u).lower() + '@' + DOMAIN == e if TECH_RE.match(e) else u == '@' + str(c.get('name', ''))


def _part_max(kind, when):
    """Como yearMax y monthMax: cuánto puede ocupar la parte de un año o de un mes (0: ese documento no puede existir)."""
    if kind == 'meals' and not re.match(r'^((1970|20[0-4][0-9])-(0[1-9]|1[0-2])|otros)$', when) or not re.match(r'^([0-9]{4}(-[0-9]{2})?|otros)$', when):
        return 0
    if '2026' <= when < str(time.gmtime().tm_year + 2):
        return 1000000
    return 50000 if kind == 'meals' else 100000 if re.match(r'^(19[5-9][0-9]|20[0-4][0-9]|otros)$', when) else 1000


def _b64(o):
    return base64.urlsafe_b64encode(json.dumps(o).encode()).decode().rstrip('=')


class FakeFirebase:
    def __init__(self):
        self.users = {}          # email → {uid, pw, claims, valid_after; y name (displayName) y verified, si los hay}
        self.mails = []          # enlaces mandados: {'type', 'to', 'code', 'uid', 'locale'} (sendOobCode)
        self.change_revokes = True  # al cambiar el correo con su enlace, las sesiones de la cuenta se cierran
        self.refresh = {}        # token de renovación → (uid, emitido)
        self.docs = {}           # ruta → {'fields': {...}, 'updateTime': '...'}
        self.off = set()        # contextos (móviles) sin red
        self.calls = []          # (método, ruta corta) de cada petición, para las comprobaciones
        self.exchanges = []      # (dirección, cuerpo) de cada token de reCAPTCHA cambiado por uno de App Check
        self.no_delete = False   # True: el proyecto no deja que una cuenta se elimine a sí misma (ADMIN_ONLY_OPERATION)
        self.lose = 0            # cuántas respuestas a un guardado (commit) se pierden: lo escrito queda, pero el móvil no se entera
        self.fail_delete = set() # rutas de documentos que no se dejan borrar (para probar un borrado que falla a medias)
        self.enforce = False     # True: App Check exigido, como en el proyecto desde el 28-11-2026 (lo que no lleva el token se rechaza)
        self.ac_token = 'ac-tok' # el token de App Check que se da al pedirlo, que es también el único que vale con enforce
        self._t = 0

    # ── utilidades de prueba ───────────────────────────────────────────────────────────────────────────────────────────
    def install(self, ctx):
        ctx.route(re.compile(r'https://(identitytoolkit|securetoken|firestore)\.googleapis\.com/.*'), lambda r: self._handle(r, ctx))
        ctx.route(re.compile(r'https://content-firebaseappcheck\.googleapis\.com/.*'), lambda r: self._app_check(r, ctx))

    def _app_check(self, route, ctx=None):
        """App Check de prueba: cambia el token de reCAPTCHA por el suyo, que vale una hora."""
        if ctx in self.off:
            return route.abort('internetdisconnected')
        self.exchanges.append((route.request.url, route.request.post_data or ''))
        route.fulfill(content_type='application/json', body=json.dumps({'token': self.ac_token, 'ttl': '3600s'}), headers={'access-control-allow-origin': '*'})

    def set_offline(self, ctx, on):
        """Sin red en ese móvil (los demás siguen con ella)."""
        (self.off.add if on else self.off.discard)(ctx)

    def _email(self, user):
        """El correo técnico de un usuario."""
        if user.lower() + '@' + DOMAIN in self.users:
            return user.lower() + '@' + DOMAIN
        raise KeyError(user)

    def uid_of(self, user):
        return self.users[self._email(user)]['uid']

    def domain_of(self, user):
        return self._email(user).split('@')[1]

    def has_email(self, email):
        return email.lower() in self.users

    def user_by_email(self, email):
        return self.users.get(email.lower())

    def open_link(self, code, password=None):
        """Abre un enlace de `mails`: confirma el correo, cambia el correo (con las sesiones cerradas, como Firebase) o, con
        `password`, pone la contraseña nueva. Devuelve False si el enlace ya no vale."""
        m = next((x for x in self.mails if x['code'] == code and not x.get('used')), None)
        if not m:
            return False
        email = next((e for e, x in self.users.items() if x['uid'] == m['uid']), None)
        if not email:
            return False
        u = self.users[email]
        if m['type'] == 'VERIFY_EMAIL':
            u['verified'] = True
        elif m['type'] == 'VERIFY_AND_CHANGE_EMAIL':
            if m['to'] in self.users:
                return False
            self.users[m['to']] = self.users.pop(email)
            u['verified'] = True
            if self.change_revokes:
                u['valid_after'] = self._now()
        elif m['type'] == 'PASSWORD_RESET':
            u['pw'] = password
            u['valid_after'] = self._now()
        m['used'] = True
        return True

    def set_role(self, user, role):
        self.users[self._email(user)]['claims'] = {'role': role} if role == 'admin' else {}

    def reset_password(self, user, temp):
        """Lo que hace tools/admin/contrasena.mjs: contraseña temporal, sesiones cerradas, mc y adminInbox."""
        u = self.users[self._email(user)]
        u['pw'] = temp
        u['valid_after'] = self._now()
        path = 'users/' + u['uid']
        d = self.docs.get(path)
        f = dict(d['fields']) if d else {'u': {'stringValue': user}}
        f['mc'] = {'booleanValue': True}
        self._put(path, f)
        self._put('adminInbox/' + secrets.token_hex(6), {'u': {'stringValue': user}, 'p': {'stringValue': temp},
                                                          'exp': {'integerValue': str(int(time.time() * 1000) + 864e5)}})

    def data(self, path):
        """Campos de un documento, ya decodificados (None si no existe)."""
        d = self.docs.get(path)
        return None if d is None else {k: _dec(v) for k, v in d['fields'].items()}

    def part(self, path):
        """Contenido (JSON del campo j) de una parte del estado."""
        d = self.data(path)
        return None if d is None else json.loads(d['j'])

    # ── tiempo y documentos ────────────────────────────────────────────────────────────────────────────────────────────
    def _now(self):
        self._t += 1
        return self._t

    def _stamp(self):
        n = self._now()
        return '2026-11-04T10:%02d:%02d.%06dZ' % (n // 3600 % 60, n // 60 % 60, n % 1000000)

    def _put(self, path, fields):
        self.docs[path] = {'fields': fields, 'updateTime': self._stamp()}
        return self.docs[path]['updateTime']

    def _doc(self, path):
        d = self.docs[path]
        return {'name': DB + '/' + path, 'fields': d['fields'], 'createTime': d['updateTime'], 'updateTime': d['updateTime']}

    # ── tokens ─────────────────────────────────────────────────────────────────────────────────────────────────────────
    def _tokens(self, email):
        u = self.users[email]
        c = {'user_id': u['uid'], 'email': email, 'email_verified': bool(u.get('verified')), 'iat': self._now()}
        if u.get('name'):
            c['name'] = u['name']
        it = 'h.' + _b64(dict(c, **u['claims'])) + '.s'
        rt = secrets.token_hex(12)
        self.refresh[rt] = (u['uid'], self._now())
        return it, rt

    def _who(self, req):
        h = req.headers.get('authorization', '')
        if not h.startswith('Bearer h.'):
            return None
        try:
            p = json.loads(base64.urlsafe_b64decode(h.split('.')[1] + '==='))
        except Exception:
            return None
        u = next((x for x in self.users.values() if x['uid'] == p.get('user_id')), None)
        if not u or p.get('iat', 0) < u['valid_after']:
            return None
        return p

    # ── peticiones ─────────────────────────────────────────────────────────────────────────────────────────────────────
    def _handle(self, route, ctx=None):
        req = route.request
        if ctx in self.off:
            return route.abort('internetdisconnected')
        url = urlparse(req.url)
        body = {}
        if req.post_data:
            try:
                body = json.loads(req.post_data)
            except ValueError:
                body = {k: v[0] for k, v in parse_qs(req.post_data).items()}
        # App Check exigido: Authentication responde como Google (401, el mensaje nombra App Check); Firestore, con un permiso
        # denegado que no lo nombra
        if self.enforce and req.headers.get('x-firebase-appcheck') != self.ac_token:
            if url.netloc == 'firestore.googleapis.com':
                status, out = 403, {'error': {'code': 403, 'message': 'The caller does not have permission to execute the specified operation.', 'status': 'PERMISSION_DENIED'}}
            else:
                status, out = 401, {'error': {'code': 401, 'message': 'Firebase App Check token is invalid.', 'status': 'UNAUTHENTICATED'}}
            return route.fulfill(status=status, content_type='application/json', body=json.dumps(out), headers={'access-control-allow-origin': '*'})
        try:
            if url.netloc == 'firestore.googleapis.com':
                status, out = self._firestore(req, unquote(url.path), parse_qs(url.query), body)
            else:
                status, out = self._auth(url.netloc, url.path, body, req.headers.get('x-firebase-locale', ''))
        except _Fail as f:
            status, out = f.status, {'error': {'code': f.status, 'message': f.msg, 'status': f.st}}
        if self.lose and url.path.endswith(':commit'):
            self.lose -= 1
            return route.abort('connectionreset')
        route.fulfill(status=status, content_type='application/json', body=json.dumps(out),
                      headers={'access-control-allow-origin': '*'})

    def _auth(self, host, path, b, locale=''):
        self.calls.append(('auth', path.split(':')[-1] if ':' in path else path))
        if host == 'securetoken.googleapis.com':
            ent = self.refresh.get(b.get('refresh_token'))
            u = ent and next((x for e, x in self.users.items() if x['uid'] == ent[0]), None)
            if ent and not u:
                raise _Fail(400, 'USER_NOT_FOUND', 'INVALID_ARGUMENT')
            if not u or ent[1] < u['valid_after']:
                raise _Fail(400, 'INVALID_REFRESH_TOKEN', 'INVALID_ARGUMENT')
            email = next(e for e, x in self.users.items() if x['uid'] == ent[0])
            it, rt = self._tokens(email)
            return 200, {'id_token': it, 'refresh_token': rt, 'expires_in': '3600', 'user_id': u['uid']}
        op = path.split(':')[-1]
        email = str(b.get('email', '')).lower()
        if op == 'signUp':
            if '@' not in email or email.startswith('@') or email.endswith('@'):
                raise _Fail(400, 'INVALID_EMAIL')
            if email in self.users:
                raise _Fail(400, 'EMAIL_EXISTS')
            if len(b.get('password', '')) < 6:
                raise _Fail(400, 'WEAK_PASSWORD : Password should be at least 6 characters')
            self.users[email] = {'uid': 'u' + secrets.token_hex(6), 'pw': b['password'], 'claims': {}, 'valid_after': 0}
        elif op == 'signInWithPassword':
            u = self.users.get(email)
            if not u or u['pw'] != b.get('password'):
                raise _Fail(400, 'INVALID_LOGIN_CREDENTIALS')
        elif op == 'update':
            p = self._who(_Req(b.get('idToken')))
            if not p:
                raise _Fail(400, 'INVALID_ID_TOKEN')
            email = next(e for e, x in self.users.items() if x['uid'] == p['user_id'])
            if 'email' in b:
                # con la protección contra la enumeración de correos, el correo no se cambia así (sendOobCode)
                raise _Fail(400, 'OPERATION_NOT_ALLOWED')
            if 'displayName' in b:
                self.users[email]['name'] = b['displayName']
            if 'password' in b:
                self.users[email]['pw'] = b['password']
                self.users[email]['valid_after'] = self._now()
            if not b.get('returnSecureToken', 'password' in b):
                return 200, {'localId': p['user_id'], 'email': email, 'displayName': self.users[email].get('name', '')}
        elif op == 'sendOobCode':
            t = b.get('requestType')
            code = 'oob-' + secrets.token_hex(6)
            if t == 'PASSWORD_RESET':
                # responde igual haya o no una cuenta con ese correo
                if email in self.users:
                    self.mails.append({'type': t, 'to': email, 'code': code, 'uid': self.users[email]['uid'], 'locale': locale})
                return 200, {'email': email}
            p = self._who(_Req(b.get('idToken')))
            if not p:
                raise _Fail(400, 'INVALID_ID_TOKEN')
            mine = next(e for e, x in self.users.items() if x['uid'] == p['user_id'])
            if t == 'VERIFY_EMAIL':
                self.mails.append({'type': t, 'to': mine, 'code': code, 'uid': p['user_id'], 'locale': locale})
                return 200, {'email': mine}
            if t == 'VERIFY_AND_CHANGE_EMAIL':
                new = str(b.get('newEmail', '')).lower()
                if '@' not in new:
                    raise _Fail(400, 'INVALID_NEW_EMAIL')
                if new not in self.users:
                    self.mails.append({'type': t, 'to': new, 'code': code, 'uid': p['user_id'], 'locale': locale})
                return 200, {'email': mine}
            raise _Fail(400, 'INVALID_REQ_TYPE')
        elif op == 'lookup':
            p = self._who(_Req(b.get('idToken')))
            if not p:
                raise _Fail(400, 'INVALID_ID_TOKEN')
            e, u = next((e, x) for e, x in self.users.items() if x['uid'] == p['user_id'])
            return 200, {'users': [{'localId': u['uid'], 'email': e, 'emailVerified': bool(u.get('verified')), 'displayName': u.get('name', '')}]}
        elif op == 'delete':
            # eliminar la propia cuenta: con su token de sesión; `no_delete` simula un proyecto que no lo permite
            p = self._who(_Req(b.get('idToken')))
            if not p:
                raise _Fail(400, 'INVALID_ID_TOKEN')
            if self.no_delete:
                raise _Fail(400, 'ADMIN_ONLY_OPERATION')
            self.users.pop(next(e for e, x in self.users.items() if x['uid'] == p['user_id']))
            return 200, {'kind': 'identitytoolkit#DeleteAccountResponse'}
        else:
            raise _Fail(400, 'OPERATION_NOT_ALLOWED')
        it, rt = self._tokens(email)
        out = {'localId': self.users[email]['uid'], 'email': email, 'idToken': it, 'refreshToken': rt, 'expiresIn': '3600'}
        if op == 'signInWithPassword':
            out['displayName'] = self.users[email].get('name', '')
            out['registered'] = True
        return 200, out

    def _can(self, who, path, write, delete=False):
        if not who or not _app_user(who):
            return False
        if delete and path in self.fail_delete:
            return False
        parts = path.split('/')
        admin = who.get('role') == 'admin'
        if parts[0] == 'users' and len(parts) >= 2:
            if parts[1] == who['user_id']:
                return True
            return admin and not write and len(parts) == 2
        if parts[0] == 'users' and len(parts) == 1:
            return admin and not write
        if parts[0] == 'adminInbox':
            return admin
        if parts[0] == 'reports' and len(parts) == 2:
            if admin:
                return True
            d = self.docs.get(path)
            mine = d is not None and _dec(d['fields'].get('uid', {'nullValue': None})) == who['user_id']
            if not write:
                return d is None or mine
            # crea los suyos (id con su uid) y, al eliminar su cuenta, los borra
            return mine if delete else d is None and parts[1].startswith(who['user_id'] + '-')
        if parts[0] == 'chats' and len(parts) == 2:
            return admin or parts[1] == who['user_id']
        if parts[0] == 'foodReviews' and len(parts) == 2:
            return admin or bool(re.match(re.escape(who['user_id']) + r'-[0-9]$', parts[1]))
        if parts[0] == 'appErrors' and len(parts) == 2:
            return write and parts[1] == who['user_id']     # ni el admin los lee
        if path == 'foodVerified/index':
            return not write or admin and not delete
        return False

    def _valid_errors(self, path, w):
        """Como validErrors: los fallos de la app, con su forma y como mucho cada 20 horas."""
        f = {k: _dec(v) for k, v in w['update'].get('fields', {}).items()}
        old = self.docs.get(path)
        now = self.now_ms() if hasattr(self, 'now_ms') else int(time.time() * 1000)
        return (set(f) == {'v', 'b', 'd', 'l', 'c', 'at', 'e'} and all(isinstance(f[k], str) for k in 'vbdle') and all(type(f[k]) is int for k in ('c', 'at')) and len(f['v']) <= 12
                and len(f['b']) <= 24 and len(f['d']) <= 80 and f['l'] in ('es', 'en') and 0 < f['c'] <= f['at'] and abs(f['at'] - now) < 864e5 and 2 < len(f['e']) <= 8000
                and (old is None or f['at'] >= _dec(old['fields']['at']) + 72e6))

    def _valid_food(self, who, path, w):
        """Como validProposal: una propuesta nueva, con su forma, con valores que puedan ser y de un producto sin verificar (o pidiendo que se revise);
        el admin solo la resuelve."""
        f = {k: _dec(v) for k, v in w['update'].get('fields', {}).items()}
        old = self.docs.get(path)
        if 'updateMask' in w:
            return old is not None and who.get('role') == 'admin' and set(w['updateMask']['fieldPaths']) <= {'st', 'rp', 'ra'} and f.get('st') in ('p', 'v', 'n') and len(f.get('rp', '')) <= 300
        ok = lambda v: isinstance(v, list) and len(v) == 8 and all(type(x) is int and -1 <= x <= 10000 for x in v)
        ver = _dec(self.docs.get('foodVerified/index', {'fields': {}})['fields'].get('p', {'mapValue': {}}))
        return (set(f) == {'uid', 'u', 'c', 'n', 'b', 'g', 'l', 'p', 'k', 'at', 'st'} and f['uid'] == who['user_id'] and self._signed(who, f['u']) and bool(re.match(r'[0-9]{1,64}$', f['c'])) and len(f['n']) <= 120
                and len(f['b']) <= 60 and f['g'] in ('g', 'ml') and f['st'] == 'p' and ok(f['l']) and ok(f['p']) and _possible_label(f['p'], f['g']) and (f['k'] == 'r' or f['k'] == 'c' and f['c'] not in ver))

    def _signed(self, who, u):
        """Como signedBy: ¿es `u` el usuario de su perfil?"""
        me = self.docs.get('users/' + who['user_id'], {'fields': {}})['fields'].get('u', {'nullValue': None})
        return _own_name(who, u) if TECH_RE.match(str(who.get('email', ''))) else u is not None and u == _dec(me)

    def _valid_chat(self, who, path, w):
        """Como endsWith, addsMessage y readsTalk: la conversación la empieza su cuenta, con un mensaje suyo; después, cada parte ('u', el usuario;
        'a', la administración) añade uno al final sin tocar los de antes, o quita la marca de lo que tenía sin leer."""
        f = w['update'].get('fields', {})
        old = self.docs.get(path)
        d = {k: _dec(v) for k, v in (dict(old['fields'], **f) if old and 'updateMask' in w else f).items()}
        o = {k: _dec(v) for k, v in old['fields'].items()} if old else None
        mine = path.split('/')[1] == who['user_id']

        def ends(side):
            m = d.get('m')
            x = m[-1] if isinstance(m, list) and m else None
            return (set(d) == {'u', 'm', 'at', 'p'} and isinstance(x, dict) and set(x) == {'w', 't', 'at'} and x['w'] == side and 1 <= len(x['t']) <= 1000
                    and d['at'] == x['at'] and d['p'] == ('a' if side == 'u' else 'u'))
        if o is None:
            return mine and ends('u') and len(d['m']) == 1 and self._signed(who, d['u'])
        for side in (['u'] if mine else []) + (['a'] if who.get('role') == 'admin' else []):
            n, k = len(d.get('m') or []) - 1, len(o['m'])
            if ends(side) and d['u'] == o['u'] and (n == k and d['m'][:n] == o['m'] if k < 200 else 100 <= n < 200 and d['m'][:n] == o['m'][k - n:]):
                return True
            if o['p'] == side and d == dict(o, p=''):
                return True
        return False

    def _valid(self, who, path, fields):
        """¿Admiten las reglas ese documento nuevo o cambiado? Solo el usuario (perfil y avisos) y el tamaño de cada parte."""
        parts = path.split('/')
        if who.get('role') == 'admin' and (parts[0] != 'users' or parts[1] != who['user_id']):
            return True
        u = _dec(fields.get('u', {'nullValue': None}))
        if parts[0] == 'users' and len(parts) == 2 and path not in self.docs:
            return _own_name(who, u)
        if parts[0] == 'reports' and path not in self.docs:
            return self._signed(who, u)
        if len(parts) == 4 and parts[2] in ('logs', 'hist', 'meals'):
            return len(_dec(fields.get('j', {'stringValue': ''}))) <= _part_max(parts[2], parts[3]) > 0
        return True

    def _firestore(self, req, path, q, b):
        who = self._who(req)
        if not who:
            raise _Fail(401, 'Request had invalid authentication credentials.', 'UNAUTHENTICATED')
        prefix = '/v1/' + DB
        rest = path[len(prefix):]
        self.calls.append((req.method, rest))
        if rest == ':batchGet':
            out = []
            for name in b.get('documents', []):
                p = name[len(DB) + 1:]
                if not self._can(who, p, False):
                    raise _Fail(403, 'Missing or insufficient permissions.', 'PERMISSION_DENIED')
                out.append({'found': self._doc(p)} if p in self.docs else {'missing': name})
            return 200, out
        if rest == ':commit':
            writes = b.get('writes', [])
            for w in writes:
                p = (w.get('update') or {}).get('name', w.get('delete', ''))[len(DB) + 1:]
                if not self._can(who, p, True, 'delete' in w):
                    raise _Fail(403, 'Missing or insufficient permissions.', 'PERMISSION_DENIED')
                if 'update' in w and not (self._valid_chat(who, p, w) if p.startswith('chats/') else self._valid_food(who, p, w) if p.startswith('foodReviews/') else self._valid_errors(p, w) if p.startswith('appErrors/') else self._valid(who, p, w['update'].get('fields', {}))):
                    raise _Fail(403, 'Missing or insufficient permissions.', 'PERMISSION_DENIED')
                pre = w.get('currentDocument')
                if pre and 'exists' in pre and pre['exists'] != (p in self.docs):
                    raise (_Fail(409, 'Document already exists', 'ALREADY_EXISTS') if p in self.docs else _Fail(404, 'No document to update', 'NOT_FOUND'))
                if pre and 'updateTime' in pre and (p not in self.docs or self.docs[p]['updateTime'] != pre['updateTime']):
                    raise _Fail(400, 'the stored version does not match the required base version', 'FAILED_PRECONDITION')
            res = []
            for w in writes:
                if 'delete' in w:
                    self.docs.pop(w['delete'][len(DB) + 1:], None)
                    res.append({})
                    continue
                p = w['update']['name'][len(DB) + 1:]
                f = w['update'].get('fields', {})
                if 'updateMask' in w and p in self.docs:
                    f = _masked(self.docs[p]['fields'], f, w['updateMask']['fieldPaths'])
                res.append({'updateTime': self._put(p, f)})
            return 200, {'writeResults': res, 'commitTime': self._stamp()}
        if rest == ':runQuery':
            # buscar en una colección por un campo: lo justo que usa la app (sus avisos, por uid, y las conversaciones que esperan a la
            # administración). Como las reglas, solo deja a cada cuenta pedir sus avisos y sus productos corregidos; el admin, lo de cualquiera
            q = b.get('structuredQuery', {})
            coll = (q.get('from') or [{}])[0].get('collectionId')
            f = (q.get('where') or {}).get('fieldFilter') or {}
            field, value = (f.get('field') or {}).get('fieldPath'), _dec(f.get('value') or {})
            mine = coll in ('reports', 'foodReviews') and field == 'uid' and value == who['user_id']
            if coll not in ('reports', 'chats', 'foodReviews') or f.get('op') != 'EQUAL' or not mine and who.get('role') != 'admin':
                raise _Fail(403, 'Missing or insufficient permissions.', 'PERMISSION_DENIED')
            found = [self._doc(k) for k in sorted(self.docs) if k.rsplit('/', 1)[0] == coll and _dec(self.docs[k]['fields'].get(field, {})) == value]
            return 200, ([{'document': d, 'readTime': self._stamp()} for d in found] or [{'readTime': self._stamp()}])
        if rest == ':runAggregationQuery':
            # contar los documentos de una colección, todos o los que tienen un campo a un valor: solo el admin (las cuentas)
            q = b.get('structuredAggregationQuery', {}).get('structuredQuery', {})
            coll = (q.get('from') or [{}])[0].get('collectionId')
            f = (q.get('where') or {}).get('fieldFilter')
            if who.get('role') != 'admin' or coll != 'users' or f and f.get('op') != 'EQUAL':
                raise _Fail(403, 'Missing or insufficient permissions.', 'PERMISSION_DENIED')
            n = sum(1 for k, d in self.docs.items() if k.rsplit('/', 1)[0] == coll and (not f or _dec(d['fields'].get(f['field']['fieldPath'], {})) == _dec(f['value'])))
            return 200, [{'result': {'aggregateFields': {'n': {'integerValue': str(n)}}}, 'readTime': self._stamp()}]
        p = rest.lstrip('/')
        if req.method == 'GET' and p.count('/') % 2 == 0:     # colección
            if p in ('reports', 'chats', 'foodReviews') and who.get('role') != 'admin' or not self._can(who, p + '/x' if p != 'users' else 'users', False):
                raise _Fail(403, 'Missing or insufficient permissions.', 'PERMISSION_DENIED')
            docs = [self._doc(k) for k in sorted(self.docs) if k.rsplit('/', 1)[0] == p]
            return 200, ({'documents': docs} if docs else {})
        if not self._can(who, p, req.method != 'GET', req.method == 'DELETE'):
            raise _Fail(403, 'Missing or insufficient permissions.', 'PERMISSION_DENIED')
        if req.method == 'GET':
            if p not in self.docs:
                raise _Fail(404, 'Document not found', 'NOT_FOUND')
            d = self._doc(p)
            # ?mask.fieldPaths=…: solo esos campos
            return 200, dict(d, fields={k: v for k, v in d['fields'].items() if k in q['mask.fieldPaths']}) if 'mask.fieldPaths' in q else d
        if req.method == 'DELETE':
            self.docs.pop(p, None)
            return 200, {}
        raise _Fail(400, 'unsupported', 'INVALID_ARGUMENT')


def _possible_label(v, unit):
    """Como possibleLabel: ¿pueden ser los de un alimento? Las partes, los 100 g y las kcal que pueden salir de lo demás."""
    kcal, fat, sat, carbs, sugar, fiber, protein, _ = v
    if kcal > 9000 or fat >= 0 and sat > fat or carbs >= 0 and sugar > carbs or fat + carbs + protein > 10050:
        return False
    if min(kcal, fat, carbs, protein) < 0:
        return True
    rest = max(0, 10000 - fat - carbs - protein)
    other = 700 * rest if unit == 'ml' else 70 * rest + (80 * rest if fiber < 0 else 200 * min(rest, fiber))
    return 1000 * kcal >= 765 * fat + 300 * protein - 160000 and 100000 * kcal <= 105 * (900 * fat + 400 * (carbs + protein) + other) + 16000000


def _masked(old, new, paths):
    """Los campos `old` con los de `paths` como están en `new` (el que no esté se quita). Una ruta puede ir a la clave de un mapa: p.`123`."""
    out = dict(old)
    for path in paths:
        k, _, sub = path.partition('.')
        if sub:
            sub = sub.strip('`')
            m = dict(out.get(k, {}).get('mapValue', {}).get('fields', {}))
            n = new.get(k, {}).get('mapValue', {}).get('fields', {})
            m.pop(sub, None)
            if sub in n:
                m[sub] = n[sub]
            out[k] = {'mapValue': {'fields': m}}
        elif k in new:
            out[k] = new[k]
        else:
            out.pop(k, None)
    return out


class _Fail(Exception):
    def __init__(self, status, msg, st=None):
        self.status, self.msg, self.st = status, msg, st or 'INVALID_ARGUMENT'


class _Req:
    def __init__(self, token):
        self.headers = {'authorization': 'Bearer ' + str(token)}


def _dec(v):
    if 'stringValue' in v:
        return v['stringValue']
    if 'integerValue' in v:
        return int(v['integerValue'])
    if 'doubleValue' in v:
        return v['doubleValue']
    if 'booleanValue' in v:
        return v['booleanValue']
    if 'nullValue' in v:
        return None
    if 'mapValue' in v:
        return {k: _dec(x) for k, x in v['mapValue'].get('fields', {}).items()}
    if 'arrayValue' in v:
        return [_dec(x) for x in v['arrayValue'].get('values', [])]
    return None
