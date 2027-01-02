"""Versión de pruebas (24-12-2026): el nombre nuevo de la app, «STRATAFIT Training & Nutrition» (src/js/system/nombre, README.md; los textos
legales, en pruebas/parches/17-nombre.json).
- La app publicada, igual: «StrataFit» en el título, en la página que sale si no arranca, en la bienvenida y en sus textos legales, y ni rastro
  del nombre nuevo en su código.
- La versión de pruebas, con el nombre completo:
  · el título de la página, la pantalla de «no ha podido iniciarse» y el nombre con el que se instala;
  · los tres textos legales (Aviso legal 1.0.6 y Política de privacidad 1.0.9, que desde el 25-12-2026 llevan también el chat de Contacto, la revisión quincenal (02-01-2027) y, la política, las correcciones de productos (30-12) y los errores de la app (31-12); y consentimiento 1.0.2, del 24-12-2026): en el título o en la
    primera frase, que dice que se abrevia «StrataFit», y donde identifican la app; en lo demás no cambia ni una palabra (se compara con lo
    que decían antes de los parches del nombre, en español y en inglés);
  · la bienvenida del recorrido, Privacidad, los avisos de la cuenta, y lo que se comparte: el PDF del análisis (su título), la imagen de un
    entreno, un programa y el recordatorio de pesaje.
- Y con «StrataFit», como pidió: el logo (también para quien no lo ve), donde sale la versión (Perfil, el diagnóstico y el pie del PDF), lo que
  se lee debajo del icono y los nombres de los archivos.
- En inglés, lo mismo; y sin errores de página.

  python3 build.py && python3 build.py --pruebas && python3 tests/nombre.py [dist/pruebas/index.html] [dist/stratafit.html]
"""
import json
import os
import re
import sys

from playwright.sync_api import sync_playwright

HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.dirname(HERE)
sys.path.insert(0, HERE)
import nutricion_v5 as nv  # noqa: E402
from browser import launch  # noqa: E402

NAME = 'STRATAFIT Training & Nutrition'
SEED = open(os.path.join(HERE, 'seed.js'), encoding='utf-8').read()
# lo que se guarda o se comparte (con su nombre de archivo) y lo que se escribe en un lienzo
HOOK = """(() => { if (window.__files) { window.__files = []; window.__drawn = []; window.__shared = []; return; }
  window.__files = []; window.__drawn = []; window.__shared = [];
  const o = URL.createObjectURL; URL.createObjectURL = b => { if (!/^image\\/(webp|svg)/.test(b.type)) window.__files.push({ b, n: '' }); return o.call(URL, b); };
  const c = HTMLAnchorElement.prototype.click; HTMLAnchorElement.prototype.click = function () { if (this.download && window.__files.length) window.__files[window.__files.length - 1].n = this.download; return c.call(this); };
  const f = CanvasRenderingContext2D.prototype.fillText; CanvasRenderingContext2D.prototype.fillText = function (s) { window.__drawn.push(String(s)); return f.apply(this, arguments); };
  Object.defineProperty(navigator, 'share', { configurable: true, value: d => { window.__shared.push(d.title || ''); return Promise.resolve(); } }); })()"""
LEGAL = """v => (A.openLegal(0, { dataset: { v } }), new Promise(r => setTimeout(() => { const l = document.getElementById('lgl');
  r({ h: l.querySelector('h1').textContent.trim(), t: l.innerText.replace(/\\s+/g, ' ') }); }, 700)))"""
DIALOG = "(d => d ? d.textContent.replace(/\\s+/g, ' ').trim() : '')(document.querySelector('#dg [role=dialog]'))"
passes, fails = [], []


def check(name, cond, info=''):
    (passes if cond else fails).append(name)
    print(('  ok   ' if cond else '  FALLA'), name, ('' if cond else str(info)[:700]))


def wait(pg, js, secs=8):
    for _ in range(int(secs * 10)):
        try:
            v = pg.evaluate(js)
            if v:
                return v
        except Exception:
            pass
        pg.wait_for_timeout(100)
    return None


