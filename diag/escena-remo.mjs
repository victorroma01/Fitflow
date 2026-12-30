import { wait, say, shot, js, open } from './lib.mjs';
/* el remo alto en máquina: su fila en la Librería y su ficha, con el vídeo (lo mide driver.js, «remo») */
const hasta = async (w, s) => { for (let i = 0; i < s; i++) { if (await js('window.__lotes') == w) return i; await wait(1000); } return -1; };
export default async () => {
  await open('http://127.0.0.1:8146/pruebas/index.html?e=remo');
  say('lista', await hasta('lista', 60)); await wait(1200); shot('r1');
  say('ficha', await hasta('ficha', 30)); await wait(900); shot('r9');
  await wait(5500); for (let i = 2; i < 8; i++) { shot('r' + i); await wait(250); }
  say('fin', await hasta('fin', 60)); await wait(1500); shot('r8');
};
