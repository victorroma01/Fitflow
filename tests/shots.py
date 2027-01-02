"""Capturas de 55 pantallas en 6 configuraciones (tema claro/oscuro, niveles de cristal, tamaños de iPhone) y comparación píxel a píxel.

  python3 tests/shots.py snap ARCHIVO.html carpeta a,b,c,d,e,f [mapa.txt]   (genera carpeta/<cfg>_<pantalla>.png)
  Con mapa.txt («registro viejo nuevo», tests/nombres-1.0.2.txt), ARCHIVO es de antes de renombrar las acciones: las pantallas se
  abren con sus nombres viejos. Lo mismo con las clases CSS de los selectores (registro K, tests/clases-1.0.32.txt).
  python3 tests/shots.py cmp carpeta_referencia carpeta_candidata   (código de salida 1 si hay diferencias)
Requiere:  pip install playwright pillow numpy  &&  playwright install chromium
"""
import os,sys,json,hashlib,re
from playwright.sync_api import sync_playwright
from browser import app_url, context_opts
HERE=os.path.dirname(os.path.abspath(__file__))
def _rd(n):
    t=open(os.path.join(HERE,n),encoding='utf-8').read()
    return chr(10).join(l for l in t.split(chr(10)) if not l.startswith('//'))
SEED=_rd('seed.js');EXTRA=_rd('extra.js');INIT=_rd('init.js')
# pantallas: nombre -> js (se ejecuta tras cargar y sembrar). Solo se usan las que existen en la app (A.x)
SCR={
 'workout':"S.tab=0;R()",
 'workout_open':"S.tab=0;R();A.levelMenuToggle&&A.levelMenuToggle()",
 'overview':"A.openOverview&&A.openOverview(0)",
 'edit':"A.openOverview&&A.openOverview(0);A.overviewEdit&&A.overviewEdit()",
 'lib':"A.openLibrary()",
 'crear':"A.routineEditorBack()",
 'nutri':"S.tab=1;R()",
 'nutri_open':"S.tab=1;R();document.querySelectorAll('details').forEach(d=>d.open=true)",
 'dash':"S.meals[dayKey(new Date(Date.now()-864e5))]={0:[{n:'Arroz',g:400,b:[130,28,2.7,.3,0,0]}]};S.tab=2;R()",  # (con comidas de ayer: sale la tarjeta de nutrición de 7 días)
 'perfil':"S.tab=3;R()",
 'perfil_open':"S.tab=3;R();document.querySelectorAll('details').forEach(d=>d.open=true)",
 'menu':"A.openMenu()",
 'prog':"A.openPrograms()",
 'prev':"A.openPrograms();A.openProgramPreview(3,{dataset:{}})",
 'cpn':"A.createProgram()",
 'cpg':"A.createGuided()",
 'cpm':"A.createFromRoutines()",
 'cal':"A.openCalendar()",
 'logs':"A.openLogs()",
 'dlg':"confirmDialog('Prueba','Texto de prueba para el diálogo.','doNothing','Aceptar')",
 'go':"A.startWorkout()",
 'go_rest':"A.startWorkout();document.querySelector('.check:not(.on)').click()",
 'go_open':"A.startWorkout();A.openOverview&&0;document.querySelectorAll('details').forEach(d=>d.open=true)",
 'nuadd':"S.tab=1;R();A.openAddFood(0)",
 'wodcfg':"S.tab=0;R();A.openWod()",
 # la página del WOD de los otros modos (1.0.4.2): la esfera del EMOM partida en rondas, el mapa del Tabata y el For time
 'wodcfg_emom':"S.tab=0;R();S.wodConfig={m:'emom'};A.openWod()",
 'wodcfg_tabata':"S.tab=0;R();S.wodConfig={m:'tabata'};A.openWod()",
 'wodcfg_ft':"S.tab=0;R();S.wodConfig={m:'ft',ct:20};A.openWod()",
 'cardio':"A.openCardio()",
 'ms':"A.openMeasures()",
 'msnew':"A.openMeasures();A.measureNew()",
 'ach':"A.openAchievements()",
 'csv':"A.openCsvExport()",
 'scan':"S.tab=1;R();A.openAddFood(0);A.openScanner&&0",
 'bk':"A.openBackup()",
 'wdsum':"S.tab=0;R();window.lastSummary=null;showSummary&&0",
 'nutri_my':"S.tab=1;R();A.openMyNutrition&&A.openMyNutrition()",
 'nutri_manual':"S.tab=1;R();A.openMyNutrition&&(A.openMyNutrition(),A.openManualGoals())",
 'nutri_buscar':"S.tab=1;R();A.openFoodSearch&&A.openFoodSearch(0)",
 'ajustes':"S.tab=3;R();A.openSettings&&A.openSettings()",
 'ajustes_tema':"S.tab=3;R();A.openSettings&&(A.openSettings(),A.openSettingsPage(0,{dataset:{v:'tema'}}))",
 'informe':"S.tab=3;R();A.openReport&&(A.openSettings(),A.openReport())",
 'peso':"S.weighReminder={n:2,u:'w',t:Date.now()};S.tab=2;R();A.openWeight&&A.openWeight()",
 'analisis':"S.tab=3;R();A.openAnalysis&&A.openAnalysis()",
 'avisos':"S.reports=[{id:'prueba-1793782800000',k:'f',a:'Algo se ve mal',t:'La gráfica de peso no se ve bien',ca:1793782800000,s:1,st:'v',rp:'Arreglado en la próxima versión',ra:1793869200000}];S.tab=3;R();A.openMyReports&&A.openMyReports()",
 'nota':"S.tab=3;R();A.openSettings&&(A.openSettings(),A.openSettingsPage(0,{dataset:{v:'nota'}}))",
 'acento':"S.accent=-1;S.accentColor='#ff2d55';S.tab=3;R();A.openSettings&&(A.openSettings(),A.openSettingsPage(0,{dataset:{v:'acento'}}))",
 'inicio':"S.tab=3;R();A.openSettings&&(A.openSettings(),A.openSettingsPage(0,{dataset:{v:'inicio'}}))",
 'recorrido':"S.tab=0;R();A.tourReplay&&A.tourReplay()",
 'recorrido_fin':"S.tab=0;R();A.tourReplay&&(A.tourReplay(),A.tourNext(),A.tourNext(),A.tourNext(),A.tourNext(),A.tourNext())",
 # los textos legales (V1.0.4), que se abren al terminar de cargarse (una promesa, que la prueba espera), y «Eliminar cuenta»
 'privacidad':"S.tab=3;R();A.openLegal&&(A.openSettings(),A.openLegal(0,{dataset:{v:'privacy'}}))",
 'aviso_legal':"S.tab=3;R();A.openLegal&&(A.openSettings(),A.openLegal(0,{dataset:{v:'terms'}}))",
 'consentimiento':"S.tab=3;R();A.openLegal&&(A.openSettings(),A.openLegal(0,{dataset:{v:'consent'}}))",
 'eliminar_cuenta':"S.tab=3;R();A.openDeleteAccount&&(A.openSettings(),A.openSettingsPage(0,{dataset:{v:'cuenta'}}),A.openDeleteAccount())",
 # el material del día (V1.0.4): la página que abre «Equipamiento» al final del Overview
 'equipamiento':"A.openOverview&&A.openOverview(0);A.openEquipment&&A.openEquipment()",
 # los entrenos a la carta (V1.0.4): la lista, la vista previa de Chest Crusher y su entreno
 'carta':"A.openOnDemand&&A.openOnDemand()",
 'carta_vista':"A.openOnDemand&&(A.openOnDemand(),A.onDemandShow(2))",
 'carta_entreno':"A.onDemandStart&&A.onDemandStart(2)",
 # el entreno rápido: las preguntas (35 min, hombros 70 %, bíceps y tríceps), la propuesta y su entreno
 'rapido':"A.openFast&&(S.fastPrefs={m:35,g:[['Hombros',70],['Bíceps',15],['Tríceps',15]],l:'gym',t:'db'},A.openFast())",
 'rapido_vista':"A.openFast&&(S.fastPrefs={m:35,g:[['Hombros',70],['Bíceps',15],['Tríceps',15]],l:'gym',t:'db'},A.openFast(),A.fastShow())",
 'rapido_entreno':"A.fastStart&&(S.fastPrefs={m:35,g:[['Hombros',70],['Bíceps',15],['Tríceps',15]],l:'gym',t:'db'},A.openFast(),A.fastShow(),A.fastStart())",
}
def then(*what):
    """Toca, uno detrás de otro, esos elementos en cuanto salen: algunas páginas se descargan la primera vez que se abren (core/lazy)."""
    return "(l=>{const go=()=>{while(l.length){const e=document.querySelector(l[0]);if(!e)return;l.shift();e.click()}o.disconnect()};const o=new MutationObserver(go);o.observe(document,{childList:true,subtree:true});go()})(%s)"%json.dumps(what)