def patches():
    """Los parches del nombre en los textos legales: {módulo: [(lo que decía, lo que dice)]}."""
    out = {}
    for x in json.load(open(os.path.join(ROOT, 'pruebas', 'parches', '17-nombre.json'), encoding='utf-8'))['parches']:
        if x['archivo'] in ('data/legal.js', 'i18n/en-legal.js'):
            out.setdefault(x['archivo'], []).append((x['busca'], x['pon']))
    return out


def shared(pg):
    """Lo que se comparte: el título del PDF y su pie, los textos de la imagen de un entreno, el título al compartir un programa y el
    recordatorio de pesaje."""
    ev = pg.evaluate
    out = {}
    last = lambda kind, enc: ev("(f => f ? f.b.arrayBuffer().then(a => [f.n, new TextDecoder(%r).decode(a)]) : ['', ''])(window.__files.filter(f => /%s/.test(f.b.type)).pop())" % (enc, kind))
    ev(SEED)
    ev("A.selectTab(3);A.openAnalysis()")
    wait(pg, "!!document.querySelector('[data-a=analysisDownloadPdf]')")
    ev(HOOK)
    ev("document.querySelector('[data-a=analysisDownloadPdf]').click()")
    wait(pg, "window.__files.some(f => /pdf/.test(f.b.type))")
    pg.wait_for_timeout(300)
    out['pdfName'], pdf = last('pdf', 'windows-1252')
    m = re.search(r'/Title <FEFF([0-9A-Fa-f]*)>', pdf)
    out['pdfTitle'] = bytes.fromhex(m.group(1)).decode('utf-16-be') if m else ''
    lines = [re.sub(r'\\([()\\])', r'\1', s) for s in re.findall(r'\(((?:[^()\\]|\\.)*)\)\s*Tj', pdf)]
    out['pdfFoot'] = next((s for s in lines if re.search(r'V\d+\.\d+', s)), '')
    ev("A.closeSheet && A.closeSheet()")
    pg.wait_for_timeout(300)
    ev("S.weighReminder={on:1,n:1,u:'w',wd:1};A.selectTab(2);A.openWeight()")
    pg.wait_for_timeout(500)
    ev(HOOK)
    ev("A.weighReminderCalendar()")
    wait(pg, "window.__files.some(f => /calendar/.test(f.b.type))")
    out['icsName'], ics = last('calendar', 'utf-8')
    out['ics'] = ics.replace('\r\n ', '')
    ev("A.selectTab(0)")
    pg.wait_for_timeout(300)
    ev("A.startWorkout()")
    pg.wait_for_timeout(700)
    ev(HOOK)
    ev("W.sets[0][0].ok=1;A.finishSave()")
    pg.wait_for_timeout(900)
    ev("A.summaryShare()")
    wait(pg, "window.__files.some(f => /png/.test(f.b.type)) || window.__drawn.length > 6")
    out['drawn'] = ev("window.__drawn")
    return out


