// Lee los datos de Claude Code. TODO aquí es solo lectura: no hay ninguna función que escriba.
import { open, readdir, readFile, stat } from 'node:fs/promises';
import { execFile } from 'node:child_process';
import { homedir } from 'node:os';
import path from 'node:path';
import { eventosDe } from './chat.mjs';

export const DATOS_CLAUDE = process.env.OFICINA_DATOS_CLAUDE ?? path.join(homedir(), '.claude'); // la variable es solo para pruebas
const MINIMO = 512 * 1024;
const MAXIMO = 16 * 1024 * 1024;

export const carpetaProyecto = (cwd) => path.join(DATOS_CLAUDE, 'projects', cwd.replace(/[^A-Za-z0-9]/g, '-'));
export const mismoNombre = (a, b) => String(a ?? '').trim().toLowerCase() === String(b ?? '').trim().toLowerCase();

async function leerFinal(archivo, bytes) {
  const f = await open(archivo, 'r');
  try {
    const { size } = await f.stat();
    const largo = Math.min(size, bytes);
    const b = Buffer.alloc(largo);
    await f.read(b, 0, largo, size - largo);
    const lineas = b.toString('utf8').split('\n');
    if (size > largo) lineas.shift(); // la primera puede venir cortada
    const filas = [];
    for (const l of lineas) {
      if (!l) continue;
      try { filas.push(JSON.parse(l)); } catch { /* línea a medio escribir */ }
    }
    return { filas, completo: size <= largo };
  } finally { await f.close(); }
}

// Una transcripción solo se vuelve a leer si cambió.
const memoria = new Map();
async function conMemoria(clave, archivo, calcular) {
  const s = await stat(archivo);
  const marca = `${s.size}:${s.mtimeMs}`;
  const previo = memoria.get(clave);
  if (previo?.marca === marca) return previo.valor;
  const valor = await calcular(s);
  memoria.set(clave, { marca, valor });
  return valor;
}

const textoDe = (m) => typeof m?.content === 'string' ? m.content
  : (m?.content ?? []).filter((c) => c.type === 'text').map((c) => c.text).join('\n');

