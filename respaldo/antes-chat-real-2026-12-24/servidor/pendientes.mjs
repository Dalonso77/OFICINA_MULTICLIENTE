// Los pendientes de cada jefe: sus preguntas una por una, las opciones que da y el material que mostró. Solo lectura, sin IA.
import { createHash } from 'node:crypto';
import { realpath, stat } from 'node:fs/promises';
import path from 'node:path';
import { limpiar, ocultarClaves } from './textos.mjs';
import { textoDeChat } from './chat.mjs';

export const TIPOS = {
  '.jpg': ['foto', 'image/jpeg'], '.jpeg': ['foto', 'image/jpeg'], '.png': ['foto', 'image/png'], '.webp': ['foto', 'image/webp'], '.gif': ['foto', 'image/gif'],
  '.mp4': ['video', 'video/mp4'], '.webm': ['video', 'video/webm'], '.mov': ['video', 'video/quicktime'],
  '.mp3': ['audio', 'audio/mpeg'], '.wav': ['audio', 'audio/wav'], '.m4a': ['audio', 'audio/mp4'],
  '.pdf': ['pdf', 'application/pdf'], '.md': ['texto', 'text/plain'], '.txt': ['texto', 'text/plain'],
};
const PROHIBIDO = /(^|[\\/])(\.env[^\\/]*|respaldos|\.git|\.ssh|node_modules|[^\\/]*\.key)([\\/]|$)/i;
const huella = (t) => createHash('sha1').update(t).digest('hex').slice(0, 14);
const sinComillas = (t) => t.replace(/«[^»]*»|"[^"]*"|“[^”]*”/g, (m) => '_'.repeat(m.length));

const OPCION = /^\s*(?:[-*•]\s+)?\**\s*(?:Opci[oó]n\s+)?([A-H])\s*[):.]\s*\**\s*(?=\S)/;
const NUMERADA = /^\s*(\d+)[.)]\s+/;

/** Frase con la que se reconoce una pregunta cuando Dalonso la responde. */
export const claveDe = (t) => { const l = t.replace(/\s+/g, ' ').trim(); return l.length > 200 ? `${l.slice(0, 199)}…` : l; };

/** Saca de un mensaje cada pregunta para Dalonso, con sus opciones si las tiene. */
export function preguntasDelMensaje(texto) {
  const lineas = ocultarClaves(texto).replace(/```[\s\S]*?```/g, '').split('\n');
  const items = [];
  let tema = null;
  let previa = null; // última línea que no es opción
  let grupo = null; // opciones que se están juntando
  const cerrar = () => {
    const sueltas = grupo?.opciones.filter((o) => /¿[^¿]+\?/.test(sinComillas(o.texto))) ?? [];
    // «A. ¿…?  B. ¿…?» son preguntas distintas rotuladas con letras, no opciones para escoger.
    if (sueltas.length && sueltas.length === grupo.opciones.length) {
      for (const o of sueltas) {
        const t = `${o.letra}. ${[o.titulo, o.texto].filter(Boolean).join(' ')}`;
        const fin = sinComillas(t).lastIndexOf('?') + 1;
        items.push({ pregunta: t.slice(0, fin), detalle: t.slice(fin).replace(/^[\s.]+/, '') || null, tema: grupo.titulo?.replace(/:\s*$/, '') ?? null, opciones: null });
      }
    } else if (grupo?.opciones.length > 1) items.push({ pregunta: grupo.titulo ?? '¿Qué opción eliges?', detalle: null, tema: null, opciones: grupo.opciones });
    grupo = null;
  };
  for (const linea of lineas) {
    if (!linea.trim() || linea.trim().startsWith('|')) continue;
    const o = linea.match(OPCION);
    const letra = o && String.fromCharCode(65 + (grupo?.opciones.length ?? 0));
    if (o && o[1] === letra) {
      grupo ??= { titulo: previa, opciones: [] };
      const resto = linea.slice(o[0].length);
      const titulo = resto.match(/^([^*]+)\*\*\s*/); // lo que va en negrita es el nombre de la opción
      grupo.opciones.push({ letra, titulo: titulo ? limpiar(titulo[1]) : null, texto: limpiar(titulo ? resto.slice(titulo[0].length) : resto), crudo: linea });
      continue;
    }
    if (grupo && /^\s{2,}\S/.test(linea)) { const u = grupo.opciones.at(-1); u.texto = `${u.texto} ${limpiar(linea)}`.trim(); u.crudo += linea; continue; }
    cerrar();
    const numerada = NUMERADA.test(linea);
    const plano = limpiar(linea);
    const guia = sinComillas(plano);
    const pregunta = /¿[^¿]+\?/.test(guia);
    if (!pregunta) {
      if (!numerada) { tema = /:\s*$/.test(plano) ? plano.replace(/:\s*$/, '') : null; previa = plano; }
      continue;
    }
    if (!numerada) tema = null;
    // «¿Qué método eliges (A, B o C)?» repite una decisión que ya se muestra con sus opciones.
    if (/\bA\b.{0,6}\bB\b/.test(guia) && items.some((i) => i.opciones)) continue;
    const fin = guia.lastIndexOf('?') + 1;
    const entre = [...plano.matchAll(/«([^»]+)»(?=[^«¿?]{0,60}\bo «)|\bo «([^»]+)»/g)].map((m) => m[1] ?? m[2]);
    items.push({
      pregunta: plano.slice(0, fin), detalle: plano.slice(fin).replace(/^[\s.]+/, '') || null, tema,
      opciones: entre.length > 1 ? entre.map((x, i) => ({ letra: String.fromCharCode(65 + i), titulo: `«${x}»`, texto: '', crudo: '' })) : null,
    });
  }
  cerrar();
  return items.map((i) => ({ ...i, clave: claveDe(i.pregunta), id: huella(claveDe(i.pregunta)) }));
}