def main(path, prod):
    with sync_playwright() as p:
        b = launch(p)
        errs = []

        print('La app publicada, igual')
        code = open(prod, encoding='utf-8').read()
        check('sin el nombre nuevo en su código', 'Training & Nutrition' not in code and 'nameText' not in code and "L('StrataFit no ha podido iniciarse','StrataFit couldn’t start')" in code)
        pg = nv.page(b, prod, nv.Library(), errs)
        check('el título de la página', pg.title() == 'StrataFit', pg.title())
        old = {v: pg.evaluate(LEGAL, v) for v in ('terms', 'privacy', 'consent')}
        check('sus textos legales, con «StrataFit»', old['privacy']['h'] == 'Política de privacidad de StrataFit' and 'StrataFit es una aplicación de entrenamiento' in old['terms']['t']
              and 'Consientes de forma expresa que StrataFit trate' in old['consent']['t'], str({k: v['t'][:120] for k, v in old.items()}))
        pg.context.close()

        print('La versión de pruebas: la página')
        code = open(path, encoding='utf-8').read()
        check('la pantalla que sale si no arranca, en los dos idiomas', "L('STRATAFIT Training & Nutrition no ha podido iniciarse','STRATAFIT Training & Nutrition couldn’t start')" in code and "'StrataFit no ha podido" not in code)
        pg = nv.page(b, path, nv.Library(), errs)
        ev = pg.evaluate
        check('el título, con el nombre completo', pg.title() == NAME + ' · pruebas', pg.title())
        check('debajo del icono, «StrataFit»', ev("(m => m && m.content)(document.querySelector('meta[name=apple-mobile-web-app-title]'))") == 'StrataFit')

        print('Los textos legales')
        want = {'terms': ('Aviso legal y condiciones de uso', '1.0.6', '2 de enero de 2027'), 'privacy': ('Política de privacidad de ' + NAME, '1.0.9', '2 de enero de 2027'),
                'consent': ('Consentimiento informado para el tratamiento de datos de salud', '1.0.2', '24 de diciembre de 2026')}
        now = {v: ev(LEGAL, v) for v in want}
        for v, (title, ver, day) in want.items():
            d = now[v]
            check('%s: su título, su versión (%s) y su fecha' % (title, ver), d['h'] == title and '%s · Versión %s ' % (day, ver) in d['t'], d['h'] + ' ' + d['t'][:200])
            first = d['t'].find(NAME + ' (en adelante, «StrataFit»)')
            plain = d['t'].replace(NAME, '#')
            check('  lo primero, el nombre completo, que se abrevia «StrataFit»; después, la abreviatura', first > 0 and 'StrataFit' not in d['t'][:first] and plain.count('StrataFit') > 1, d['t'][max(0, first - 60):first + 120])
        check('en el Aviso legal, los derechos y la última línea', 'elementos propios de %s.' % NAME in now['terms']['t'] and '© 2026 V. M. Rodriguez Mazuelas — %s.' % NAME in now['terms']['t'])
        check('en la Política de privacidad, el responsable y la última línea', 'Aplicación: %s.' % NAME in now['privacy']['t'] and NAME + ' — Entrenamiento, nutrición y progreso personal.' in now['privacy']['t'])
        for f, k in (('data/legal.js', 'en español'), ('i18n/en-legal.js', 'en inglés')):
            ps = patches()[f]
            same = [a for a, z in ps if z.replace(NAME + ' (en adelante, «StrataFit»)', 'StrataFit').replace(NAME + ' (hereinafter, “StrataFit”)', 'StrataFit').replace(NAME, 'StrataFit') != a]
            check('lo único que cambia es el nombre, ' + k, len(ps) == 8 and not same, str(same))
        check('lo aceptado sigue valiendo: con las condiciones 1.0.2 y el consentimiento 1.0.1, la app se abre sin pedir nada',
              ev("account.cs.t.v + ' ' + account.cs.h.v") == '1.0.2 1.0.1' and not ev("!!document.querySelector('[data-a=consentAccept]')"))
        ev("A.closeSheet && A.closeSheet()")
        pg.wait_for_timeout(400)
        check('en Privacidad, encima de las tarjetas', 'Así protegemos tu información en %s.' % NAME in now['privacy']['t'])

        print('La cuenta y el recorrido')
        ev("A.consentWithdrawAsk()")
        pg.wait_for_timeout(400)
        t = ev(DIALOG)
        check('al retirar el consentimiento', '%s dejará de tratar tus datos de salud.' % NAME in t, t)
        ev("document.querySelector('#dg [role=dialog] button').click()")
        pg.wait_for_timeout(500)
        ev("delete S.tourSeen;ffPruebas.tourCheck()")
        wait(pg, "!!document.querySelector('#tour .sheet [data-a=rcStart]')")
        check('la bienvenida', ev("(document.querySelector('#tour h3') || {}).textContent") == 'Te damos la bienvenida a ' + NAME, ev("(document.querySelector('#tour')||{}).textContent"))
        ev("A.tourSkip()")
        pg.wait_for_timeout(400)

        print('Donde sigue «StrataFit»')
        ev("A.selectTab(3)")
        pg.wait_for_timeout(500)
        foot = ev("""(e => e ? [e.getAttribute('aria-label') || e.alt || '', e.closest('#app').innerText.trim().split('\\n').pop()] : [])([...document.querySelectorAll('#app .brand, #app .brand-logo, #app [aria-label^=StrataFit]')].pop())""")
        check('abajo de Perfil, la marca con la versión', foot and 'StrataFit' in foot[0] and NAME not in ev("document.getElementById('app').innerText"), str(foot))
        ev("A.openDiagnostics()")
        diag = wait(pg, "(document.getElementById('diagt') || {}).value") or ''
        check('el diagnóstico, con la versión', 'StrataFit ' + ev('APPV') in diag and NAME not in diag, diag[:300])
        ev("A.closeSheet && A.closeSheet()")
        pg.wait_for_timeout(300)

        print('Lo que se comparte')
        s = shared(pg)
        check('el PDF del análisis mensual: el título, con el nombre completo; su pie, con la versión, y su archivo, como siempre',
              s['pdfTitle'].startswith(NAME + ' · Análisis mensual') and s['pdfFoot'].startswith('StrataFit · ') and s['pdfName'].startswith('StrataFit-analisis-'), str([s['pdfTitle'], s['pdfFoot'], s['pdfName']]))
        check('la imagen de un entreno', 'Registrado con ' + NAME in s['drawn'], str(s['drawn']))
        check('el recordatorio de pesaje', 'Toca pesarse: registra tu peso en %s.' % NAME in s['ics'].replace('\\,', ',') and s['icsName'] == 'StrataFit-pesaje.ics', s['icsName'] + ' ' + s['ics'][:500])
        pg.context.close()

        print('En inglés')
        pg = nv.page(b, path, nv.Library(), errs, lang='en')
        ev = pg.evaluate
        now = {v: ev(LEGAL, v) for v in want}
        day = {'terms': 'January 2, 2027', 'privacy': 'January 2, 2027', 'consent': 'December 24, 2026'}
        check('los tres textos legales, con el nombre completo, su abreviatura, su versión y su fecha', now['privacy']['h'] == NAME + ' privacy policy'
              and all('%s · Version %s ' % (day[v], want[v][1]) in now[v]['t'] and NAME + ' (hereinafter, “StrataFit”)' in now[v]['t'] for v in want), str({k: v['t'][:200] for k, v in now.items()}))
        check('el responsable y las últimas líneas', 'Application: %s.' % NAME in now['privacy']['t'] and NAME + ' — Training, nutrition, and personal progress.' in now['privacy']['t'] and '© 2026 V. M. Rodriguez Mazuelas — %s.' % NAME in now['terms']['t'])
        check('y Privacidad', 'This is how we protect your information in %s.' % NAME in now['privacy']['t'])
        ev("A.closeSheet && A.closeSheet()")
        pg.wait_for_timeout(300)
        s = shared(pg)
        check('lo que se comparte', s['pdfTitle'].startswith(NAME + ' · ') and 'Logged with ' + NAME in s['drawn'] and 'log your weight in %s.' % NAME in s['ics'].replace('\\,', ','), str([s['pdfTitle'], s['drawn'], s['ics'][:400]]))
        pg.context.close()

        check('sin errores de página', not errs, str(errs[:3]))
        b.close()
    print('\n%d correctas, %d fallos' % (len(passes), len(fails)))
    return not fails


if __name__ == '__main__':
    a = sys.argv[1:]
    sys.exit(0 if main(a[0] if a else 'dist/pruebas/index.html', a[1] if len(a) > 1 else 'dist/stratafit.html') else 1)
