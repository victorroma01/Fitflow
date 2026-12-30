#!/usr/bin/env python3
"""StrataFit · las animaciones de los ejercicios (versión de pruebas: src/js/extras/animaciones, README.md).

Importa una entrega de animaciones (el ZIP o su carpeta, con manifest_maestro.json y los manifest.json de cada lote) y la deja
en el repositorio, sin tocar sus archivos:

  python3 tools/animaciones.py ENTREGA [--sexo m] [--vincular ID=Ejercicio ...] [--en-lugar-de ID=ID ...] [--informe archivo.json]
  python3 tools/animaciones.py ENTREGA --sustituir MANIFIESTO --ids ID,ID… [--sexo m] [--informe archivo.json]
  python3 tools/animaciones.py ENTREGA --anadir ID=Ejercicio [--sexo m] [--informe archivo.json]
  python3 tools/animaciones.py --revincular ID=Ejercicio [--sexo m] [--informe archivo.json]
  python3 tools/animaciones.py --portadas-del-video [--ids L05-07,…] [--sexo m] [--informe archivo.json]
  python3 tools/animaciones.py --recomprimir CRF --ids L08-01,… [--sexo m] [--informe archivo.json]
  python3 tools/animaciones.py --comprobar        (sin entrega: que lo del repositorio cuadra, archivo a archivo)

- Comprueba cada vídeo: su SHA-256 contra el del manifiesto y, con ffprobe, H.264, 960 × 540, 60 FPS, sus fotogramas y su
  duración (las del manifiesto), sin audio, yuv420p y el índice (moov) al principio, para que empiece a verse sin bajarlo
  entero. Si algo no cuadra, para y no copia nada.
- Vincula cada ficha con el ejercicio de la librería que se llama exactamente igual (data/library y los que añade la versión de
  pruebas: el nombre es lo que identifica un ejercicio en la app y en lo guardado). Si no hay ninguno, con el que se llamaba así
  antes: los que salieron de la librería por ser el mismo que otro llevan el suyo en data/aliases (EX_RETIRED: «Prensa 45°» es
  «Prensa»). Si tampoco, o si ese ejercicio ya tiene otra animación, no la vincula ni copia sus archivos: la deja en
  «sin_vincular», con los parecidos que hay en la librería, para que el propietario decida. Una que él haya confirmado se vincula
  a mano: con --vincular ID=Ejercicio o, si ha elegido la nueva para un ejercicio que ya tenía otra, con --en-lugar-de
  L20-03=L03-02 (la de antes sale con sus archivos y queda apuntada en «relevadas»).
- Repetir la importación de una entrega no cambia nada: la ficha que ya tiene su ejercicio se queda con él.
- Una ficha que reutiliza el vídeo de otra (en el manifiesto maestro, «referencias»: L10-02 usa el de L09-10) apunta a sus
  archivos: no se copian dos veces.
- Copia, tal cual, el vídeo de cada ficha vinculada a src/media/ejercicios/<sexo>/, con su huella en el nombre
  (<ID>.<8 cifras del SHA-256>.mp4, <ID>-portada.<…>.webp): un archivo que cambie es otro nombre, así que lo guardado en el
  móvil nunca se queda viejo. Su portada es la de la entrega, tal cual, si es el primer fotograma del vídeo a 960 × 540 (así la
  app pasa de la portada al vídeo sin salto); si no, se hace con ese fotograma, en WebP con calidad 80 (desde el 17-12-2026, a
  petición del propietario). Las posturas no se copian: el vídeo ya las lleva y la app no las usa.
- Hace la miniatura de cada portada (<ID>-mini.<…>.webp, 216 × 216, para las filas de 48, 64 y 72 px hasta 3×): un cuadrado
  alrededor de la figura (lo que no es fondo negro), con fondo negro donde la portada no llega, sin ningún otro cambio.
- Escribe src/media/ejercicios/animaciones.json (todo: fichas, huellas, duraciones, las que no se vincularon y de qué entrega
  viene cada una) y, a partir de él, src/js/extras/animaciones/indice.js, lo que lee la app. Lo que ya había de otras entregas
  se conserva.
Con --sustituir, una entrega de corrección (un lote o parte de él, con su manifest.json, que no tiene por qué ser el
maestro; o una sola ficha, con el suyo): cambia los archivos de las fichas de --ids, que ya tienen animación, por los de la entrega, comprobados igual, sin
crear ninguna ficha ni cambiar su ejercicio. Lo que reutiliza los archivos de una de ellas (L10-02, los de L09-10) pasa a
los nuevos, y los archivos viejos que ya no usa nadie se borran.
Con --portadas-del-video, sin entrega: rehace la portada (y su miniatura) de las fichas de --ids, o de todas, con el primer
fotograma de su vídeo, como al importar. Con --recomprimir CRF --ids, sin entrega: vuelve a comprimir el vídeo de esas fichas
(H.264, perfil High, con ese CRF, preset veryfast, sin audio y con el índice al principio), sin tocar sus fotogramas, su
duración ni sus 60 FPS; se usa con un lote exportado con mucha más calidad de la necesaria (el 08, con CRF 9: 17-12-2026).
Lo que se rehace aquí, sin entrega, queda apuntado en el JSON («retoques», y en cada ficha).
Con --anadir, de una entrega maestra: vincula una ficha que se quedó sin vincular al ejercicio que confirma el propietario
(también uno que solo tiene la versión de pruebas: library/nombres, programs/ondulante) y copia sus archivos. También de una entrega
de una sola ficha, suelta en su manifest.json. Si no trae ID, se llama como sus archivos en la entrega (Remo_Alto_Hammer): no se inventa
uno. Y si su portada no es el primer fotograma del vídeo, pero una de sus posturas sí, la portada es esa postura, tal cual.
Con --revincular, sin entrega: una ficha ya vinculada pasa a otro ejercicio que confirma el propietario (L08-02, del cruce de
poleas de siempre al nuevo de la versión de pruebas: library/nombres), con los mismos archivos: no copia ni borra nada.
Con --comprobar, sin entrega: que cada ficha del JSON tiene sus tres archivos con su huella, que no hay archivos de más ni
repetidos y que indice.js es el que sale del JSON (lo usa tests/animaciones.test.mjs).
"""
import argparse
import hashlib
import io
import json
import os
import re
import shutil
import subprocess
import sys
import tempfile
import zipfile

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
MEDIA = os.path.join(ROOT, 'src', 'media', 'ejercicios')
DATA = os.path.join(MEDIA, 'animaciones.json')
INDEX = os.path.join(ROOT, 'src', 'js', 'extras', 'animaciones', 'indice.js')
MINI = 216
# la portada: el primer fotograma del vídeo, a su tamaño (960 × 540), en WebP con esta calidad
COVER_QUALITY = 80
SEXES = ('m', 'f')
# los tres archivos de una ficha, en el JSON
FILES = ('mp4', 'portada', 'mini')