const COMUNES = new Set(['dime', 'para', 'como', 'esta', 'este', 'esto', 'pero', 'sobre', 'espero', 'quieres', 'puede', 'puedes']);
const palabras = (i) => new Set((`${i.tema ?? ''} ${i.pregunta} ${i.detalle ?? ''}`.toLowerCase().match(/[\p{L}\d]{4,}/gu) ?? []).filter((x) => !COMUNES.has(x)));
export function sonLaMisma(a, b) {
  const [x, y] = [palabras(a), palabras(b)];
  const comunes = [...x].filter((w) => y.has(w)).length;
  const menor = Math.min(x.size, y.size);
  return comunes / (x.size + y.size - comunes || 1) > 0.55 || (menor >= 6 && comunes / menor >= 0.45);
}

const ENCABEZADO = 'Respuestas de Dalonso a tus pendientes:';
/** Lee las respuestas que Dalonso ya pegó en la sesión (las escribe el panel con este formato). */
export function respuestasDe(texto) {
  const t = texto.replace(/\r/g, '').replace(/<system-reminder>[\s\S]*?<\/system-reminder>/g, '');
  const i = t.indexOf(ENCABEZADO);
  if (i < 0) return [];
  return t.slice(i + ENCABEZADO.length).split(/\n+(?=\d+\. Pregunta: )/).flatMap((p) => {
    const m = p.match(/^\s*\d+\. Pregunta: (.*)\n\s*Respuesta: ([\s\S]*)$/);
    return m ? [{ pregunta: ocultarClaves(m[1]).trim(), respuesta: ocultarClaves(m[2]).trim() }] : [];
  });
}