/** Mensajes que llegaron de una sesión en la nube. Los de MARCA, CRM o Aura entre ellos no cuentan. */
function deLaNube(o, resultados, avisos) {
  if (o.origin?.kind === 'peer') return /^session_/.test(o.origin.from ?? '');
  return resultados.some((x) => avisos.has(x.tool_use_id)
    && /origin: message from another Claude session[\s\S]*?<cross-session-message from-session="session_/.test(textoDe(x)));
}

export function resumirFilas(filas) {
  const r = { titulo: null, textos: [], ultimaHerramienta: null, pendiente: null, resumen: null, ultimaActividad: null, hayPedido: false, coordinador: null, envios: [] };
  const avisos = new Set(); // lecturas de notificaciones
  const resueltos = new Set();
  let usos = [];
  for (const o of filas) {
    if (o.type === 'custom-title') r.titulo = o.customTitle;
    else if (o.type === 'agent-name' && !r.titulo) r.titulo = o.agentName;
    else if (o.type === 'system' && o.subtype === 'away_summary') r.resumen = { texto: o.content, fecha: o.timestamp };
    else if (o.type === 'user' && !o.isSidechain) {
      const c = Array.isArray(o.message?.content) ? o.message.content : [];
      const resultados = c.filter((x) => x.type === 'tool_result');
      resultados.forEach((x) => { resueltos.add(x.tool_use_id); if (x.is_error) r.envios = r.envios.filter((e) => e.uso !== x.tool_use_id); });
      if (deLaNube(o, resultados, avisos)) r.coordinador = o.timestamp;
      const humano = !resultados.length && !o.isMeta && (!o.origin || o.origin.kind === 'human') && textoDe(o.message).trim();
      if (humano) { r.textos = []; r.resumen = null; r.hayPedido = true; usos = []; r.ultimaHerramienta = null; }
      r.ultimaActividad = o.timestamp ?? r.ultimaActividad;
    } else if (o.type === 'assistant' && !o.isSidechain) {
      const t = textoDe(o.message).trim();
      if (t) r.textos.push({ texto: t, final: o.message.stop_reason === 'end_turn', fecha: o.timestamp });
      for (const c of Array.isArray(o.message?.content) ? o.message.content : []) {
        if (c.type === 'tool_use' && c.name === 'ReadNotifications') avisos.add(c.id);
        if (c.type === 'tool_use' && /(^|__)(SendMessage|send_message)$/.test(c.name)) r.envios.push({ uso: c.id, para: String(c.input?.to ?? c.input?.session_id ?? ''), fecha: o.timestamp });
        if (c.type === 'tool_use') { usos.push(c); r.ultimaHerramienta = { uso: c, fecha: o.timestamp }; }
      }
      r.ultimaActividad = o.timestamp ?? r.ultimaActividad;
    }
  }
  r.pendiente = usos.filter((u) => !resueltos.has(u.id)).at(-1) ?? null;
  return r;
}

const filasPropias = (filas) => filas.map((f) => (f.isSidechain ? { ...f, isSidechain: false } : f));

export function leerTranscripcion(archivo, { subagente = false } = {}) {
  return conMemoria(`t:${archivo}`, archivo, async () => {
    // Se empieza por poco y se amplía si aún no aparece el último pedido o un texto.
    for (let n = subagente ? MINIMO / 2 : MINIMO; ; n *= 4) {
      const { filas, completo } = await leerFinal(archivo, n);
      const r = resumirFilas(subagente ? filasPropias(filas) : filas);
      const basta = subagente ? r.textos.length || r.ultimaHerramienta : r.textos.length && r.hayPedido;
      if (basta || completo || n >= MAXIMO) return r;
    }
  });
}

const hilos = new Map();
/** Lo conversado con un agente. La primera vez lee la parte final; después, solo lo que se agregó. */
export function leerHilo(archivo) {
  const turno = (hilos.get(archivo)?.turno ?? Promise.resolve()).catch(() => {}).then(() => ponerAlDia(archivo));
  hilos.set(archivo, { ...hilos.get(archivo), turno });
  return turno;
}
async function ponerAlDia(archivo) {
  const f = await open(archivo, 'r');
  try {
    const { size } = await f.stat();
    const previo = hilos.get(archivo);
    const sigue = previo?.hasta !== undefined && size >= previo.hasta;
    if (sigue && size === previo.hasta) return previo.eventos;
    const desde = sigue ? previo.hasta : Math.max(0, size - MAXIMO);
    const b = Buffer.alloc(size - desde);
    await f.read(b, 0, b.length, desde);
    const fin = b.lastIndexOf(10) + 1; // la última línea puede estar a medio escribir
    const lineas = b.subarray(0, fin).toString('utf8').split('\n');
    if (!sigue && desde > 0) lineas.shift();
    const filas = [];
    for (const l of lineas) { if (l) try { filas.push(JSON.parse(l)); } catch { /* línea dañada */ } }
    const eventos = [...(sigue ? previo.eventos : []), ...eventosDe(filas)].slice(-600);
    hilos.set(archivo, { ...hilos.get(archivo), hasta: desde + fin, eventos });
    return eventos;
  } finally { await f.close(); }
}

/** Sesiones abiertas ahora. Solo se abren los archivos «número.json»; nunca los «.key». */
export async function sesionesAbiertas() {
  const dir = path.join(DATOS_CLAUDE, 'sessions');
  const lista = [];
  for (const n of await readdir(dir)) {
    if (!/^\d+\.json$/.test(n)) continue;
    try {
      const { pid, sessionId, cwd, name, status, waitingFor, statusUpdatedAt, procStart, hostSessionId, bridgeSessionId } = JSON.parse(await readFile(path.join(dir, n), 'utf8'));
      lista.push({ pid, sessionId, cwd, name, status, waitingFor, statusUpdatedAt, procStart, hostSessionId, bridgeSessionId });
    } catch { /* se estaba escribiendo: se verá en la próxima vuelta */ }
  }
  const vivas = await Promise.all(lista.map(procesoVivo));
  return lista.filter((_, i) => vivas[i]);
}

const inicios = new Map();
async function procesoVivo({ pid, procStart }) {
  if (!Number.isInteger(pid)) return false;
  try { process.kill(pid, 0); } catch (e) { if (e.code !== 'EPERM') return false; } // la señal 0 solo pregunta si existe
  if (!procStart || process.platform !== 'win32') return true;
  // Windows reutiliza los números de proceso: se confirma con la hora de inicio.
  const clave = `${pid}:${procStart}`;
  const previo = inicios.get(clave);
  if (previo && Date.now() - previo.fecha < 5 * 60_000) return previo.vale;
  const real = await new Promise((ok) => execFile('powershell.exe',
    ['-NoProfile', '-NonInteractive', '-Command', `(Get-Process -Id ${pid}).StartTime.ToFileTimeUtc()`],
    { windowsHide: true, timeout: 8000 }, (_, salida) => ok(String(salida ?? '').trim())));
  const vale = !/^\d+$/.test(real) || (BigInt(real) - BigInt(procStart)) / 10_000_000n === 0n;
  inicios.set(clave, { fecha: Date.now(), vale });
  return vale;
}

/** Última transcripción de un agente cuya sesión está cerrada, reconocida por su nombre. */
export async function buscarCerrada(cwd, nombres) {
  const dir = carpetaProyecto(cwd);
  let archivos;
  try { archivos = (await readdir(dir)).filter((n) => n.endsWith('.jsonl')); } catch { return null; }
  const conFecha = await Promise.all(archivos.map(async (n) => ({ id: n.slice(0, -6), ruta: path.join(dir, n), t: (await stat(path.join(dir, n))).mtimeMs })));
  conFecha.sort((a, b) => b.t - a.t);
  for (const a of conFecha) {
    const titulo = await conMemoria(`n:${a.ruta}`, a.ruta, async () => {
      const { filas } = await leerFinal(a.ruta, MINIMO);
      return filas.findLast((o) => o.type === 'custom-title')?.customTitle ?? filas.findLast((o) => o.type === 'agent-name')?.agentName ?? null;
    });
    if (nombres.some((n) => mismoNombre(n, titulo))) return a.id;
  }
  return null;
}

/** Subagentes que una sesión puso a trabajar. */
export async function leerSubagentes(cwd, sessionId) {
  const dir = path.join(carpetaProyecto(cwd), sessionId, 'subagents');
  let archivos;
  try { archivos = (await readdir(dir)).filter((n) => /^agent-.+\.meta\.json$/.test(n)); } catch { return []; }
  const lista = await Promise.all(archivos.map(async (n) => {
    try {
      const rutaMeta = path.join(dir, n);
      const ruta = rutaMeta.replace(/\.meta\.json$/, '.jsonl');
      const [m, sm, st] = await Promise.all([readFile(rutaMeta, 'utf8').then(JSON.parse), stat(rutaMeta), stat(ruta)]);
      return { id: n.slice(6, -10), tipo: m.agentType ?? 'general-purpose', tarea: m.description ?? '', terminado: m.finished === true, metaMs: sm.mtimeMs, ultimoMs: st.mtimeMs, ruta };
    } catch { return null; }
  }));
  return lista.filter(Boolean).sort((a, b) => b.ultimoMs - a.ultimoMs);
}
