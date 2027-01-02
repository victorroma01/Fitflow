"""Versión de pruebas (16-12-2026): la protección de datos al día (src/js/account/privacidad, README.md; los textos, sus
versiones y lo que cambia en la pantalla de la cuenta, en pruebas/parches/07-privacidad.json). Con el Firebase de prueba de tests/fakefb.py.
Las condiciones van por la 1.0.6, la política por la 1.0.9 y el consentimiento, por el 1.0.2: desde el 23-12-2026 solo han cambiado el
camino al contacto (profile/perfil, tests/perfil.py), el nombre de la app (system/nombre, tests/nombre.py), el chat (tests/contacto.py), las
correcciones de productos (tests/verificar.py), los fallos que llegan solos (tests/errores.py) y que todo son propuestas y hay que consultar a un
profesional (tests/quincena.py), así que las condiciones 1.0.2 y el consentimiento 1.0.1 siguen valiendo.
- La app publicada, igual: las casillas de siempre (16 años), el consentimiento informado 1.0 y la Política de privacidad 1.0,
  con sus tarjetas de siempre.
- La versión de pruebas: la casilla del consentimiento explícito, sin marcar, que dice qué datos abarca, para qué y que se puede
  retirar, y abre el consentimiento (sin marcarse); el consentimiento informado 1.0.2, con sus diez apartados (aparte de las
  condiciones, qué datos son, para qué y para qué no, qué va a la Librería, cómo retirarlo, la AEPD); la Política de privacidad
  1.0.9 (la Librería de alimentos en Supabase: qué se envía, los contadores y cuánto duran, que no se guarda lo que se busca;
  Supabase como encargado y sus transferencias; las animaciones guardadas en el dispositivo; las dos tarjetas nuevas; los
  menores: 18 años), con lo de antes (el correo) y sin lo que ya no dice.
- La edad mínima, 18 años (decidida el 05-12-2026): la casilla de las condiciones, su aviso si falta y las condiciones de uso,
  que lo dicen desde la 1.0.2.
- Se vuelven a pedir: una cuenta creada en la app publicada (condiciones y consentimiento 1.0) entra en la versión de pruebas y
  ve la pantalla de la aceptación con el aviso de que han cambiado las dos cosas y las dos casillas sin marcar. Al aceptar,
  quedan las condiciones 1.0.6 y el consentimiento 1.0.2 en el dispositivo y en su perfil de la nube, «Tus datos» lo dice y ya
  no se piden; la app publicada los da por buenos. Con solo las condiciones de antes, o solo el consentimiento, el aviso dice
  lo que ha cambiado.
- Sin nada aceptado, o con el consentimiento retirado, la pantalla dice lo de siempre (sin el aviso); con la sesión de las
  pruebas (tests/init.js: las condiciones 1.0.2 y el consentimiento 1.0.1, que siguen valiendo), la versión de pruebas se abre sin
  pedir nada.
- En inglés, lo mismo, traducido (los textos legales, con sus mismos apartados), y sin errores de página.

  python3 build.py && python3 build.py --pruebas && python3 tests/privacidad.py [dist/pruebas/index.html] [dist/stratafit.html]
"""
import json
import os
import sys

from playwright.sync_api import sync_playwright

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, HERE)
from browser import launch, app_url, context_opts  # noqa: E402
from fakefb import FakeFirebase  # noqa: E402

INIT = '\n'.join(l for l in open(os.path.join(HERE, 'init.js'), encoding='utf-8').read().split('\n') if not l.startswith('//'))
TEXT = "(e=>e?e.innerText.replace(/\\s+/g,' ').trim():'')(%s)"
LABEL = TEXT % "(e=>e&&e.closest('label'))(document.getElementById('lgc2'))"
INTRO = TEXT % "document.querySelector('#lgw .login-card .muted')"
BOXES = "[...document.querySelectorAll('#lgw .consent-check input')].map(i=>i.checked)"
OLD_LABEL = 'Acepto el tratamiento de mis datos de salud por StrataFit según el Consentimiento informado.'
NEW_LABEL = ('Doy mi consentimiento explícito para que STRATAFIT Training & Nutrition trate mis datos de salud (entrenamientos, alimentación, peso, '
             'medidas y lo que se calcula con ellos) solo para mi seguimiento, según el Consentimiento informado. Puedo retirarlo '
             'cuando quiera.')