# las que salen tocando algo dentro de otra (desde el 25-12-2026: ahí estaban los fallos que las de arriba no enseñaban). Las recorren
# tests/a11y.py, tests/layout.py y tests/contrast.py (screens)
INNER_SCR={
 'ficha':"A.openLibrary();A.exerciseDetailByName(0,{dataset:{n:'Pájaros mancuernas'}})",
 'rutina_opciones':"A.routineEditorBack();"+then('#sh [data-a=routineMenu]'),
 'equipo':"A.openLibrary();(e=>{e.value='Press';e.dispatchEvent(new Event('input',{bubbles:true}))})(document.querySelector('#sh input'));"+then('#sh [data-a=filterToggleOpen]'),
 'rapido_grupo':"S.fastPrefs=null;S.tab=0;R();A.openFast();"+then('#sh [data-a=fastGroup]'),
 'wod_otro':"S.tab=0;R();S.wodConfig={m:'amrap'};A.openWod();"+then('#sh [data-a=wodMode][data-v=emom]'),
 'cambiar':"S.tab=0;R();A.openSwap(0)",
 'elegir':"S.tab=0;R();A.openPicker()",
 'bloque':"A.routineEditorBack();"+then('#sh [data-a=routineNew]','#sh [data-a=routineAddBlock]'),
}
def chat(text):
    """Escribe y envía un mensaje en el chat abierto."""
    return "(e=>{e.value=%s;e.dispatchEvent(new Event('input',{bubbles:true}));A.talkSend()})(document.getElementById('tkt'))"%json.dumps(text)
