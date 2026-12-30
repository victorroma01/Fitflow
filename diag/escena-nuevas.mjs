import { wait, adb, say, shot, js, open, findTop, tapOn, tap, film, state, rect } from './lib.mjs';
/* las pantallas del 30-12: Registrar cardio, «Borrar todos los datos», corregir un producto y la página del chat */
const near = s => js(`(e=>{if(!e)return null;const b=e.getBoundingClientRect(),v=visualViewport;return JSON.stringify([Math.round(b.top-v.offsetTop),Math.round(b.bottom-v.offsetTop),'de',Math.round(v.height),e.value,e.selectionStart,e.selectionEnd,document.activeElement===e])})(document.querySelector(${JSON.stringify(s)}))`);
const foco = () => js("(e=>e?(e.id||e.className||e.tagName)+' «'+(e.value||'')+'»':'')(document.activeElement)");
const vals = () => js("JSON.stringify(['cdh','cdm','cds','cddist'].map(i=>(document.getElementById(i)||{}).value).concat((document.getElementById('cdpace')||{innerText:''}).innerText.replace(/\\s+/g,' ')))");
const now = () => js("JSON.stringify(['pestaña '+S.tab,(p=>p?(p.querySelector('h1,h2,h3')||{innerText:'?'}).innerText:'sin página')(document.querySelector('#sh .sheet')),document.querySelector('#dg').firstChild?'ventana':'',Math.round(visualViewport.height),document.visibilityState])");
const back = () => adb('shell input keyevent 4');
/* la tecla de abajo a la derecha del teclado: «siguiente» o «listo» */
const accion = async () => { const h = await js('Math.round(visualViewport.height)'), t = await js('window.__top'); const y0 = t + h * 3, y1 = 2340 - 144; adb(`shell input tap 985 ${Math.round(y0 + (y1 - y0) * 0.875)}`); await wait(1500); };
const go = async (port, e, y = 1500) => { await open(`http://127.0.0.1:${port}/pruebas/index.html?e=${e}`); await wait(11000); const t = await findTop(y); await js(`window.__top=${t};1`); };
const cardio = async () => {
  await go(8137, 'cardio');
  say('CARDIO', await now(), await state()); shot('c1');
  await tapOn('#cdm'); await wait(4500);
  say('minutos tocados', await state(), await near('#cdm'), adb("shell dumpsys input_method | grep -m3 -E 'mInputShown|inputType=|imeOptions='").replace(/\s+/g, ' ')); shot('c2');
  adb("shell input text '33'"); await wait(1200);
  await accion(); say('tras «siguiente»:', await foco(), await vals()); shot('c3');
  if (await js("document.activeElement.id") != 'cds') { await tapOn('#cds'); await wait(2500); }
  adb("shell input text '30'"); await wait(1200);
  await accion(); say('tras el segundo «siguiente»:', await foco(), await vals());
  if (await js("document.activeElement.id") != 'cddist') { await tapOn('#cddist'); await wait(2500); }
  say('distancia', await near('#cddist')); shot('c4');
  adb("shell input text '6,2'"); await wait(1200);
  say('escrito', await vals(), await near('#cddist'));
  await accion(); await wait(1500); say('tras «listo»:', await foco(), await vals(), await state()); shot('c5');
  await tapOn('#cdm'); await wait(4500); say('otra vez en los minutos', await near('#cdm')); shot('c6');
  adb("shell input text '95'"); await wait(1200); say('encima', await vals());
  adb('shell input keyevent 66'); await wait(1500); say('Intro:', await foco(), await vals());
  back(); await wait(2500); say('atrás: cierra el teclado', await now(), await vals()); shot('c7');
  await js("document.activeElement.blur();1");
  await tapOn('.cd-day [data-v=x]'); await wait(4000); shot('c8'); say('«Otro día»', await now(), await near('#cddate'), await rect('#sh>.sticky-btn'));
  back(); await wait(2500); say('atrás: cierra el calendario', await now()); shot('c9');
  await tapOn('#cddate'); await wait(3500); shot('c9b'); back(); await wait(2500); say('tocada y cerrado otra vez', await now(), await near('#cddate'));
  await tapOn('[data-a=cdSave]'); await wait(1200); shot('c10'); await wait(1500);
  say('guardado', await now(), await js("JSON.stringify(S.logs[S.logs.length-1])"));
  await js("A.openCardio();1"); await wait(2000); say('abierta otra vez', await now()); shot('c11'); back(); await wait(2000); say('atrás: cierra la página', await now());
};
const borrar = async () => {
  await go(8138, 'borrar');
  say('BORRAR', await now()); shot('e1');
  await tapOn('#sh .pf-erase [data-a=resetAllAsk]'); await wait(2000); shot('e2');
  await tapOn('#erw'); await wait(4500);
  say('campo tocado', await state(), await near('#erw'), 'botón', await near('.erase-go')); shot('e3');
  adb("shell input text 'BORRAR'"); await wait(1500);
  say('escrito', await near('#erw'), await js("document.querySelector('.erase-go').disabled"), 'botón', await near('.erase-go')); shot('e4');
  back(); await wait(2500); say('atrás: cierra el teclado', await now());
  back(); await wait(2000); say('atrás: cierra la ventana, sin borrar', await now(), await js('S.logs.length')); shot('e5');
  back(); await wait(2000); say('atrás: cierra Ajustes', await now());
};
const corregir = async () => {
  await go(8139, 'corregir');
  say('CORREGIR', await now(), await js("JSON.stringify([window.__sb||[],(document.getElementById('n5body')||{innerText:''}).innerText.slice(0,200)])")); shot('n1');
  await js("(e=>e&&e.scrollIntoView({block:'center'}))(document.querySelector('[data-a=n5Fix]'));1"); await wait(800);
  await tapOn('[data-a=n5Fix]'); await wait(2500); shot('n2');
  await tapOn('#n5f-kcal'); await wait(4500); say('kcal tocado', await state(), await near('#n5f-kcal')); shot('n3');
  adb('shell input keyevent 123 67 67 67 67'); adb("shell input text '950'"); await wait(1200); say('escrito 950', await near('#n5f-kcal'));
  back(); await wait(2500); say('atrás: cierra el teclado', await now());
  await js("document.querySelector('[data-a=n5FixSave]').scrollIntoView({block:'center'});1"); await wait(600);
  await tapOn('[data-a=n5FixSave]'); await wait(4000); say('no vale', await state(), await near('#n5f-kcal'), await near('#n5fixmsg'), await js("document.getElementById('n5fixmsg').innerText")); shot('n4');
  adb('shell input keyevent 123 67 67 67 67'); adb("shell input text '215'"); await wait(1200);
  await accion(); say('«siguiente»:', await foco());
  back(); await wait(2500);
  await js("document.querySelector('[data-a=n5FixSave]').scrollIntoView({block:'center'});1"); await wait(600);
  await tapOn('[data-a=n5FixSave]'); await wait(2500); say('guardado', await now(), await js('JSON.stringify(S.foodLib&&S.foodLib.x)')); shot('n5');
  back(); await wait(2000); say('atrás', await now()); back(); await wait(2000); say('atrás', await now());
};
/* lo que no cuadra, con el valor ya escrito: se toca «Guardar» y se abre el teclado */
const mal = async () => {
  for (const [port, v, n] of [[8141, 'sat.18', 'm1'], [8142, 'salt.101', 'm2'], [8143, 'protein.90', 'm3']]) {
    await go(port, 'mal_' + v);
    await tapOn('[data-a=n5FixSave]'); await wait(4500);
    const id = await js("document.getElementById('n5fixmsg').previousElementSibling.querySelector('input').id");
    say('no vale', v, await state(), await near('#' + id), await near('#n5fixmsg'), await js("document.getElementById('n5fixmsg').innerText")); shot(n);
  }
};
const aviso = async () => {
  await go(8144, 'aviso');
  await tapOn('[data-a=cdSave]'); await wait(1300); shot('l1'); say('aviso', await state(), await near('#cddist'), await near('#tt .toast'), await js("(document.querySelector('#tt .toast')||{innerText:'ya no está'}).innerText"));
};
const chat = async () => {
  await go(8140, 'corto', 1000);
  say('CHAT', await now());
  await tapOn('#app [data-a=openChat]'); await wait(3500); say('página del chat', await now(), await js("(document.getElementById('chat')||{innerText:''}).innerText")); shot('h1');
  await tapOn('.chat-go'); await wait(3500); say('dentro', await now()); shot('h2');
  await tapOn('#tkt'); await wait(4500); say('teclado', await state()); adb("shell input text 'Hola'"); await wait(1200); await tapOn('.talk-send'); await wait(3000); shot('h3');
  back(); await wait(2500); say('atrás: cierra el teclado', await now());
  back(); await wait(2500); say('atrás: vuelve a la página del chat', await now(), await js("(document.getElementById('chat')||{innerText:''}).innerText")); shot('h4');
  back(); await wait(2500); say('atrás: vuelve a Perfil', await now()); shot('h5');
};
export default async () => { for (const f of [mal, aviso]) try { await f(); } catch (e) { say('fallo', f.name, e && e.stack); } };