EN_LABEL = ('I give my explicit consent for STRATAFIT Training & Nutrition to process my health data (workouts, nutrition, weight, measurements, and '
            'what is calculated from them) only for my own tracking, as described in the Informed consent. I can withdraw it at '
            'any time.')
NOTE_BOTH = ('Hemos actualizado las condiciones de uso, que ahora piden 18 años o más, y ampliado el consentimiento para tratar tus '
             'datos de salud, que ahora detalla qué datos son, para qué los usamos y para qué no. Léelos y, si estás de acuerdo, vuelve '
             'a marcar las casillas. Hasta entonces, la app no usa ni sincroniza tus datos.')
NOTE_TERMS = ('Hemos actualizado las condiciones de uso: ahora STRATAFIT Training & Nutrition es para personas de 18 años o más. Léelas y, si estás de '
              'acuerdo, vuelve a marcar las casillas. Hasta entonces, la app no usa ni sincroniza tus datos.')
EN_NOTE_BOTH = ('We have updated the terms of use, which now require you to be 18 or older, and expanded the consent to process your '
                'health data, which now details what data it covers, what we use it for, and what we do not. Read them and, if you '
                'agree, check the boxes again. Until then, the app does not use or sync your data.')
AGE_ES = 'Tengo 18 años o más y acepto las Condiciones de uso.'
AGE_OLD = 'Tengo 16 años o más y acepto las Condiciones de uso.'
AGE_PROBLEM = 'Para seguir, marca que tienes 18 años o más y que aceptas las condiciones de uso.'
LABEL1 = TEXT % "(e=>e&&e.closest('label'))(document.getElementById('lgc1'))"
NOTE = ('Hemos ampliado el consentimiento para tratar tus datos de salud: ahora detalla qué datos son, para qué los usamos y '
        'para qué no. Léelo y, si estás de acuerdo, vuelve a marcar las casillas. Hasta entonces, la app no usa ni sincroniza '
        'tus datos.')
USUAL = ('Para seguir usando STRATAFIT Training & Nutrition con tu cuenta, acepta las condiciones y da tu consentimiento para tratar los datos de '
         'salud. Hasta entonces, la app no usa ni sincroniza tus datos.')
GONE = 'Has retirado tu consentimiento y tus registros se han borrado.'
SECTIONS = ['1. Qué consientes', '2. Qué datos son', '3. Para qué los usamos', '4. Para qué no los usamos', '5. Base jurídica',
            '6. Quién puede verlos y dónde se guardan', '7. Si no lo das', '8. Cómo retirarlo', '9. Constancia de tu consentimiento',
            '10. Tus derechos y contacto']
EN_SECTIONS = ['1. What you consent to', '2. What data it covers', '3. What we use it for', '4. What we do not use it for',
               '5. Legal basis', '6. Who can see it and where it is stored', '7. If you do not give it', '8. How to withdraw it',
               '9. Record of your consent', '10. Your rights and contact']
CARDS = ['Registro con los datos imprescindibles', 'Tus datos de salud, protegidos', 'Almacenamiento y sincronización',
         'Sin publicidad ni seguimiento comercial', 'Búsquedas sin rastro', 'Tú tienes el control']
EN_CARDS = ['Sign-up with only the essentials', 'Your health data, protected', 'Storage and syncing', 'No advertising or commercial tracking',
            'Searches without a trace', 'You are in control']
passes, fails = [], []


def check(name, cond, info=''):
    (passes if cond else fails).append(name)
    print(('  ok   ' if cond else '  FALLA'), name, ('' if cond else str(info)[:700]))


def wait(pg, expr, timeout=20000):
    for _ in range(int(timeout / 100)):
        try:
            if pg.evaluate(expr):
                return True
        except Exception:
            pass
        pg.wait_for_timeout(100)
    return False