def quincena(pesajes,abre):
    """Quince días anotados y estos pesajes ([hace cuántos días, kg]…): lo que mira la revisión quincenal."""
    return ("(D=>{S.biometrics={sex:'M',age:'34',h:'178',w:'82',act:'2',goal:'0'};S.nutritionGoals={k:2000,c:50,p:20,f:30,n:3,dt:2};applyDiet(true);const g=S.nutritionGoals;S.meals={};"
      "for(let i=1;i<16;i++)if(i!=6)S.meals[D(i)]={0:[{n:'Comida',g:100,b:[g.k*(i%%4?1:.85),g.k*g.c/400,g.k*g.p/560,g.k*g.f/900,0,0]}]};S.weightLog=%s.map(([d,w])=>({d:D(d),w}));"
      "S.kcalReview={from:D(15),since:'',sig:'p2|M|178|2',list:[['no',2460,2329],['skip',2460,2460],['ok',2460,2460]].map(([a,k,n],i)=>({d:D(15+15*i),a,k,n,r:-.3}))}})"
      "(n=>dayKey(new Date(Date.now()-n*864e5)));S.tab=1;R();%s")%(json.dumps(pesajes),abre)
# las que solo tiene la versión de pruebas (pruebas/README.md), cuando se les da esa compilación
TEST_SCR={
 'n5_mas':"S.tab=1;R();A.n5FabOpen()",
 'n5_alimentos':"S.tab=1;R();A.n5FabAdd()",
 'n5_libreria':"S.tab=1;R();A.n5FabAdd();A.n5Tab(0,{dataset:{v:'lib'}})",
 'n5_nuevo':"S.tab=1;R();A.n5FabAdd();A.n5Tab(0,{dataset:{v:'new'}})",
 'n5_platos':"S.tab=1;R();A.n5FabAdd();A.n5Tab(0,{dataset:{v:'dishes'}})",
 'n5_guardar':"S.tab=1;R();A.n5FabSave()",
 'orden_semana':"S.tab=0;R();A.weekOrderOpen()",
 'ondulante':"A.openPrograms();A.openProgramPreview(PROGRAM_NAMES.indexOf('Híbrido ondulante'),{dataset:{}})",
 'perfil_datos':"S.tab=3;R();A.openBody()",
 'medidas_parte':"S.measures=[{d:'2026-07-06',v:{ci:89.5,pe:100}},{d:'2026-11-17',v:{ci:86}},{d:'2026-12-15',v:{ci:84.5,pe:102.5}}];S.tab=3;R();A.openMeasures();A.msPart(0,{dataset:{v:'ci'}})",
 'medidas_nuevo':"S.measures=[{d:'2026-12-15',v:{ci:84.5,pe:102.5}}];S.tab=3;R();A.openMeasures();A.msNew(0,{dataset:{v:'pe'}})",
 'medidas_vacia':"S.measures=[];S.tab=3;R();A.openMeasures()",
 'correo':"S.tab=3;R();A.openSettings();A.openSettingsPage(0,{dataset:{v:'cuenta'}});A.ffMailForm()",
 'recorrido_nuevo':"S.tab=0;R();A.tourReplay();A.rcStart&&A.rcStart()",
 'supabase':"S.tab=0;R();A.openSupabaseDiag()",
 'medalla':"A.openAchievements();A.openMedal(0,{dataset:{v:'nav26'}})",
 'borrar_datos':"S.tab=3;R();A.openSettings();A.resetAllAsk()",
 # Registrar cardio, con una sesión de antes y sus datos en los campos, y otro día (sin el foco en la fecha: un ordenador resalta una de sus cifras con sus propios colores)
 'cardio_escrito':"S.logs.push({d:'2026-10-25',n:'Cardio · Bici',v:0,s:0,m:125,q:0,k:'c',x:'48.5 km · 2:05:10 · 23.2 km/h',c:{t:'bike',km:48.5,sec:7510}});S.tab=0;R();A.openCardio();A.cdAgain(0);A.cdDay(0,{dataset:{v:'x'}});document.activeElement.blur()",
 # la página de antes de entrar en el chat de Contacto y, sin red, el chat con un mensaje que espera
 'contacto_entrada':"S.tab=3;R();A.openChat()",
 'contacto_chat':"S.tab=3;R();A.openChat();A.chatEnter();"+chat('Hola, ¿cómo cambio de programa sin perder lo que llevo?'),
 'contacto_mensajes':"S.tab=3;R();A.openTalks()",
 # Administración → Productos por revisar (sin red) y un producto, con lo que no puede ser dicho debajo de su campo. El formulario es el mismo de «Corregir»
 'verificar_lista':"S.tab=3;R();A.openFoodReviews()",
 'verificar_producto':"S.tab=3;R();A.fvOpenFood({scanned:'8410090051363',name:'Atún claro en aceite de oliva',brand:'Calvo',kcal_x10:2450,fat_x100:1700,sat_x100:250,carbs_x100:0,sugar_x100:0,fiber_x100:null,protein_x100:2400,salt_x100:100});"
   "A.labelUnit(0,document.querySelector('[data-a=labelUnit]'));(e=>{e.value='690';e.dispatchEvent(new Event('input',{bubbles:true}))})(document.getElementById('n5f-kcal'));A.fvSave()",
 # la revisión quincenal: su tarjeta en Nutrición, con unas kcal nuevas que proponer (y el peso de hoy por apuntar) y a falta de un pesaje
 'quincena_tarjeta':quincena([[15,82.1],[8,82.3],[1,82]],''),
 'quincena':quincena([[15,82.1],[8,82.3],[1,82]],'A.openKcalReview()'),
 'quincena_pesaje':quincena([[20,82.6],[9,82.3]],'A.openKcalReview()'),
}
def screens(path):
    """Las pantallas de una compilación: las de la app y, si es la versión de pruebas, también las suyas."""
    with open(path,encoding='utf-8') as f:
        return {**SCR,**INNER_SCR,**(TEST_SCR if 'name="ff-pruebas"' in f.read(4000) else {})}
