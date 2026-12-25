// Lo único que un cliente entrega a la empresa: estados, cantidades y horas. Sin textos.
// La empresa vuelve a revisar cada campo al leerlo: lo que no está en esta lista se descarta.
import { mkdirSync, readFileSync, renameSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { DATOS } from './separacion.mjs';

const ESTADOS = ['trabajando', 'esperando', 'libre', 'desconectado', 'sindatos', 'porcrear', 'cubierto'];
export const PASOS = ['te espera', 'en curso', 'pendiente', 'en espera', 'listo', 'sin datos'];
const VENCE = 3 * 60_000;
const numero = (n) => (Number.isFinite(n) && n >= 0 ? n : 0);
const hora = (n) => (Number.isFinite(n) && n > 0 ? n : null);
const estado = (e) => (ESTADOS.includes(e) ? e : 'sindatos');

/** Deja pasar solo los campos permitidos, y solo de las áreas y puestos que existen en la empresa. */
export function limpiarResumen(r, org, ficha) {
  if (r?.cliente !== ficha.id) return null;
  const areas = {};
  for (const area of org.areas.filter((a) => ficha.areas.includes(a.id))) {
    const x = r.areas?.[area.id] ?? {};
    areas[area.id] = {
      estado: estado(x.estado), enUso: x.enUso === true, pendientes: numero(x.pendientes), ultimaActividad: hora(x.ultimaActividad),
      puestos: Object.fromEntries(area.puestos.map((q) => { const y = x.puestos?.[q.id] ?? {}; return [q.id, { estado: estado(y.estado), con: ficha.areas.includes(y.con) ? y.con : null, ultimoMs: hora(y.ultimoMs) }]; })),
    };
  }
  const area = (id) => (ficha.areas.includes(id) ? id : null);
  return {
    cliente: ficha.id, fecha: hora(r.fecha), areas, tareas: Object.fromEntries(PASOS.map((p) => [p, numero(r.tareas?.[p])])),
    visita: area(r.visita), consultas: (Array.isArray(r.consultas) ? r.consultas : []).slice(0, 10).map((c) => ({ de: area(c?.de), con: area(c?.con) })).filter((c) => c.de && c.con),
  };
}

const archivo = (id) => path.join(DATOS, 'resumenes', `${id}.json`);
export function entregarResumen(espacio, org, ficha) {
  const r = limpiarResumen({
    cliente: ficha.id, fecha: espacio.fecha, visita: espacio.visita, consultas: espacio.consultas,
    areas: Object.fromEntries(espacio.areas.map((a) => [a.id, { ...a.agente, puestos: Object.fromEntries(a.puestos.map((q) => [q.id, q])) }])),
    tareas: Object.fromEntries(PASOS.map((p) => [p, espacio.trabajo.tareas.filter((t) => t.paso === p).length])),
  }, org, ficha);
  const f = archivo(ficha.id);
  mkdirSync(path.dirname(f), { recursive: true });
  writeFileSync(`${f}.nuevo`, JSON.stringify(r));
  renameSync(`${f}.nuevo`, f);
}

/** null si no hay resumen, está dañado o es viejo: la oficina dirá «sin datos». */
export function recibirResumen(org, ficha, ahora = Date.now()) {
  try {
    const r = limpiarResumen(JSON.parse(readFileSync(archivo(ficha.id), 'utf8')), org, ficha);
    return r?.fecha && ahora - r.fecha < VENCE && r.fecha - ahora < VENCE ? r : null;
  } catch { return null; }
}
