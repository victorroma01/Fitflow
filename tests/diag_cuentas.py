"""Temporal: qué contesta el emulador a las consultas de recuento de Administración."""
import os, sys, time
HERE = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, HERE)
import contacto as T
from playwright.sync_api import sync_playwright
path = os.path.join(T.ROOT, 'dist', 'emu', 'pruebas', 'index.html')
SHOWN = []
def listen(pg, name):
    def on(r):
        if ':run' in r.url or 'adminInbox' in r.url or '/reports' in r.url:
            try:
                t = r.text()
            except Exception as e:
                t = 'sin cuerpo: %s' % e
            if r.status != 200 or '"error"' in t:
                print('   !!', name, r.status, r.url.split('/documents')[-1][:60], (r.request.post_data or '')[:230], '->', t.replace('\n', ' ')[:500], flush=True)
            elif len(SHOWN) < 6:
                SHOWN.append(1); print('   ok', name, r.url.split('/documents')[-1][:60], '->', t.replace('\n', ' ')[:200], flush=True)
    pg.on('response', on)
    pg.on('requestfailed', lambda r: print('   xx', name, r.url[-60:], r.failure, flush=True))
def state(pg):
    return pg.evaluate("[!!document.querySelector('[data-a=openTalks]'),(e=>e?e.innerText.replace(/\\s+/g,' ').slice(0,200):'')(document.getElementById('dg')),document.getElementById('sh').className,(e=>e?e.innerText.replace(/\\s+/g,' ').slice(0,160):'')(document.getElementById('sh')),errorLog().slice(-2).map(e=>e.w+': '+e.m)]")
fb = T.emulator()
with sync_playwright() as p:
    b = T.launch(p); k = T.Phones(b, fb, path)
    mia, adm = fb.account('mia_2', email='mia@example.com'), fb.account('Jefa_1', role='admin')
    print('SOLA'); c, pg = k.phone(adm); listen(pg, 'jefa')
    for i in range(8):
        pg.evaluate("A.closeSheet();A.openAdmin()"); pg.wait_for_timeout(1500)
        s = state(pg); print(i, s if not s[0] else 'bien', flush=True)
    c.close()
    # y la prueba de verdad, con lo que se ve al fallar
    keep = T.Phones.phone
    def phone(self, a, *x, **y):
        c, pg = keep(self, a, *x, **y); listen(pg, a['u']); return c, pg
    T.Phones.phone = phone
    keep_list = T.Phones.list
    def lst(self, pg):
        try:
            return keep_list(self, pg)
        except Exception as e:
            print('   LISTA', str(e)[:80], state(pg), flush=True); raise
    T.Phones.list = lst
    k = T.Phones(b, fb, path)
    for i in range(7):
        print('PRUEBA', i, flush=True)
        fb.clear(); mia, adm = fb.account('mia_2', email='mia@example.com'), fb.account('Jefa_1', role='admin')
        try:
            T.core(k, mia, adm)
        except Exception as e:
            print('   PARÓ', str(e)[:200], flush=True)
    b.close()
