// Uso: node servidor/abrir.mjs [empresa | cliente] [--sin-ventana]. «empresa» también enciende los espacios de los clientes.
import { spawn } from 'node:child_process';
import { existsSync, mkdirSync, openSync, readFileSync } from 'node:fs';
import path from 'node:path';
import { DATOS, RAIZ, claveDe, leerFicha, listarClientes, revisarClientes } from './separacion.mjs';

const args = process.argv.slice(2);
const quien = args.find((a) => !a.startsWith('--')) ?? 'empresa';
const { puerto: puertoEmpresa } = JSON.parse(readFileSync(path.join(RAIZ, 'organigrama.json'), 'utf8'));
const fichas = listarClientes();
revisarClientes(fichas, puertoEmpresa);
const puertoDe = (q) => (q === 'empresa' ? puertoEmpresa : leerFicha(q).puerto);

const abierta = async (q) => {
  try {
    const r = await fetch(`http://localhost:${puertoDe(q)}/api/salud`, { headers: { 'x-clave': claveDe(q) }, signal: AbortSignal.timeout(1500) });
    return r.ok && (await r.json()).quien === q;
  } catch { return false; }
};
async function encender(q) {
  if (await abierta(q)) return;
  mkdirSync(DATOS, { recursive: true });
  const registro = openSync(path.join(DATOS, `registro-${q}.txt`), 'w');
  spawn(process.execPath, [path.join(RAIZ, 'servidor', 'index.mjs'), q], { cwd: RAIZ, detached: true, windowsHide: true, stdio: ['ignore', registro, registro] }).unref();
  for (let i = 0; i < 30; i++) { await new Promise((r) => setTimeout(r, 300)); if (await abierta(q)) return; }
  throw new Error(`No se pudo abrir «${q}». Quizá otro programa usa el puerto ${puertoDe(q)}. El detalle está en datos/registro-${q}.txt`);
}
try {
  await Promise.all((quien === 'empresa' ? fichas.map((f) => f.id) : []).map(encender));
  await encender(quien);
} catch (e) { console.error(e.message); process.exit(1); }
const direccion = `http://localhost:${puertoDe(quien)}/`;
console.log(`Oficina abierta en ${direccion}`);
if (!args.includes('--sin-ventana')) {
  // La clave va después de «#»: el navegador no la envía por la red, la guarda y la quita de la dirección.
  // La ventana de Diego también recibe la clave de cada cliente, para entrar desde su sala. El servidor de la empresa nunca la entrega.
  const destino = `${direccion}#clave=${claveDe(quien)}${quien === 'empresa' ? fichas.map((f) => `&clave-${f.id}=${claveDe(f.id)}`).join('') : ''}`;
  const carpetas = [process.env.ProgramFiles, process.env['ProgramFiles(x86)'], process.env.LOCALAPPDATA].filter(Boolean);
  const navegador = [['Google', 'Chrome', 'Application', 'chrome.exe'], ['Microsoft', 'Edge', 'Application', 'msedge.exe']].flatMap((r) => carpetas.map((d) => path.join(d, ...r))).find((f) => existsSync(f));
  const [programa, a] = navegador ? [navegador, [`--app=${destino}`]] : ['explorer.exe', [destino]];
  spawn(programa, a, { detached: true, stdio: 'ignore' }).unref();
}
