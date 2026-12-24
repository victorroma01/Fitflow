"""StrataFit · las medallas de los logros (versión de pruebas: src/js/extras/logros, README.md). Las saca de las láminas del propietario, les
quita el fondo y las guarda con el identificador que tienen en su catálogo:

  python3 tools/logros.py ruta/a/la/carpeta/de/las/láminas [--muestra muestra.png]

Son diez láminas de 2048 × 2048 con cuatro medallas cada una (la 3 lleva una que no se usa), sobre negro, y se llaman tanda-1.jpg… tanda-10.jpg.
SHEETS dice cuál es cada una. Escribe src/assets/badges/<id>.webp, para verla en grande (800 px: al celebrarla ocupa media pantalla), y
src/assets/badges/mini/<id>.webp (264 px, para la cuadrícula: 88 px en un móvil de 3 píxeles por punto), con el fondo transparente y todas a la misma
escala. Si falta una lámina o una medalla no mide lo que se espera, para y no escribe nada.

- **El año de las exclusivas no va en la imagen**: su placa viene vacía y lo pone la app (extras/logros/medallas), porque hay una medalla nueva cada
  año, y quien entrenó en Halloween de 2026 tiene la de 2026. Las cifras, grabadas en cada metal, van en cifras.webp (digits).
- **La esfera de la báscula** (peso-al-dia) venía con números sin sentido (10, 40, 40, 60…): se borran, y quedan las rayas y la aguja (dial).

Las láminas no están en el repositorio. --muestra deja una hoja con todas, para revisarlas.
Requiere Pillow, numpy y scipy, y la letra Inter para las cifras (--letra, el archivo de su grosor ExtraBold).
"""
import argparse, glob, os, sys
import numpy as np
from PIL import Image, ImageDraw, ImageFont
from scipy import ndimage as nd

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
OUT = os.path.join(ROOT, 'src', 'assets', 'badges')
SIZE, MINI = 800, 264
QUALITY, MINI_QUALITY = 92, 90
# lámina → sus dos filas. '' es una que no se usa: la primera de 50 km llevaba en la zapatilla tres bandas, como las de una marca
SHEETS = {
    'tanda-1': [['diez-toneladas', 'cien-toneladas'], ['quinientas-toneladas', 'leyenda']],
    'tanda-2': [['racha-un-mes', 'racha-trimestre'], ['medio-ano', 'a-moverse']],
    'tanda-3': [['', '200-km'], ['primer-wod', 'veterano-wod']],
    'tanda-4': [['diario-comidas', 'mes-registro'], ['primera-medicion', 'datos-a-salvo']],
    'tanda-5': [['50-km', 'primer-paso'], ['constancia', 'en-forma']],
    'tanda-6': [['centenario', 'mil-toneladas'], ['primer-record', 'rompe-marcas']],
    'tanda-7': [['imparable', 'peso-al-dia'], ['nochebuena-2026', 'navidad-2026']],
    'tanda-8': [['nochevieja-2026', 'ano-nuevo-2027'], ['reyes-2027', 'san-valentin-2027']],
    'tanda-9': [['primavera-2027', 'dia-del-deporte-2027'], ['dia-del-trabajo-2027', 'san-juan-2027']],
    'tanda-10': [['pleno-verano-2027', 'halloween-2027'], ['tu-aniversario-2027', 'dia-bisiesto-2028']],
}
# lo que mide una medalla redonda, en partes del ancho de la lámina, y su cuadro, algo mayor: así van todas a la misma escala (solo las que son más
# altas, un cronómetro o la de Halloween con sus pinchos, salen algo más pequeñas)
ROUND, FRAME = .366, 1.09
# lo que tiene la medalla de más claro que el negro del fondo (0-255)
DARK = 14


def quarters(im, rows):
    """Dónde está cada medalla de una lámina: la mancha grande de cada cuarto. {id: (x, y, ancho, alto)}"""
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