CFG={ # nombre: (w,h,scheme,gm,gl)
 'a':(390,844,'dark',3,1),'b':(390,844,'light',3,1),'c':(390,844,'dark',0,0),'d':(390,844,'dark',1,1),'e':(320,568,'dark',3,1),'f':(430,932,'light',2,1),
}
def build_classes(file):
    """Las clases CSS de una compilación de archivo único: las de los selectores de su <style>."""
    css=''.join(re.findall(r'<style[^>]*>(.*?)</style>',open(file,encoding='utf-8').read(),flags=re.S))
    return set(re.findall(r'\.(-?[A-Za-z_][\w-]*)',re.sub(r'\{[^{}]*\}','{}',css)))
def class_lines(path,ref):
    """Las líneas K del mapa («K viejo nuevo») que valen para la compilación ref: las de las clases que ref tiene aún con su nombre
    viejo. El mapa crece con cada lote, y una compilación que ya tiene renombrados los primeros no debe volver a traducirlos."""
    have=build_classes(ref)
    return [l.split()[1:] for l in open(path,encoding='utf-8') if l.startswith('K ') and l.split()[1].split('@')[0] in have]
def old_names(js,path,ref=None):
    """Un script con los nombres de antes del mapa: A.nuevo → A.viejo, S.nuevo → S.viejo, data-a=nuevo → data-a=viejo, y las
    clases CSS (registro K) de sus selectores, las que la compilación ref tiene con el nombre viejo."""
    back={'A':{},'C':{},'U':{},'S':{},'W':{},'K':{}}
    if ref:back['K']={n:o for o,n in class_lines(path,ref) if '@' not in o}
    for l in open(path,encoding='utf-8'):
        l=l.strip()
        if l and not l.startswith('#'):
            r,o,n=l.split()
            if r!='K':back[r][n]=o
    js=re.sub(r'(?<![\w.$])([ACUSW])\.(\w+)',lambda m:m.group(1)+'.'+back[m.group(1)].get(m.group(2),m.group(2)),js)
    js=re.sub(r'data-(a|c|u)=(\w+)',lambda m:'data-%s=%s'%(m.group(1),back[m.group(1).upper()].get(m.group(2),m.group(2))),js)
    cls=lambda s:re.sub(r'\.(-?[A-Za-z_][\w-]*)',lambda m:'.'+back['K'].get(m.group(1),m.group(1)),s)
    js=re.sub(r'''((?:querySelector(?:All)?|closest|matches)\((['"]))(.*?)(\2)''',lambda m:m.group(1)+cls(m.group(3))+m.group(4),js)
    return re.sub(r'''(classList\.\w+\(['"])([\w-]+)''',lambda m:m.group(1)+back['K'].get(m.group(2),m.group(2)),js)
