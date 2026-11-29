"""El HTML de cada pantalla en dos compilaciones: para comprobar que un cambio interno (partir una vista, mover un cálculo de
módulo) no cambia nada de lo que se pinta. Más rápido y preciso que comparar capturas: dice el primer carácter distinto.

Abre en las dos las pantallas de tests/shots.py con los mismos datos y la misma fecha, y compara el HTML de la página (sin el
código ni los estilos, y con los estilos puestos por core/dynstyle). No es una prueba de la batería: se usa a mano.
Lo que depende del momento y no del código no se compara: los tiempos y el espacio medidos de Diagnóstico, la clase que
anima la burbuja de la barra de pestañas (se pone en el siguiente fotograma: sin ella, la barra queda sin atributo class, que
según el momento iba antes o después de su style) y si la figura pequeña de un ejercicio está ya dibujada o aún es su hueco.
Así, dos compilaciones iguales dan 0 distintas. Un error de JS dice en qué pantalla salió.

  python3 tests/samehtml.py antes.html despues.html [pantalla,pantalla…]
  python3 tests/samehtml.py antes.html despues.html --mas     (además, las pantallas de MORE: subpáginas, avisos y estados
                                                               que no salen en las capturas, unas 50 más)
  python3 tests/samehtml.py antes.html despues.html --mas --mapa tests/clases-1.0.32.txt
      antes.html es de antes de renombrar (acciones, claves o clases CSS: «registro viejo nuevo», como en tests/walk.py): sus
      pantallas se abren con los nombres viejos y sus clases se traducen a las nuevas antes de comparar.
"""
import os, re, sys
from playwright.sync_api import sync_playwright

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, HERE)
from shots import SCR, SEED, EXTRA, INIT, old_names, class_lines  # noqa: E402
from browser import app_url, context_opts  # noqa: E402

BODY = "(()=>{const c=document.body.cloneNode(true);c.querySelectorAll('script,style').forEach(e=>e.remove());c.querySelectorAll('nav').forEach(n=>{n.classList.remove('bubble-on');if(!n.className)n.removeAttribute('class')});return c.innerHTML})()"
# las líneas de Diagnóstico con medidas del momento, y la dirección de la página (cada compilación va en su puerto)
NOISE = re.compile(r'(Tiempo de pintado|Espacio usado): [^\n<]*')
ADDRESS = re.compile(r'127\.0\.0\.1:\d+/[\w.-]+')
# la figura pequeña de un ejercicio, que se dibuja poco a poco: su hueco (svg[data-pic]) o ya su imagen, según el momento
THUMB = re.compile(r'<svg [^>]*data-pic="[^"]*"[^>]*></svg>|<img src="blob:[^"]*" width="\d+" height="\d+" alt="" draggable="false">')