def die(msg):
    print('ERROR: ' + msg, file=sys.stderr)
    sys.exit(1)


def sha256(path):
    h = hashlib.sha256()
    with open(path, 'rb') as f:
        for b in iter(lambda: f.read(1 << 20), b''):
            h.update(b)
    return h.hexdigest()


def library_names():
    """Los nombres de los ejercicios de la librería (data/library), como los ve la app; sus otros nombres para el buscador
    (data/aliases: EX_ALIASES), y los que ya no están porque eran el mismo que otro, con el que queda (EX_RETIRED), con node."""
    url = lambda f: json.dumps('file://' + os.path.join(ROOT, 'src', 'js', 'data', f))
    js = ("globalThis.window={};Promise.all([import(%s),import(%s)]).then(([l,a])=>process.stdout.write(JSON.stringify("
          "[l.EXERCISES.map(e=>e.n),a.EX_ALIASES,Object.fromEntries(a.EX_RETIRED)])))" % (url('library.js'), url('aliases.js')))
    r = subprocess.run(['node', '--input-type=module', '-e', js], capture_output=True, text=True)
    if r.returncode:
        die('no se pudo leer la librería con node:\n' + r.stderr[-800:])
    return json.loads(r.stdout)


# los módulos de la versión de pruebas que añaden ejercicios a la librería (solo datos), con el nombre de su lista
TEST_EXERCISES = (('programs/ondulante/ejercicios.js', 'NEW_EXERCISES'), ('library/nombres/datos.js', 'LOT_EXERCISES'))


def test_names():
    """Los nombres de los ejercicios que añade la versión de pruebas a la librería (TEST_EXERCISES), con node."""
    mods = [(os.path.join(ROOT, 'src', 'js', f), k) for f, k in TEST_EXERCISES if os.path.exists(os.path.join(ROOT, 'src', 'js', f))]
    if not mods:
        return []
    js = ("Promise.all([%s]).then(ms=>process.stdout.write(JSON.stringify(ms.flatMap(([m,k])=>m[k].map(x=>x.n)))))"
          % ','.join('import(%s).then(m=>[m,%s])' % (json.dumps('file://' + m), json.dumps(k)) for m, k in mods))
    r = subprocess.run(['node', '--input-type=module', '-e', js], capture_output=True, text=True)
    if r.returncode:
        die('no se pudieron leer los ejercicios de la versión de pruebas con node:\n' + r.stderr[-800:])
    return json.loads(r.stdout)


STOP = {'con', 'en', 'de', 'del', 'a', 'al', 'la', 'el', 'las', 'los', 'y'}


def words(s):
    """Las palabras de un nombre, sin acentos ni las cortas que no dicen nada, cortadas a 6 letras (mancuerna = mancuernas)."""
    import unicodedata
    s = ''.join(c for c in unicodedata.normalize('NFD', s.lower()) if unicodedata.category(c) != 'Mn')
    return {w[:6] for w in s.replace('°', ' ').split() if w not in STOP}


def look_alike(name, lib, aliases):
    """Los ejercicios de la librería que más se parecen a `name` (para que el propietario elija; no se vincula ninguno):
    primero los que lo llevan entre sus otros nombres del buscador; después, los que más palabras comparten."""
    w = words(name)
    alias = [n for n, text in aliases.items() if name.lower() in text.lower()]
    score = lambda n: len(w & words(n)) / max(len(w), len(words(n)))
    near = sorted((n for n in lib if n not in alias and score(n) >= 0.5), key=lambda n: (-score(n), abs(len(n) - len(name))))
    return (alias + near)[:4]


def delivery_name(path):
    """El nombre de la entrega, sin el prefijo que pone la subida de archivos (8 cifras hexadecimales y un guion)."""
    return re.sub(r'^[0-9a-f]{8}-', '', os.path.basename(path.rstrip('/')))


def open_delivery(path, tmp):
    """La carpeta de la entrega: la dada o, si es un ZIP, la suya descomprimida en tmp (sin rutas que salgan de ella)."""
    if os.path.isdir(path):
        return path
    if not zipfile.is_zipfile(path):
        die('%s no es una carpeta ni un ZIP' % path)
    with zipfile.ZipFile(path) as z:
        for n in z.namelist():
            if n.startswith('/') or '..' in n.replace('\\', '/').split('/'):
                die('el ZIP trae una ruta que sale de su carpeta: %s' % n)
        z.extractall(tmp)
    return tmp


def probe(path):
    """Lo que dice ffprobe del vídeo: su pista de vídeo, si hay audio y su duración."""
    if not shutil.which('ffprobe'):
        die('hace falta ffprobe (ffmpeg) para comprobar los vídeos')
    r = subprocess.run(['ffprobe', '-v', 'error', '-count_frames', '-show_streams', '-show_format', '-of', 'json', path],
                       capture_output=True, text=True)
    if r.returncode:
        die('ffprobe no puede leer %s: %s' % (path, r.stderr.strip()[:300]))
    d = json.loads(r.stdout)
    video = [s for s in d['streams'] if s['codec_type'] == 'video']
    audio = [s for s in d['streams'] if s['codec_type'] == 'audio']
    return (video[0] if video else None), audio, float(d['format'].get('duration', 0))


def top_atoms(path):
    """Las cajas de primer nivel del MP4, en orden (ftyp, moov, mdat…)."""
    out, data = [], open(path, 'rb').read()
    i = 0
    while i + 8 <= len(data):
        size = int.from_bytes(data[i:i + 4], 'big')
        kind = data[i + 4:i + 8].decode('latin1')
        if size == 1:
            size = int.from_bytes(data[i + 8:i + 16], 'big')
        elif size == 0:
            size = len(data) - i
        if size < 8:
            break
        out.append(kind)
        i += size
    return out


