import { wait, adb, say, shot, js, open, findTop, tapOn, state } from './lib.mjs';
/* los productos por revisar y el formulario de los valores, con toques y teclado de verdad: la administración y un usuario */
const near = s => js(`(e=>{if(!e)return null;const b=e.getBoundingClientRect(),v=visualViewport;return JSON.stringify([Math.round(b.top-v.offsetTop),Math.round(b.bottom-v.offsetTop),'de',Math.round(v.height),e.value,document.activeElement===e])})(document.querySelector(${JSON.stringify(s)}))`);
const now = () => js("JSON.stringify(['pestaña '+S.tab,(p=>p?(p.querySelector('h1,h2,h3')||{innerText:'?'}).innerText:'sin página')(document.querySelector('#sh .sheet')),document.querySelector('#dg').innerText.slice(0,60),(document.querySelector('#tt .toast')||{innerText:''}).innerText,Math.round(visualViewport.height)])");
const back = () => adb('shell input keyevent 4');
const go = async (port, e, y = 1500) => { await open(`http://127.0.0.1:${port}/pruebas/index.html?e=${e}`); await wait(11000); const t = await findTop(y); await js(`window.__top=${t};1`); };
const borra = () => adb('shell input keyevent 123 67 67 67 67 67');
export default async () => {
  await go(8147, 'fv', 2000); say('LISTA', await now()); shot('v1');
  await tapOn('[data-a=fvOpen]'); await wait(2500); say('producto', await now(), await near('#fvone')); shot('v2');
  await tapOn('[data-a=fvWho][data-i="1"]'); await wait(1500); say('la otra propuesta', await near('#n5f-kcal'));
  await tapOn('#n5f-kcal'); await wait(4500); say('campo tocado', await state(), await near('#n5f-kcal')); shot('v3');
  borra(); adb("shell input text '690'"); await wait(1200); say('escrito', await near('#n5f-kcal'));
  back(); await wait(2500); say('atrás: cierra el teclado', await now());
  await js("document.querySelector('[data-a=fvSave]').scrollIntoView({block:'center'});1"); await wait(700);
  await tapOn('[data-a=fvSave]'); await wait(4500); say('no vale', await state(), 'cabecera', await near('#sh .cr-top'), 'campo', await near('#n5f-kcal'), 'aviso', await near('#n5fixmsg'), await js("document.getElementById('n5fixmsg').innerText")); shot('v4');
  borra(); adb("shell input text '215'"); await wait(1200); back(); await wait(2500);
  await js("document.querySelector('[data-a=fvSave]').scrollIntoView({block:'center'});1"); await wait(700);
  await tapOn('[data-a=fvSave]'); await wait(1800); say('pregunta', await now()); shot('v5');
  await tapOn('#dg button.primary'); await wait(1800); say('verificado', await now()); shot('v6');
  await tapOn('[data-a=fvOpen]'); await wait(2000); say('el siguiente', await now());
  await js("document.querySelector('[data-a=fvNo]').scrollIntoView({block:'center'});1"); await wait(600);
  await js("window.__log=[];document.addEventListener('scroll',e=>{const p=e.target;if(p.scrollTop!=null)__log.push([Math.round(performance.now()),Math.round(p.scrollTop),p.scrollHeight-p.clientHeight,Math.round(visualViewport.height)])},true);const f0=A.fvNo;A.fvNo=(...a)=>{f0(...a);const t=document.getElementById('fvwhy');__log.push(['tras fvNo',Math.round(performance.now()),Math.round(t.getBoundingClientRect().top),innerHeight,document.querySelector('.fv-room').offsetHeight])};1");
  await tapOn('[data-a=fvNo]'); await wait(4500); say('desplazamientos', await js('JSON.stringify(__log)')); say('rechazar: el campo', await state(), await near('#fvwhy'), 'botón', await near('[data-a=fvRefuse]')); shot('v7');
  adb("shell input text 'No%sse%slee%sla%setiqueta'"); await wait(1200); say('escrito', await near('#fvwhy'), 'botón', await near('[data-a=fvRefuse]')); back(); await wait(2500);
  await js("document.querySelector('[data-a=fvRefuse]').scrollIntoView({block:'center'});1"); await wait(600); say('sin teclado', await near('[data-a=fvRefuse]')); shot('v9');
  await tapOn('[data-a=fvRefuse]'); await wait(1800); say('rechazado', await now()); shot('v8');
  back(); await wait(2000); say('atrás', await now()); back(); await wait(2000); say('atrás', await now());
  /* un usuario: la referencia, lo que hay que mirar dos veces y lo que no puede ser */
  await go(8148, 'corregir'); await js("(e=>e&&e.scrollIntoView({block:'center'}))(document.querySelector('[data-a=n5Fix]'));1"); await wait(800);
  await tapOn('[data-a=n5Fix]'); await wait(2500); say('FORMULARIO', await near('#lfunit')); shot('u1');
  await js("(e=>{e.value='190';e.dispatchEvent(new Event('input',{bubbles:true}))})(document.getElementById('n5f-kcal'));document.querySelector('[data-a=n5FixSave]').scrollIntoView({block:'center'});1"); await wait(700);
  await tapOn('[data-a=n5FixSave]'); await wait(1800); say('falta la referencia', await near('#lfunit'), await near('#lfask')); shot('u2');
  await tapOn('[data-a=labelUnit][data-v=g]'); await wait(600);
  await js("document.querySelector('[data-a=n5FixSave]').scrollIntoView({block:'center'});1"); await wait(600);
  await tapOn('[data-a=n5FixSave]'); await wait(1800); say('se pregunta', await now()); shot('u3');
  back(); await wait(1500); say('atrás: cierra la pregunta', await now());
  await tapOn('[data-a=n5FixSave]'); await wait(1800); await tapOn('#dg button.primary'); await wait(2000); say('guardado', await now(), await js("(e=>e?e.innerText:'')(document.querySelector('#n5vals .n5-legend'))")); shot('u4');
  for (const [port, v, n] of [[8149, 'sat.18', 'u5'], [8150, 'kcal.690', 'u6']]) {
    await go(port, 'mal_' + v); await tapOn('[data-a=n5FixSave]'); await wait(4500);
    const id = await js("document.getElementById('n5fixmsg').previousElementSibling.querySelector('input').id");
    say('no vale', v, await state(), await near('#' + id), await near('#n5fixmsg'), await js("document.getElementById('n5fixmsg').innerText")); shot(n);
  }
};
