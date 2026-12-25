// Arma lo que recibe cada oficina. El filtro ocurre aquí, en el servidor: lo que no corresponde ni se envía.
import { readFile } from 'node:fs/promises';
import path from 'node:path';
import { leerOficina, pasoDe } from './estado.mjs';
import { ordenesDelKanban } from './kanban.mjs';
import { entregarResumen, recibirResumen } from './resumen.mjs';
import { RAIZ, leerFicha, listarClientes, rutaPropia, tarjetaDe } from './separacion.mjs';

const json = async (f) => JSON.parse(await readFile(path.join(RAIZ, f), 'utf8'));

/** Estado de un puesto. Solo los subagentes tienen señal real; lo demás se dice tal cual. */
export function estadoPuesto(puesto, agentes) {
  if (puesto.tipo === 'X') return { estado: 'porcrear' };
  if (puesto.tipo === 'C') return { estado: 'cubierto' };
  if (puesto.tipo === 'P') return { estado: 'sindatos' };
  const usos = agentes.flatMap((a) => a.equipo.filter((g) => g.tipo === puesto.subagente).map((g) => ({ con: a.id, activo: g.activo, ms: g.ultimoMs })))
    .sort((x, y) => y.activo - x.activo || y.ms - x.ms);
  if (!usos.length) return { estado: 'sindatos' };
  return { estado: usos[0].activo ? 'trabajando' : 'libre', con: usos[0].con, ultimoMs: usos[0].ms };
}

function estadoAgente(area, oficina) {
  if (area.agente.clase === 'coordinador') return { estado: 'sindatos' };
  if (area.agente.clase === 'codex') return { estado: oficina.codex.activoCon.length ? 'trabajando' : 'libre' };
  const a = oficina.agentes.find((x) => x.id === area.id);
  if (!a?.encontrada) return { estado: 'sindatos' };
  return { estado: a.estado, enUso: !!a.actividad, pendientes: a.espera?.total ?? 0, ultimaActividad: a.ultimaActividad };
}

const comun = (org) => ({ app: 'oficina-multicliente', refrescoSegundos: 30, tipos: org.tipos, dueno: org.dueno, decide: org.decide });
/** Un cliente solo puede recibir áreas numeradas (1 a 5). B2B, Administración y Legal son internas, aunque su ficha las pida. */
const areasDe = (org, ids) => ids.map((id) => org.areas.find((a) => a.id === id && a.numero)).filter(Boolean);