def check_video(path, e):
    """Los fallos del vídeo de la ficha e (lista vacía si está bien)."""
    v, audio, dur = probe(path)
    bad = []
    if not v:
        return ['sin pista de vídeo']
    frames = int(v.get('nb_read_frames') or v.get('nb_frames') or 0)
    if v.get('codec_name') != 'h264':
        bad.append('códec %s' % v.get('codec_name'))
    if (v.get('width'), v.get('height')) != (960, 540):
        bad.append('tamaño %sx%s' % (v.get('width'), v.get('height')))
    if v.get('r_frame_rate') != '60/1':
        bad.append('%s FPS' % v.get('r_frame_rate'))
    if frames != int(e['fotogramas']):
        bad.append('%d fotogramas (el manifiesto dice %s)' % (frames, e['fotogramas']))
    if abs(dur - float(e['duracion_s'])) > 0.02:
        bad.append('%.3f s (el manifiesto dice %s)' % (dur, e['duracion_s']))
    if audio:
        bad.append('lleva audio')
    if v.get('pix_fmt') != 'yuv420p':
        bad.append('píxeles %s' % v.get('pix_fmt'))
    atoms = top_atoms(path)
    if 'moov' not in atoms or 'mdat' not in atoms or atoms.index('moov') > atoms.index('mdat'):
        bad.append('el índice (moov) no va al principio')
    return bad


def mini(cover_path):
    """La miniatura de una portada: un cuadrado alrededor de lo que no es fondo negro, MINI × MINI, en WebP (bytes)."""
    from PIL import Image
    im = Image.open(cover_path).convert('RGB')
    w, h = im.size
    gray = im.convert('L').point(lambda p: 255 if p > 40 else 0)
    box = gray.getbbox() or (0, 0, w, h)
    cx, cy = (box[0] + box[2]) / 2, (box[1] + box[3]) / 2
    side = max(box[2] - box[0], box[3] - box[1]) * 1.12
    side = max(side, min(w, h) * 0.5)
    left, top = round(cx - side / 2), round(cy - side / 2)
    s = round(side)
    sq = Image.new('RGB', (s, s), (0, 0, 0))
    sq.paste(im.crop((max(0, left), max(0, top), min(w, left + s), min(h, top + s))), (max(0, -left), max(0, -top)))
    sq = sq.resize((MINI, MINI), Image.LANCZOS)
    buf = io.BytesIO()
    sq.save(buf, 'WEBP', quality=82, method=6)
    return buf.getvalue()


def load_data():
    if os.path.exists(DATA):
        return json.load(open(DATA, encoding='utf-8'))
    return {'entregas': [], 'm': [], 'f': [], 'sin_vincular': []}


def save_data(d):
    os.makedirs(MEDIA, exist_ok=True)
    with open(DATA, 'w', encoding='utf-8') as f:
        json.dump(d, f, ensure_ascii=False, indent=1)
        f.write('\n')


def js_string(s):
    return "'" + s.replace('\\', '\\\\').replace("'", "\\'") + "'"


def index_js(d):
    """indice.js, lo que lee la app, a partir del JSON: por cada ejercicio, una cadena corta («L01-01:3c3134e0:edc34c67:
    f3e02f0b:2.8»: la ficha, las huellas del vídeo, la portada y la miniatura, y los segundos), que extras/animaciones
    convierte en los nombres de sus archivos. La de una ficha que reutiliza los archivos de otra lleva las dos: «L10-02>L09-10».
    Sin espacios: no es una frase (tools/i18n.js no la busca en el diccionario)."""
    head = ('/* ═══ extras/animaciones/indice ═══\n'
            '   Generado por tools/animaciones.py a partir de src/media/ejercicios/animaciones.json: no se edita a mano. Por cada\n'
            '   sexo (m, f), el nombre exacto de un ejercicio de la librería y su animación, en una cadena separada por «:»: la ficha\n'
            '   de la entrega (con «>» y la de la ficha cuyos archivos reutiliza, si es el caso), las huellas (8 cifras de su SHA-256)\n'
            '   del vídeo, la portada y la miniatura, y los segundos que dura. Los archivos, en media/ejercicios/<sexo>/:\n'
            '   <ficha>.<huella>.mp4, <ficha>-portada.<huella>.webp y <ficha>-mini.<huella>.webp (extras/animaciones, animOf).\n'
            '   Define: ANIM\n'
            '*/\n')
    out = []
    for sx in SEXES:
        rows = sorted(d[sx], key=lambda r: r['id'])
        body = []
        for r in rows:
            owner = r['mp4'].split('.')[0]
            sec = ('%.3f' % float(r['duracion_s'])).rstrip('0').rstrip('.')
            key = r['id'] if owner == r['id'] else '%s>%s' % (r['id'], owner)
            body.append('    %s: %s' % (js_string(r['ejercicio']), js_string(':'.join([key, r['sha256'][:8], r['sha256_portada'][:8], r['sha256_mini'][:8], sec]))))
        out.append('  %s: {%s}' % (sx, ('\n' + ',\n'.join(body) + '\n  ') if body else ''))
    return head + ('/** sexo → ejercicio → «ficha[>la de sus archivos]:huella-vídeo:huella-portada:huella-miniatura:segundos»\n'
                   '    @type {Record<string, Record<string, string>>} */\n'
                   'export const ANIM = {\n%s\n};\n' % ',\n'.join(out))


def check_repo(d):
    """Los fallos de lo que hay en el repositorio (lista vacía si cuadra)."""
    bad, used = [], set()
    for sx in SEXES:
        names = set()
        for r in d[sx]:
            if r['ejercicio'] in names:
                bad.append('%s: «%s» tiene dos animaciones' % (r['id'], r['ejercicio']))
            names.add(r['ejercicio'])
            for key, hk in (('mp4', 'sha256'), ('portada', 'sha256_portada'), ('mini', 'sha256_mini')):
                rel = os.path.join(sx, r[key])
                p = os.path.join(MEDIA, rel)
                used.add(rel)
                if not os.path.exists(p):
                    bad.append('%s: falta %s' % (r['id'], rel))
                elif sha256(p) != r[hk]:
                    bad.append('%s: %s no es el que dice el JSON' % (r['id'], rel))
                elif r[key].split('.')[-2] != r[hk][:8]:
                    bad.append('%s: %s no lleva su huella en el nombre' % (r['id'], rel))
    for sx in SEXES:
        folder = os.path.join(MEDIA, sx)
        for f in sorted(os.listdir(folder)) if os.path.isdir(folder) else []:
            if os.path.join(sx, f) not in used:
                bad.append('archivo de más: %s/%s' % (sx, f))
    if not os.path.exists(INDEX) or open(INDEX, encoding='utf-8').read() != index_js(d):
        bad.append('src/js/extras/animaciones/indice.js no es el que sale del JSON (python3 tools/animaciones.py --indice)')
    return bad

