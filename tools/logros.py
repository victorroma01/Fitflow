"""StrataFit · las medallas de los logros (versión de pruebas: src/js/extras/logros, README.md). Saca cada una de las láminas del
propietario, le quita el fondo y la guarda con el identificador que tiene en su catálogo:

  python3 tools/logros.py ruta/a/la/carpeta/del/paquete [--laminas carpeta] [--tandas carpeta] [--muestra muestra.png]

Son las dos láminas de su paquete (stratafit_logros_paquete_claude: logros_stratafit.json y su carpeta imagenes/) y las tandas de cuatro que
ha ido rehaciendo después, más grandes (BATCHES): la de una tanda sustituye a la del paquete.

Escribe src/assets/badges/<id>.webp (640 px, para verla en grande) y src/assets/badges/mini/<id>.webp (264 px, para la cuadrícula: 88 px en
un móvil de 3 píxeles por punto), con el fondo transparente y todas a la misma escala. Las encuentra solas, por filas (SHEETS dice cuál es
cada una), así que valen láminas de cualquier tamaño con esta composición. Si no salen las que tienen que ser, para y no escribe nada.

- **Las láminas del paquete miden 864 × 1152**: cada medalla, de 115 a 165 px, y en grande hacen falta más de 550. Por eso se ampliaron antes
  cuatro veces con Real-ESRGAN (el modelo realesrgan-x4plus, de licencia BSD), y esas son las que se dan con --laminas (con el mismo nombre, en PNG).
- **Las de una tanda ya vienen grandes**: 2048 × 2048 para cuatro, unos 750 px cada una, sobre negro. Van tal cual en la carpeta de --tandas, con el
  nombre que les da BATCHES («tanda-1.jpg»…).
- **El año de las exclusivas no va en la imagen**: cada una trae el de su próxima edición (Halloween, 2027), y hay una medalla nueva cada año;
  quien entrenó en Halloween de 2026 tiene la de 2026. Se borra de la placa (PLATES) y lo escribe la app (extras/logros/medallas).

El paquete no hace falta en el repositorio. --muestra deja una hoja con todas, para revisarlas.
Requiere Pillow, numpy y scipy.
"""
import argparse, glob, json, os, sys
import numpy as np
from PIL import Image
from scipy import ndimage as nd

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
OUT = os.path.join(ROOT, 'src', 'assets', 'badges')
SIZE, MINI = 640, 264
QUALITY, MINI_QUALITY = 86, 84
# el cuadro de una medalla, según lo que mide una redonda: así van todas a la misma escala (solo un cronómetro, que es más alto, sale algo más pequeño)
FRAME = 1.09
# lámina → [lo que tiene de más claro que el fondo una medalla (0-255), sus filas]
SHEETS = {
    '01_concepto_hibrido_16_logros': [26, [
        ['primer-paso', 'constancia', 'en-forma', 'centenario'],
        ['leyenda', 'mil-toneladas', 'medio-ano', 'imparable'],
        ['200-km', 'veterano-wod', 'mes-registro', 'primera-medicion'],
        ['nochebuena-2026', 'navidad-2026', 'dia-del-deporte-2027', 'halloween-2027']]],
    '02_logros_complementarios_23_logros': [28, [
        ['diez-toneladas', 'cien-toneladas', 'quinientas-toneladas', 'racha-un-mes', 'racha-trimestre'],
        ['primer-record', 'rompe-marcas', 'a-moverse', '50-km', 'primer-wod'],
        ['diario-comidas', 'peso-al-dia', 'datos-a-salvo'],
        ['nochevieja-2026', 'ano-nuevo-2027', 'reyes-2027', 'san-valentin-2027', 'primavera-2027'],
        ['dia-del-trabajo-2027', 'san-juan-2027', 'pleno-verano-2027', 'tu-aniversario-2027', 'dia-bisiesto-2028']]],
}
# las tandas de cuatro del propietario: en cada una, sus dos filas. '' es una que no se usa (la de 50 km lleva en la zapatilla tres bandas, como las de una
# marca: hasta que la corrija, la del paquete)
BATCHES = {
    'tanda-1': [['diez-toneladas', 'cien-toneladas'], ['quinientas-toneladas', 'leyenda']],
    'tanda-2': [['racha-un-mes', 'racha-trimestre'], ['medio-ano', 'a-moverse']],
    'tanda-3': [['', '200-km'], ['primer-wod', 'veterano-wod']],
    'tanda-4': [['diario-comidas', 'mes-registro'], ['primera-medicion', 'datos-a-salvo']],
}
# en una tanda: lo que mide una medalla redonda (en partes del ancho de la lámina) y lo que tiene de más claro que el negro del fondo
ROUND, DARK = .366, 14
# las que tienen un resplandor detrás: hace falta más diferencia para no llevárselo
GLOW = {'cien-toneladas': 62, 'quinientas-toneladas': 62}
# las exclusivas: dónde está el año en su placa, en partes del cuadro (izquierda, arriba, derecha, abajo)
YEAR = (.36, .832, .645, .928)
PLATES = {'nochebuena-2026': (.365, .80, .64, .903), 'navidad-2026': (.365, .80, .64, .903), 'dia-del-deporte-2027': (.36, .812, .635, .915), 'halloween-2027': (.37, .803, .635, .9)}


