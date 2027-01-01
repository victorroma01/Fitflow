"""Versión de pruebas (lotes 01 a 10, 16-12-2026; 11 a 20 y el remo alto en máquina, 30-12-2026): las animaciones de los ejercicios (src/js/extras/animaciones,
README.md; lo que cambia en extras/pictures, en pruebas/parches/06-animaciones.json), en el navegador.
- La app publicada, igual: sus figuras 3D, sin vídeos ni nada de media/.
- Las miniaturas: la de un ejercicio con animación es la de su portada (cuadrada, 216 × 216, en todo su recuadro); la de uno
  sin animación, su figura 3D. Las 198 miniaturas, las 198 portadas y los 198 vídeos están en la web (media/ejercicios/m/),
  con el tamaño de su archivo. (Los ejercicios se ven con el nombre de su lote, si lo tienen: library/nombres.)
- Cada uno de los 199 ejercicios con animación, la suya, y ninguno más: la de su ficha en el JSON. También con su nombre de antes, si
  era el mismo que otro («Prensa 45°», la de la prensa); los pájaros con banda, que vuelven a la librería, la suya y no la del
  pull-apart.
- La ficha de un ejercicio con animación: la portada mientras entra y, al llegar, su vídeo en 16:9 sobre negro, sin sonido, en bucle, sin controles y en su
  sitio, que se mueve; con la duración, el tamaño (960 × 540) y la velocidad de la entrega (2,8 s; las flexiones arqueras,
  5,6; con palmada, 2,85; las dominadas excéntricas, 5; el peso muerto con pausa y las elevaciones frontales alternas, 4,2). L10-02 usa
  el vídeo de L09-10. Una de las 9 que vinculó a mano el propietario (L01-04, press banca), la suya. El remo alto en máquina, el
  suyo, con su nombre de siempre: empieza en la postura de inicio, llega a la final y vuelve sin salto. Uno sin animación, su
  figura 3D. Con «Reducir animaciones», solo la portada, sin vídeo.
- El vídeo se descarga una vez: se guarda en el móvil (IndexedDB «ffanim») y la segunda vez no se pide a la red. Al cerrar la
  hoja se suelta (no queda ningún vídeo en la página) y nunca hay más de uno a la vez; con la app en segundo plano, se para.
- Sin conexión y sin el vídeo guardado: se queda la portada, sin errores. Con perfil de mujer, la masculina (aún no hay
  femeninas). En inglés, igual. Y sin errores de página.
Si el motor no reproduce H.264 (WebKit o Firefox en Linux, sin sus códecs), lo del vídeo que se mueve se dice y no se prueba;
en el iPhone (Safari) y en Android (Chrome) sí lo reproducen.

  python3 build.py && python3 build.py --pruebas && python3 tests/animaciones.py [dist/pruebas/index.html] [dist/stratafit.html]
"""
import json
import os
import subprocess
import sys

from playwright.sync_api import sync_playwright

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import browser  # noqa: E402
import nutricion_v5 as nv  # noqa: E402  la página con la cuenta de prueba
from browser import ENGINE, launch  # noqa: E402

browser.REAL_VIDEO = True  # en WebKit, las demás pruebas no cargan los vídeos; esta los mira

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
DATA = json.load(open(os.path.join(ROOT, 'src', 'media', 'ejercicios', 'animaciones.json'), encoding='utf-8'))
BY = {r['ejercicio']: r for r in DATA['m']}
# y por el nombre con el que se ven en la versión de pruebas, el de su lote (library/nombres)
LOT = json.loads(subprocess.run(['node', '--input-type=module', '-e', "import(%s).then(m=>process.stdout.write(JSON.stringify(m.LOT_NAMES)))"
                                 % json.dumps('file://' + os.path.join(ROOT, 'src', 'js', 'library', 'nombres', 'datos.js'))],
                                capture_output=True, text=True, check=True).stdout)
SHOWN = {**{n: r for n, r in BY.items() if n not in LOT}, **{s: BY[n] for n, s in LOT.items()}}
# los ejercicios de la librería que aún no tienen animación: el primero, para comparar
LIB = json.loads(subprocess.run(['node', '--input-type=module', '-e', "globalThis.window={};import(%s).then(m=>process.stdout.write(JSON.stringify(m.EXERCISES.map(e=>e.n))))"
                                 % json.dumps('file://' + os.path.join(ROOT, 'src', 'js', 'data', 'library.js'))], capture_output=True, text=True, check=True).stdout)