def first_frame_cover(video):
    """La portada de un vídeo: su primer fotograma, a 960 × 540 (el tamaño que exige check_video), en WebP con calidad
    COVER_QUALITY (bytes)."""
    from PIL import Image
    raw = subprocess.run(['ffmpeg', '-v', 'error', '-i', video, '-frames:v', '1', '-f', 'rawvideo', '-pix_fmt', 'rgb24', '-'],
                         capture_output=True, check=True).stdout
    im = Image.frombytes('RGB', (960, 540), raw)
    buf = io.BytesIO()
    im.save(buf, 'WEBP', quality=COVER_QUALITY, method=6)
    return buf.getvalue()


def delivery_cover(video, covers):
    """La portada de una ficha de una entrega (bytes) y si es de la entrega: la primera de `covers` (su portada o, si las trae sueltas,
    una de sus posturas), tal cual, que sea el primer fotograma del vídeo a 960 × 540 (lo que cambia al comprimirla no llega a 1 de
    255 de media); si no hay ninguna, la que se hace con él."""
    from PIL import Image, ImageChops, ImageStat
    first = first_frame_cover(video)
    for cover in covers:
        im = Image.open(cover)
        if im.size != (960, 540):
            continue
        diff = ImageStat.Stat(ImageChops.difference(im.convert('RGB'), Image.open(io.BytesIO(first)).convert('RGB'))).mean
        if sum(diff) / 3 < 1.5:
            return open(cover, 'rb').read(), True
    return first, False


def covers_note(covers):
    """Lo que se apunta de las portadas de una entrega: cuántas son las suyas y cuántas se han hecho del vídeo."""
    return '%d de la entrega, tal cual, y %d del primer fotograma del vídeo' % (sum(covers), len(covers) - sum(covers))


def copy_files(owner, video, cover, folder, poses=()):
    """Copia el vídeo de la ficha `owner` con su huella en el nombre, su portada (delivery_cover, con la de la entrega, `cover`, y sus
    posturas, si las da; sin ella, la del primer fotograma) y su miniatura. Devuelve los nombres de los tres archivos, las huellas de la
    portada y la miniatura, y si la portada es de la entrega."""
    poster, its_own = delivery_cover(video, [cover, *poses]) if cover else (first_frame_cover(video), False)
    small = mini(io.BytesIO(poster))
    hv, hc, hm = sha256(video), hashlib.sha256(poster).hexdigest(), hashlib.sha256(small).hexdigest()
    names3 = ('%s.%s.mp4' % (owner, hv[:8]), '%s-portada.%s.webp' % (owner, hc[:8]), '%s-mini.%s.webp' % (owner, hm[:8]))
    if os.path.abspath(video) != os.path.abspath(os.path.join(folder, names3[0])):
        shutil.copyfile(video, os.path.join(folder, names3[0]))
    open(os.path.join(folder, names3[1]), 'wb').write(poster)
    open(os.path.join(folder, names3[2]), 'wb').write(small)
    return names3 + (hc, hm, its_own)


def row_of(e, n, link, origin, delivery):
    """La ficha `e` de una entrega maestra, vinculada al ejercicio `n`, tal como queda en el JSON (sin los nombres de sus archivos,
    que los pone quien los copia)."""
    r = {'id': e['id'], 'ejercicio': n, 'nombre_entrega': e['nombre'], 'lote': e.get('lote'), 'reutiliza': origin, 'duracion_s': e['duracion_s'],
         'fotogramas': e['fotogramas'], 'fps': e['fps'], 'vestuario': e.get('vestuario'), 'mp4_entrega': e['mp4'], 'sha256': e['sha256'],
         'portada_entrega': e['portada'], 'entrega': delivery, 'vinculo': link}
    r.update({k: v for k, v in (('version', e.get('version_recurso')), ('grupo', e.get('grupo')), ('material', e.get('material'))) if v})
    return r


def drop_unused(d, sx, old):
    """Borra de `old` (nombres de archivos de media/ejercicios/<sexo>) los que ya no usa ninguna ficha. Devuelve cuáles."""
    gone = sorted(set(old) - {r[k] for r in d[sx] for k in FILES})
    for f in gone:
        os.remove(os.path.join(MEDIA, sx, f))
    return gone


def retouch(a, d, what, ids, work):
    """Rehace los archivos de las fichas `ids` sin entrega: `work(r, folder)` devuelve los campos nuevos de la ficha r (sus
    archivos ya escritos). Lo que reutiliza sus archivos pasa a los nuevos, los viejos que ya no usa nadie se borran y queda
    apuntado («retoques» en el JSON y en cada ficha)."""
    import datetime
    rows = {r['id']: r for r in d[a.sexo]}
    bad = [i for i in ids if i not in rows]
    bad += ['%s usa los archivos de %s' % (i, rows[i]['reutiliza']) for i in ids if i in rows and rows[i].get('reutiliza')]
    if bad:
        die('no se puede: %s' % '; '.join(bad))
    folder = os.path.join(MEDIA, a.sexo)
    day = datetime.date.today().isoformat()
    old, changed = set(), []
    for i in ids:
        r = rows[i]
        before = {k: r[k] for k in FILES}
        files = work(r, folder)
        old |= set(before.values())
        r.update(files)
        r['retoques'] = r.get('retoques', []) + ['%s: %s' % (day, what)]
        now = {k: r[k] for k in FILES}
        changed.append({'id': i, 'ejercicio': r['ejercicio'], 'antes': before, 'ahora': now})
        for o in d[a.sexo]:
            if o.get('reutiliza') == i:
                o.update(files)
                changed.append({'id': o['id'], 'ejercicio': o['ejercicio'], 'reutiliza': i})
    gone = drop_unused(d, a.sexo, old)
    d.setdefault('retoques', []).append({'fecha': day, 'sexo': a.sexo, 'que': what, 'fichas': ids})
    finish(d, a.sexo, {'retocadas': changed, 'archivos_borrados': gone}, a.informe,
           '%d fichas: %s; %d archivos viejos borrados' % (len(ids), what, len(gone)))


