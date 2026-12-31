"""Versión de pruebas (25-12-2026): Fallos y sugerencias, en una sola página (src/js/profile/perfil/avisos.js y README.md; lo que cambia en
system/report, profile/legal y los demás, en pruebas/parches/11-perfil.json). En el navegador, con dos móviles, el de un usuario y el de la
administración, y el Firebase de prueba de tests/fakefb.py.
- La app publicada, igual: «Informar de un fallo» en Ajustes y «Fallos y sugerencias» en Perfil.
- En Ajustes → Soporte hay una sola opción. «Informar de un fallo» no se dice en ningún sitio: ni en la bienvenida ni al avisar de que algo ha fallado.
- La página: los tres tipos de aviso y, debajo, los enviados. Lo demás del aviso sale al elegir el tipo; al cambiarlo, lo escrito se queda.
- Al enviarlo, lo escrito se cierra, el aviso queda el primero y llega a la nube una vez. Si es muy corto lo dice, y no se envía. Sin conexión queda «Sin
  enviar», y sale solo al volver la red. Si se sale de la página mientras se envía, no se vuelve a abrir.
- La administración lo contesta en su página, que dice dónde se verá, y el usuario lo ve en la suya. Si está escribiendo otro, la lista se pone al día sin tocar lo
  escrito ni mover la página, y la respuesta no se da por vista: sigue avisándose hasta que se ve.
- El contacto de privacidad abre la misma página con «Privacidad y datos» elegido, y su «←» vuelve al texto legal desde el que se abrió, por donde se
  estaba leyendo. Desde Ajustes, a Ajustes.
- En inglés, todo traducido. En 320 px nada se sale. Sin errores de página.

  python3 build.py && python3 build.py --pruebas && python3 tests/avisos.py [dist/pruebas/index.html] [dist/stratafit.html]
"""
import json
import os
import sys

from playwright.sync_api import sync_playwright

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, HERE)
import contacto  # noqa: E402  los dos móviles y las cuentas de prueba
from browser import launch  # noqa: E402
from contacto import Fake, Phones, wait  # noqa: E402

ROOT = os.path.dirname(HERE)
passes, fails, errs = [], [], contacto.errs

TOAST = "document.querySelector('#tt').innerText"
TITLE = "(document.querySelector('#sh h1')||{textContent:''}).textContent.trim()"
# la página, tal como se ve: los tipos (y el elegido), los campos del aviso, si se puede enviar y los enviados (tipo, estado, texto, respuesta)
PAGE = """(()=>{const p=document.getElementById('rpp');if(!p)return null;const s=p.closest('.sheet'),t=e=>e?e.innerText.replace(/\\s+/g,' ').trim():'',f=document.getElementById('rpx');
  return {title:t(s.querySelector('h1')),kinds:[...p.querySelectorAll('.report-kinds button')].map(t),on:t(p.querySelector('.report-kinds .on')),text:f&&f.value,areas:p.querySelectorAll('.report-areas button').length,
    tech:!!document.getElementById('rpd'),send:p.querySelectorAll('[data-a=reportSend]').length,bars:document.querySelectorAll('#sh .sticky-btn').length,
    list:[...p.querySelectorAll('#rpl .report-item')].map(e=>[t(e.querySelector('.report-kind')),t(e.querySelector('.status-pill')),t(e.querySelector('.report-text')),t(e.querySelector('.report-reply p'))]),
    empty:t(p.querySelector('#rpl>p')),y:Math.round(s.scrollTop),wide:s.scrollWidth-s.clientWidth}})()"""
# Ajustes → Soporte, sus filas
SUPPORT = """(A.openSettings(),[...document.querySelectorAll('#ajs .section-label')].filter(h=>/Soporte|Support/.test(h.textContent)).flatMap(h=>[...h.nextElementSibling.querySelectorAll('.setting-row')].map(b=>[b.dataset.a,b.querySelector('.setting-label').innerText.trim()])))"""


def check(name, cond, info=''):
    (passes if cond else fails).append(name)
    print(('  ok   ' if cond else '  FALLA'), name, ('' if cond else str(info)[:900]))


def back(pg):
    pg.click('#sh [aria-label=Volver]')
    pg.wait_for_timeout(600)


def sent(fb, a):
    return sorted(d for d in fb.docs if d.startswith('reports/%s-' % a['uid']))


def answer(fb, path, text):
    """La administración contesta (desde otro sitio) el aviso `path`."""
    fb.docs[path]['fields'].update({'rp': {'stringValue': text}, 'ra': {'integerValue': '1798156926175'}, 'st': {'stringValue': 'v'}})


