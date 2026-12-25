#!/usr/bin/env python3
"""StrataFit: las capturas de la documentación (docs/img), con la app publicada y una cuenta inventada.

  python3 tools/capturas.py                   todas (un par de minutos)
  python3 tools/capturas.py workout entreno   solo esas

Compila la app si hace falta y la abre en Chromium, del tamaño de un iPhone, con el reloj parado y los datos de tools/capturas.js. Abre cada
pantalla como lo haría un toque y guarda lo que se ve en docs/img/<nombre>.webp: 600 px de ancho y las esquinas redondeadas. No habla con
Firebase ni sale a internet.

Se lanza con cada versión nueva (docs/tecnica/desarrollo.md, «Publicar una versión»): docs/img/capturas.json dice con cuál se hicieron, y
tests/readme.test.mjs falla si no es la de la app. Las mismas pantallas dan siempre los mismos archivos, así que git solo enseña las que han
cambiado. La letra es la del sistema: con Inter instalada salen casi como en un iPhone.

Requiere:  pip install playwright pillow  &&  python3 -m playwright install chromium"""
import json
import os
import re
import shutil
import subprocess
import sys
import tempfile

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
sys.path[:0] = [os.path.join(ROOT, 'tools'), os.path.join(ROOT, 'tests')]  # tools/abrir.py antes que su prueba, tests/abrir.py
from abrir import newest, refresh, SOURCES  # noqa: E402
from browser import app_url, context_opts, launch  # noqa: E402
from playwright.sync_api import sync_playwright  # noqa: E402
from PIL import Image, ImageDraw  # noqa: E402

OUT = os.path.join(ROOT, 'docs', 'img')
SIZE = (390, 844)  # un iPhone, en puntos
WIDTH = 600        # el de cada imagen: en la documentación se ven a 200 px como mucho, y un móvil tiene tres por punto
NOW = '2026-12-17T18:05:00'

# la figura grande de «Cómo se hace» no para de moverse: su reloj se queda en el punto más bajo de la sentadilla
STILL = "(raf => { let n = 0; window.requestAnimationFrame = f => raf(() => f(n++ ? 1900 : 1)) })(requestAnimationFrame.bind(window)); "

# pantalla: lo que se ejecuta para llegar a ella. Las que piden más (varios pasos, sin sesión, otra versión) van en main
SCREENS = {
    # Entrenar
    'workout': "S.tab = 0; R()",
    'programas': "A.openPrograms()",
    'overview': "A.openOverview(0)",
    'libreria': "A.openLibrary()",
    'figura': STILL + "A.exerciseHowTo(0, { dataset: { n: 'Sentadilla' } })",
    'ficha': "A.openLibrary(); A.exerciseDetailByName(0, { dataset: { n: 'Remo con barra' } })",
    'rapido': "S.fastPrefs = { m: 35, g: [['Hombros', 70], ['Bíceps', 15], ['Tríceps', 15]], l: 'gym', t: 'db' }; A.openFast()",
    'carta': "A.openOnDemand()",
    'wod': "A.openWod()",
    'registros': "A.openLogs()",
    # Nutrición
    'nutricion': "S.tab = 1; R()",
    'comidas': "S.tab = 1; R(); scrollTo(0, 640)",
    'alimentos': "S.tab = 1; R(); A.openAddFood(3)",
    'mi-nutricion': "S.tab = 1; R(); A.openMyNutrition()",
    'semana': "S.tab = 1; R(); scrollTo(0, 1e5)",
    # Dashboard
    'dashboard': "S.tab = 2; R()",
    'progreso': "S.tab = 2; R(); (e => { e.value = [...e.options].findIndex(o => o.text == 'Press banca'); C.progressExercise(e) })(document.querySelector('[data-c=progressExercise]')); "
                "scrollTo(0, document.querySelector('[data-c=progressExercise]').closest('.card').offsetTop - 40)",
    # Perfil y Ajustes
    'perfil': "S.tab = 3; R()",
    'logros': "S.tab = 3; R(); A.openAchievements()",
    'medidas': "S.tab = 3; R(); A.openMeasures()",
    'analisis': "S.tab = 3; R(); A.openAnalysis()",
    'ajustes': "stopSync(); setTimeout(() => { syncState().st = 'ok'; S.tab = 3; R(); A.openSettings() }, 700)",
    'acento': "S.tab = 3; R(); A.openSettings(); A.openSettingsPage(0, { dataset: { v: 'acento' } })",
    'copia': "S.tab = 3; R(); A.openSettings(); A.openBackup()",
    'privacidad': "S.tab = 3; R(); A.openSettings(); A.openLegal(0, { dataset: { v: 'privacy' } })",
}