def covers_from_video(a, d):
    """--portadas-del-video: la portada (y la miniatura) de las fichas de --ids, o de todas las que tienen sus archivos, con el
    primer fotograma de su vídeo."""
    if a.ids:
        ids = [x.strip() for x in a.ids.split(',') if x.strip()]
    else:
        ids = sorted(r['id'] for r in d[a.sexo] if not r.get('reutiliza'))

    def work(r, folder):
        mp4, cover, small, hc, hm, _ = copy_files(r['id'], os.path.join(folder, r['mp4']), None, folder)
        return {'portada': cover, 'mini': small, 'sha256_portada': hc, 'sha256_mini': hm}
    retouch(a, d, 'portada del primer fotograma del vídeo (960 × 540, WebP calidad %d)' % COVER_QUALITY, ids, work)


def recompress(a, d):
    """--recomprimir CRF --ids: el vídeo de esas fichas, comprimido otra vez con ese CRF (H.264 High, preset veryfast), con
    los mismos fotogramas, duración y FPS, comprobado como el de una entrega; su portada, del primer fotograma del nuevo."""
    ids = [x.strip() for x in (a.ids or '').split(',') if x.strip()]
    if not ids or len(set(ids)) != len(ids):
        die('--recomprimir va con --ids, sin repetir: L08-01,L08-02…')

    def work(r, folder):
        with tempfile.TemporaryDirectory() as tmp:
            out = os.path.join(tmp, 'v.mp4')
            subprocess.run(['ffmpeg', '-v', 'error', '-y', '-i', os.path.join(folder, r['mp4']), '-an', '-c:v', 'libx264',
                            '-preset', 'veryfast', '-crf', str(a.recomprimir), '-profile:v', 'high', '-pix_fmt', 'yuv420p',
                            '-fps_mode', 'passthrough', '-movflags', '+faststart', out], check=True)
            bad = check_video(out, r)
            if bad:
                die('%s: el vídeo nuevo no está bien: %s' % (r['id'], '; '.join(bad)))
            mp4, cover, small, hc, hm, _ = copy_files(r['id'], out, None, folder)
            return {'mp4': mp4, 'sha256': sha256(os.path.join(folder, mp4)), 'portada': cover, 'mini': small,
                    'sha256_portada': hc, 'sha256_mini': hm}
    what = 'vídeo comprimido otra vez con CRF %s (H.264 High, preset veryfast), y su portada del primer fotograma' % a.recomprimir
    retouch(a, d, what, ids, work)


def finish(d, sx, rep, informe, msg):
    """Guarda el JSON y indice.js, escribe el informe y comprueba que todo cuadra."""
    save_data(d)
    os.makedirs(os.path.dirname(INDEX), exist_ok=True)
    open(INDEX, 'w', encoding='utf-8').write(index_js(d))
    rep['archivos'] = sorted(os.listdir(os.path.join(MEDIA, sx)))
    if informe:
        json.dump(rep, open(informe, 'w', encoding='utf-8'), ensure_ascii=False, indent=1)
    print(msg)
    bad = check_repo(d)
    if bad:
        die('lo copiado no cuadra:\n  ' + '\n  '.join(bad))


def delivery_rows(m):
    """Las fichas del manifiesto de una entrega. Las de una sola ficha pueden traerla suelta: con los nombres de siempre (el remo alto en
    máquina, del 30-12-2026: sin ID, así que se llama como su portada en la entrega) o con otros ({id, name, video, portada, sha256,
    loop_seconds}: L02-04, del 23-12-2026); se lee igual. Sin los fotogramas, salen de sus segundos: todas van a 60 por segundo, y
    check_video lo comprueba."""
    if 'ejercicios' in m:
        return m['ejercicios']
    if m.get('mp4') and m.get('portada'):
        return [{**m, 'id': m.get('id') or os.path.splitext(os.path.basename(m['portada']))[0], 'version_recurso': m.get('version')}]
    lost = [k for k in ('id', 'video', 'portada', 'sha256', 'loop_seconds') if not m.get(k)]
    if lost:
        die('el manifiesto no trae ni «ejercicios» ni una ficha suelta (le falta %s)' % ', '.join(lost))
    return [{'id': m['id'], 'nombre': m.get('name'), 'mp4': m['video'], 'portada': m['portada'], 'sha256': m['sha256'], 'duracion_s': m['loop_seconds'],
             'fotogramas': round(m['loop_seconds'] * 60), 'fps': 60}]


