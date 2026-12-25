"""Tamaños de pantalla (auditoría de la V1.0.3, fases 6 y 7): las pantallas de tests/shots.py (en la versión de pruebas, también las
suyas), del iPhone SE (320 px de ancho) a un portátil (1280 px), sin desbordes, sin nada que se salga por un lado y sin textos cortados.

En cada tamaño y cada pantalla, en la ventana que esté encima (la hoja, el aviso, el menú o la pestaña):
  · la página y la ventana no se desplazan en horizontal,
  · nada visible se sale por la izquierda ni por la derecha (salvo dentro de lo que se desplaza a propósito),
  · ningún texto queda cortado sin puntos suspensivos, ni a lo ancho ni a lo alto.
En la versión de pruebas, además, con el móvil tumbado y con tres cosas más (desde el 25-12-2026; cuando sus arreglos se publiquen,
también en la app: src/js/system/arreglos/README.md):
  · ninguna etiqueta con fondo o borde se parte en dos renglones,
  · a todo lo que se toca se llega: nada queda fuera de la pantalla en una ventana que no se desplaza,
  · nada de lo que se toca queda tapado por otra cosa, también después de desplazar la página hasta ello.
En pantallas grandes, el contenido va en una columna centrada, no estirado de lado a lado.
Y, al arrancar con datos, nada da un salto en la pantalla (layout shift), en Chromium, que es el que lo mide.

  python3 tests/layout.py dist/stratafit.html            (falla si hay algún problema)
  python3 tests/layout.py dist/stratafit.html --lista    (enseña más elementos con problemas; sin ella, los cuatro primeros)
"""
import os, sys, datetime
from playwright.sync_api import sync_playwright
from browser import launch, app_url, context_opts, no_library, ENGINE

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, HERE)
from shots import SCR, screens  # noqa: E402


def rd(n):
    t = open(os.path.join(HERE, n), encoding='utf-8').read()
    return chr(10).join(l for l in t.split(chr(10)) if not l.startswith('//'))


