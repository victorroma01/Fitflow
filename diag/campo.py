"""Temporal: por qué en Firefox, una de cada ocho veces, el campo que hay que corregir (las grasas saturadas) se mueve 78 px después de entrar en él (tests/v5_corregir.py)."""
import json, os, sys
ROOT = sys.argv[1]; N = int(sys.argv[2])
sys.path.insert(0, os.path.join(ROOT, 'tests'))
import nutricion_v5 as nv
import v5_corregir as vc
from browser import launch
from playwright.sync_api import sync_playwright
LOG = """()=>{const sc=[];for(let e=document.getElementById('n5f-sat');e;e=e.parentElement){const o=getComputedStyle(e).overflowY;if(/auto|scroll/.test(o))sc.push(e)}
 const top=()=>sc.map(e=>[(e.id||e.className).slice(0,20),Math.round(e.scrollTop),e.scrollHeight,e.clientHeight].join(' ')).concat('win '+Math.round(scrollY)+' vv '+Math.round(visualViewport.offsetTop)+'/'+Math.round(visualViewport.height)).join(' | ');
 const y=k=>Math.round(document.getElementById('n5f-'+k).getBoundingClientRect().top);
 window.__log=[];const t0=performance.now();const put=(w)=>window.__log.push([Math.round(performance.now()-t0),w,top(),'sat '+y('sat')]);
 window.__put=put;
 if(!window.__hook){window.__hook=1;document.addEventListener('scroll',e=>window.__put&&window.__put('scroll '+((e.target.id||e.target.className||'doc')+'').slice(0,20)),true);
  document.addEventListener('focus',e=>{window.__in=Math.round(e.target.getBoundingClientRect().top);window.__put&&window.__put('focus '+e.target.id)},true);
  const S=Element.prototype.scrollIntoView;Element.prototype.scrollIntoView=function(o){window.__put&&window.__put('antes de scrollIntoView '+(this.id||this.tagName)+' '+JSON.stringify(o));S.call(this,o);window.__put&&window.__put('después')};
  visualViewport.addEventListener('resize',()=>window.__put&&window.__put('vv resize'))}
 const b=document.querySelector('[data-a=n5FixSave]');put('empieza');b.scrollIntoView({block:'end'});put('abajo');b.focus();put('foco en Guardar');b.click();put('clic');
 return new Promise(done=>{let n=0;const f=()=>{put('fotograma '+(++n));n<8?requestAnimationFrame(f):setTimeout(()=>{put('200 ms');done([window.__log,window.__in,y('sat')])},120)};requestAnimationFrame(f)})}"""
with sync_playwright() as p:
    b = launch(p); errs = []
    for name, css in (('tal cual', ''), ('sin anclaje', '*{overflow-anchor:none!important}'), ('tal cual, otra vez', '')):
        pg = nv.page(b, os.path.join(ROOT, 'dist', 'pruebas', 'index.html'), nv.Library(), errs, width=360)
        pg.set_viewport_size({'width': 360, 'height': 656})
        if css:
            pg.evaluate("c=>{const s=new CSSStyleSheet();s.replaceSync(c);document.adoptedStyleSheets=[...document.adoptedStyleSheets,s]}", css)
        vc.scan(pg)
        bad = 0; good = None; shown = 0
        for i in range(N):
            for k, v in (('kcal', '950'), ('sat', '18')):
                pg.evaluate("document.getElementById('n5fix')||document.querySelector('#n5vals [data-a=n5Fix]').click()")
                vc.unit(pg)
                was = pg.evaluate(vc.FORM)['v'][k]
                pg.fill('#n5f-' + k, v)
                log, at, end = pg.evaluate(LOG)
                if k == 'sat':
                    if abs(at - end) > 2:
                        bad += 1
                        if shown < 2:
                            shown += 1
                            print('--- mal', name, i, at, end); [print('   ', x) for x in log]
                    elif good is None:
                        good = log
                pg.fill('#n5f-' + k, was)
        print('=====', name, ':', bad, 'mal de', N, flush=True)
        if good:
            print('--- bien'); [print('   ', x) for x in good]
        pg.context.close()
    b.close()