# más estados que los de las capturas: lo que se ve al editar, las subpáginas de Ajustes, los avisos y las ventanas de un entreno
MORE = {
    # Workout
    'semana: editar': "S.tab=0;R();A.toggleWeekView()",
    'día de descanso': "S.tab=0;R();(()=>{for(let j=0;j<7;j++)if(!S.plan[planIndex(j)].ex.length){A.selectDay(j);return}})()",
    'semana de descarga': "S.tab=0;S.deloadWeeks={[S.week]:1};R()",
    'overview: editar': "S.tab=0;R();A.openOverview();A.overviewEdit()",
    'añadir ejercicio': "A.openPicker()",
    'grupo de la librería': "A.openLibrary();A.libraryGroup(0,{dataset:{v:'Pecho'}})",
    'ficha de ejercicio': "A.openLibrary();A.exerciseDetail(0)",
    'ficha de ejercicio propio': "A.openLibrary();A.exerciseDetail(exAll().length-1)",
    'renombrar ejercicio': "A.openLibrary();A.customRenamePage(exAll().length-1)",
    'eliminar ejercicio': "A.openLibrary();A.customDeleteAsk(exAll().length-1)",
    'entreno: historial': "A.startWorkout();A.exerciseHistory(0)",
    'entreno: swap': "A.startWorkout();A.openSwap(0)",
    'entreno: discos': "A.startWorkout();A.openPlates(0)",
    'entreno: tips y notas': "A.startWorkout();A.toggleExerciseTip(0,{dataset:{v:'t'}});A.toggleExerciseTip(0,{dataset:{v:'n'}})",
    'entreno: guardar': "A.startWorkout();W.sets.forEach(a=>a.forEach(s=>{s.ok=1}));A.finishSave()",
    'entreno: terminar': "A.startWorkout();W.sets[0][0].ok=1;R();A.finishAsk&&A.finishAsk()",
    'entreno: descartar': "A.startWorkout();A.discardAsk&&A.discardAsk()",
    'resumen': "showSummary()",
    'workouts: editar': "A.routineEditorBack();A.routineEdit(0)",
    'workouts: borrar': "A.routineEditorBack();A.routineListDeleteAsk(0)",
    # Programas
    'programas': "A.openPrograms()",
    'programa: vista previa': "A.openPrograms();A.openProgramPreview(1)",
    'programa propio': "A.openPrograms();A.openOwnProgram(0)",
    'programa: importar': "A.openPrograms();A.openImport()",
    'programa: importado': "A.openPrograms();A.openImport();document.querySelector('#ipc').value=JSON.stringify({n:'De prueba',plan:S.plan});A.importCode()",
    'programa: compartir': "A.openPrograms();A.sharePlan()",
    # Nutrición
    'nutrición: ayer': "S.tab=1;R();A.nutritionDay(-1)",
    'mi nutrición': "S.tab=1;R();A.openMyNutrition()",
    'objetivos a mano': "S.tab=1;R();A.openMyNutrition();A.openManualGoals()",
    'añadir alimento: librería': "S.tab=1;R();A.openAddFood(0);A.addTab(1)",
    'añadir alimento: mis alimentos': "S.tab=1;R();A.openAddFood(0);A.addTab(2)",
    # Dashboard
    'peso: historial': "S.tab=2;R();A.openWeight();document.querySelectorAll('details').forEach(d=>d.open=true)",
    'peso: borrar': "S.tab=2;R();A.openWeight();(b=>b&&b.click())(document.querySelector('[data-a=weightDeleteAsk]'))",
    'estancamiento': "S.tab=2;R();A.stagnationInfo(0)",
    'registros: borrar': "A.openLogs();A.logDeleteAsk(0)",
    'medidas: borrar': "A.openMeasures();A.measureDeleteAsk(0)",
    'cardio': "A.openCardio()",
    # Perfil y Ajustes
    'análisis: mes anterior': "S.tab=3;R();Promise.resolve(A.openAnalysis()).then(()=>A.analysisMonth(-1))",
    'análisis: con peso y medidas y logros': "S.weightLog=[{d:'2026-09-28',w:81.4},{d:'2026-10-06',w:81},{d:'2026-10-24',w:80.1}];S.measures=[{d:'2026-09-20',v:{ci:90,pe:101}},{d:'2026-10-21',v:{ci:88.5,pe:101.6}}];S.achievements=Object.fromEntries(ACHIEVEMENTS.slice(0,3).map((a,i)=>[a[0],'2026-10-0'+(i+2)]));S.tab=3;R();A.openAnalysis()",
    'análisis: mes sin entrenos ni comidas': "S.logs=S.logs.filter(l=>l.d<'2026-10-01');Object.keys(S.meals).forEach(k=>{if(k>='2026-10-01')delete S.meals[k]});S.tab=3;R();A.openAnalysis()",
    'menú': "A.openMenu()",
    'ajustes: acento': "S.tab=3;R();A.openSettings();A.openSettingsPage(0,{dataset:{v:'acento'}})",
    'ajustes: inicio': "S.tab=3;R();A.openSettings();A.openSettingsPage(0,{dataset:{v:'inicio'}})",
    'ajustes: unidades': "S.tab=3;R();A.openSettings();A.openSettingsPage(0,{dataset:{v:'unidades'}})",
    'ajustes: sonido': "S.tab=3;R();A.openSettings();A.openSettingsPage(0,{dataset:{v:'sonido'}})",
    'ajustes: cuenta': "S.tab=3;R();A.openSettings();A.openSettingsPage(0,{dataset:{v:'cuenta'}})",
    'ajustes: contraseña': "S.tab=3;R();A.openSettings();A.openSettingsPage(0,{dataset:{v:'clave'}})",
    'ajustes: privacidad': "S.tab=3;R();A.openSettings();A.openLegal(0,{dataset:{v:'privacy'}})",
    'ajustes: legal': "S.tab=3;R();A.openSettings();A.openLegal(0,{dataset:{v:'terms'}})",
    'privacidad: retirar el consentimiento': "S.tab=3;R();A.consentWithdrawAsk()",
    'privacidad: contacto': "S.tab=3;R();A.openPrivacyContact()",
    'eliminar cuenta': "S.tab=3;R();A.openSettings();A.openSettingsPage(0,{dataset:{v:'cuenta'}});A.openDeleteAccount()",
    'eliminar cuenta: confirmar': "S.tab=3;R();A.openDeleteAccount();document.getElementById('dlp').value='una-clave';A.deleteAccountAsk()",
    'ajustes: icono': "S.tab=3;R();A.openSettings();A.openSettingsPage(0,{dataset:{v:'icono'}})",
    'ajustes: avanzado': "S.tab=3;R();A.openSettings();A.openSettingsPage(0,{dataset:{v:'avanzado'}})",
    'ajustes: qué es el RPE': "S.tab=3;R();A.openSettings();A.openSettingsPage(0,{dataset:{v:'avanzado'}});(e=>{e.checked=true;e.dispatchEvent(new Event('change',{bubbles:true}))})(document.querySelector('[data-c=toggleRpe]'))",
    'recordatorio de pesaje: otro intervalo': "S.tab=2;R();A.openWeight();A.weighReminderInterval(-1)",
    'recordatorio de pesaje: apagado': "delete S.weighReminder;S.tab=2;R();A.openWeight()",
    'copia de seguridad': "S.tab=3;R();A.openBackup()",
    'copia: restaurar': "A.openBackup();pendingRestore=parseBackup(buildBackup());confirmDialog('¿Restaurar esta copia?','x','doNothing','Restaurar')",
    'exportar a CSV': "A.openCsvExport()",
    'informar de un fallo': "A.openReport()",
    'mis fallos y sugerencias': "A.openMyReports()",
    'borrar todo': "S.tab=3;R();A.openSettings();A.resetAllAsk()",
}


