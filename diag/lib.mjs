// toques de verdad (adb) y preguntas a la página (CDP)
import { execSync, spawn } from 'node:child_process';
const wait = ms => new Promise(r => setTimeout(r, ms));
const sh = (c, o) => { try { return execSync(c, { encoding: 'utf8', timeout: 60000, ...o }); } catch (e) { console.log('SFA fallo', c.slice(0, 120), String(e.message).slice(0, 160)); return ''; } };
const adb = (c, o) => sh('adb ' + c, o);
const say = (...a) => console.log('SFA', ...a);
const shot = n => sh(`adb exec-out screencap -p > /tmp/cap/${n}.png`);
let ws, id = 0; const wait4 = new Map();
const connect = async part => {
  sh('adb forward tcp:9222 localabstract:chrome_devtools_remote');
  for (let i = 0; i < 60; i++) {
    try {
      const L = await (await fetch('http://127.0.0.1:9222/json')).json();
      const t = L.find(x => x.type == 'page' && x.url.startsWith(part));
      if (t) {
        ws = new WebSocket(t.webSocketDebuggerUrl);
        await new Promise((ok, no) => { ws.onopen = ok; ws.onerror = no; });
        ws.onmessage = m => { const d = JSON.parse(m.data); const f = wait4.get(d.id); if (f) { wait4.delete(d.id); f(d); } };
        return true;
      }
    } catch (e) { /* aún no */ }
    await wait(1000);
  }
  say('sin página', part); return false;
};
const cdp = (method, params = {}) => new Promise(ok => { const n = ++id; wait4.set(n, ok); ws.send(JSON.stringify({ id: n, method, params })); setTimeout(() => { if (wait4.delete(n)) ok({ error: 'tarda' }); }, 20000); });
const js = async e => { const r = await cdp('Runtime.evaluate', { expression: e, awaitPromise: true, returnByValue: true }); return r.result && r.result.result ? r.result.result.value : r; };
const open = async url => { adb(`shell am start -n com.android.chrome/com.google.android.apps.chrome.Main -a android.intent.action.VIEW -d '${url}'`); return connect(url.split('?')[0]); };
// dónde empieza la página en la pantalla (px): se toca un punto y se mira qué coordenada le llega
let top = 0; const dpr = 3;
const findTop = async (y = 1500) => {
  await js("window.__cal=null;addEventListener('pointerdown',e=>{window.__cal=e.clientY},{once:true,capture:true});1");
  adb(`shell input tap 1070 ${y}`); await wait(1200);
  const c = await js('window.__cal'); if (typeof c == 'number') top = Math.round(y - c * dpr); say('la página empieza en', top, 'px', JSON.stringify(c)); return top;
};
const tap = (x, y) => adb(`shell input tap ${Math.round(x * dpr)} ${Math.round(top + y * dpr)}`);
const rect = s => js(`(e=>{if(!e)return null;const r=e.getBoundingClientRect();return [r.left,r.top,r.right,r.bottom].map(Math.round)})(document.querySelector(${JSON.stringify(s)}))`);
const tapOn = async s => { const r = await rect(s), up = await js('Math.round(visualViewport.offsetTop)'); say('toco', s, JSON.stringify(r), 'corrida', up); if (r) tap((r[0] + r[2]) / 2, (r[1] + r[3]) / 2 - up); return r; };
const film = n => { const p = spawn('adb', ['shell', 'screenrecord', '--bit-rate', '6000000', '--time-limit', '100', `/sdcard/${n}.mp4`]); return async () => { adb('shell pkill -INT screenrecord'); await wait(2500); p.kill(); adb(`pull /sdcard/${n}.mp4 /tmp/cap/${n}.mp4`); sh(`cd /tmp/cap && ffmpeg -loglevel error -y -i ${n}.mp4 -vf scale=540:-2 -c:v libx264 -crf 26 -preset veryfast x.mp4 && mv x.mp4 ${n}.mp4`); }; };
const state = () => js(`(()=>{const v=visualViewport,r=s=>{const e=document.querySelector(s);if(!e)return null;const b=e.getBoundingClientRect();return[Math.round(b.top),Math.round(b.bottom)]};return JSON.stringify({vv:[Math.round(v.height),Math.round(v.offsetTop)],vk:(k=>k?[k.overlaysContent?1:0,Math.round(k.boundingRect.y),Math.round(k.boundingRect.height)]:null)(navigator.virtualKeyboard),inner:innerHeight,y:Math.round(scrollY),pill:r('.talk-pill'),fila:r('#sh .cr-top'),foco:document.activeElement&&document.activeElement.id,seg:getComputedStyle(document.documentElement).getPropertyValue('--x')||''})})()`);
export { wait, sh, adb, say, shot, js, open, findTop, tap, rect, tapOn, film, state, cdp };