def run(file,out,cfgs,ren=None):
    os.makedirs(out,exist_ok=True);res={}
    scr={k:old_names(js,ren,file) if ren else js for k,js in SCR.items()}
    extra,init=(old_names(x,ren,file) for x in (EXTRA,INIT)) if ren else (EXTRA,INIT)
    # por HTTP, como el resto de pruebas (tests/browser.py): con file://, Chromium a veces recarga con el almacenamiento vacío
    url=app_url(file)
    with sync_playwright() as p:
        b=p.chromium.launch(args=['--autoplay-policy=no-user-gesture-required'])
        for cn in cfgs:
            w,h,sch,gm,gl=CFG[cn]
            c=b.new_context(viewport={'width':w,'height':h},device_scale_factor=2,color_scheme=sch,has_touch=True,is_mobile=True,**context_opts(file))
            # con la sesión de prueba (tests/init.js): sin cuenta, la app solo enseña el inicio de sesión
            c.add_init_script(init)
            pg=c.new_page();errs=[]
            pg.on('pageerror',lambda e:errs.append('PAGEERR '+str(e)))
            for k,js in scr.items():
                # cada pantalla desde cero: sin el entreno en curso ni la pestaña que dejó la anterior (si no, lo que hay detrás de
                # una hoja depende de si un guardado llegó a escribirse antes de cambiar de página)
                pg.goto(url);pg.wait_for_timeout(250)
                pg.evaluate("localStorage.clear()");pg.reload();pg.wait_for_timeout(250)
                pg.clock.set_fixed_time('2026-10-29T12:00:00')
                sd=SEED.replace("S.glassLevel=3;S.glassOn=1;S.theme='dark';","S.glassLevel=%d;S.glassOn=%d;S.theme='%s';"%(gm,gl,sch))
                pg.evaluate(old_names(sd,ren,file) if ren else sd)
                # (pg.reload espera a que lo guardado quede escrito: con IndexedDB, location.reload() podía cortarlo)
                pg.evaluate(extra);pg.reload();pg.wait_for_timeout(350)
                pg.clock.set_fixed_time('2026-10-29T12:00:00')
                try:
                    pg.evaluate(js);pg.wait_for_timeout(900 if k in('edit','overview','go_open') else 220)
                    pg.screenshot(path=f'{out}/{cn}_{k}.png',animations='disabled')
                    res[f'{cn}_{k}']=pg.evaluate("document.body.innerText.length")
                except Exception as e:
                    res[f'{cn}_{k}']='EXC '+str(e)[:100]
            res[cn+'_ERRS']=errs
            c.close()
        b.close()
    json.dump(res,open(out+'/res.json','w'))