def new_classes(html, path, ref):
    """El HTML con las clases CSS de después del mapa (registro K; «K dn@xs done»: «dn» pasa a «done» junto a «xs»). Solo las
    que la compilación ref tiene aún con el nombre viejo."""
    k = dict(class_lines(path, ref))

    def value(m):
        names = m.group(1).split()
        return 'class="%s"' % re.sub(r'\S+', lambda c: next((k[c.group() + '@' + o] for o in names if c.group() + '@' + o in k), k.get(c.group(), c.group())), m.group(1))
    return re.sub(r'class="([^"]*)"', value, html)


def grab(path, screens, ren=None):
    old = (lambda js: old_names(js, ren, path)) if ren else (lambda js: js)
    out, url = {}, app_url(path)
    with sync_playwright() as p:
        b = p.chromium.launch()
        c = b.new_context(viewport={'width': 390, 'height': 844}, **context_opts(path))
        c.add_init_script(old(INIT))
        pg = c.new_page()
        errs, now = [], ['']
        pg.on('pageerror', lambda e: errs.append(now[0] + ': ' + str(e)[:160]))
        for k in screens:
            now[0] = k
            pg.goto(url)
            pg.evaluate('localStorage.clear()')
            pg.reload()
            pg.clock.set_fixed_time('2026-10-29T12:00:00')
            pg.evaluate(old(SEED))
            pg.evaluate(old(EXTRA))
            pg.reload()
            pg.clock.set_fixed_time('2026-10-29T12:00:00')
            try:
                pg.evaluate(old(SCR[k] if k in SCR else MORE[k]))
                pg.wait_for_timeout(900 if k in ('edit', 'overview', 'go_open') else 300)
                # las figuras de una lista larga se pintan después, por tandas (extras/anatomy): hasta que no queda ninguna por
                # pintar, el HTML depende de cuándo se mire
                try:
                    pg.wait_for_function("!document.querySelector('#sh svg[data-pic]')", timeout=8000)
                except Exception:
                    pass
                out[k] = THUMB.sub('(figura)', ADDRESS.sub('(dirección)', NOISE.sub(r'\1: …', pg.evaluate(old(BODY)))))
                if ren:
                    out[k] = new_classes(out[k], ren, path)
            except Exception as e:
                out[k] = 'EXC ' + str(e)[:200]
        out['(errores de JS)'] = str(errs)
        b.close()
    return out


def main(a, b, screens, ren=None):
    x, y = grab(a, screens, ren), grab(b, screens)
    bad = 0
    for k in x:
        if x[k] == y[k]:
            continue
        bad += 1
        i = next((i for i in range(min(len(x[k]), len(y[k]))) if x[k][i] != y[k][i]), min(len(x[k]), len(y[k])))
        print('DISTINTA %s (%d y %d caracteres)\n  antes:   …%s\n  después: …%s' % (k, len(x[k]), len(y[k]), x[k][max(0, i - 120):i + 120], y[k][max(0, i - 120):i + 120]))
    # una pantalla que no se abre (en las dos, igual) no compara nada: se dice, para arreglar la lista
    for k in x:
        if x[k].startswith('EXC '):
            print('NO SE ABRE %s: %s' % (k, x[k][4:150]))
    print('%d pantallas comparadas; %d distintas' % (len(x) - 1, bad))
    sys.exit(1 if bad else 0)


if __name__ == '__main__':
    more = '--mas' in sys.argv
    ren = sys.argv[sys.argv.index('--mapa') + 1] if '--mapa' in sys.argv else None
    args = [a for a in sys.argv[1:] if a not in ('--mas', '--mapa', ren)]
    main(args[0], args[1], args[2].split(',') if len(args) > 2 else list(SCR) + (list(MORE) if more else []), ren)