PLAIN = [n for n in LIB if n not in BY]
FILES = sorted({r[k] for r in DATA['m'] for k in ('mp4', 'portada', 'mini')})
passes, fails = [], []


def check(name, cond, info=''):
    (passes if cond else fails).append(name)
    print(('  ok   ' if cond else '  FALLA'), name, ('' if cond else str(info)[:700]))


VIDEO = """(()=>{const st=document.querySelector('#sh .anim-stage');const v=st&&st.querySelector('video');const r=st&&st.getBoundingClientRect();
  return st&&{anim:st.dataset.anim||'',poster:(st.querySelector('img.anim-poster')||{}).src||'',video:!!v,muted:!!v&&v.muted,loop:!!v&&v.loop,
  controls:!!v&&(v.controls||v.hasAttribute('controls')),inline:!!v&&v.playsInline,paused:!v||v.paused,t:v?v.currentTime:0,dur:v?v.duration:0,
  w:v?v.videoWidth:0,h:v?v.videoHeight:0,blob:!!v&&v.currentSrc.startsWith('blob:'),ratio:r?r.width/r.height:0,bg:getComputedStyle(st).backgroundColor,
  on:st.classList.contains('on'),fit:v?getComputedStyle(v).objectFit:'',label:st.getAttribute('aria-label')}})()"""
# lo que se diferencia de su portada (de 0 a 255, de media) el fotograma del segundo t
OFF = """async t=>{const v=document.querySelector('#sh video'),i=document.querySelector('#sh .anim-poster');v.pause();
  await new Promise(r=>{v.onseeked=r;v.currentTime=t});
  const g=e=>{const c=document.createElement('canvas');c.width=192;c.height=108;const x=c.getContext('2d');x.drawImage(e,0,0,192,108);return x.getImageData(0,0,192,108).data};
  const a=g(v),b=g(i);let s=0;for(let k=0;k<a.length;k+=4)s+=Math.abs(a[k]-b[k]);return Math.round(s/(a.length/4)*10)/10}"""
H264 = "(v=>v.canPlayType('video/mp4; codecs=\"avc1.640020\"'))(document.createElement('video'))"
IDB = ("new Promise(r=>{const q=indexedDB.open('ffanim');q.onsuccess=()=>{try{const s=q.result.transaction('v').objectStore('v').getAllKeys();"
       "s.onsuccess=()=>r(s.result)}catch(e){r([])}};q.onerror=()=>r([])})")


def howto(pg, n, wait=1500):
    pg.evaluate("A.closeSheet()")
    pg.wait_for_timeout(250)
    pg.evaluate("A.exerciseHowTo(0,{dataset:{n:%s}})" % json.dumps(n))
    pg.wait_for_timeout(wait)
    return pg.evaluate(VIDEO)


