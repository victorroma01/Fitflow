import { wait, adb, say, shot, js, open, findTop, tapOn, state } from './lib.mjs';
/* las animaciones de los lotes 11 a 20: el guion de la página (driver.js, «lotes») abre las 100, las repite, cambia deprisa y mide; aquí, el arranque en
   frío, con y sin lo guardado, y el entreno y la librería con toques de verdad y «Atrás» */
const back = () => adb('shell input keyevent 4');
const now = () => js("JSON.stringify(['pestaña '+S.tab,'entreno '+!!W,'hoja '+!!document.querySelector('#sh .sheet'),'vídeos '+document.querySelectorAll('video').length,document.visibilityState])");
const video = () => js("(v=>JSON.stringify(v?[Math.round(v.currentTime*100)/100,v.paused,v.videoWidth,v.duration]:'sin vídeo'))(document.querySelector('#sh .anim-stage.on video'))");
const hasta = async (w, s) => { for (let i = 0; i < s; i++) { if (await js('window.__lotes') == w) return i; await wait(1000); } return -1; };
const URL1 = 'http://127.0.0.1:8145/pruebas/index.html?e=';
export default async () => {
  await open(URL1 + 'lotes'); await hasta('primero', 40); shot('o1'); say('el primero', await video());
  say('todo, en segundos', await hasta('fin', 700)); await wait(1500);
  await findTop(1900); say('día', await now()); shot('o2');
  /* el entreno, con toques */
  await js('A.startWorkout();1'); await wait(3000); shot('o3'); say('entreno', await now());
  for (let k = 0; k < 3; k++) {
    await tapOn('#app [data-a=exerciseHowTo]'); await wait(2200); if (!k) shot('o4'); say('tocado', k, await video(), await now());
    back(); await wait(1300); say('atrás', k, await now());
  }
  shot('o5');
  /* la librería: la lista de Hombros, deslizando */
  await js("A.openLibrary();A.libraryGroup(0,{dataset:{v:'Hombros'}});1"); await wait(2000);
  adb('shell dumpsys gfxinfo com.android.chrome reset > /dev/null');
  for (let k = 0; k < 8; k++) { adb(`shell input swipe 540 1700 540 ${k < 4 ? 500 : 2100} 260`); await wait(500); }
  say('librería', await js("(i=>JSON.stringify(['miniaturas',i.length,'cargadas',i.filter(x=>x.complete&&x.naturalWidth).length]))([...document.querySelectorAll('#sh img.anim-mini,#app img.anim-mini')])")); shot('o6');
  say(adb("shell dumpsys gfxinfo com.android.chrome | grep -E 'Total frames|Janky|50th|90th|95th'").replace(/\s+/g, ' '));
  /* arranque en frío: Chrome cerrado del todo; el primero sale de lo guardado */
  adb('shell am force-stop com.android.chrome'); await wait(4000);
  await open(URL1 + 'lotes_otra'); say('en frío, con lo guardado', await hasta('primero', 40), await video()); await hasta('fin', 40); shot('o7');
  say('memoria', adb("shell dumpsys meminfo com.android.chrome | grep -E 'TOTAL PSS|TOTAL:'").replace(/\s+/g, ' '), await state());
};