def cut(im, box):
    """Una medalla en su cuadro, sin fondo: el fondo es también lo que se ve por dentro del aro de un cronómetro; una sombra o un hueco del dibujo, no."""
    x, y, w, h = box
    side = max(im.width * ROUND * FRAME, max(w, h) * 1.03)
    n = round(side)
    x0, y0 = round(x + w / 2 - side / 2), round(y + h / 2 - side / 2)
    a = np.asarray(im.crop((x0, y0, x0 + n, y0 + n))).astype(float)
    light = nd.gaussian_filter(a.max(2), n / 700)
    m = light > DARK * .8
    # solo la medalla: el cuadro puede coger un trozo de la de al lado
    lab, _ = nd.label(nd.binary_fill_holes(nd.binary_closing(m, iterations=max(1, round(n / 230)))))
    m &= lab == np.bincount(lab[lab > 0]).argmax()
    full = nd.binary_fill_holes(m)
    holes, k = nd.label(full & ~m)
    for i in range(1, k + 1):
        q = holes == i
        # (un hueco de verdad: negro, arriba y de un tamaño que se vea)
        if q.sum() > (n / 40) ** 2 and np.percentile(light[q], 60) < 6 and np.nonzero(q)[0].mean() < n * .2:
            full &= ~q
    # el contorno: en la foto, el metal se funde con el negro en unos píxeles. Cuánto queda de metal en cada uno lo dice su luz, comparada con la del
    # metal de más adentro (o de al lado, si es más oscuro: la cara en sombra de un pincho); y su color, sin la parte de negro. Así no queda un filo
    # oscuro alrededor cuando detrás hay una luz
    core = nd.binary_erosion(full, iterations=max(2, round(n / 150)))
    iy, ix = nd.distance_transform_edt(~core, return_distances=False, return_indices=True)
    inner = nd.gaussian_filter(np.where(core, light, 0), 1.5) / np.maximum(nd.gaussian_filter(core.astype(float), 1.5), 1e-3)
    beside = nd.percentile_filter(light, 75, size=round(n / 75) | 1)
    share = light / np.maximum(np.minimum(inner[iy, ix], np.maximum(beside, inner[iy, ix] * .3)), DARK * 1.6)
    alpha = np.where(core, 1, np.clip((share - .16) / .5, 0, 1) * full)
    rgb = np.where((core | (alpha > .995))[..., None], a, np.minimum(a / np.maximum(alpha, .08)[..., None], a[iy, ix] * 1.15))
    return rgb, alpha


def dial(a):
    """Borra los números de la esfera de la báscula, que está en (cx, cy): lo oscuro que hay entre el centro y las rayas, menos la aguja. Lo rellena con
    el color de lo que lo rodea y con su mismo grano."""
    n = a.shape[0]
    cx, cy, r0, r1 = .4999 * n, .3080 * n, .0172 * n, .0768 * n
    y, x = np.mgrid[:n, :n]
    dx, dy = x - cx, y - cy
    r = np.hypot(dx, dy)
    # la aguja, hacia arriba y a la derecha (45°)
    along, off = (dx - dy) / 2 ** .5, abs(dx + dy) / 2 ** .5
    ring = (r > r0) & (r < r1) & ~((along > 0) & (off < .0062 * n))
    g = a.mean(2)
    near = (r > r0 * .9) & (r < r1 * 1.02)
    base = nd.percentile_filter(np.where(near, g, 0), 80, size=round(n * .03))
    ink = nd.binary_dilation(ring & (g < base - 9), iterations=2) & ring
    keep = (near & ~ink).astype(float)
    s = n * .008
    fill = np.dstack([nd.gaussian_filter(a[..., c] * keep, s) for c in range(3)]) / np.maximum(nd.gaussian_filter(keep, s), 1e-3)[..., None]
    fill += nd.gaussian_filter(np.random.default_rng(1).normal(0, 1, g.shape), .8)[..., None] * 3
    k = nd.gaussian_filter(ink.astype(float), .7)[..., None]
    a[:] = a * (1 - k) + fill * k


# las cifras del año, a la escala de la medalla grande: diez por fila, en un hueco de 60 × 88 px, y una fila por metal (medallas.js, INK_ROWS). Cada metal, el
# color del fondo de la cifra, arriba y abajo; en el acero oscuro no van grabadas, sino en relieve y claras
CELL = (60, 88)
INKS = {'gold': ('#241603', '#5d4115'), 'silver': ('#15171b', '#43474e'), 'bronze': ('#1c0903', '#54281a'), 'rose': ('#2b0f0a', '#6b3628'), 'steel': ('#f1f2f3', '#a5a8ad')}