def main(path, prod):
    with sync_playwright() as p:
        b = launch(p)
        errs = []

        print('La app publicada, igual')
        pg = nv.page(b, prod, nv.Library(), errs)
        ev = pg.evaluate
        media = []
        pg.on('request', lambda r: media.append(r.url) if '/media/' in r.url else None)
        ev("A.openOverview()")
        pg.wait_for_timeout(600)
        thumbs = ev("document.querySelectorAll('#app img.anim-mini').length")
        ev("A.overviewBack();A.exerciseHowTo(0,{dataset:{n:'Flexiones'}})")
        pg.wait_for_timeout(800)
        check('sin miniaturas de portada, con la figura 3D en «Cómo se hace», sin vídeos ni nada de media/',
              thumbs == 0 and ev("!!document.querySelector('#sh [data-f3]')") and not ev("!!document.querySelector('#sh .anim-stage,video')") and not media, str([thumbs, media[:3]]))
        pg.context.close()

        print('Las miniaturas')
        pg = nv.page(b, path, nv.Library(), errs)
        ev = pg.evaluate
        # (el día 1 lleva animación en todos sus ejercicios: uno sin ella, para comparar)
        ev("n=>{S.plan[S.selectedDay].ex.push({n,s:3});R()}", PLAIN[0])
        ev("A.openOverview()")
        # las miniaturas van con loading="lazy" y decoding="async": se espera a que estén cargadas (en Firefox tardan más que
        # un tiempo fijo; si alguna no carga, la comprobación lo dice)
        nv.until(pg, "(i=>i.length>0&&i.every(x=>x.complete&&x.naturalWidth>0))([...document.querySelectorAll('#app .exercise-row .thumb img.anim-mini')])", 10000)
        rows = ev("[...document.querySelectorAll('#app .exercise-row')].map(r=>({n:r.querySelector('b').textContent.replace(/\\u00a0/g,' '),"
                  "img:(i=>i?{cls:i.className,src:i.getAttribute('src'),nw:i.naturalWidth,w:Math.round(i.getBoundingClientRect().width),"
                  "box:Math.round(i.parentElement.getBoundingClientRect().width)}:null)(r.querySelector('.thumb img'))}))")
        anim = [r for r in rows if r['n'] in SHOWN]
        other = [r for r in rows if r['n'] not in SHOWN]
        check('la de un ejercicio con animación es su portada cuadrada (216 px), en todo su recuadro; la de uno sin animación, su figura 3D',
              anim and other and all(r['img'] and r['img']['cls'] == 'anim-mini' and r['img']['src'].endswith(SHOWN[r['n']]['mini']) and r['img']['nw'] == 216
                                     and r['img']['w'] == r['img']['box'] for r in anim)
              and all(not r['img'] or r['img']['cls'] != 'anim-mini' for r in other), json.dumps(rows, ensure_ascii=False))
        sizes = ev("Promise.all(%s.map(u=>fetch(u,{method:'HEAD'}).then(r=>[u,r.status,+r.headers.get('content-length')||0])))"
                   % json.dumps(['media/ejercicios/m/' + f for f in FILES]))
        size_of = {'media/ejercicios/m/' + f: os.path.getsize(os.path.join(ROOT, 'src', 'media', 'ejercicios', 'm', f)) for f in FILES}
        bad = [s for s in sizes if s[1] != 200 or (s[2] and s[2] != size_of[s[0]])]
        check('las 198 miniaturas, las 198 portadas y los 198 vídeos están en la web, con el tamaño de su archivo', len(sizes) == 594 and not bad, str(bad[:5]))
        before = {'Prensa 45°': 'Prensa', 'Jalón con brazos rectos': 'Pullover en polea', 'Remo con mancuernas apoyado en banco inclinado': 'Remo con apoyo en pecho'}
        names = LIB + sorted(BY) + list(before)
        got = ev("L=>L.map(n=>{const a=ffPruebas.animOf(n);return a&&[a.id,a.mp4,a.portada,a.mini,a.s]})", names)
        want = [r and [r['id']] + ['media/ejercicios/m/' + r[k] for k in ('mp4', 'portada', 'mini')] + [r['duracion_s']]
                for r in [BY.get(before.get(n, n)) for n in names]]
        bad = [[n, g, w] for n, g, w in zip(names, got, want) if g != w]
        check('cada ejercicio con animación, la de su ficha (los 199), y los demás de la librería, ninguna', not bad and len(BY) == 199, str(bad[:3]))
        ev("A.overviewBack()")
        pg.wait_for_timeout(300)

        print('La ficha de un ejercicio')
        h264 = ev(H264)
        if not h264:
            print('  (%s no reproduce H.264 aquí: se prueba su sitio y su portada, no que se mueva)' % ENGINE)
        net = []
        pg.on('request', lambda r: net.append(r.url) if r.url.endswith('.mp4') else None)
        v = howto(pg, 'Flexiones')
        r = BY['Flexiones']
        check('su sitio: 16:9, negro, con la portada y el vídeo de su ficha', v and abs(v['ratio'] - 16 / 9) < 0.02 and v['bg'] in ('rgb(0, 0, 0)', 'rgba(0, 0, 0, 1)')
              and v['anim'].endswith(r['mp4']) and v['poster'].endswith(r['portada']) and v['label'] == 'El movimiento, del inicio al final', str(v))
        # el vídeo se crea cuando la ventana ya ha entrado: a mitad de la entrada, la frenaba (reproductor.js, arrived)
        ev("A.closeSheet()")
        pg.wait_for_timeout(700)
        seen = ev("""n => new Promise(done => { const out = []; A.exerciseHowTo(0, { dataset: { n } });
          const look = () => { const p = document.querySelector('#sh .sheet'); const st = document.querySelector('#sh .anim-stage'); const video = !!document.querySelector('#sh video');
            out.push([p.getAnimations().some(a => a.playState == 'running'), video, !!st.querySelector('.anim-poster')]); video || out.length > 300 ? done(out) : requestAnimationFrame(look); };
          requestAnimationFrame(look); })""", 'Flexiones')
        check('mientras la ventana entra, la portada; el vídeo, cuando ha llegado', any(m for m, _, _ in seen) and seen[-1][1] and not any(m and x for m, x, _ in seen) and all(x for _, _, x in seen), str([len(seen), seen[:2], seen[-2:]]))
        pg.wait_for_timeout(500)
        if h264:
            t1 = ev("document.querySelector('#sh video').currentTime")
            pg.wait_for_timeout(600)
            t2 = ev("document.querySelector('#sh video').currentTime")
            check('el vídeo: sin sonido, en bucle, sin controles y en su sitio, y se mueve, encima de la portada',
                  v['video'] and v['muted'] and v['loop'] and not v['controls'] and v['inline'] and not v['paused'] and t2 != t1 and v['on'] and v['fit'] == 'contain', str([v, t1, t2]))
            check('con la duración, el tamaño y la velocidad de la entrega: 2,8 s, 960 × 540', abs(v['dur'] - 2.8) < 0.01 and (v['w'], v['h']) == (960, 540), str(v))
            long = {'Flexiones arqueras': 5.6, 'Flexiones con palmada': 2.85, 'Dominadas excéntricas': 5, 'Peso muerto con pausa': 4.2, 'Elevaciones frontales alternas': 4.2}
            durs = {n: howto(pg, n)['dur'] for n in long}
            check('las cinco de otra duración, la suya: arqueras, 5,6 s; con palmada, 2,85; dominadas excéntricas, 5; peso muerto con pausa y frontales alternas, 4,2',
                  all(abs(durs[n] - s) < 0.01 for n, s in long.items()), str(durs))
        v2 = howto(pg, 'Jalón agarre neutro')
        check('L10-02 (jalón agarre neutro) usa el vídeo y la portada de L09-10', v2 and v2['anim'].endswith(BY['Jalón agarre estrecho']['mp4'])
              and v2['poster'].endswith(BY['Jalón agarre estrecho']['portada']) and BY['Jalón agarre neutro']['id'] == 'L10-02', str(v2))
        v3 = howto(pg, 'Curl martillo alterno')
        check('L05-01B (curl martillo alterno), el suyo', v3 and v3['anim'].split('/')[-1].startswith('L05-01B.'), str(v3))
        v4 = howto(pg, 'Press banca')
        check('una de las 9 vinculadas a mano por el propietario (L01-04, press banca), la suya', v4 and v4['anim'].split('/')[-1].startswith('L01-04.')
              and BY['Press banca']['vinculo'] == 'confirmado por el propietario', str(v4))
        v5 = howto(pg, 'Hack squat')
        check('uno de los lotes 11 a 20 (L20-08, hack squat), el suyo, con la portada de su entrega', v5 and v5['anim'].endswith('L20-08.%s.mp4' % BY['Hack squat']['sha256'][:8]) and v5['poster'].endswith(BY['Hack squat']['portada']), str(v5))
        v6 = howto(pg, 'Remo alto en máquina')
        name = ev("document.querySelector('#sh').innerText.trim().split('\\n')[0]")
        check('el remo alto en máquina (30-12-2026), el suyo, con su nombre de siempre', v6 and name == 'Remo alto en máquina' and v6['anim'].endswith('Remo_Alto_Hammer.233930b2.mp4')
              and v6['poster'].endswith('Remo_Alto_Hammer-portada.81fe5a97.webp'), str([name, v6]))
        if h264:
            off = [ev(OFF, t) for t in (0.5, 1.9, 2.79)]
            check('empieza en la postura de inicio, la de su portada; llega a la final, y vuelve sin salto', off[0] < 1 and off[1] > 3 and off[2] < 1.2, str(off))
        check('uno sin animación (%s), su figura 3D' % PLAIN[0], not howto(pg, PLAIN[0], 600) and ev("!!document.querySelector('#sh [data-f3]')"))
        if h264:
            saved = ev(IDB)
            check('el vídeo se guarda en el móvil (IndexedDB «ffanim»)', r['mp4'] in saved, str(saved))
            before = len(net)
            v = howto(pg, 'Flexiones')
            check('y la segunda vez no se pide a la red', len(net) == before and v['blob'] and not v['paused'], str(net[before:]))
        ev("A.closeSheet()")
        pg.wait_for_timeout(500)
        check('al cerrar la hoja se suelta: no queda ningún vídeo en la página', ev("document.querySelectorAll('video').length") == 0)
        howto(pg, 'Flexiones')
        howto(pg, 'Dominadas')
        check('nunca hay más de un vídeo a la vez', ev("document.querySelectorAll('video').length") <= 1)
        if h264:
            ev("Object.defineProperty(document,'hidden',{value:true,configurable:true});document.dispatchEvent(new Event('visibilitychange'))")
            pg.wait_for_timeout(200)
            hidden = ev("document.querySelector('#sh video').paused")
            ev("Object.defineProperty(document,'hidden',{value:false,configurable:true});document.dispatchEvent(new Event('visibilitychange'))")
            pg.wait_for_timeout(400)
            check('con la app en segundo plano se para y, al volver, sigue', hidden and not ev("document.querySelector('#sh video').paused"))
        ev("A.closeSheet();S.reduceMotion=1")
        still = howto(pg, 'Flexiones', 800)
        check('con «Reducir animaciones», solo la portada, sin vídeo', still and not still['anim'] and not still['video'] and still['poster'].endswith(r['portada']), str(still))
        ev("A.closeSheet();delete S.reduceMotion")
        check('sin errores de página', not errs, str(errs[:5]))
        pg.context.close()

        print('Sin conexión, con perfil de mujer y en inglés')
        errs2 = []
        pg = nv.page(b, path, nv.Library(), errs2)
        ev = pg.evaluate
        pg.route('**/*.mp4', lambda route: route.abort())
        v = howto(pg, 'Remo T')
        check('sin conexión y sin el vídeo guardado: se queda la portada, sin errores', v and v['poster'].endswith(BY['Remo T']['portada']) and not v['on']
              and ev("document.querySelectorAll('#sh video').length") == 0 and not errs2, str([v, errs2[:3]]))
        pg.unroute('**/*.mp4')
        ev("A.closeSheet();S.biometrics=Object.assign({},S.biometrics,{sex:'F'});R()")
        v = howto(pg, 'Remo T')
        check('con perfil de mujer, la masculina (aún no hay femeninas)', v and v['anim'].endswith(BY['Remo T']['mp4']) and '/m/' in v['anim'], str(v))
        pg.context.close()
        errs3 = []
        pg = nv.page(b, path, nv.Library(), errs3, lang='en')
        ev = pg.evaluate
        v = howto(pg, 'Flexiones')
        miss = ev("[...(window.__i18nMiss||[])].filter(x=>/movimiento/.test(x))")
        check('en inglés, igual (su nombre, traducido)', v and v['anim'].endswith(BY['Flexiones']['mp4']) and v['label'] == 'The movement, from start to finish' and not miss and not errs3,
              str([v and v['label'], miss, errs3[:3]]))
        pg.context.close()
        b.close()
    print(f'\n{len(passes)} correctas, {len(fails)} fallan')
    if fails:
        print('FALLAN:', *fails, sep='\n  ')
        sys.exit(1)


if __name__ == '__main__':
    main(sys.argv[1] if len(sys.argv) > 1 else os.path.join(ROOT, 'dist', 'pruebas', 'index.html'), sys.argv[2] if len(sys.argv) > 2 else os.path.join(ROOT, 'dist', 'stratafit.html'))