def replace(a, d):
    """--sustituir: los archivos de las fichas `a.ids`, que ya tienen animación, por los de la entrega (su manifest.json en
    `a.sustituir`). No crea fichas ni cambia su ejercicio; lo que reutiliza sus archivos pasa a los nuevos. Si la entrega
    llama a una ficha de otra forma que la app, para: no se inventa la equivalencia. La portada, la suya si es el primer
    fotograma del vídeo nuevo (copy_files), y los retoques de los archivos de antes dejan de valer."""
    ids = [x.strip() for x in a.ids.split(',') if x.strip()]
    if not ids or len(set(ids)) != len(ids):
        die('--ids va con las fichas que se sustituyen, sin repetir: L01-05,L01-06…')
    delivery = delivery_name(a.entrega)
    with tempfile.TemporaryDirectory() as tmp:
        src = open_delivery(a.entrega, tmp)
        mpath = os.path.normpath(os.path.join(src, a.sustituir))
        if not mpath.startswith(os.path.normpath(src) + os.sep) or not os.path.exists(mpath):
            die('la entrega no trae %s' % a.sustituir)
        base, rel = os.path.dirname(mpath), os.path.dirname(a.sustituir)
        m = json.load(open(mpath, encoding='utf-8'))
        by_id = {e['id']: e for e in delivery_rows(m)}
        rows = {r['id']: r for r in d[a.sexo]}
        # 1. todo se comprueba antes de copiar nada
        bad = []
        for i in ids:
            e, r = by_id.get(i), rows.get(i)
            if not e:
                bad.append('%s: no está en %s' % (i, a.sustituir))
                continue
            if not r:
                bad.append('%s: no tiene animación en la app (aquí solo se sustituyen; no se crea ninguna ficha)' % i)
                continue
            if r.get('reutiliza'):
                bad.append('%s: usa los archivos de %s, que son los que se sustituyen' % (i, r['reutiliza']))
                continue
            if e.get('nombre') and e['nombre'] not in (r.get('nombre_entrega'), r['ejercicio']):
                bad.append('%s: la entrega la llama «%s», y la app, «%s»' % (i, e['nombre'], r.get('nombre_entrega') or r['ejercicio']))
                continue
            video, cover = os.path.join(base, e['mp4']), os.path.join(base, e['portada'])
            if not os.path.exists(video):
                bad.append('%s: falta %s' % (i, e['mp4']))
                continue
            if sha256(video) != e['sha256']:
                bad.append('%s: el SHA-256 de %s no es el del manifiesto' % (i, e['mp4']))
            if not os.path.exists(cover):
                bad.append('%s: falta %s' % (i, e['portada']))
            bad += ['%s: %s' % (i, x) for x in check_video(video, e)]
        if bad:
            die('la entrega no está bien; no se copia nada:\n  ' + '\n  '.join(bad))
        # 2. los archivos nuevos, en lugar de los de antes
        folder = os.path.join(MEDIA, a.sexo)
        old, changed, covers = set(), [], []
        for i in ids:
            e, r = by_id[i], rows[i]
            mp4, cover, small, hc, hm, its_own = copy_files(i, os.path.join(base, e['mp4']), os.path.join(base, e['portada']), folder)
            covers.append(its_own)
            old |= {r['mp4'], r['portada'], r['mini']}
            changed.append({'id': i, 'ejercicio': r['ejercicio'], 'antes': r['sha256'][:8], 'ahora': e['sha256'][:8]})
            files = {'mp4': mp4, 'portada': cover, 'mini': small, 'sha256': e['sha256'], 'sha256_portada': hc, 'sha256_mini': hm,
                     'duracion_s': e['duracion_s'], 'fotogramas': e['fotogramas'], 'fps': e.get('fps', r['fps'])}
            r.update(files)
            r.pop('retoques', None)  # eran de los archivos de antes
            r.update({'mp4_entrega': os.path.join(rel, e['mp4']), 'portada_entrega': os.path.join(rel, e['portada']), 'entrega': delivery,
                      'version': m.get('version_entrega') or m.get('version') or m.get('revision')})
            for o in d[a.sexo]:
                if o.get('reutiliza') == i:
                    o.update(files)
                    o['entrega'] = delivery
                    changed.append({'id': o['id'], 'ejercicio': o['ejercicio'], 'reutiliza': i})
        gone = drop_unused(d, a.sexo, old)
        d['entregas'].append({'archivo': delivery, 'sha256': sha256(a.entrega) if os.path.isfile(a.entrega) else None, 'sexo': a.sexo,
                              'version': m.get('version_entrega') or m.get('version') or m.get('revision'), 'manifiesto': a.sustituir, 'sustituye': ids,
                              'portadas': covers_note(covers)})
        finish(d, a.sexo, {'sustituidas': changed, 'archivos_borrados': gone}, a.informe,
               '%d fichas sustituidas (%s); %d archivos viejos borrados' % (len(ids), ', '.join(ids), len(gone)))


def add_one(a, d):
    """--anadir ID=Ejercicio: de una entrega maestra o de una sola ficha, vincula una que no tenía ejercicio al que confirma el
    propietario y copia sus archivos. La entrega, si es nueva, queda apuntada."""
    if '=' not in a.anadir:
        die('--anadir va como ID=Ejercicio: %s' % a.anadir)
    i, n = [x.strip() for x in a.anadir.split('=', 1)]
    lib, aliases, retired = library_names()
    if n not in set(lib) | set(test_names()):
        die('«%s» no es un ejercicio de la librería ni de la versión de pruebas' % n)
    if any(r['ejercicio'] == n for r in d[a.sexo]):
        die('«%s» ya tiene animación' % n)
    if any(r['id'] == i for r in d[a.sexo]):
        die('%s ya está vinculada' % i)
    delivery = delivery_name(a.entrega)
    with tempfile.TemporaryDirectory() as tmp:
        src = open_delivery(a.entrega, tmp)
        single = not os.path.exists(os.path.join(src, 'manifest_maestro.json'))
        m = json.load(open(os.path.join(src, 'manifest.json' if single else 'manifest_maestro.json'), encoding='utf-8'))
        fichas = {x['id']: x for x in delivery_rows(m)}
        e = fichas.get(i)
        if not e:
            die('%s no está en la entrega (trae %s)' % (i, ', '.join(sorted(fichas)[:8])))
        video, cover = os.path.join(src, e['mp4']), os.path.join(src, e['portada'])
        poses = [os.path.join(src, x) for x in e.get('posturas') or []] if single else []
        bad = [] if all(os.path.exists(x) for x in (video, cover, *poses)) else ['faltan sus archivos']
        if not bad and sha256(video) != e['sha256']:
            bad.append('el SHA-256 de %s no es el del manifiesto' % e['mp4'])
        bad += [] if bad else check_video(video, e)
        if bad:
            die('%s no está bien; no se copia nada:\n  ' % i + '\n  '.join(bad))
        mp4, cov, small, hc, hm, its_own = copy_files(i, video, cover, os.path.join(MEDIA, a.sexo), poses)
        r = row_of(e, n, 'confirmado por el propietario', None, delivery)
        r.update({'mp4': mp4, 'portada': cov, 'mini': small, 'sha256_portada': hc, 'sha256_mini': hm})
        if single:
            r['portada_entrega'] = next((os.path.relpath(x, src) for x in (cover, *poses) if sha256(x) == hc), None)
            d['entregas'] = [x for x in d['entregas'] if x['archivo'] != delivery] + [{
                'archivo': delivery, 'sha256': sha256(a.entrega) if os.path.isfile(a.entrega) else None, 'sexo': a.sexo,
                'version': m.get('version'), 'manifiesto': 'manifest.json', 'fichas': 1, 'videos': 1, 'portadas': covers_note([its_own])}]
        d[a.sexo] = sorted(d[a.sexo] + [r], key=lambda r: r['id'])
        d['sin_vincular'] = [x for x in d['sin_vincular'] if not (x['id'] == i and x['sexo'] == a.sexo)]
        finish(d, a.sexo, {'vinculada': {'id': i, 'ejercicio': n}}, a.informe, '%s vinculada a «%s»' % (i, n))