def main(path, prod):
    with sync_playwright() as p:
        b = launch(p)
        fb = Fake()
        mia = fb.account('mia_2', email='mia@example.com')
        adm = fb.account('jefa', email='jefa@example.com', role='admin')
        k = Phones(b, fb, path)

        print('La app publicada, igual')
        c, pg = k.phone(mia, path=prod)
        ev = pg.evaluate
        ev("S.tab=3;R()")
        rows = ev("(A.openSettings(),[...document.querySelectorAll('#ajs .setting-row')].map(b=>b.innerText.trim()))")
        check('«Informar de un fallo» en Ajustes y «Fallos y sugerencias» en Perfil', 'Informar de un fallo' in rows and 'Fallos y sugerencias' in ev("document.getElementById('app').innerText"), rows)
        ev('A.openReport()')
        pg.wait_for_timeout(300)
        check('cada una, con su página', ev(TITLE) == 'Informar de un fallo' and ev("!!document.getElementById('rpx')&&!document.getElementById('rpl')"), ev(TITLE))
        c.close()

        print('Una sola opción')
        c, pg = k.phone(mia)
        ev = pg.evaluate
        rows = ev(SUPPORT)
        check('en Ajustes → Soporte', rows[:2] == [['openMyReports', 'Fallos y sugerencias'], ['openDiagnostics', 'Diagnóstico']] and len(rows) == 3 and rows[2][1].startswith('Enviar los fallos de la app'), rows)
        check('y en ningún otro sitio de la app', 'Informar de un fallo' not in ev("document.getElementById('sh').innerText") and not ev("!!(A.openReport||A.reportNew)"), ev("document.getElementById('sh').innerText")[:300])
        ev("queueMicrotask(()=>{throw new Error('prueba: algo falla')})")
        pg.wait_for_timeout(200)
        check('si algo falla, se dice dónde contarlo', ev(TOAST) == 'Algo ha fallado. Si se repite, cuéntalo en Ajustes → Fallos y sugerencias.', ev(TOAST))
        errs[:] = [e for e in errs if 'prueba: algo falla' not in e]

        print('La página')
        pg.click('#sh [data-a=openMyReports]')
        wait(pg, PAGE)
        pg.wait_for_timeout(500)
        s = ev(PAGE)
        check('arriba, qué se quiere contar; debajo, los enviados, que aún no hay ninguno', s['title'] == 'Fallos y sugerencias' and s['kinds'] == ['Fallo', 'Sugerencia de mejora', 'Privacidad y datos'] and s['on'] == ''
              and s['list'] == [] and s['empty'] == 'Aún no has enviado ninguno.', s)
        check('sin nada que rellenar hasta elegir el tipo', s['text'] is None and not s['tech'] and s['send'] == 0 and s['areas'] == 0, s)
        pg.click('[data-a=reportChooseKind][data-v=f]')
        pg.wait_for_timeout(300)
        s = ev(PAGE)
        check('con «Fallo»: dónde, qué ha pasado, los datos técnicos y «Enviar», que va detrás y no fijo abajo', s['on'] == 'Fallo' and s['areas'] == 8 and s['text'] == '' and s['tech'] and ev("document.getElementById('rpd').checked") and s['send'] == 1 and s['bars'] == 0, s)
        pg.fill('#rpx', 'corto')
        pg.click('[data-a=reportSend]')
        pg.wait_for_timeout(300)
        check('muy corto, lo dice y no se envía', 'al menos 10 letras' in ev(TOAST) and ev(PAGE)['text'] == 'corto' and not sent(fb, mia), ev(TOAST))
        pg.fill('#rpx', 'Poder poner una nota <b>a cada serie</b>')
        pg.click('[data-a=reportChooseKind][data-v=s]')
        pg.wait_for_timeout(300)
        s = ev(PAGE)
        check('al cambiar el tipo, lo escrito se queda y cambia lo que hace falta', s['on'] == 'Sugerencia de mejora' and s['text'] == 'Poder poner una nota <b>a cada serie</b>' and s['areas'] == 0 and not ev("document.getElementById('rpd').checked"), s)
        pg.click('[data-a=reportSend]')
        wait(pg, "/^Enviado/.test(%s)" % TOAST)
        pg.wait_for_timeout(400)
        s = ev(PAGE)
        d = fb.data(sent(fb, mia)[0]) if sent(fb, mia) else {}
        check('al enviarlo, lo escrito se cierra y queda en la lista, tal como se ha escrito', s['on'] == '' and s['text'] is None and s['y'] == 0 and s['list'] == [['Sugerencia de mejora', 'Pendiente', 'Poder poner una nota <b>a cada serie</b>', '']], s)
        check('llega una vez, con el usuario con el que firma', len(sent(fb, mia)) == 1 and d.get('k') == 's' and d.get('u') == '@mia_2' and d.get('st') == 'p', d)

        print('Sin conexión')
        fb.set_offline(c, True)
        pg.click('[data-a=reportChooseKind][data-v=f]')
        ev("A.reportChooseArea(2)")
        pg.fill('#rpx', 'La gráfica de peso se corta por la derecha')
        pg.click('[data-a=reportSend]')
        wait(pg, "/Sin conexión/.test(%s)" % TOAST)
        pg.wait_for_timeout(400)
        s = ev(PAGE)
        check('queda el primero, «Sin enviar»', [x[:2] for x in s['list']] == [['Fallo · Algo se ve mal', 'Sin enviar'], ['Sugerencia de mejora', 'Pendiente']] and len(sent(fb, mia)) == 1, s)
        fb.set_offline(c, False)
        k.sync(pg)
        wait(pg, "(S.reports||[]).every(x=>x.s)")
        ev('A.closeSheet();A.openSettings();A.openMyReports()')
        pg.wait_for_timeout(600)
        s = ev(PAGE)
        check('y sale solo al volver la red', [x[1] for x in s['list']] == ['Pendiente', 'Pendiente'] and len(sent(fb, mia)) == 2, s)

        print('La respuesta')
        first = sent(fb, mia)[-1]
        c2, pa = k.phone(adm)
        pa.evaluate("S.tab=3;R();A.openAdmin()")
        wait(pa, "!!document.querySelector('[data-a=openReports]')")
        pa.evaluate("A.openReports()")
        wait(pa, "document.querySelectorAll('.admin-report').length==2")
        pa.evaluate("[...document.querySelectorAll('.admin-report-head')].find(e=>/gráfica/.test(e.innerText)).click()")
        wait(pa, "!!document.getElementById('adrt')")
        check('al contestar, la administración lee dónde la verá el usuario', pa.evaluate("document.getElementById('adrt').placeholder") == 'La verá el usuario en Ajustes → Fallos y sugerencias', pa.evaluate("document.getElementById('adrt').placeholder"))
        # el usuario está escribiendo otro cuando llega
        pg.click('[data-a=reportChooseKind][data-v=s]')
        pg.wait_for_timeout(200)
        pg.fill('#rpx', 'Esto lo estoy escribiendo ahora')
        ev("document.querySelector('#sh .sheet').scrollTop=60")
        y = ev(PAGE)['y']
        pa.fill('#adrt', 'Arreglado: actualiza la app.')
        pa.click('[data-a=reportsReply]')
        wait(pa, "/contestada/.test((document.querySelector('.admin-report.on')||{}).innerText||'')||/[Rr]espuesta/.test(%s)" % TOAST)
        c2.close()
        check('la contesta', fb.data(first).get('rp') == 'Arreglado: actualiza la app.', fb.data(first))
        ev("(async()=>{const o=Date.now;Date.now=()=>o()+7*36e5;try{await syncNow()}finally{Date.now=o}})()")
        ok = wait(pg, PAGE + ".list.some(x=>x[3])", 8000)
        s = ev(PAGE)
        check('escribiendo otro aviso, la lista se pone al día sin tocar lo escrito ni mover la página', ok and s['text'] == 'Esto lo estoy escribiendo ahora' and s['on'] == 'Sugerencia de mejora' and s['y'] == y and s['list'][0][1:] == ['Contestada', 'La gráfica de peso se corta por la derecha', 'Arreglado: actualiza la app.'], [ok, s, y])
        check('y no se da por vista: Ajustes lo sigue avisando', ev(SUPPORT)[0] == ['openMyReports', 'Fallos y sugerencias\n1 respuesta nueva'] and ev("!!document.querySelector('#app .pf-dot')||(S.tab=3,R(),!!document.querySelector('#app .pf-dot'))"), ev(SUPPORT))
        pg.click('#sh [data-a=openMyReports]')
        pg.wait_for_timeout(600)
        s = ev(PAGE)
        check('al abrir la página se ve, y deja de avisarse', s['on'] == '' and s['text'] is None and s['list'][0][3] == 'Arreglado: actualiza la app.' and ev(SUPPORT)[0][1] == 'Fallos y sugerencias' and not ev("!!document.querySelector('#app .pf-dot')"), [s, ev(SUPPORT)])

        print('«←» y salir')
        pg.click('#sh [data-a=openMyReports]')
        pg.wait_for_timeout(600)
        back(pg)
        check('desde Ajustes, a Ajustes', ev(TITLE) == 'Ajustes', ev(TITLE))
        pg.click('#sh [data-a=openMyReports]')
        pg.wait_for_timeout(500)
        pg.click('[data-a=reportChooseKind][data-v=s]')
        pg.fill('#rpx', 'Que se pueda cambiar el orden')
        ev("A.reportSend();A.closeSheet()")
        wait(pg, "/^Enviado/.test(%s)" % TOAST)
        pg.wait_for_timeout(700)
        check('si se sale mientras se envía, se envía igual y la página no se vuelve a abrir', len(sent(fb, mia)) == 3 and ev("!document.querySelector('#sh .sheet')"), [len(sent(fb, mia)), ev(TITLE)])
        for kind, title in (('privacy', 'Política de privacidad de STRATAFIT Training & Nutrition'), ('terms', 'Aviso legal y condiciones de uso')):
            ev("A.openLegal(0,{dataset:{v:'%s'}})" % kind)
            wait(pg, "!!document.querySelector('#lgl [data-a=openPrivacyContact]')")
            pg.wait_for_timeout(500)
            link = "[...document.querySelectorAll('#lgl [data-a=openPrivacyContact]')].pop()"
            ev(link + ".scrollIntoView({block:'center',behavior:'instant'})")
            was = ev("Math.round(document.querySelector('#sh .sheet').scrollTop)")
            name = ev(TITLE)
            ev(link + '.click()')
            wait(pg, PAGE)
            pg.wait_for_timeout(600)
            s = ev(PAGE)
            check('el contacto de privacidad, desde «%s»: la misma página, con su tipo elegido' % title, name.startswith(title) and s['title'] == 'Fallos y sugerencias' and s['on'] == 'Privacidad y datos' and s['text'] == '' and len(s['list']) == 3, [name, s])
            back(pg)
            now = ev("Math.round(document.querySelector('#sh .sheet').scrollTop)")
            check('y su «←» vuelve a ese texto, por donde se estaba leyendo', ev(TITLE) == name and was > 300 and abs(now - was) <= 2, [ev(TITLE), was, now])
            back(pg)
            check('y la de este, a Perfil', ev("!document.querySelector('#sh .sheet')") and ev('S.tab') == 3, ev(TITLE))

        print('En una pantalla pequeña')
        pg.set_viewport_size({'width': 320, 'height': 568})
        ev("A.openMyReports()")
        pg.wait_for_timeout(500)
        pg.click('[data-a=reportChooseKind][data-v=f]')
        pg.wait_for_timeout(300)
        cut = ev("[...document.querySelectorAll('#rpp button,#rpp textarea')].filter(e=>e.scrollWidth>e.clientWidth+1).map(e=>e.innerText)")
        check('en 320 px nada se corta ni se sale', ev(PAGE)['wide'] <= 0 and cut == [], [ev(PAGE)['wide'], cut])
        c.close()

        print('La bienvenida')
        c, pg = k.phone(mia, store={'ff': json.dumps({'_parts': 1, 'tour': 1, 'welcomePending': 1})}, wait_ms=2500)
        text = pg.evaluate("(e=>e?e.innerText:'')(document.getElementById('wlc'))")
        check('dice dónde contar un fallo', 'cuéntanoslo en Ajustes → Fallos y sugerencias: nos ayuda mucho' in text, text[:300])
        c.close()

        print('En inglés')
        c, pg = k.phone(mia, lang='en')
        ev = pg.evaluate
        rows = ev(SUPPORT)
        ev("A.openMyReports()")
        pg.wait_for_timeout(500)
        ev("A.reportChooseKind(0,{dataset:{v:'f'}})")
        pg.wait_for_timeout(300)
        s = ev(PAGE)
        text = ev("document.getElementById('rpp').innerText")
        check('todo traducido', [r[1] for r in rows[:2]] == ['Bugs and suggestions', 'Diagnostics'] and rows[2][1].startswith('Send app errors') and s['title'] == 'Bugs and suggestions' and s['on'] == 'Bug' and s['list'][1][1] == 'Answered'
              and all(x in text for x in ["We'll answer right here.", 'What would you like to tell us?', 'Your reports', 'Send']), [rows, s, text[:400]])
        miss = ev("[...(window.__i18nMiss||[])].filter(x=>/aviso|fall|suger|contar|contesta|Privacidad/i.test(x)&&!/Navegador:|gráfica|Arreglado/.test(x))")
        check('sin frases sin traducir', not miss, miss)
        c.close()
        check('sin errores de página', not errs, errs[:5])
        b.close()
    print(f'\n{len(passes)} correctas, {len(fails)} fallan')
    if fails:
        print('FALLAN:', *fails, sep='\n  ')
        sys.exit(1)


if __name__ == '__main__':
    main(sys.argv[1] if len(sys.argv) > 1 else os.path.join(ROOT, 'dist', 'pruebas', 'index.html'), sys.argv[2] if len(sys.argv) > 2 else os.path.join(ROOT, 'dist', 'stratafit.html'))
