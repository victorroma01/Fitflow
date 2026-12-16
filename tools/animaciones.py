#!/usr/bin/env python3
"""StrataFit · las animaciones de los ejercicios (versión de pruebas: src/js/extras/animaciones, README.md).

Importa una entrega de animaciones (el ZIP o su carpeta, con manifest_maestro.json y los manifest.json de cada lote) y la deja
en el repositorio, sin tocar sus archivos:

  python3 tools/animaciones.py ENTREGA [--sexo m] [--vincular ID=Ejercicio ...] [--informe archivo.json]
  python3 tools/animaciones.py --comprobar        (sin entrega: que lo del repositorio cuadra, archivo a archivo)

- Comprueba cada vídeo: su SHA-256 contra el del manifiesto y, con ffprobe, H.264, 960 × 540, 60 FPS, sus fotogramas y su
  duración (las del manifiesto), sin audio, yuv420p y el índice (moov) al principio, para que empiece a verse sin bajarlo
  entero. Si algo no cuadra, para y no copia nada.
- Vincula cada ficha con el ejercicio de la librería que se llama exactamente igual (data/library: el nombre es lo que
  identifica un ejercicio en la app y en lo guardado). Si no hay ninguno, no la vincula ni copia sus archivos: la deja en
  «sin_vincular», con los parecidos que hay en la librería, para que el propietario decida. Con --vincular ID=Ejercicio se
  vincula a mano una que él haya confirmado.
- Una ficha que reutiliza el vídeo de otra (en el manifiesto maestro, «referencias»: L10-02 usa el de L09-10) apunta a sus
  archivos: no se copian dos veces.
- Copia, tal cual, el vídeo y la portada de cada ficha vinculada a src/media/ejercicios/<sexo>/, con su huella en el nombre
  (<ID>.<8 cifras del SHA-256>.mp4, <ID>-portada.<…>.webp): un archivo que cambie es otro nombre, así que lo guardado en el
  móvil nunca se queda viejo. Las posturas no se copian: el vídeo ya las lleva y la app no las usa.
- Hace la miniatura de cada portada (<ID>-mini.<…>.webp, 216 × 216, para las filas de 48, 64 y 72 px hasta 3×): un cuadrado
  alrededor de la figura (lo que no es fondo negro), con fondo negro donde la portada no llega, sin ningún otro cambio.
- Escribe src/media/ejercicios/animaciones.json (todo: fichas, huellas, duraciones, las que no se vincularon y de qué entrega
  viene cada una) y, a partir de él, src/js/extras/animaciones/indice.js, lo que lee la app. Lo que ya había de otras entregas
  se conserva.
Con --comprobar, sin entrega: que cada ficha del JSON tiene sus tres archivos con su huella, que no hay archivos de más ni
repetidos y que indice.js es el que sale del JSON (lo usa tests/animaciones.test.mjs).
"""
import argparse
import hashlib
import io
import json
import os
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
SEXES = ('m', 'f')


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
    """Los nombres de los ejercicios de la librería (data/library), como los ve la app, y sus otros nombres para el buscador
    (data/aliases: EX_ALIASES), con node."""
    url = lambda f: json.dumps('file://' + os.path.join(ROOT, 'src', 'js', 'data', f))
    js = ("globalThis.window={};Promise.all([import(%s),import(%s)]).then(([l,a])=>process.stdout.write(JSON.stringify("
          "[l.EXERCISES.map(e=>e.n),a.EX_ALIASES])))" % (url('library.js'), url('aliases.js')))
    r = subprocess.run(['node', '--input-type=module', '-e', js], capture_output=True, text=True)
    if r.returncode:
        die('no se pudo leer la librería con node:\n' + r.stderr[-800:])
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