def cmp(a,b):
    from PIL import Image,ImageChops
    bad=[];n=0
    for f in sorted(os.listdir(b)):
        if not f.endswith('.png'):continue
        n+=1
        if not os.path.exists(f'{b}/{f}'):bad.append((f,'missing'));continue
        x=Image.open(f'{a}/{f}').convert('RGB');y=Image.open(f'{b}/{f}').convert('RGB')
        if x.size!=y.size:bad.append((f,'size'));continue
        d=ImageChops.difference(x,y).getbbox()
        if d:
            import numpy as np
            dd=np.asarray(ImageChops.difference(x,y)).astype(int).sum(axis=2)
            bad.append((f,'diff px',int((dd>0).sum()),d))
    ra=json.load(open(a+'/res.json'));rb=json.load(open(b+'/res.json'))
    rd=[(k,ra.get(k),rb[k]) for k in rb if ra.get(k)!=rb[k]]
    print('compared',n,'imágenes;',len(bad),'con diferencias;',len(rd),'textos distintos')
    for x in bad[:40]:print(' ',x)
    for x in rd[:20]:print(' txt',x)
    return not bad and not rd
if __name__=='__main__':
    if sys.argv[1]=='snap':run(sys.argv[2],sys.argv[3],sys.argv[4].split(','),sys.argv[5] if len(sys.argv)>5 else None)
    else:sys.exit(0 if cmp(sys.argv[2],sys.argv[3]) else 1)