const NOMBRADO = /`([^`\n]+\.[a-z0-9]{2,4})`|([A-Za-z]:[\\/][^\n`"«»|<>*?]+?\.[a-z0-9]{2,4})\b/gi;
const LOCAL = /https?:\/\/(?:127\.0\.0\.1|localhost):\d+[^\s)\]»`*]*/g;

/** Archivos que el agente envió o nombró en un mensaje. Todavía no comprueba si existen. */
function rutasDe(texto, entregas, cwd) {
  const enviados = entregas.flatMap((e) => e.archivos.map((a) => ({ ruta: path.resolve(cwd, a), nota: e.nota })));
  const carpetas = [...new Set(enviados.map((x) => path.dirname(x.ruta)))];
  const nombrados = [...texto.matchAll(NOMBRADO)].map((m) => m[1] ?? m[2]).flatMap((n) => {
    if (path.isAbsolute(n)) return [{ ruta: path.resolve(n) }];
    const sueltas = carpetas.map((c) => ({ ruta: path.resolve(c, n) }));
    return /[\\/]/.test(n) ? [{ ruta: path.resolve(cwd, n) }, ...sueltas] : sueltas;
  });
  const vistos = new Set();
  return [...enviados, ...nombrados].filter((x) => TIPOS[path.extname(x.ruta).toLowerCase()] && !vistos.has(x.ruta.toLowerCase()) && vistos.add(x.ruta.toLowerCase()));
}

/** Solo se puede ver lo que está dentro de las carpetas permitidas y no es una clave ni un respaldo. */
async function comprobar({ ruta, nota }, permitidas) {
  try {
    const real = await realpath(ruta);
    const dentro = permitidas.some((c) => { const r = path.relative(path.resolve(c), real); return r && !r.startsWith('..') && !path.isAbsolute(r); });
    if (!dentro || PROHIBIDO.test(real)) return null;
    const s = await stat(real);
    if (!s.isFile()) return null;
    const ext = path.extname(real).toLowerCase();
    if (!TIPOS[ext]) return null;
    return { id: huella(real.toLowerCase()), nombre: path.basename(real), tipo: TIPOS[ext][0], nota: nota ?? null, bytes: s.size, real };
  } catch { return null; }
}

const deOpcion = (nombre) => nombre.match(/(?:opci[oó]n|modelo|versi[oó]n|propuesta|alternativa)[ _-]?([A-H])(?![a-z])/i)?.[1]?.toUpperCase();

/** Arma los pendientes de un jefe con los hechos de su conversación. */
export async function armarPendientes(eventos, { cwd, permitidas = [] }) {
  const finales = [];
  let entregas = [];
  const recibidas = [];
  for (const e of eventos) {
    if (e.archivos) { entregas.push(e); continue; }
    if (e.de === 'dalonso') { const r = respuestasDe(e.texto); if (r.length) recibidas.push({ fecha: e.fecha, pares: r }); continue; }
    if (!e.final) continue;
    finales.push({ ...e, entregas });
    entregas = [];
  }
  const grupos = [];
  for (const m of finales.toReversed()) {
    if (grupos.length === 3) break;
    let preguntas = preguntasDelMensaje(m.texto);
    if (!preguntas.length) continue;
    if (grupos.length && m.fecha < grupos[0].fecha - 24 * 3_600_000) break;
    const rutas = rutasDe(m.texto, m.entregas, cwd);
    const material = (await Promise.all(rutas.map((r) => comprobar(r, permitidas)))).filter(Boolean);
    const enlaces = [...new Set(m.texto.match(LOCAL) ?? [])];
    preguntas = preguntas.filter((q) => {
      const g = grupos.find((x) => x.preguntas.some((y) => sonLaMisma(q, y)));
      // Una pregunta repetida se muestra una vez; si la última versión vino sin material, hereda el de antes.
      if (g && !g.material.length && !g.enlaces.length) Object.assign(g, { material, enlaces, materialDeAntes: true });
      return !g;
    });
    if (!preguntas.length) continue;
    for (const q of preguntas) {
      const r = recibidas.findLast((x) => x.fecha >= m.fecha && x.pares.some((p) => p.pregunta === q.clave));
      if (r) q.recibida = { fecha: r.fecha, respuesta: r.pares.find((p) => p.pregunta === q.clave).respuesta };
      for (const o of q.opciones ?? []) o.material = material.filter((f) => o.crudo.includes(f.nombre) || (q.opciones.length > 1 && deOpcion(f.nombre) === o.letra)).map((f) => f.id);
      for (const o of q.opciones ?? []) delete o.crudo;
    }
    grupos.push({ fecha: m.fecha, texto: textoDeChat(m.texto), preguntas, material, enlaces, escribioDespues: eventos.some((e) => e.de === 'dalonso' && e.fecha > m.fecha && !respuestasDe(e.texto).length) });
  }
  const ultima = recibidas.at(-1) ?? null;
  const despues = ultima && eventos.findLast((e) => e.de === 'agente' && e.fecha > ultima.fecha);
  return { grupos, ultima: ultima && { ...ultima, despues: despues ? { texto: textoDeChat(despues.texto), final: despues.final, fecha: despues.fecha } : null } };
}

/** Quita las rutas del disco antes de mandarlo a la pantalla. */
export const sinRutas = (p) => ({ ...p, grupos: p.grupos.map((g) => ({ ...g, material: g.material.map(({ real, ...f }) => f) })) });