def script(path):
    """Un guion de los que se ejecutan en la página, sin sus líneas de comentario."""
    with open(os.path.join(ROOT, path), encoding='utf-8') as f:
        return '\n'.join(l for l in f.read().split('\n') if not l.startswith('//'))


def workout_running(page):
    """Un entreno a los doce minutos: dos series hechas y el descanso en marcha."""
    at = lambda hour: page.clock.set_fixed_time('2026-12-17T' + hour)
    at('17:52:20')
    page.evaluate("S.tab = 0; R(); A.startWorkout()")
    for hour, j in (('18:00:10', 0), ('18:04:02', 1)):
        at(hour)
        page.evaluate("j => document.querySelector(`[data-a=toggleSetDone][data-i=\"0\"][data-j=\"${j}\"]`).click()", j)
        page.wait_for_timeout(300)
    at(NOW[11:])
    page.wait_for_timeout(600)
    page.evaluate("scrollTo(0, 0)")


def previous_version(folder):
    """La app publicada tal cual, pero creyendo que es la versión de antes: así enseña el aviso de esta. Devuelve su página."""
    with open(os.path.join(ROOT, 'CHANGELOG.md'), encoding='utf-8') as f:
        before = re.findall(r'^## \[([\d.]+)\]', f.read(), re.M)[1]
    shutil.copytree(os.path.join(ROOT, 'dist', 'app'), folder)
    n = 0
    for f in os.listdir(os.path.join(folder, 'js')):
        path = os.path.join(folder, 'js', f)
        with open(path, encoding='utf-8') as h:
            code = h.read()
        # la versión instalada (core/util, APPV), que solo está ahí y en la nota de la versión (data/release)
        code, k = re.subn(r'="%s"' % re.escape(version()), '="%s"' % before, code)
        if k:
            n += k
            with open(path, 'w', encoding='utf-8') as h:
                h.write(code)
    if n != 1:
        raise SystemExit('No encuentro la versión en el código compilado (o está %d veces): hay que revisar previous_version' % n)
    return os.path.join(folder, 'index.html')


def version():
    with open(os.path.join(ROOT, 'src', 'js', 'core', 'util.js'), encoding='utf-8') as f:
        return re.search(r"export const APPV = '([^']+)'", f.read()).group(1)


def save(png, name):
    """Guarda la captura con las esquinas de un móvil: redondeadas y con un borde fino, para que se vea sobre claro y sobre oscuro."""
    im = Image.open(png).convert('RGB')
    h = round(im.height * WIDTH / im.width)
    im = im.resize((WIDTH, h), Image.LANCZOS)
    k = 4
    big = (WIDTH * k, h * k)
    radius = 62 * k
    mask = Image.new('L', big, 0)
    ImageDraw.Draw(mask).rounded_rectangle((0, 0, big[0] - 1, big[1] - 1), radius, fill=255)
    edge = Image.new('L', big, 0)
    ImageDraw.Draw(edge).rounded_rectangle((0, 0, big[0] - 1, big[1] - 1), radius, outline=110, width=3 * k)
    im.paste((190, 192, 200), mask=edge.resize((WIDTH, h), Image.LANCZOS))
    im.putalpha(mask.resize((WIDTH, h), Image.LANCZOS))
    im.save(os.path.join(OUT, name + '.webp'), quality=84, method=6)


