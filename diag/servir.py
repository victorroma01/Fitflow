"""Deja en diag/web las páginas compiladas, sin CSP, con la sesión inventada de las pruebas y el guion (driver.js), y las sirve."""
import http.server, os, re, shutil, sys
root = os.path.dirname(os.path.abspath(__file__)); web = os.path.join(root, 'web'); port = 8123
shutil.rmtree(web, ignore_errors=True); shutil.copytree(os.path.join(root, '..', 'dist', 'pruebas'), os.path.join(web, 'pruebas'))
shutil.copy(os.path.join(root, '..', 'dist', 'stratafit.html'), os.path.join(web, 'publicada.html'))
if os.path.isdir('/tmp/previa/dist/pruebas'): shutil.copytree('/tmp/previa/dist/pruebas', os.path.join(web, 'previa'))
ini = open(os.path.join(root, '..', 'tests', 'init.js'), encoding='utf-8').read()
FOOD = r'''{"status": "pass", "food": {"scanned_code": "08410090051363", "scanned_in_spain": true, "scanned_basis_hint": 21, "code": "08410090051363", "name": "Atún claro en aceite de oliva", "name_es": null, "name_en": "Light tuna in olive oil", "brand": "Calvo", "in_spain": true, "basis": 0, "nutriscore": 2, "basis_hint": 21, "basis_group_flag": 0, "quality_status": "pass", "auto_registration_allowed": false, "kcal_x10": 2450, "fat_x100": 1700, "sat_x100": null, "carbs_x100": 0, "sugar_x100": null, "fiber_x100": null, "protein_x100": 2400, "salt_x100": 100, "vitamin_a_mg": null, "vitamin_b1_mg": null, "vitamin_b2_mg": null, "vitamin_pp_mg": null, "pantothenic_acid_mg": null, "vitamin_b6_mg": null, "biotin_mg": null, "vitamin_b9_mg": null, "vitamin_b12_mg": null, "vitamin_c_mg": null, "vitamin_d_mg": 0.004, "vitamin_e_mg": null, "vitamin_k_mg": null, "calcium_mg": null, "iron_mg": 1.2, "magnesium_mg": null, "potassium_mg": null, "phosphorus_mg": null, "zinc_mg": null, "sodium_mg": null, "copper_mg": null, "manganese_mg": null, "selenium_mg": null, "iodine_mg": null, "fluoride_mg": null, "chloride_mg": null, "chromium_mg": null, "molybdenum_mg": null}, "auto_registration_allowed": false}'''
FAKE = r''';
/* un Firestore de mentira, solo para la conversación */
(function(){
  var enc=function(v){return typeof v=='string'?{stringValue:v}:typeof v=='number'?{integerValue:String(v)}:Array.isArray(v)?{arrayValue:{values:v.map(enc)}}:{mapValue:{fields:Object.fromEntries(Object.entries(v).map(function(e){return[e[0],enc(e[1])]}))}}};
  var now=Date.now(),D=864e5,m=[['u','Hola, he cambiado de móvil y no me salen los entrenos del mes pasado. ¿Cómo los recupero?',now-3*D],['a','¡Hola, Marta! Entra en Ajustes → Sincronización y mira si pone «Al día».',now-2*D],['a','Si tu móvil anterior sigue teniendo la app, ábrela una vez con conexión: así sube lo que falte.',now-2*D+6e4],['u','Vale, voy',now-D],['u','¡Ya están! Muchas gracias',now-D+3e4],['a','¡Genial! Si necesitas algo más, escríbenos por aquí.',now-36e5]].map(function(x){return{w:x[0],t:x[1],at:x[2]}});
  var n=1,stamp=function(){return '2026-12-25T10:00:0'+(n++%10)+'.'+String(1000+n)+'Z'};
  var doc={fields:enc({u:'Prueba',m:m,at:m[m.length-1].at,p:''}).mapValue.fields,updateTime:stamp()};
  var real=window.fetch,J=function(o,s){return new Response(JSON.stringify(o),{status:s||200})};
  window.fetch=function(u,o){u=String(u&&u.url||u);
    if(/content-firebaseappcheck/.test(u))return Promise.resolve(J({token:'t',ttl:'3600s'}));
    if(/supabase\.co/.test(u)){window.__sb=(window.__sb||[]).concat(u.split('/').pop());return Promise.resolve(J(/lookup_food_v1/.test(u)?window.__FOOD:/lookup_foods/.test(u)?[window.__FOOD]:[]))}
    if(/firestore\.googleapis\.com/.test(u)){
      if(/documents\/chats\//.test(u)&&/e=corto/.test(location.search)&&!window.__hay)return Promise.resolve(J({error:{code:404,status:'NOT_FOUND',message:'no'}},404));
      if(/documents\/chats\//.test(u)&&(!o||!o.method||o.method=='GET'))return Promise.resolve(J(Object.assign({name:'x/chats/prueba'},doc)));
      if(/:commit$/.test(u)&&/chats\//.test(String(o.body))){var w=JSON.parse(o.body).writes[0];window.__hay=1;doc={fields:Object.assign({},w.updateMask?doc.fields:{},w.update.fields),updateTime:stamp()};return new Promise(function(r){setTimeout(function(){r(J({writeResults:[{updateTime:doc.updateTime}]}))},350)})}
      if(/:runQuery$/.test(u)&&/foodReviews/.test(String(o.body))){var F=function(id,d){return {document:{name:'x/foodReviews/'+id,fields:enc(d).mapValue.fields,updateTime:stamp()}}},L=[2450,1700,-1,0,-1,-1,2400,100];
        return Promise.resolve(J([F('uidana-0',{uid:'uidana',u:'Ana_1',c:'8410090051363',n:'Atún claro en aceite de oliva',b:'Calvo',g:'g',l:L,p:[2150,1250,210,0,-1,-1,2400,100],k:'c',at:now-D,st:'p'}),
          F('uidleo-3',{uid:'uidleo',u:'@leo_27',c:'8410090051363',n:'Atún claro en aceite de oliva',b:'Calvo',g:'g',l:L,p:[2200,1300,-1,0,-1,-1,2400,100],k:'c',at:now-36e5,st:'p'}),
          F('uidana-1',{uid:'uidana',u:'Ana_1',c:'8480000123459',n:'Galletas de avena con chocolate negro 85 %',b:'Hacendado',g:'g',l:[4700,2000,900,6000,2100,700,700,60],p:[4700,2000,900,4200,2100,700,700,60],k:'r',at:now-72e5,st:'p'})]))}
      if(/:commit$/.test(u)&&/food(Reviews|Verified)/.test(String(o.body)))return new Promise(function(r){setTimeout(function(){r(J({writeResults:JSON.parse(o.body).writes.map(function(){return {updateTime:stamp()}})}))},350)});
      return Promise.reject(new TypeError('sin red'));
    }
    return real.apply(this,arguments)};
  /* reCAPTCHA, sin cargarla */
  var ap=Node.prototype.appendChild;Node.prototype.appendChild=function(e){if(e&&e.tagName=='SCRIPT'&&/recaptcha/.test(e.src)){window.grecaptcha={enterprise:{ready:function(f){f()},execute:function(){return Promise.resolve('r')}}};setTimeout(function(){e.onload&&e.onload()},0);return e}return ap.apply(this,arguments)};
})();
'''
head = '<script>window.__FOOD=' + FOOD + ';if(/e=entrar/.test(location.search))window.__sfNoSession=1;' + ini + "\ntry{localStorage.setItem('fflang','es')}catch(e){}\n(function(){const f=window.fetch;window.fetch=function(u){return /^https?:/.test(String(u&&u.url||u))&&!String(u&&u.url||u).startsWith(location.origin)?Promise.reject(new TypeError('sin red')):f.apply(this,arguments)}})()" + FAKE + '</script>'
for f in [x for x in ('pruebas/index.html', 'previa/index.html', 'publicada.html') if os.path.isfile(os.path.join(web, x))]:
    p = os.path.join(web, f); s = open(p, encoding='utf-8').read(); n = len(s)
    s = re.sub(r'<meta http-equiv="Content-Security-Policy"[^>]*>', '', s); assert len(s) < n, f
    assert 'clave-de-relleno-sin-firebase' in s, 'la compilación lleva una clave de verdad'
    s = s.replace('<head>', '<head>' + head, 1)
    open(p, 'w', encoding='utf-8').write(s + '<script>' + open(os.path.join(root, 'driver.js'), encoding='utf-8').read() + '</script>')
if '--solo' not in sys.argv:
    # una dirección distinta para cada captura (cada puerto, su almacén): si no, la app dice que está abierta en otra ventana
    import threading
    os.chdir(web)
    for n in range(60):
        srv = http.server.ThreadingHTTPServer(('127.0.0.1', port + n), http.server.SimpleHTTPRequestHandler)
        threading.Thread(target=srv.serve_forever, daemon=n < 59).start()