def relink(a, d):
    """--revincular ID=Ejercicio: una ficha ya vinculada pasa a otro ejercicio que confirma el propietario, con los mismos
    archivos (no copia ni borra nada). Lo que reutiliza sus archivos sigue con el suyo."""
    if '=' not in a.revincular:
        die('--revincular va como ID=Ejercicio: %s' % a.revincular)
    i, n = [x.strip() for x in a.revincular.split('=', 1)]
    lib, aliases, retired = library_names()
    if n not in set(lib) | set(test_names()):
        die('«%s» no es un ejercicio de la librería ni de la versión de pruebas' % n)
    r = next((r for r in d[a.sexo] if r['id'] == i), None)
    if not r:
        die('%s no está vinculada' % i)
    if any(x['ejercicio'] == n for x in d[a.sexo]):
        die('«%s» ya tiene animación' % n)
    before = r['ejercicio']
    r['ejercicio'], r['vinculo'] = n, 'confirmado por el propietario'
    finish(d, a.sexo, {'revinculada': {'id': i, 'antes': before, 'ejercicio': n}}, a.informe, '%s pasa de «%s» a «%s»' % (i, before, n))


def pairs(option, form, given):
    """Lo dado a una opción que se repite, como ID → lo suyo («L20-03=L03-02»)."""
    bad = [v for v in given if '=' not in v]
    if bad:
        die('%s va como %s: %s' % (option, form, ', '.join(bad)))
    return {k.strip(): n.strip() for k, n in (v.split('=', 1) for v in given)}