def main(path, prod):
    fb = FakeFirebase()
    errs = []
    with sync_playwright() as p:
        b = launch(p)

        def device(page_path, lang='es', session=None):
            """Un móvil con la app. session: None, sin sesión y con el Firebase de prueba; 'init', la sesión de las pruebas
            (tests/init.js), sin red hacia Firebase, como las demás pruebas de la versión de pruebas; o una constancia (cs) para una
            sesión que el Firebase de prueba no conoce: la pantalla de la aceptación se queda, como sin conexión (tests/login.py)."""
            c = b.new_context(viewport={'width': 390, 'height': 844}, color_scheme='dark', locale='en-US' if lang == 'en' else 'es-ES', **context_opts(page_path))
            c.add_init_script(('' if session == 'init' else 'window.__sfNoSession=1;window.__sfNet=1;') + 'window.__i18nMiss=new Set();'
                              + ("localStorage.setItem('fflang','en');" if lang == 'en' else ''))
            if isinstance(session, dict):
                acct = {'uid': 'prueba', 'u': 'Prueba', 'it': 'x.e30.x', 'rt': 'x', 'exp': 4102444800000, 'cs': session}
                c.add_init_script("try{if(!localStorage.getItem('ffacct')){localStorage.setItem('ffacct',%s);localStorage.setItem('ffown','prueba')}}catch(e){}"
                                  % json.dumps(json.dumps(acct)))
            c.add_init_script(INIT)
            if session != 'init':
                fb.install(c)
            pg = c.new_page()
            pg.on('pageerror', lambda e: errs.append(str(e)[:300]))
            pg.goto(app_url(page_path))
            wait(pg, 'window.__ffok')
            return c, pg

        def ticks(pg):
            pg.evaluate("for (const id of ['lgc1','lgc2']) { const e=document.getElementById(id); if (e && !e.checked) e.click(); }")

        def opened(pg):
            """La app abierta, sin el recorrido de la primera vez."""
            ok = wait(pg, "window.__ffok && !document.getElementById('lgw')", 20000)
            pg.wait_for_timeout(600)
            pg.evaluate("for (const id of ['tour','wlc']) { const e=document.getElementById(id); if (e) e.remove(); } S.tourSeen=1")
            return ok

        def login(pg, who, pw):
            pg.fill('#lgu', who)
            pg.fill('#lgp', pw)
            pg.click('[data-a=loginSubmit]')

        def legal(pg, kind):
            pg.evaluate("A.openLegal(0,{dataset:{v:'%s'}})" % kind)
            wait(pg, "!!document.getElementById('lgl')")
            pg.wait_for_timeout(300)
            return pg.evaluate("document.getElementById('lgl').innerText.replace(/\\s+/g,' ')")

        def heads(pg):
            return pg.evaluate("[...document.querySelectorAll('#lgl section h2')].map(h=>h.textContent.trim())")

        def cards(pg):
            return pg.evaluate("[...document.querySelectorAll('#lgl .legal-card h3')].map(h=>h.textContent.trim())")

        def sign_up(pg, who, pw):
            pg.evaluate("A.loginMode(0,{dataset:{v:'up'}})")
            pg.fill('#lgu', who)
            pg.fill('#lgp', pw)
            pg.fill('#lgp2', pw)
            ticks(pg)
            pg.click('[data-a=loginSubmit]')

        def cloud_cs(pg, uid, want, ms=8000):
            """La constancia del perfil de la nube (users/{uid}.cs), cuando su consentimiento es `want` (o lo que haya al final)."""
            cs = None
            for _ in range(int(ms / 200)):
                d = fb.data('users/' + uid) or {}
                cs = d.get('cs')
                if cs and cs.get('h', {}).get('v') == want:
                    break
                pg.wait_for_timeout(200)
            return cs

        print('La app publicada, igual')
        c, pg = device(prod)
        ev = pg.evaluate
        html = open(prod, encoding='utf-8').read()
        check('no lleva nada de la protección de datos de la versión de pruebas', 'healthConsentLabel' not in html and 'Búsquedas sin rastro' not in html
              and 'Hemos ampliado el consentimiento' not in html)
        ev("A.loginMode(0,{dataset:{v:'up'}})")
        check('crear la cuenta: las casillas de siempre (16 años), sin marcar', ev(LABEL) == OLD_LABEL and ev(LABEL1) == AGE_OLD and ev(BOXES) == [False, False], ev(LABEL))
        t = legal(pg, 'consent')
        check('el consentimiento informado de siempre (1.0)', 'Versión 1.0 ' in t + ' ' and 'Versión 1.0.1' not in t and 'al marcar la casilla «Acepto el tratamiento de mis datos de salud por StrataFit»' in t
              and heads(pg)[:2] == ['1. Qué consientes', '2. Qué datos son'] and len(heads(pg)) == 9, t[:300])
        t = legal(pg, 'privacy')
        check('la Política de privacidad de siempre (1.0), sin Supabase, con sus tarjetas', 'Versión 1.0 ' in t + ' ' and 'Supabase' not in t
              and 'Utilizamos Open Food Facts, una base de datos externa' in t and cards(pg)[1] == 'Información protegida' and cards(pg)[4] == 'Escáner privado', str(cards(pg)))
        c.close()

        print('Una cuenta creada en la app publicada: el consentimiento 1.0')
        c, pg = device(prod)
        sign_up(pg, 'ana', 'clave-ana-1')
        ok = opened(pg)
        uid = fb.uid_of('ana')
        cs = cloud_cs(pg, uid, '1.0')
        check('se crea con el consentimiento 1.0, también en su perfil de la nube', ok and pg.evaluate("account.cs.h.v") == '1.0' and cs and cs['h']['v'] == '1.0', str(cs))
        c.close()

        print('La versión de pruebas: la casilla y los textos')
        c, pg = device(path)
        ev = pg.evaluate
        ev("A.loginMode(0,{dataset:{v:'up'}})")
        check('crear la cuenta: la casilla del consentimiento explícito, que dice qué abarca y que se puede retirar, sin marcar',
              ev(LABEL) == NEW_LABEL and ev(BOXES) == [False, False], ev(LABEL))
        check('y la de las condiciones, con la edad mínima: 18 años', ev(LABEL1) == AGE_ES, ev(LABEL1))
        pg.click('label:has(#lgc2) [data-v=consent]')
        wait(pg, "!!document.getElementById('lgl')")
        pg.wait_for_timeout(300)
        t = ev("document.getElementById('lgl').innerText.replace(/\\s+/g,' ')")
        check('su enlace abre el consentimiento informado, en su versión 1.0.2 del 24-12', 'Consentimiento informado para el tratamiento de datos de salud' in t
              and 'Versión 1.0.2' in t and '24 de diciembre de 2026' in t, t[:300])
        ev("A.closeSheet && A.closeSheet()")
        pg.wait_for_timeout(300)
        check('y abrirlo no marca la casilla', ev("!document.getElementById('lgc2') || !document.getElementById('lgc2').checked"))
        t = legal(pg, 'consent')
        check('el consentimiento 1.0.2: sus diez apartados', heads(pg) == SECTIONS, str(heads(pg)))
        check('es aparte de las condiciones, para una sola finalidad, y otro uso pediría otro', 'Es un consentimiento aparte: aceptar las condiciones de uso o leer la Política de privacidad no equivale a darlo.' in t
              and 'con una sola finalidad' in t and 'te pediría un consentimiento aparte para ese uso concreto, y podrías negarte sin dejar de usar la aplicación' in t, t[:400])
        check('qué datos son, al detalle (programas, nivel, días de descanso, EMOM y AMRAP, fibra, sal, platos, plantilla, gráficas)',
              all(x in t for x in ['el nivel elegido (principiante, intermedio o avanzado)', 'los días de entreno y de descanso', 'las rondas de los bloques EMOM y AMRAP',
                                   'la fibra, la sal y los demás nutrientes', 'tus platos guardados, tu plantilla de comidas', 'tus elegidos de la Librería, las referencias de las etiquetas que confirmas', 'las estadísticas y las gráficas',
                                   'lesiones, medicación, frecuencia cardiaca ni datos de otros dispositivos']), t[:400])
        check('para qué no se usan: ni venta, ni publicidad, ni otros usuarios, ni IA, ni investigación, ni decisiones automatizadas',
              all(x in t for x in ['No los vendemos ni los cedemos a terceros.', 'No los usamos para publicidad ni para hacer perfiles comerciales.',
                                   'StrataFit no tiene perfiles públicos ni funciones sociales.', 'a servicios de inteligencia artificial',
                                   'No los usamos para investigar', 'decisiones automatizadas', 'Aparte de las consultas a la Librería de alimentos que explica el punto 6, solo salen de tu cuenta si tú lo decides']), t[:400])
        check('qué va a la Librería (solo las consultas), que la casilla sale sin marcar, retirarlo tan fácil como darlo, y la AEPD',
              'A la Librería de alimentos (Supabase) solo van tus consultas' in t and 'nunca las cantidades, las comidas ni el resto de tus registros' in t
              and 'Darlo es voluntario, y su casilla aparece sin marcar.' in t and 'de forma tan sencilla como lo diste' in t
              and ev("!!document.querySelector('#lgl a[href=\"https://www.aepd.es/\"]')") and 'Agencia Española de Protección de Datos' in t, t[-600:])
        check('y ya no habla de la casilla de antes', 'Acepto el tratamiento de mis datos de salud por StrataFit' not in t)
        t = legal(pg, 'privacy')
        check('la Política de privacidad 1.0.9, del 02-01, con lo del correo', 'Versión 1.0.9' in t and '2 de enero de 2027' in t
              and 'Para registrarte necesitas un correo electrónico, un nombre de usuario y una contraseña.' in t, t[:300])
        check('2 y 4: los datos al detalle (también las confirmaciones y los elegidos de la Librería), y el consentimiento aparte y solo para el seguimiento',
              'tus programas y rutinas, el nivel elegido, los días de entreno y de descanso' in t and 'aparte de la aceptación de las condiciones de uso' in t
              and 'se da marcando su propia casilla, que aparece sin marcar, y vale solo para esa finalidad' in t
              and 'también los límites de uso de la Librería de alimentos' in t and 'Confirmaciones nutricionales y elegidos de la Librería.' in t
              and '«Elegidos hace poco»: código, nombre, unidad y cantidad' in t, t[:400])
        check('8: la Librería en Supabase, qué se envía (también los códigos al copiar), los contadores con huellas y que no se guarda lo que se busca',
              all(x in t for x in ['es una copia adaptada de Open Food Facts', 'y está alojada en Supabase', 'se envían también los códigos de esos productos',
                                   'el testigo de tu sesión de Firebase', 'sino una huella de cada uno (la de la dirección IP, con una clave que cambia cada día)',
                                   'como máximo 25 horas después de tu última consulta', 'StrataFit no guarda lo que buscas ni los códigos que consulta.',
                                   'sin cantidades, comidas ni fechas', 'al poner al día tus «Elegidos hace poco» cuando cambia la Librería', 'directamente a Open Food Facts']), t[:400])
        check('11, 12, 13 y 15: las animaciones en el dispositivo, Supabase como encargado (Irlanda), sus transferencias y cuánto se guarda',
              all(x in t for x in ['las animaciones de los ejercicios que ves', 'Supabase: alojamiento y consulta de la Librería de alimentos, como encargado del tratamiento',
                                   'La base de datos está en la Unión Europea (Irlanda).', 'puede tratar datos en Estados Unidos y en Singapur',
                                   'Open Food Facts: origen de los datos de la Librería', 'si una cuenta se bloquea por abuso, su huella se guarda hasta que se desbloquea',
                                   'se guardan 400 días', 'hoy 1 día']), t[:400])
        check('y ya no dice lo de antes de la Librería', 'Utilizamos Open Food Facts, una base de datos externa' not in t
              and 'cuando se traten datos que tengan la consideración de datos relativos a la salud' not in t and 'Open Food Facts: consultas de alimentos y códigos de barras' not in t)
        check('las tarjetas: «Tus datos de salud, protegidos» y «Búsquedas sin rastro»', cards(pg) == CARDS
              and 'Solo con tu consentimiento explícito y solo para tu seguimiento. Nadie más ve tus registros, y puedes retirarlo cuando quieras.' in t
              and 'Lo que buscas en la Librería no se guarda, y las imágenes del escáner no salen de tu dispositivo.' in t, str(cards(pg)))
        check('los menores: StrataFit es para personas de 18 años o más', 'StrataFit está dirigida a personas de 18 años o más' in t
              and 'una persona menor de 18 años' in t and '16 años' not in t, t[:200])
        t = legal(pg, 'terms')
        check('las condiciones de uso 1.0.6, del 02-01: para crear una cuenta hay que tener 18 años o más', 'Versión 1.0.6' in t and '2 de enero de 2027' in t
              and 'Para crear una cuenta es necesario tener 18 años o más' in t and '16 años o más' not in t, t[:300])
        c.close()

        print('Se vuelve a pedir el consentimiento')
        c, pg = device(path)
        ev = pg.evaluate
        login(pg, 'ana', 'clave-ana-1')
        shown = wait(pg, "!!document.querySelector('[data-a=consentAccept]')", 15000)
        check('la cuenta de la app publicada (condiciones y consentimiento 1.0) ve la pantalla de la aceptación, con el aviso de que han cambiado los dos y las casillas sin marcar',
              shown and ev(INTRO) == NOTE_BOTH and ev(BOXES) == [False, False] and ev(LABEL) == NEW_LABEL and ev(LABEL1) == AGE_ES and ev("!!document.getElementById('lgw')"),
              str([ev(INTRO), ev(BOXES)]))
        ev("document.getElementById('lgc2').click()")
        pg.click('[data-a=consentAccept]')
        pg.wait_for_timeout(500)
        check('sin la casilla de las condiciones no se entra, y el aviso dice los 18 años', ev("!!document.querySelector('[data-a=consentAccept]')")
              and ev(TEXT % "document.getElementById('lge')") == AGE_PROBLEM, ev(TEXT % "document.getElementById('lge')"))
        ev("document.getElementById('lgc2').click();document.getElementById('lgc1').click()")
        pg.click('[data-a=consentAccept]')
        pg.wait_for_timeout(500)
        check('sin la casilla del consentimiento no se entra', ev("!!document.querySelector('[data-a=consentAccept]')") and 'consentimiento' in ev(TEXT % "document.getElementById('lge')"),
              ev(TEXT % "document.getElementById('lge')"))
        ticks(pg)
        pg.click('[data-a=consentAccept]')
        ok = opened(pg)
        cs = ev("account.cs")
        cloud = cloud_cs(pg, uid, '1.0.2')
        check('al aceptar, quedan las condiciones 1.0.6 y el consentimiento 1.0.2, en el dispositivo y en su perfil de la nube',
              ok and cs['h']['v'] == '1.0.2' and cs['h']['st'] == 1 and cs['t']['v'] == '1.0.6' and cloud and cloud['h']['v'] == '1.0.2' and cloud['h']['st'] == 1
              and cloud['t']['v'] == '1.0.6', str([cs, cloud]))
        t = legal(pg, 'privacy')
        check('«Tus datos» dice el consentimiento dado y su versión, la 1.0.2', 'Consentimiento para tratar tus datos de salud, dado el' in t and '(versión 1.0.2)' in t, t[:600])
        pg.reload()
        wait(pg, 'window.__ffok')
        pg.wait_for_timeout(800)
        check('y al abrir otra vez ya no se pide', ev("!document.getElementById('lgw') && !document.querySelector('[data-a=consentAccept]')"))
        c.close()
        c, pg = device(prod)
        login(pg, 'ana', 'clave-ana-1')
        wait(pg, "!!document.querySelector('[data-a=consentAccept]') || (window.__ffok && !document.getElementById('lgw'))", 15000)
        pg.wait_for_timeout(800)
        check('la app publicada da por buenos las condiciones 1.0.6 y el consentimiento 1.0.2: no los pide', not pg.evaluate("!!document.querySelector('[data-a=consentAccept]')")
              and not pg.evaluate("!!document.getElementById('lgw')"))
        c.close()

        print('Sin nada aceptado, retirado, y la sesión de las pruebas')
        c, pg = device(path, session={})
        wait(pg, "!!document.getElementById('lgc1')")
        check('sin nada aceptado, la pantalla dice lo de siempre', pg.evaluate(INTRO) == USUAL and pg.evaluate(BOXES) == [False, False], pg.evaluate(INTRO))
        c.close()
        c, pg = device(path, session={'t': {'v': '1.0.1', 'at': 1}, 'h': {'v': '1.0.1', 'at': 1, 'st': 1}})
        wait(pg, "!!document.getElementById('lgc1')")
        check('con solo las condiciones de antes (1.0.1), el aviso de que han cambiado, por los 18 años', pg.evaluate(INTRO) == NOTE_TERMS
              and pg.evaluate(BOXES) == [False, False], pg.evaluate(INTRO))
        c.close()
        c, pg = device(path, session={'t': {'v': '1.0.2', 'at': 1}, 'h': {'v': '1.0', 'at': 1, 'st': 1}})
        wait(pg, "!!document.getElementById('lgc1')")
        check('con solo el consentimiento de antes (1.0), el aviso de que se ha ampliado', pg.evaluate(INTRO) == NOTE, pg.evaluate(INTRO))
        c.close()
        c, pg = device(path, session={'t': {'v': '1.0', 'at': 1}, 'h': {'v': '1.0', 'at': 2, 'st': 0, 'ga': 1}})
        wait(pg, "!!document.getElementById('lgc1')")
        check('con el consentimiento retirado, que se retiró (no el aviso de que se ha ampliado)', pg.evaluate(INTRO).startswith(GONE), pg.evaluate(INTRO))
        c.close()
        c, pg = device(path, session='init')
        pg.wait_for_timeout(800)
        check('con las condiciones 1.0.2 y el consentimiento 1.0.1 ya aceptados, que siguen valiendo, la versión de pruebas se abre sin pedir nada', pg.evaluate("window.__ffok && !document.getElementById('lgw')"))
        c.close()

        print('En inglés')
        c, pg = device(path, 'en', session={'t': {'v': '1.0', 'at': 1}, 'h': {'v': '1.0', 'at': 1, 'st': 1}})
        ev = pg.evaluate
        wait(pg, "!!document.getElementById('lgc1')")
        check('el aviso de que han cambiado las condiciones y el consentimiento, y las casillas, traducidos', ev(INTRO) == EN_NOTE_BOTH and ev(LABEL) == EN_LABEL
              and ev(LABEL1).startswith('I am 18 or older and I accept the '), str([ev(INTRO), ev(LABEL), ev(LABEL1)]))
        t = legal(pg, 'consent')
        check('el consentimiento 1.0.2 en inglés, con sus mismos diez apartados', heads(pg) == EN_SECTIONS and 'Version 1.0.2' in t
              and 'This is a translation provided for convenience. If there is any discrepancy, the Spanish version prevails.' in t
              and 'It is a separate consent: accepting the terms of use or reading the Privacy policy does not amount to giving it.' in t
              and 'Only your queries go to the Food Library (Supabase)' in t and 'Spanish Data Protection Agency' in t, str(heads(pg)))
        t = legal(pg, 'privacy')
        check('y la Política de privacidad 1.0.9, con sus tarjetas y los 18 años', 'Version 1.0.9' in t and 'StrataFit is intended for people aged 18 or older' in t
              and 'a person under 18' in t and "StrataFit's Food Library is an adapted copy of Open Food Facts" in t
              and 'StrataFit does not store what you search for or the codes it looks up.' in t and 'Supabase: hosting and querying of the Food Library, as a processor.' in t
              and 'The application also stores on your device the exercise animations you view' in t and cards(pg) == EN_CARDS
              and 'We use Open Food Facts, an external database' not in t, str(cards(pg)))
        t = legal(pg, 'terms')
        check('y las condiciones de uso 1.0.6, con los 18 años', 'Version 1.0.6' in t and 'To create an account, you must be 18 or older' in t, t[:300])
        miss = ev("[...(window.__i18nMiss||[])].filter(x=>/consentimiento|Puedo retirarlo|Hemos ampliado|Hemos actualizado|18 años|Librería|Búsquedas|salud/.test(x))")
        check('sin nada por traducir', not miss, str(miss))
        c.close()
        check('sin errores de página', not errs, str(errs[:5]))
        b.close()
    print(f'\n{len(passes)} correctas, {len(fails)} fallan')
    if fails:
        print('FALLAN:', *fails, sep='\n  ')
        sys.exit(1)


if __name__ == '__main__':
    ROOT = os.path.dirname(HERE)
    main(sys.argv[1] if len(sys.argv) > 1 else os.path.join(ROOT, 'dist', 'pruebas', 'index.html'), sys.argv[2] if len(sys.argv) > 2 else os.path.join(ROOT, 'dist', 'stratafit.html'))