# iPhone SE (1.ª generación) y móviles pequeños, un Android habitual, un iPhone grande, una tableta en vertical y un portátil
# (390 × 844, el tamaño del resto de pruebas, no hace falta repetirlo)
SIZES = [(320, 568, 'iPhone SE'), (360, 740, 'Android'), (430, 932, 'iPhone grande'), (768, 1024, 'tableta'), (1280, 800, 'portátil')]
# con el móvil tumbado: solo en la versión de pruebas, que es donde caben el menú y los avisos
LOW = (844, 390, 'iPhone tumbado')
# lo que en la app publicada sigue así hasta que se publiquen los arreglos de la versión de pruebas: en Safari y en Firefox, a 320 px, Ajustes
# es dos píxeles más ancho que la pantalla, porque «Ver nota de actualización» no cabe (no se veía: se medía el menú)
KNOWN = {(320, 'ajustes', 'ventana con desplazamiento horizontal')}
# la columna de contenido, en pantallas grandes: como mucho este ancho, y centrada
COLUMN = 620
SCAN = """(() => {
  const W = innerWidth, out = [];
  // (lo de dentro de un desplegable cerrado tiene tamaño pero no se pinta: checkVisibility lo sabe)
  const vis = e => { const r = e.getBoundingClientRect(), s = getComputedStyle(e); return r.width > 0 && r.height > 0 && s.visibility != 'hidden' && s.display != 'none' && (!e.checkVisibility || e.checkVisibility()); };
  const desc = e => (e.tagName.toLowerCase() + (e.id ? '#' + e.id : '') + (typeof e.className == 'string' && e.className ? '.' + e.className.trim().split(/\\s+/).slice(0, 3).join('.') : '')) + ' «' + (e.textContent || '').replace(/\\s+/g, ' ').trim().slice(0, 40) + '»';
  const top = document.querySelector('#dg .dialog-box') || document.querySelector('#mn .menu-panel') || document.querySelector('#f2w') || document.querySelector('#sh > .sheet:not(.sheet-under)') || document.querySelector('#app');
  if (document.documentElement.scrollWidth > W + 1) {
    // quién la ensancha: lo que pasa del borde derecho sin que nada lo recorte, contando las zonas táctiles (::before y ::after)
    const clipped = e => { for (let p = e.parentElement; p && p != document.documentElement; p = p.parentElement) { if (/(auto|scroll|hidden|clip)/.test(getComputedStyle(p).overflowX)) return true; } return false; };
    const who = [];
    for (const e of document.querySelectorAll('body *')) {
      if (who.length > 4) break;
      if (!vis(e) || clipped(e)) continue;
      const r = e.getBoundingClientRect();
      if (r.right > W + 1) who.push(desc(e) + ' hasta ' + Math.round(r.right));
      for (const ps of ['::before', '::after']) {
        const s = getComputedStyle(e, ps), rt = parseFloat(s.right);
        if (s.content != 'none' && s.position == 'absolute' && !isNaN(rt) && r.right - rt > W + 1) who.push(desc(e) + ps + ' hasta ' + Math.round(r.right - rt));
      }
    }
    // si no se ve a simple vista (algo que no tiene caja propia: el texto elegido de un select, que en WebKit cuenta como
    // contenido que se sale): de fuera adentro, el hijo que más la estrecha. Primero recortando su contenido, que no mueve a
    // los vecinos: lo que sobra está dentro de él. Si ninguno, ocultándolo: es él mismo (o, sin él, el resto cabe)
    if (!who.length) {
      const width = () => document.documentElement.scrollWidth;
      const about = e => { const r = e.getBoundingClientRect(), s = getComputedStyle(e); return desc(e) + ' [' + Math.round(r.left) + ', ' + Math.round(r.right) + '] ' + s.position + ' ' + s.overflowX + (s.transform != 'none' ? ' ' + s.transform.slice(0, 30) : '') + (s.animationName != 'none' ? ' anim ' + s.animationName : '') + ' ancho ' + e.scrollWidth + '/' + e.clientWidth; };
      const best = (node, prop, val) => { let pick = null, min = width(); for (const c of node.children) { const old = c.style[prop]; c.style[prop] = val; const w = width(); c.style[prop] = old; if (w < min) { min = w; pick = c; } } return pick; };
      let node = document.body;
      for (let depth = 0; depth < 14; depth++) {
        const inside = best(node, 'overflow', 'hidden');
        const found = inside || best(node, 'display', 'none');
        if (!found) break;
        who.push(about(found) + (inside ? '' : ' (al quitarlo)'));
        node = found;
      }
      who.splice(0, Math.max(0, who.length - 3));
    }
    out.push(['página más ancha que la pantalla', document.documentElement.scrollWidth + ' > ' + W + ' (body ' + document.body.scrollWidth + ', #app ' + document.querySelector('#app').scrollWidth + ', #sh ' + document.querySelector('#sh').scrollWidth + ') · ' + (who.join(' ⟩ ') || 'no se ve qué elemento')]);
  }
  if (top.scrollWidth > top.clientWidth + 1) out.push(['ventana con desplazamiento horizontal', desc(top) + ' ' + top.scrollWidth + ' > ' + top.clientWidth]);
  // ¿dentro de algo que se desplaza en horizontal a propósito?
  const scrolls = e => { for (let p = e.parentElement; p && p != document.body; p = p.parentElement) { const s = getComputedStyle(p); if (/(auto|scroll)/.test(s.overflowX) && p.scrollWidth > p.clientWidth + 1) return true; } return false; };
  for (const e of top.querySelectorAll('*')) {
    // (lo de .visually-hidden es solo para los lectores de pantalla: mide 1 px a propósito)
    if (!vis(e) || (e.closest('svg') && e.tagName != 'svg') || e.closest('.visually-hidden')) continue;
    const r = e.getBoundingClientRect(), s = getComputedStyle(e);
    if ((r.right > W + 1 || r.left < -1) && !scrolls(e) && s.position != 'fixed' && !e.closest('[aria-hidden=true]'))
      out.push(['se sale por un lado', desc(e) + ' [' + Math.round(r.left) + ', ' + Math.round(r.right) + ']']);
    // texto cortado sin puntos suspensivos (solo en elementos con texto propio)
    const own = [...e.childNodes].some(n => n.nodeType == 3 && n.textContent.trim());
    if (own && e.scrollWidth > e.clientWidth + 1 && /(hidden|clip)/.test(s.overflowX) && s.textOverflow != 'ellipsis')
      out.push(['texto cortado a lo ancho', desc(e) + ' ' + e.scrollWidth + ' > ' + e.clientWidth]);
    if (own && e.scrollHeight > e.clientHeight + 2 && /(hidden|clip)/.test(s.overflowY) && !/\\d/.test(s.webkitLineClamp || '') && e.clientHeight > 0 && e.tagName != 'SELECT' && e.tagName != 'TEXTAREA')
      out.push(['texto cortado a lo alto', desc(e) + ' ' + e.scrollHeight + ' > ' + e.clientHeight]);
  }
  // el ancho de la columna de contenido (la tarjeta más ancha de la pestaña) y dónde queda su centro
  const col = [...document.querySelectorAll('#app .card')].filter(vis).map(c => c.getBoundingClientRect()).sort((a, b) => b.width - a.width)[0];
  return { out, col: col ? [Math.round(col.width), Math.round(col.left + col.width / 2)] : null };
})()"""
# lo que se mira solo en la versión de pruebas. Se desplaza cada cosa hasta el centro para ver si algo la tapa, y al acabar se deja todo como estaba
SCAN_TOUCH = r"""(() => {
  const W = innerWidth, H = innerHeight, out = [];
  const vis = e => { const r = e.getBoundingClientRect(); return r.width > 1 && r.height > 1 && (!e.checkVisibility || e.checkVisibility({ opacityProperty: true, visibilityProperty: true })); };
  const desc = e => (e.tagName.toLowerCase() + (typeof e.className == 'string' && e.className ? '.' + e.className.trim().split(/\s+/).slice(0, 3).join('.') : '')) + (e.dataset && e.dataset.a ? '[' + e.dataset.a + ']' : '') + ' «' + (e.textContent || e.getAttribute('aria-label') || '').replace(/\s+/g, ' ').trim().slice(0, 40) + '»';
  const full = s => { const e = document.querySelector(s); return e && e.innerHTML.trim() ? e : null; };
  // la ventana de encima, con su botón fijo de abajo, que va fuera de la hoja (core/ui, sheetBarFix)
  const top = full('#dg') || full('#mn') || document.querySelector('#f2w') || full('#sh') || document.querySelector('#app');
  for (const e of top.querySelectorAll('*')) {
    if (e.closest('svg') || e.closest('.sheet-under') || !vis(e) || e.getClientRects().length < 2) continue;
    const s = getComputedStyle(e);
    if (s.display == 'inline' && (!/^(rgba\(0, 0, 0, 0\)|transparent)$/.test(s.backgroundColor) || s.backgroundImage != 'none' || parseFloat(s.borderTopWidth) > 0))
      out.push(['etiqueta partida en dos renglones', desc(e)]);
  }
  const scrolls = e => { for (let p = e.parentElement; p; p = p.parentElement) { const s = getComputedStyle(p); if (/(auto|scroll)/.test(s.overflowY) && p.scrollHeight > p.clientHeight + 1) return true; if (s.position == 'fixed') return false; } return document.documentElement.scrollHeight > H + 1; };
  const moved = [...document.querySelectorAll('*')].filter(e => e.scrollTop || e.scrollLeft).map(e => [e, e.scrollTop, e.scrollLeft]);
  const y0 = scrollY;
  for (const e of top.querySelectorAll('button, [role=button], [data-a], input:not([type=hidden]):not([type=file]), select, textarea, summary, a[href]')) {
    if (!vis(e) || e.closest('[inert]') || e.closest('.sheet-under') || e.closest('.visually-hidden') || e.matches('.backdrop, .dialog-backdrop, .menu-backdrop')) continue;
    const b = e.getBoundingClientRect();
    if ((b.bottom > H + 1 || b.top < -1) && !scrolls(e)) { out.push(['no se llega', desc(e) + ' [' + Math.round(b.top) + ', ' + Math.round(b.bottom) + '] de ' + H]); continue; }
    // libre si al menos en uno de cinco puntos lo que se toca es suyo
    const free = () => [...e.getClientRects()].some(r => [[.5, .5], [.2, .5], [.8, .5], [.5, .2], [.5, .8]].some(([fx, fy]) => {
      const x = r.left + r.width * fx, y = r.top + r.height * fy;
      if (x < 0 || y < 0 || x >= W || y >= H) return false;
      const t = document.elementFromPoint(x, y), l = t && t.closest('label');
      return !!t && (t == e || e.contains(t) || t.contains(e) || !!l && (l.contains(e) || !!e.id && l.htmlFor == e.id));
    }));
    if (free()) continue;
    e.scrollIntoView({ block: 'center', inline: 'center', behavior: 'instant' });
    if (free()) continue;
    const r = e.getBoundingClientRect(), t = document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2);
    // (un menú desplegado tapa lo de debajo a propósito: el del nivel y el del filtro de equipo)
    if (t && t.closest('.level-backdrop, .level-menu, .filter-panel')) continue;
    out.push(['tapado', desc(e) + (e.disabled ? ' (apagado)' : '') + ' por ' + (t ? desc(t) + (t.disabled ? ' (apagado)' : '') : 'nada')]);
  }
  scrollTo(0, y0);
  for (const [e, y, x] of moved) { e.scrollTop = y; e.scrollLeft = x; }
  return out;
})()"""
# cierra lo que haya abierto: el recorrido, el aviso, el menú, la hoja, el entreno y el desplegable del nivel
CLOSE = "document.querySelector('#tour')&&(A.rcSkip||A.tourSkip)();for(const q of ['#dg','#mn'])document.querySelector(q).innerHTML='';sheet();if(W){W=null};S.planBackup=null;overviewMode=0;weightView=0;localStorage.removeItem('ffw');A.levelMenuClose()"
# los saltos de la pantalla (layout shift) que no vienen de un toque, desde que se abre la página
SHIFTS = """(() => { window.__ls = []; try { new PerformanceObserver(l => { for (const e of l.getEntries()) if (!e.hadRecentInput) window.__ls.push(e.value); }).observe({ type: 'layout-shift', buffered: true }); } catch (e) { window.__ls = null; } })()"""