/** Tareas del cliente: solo las que su ficha nombra, con el paso en que están. El texto de la orden no sale. */
export function tareasDe(md, lista = {}) {
  const partes = md.split(/^## /m);
  return Object.entries(lista).map(([numero, t]) => {
    const parte = partes.find((p) => p.startsWith(`Orden ${numero}:`));
    const estado = parte?.match(/^Estado:\s*(.+)/m)?.[1]?.replace(/[*`]/g, '').split(/\bEstado anterior:/i)[0].trim();
    const paso = estado ? pasoDe(estado) : 'sin datos';
    return { numero: Number(numero), nombre: t.nombre, area: t.area, tipo: t.tipo, paso: paso === 'otro' ? 'sin datos' : paso };
  });
}

/** Espacio de un cliente: solo su ficha, su carpeta y las áreas de los servicios que recibe. */
export function armarEspacio(org, ficha, oficina, md) {
  return {
    ...comun(org), oficina: 'cliente', fecha: oficina.fecha, avisos: oficina.avisos,
    cliente: { id: ficha.id, nombre: ficha.nombre, proyecto: ficha.proyecto, servicios: tarjetaDe(ficha).servicios, responsable: ficha.responsable, logo: !!ficha.logo },
    direccion: { ...org.direccion, nombre: org.direccion.persona, persona: 'Decide y aprueba', funcion: 'Da el sí final a cada entrega. No es un área del proyecto.' },
    visita: oficina.visita?.agente ?? null, consultas: oficina.consultas.map((c) => ({ de: c.de, con: c.con })),
    areas: areasDe(org, ficha.areas).map((area) => ({
      ...area,
      agente: { ...area.agente, ...estadoAgente(area, oficina) },
      puestos: area.puestos.map((q) => ({ ...q, ...estadoPuesto(q, oficina.agentes) })),
    })),
    trabajo: { tareas: tareasDe(md, ficha.tareas), recursos: ficha.recursos ?? [] },
    recorrido: ficha.recorrido ?? null,
  };
}

/** Lo que recibe la sala de un cliente: el proyecto y qué agente lleva cada cosa. La gente y los puestos viven solo en la oficina de la empresa. */
export function soloProyecto({ tipos, dueno, visita, consultas, direccion, areas, ...proyecto }) {
  return { ...proyecto, areas: areas.map((a) => ({ id: a.id, corto: a.corto, color: a.color, agente: { nombre: a.agente.nombre } })) };
}

export async function leerEspacio(id) {
  const ficha = leerFicha(id);
  const org = await json('organigrama.json');
  const oficina = await leerOficina({ carpeta: ficha.carpeta, agentes: ficha.sesiones.map(({ area, ...s }) => ({ id: area, ...s })), carpetasParaVer: [], codex: {}, areas: [] });
  let md = '';
  if (ficha.kanban) try { md = ordenesDelKanban(ficha.kanban); } catch (e) { console.error('kanban', e); oficina.avisos.push('No pude leer el kanban de este cliente.'); }
  else if (ficha.archivoOrdenes) try { md = await readFile(rutaPropia(ficha.archivoOrdenes, ficha.carpeta), 'utf8'); } catch { oficina.avisos.push('No pude leer las órdenes de este cliente.'); }
  const espacio = armarEspacio(org, ficha, oficina, md);
  entregarResumen(espacio, org, ficha); // la oficina de la empresa toma de aquí los estados de la gente
  return soloProyecto(espacio);
}

const ORDEN = ['trabajando', 'esperando', 'libre', 'desconectado', 'sindatos'];
const elMasActivo = (l) => l.filter(Boolean).sort((a, b) => ORDEN.indexOf(a.estado) - ORDEN.indexOf(b.estado))[0] ?? { estado: 'sindatos' };

/** Los nombres salen de la ficha, que se escribe a mano para mostrarse; del cliente solo llegó el número. */
const nombresDe = (fichas, resumenes, area, k) => fichas.flatMap((f, i) => (resumenes[i]?.areas[area]?.[k] ?? []).map((n) => ({ cliente: f.nombre, nombre: String(f.tareas[n].nombre).slice(0, 80) })));

/** Oficina de la empresa: todas las áreas y la cartera. De cada cliente solo conoce su resumen. */
export function armarEmpresa(org, empresa, fichas, resumenes, ahora = Date.now()) {
  const vivos = resumenes.filter(Boolean);
  return {
    ...comun(org), oficina: 'empresa', fecha: ahora, nombre: empresa.nombre, direccion: org.direccion,
    avisos: fichas.filter((f, i) => !resumenes[i]).map((f) => `Sin resumen reciente de ${f.nombre}: sus estados dicen «sin datos».`),
    visita: vivos.map((r) => r.visita).find(Boolean) ?? null, consultas: vivos.flatMap((r) => r.consultas),
    areas: org.areas.map((area) => ({
      ...area,
      agente: area.agente ? { ...area.agente, ...elMasActivo(vivos.map((r) => { const { puestos, enCurso, teEspera, ...a } = r.areas[area.id] ?? {}; return a.estado && a; })), pendientes: vivos.reduce((n, r) => n + (r.areas[area.id]?.pendientes ?? 0), 0), enCurso: nombresDe(fichas, resumenes, area.id, 'enCurso'), teEspera: nombresDe(fichas, resumenes, area.id, 'teEspera') } : null,
      puestos: area.puestos.map((q) => ({ ...q, ...(q.tipo === 'S' ? elMasActivo(vivos.map((r) => r.areas[area.id]?.puestos[q.id])) : estadoPuesto(q, [])) })),
    })),
    cartera: fichas.map((f, i) => ({
      ...tarjetaDe(f), enlace: `http://localhost:${f.puerto}/`,
      resumen: resumenes[i] && { fecha: resumenes[i].fecha, tareas: resumenes[i].tareas, estados: Object.fromEntries(Object.entries(resumenes[i].areas).map(([id, a]) => [id, a.estado])), pendientes: Object.values(resumenes[i].areas).reduce((n, a) => n + a.pendientes, 0), trabajando: Object.entries(resumenes[i].areas).filter(([, a]) => a.estado === 'trabajando').map(([id]) => id) },
      dinero: empresa.dinero.map((d) => ({ nombre: d, valor: null })), // sin datos reales todavía
    })),
    // Un cliente que no esté en ninguna sección va a la primera: nunca desaparece de la oficina.
    secciones: empresa.secciones.map((s, i) => ({ id: s.id, nombre: s.nombre, arco: s.arco, clientes: fichas.map((f) => f.id).filter((id) => s.clientes.includes(id) || (!i && !empresa.secciones.some((x) => x.clientes.includes(id)))) })),
    ejemplos: empresa.ejemplos, comoTrabajamos: empresa.comoTrabajamos,
  };
}

export async function leerEmpresa() {
  const [org, empresa] = await Promise.all([json('organigrama.json'), json('empresa.json')]);
  const fichas = listarClientes();
  return armarEmpresa(org, empresa, fichas, fichas.map((f) => recibirResumen(org, f)));
}