def find(im, clear, rows):
    """Dónde está cada medalla: {id: (x, y, ancho, alto)}, y cuánto mide una redonda. Son las manchas más claras que el fondo que ocupan
    más de un 9 % del ancho (los textos no llegan)."""
    small = im.resize((864, round(im.height * 864 / im.width)), Image.LANCZOS) if im.width != 864 else im
    k = im.width / small.width
    a = np.asarray(small).astype(float).max(2)
    ground = nd.gaussian_filter(nd.minimum_filter(a, 9), 24)
    lab, _ = nd.label(nd.binary_fill_holes(nd.binary_closing(a - ground > clear, iterations=2)))
    boxes = [(s[1].start * k, s[0].start * k, (s[1].stop - s[1].start) * k, (s[0].stop - s[0].start) * k) for s in nd.find_objects(lab)]
    boxes = [b for b in boxes if .09 * im.width < b[2] < .3 * im.width and .09 * im.width < b[3] < .3 * im.width]
    if len(boxes) != sum(map(len, rows)):
        sys.exit('Se esperaban %d medallas y se ven %d.' % (sum(map(len, rows)), len(boxes)))
    boxes.sort(key=lambda b: b[1] + b[3] / 2)
    out = {}
    for row in rows:
        now, boxes = sorted(boxes[:len(row)]), boxes[len(row):]
        out.update(zip(row, now))
    return out, float(np.median([b[2] for b in out.values()]))


def quarters(im, rows):
    """Dónde está cada medalla de una tanda: la mancha grande de cada cuarto de la lámina."""
    a = np.asarray(im).max(2) > DARK
    n = im.width // 2
    out = {}
    for r, row in enumerate(rows):
        for c, name in enumerate(row):
            lab, _ = nd.label(nd.binary_closing(a[r * n:r * n + n, c * n:c * n + n], iterations=3))
            s = nd.find_objects(lab)[np.bincount(lab[lab > 0]).argmax() - 1]
            box = (c * n + s[1].start, r * n + s[0].start, s[1].stop - s[1].start, s[0].stop - s[0].start)
            if not .5 * n < max(box[2:]) < .95 * n:
                sys.exit('En la fila %d, la medalla %d mide %d × %d px: no es lo que se espera.' % (r + 1, c + 1, *box[2:]))
            if name:
                out[name] = box
    return out


def cut(im, clear, box, side):
    """Una medalla en un cuadro de `side` píxeles, sin fondo. El fondo es lo más oscuro que toca el borde del cuadro, y también lo que se ve por dentro
    del aro de un cronómetro; una sombra o un hueco del dibujo, no."""
    x, y, w, h = box
    x0, y0 = round(x + w / 2 - side / 2), round(y + h / 2 - side / 2)
    n = round(side)
    a = np.asarray(im.crop((x0, y0, x0 + n, y0 + n))).astype(float)
    light = nd.gaussian_filter(a.max(2), n / 700)
    edge = np.concatenate([light[:3].ravel(), light[-3:].ravel(), light[:, :3].ravel(), light[:, -3:].ravel()])
    ground = float(np.median(edge))
    m = light - ground > clear * .8
    # solo la medalla: el cuadro puede coger un trozo de su nombre o de la de al lado
    lab, _ = nd.label(nd.binary_fill_holes(nd.binary_closing(m, iterations=max(1, round(n / 230)))))
    m &= lab == np.bincount(lab[lab > 0]).argmax()
    full = nd.binary_fill_holes(m)
    holes, k = nd.label(full & ~m)
    for i in range(1, k + 1):
        q = holes == i
        # (un hueco de verdad: del color del fondo, arriba y de un tamaño que se vea)
        if q.sum() > (n / 40) ** 2 and np.percentile(light[q], 60) - ground < 6 and np.nonzero(q)[0].mean() < n * .2:
            full &= ~q
    # el contorno, liso, y medio píxel hacia dentro, para no llevarse el filo oscuro
    soft = nd.gaussian_filter(full.astype(float), n / 300)
    alpha = np.clip((soft - .5) * n / 170 + .35, 0, 1)
    return a, alpha