def main(path, show):
    fails = 0
    total = {}
    scr = screens(path)
    test = len(scr) > len(SCR)
    sizes = SIZES + [LOW] if test else SIZES
    with sync_playwright() as p:
        b = launch(p)
        for w, h, name in sizes:
            c = b.new_context(viewport={'width': w, 'height': h}, has_touch=w < 1000, is_mobile=w < 1000 and ENGINE == 'chromium', color_scheme='dark', **context_opts(path))
            c.add_init_script(rd('init.js'))
            no_library(c)
            pg = c.new_page()
            errs = []
            pg.on('pageerror', lambda e: errs.append(str(e)[:150]))
            pg.clock.install(time=datetime.datetime(2026, 10, 29, 12, 0, 0))
            pg.goto(app_url(path))
            pg.clock.run_for(800)
            pg.evaluate(rd('seed.js'))
            pg.evaluate(rd('extra.js'))
            # sin animaciones: cada pantalla se mide ya en su sitio, no mientras entra deslizándose
            pg.evaluate("S.reduceMotion=1;saveState()")
            pg.reload()
            pg.wait_for_load_state('load')
            pg.clock.run_for(800)
            bad = {}
            column = None
            for k, js in scr.items():
                try:
                    # cada pantalla, sin lo que dejó abierto la anterior (hasta el 25-12-2026 se quedaba el menú, que tapaba a todas las de
                    # después: lo que se medía era el menú, una y otra vez)
                    pg.evaluate(CLOSE)
                    pg.evaluate(js)
                    pg.clock.run_for(400)
                    pg.wait_for_timeout(120)
                    r = pg.evaluate(SCAN)
                    if k == 'dash':
                        column = r['col']
                    # (en el recorrido no se toca lo de debajo a propósito)
                    for kind, d in r['out'] + (pg.evaluate(SCAN_TOUCH) if test and not k.startswith('recorrido') else []):
                        if test or (w, k, kind) not in KNOWN:
                            bad.setdefault(kind, []).append((k, d))
                except Exception as e:
                    bad.setdefault('no se abre', []).append((k, str(e).split(chr(10))[0][:100]))
            wide = w >= 700
            # en pantallas grandes, una columna centrada; en un móvil, a lo ancho de la pantalla
            col_ok = bool(column) and (column[0] <= COLUMN and abs(column[1] - w / 2) <= 2 if wide else column[0] >= w - 40)
            n = sum(len(v) for v in bad.values())
            ok = not n and not errs and col_ok
            print(('  ok   ' if ok else '  FALLA'), '%d × %d (%s): %d pantallas%s' % (w, h, name, len(scr), '' if ok else ' · ' + ' · '.join('%d %s' % (len(v), kind) for kind, v in bad.items())),
                  '' if col_ok else '· columna de contenido %s' % column, '' if not errs else '· errores de JS: %s' % errs[:2])
            if not ok:
                fails += 1
                for kind, v in bad.items():
                    for k, d in v[:12 if show else 4]:
                        print('         ', kind, '·', k, '·', d)
            for kind, v in bad.items():
                total[kind] = total.get(kind, 0) + len(v)
            c.close()
        # al arrancar con datos, nada salta de sitio (se mide con el reloj de verdad; solo Chromium lo mide)
        if ENGINE == 'chromium':
            c = b.new_context(viewport={'width': 390, 'height': 844}, has_touch=True, is_mobile=True, color_scheme='dark', **context_opts(path))
            c.add_init_script(rd('init.js'))
            c.add_init_script(SHIFTS)
            pg = c.new_page()
            pg.goto(app_url(path))
            pg.wait_for_timeout(500)
            pg.evaluate(rd('seed.js'))
            pg.evaluate(rd('extra.js'))
            pg.reload()
            pg.wait_for_timeout(1500)
            ls = pg.evaluate('window.__ls')
            ok = ls is not None and sum(ls) < .01
            print(('  ok   ' if ok else '  FALLA'), 'al arrancar con datos, nada da un salto en la pantalla (layout shift: %s)' % ('sin medida' if ls is None else round(sum(ls), 4)))
            fails += 0 if ok else 1
            c.close()
        b.close()
    print('\n  %d tamaños × %d pantallas · problemas: %s' % (len(sizes), len(scr), ', '.join('%d %s' % (v, k) for k, v in total.items()) or 'ninguno'))
    print('\n%s' % ('TODO CORRECTO' if not fails else 'FALLAN %d' % fails))
    sys.exit(1 if fails else 0)


main(sys.argv[1] if len(sys.argv) > 1 else 'dist/stratafit.html', '--lista' in sys.argv)