def main(only):
    special = ('entreno', 'entrar', 'aviso')
    names = [n for n in (*SCREENS, *special) if not only or n in only]
    unknown = [n for n in only if n not in SCREENS and n not in special]
    if unknown:
        raise SystemExit('No hay ninguna captura que se llame %s. Las que hay: %s' % (', '.join(unknown), ', '.join((*SCREENS, *special))))
    bad = refresh(os.path.join(ROOT, 'dist', 'stratafit.html'), [sys.executable, 'build.py'])
    package = os.path.join(ROOT, 'dist', 'app', 'index.html')
    if not bad and (not os.path.exists(package) or os.path.getmtime(package) < max(newest(os.path.join(ROOT, s)) for s in SOURCES)):
        r = subprocess.run([sys.executable, 'build.py'], cwd=ROOT, capture_output=True, text=True)
        bad = r.stdout + r.stderr if r.returncode else ''
    if bad:
        raise SystemExit(bad)
    if not re.search(r'inter', subprocess.run(['fc-match', 'system-ui'], capture_output=True, text=True).stdout if shutil.which('fc-match') else 'inter', re.I):
        print('Aviso: la letra del sistema no es Inter; las capturas saldrán con otra')
    os.makedirs(OUT, exist_ok=True)
    tmp = tempfile.mkdtemp()
    shot = os.path.join(tmp, 'captura.png')
    single = os.path.join(ROOT, 'dist', 'stratafit.html')
    errors = []
    with sync_playwright() as p:
        browser = launch(p)

        def page_of(path, session=True):
            c = browser.new_context(viewport={'width': SIZE[0], 'height': SIZE[1]}, device_scale_factor=2, color_scheme='dark', has_touch=True, is_mobile=True, **context_opts(path))
            init = script('tests/init.js').replace("u:'Prueba'", "u:'Alex'")
            c.add_init_script(init if session else 'window.__sfNoSession = 1;' + init)
            page = c.new_page()
            page.on('pageerror', lambda e: errors.append(str(e)))
            page.clock.set_fixed_time(NOW)
            page.goto(app_url(path))
            page.wait_for_timeout(400)
            return page

        def take(page, name):
            page.wait_for_timeout(1500)  # lo que se descarga al abrirse, las figuras y las animaciones de entrada
            page.screenshot(path=shot, animations='disabled')
            save(shot, name)
            print('  ' + name)

        app = page_of(single)
        app.evaluate(script('tools/capturas.js'))
        app.evaluate('savesDone()')
        # la primera vez que la app se abre con estos datos hace cosas que ya no repite (una copia, un aviso), y la captura sale distinta:
        # esta no se guarda
        app.reload()
        app.wait_for_timeout(3500)
        for name in names:
            if name in SCREENS or name == 'entreno':
                app.clock.set_fixed_time(NOW)
                app.reload()
                app.wait_for_timeout(400)
                workout_running(app) if name == 'entreno' else app.evaluate(SCREENS[name])
                take(app, name)
                app.evaluate("W && A.discardWorkout && Store.del(Store.K.wip)")
            elif name == 'entrar':
                take(page_of(single, session=False), name)
            else:
                old = page_of(previous_version(os.path.join(tmp, 'app')))
                old.evaluate("(async () => { S.tab = 0; R(); await A.updateCheck(); })()")
                old.wait_for_selector('#upd', timeout=10000)
                take(old, name)
        browser.close()
    shutil.rmtree(tmp)
    if errors:
        raise SystemExit('La app ha dado errores: ' + ' · '.join(errors[:3]))
    if not only:
        with open(os.path.join(OUT, 'capturas.json'), 'w', encoding='utf-8') as f:
            json.dump({'version': version(), 'capturas': sorted(names)}, f, ensure_ascii=False, indent=2)
            f.write('\n')
    print('%d capturas de la %s en docs/img' % (len(names), version()))


if __name__ == '__main__':
    main(sys.argv[1:])