def blank(a, plate):
    """Borra el año de la placa: cada fila, con el color que tiene la placa a los dos lados de las cifras."""
    n = a.shape[0]
    x0, y0, x1, y1 = (round(v * n) for v in plate)
    w = max(2, round(n * .012))
    left = nd.gaussian_filter1d(a[y0:y1, x0 - w:x0].mean(1), n / 120, axis=0)
    right = nd.gaussian_filter1d(a[y0:y1, x1:x1 + w].mean(1), n / 120, axis=0)
    t = np.linspace(0, 1, x1 - x0)[None, :, None]
    fill = left[:, None] * (1 - t) + right[:, None] * t
    # el mismo grano que tiene el metal, para que no parezca un parche
    fill += nd.gaussian_filter(np.random.default_rng(1).normal(0, 1, fill.shape[:2]), n / 700)[..., None] * 2.5
    edge = np.minimum.reduce(np.meshgrid(np.minimum(np.arange(x1 - x0), np.arange(x1 - x0)[::-1]), np.minimum(np.arange(y1 - y0), np.arange(y1 - y0)[::-1])))
    k = np.clip((edge + 1) / (n * .008), 0, 1)[..., None]
    a[y0:y1, x0:x1] = a[y0:y1, x0:x1] * (1 - k) + fill * k


def picture(rgb, alpha):
    return Image.fromarray(np.dstack([rgb, alpha * 255]).clip(0, 255).round().astype('uint8'), 'RGBA')


def main():
    ap = argparse.ArgumentParser(description='Las medallas de los logros, desde las láminas del propietario.')
    ap.add_argument('paquete')
    ap.add_argument('--laminas', help='carpeta con las mismas láminas, ampliadas (PNG)')
    ap.add_argument('--tandas', help='carpeta con las tandas de cuatro (BATCHES)')
    ap.add_argument('--muestra', help='una hoja con todas, para revisarlas')
    a = ap.parse_args()
    with open(os.path.join(a.paquete, 'logros_stratafit.json'), encoding='utf-8') as f:
        cat = json.load(f)
    want = {x['id'] for k in ('permanentes', 'exclusivos') for x in cat[k]}
    special = {x['id'] for x in cat['exclusivos']}
    have = {i for _, rows in SHEETS.values() for row in rows for i in row}
    if want != have:
        sys.exit('El catálogo y las láminas no llevan los mismos: ' + ', '.join(sorted(want ^ have)))
    done = {}
    for name, (clear, rows) in SHEETS.items():
        im = Image.open(os.path.join(a.laminas or os.path.join(a.paquete, 'imagenes'), name + '.png')).convert('RGB')
        boxes, d = find(im, clear, rows)
        if d < SIZE * .5:
            print('  aviso: en %s cada medalla mide %d px; en grande se verán borrosas (--laminas)' % (name, d))
        for i, box in boxes.items():
            rgb, alpha = cut(im, GLOW.get(i, clear), box, d * FRAME)
            if i in special:
                blank(rgb, PLATES.get(i, YEAR))
            done[i] = picture(rgb, alpha)
    if not a.tandas:
        print('  aviso: sin --tandas salen las del paquete, también las que el propietario rehízo después')
    for name, rows in BATCHES.items() if a.tandas else ():
        file = next(iter(sorted(glob.glob(os.path.join(a.tandas, name + '.*')))), '')
        if not file:
            sys.exit('Falta %s en %s.' % (name, a.tandas))
        im = Image.open(file).convert('RGB')
        for i, box in quarters(im, rows).items():
            done[i] = picture(*cut(im, DARK, box, max(im.width * ROUND * FRAME, max(box[2:]) * 1.03)))
    os.makedirs(os.path.join(OUT, 'mini'), exist_ok=True)
    total = [0, 0]
    for i, im in done.items():
        for k, (folder, size, q) in enumerate(((OUT, SIZE, QUALITY), (os.path.join(OUT, 'mini'), MINI, MINI_QUALITY))):
            p = os.path.join(folder, i + '.webp')
            im.resize((size, size), Image.LANCZOS).save(p, 'WEBP', quality=q, method=6, alpha_quality=95)
            total[k] += os.path.getsize(p)
    for folder in (OUT, os.path.join(OUT, 'mini')):
        for f in sorted(os.listdir(folder)):
            if f.endswith('.webp') and f[:-5] not in done:
                print('  aviso: %s no es de ningún logro' % os.path.relpath(os.path.join(folder, f), ROOT))
    if a.muestra:
        t, cols = 220, 8
        sheet = Image.new('RGB', (cols * t, -(-len(done) // cols) * t), (27, 27, 27))
        for k, im in enumerate(done.values()):
            small = im.resize((t - 20, t - 20), Image.LANCZOS)
            sheet.paste(small, (k % cols * t + 10, k // cols * t + 10), small)
        sheet.save(a.muestra)
    print('%d medallas en src/assets/badges (%d KB) y en mini/ (%d KB)' % (len(done), total[0] // 1024, total[1] // 1024))


if __name__ == '__main__':
    main()
