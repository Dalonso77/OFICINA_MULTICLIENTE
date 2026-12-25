// Buzón de Dalonso. Es lo ÚNICO que la oficina escribe, y solo dentro de OFICINA_NLURIN/buzon.
import { mkdir, readFile, readdir, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { ocultarClaves } from './textos.mjs';

export const LARGO_MAXIMO = 4000;
const ID = /^B\d{8}-\d{6}$/;
const dos = (n) => String(n).padStart(2, '0');
const idDe = (f) => `B${f.getFullYear()}${dos(f.getMonth() + 1)}${dos(f.getDate())}-${dos(f.getHours())}${dos(f.getMinutes())}${dos(f.getSeconds())}`;
const fechaDe = (id) => new Date(+id.slice(1, 5), id.slice(5, 7) - 1, +id.slice(7, 9), +id.slice(10, 12), +id.slice(12, 14), +id.slice(14, 16)).getTime();
const unaLinea = (t) => String(t ?? '').replace(/\s+/g, ' ').trim().slice(0, 300);

/** Un destino por área. La carpeta lleva el nombre de su agente o, si no tiene, el del área. */
export function destinosDe(cfg) {
  return (cfg.areas ?? []).map((x) => {
    const a = cfg.agentes.find((y) => y.id === x.agente);
    return { id: a?.id ?? x.id, nombre: a?.nombre ?? x.coordinador?.nombre ?? x.corto, area: x.nombre, color: x.color, conLector: !!a };
  });
}

export class MensajeInvalido extends Error {}

export async function guardarMensaje(raiz, destinos, { para, texto, sobre }, ahora = new Date()) {
  const destino = destinos.find((d) => d.id === para);
  if (!destino) throw new MensajeInvalido('Elige a quién va el mensaje.');
  const cuerpo = typeof texto === 'string' ? texto.trim() : '';
  if (!cuerpo) throw new MensajeInvalido('Escribe un mensaje.');
  if (cuerpo.length > LARGO_MAXIMO) throw new MensajeInvalido(`El mensaje es muy largo (máximo ${LARGO_MAXIMO} letras).`);
  if (ocultarClaves(cuerpo) !== cuerpo) throw new MensajeInvalido('Parece que hay una clave o contraseña. No lo guardé: quítala y vuelve a enviarlo.');
  const dir = path.join(raiz, destino.id);
  await mkdir(dir, { recursive: true });
  for (let i = 0; i < 60; i++) {
    const f = new Date(ahora.getTime() + i * 1000);
    const id = idDe(f);
    const md = `# Mensaje de Dalonso ${id}\nPara: ${destino.nombre} (${destino.area})\nFecha: ${dos(f.getDate())}/${dos(f.getMonth() + 1)}/${f.getFullYear()} ${dos(f.getHours())}:${dos(f.getMinutes())}\n${unaLinea(sobre) ? `Responde a: ${unaLinea(sobre)}\n` : ''}\n${cuerpo}\n`;
    try { await writeFile(path.join(dir, `${id}.md`), md, { flag: 'wx' }); return { id, para: destino.id }; } // «wx»: nunca pisa un mensaje anterior
    catch (e) { if (e.code !== 'EEXIST') throw e; }
  }
  throw new MensajeInvalido('Demasiados mensajes seguidos. Espera un momento.');
}

export async function leerBuzon(raiz, destinos, limite = 100) {
  const lista = [];
  for (const d of destinos) {
    let nombres;
    try { nombres = await readdir(path.join(raiz, d.id)); } catch { continue; }
    for (const n of nombres) {
      const id = n.replace(/\.md$/, '');
      if (!ID.test(id) || n === id) continue;
      const t = await readFile(path.join(raiz, d.id, n), 'utf8').catch(() => null);
      if (t === null) continue;
      const corte = t.search(/\r?\n\r?\n/);
      lista.push({ id, para: d.id, fecha: fechaDe(id), sobre: t.slice(0, corte).match(/^Responde a: (.+)$/m)?.[1].trim() ?? null, texto: ocultarClaves(t.slice(corte).trim()) });
    }
  }
  return lista.sort((a, b) => b.id.localeCompare(a.id)).slice(0, limite);
}

/** Recuerda qué mensajes ya mencionó cada agente, aunque su conversación siga creciendo. */
export async function marcarAtendidos(archivo, mensajes, agentes) {
  let guardados = {};
  try { guardados = JSON.parse(await readFile(archivo, 'utf8')); } catch { /* aún no existe */ }
  let cambio = false;
  for (const m of mensajes) {
    if (!guardados[m.id] && agentes.find((a) => a.id === m.para)?.buzonVisto?.includes(m.id)) { guardados[m.id] = Date.now(); cambio = true; }
    m.atendido = !!guardados[m.id];
  }
  if (cambio) await writeFile(archivo, JSON.stringify(guardados, null, 1));
  return mensajes;
}