def main():
    ap = argparse.ArgumentParser(description='Importa y comprueba las animaciones de los ejercicios (versión de pruebas).')
    ap.add_argument('entrega', nargs='?', help='el ZIP de la entrega o su carpeta (con manifest_maestro.json)')
    ap.add_argument('--sexo', default='m', choices=SEXES, help='el modelo de la entrega: m (masculino) o f (femenino)')
    ap.add_argument('--vincular', action='append', default=[], metavar='ID=Ejercicio',
                    help='vincula a mano una ficha a un ejercicio de la librería (lo confirma el propietario)')
    ap.add_argument('--en-lugar-de', action='append', default=[], metavar='ID=ID',
                    help='la ficha de la entrega (la primera) toma el ejercicio que ya tenía otra (la segunda), que sale (lo confirma el propietario)')
    ap.add_argument('--informe', help='escribe aquí, en JSON, lo importado, lo reutilizado y lo que no se vinculó')
    ap.add_argument('--comprobar', action='store_true', help='solo comprueba lo que hay en el repositorio')
    ap.add_argument('--indice', action='store_true', help='solo rehace indice.js a partir del JSON')
    ap.add_argument('--sustituir', metavar='MANIFIESTO', help='el manifest.json de una entrega de corrección, dentro de ella')
    ap.add_argument('--ids', help='con --sustituir, --recomprimir o --portadas-del-video: las fichas (L01-05,L01-06…)')
    ap.add_argument('--anadir', metavar='ID=Ejercicio', help='de una entrega maestra o de una sola ficha, vincula una que no tenía ejercicio')
    ap.add_argument('--revincular', metavar='ID=Ejercicio', help='una ficha ya vinculada pasa a otro ejercicio, con sus mismos archivos')
    ap.add_argument('--portadas-del-video', action='store_true', help='rehace la portada de --ids (o de todas) con el primer fotograma de su vídeo')
    ap.add_argument('--recomprimir', metavar='CRF', type=int, help='vuelve a comprimir el vídeo de --ids con ese CRF')
    a = ap.parse_args()
    d = load_data()
    if (a.sustituir or a.anadir) and not a.entrega:
        ap.error('falta la entrega')
    if a.sustituir:
        if not a.ids:
            ap.error('--sustituir va con --ids')
        return replace(a, d)
    if a.anadir:
        return add_one(a, d)
    if a.revincular:
        return relink(a, d)
    if a.recomprimir is not None:
        return recompress(a, d)
    if a.portadas_del_video:
        return covers_from_video(a, d)
    if a.indice:
        os.makedirs(os.path.dirname(INDEX), exist_ok=True)
        open(INDEX, 'w', encoding='utf-8').write(index_js(d))
        print('indice.js rehecho')
        return
    if a.comprobar:
        bad = check_repo(d)
        for b in bad:
            print('  FALLA', b)
        n = sum(len(d[sx]) for sx in SEXES)
        files = sum(len(os.listdir(os.path.join(MEDIA, sx))) for sx in SEXES if os.path.isdir(os.path.join(MEDIA, sx)))
        print('%d animaciones vinculadas, %d archivos, %d sin vincular: %s' % (n, files, len(d['sin_vincular']), 'todo cuadra' if not bad else '%d fallos' % len(bad)))
        sys.exit(1 if bad else 0)
    if not a.entrega:
        ap.error('falta la entrega (o --comprobar)')
    manual, instead = pairs('--vincular', 'ID=Ejercicio', a.vincular), pairs('--en-lugar-de', 'ID=ID', a.en_lugar_de)
    with tempfile.TemporaryDirectory() as tmp:
        src = open_delivery(a.entrega, tmp)
        m = json.load(open(os.path.join(src, 'manifest_maestro.json'), encoding='utf-8'))
        lib, aliases, retired = library_names()
        names = set(lib) | set(test_names())
        refs = {r['id']: r for r in m.get('referencias', [])}
        by_id = {e['id']: e for e in m['ejercicios']}
        if len(by_id) != len(m['ejercicios']):
            die('el manifiesto repite fichas')
        # 1. todo se comprueba antes de copiar nada
        bad = []
        for e in m['ejercicios']:
            p = os.path.join(src, e['mp4'])
            if not os.path.exists(p):
                bad.append('%s: falta %s' % (e['id'], e['mp4']))
                continue
            if sha256(p) != e['sha256']:
                bad.append('%s: el SHA-256 de %s no es el del manifiesto' % (e['id'], e['mp4']))
            for x in [e['portada']]:
                if not os.path.exists(os.path.join(src, x)):
                    bad.append('%s: falta %s' % (e['id'], x))
            if e['id'] in refs:
                r = refs[e['id']]
                if r['recurso_mp4'] != e['mp4'] or r['sha256_origen'] != e['sha256'] or by_id.get(r['recurso_origen'], {}).get('mp4') != e['mp4']:
                    bad.append('%s: su referencia a %s no cuadra con el manifiesto' % (e['id'], r['recurso_origen']))
        checked = {}
        for e in m['ejercicios']:
            p = os.path.join(src, e['mp4'])
            if e['mp4'] in checked or not os.path.exists(p):
                continue
            checked[e['mp4']] = check_video(p, e)
            bad += ['%s: %s' % (e['id'], x) for x in checked[e['mp4']]]
        if bad:
            die('la entrega no está bien; no se copia nada:\n  ' + '\n  '.join(bad))
        # 2. cada ficha con su ejercicio: el que ya tenía, el que se llama exactamente igual (o el que el propietario ha confirmado);
        #    después, el que se llamaba así antes de quitar de la librería los que eran el mismo que otro
        rows = {r['id']: r for r in d[a.sexo]}
        old, relieved = set(), []
        for i, before in instead.items():
            e, r = by_id.get(i), rows.get(before)
            if not e:
                die('%s no está en la entrega' % i)
            if not r and rows.get(i, {}).get('en_lugar_de') == before:
                continue  # ya está hecho
            if not r or r['ejercicio'] not in (e['nombre'], retired.get(e['nombre'])):
                die('%s («%s») no puede tomar el ejercicio de %s (%s)' % (i, e['nombre'], before, r and '«%s»' % r['ejercicio'] or 'no tiene animación'))
            if any(o.get('reutiliza') == before for o in d[a.sexo]):
                die('otra ficha usa los archivos de %s' % before)
            old |= {r[k] for k in FILES}
            relieved.append({'id': before, 'ejercicio': r['ejercicio'], 'sexo': a.sexo, 'sha256': r['sha256'], 'entrega': r['entrega'], 'por': i})
            del rows[before]
        taken = {r['ejercicio']: r['id'] for r in rows.values()}
        pending = [x for x in d['sin_vincular'] if x['sexo'] != a.sexo or x['id'] not in by_id]
        linked, reused, unlinked = [], [], []
        delivery = delivery_name(a.entrega)
        for e in sorted(m['ejercicios'], key=lambda e: e['id'] not in manual and e['id'] not in rows and e['nombre'] not in names):
            before = rows.get(e['id'], {})
            kept = {} if e['id'] in manual else before
            n = manual.get(e['id']) or kept.get('ejercicio') or (e['nombre'] if e['nombre'] in names else retired.get(e['nombre']))
            if e['id'] in manual and manual[e['id']] not in names:
                die('%s: «%s» no es un ejercicio de la librería' % (e['id'], manual[e['id']]))
            was = '' if e['id'] in manual or e['nombre'] in names else '«%s» salió de la librería por ser el mismo que «%s», y ' % (e['nombre'], n)
            if n and taken.get(n, e['id']) != e['id']:
                unlinked.append({'id': e['id'], 'nombre': e['nombre'], 'sexo': a.sexo, 'motivo': '%s«%s» ya tiene la animación de %s' % (was, n, taken[n]),
                                 'parecidos': [n], 'mp4': e['mp4'], 'sha256': e['sha256'], 'entrega': delivery})
                continue
            if not n:
                near = look_alike(e['nombre'], lib, aliases)
                unlinked.append({'id': e['id'], 'nombre': e['nombre'], 'sexo': a.sexo, 'motivo': 'ningún ejercicio de la librería se llama así',
                                 'parecidos': near, 'mp4': e['mp4'], 'sha256': e['sha256'], 'entrega': delivery})
                continue
            origin = refs[e['id']]['recurso_origen'] if e['id'] in refs else None
            link = kept.get('vinculo') or ('confirmado por el propietario' if e['id'] in manual else 'su nombre de antes en la librería' if was else 'nombre exacto')
            old |= {before[k] for k in FILES if k in before}
            rows[e['id']] = row_of(e, n, link, origin, delivery)
            if e['id'] in instead or 'en_lugar_de' in kept:
                rows[e['id']]['en_lugar_de'] = instead.get(e['id']) or kept['en_lugar_de']
            taken[n] = e['id']
            (reused if origin else linked).append(e['id'])
        # 3. los archivos de las vinculadas (los de una que reutiliza, los de su origen: se copian una vez)
        folder = os.path.join(MEDIA, a.sexo)
        os.makedirs(folder, exist_ok=True)
        files, covers = {}, []
        for rid, r in sorted(rows.items()):
            if rid not in by_id:
                continue
            e = by_id[rid]
            owner = refs[rid]['recurso_origen'] if rid in refs else rid
            if owner not in files:
                files[owner] = copy_files(owner, os.path.join(src, e['mp4']), os.path.join(src, e['portada']), folder)
                covers.append(files[owner][5])
            mp4, cover, small, hc, hm, _ = files[owner]
            r.update({'mp4': mp4, 'portada': cover, 'mini': small, 'sha256_portada': hc, 'sha256_mini': hm})
        d[a.sexo] = sorted(rows.values(), key=lambda r: r['id'])
        gone = drop_unused(d, a.sexo, old)
        if relieved:
            d['relevadas'] = d.get('relevadas', []) + relieved
        d['sin_vincular'] = sorted(pending + unlinked, key=lambda x: (x['sexo'], x['id']))
        d['entregas'] = [x for x in d['entregas'] if x['archivo'] != delivery] + [{
            'archivo': delivery, 'sha256': sha256(a.entrega) if os.path.isfile(a.entrega) else None, 'sexo': a.sexo,
            'version': m.get('version'), 'fichas': len(m['ejercicios']), 'videos': len(checked),
            'portadas': covers_note(covers)}]
        save_data(d)
        os.makedirs(os.path.dirname(INDEX), exist_ok=True)
        open(INDEX, 'w', encoding='utf-8').write(index_js(d))
        rep = {'vinculadas': linked, 'reutilizadas': reused, 'sin_vincular': unlinked, 'relevadas': relieved, 'archivos_borrados': gone, 'videos_comprobados': len(checked),
               'archivos': sorted(os.listdir(folder))}
        if a.informe:
            json.dump(rep, open(a.informe, 'w', encoding='utf-8'), ensure_ascii=False, indent=1)
        print('%d fichas: %d vinculadas, %d reutilizan el vídeo de otra, %d sin vincular; %d vídeos comprobados' % (
            len(m['ejercicios']), len(linked), len(reused), len(unlinked), len(checked)))
        for u in unlinked:
            print('  sin vincular: %s «%s» (%s); parecidos: %s' % (u['id'], u['nombre'], u['motivo'], ', '.join(u['parecidos']) or '—'))
        for u in relieved:
            print('  «%s»: %s en lugar de %s' % (u['ejercicio'], u['por'], u['id']))
        bad = check_repo(d)
        if bad:
            die('lo copiado no cuadra:\n  ' + '\n  '.join(bad))


if __name__ == '__main__':
    main()