def digits(font):
    """La hoja de las cifras. Grabada: el fondo, en sombra por arriba; dentro, la sombra de la pared de arriba a la izquierda; y fuera, el filo de abajo a la
    derecha, que coge la luz. En relieve, al revés."""
    k = 4
    w, h = CELL[0] * k, CELL[1] * k
    f = ImageFont.truetype(font, 88 * k)
    out = Image.new('RGBA', (CELL[0] * 10, CELL[1] * len(INKS)))
    rgb = lambda c: np.array([int(c[i:i + 2], 16) for i in (1, 3, 5)], float)  # noqa: E731
    for row, (metal, (top, low)) in enumerate(INKS.items()):
        for n in range(10):
            g = Image.new('L', (w, h))
            ImageDraw.Draw(g).text((w / 2, h / 2 + 88 * k * .364), str(n), font=f, fill=255, anchor='ms')
            m = np.asarray(g).astype(float) / 255
            shift = lambda a, d, s: nd.gaussian_filter(nd.shift(a, (d * k, d * k), order=1), s * k)  # noqa: E731
            y = np.clip((np.arange(h) / h - .14) / .72, 0, 1)[:, None, None]
            c = rgb(top) * (1 - y) + rgb(low) * y
            c = np.broadcast_to(c, (h, w, 3)).copy()
            if metal == 'steel':
                c *= 1 - .38 * (m * (1 - shift(m, -1.6, .9)))[..., None]
                c += (255 - c) * (.75 * m * (1 - shift(m, 1.3, .7)))[..., None]
                shade, tone = np.clip(shift(m, 2.2, 1.8), 0, 1) * .85, np.zeros(3)
            else:
                c *= 1 - .7 * np.clip(m * (1 - shift(m, 2.6, 1.6)), 0, 1)[..., None]
                shade, tone = np.clip(shift(m, 1.5, .55), 0, 1) * .62, np.array([255., 250, 238])
            a = m + shade * (1 - m)
            c = (c * m[..., None] + tone * (shade * (1 - m))[..., None]) / np.maximum(a, 1e-4)[..., None]
            cell = Image.fromarray(np.dstack([c, a * 255]).clip(0, 255).round().astype('uint8'), 'RGBA').resize(CELL, Image.LANCZOS)
            out.paste(cell, (n * CELL[0], row * CELL[1]))
    return out


def main():
    ap = argparse.ArgumentParser(description='Las medallas de los logros, desde las láminas del propietario.')
    ap.add_argument('laminas', help='carpeta con tanda-1.jpg… tanda-10.jpg')
    ap.add_argument('--muestra', help='una hoja con todas, para revisarlas')
    ap.add_argument('--letra', default='/usr/share/fonts/opentype/inter/Inter-ExtraBold.otf', help='Inter ExtraBold, para las cifras del año')
    a = ap.parse_args()
    done = {}
    for name, rows in SHEETS.items():
        file = next(iter(glob.glob(os.path.join(a.laminas, name + '.*'))), '')
        if not file:
            sys.exit('Falta %s en %s.' % (name, a.laminas))
        im = Image.open(file).convert('RGB')
        for i, box in quarters(im, rows).items():
            rgb, alpha = cut(im, box)
            if i == 'peso-al-dia':
                dial(rgb)
            done[i] = Image.fromarray(np.dstack([rgb, alpha * 255]).clip(0, 255).round().astype('uint8'), 'RGBA')
    os.makedirs(os.path.join(OUT, 'mini'), exist_ok=True)
    total = [0, 0]
    for i, im in done.items():
        for k, (folder, size, q) in enumerate(((OUT, SIZE, QUALITY), (os.path.join(OUT, 'mini'), MINI, MINI_QUALITY))):
            p = os.path.join(folder, i + '.webp')
            im.resize((size, size), Image.LANCZOS).save(p, 'WEBP', quality=q, method=6, alpha_quality=95)
            total[k] += os.path.getsize(p)
    digits(a.letra).save(os.path.join(OUT, 'cifras.webp'), 'WEBP', quality=92, method=6, alpha_quality=100)
    for folder in (OUT, os.path.join(OUT, 'mini')):
        for f in sorted(os.listdir(folder)):
            if f.endswith('.webp') and f != 'cifras.webp' and f[:-5] not in done:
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