def main():
    ap = argparse.ArgumentParser(description='Importa y comprueba las animaciones de los ejercicios (versión de pruebas).')
    ap.add_argument('entrega', nargs='?', help='el ZIP de la entrega o su carpeta (con manifest_maestro.json)')
    ap.add_argument('--sexo', default='m', choices=SEXES, help='el modelo de la entrega: m (masculino) o f (femenino)')
    ap.add_argument('--vincular', action='append', default=[], metavar='ID=Ejercicio',
                    help='vincula a mano una ficha a un ejercicio de la librería (lo confirma el propietario)')
    ap.add_argument('--informe', help='escribe aquí, en JSON, lo importado, lo reutilizado y lo que no se vinculó')
    ap.add_argument('--comprobar', action='store_true', help='solo comprueba lo que hay en el repositorio')
    ap.add_argument('--indice', action='store_true', help='solo rehace indice.js a partir del JSON')
    a = ap.parse_args()
    d = load_data()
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
    manual = {}
    for v in a.vincular:
        if '=' not in v:
            die('--vincular va como ID=Ejercicio: %s' % v)
        k, n = v.split('=', 1)
        manual[k.strip()] = n.strip()
    with tempfile.TemporaryDirectory() as tmp:
        src = open_delivery(a.entrega, tmp)
        m = json.load(open(os.path.join(src, 'manifest_maestro.json'), encoding='utf-8'))
        lib, aliases = library_names()
        names = set(lib)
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
        # 2. cada ficha con su ejercicio: el que se llama exactamente igual (o el que el propietario ha confirmado)
        rows = {r['id']: r for r in d[a.sexo]}
        taken = {r['ejercicio']: r['id'] for r in d[a.sexo]}
        pending = [x for x in d['sin_vincular'] if x['sexo'] != a.sexo or x['id'] not in by_id]
        linked, reused, unlinked = [], [], []
        delivery = os.path.basename(a.entrega.rstrip('/'))
        for e in m['ejercicios']:
            n = manual.get(e['id']) or (e['nombre'] if e['nombre'] in names else None)
            if e['id'] in manual and manual[e['id']] not in names:
                die('%s: «%s» no es un ejercicio de la librería' % (e['id'], manual[e['id']]))
            if n and taken.get(n, e['id']) != e['id']:
                unlinked.append({'id': e['id'], 'nombre': e['nombre'], 'sexo': a.sexo, 'motivo': '«%s» ya tiene la animación de %s' % (n, taken[n]),
                                 'parecidos': [n], 'mp4': e['mp4'], 'sha256': e['sha256'], 'entrega': delivery})
                continue
            if not n:
                near = look_alike(e['nombre'], lib, aliases)
                unlinked.append({'id': e['id'], 'nombre': e['nombre'], 'sexo': a.sexo, 'motivo': 'ningún ejercicio de la librería se llama así',
                                 'parecidos': near, 'mp4': e['mp4'], 'sha256': e['sha256'], 'entrega': delivery})
                continue
            origin = refs[e['id']]['recurso_origen'] if e['id'] in refs else None
            rows[e['id']] = {'id': e['id'], 'ejercicio': n, 'nombre_entrega': e['nombre'], 'lote': e.get('lote'), 'reutiliza': origin,
                             'duracion_s': e['duracion_s'], 'fotogramas': e['fotogramas'], 'fps': e['fps'], 'vestuario': e.get('vestuario'),
                             'mp4_entrega': e['mp4'], 'sha256': e['sha256'], 'portada_entrega': e['portada'], 'entrega': delivery,
                             'vinculo': 'confirmado por el propietario' if e['id'] in manual else 'nombre exacto'}
            taken[n] = e['id']
            (reused if origin else linked).append(e['id'])
        # 3. los archivos de las vinculadas (los de una que reutiliza, los de su origen: se copian una vez)
        folder = os.path.join(MEDIA, a.sexo)
        os.makedirs(folder, exist_ok=True)
        files = {}
        for rid, r in sorted(rows.items()):
            if rid not in by_id:
                continue
            e = by_id[rid]
            owner = refs[rid]['recurso_origen'] if rid in refs else rid
            if owner not in files:
                cover = os.path.join(src, e['portada'])
                small = mini(cover)
                hc, hm = sha256(cover), hashlib.sha256(small).hexdigest()
                names3 = ('%s.%s.mp4' % (owner, e['sha256'][:8]), '%s-portada.%s.webp' % (owner, hc[:8]), '%s-mini.%s.webp' % (owner, hm[:8]))
                shutil.copyfile(os.path.join(src, e['mp4']), os.path.join(folder, names3[0]))
                shutil.copyfile(cover, os.path.join(folder, names3[1]))
                open(os.path.join(folder, names3[2]), 'wb').write(small)
                files[owner] = names3 + (hc, hm)
            mp4, cover, small, hc, hm = files[owner]
            r.update({'mp4': mp4, 'portada': cover, 'mini': small, 'sha256_portada': hc, 'sha256_mini': hm})
        d[a.sexo] = sorted(rows.values(), key=lambda r: r['id'])
        d['sin_vincular'] = sorted(pending + unlinked, key=lambda x: (x['sexo'], x['id']))
        d['entregas'] = [x for x in d['entregas'] if x['archivo'] != delivery] + [{
            'archivo': delivery, 'sha256': sha256(a.entrega) if os.path.isfile(a.entrega) else None, 'sexo': a.sexo,
            'version': m.get('version'), 'fichas': len(m['ejercicios']), 'videos': len(checked)}]
        save_data(d)
        os.makedirs(os.path.dirname(INDEX), exist_ok=True)
        open(INDEX, 'w', encoding='utf-8').write(index_js(d))
        rep = {'vinculadas': linked, 'reutilizadas': reused, 'sin_vincular': unlinked, 'videos_comprobados': len(checked),
               'archivos': sorted(os.listdir(folder))}
        if a.informe:
            json.dump(rep, open(a.informe, 'w', encoding='utf-8'), ensure_ascii=False, indent=1)
        print('%d fichas: %d vinculadas, %d reutilizan el vídeo de otra, %d sin vincular; %d vídeos comprobados' % (
            len(m['ejercicios']), len(linked), len(reused), len(unlinked), len(checked)))
        for u in unlinked:
            print('  sin vincular: %s «%s» (%s); parecidos: %s' % (u['id'], u['nombre'], u['motivo'], ', '.join(u['parecidos']) or '—'))
        bad = check_repo(d)
        if bad:
            die('lo copiado no cuadra:\n  ' + '\n  '.join(bad))


if __name__ == '__main__':
    main()
