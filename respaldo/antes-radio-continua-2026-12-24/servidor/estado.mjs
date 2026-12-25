// Junta las lecturas y decide el estado de cada personaje.
import { readFile } from 'node:fs/promises';
import * as L from './lector.mjs';
import { dentroDeVerdad } from './separacion.mjs';
import { enlaceDe, mensajesDe } from './chat.mjs';
import { armarPendientes, sinRutas } from './pendientes.mjs';
import { buscarEspera, describirHerramienta, esTrabajoSeguro, limpiar, ocultarClaves, primeraFrase, recortar, tipoTrabajoSeguro, usaCodex } from './textos.mjs';

const MIN = 60_000;

/** Decide el estado con datos ya leídos. No toca el disco, así se puede probar. */
export function decidirEstado({ sesion, trans, activos = [] }) {
  const textos = trans?.textos ?? [];
  const ultimo = textos.at(-1)?.texto ?? '';
  const haciendo = describirHerramienta(trans?.ultimaHerramienta?.uso);
  const resumen = trans?.resumen ? recortar(limpiar(trans.resumen.texto).replace(/\s*\(turn off recaps.*?\)\s*$/i, ''), 320) : null;
  const contexto = resumen ?? (ultimo ? primeraFrase(ultimo, 240) : null);
  const esperaTexto = () => {
    for (const t of [...textos].reverse()) {
      if (!t.final) continue;
      const e = buscarEspera(t.texto);
      if (e) return e;
    }
    return null;
  };

  if (!sesion) {
    return { estado: 'desconectado', detalle: contexto ? `Lo último: ${contexto}` : 'Su sesión está cerrada.', contexto, espera: esperaTexto() };
  }

  if (sesion.status === 'waiting') {
    const p = trans?.pendiente;
    const preguntas = p?.name === 'AskUserQuestion' ? p.input?.questions ?? [] : [];
    const frase = preguntas.length
      ? limpiar(preguntas[0].question)
      : p ? `Tu permiso para seguir: ${describirHerramienta(p)}` : 'Tu permiso para seguir';
    const espera = { frase: recortar(frase, 220), total: preguntas.length || 1, tema: null, original: preguntas.length ? preguntas.map((q) => limpiar(q.question)).join(' ') : null };
    return { estado: 'esperando', detalle: espera.frase, contexto, espera };
  }

  if (sesion.status && sesion.status !== 'idle') {
    const recientes = textos.slice(-3).map((t) => t.texto);
    if (esTrabajoSeguro(recientes)) {
      const tipo = tipoTrabajoSeguro(`${haciendo ?? ''} ${ultimo}`);
      return { estado: 'libre', actividad: tipo, detalle: haciendo ?? contexto ?? `Haciendo ${tipo}`, contexto, espera: null };
    }
    return { estado: 'trabajando', detalle: haciendo ?? contexto ?? 'Empezando un pedido', contexto, espera: null };
  }

  const espera = esperaTexto();
  if (espera) return { estado: 'esperando', detalle: espera.frase, contexto, espera };
  if (activos.length) return { estado: 'trabajando', detalle: `Su equipo sigue trabajando: ${activos[0].tarea || activos[0].nombre}`, contexto, espera: null };
  return { estado: 'libre', actividad: null, detalle: 'Sin trabajo en curso', contexto, espera: null };
}

/** ¿Sigue trabajando este subagente? */
export function subagenteActivo(s, conectado, ahora = Date.now()) {
  if (!conectado) return false;
  const quieto = ahora - s.ultimoMs;
  if (!s.terminado) return quieto < 10 * MIN;
  return s.ultimoMs - s.metaMs > 5000 && quieto < 2 * MIN; // lo retomaron después de terminar
}

export function leerOrdenes(md) {
  const lista = [];
  for (const parte of md.split(/^## /m).slice(1)) {
    const m = parte.match(/^Orden (\d+): (.+)/);
    if (!m) continue;
    const estado = parte.match(/^Estado:\s*(.+)/m)?.[1] ?? 'sin estado';
    const e = estado.toLowerCase();
    const grupo = /^esperando|esperando (decisi|a dalonso)/.test(e) ? 'esperando'
      : /^en espera/.test(e) ? 'en espera' : /^en curso/.test(e) ? 'en curso'
      : /^hecha/.test(e) ? 'hecha' : /^pendiente/.test(e) ? 'pendiente' : 'otra';
    lista.push({ numero: Number(m[1]), titulo: recortar(limpiar(m[2]), 110), estado: recortar(limpiar(estado), 260), grupo });
  }
  return lista.sort((a, b) => a.numero - b.numero);
}

/** En qué paso está una orden, según su propio texto. «Falta: el visto de Dalonso» pesa más que «hecha». */
export function pasoDe(estado) {
  const e = estado.toLowerCase();
  const falta = e.match(/\bfaltan?:?\s([\s\S]*)/)?.[1] ?? '';
  if (/^esperando a dalonso|^te espera|esperando (decisi|a dalonso|respuesta)/.test(e) || /(visto|decisi[oó]n|ok|permiso|aprobaci[oó]n)[^.;]{0,30}dalonso|\bsu visto bueno|\bespera su /.test(falta)) return 'te espera';
  if (/^(hecha|hecho|listo|lista)\b/.test(e)) return falta ? 'en curso' : 'listo';
  if (/^en curso/.test(e)) return 'en curso';
  if (/^en (espera|pausa)/.test(e)) return 'en espera';
  if (/^(pendiente|sin empezar)/.test(e)) return 'pendiente';
  return falta ? 'en curso' : 'otro';
}

/**
 * Tablero del lanzamiento. Si ORDENES.md tiene un título con «mínimo» y líneas «- Cosa: estado», manda esa lista.
 * Si no, usa las órdenes señaladas en agentes.json, con el estado que cada una dice.
 */
export function leerLanzamiento(md, ordenes = {}, duenos = []) {
  const partes = md.split(/^##+ /m).slice(1);
  const propia = partes.find((p) => /m[ií]nimo/i.test(p.split('\n')[0]));
  const lista = (propia ?? '').split('\n').flatMap((l, i) => {
    const m = l.match(/^\s*[-*]\s+(?:\[([ xX])\]\s*)?(.+)$/);
    if (!m) return [];
    const [nombre, ...resto] = limpiar(m[2]).split(/:\s+/);
    const estado = resto.join(': ') || (m[1] === undefined ? '' : m[1] === ' ' ? 'Pendiente' : 'Listo');
    return [{ id: `m${i}`, nombre: recortar(nombre, 120), estado: recortar(estado || 'Sin estado escrito', 600), falta: null, paso: pasoDe(estado), numero: null, agente: null }];
  });
  if (lista.length) return { propia: true, lista };
  return { propia: false, lista: partes.flatMap((p) => {
    const m = p.match(/^Orden (\d+): (.+)/);
    const nombre = m && ordenes[m[1]];
    if (!nombre) return [];
    // Lo que sigue a «Estado anterior» ya no vale.
    const estado = limpiar(p.match(/^Estado:\s*(.+)/m)?.[1] ?? 'Sin estado escrito').split(/\bEstado anterior:/i)[0].trim();
    const falta = estado.match(/\bFaltan?:\s*(.+)$/)?.[1] ?? null;
    return [{ id: m[1], numero: Number(m[1]), nombre, estado: recortar(estado, 900), falta: falta && recortar(falta, 420), paso: pasoDe(estado), agente: duenos.find((d) => d.ordenes?.includes(Number(m[1])))?.id ?? null }];
  }) };
}

const duenoDe = (orden, agentes) =>
  agentes.find((a) => a.ordenes?.includes(orden.numero)) ??
  agentes.find((a) => a.palabrasOrdenes?.some((p) => orden.titulo.toLowerCase().includes(p.toLowerCase())));

/** ¿Lleva demasiado tiempo esperando a Dalonso? */
export const llevaMucho = (d, desde, horas = 2, ahora = Date.now()) => d.estado === 'esperando' && !!desde && ahora - Date.parse(desde) > horas * 60 * MIN;

async function leerAgente(a, cfg, abiertas) {
  const { sesion, cwd, id } = await ubicarSesion(a, abiertas);
  let trans = null;
  let pendientes = { grupos: [] };
  if (id) {
    const archivo = `${L.carpetaProyecto(cwd)}\\${id}.jsonl`;
    try { trans = await L.leerTranscripcion(archivo); pendientes = await armarPendientes(await L.leerHilo(archivo), { cwd, permitidas: cfg.carpetasParaVer }); } catch (e) { if (e.code !== 'ENOENT') throw e; }
  }

  const subs = id ? await L.leerSubagentes(cwd, id) : [];
  const grupos = new Map();
  for (const s of subs) {
    const ficha = cfg.subagentes?.[s.tipo] ?? {};
    const g = grupos.get(s.tipo) ?? { tipo: s.tipo, nombre: ficha.nombre ?? s.tipo, corto: ficha.corto ?? s.tipo.slice(0, 12), funcion: ficha.funcion ?? 'Subagente sin descripción en agentes.json.', noHace: ficha.noHace ?? [], porConfirmar: ficha.porConfirmar ?? null, nota: ficha.nota ?? null, activo: false, trabajos: [], total: 0, ultimoMs: s.ultimoMs };
    const activo = subagenteActivo(s, !!sesion);
    g.total++;
    g.activo ||= activo;
    if (g.trabajos.length < 4) {
      let haciendo = null;
      if (activo) haciendo = describirHerramienta((await L.leerTranscripcion(s.ruta, { subagente: true })).ultimaHerramienta?.uso);
      g.trabajos.push({ tarea: recortar(limpiar(s.tarea), 90), activo, haciendo, fecha: s.ultimoMs });
    }
    grupos.set(s.tipo, g);
  }
  const limite = Date.now() - (cfg.horasEquipoReciente ?? 24) * 60 * MIN;
  const equipo = [...grupos.values()].map((g) => ({ ...g, reciente: g.activo || g.ultimoMs > limite }))
    .sort((x, y) => y.activo - x.activo || y.ultimoMs - x.ultimoMs);

  const activos = equipo.filter((g) => g.activo).map((g) => ({ nombre: g.nombre, tarea: g.trabajos.find((t) => t.activo)?.tarea }));
  const decision = conPendientes(decidirEstado({ sesion, trans, activos }), pendientes, sesion);
  return {
    id: a.id, nombre: a.nombre, funcion: a.funcion, color: a.color, aspecto: a.aspecto ?? {},
    noHace: a.noHace ?? [], cargo: a.cargo ?? 'Jefe de área',
    ...decision,
    encontrada: !!id,
    coordinadorMs: trans?.coordinador ? Date.parse(trans.coordinador) : null,
    ultimaActividad: trans?.ultimaActividad ? Date.parse(trans.ultimaActividad) : null,
    envios: trans?.envios ?? [], direcciones: [id, sesion?.hostSessionId, sesion?.bridgeSessionId, ...a.nombresDeSesion],
    alarma: llevaMucho(decision, trans?.ultimaActividad, cfg.horasAlarma),
    conCodex: decision.estado === 'trabajando' && !!trans?.pendiente && usaCodex(trans.pendiente),
    equipo,
  };
}

/** A quién visita el coordinador: el último agente que recibió un mensaje suyo, durante unos minutos. */
export function visitaDe(agentes, minutos = 5, ahora = Date.now()) {
  const a = agentes.filter((x) => x.coordinadorMs && ahora - x.coordinadorMs < minutos * MIN).sort((x, y) => y.coordinadorMs - x.coordinadorMs)[0];
  return a ? { agente: a.id, ms: a.coordinadorMs } : null;
}

/** A qué otra área acudió cada agente: el último mensaje que le mandó a otro jefe, durante unos minutos. Sin mensaje no hay visita. */
export function consultasDe(agentes, minutos = 5, ahora = Date.now()) {
  return agentes.flatMap((a) => {
    const c = (a.envios ?? []).map((e) => ({ de: a.id, con: agentes.find((x) => x.id !== a.id && x.direcciones?.some((d) => d && (d === e.para || L.mismoNombre(d, e.para))))?.id, ms: Date.parse(e.fecha) }))
      .filter((e) => e.con && ahora - e.ms < minutos * MIN).at(-1);
    return c ? [c] : [];
  });
}

async function ubicarSesion(a, abiertas) {
  const sesion = abiertas
    .filter((s) => a.nombresDeSesion.some((n) => L.mismoNombre(n, s.name)))
    .sort((x, y) => (y.statusUpdatedAt ?? 0) - (x.statusUpdatedAt ?? 0))[0];
  return { sesion, cwd: sesion?.cwd ?? a.carpeta, id: sesion?.sessionId ?? await L.buscarCerrada(a.carpeta, a.nombresDeSesion) };
}

async function abrirAgente(rutaConfig, idAgente) {
  const cfg = JSON.parse(await readFile(rutaConfig, 'utf8'));
  const a = cfg.agentes.find((x) => x.id === idAgente);
  if (!a) return null;
  const { sesion, cwd, id } = await ubicarSesion(a, await L.sesionesAbiertas());
  return { cfg, sesion, cwd, id, archivo: id && `${L.carpetaProyecto(cwd)}\\${id}.jsonl` };
}

/** El chat con un agente y sus pendientes: su estado de este momento y cómo abrir su sesión. */
export async function leerChat(rutaConfig, idAgente) {
  const x = await abrirAgente(rutaConfig, idAgente);
  if (!x) return null;
  const { cfg, sesion, cwd, id, archivo } = x;
  if (!id) return { mensajes: [], estado: 'desconectado', detalle: 'No encontré su sesión.', espera: null, enlace: null, pendientes: { grupos: [], ultima: null }, enSesion: null };
  const [trans, eventos, subs] = await Promise.all([L.leerTranscripcion(archivo), L.leerHilo(archivo), L.leerSubagentes(cwd, id)]);
  const activos = subs.filter((s) => subagenteActivo(s, !!sesion)).map((s) => ({ nombre: s.tipo, tarea: recortar(limpiar(s.tarea), 90) }));
  const pendientes = await armarPendientes(eventos, { cwd, permitidas: cfg.carpetasParaVer });
  const nube = trans.coordinador ? Date.parse(trans.coordinador) : 0;
  for (const g of pendientes.grupos) g.escribioDespues ||= nube > g.fecha;
  const { estado, detalle, espera } = conPendientes(decidirEstado({ sesion, trans, activos }), pendientes, sesion);
  return { mensajes: mensajesDe(eventos), estado, detalle, espera, enlace: enlaceDe(sesion), pendientes: sinRutas(pendientes), enSesion: enSesionDe(sesion, trans) };
}

/** Un archivo que ese agente mostró. Si no está entre su material, no se entrega. */
export async function buscarMaterial(rutaConfig, idAgente, idArchivo) {
  const x = await abrirAgente(rutaConfig, idAgente);
  if (!x?.id) return null;
  const { grupos } = await armarPendientes(await L.leerHilo(x.archivo), { cwd: x.cwd, permitidas: x.cfg.carpetasParaVer });
  return grupos.flatMap((g) => g.material).find((f) => f.id === idArchivo) ?? null;
}

/** Permisos y preguntas con botones: Claude Code solo deja responderlos dentro de la sesión. */
function enSesionDe(sesion, trans) {
  if (sesion?.status !== 'waiting') return null;
  const p = trans?.pendiente;
  if (p?.name !== 'AskUserQuestion') return { permiso: p ? describirHerramienta(p) : 'Tu permiso para seguir', preguntas: [] };
  return { permiso: null, preguntas: (p.input?.questions ?? []).map((q) => ({ pregunta: limpiar(q.question), opciones: (q.options ?? []).map((o) => ({ titulo: limpiar(o.label), texto: limpiar(o.description) })) })) };
}

/** La cuenta de «lo que espera de ti» sale de sus preguntas sin responder, una por una. */
export function conPendientes(decision, { grupos }, sesion) {
  const faltan = grupos[0]?.preguntas.filter((q) => !q.recibida) ?? [];
  if (!decision.espera || sesion?.status === 'waiting' || !faltan.length) return decision;
  const lista = faltan.map((q) => recortar(q.pregunta, 260));
  const frase = lista.length === 1 ? lista[0] : `${lista.length} respuestas tuyas. La primera: ${lista[0]}`;
  const espera = { ...decision.espera, frase: recortar(frase, 220), total: lista.length, lista, tema: null };
  return { ...decision, detalle: decision.estado === 'esperando' ? espera.frase : decision.detalle, espera };
}

export async function leerOficina(cfg) {
  const avisos = [];
  // Dos clientes pueden tener agentes con el mismo nombre: solo cuentan las sesiones de la carpeta de este cliente.
  const abiertas = (await L.sesionesAbiertas().catch(() => { avisos.push('No pude leer la lista de sesiones abiertas.'); return []; })).filter((s) => dentroDeVerdad(s.cwd, cfg.carpeta));
  const agentes = await Promise.all(cfg.agentes.map((a) => leerAgente(a, cfg, abiertas).catch((e) => {
    console.error(a.id, e);
    avisos.push(`No pude leer la sesión de ${a.nombre}.`);
    return { id: a.id, nombre: a.nombre, funcion: a.funcion, color: a.color, aspecto: a.aspecto ?? {}, estado: 'desconectado', detalle: 'No se pudo leer su sesión.', espera: null, equipo: [], ultimaActividad: null, encontrada: false };
  })));

  let ordenes = [];
  let tableroLanzamiento = { propia: false, lista: [] };
  if (cfg.archivoOrdenes) try {
    const md = ocultarClaves(await readFile(cfg.archivoOrdenes, 'utf8'));
    tableroLanzamiento = leerLanzamiento(md, cfg.lanzamientoOrdenes, cfg.agentes);
    ordenes = leerOrdenes(md)
      .map((o) => ({ ...o, agente: duenoDe(o, cfg.agentes)?.id ?? null }));
  } catch { avisos.push('No pude leer ORDENES.md.'); }

  // Un agente que aún no está en ningún área recibe la suya, para que nunca quede fuera de la oficina.
  const areas = [...(cfg.areas ?? [])];
  for (const a of cfg.agentes) {
    if (!areas.some((x) => x.agente === a.id)) areas.push({ id: `area-${a.id}`, nombre: a.nombre, corto: a.nombre, color: a.color, funcion: a.funcion, agente: a.id });
  }

  const revisores = (cfg.revisores ?? []).map((tipo) => {
    const usos = agentes.flatMap((a) => a.equipo.filter((g) => g.tipo === tipo).map((g) => ({ agente: a.nombre, total: g.total, activo: g.activo, ultimoMs: g.ultimoMs })));
    return { tipo, ...cfg.subagentes?.[tipo], usos, con: agentes.find((a) => a.equipo.some((g) => g.tipo === tipo && g.activo))?.id ?? null, reciente: usos.some((u) => u.ultimoMs > Date.now() - (cfg.horasEquipoReciente ?? 24) * 60 * MIN), activo: usos.some((u) => u.activo) };
  });
  return {
    app: 'oficina-nlurin', fecha: Date.now(), lanzamiento: /^\d{4}-\d{2}-\d{2}$/.test(cfg.lanzamiento ?? '') ? cfg.lanzamiento : null, refrescoSegundos: cfg.refrescoSegundos ?? 30, horasEquipoReciente: cfg.horasEquipoReciente ?? 24,
    areas: areas.map((x) => ({ equipoFijo: [], propuestos: [], ...x, equipoFijo: (x.equipoFijo ?? []).map((t) => ({ tipo: t, nombre: t, corto: t, ...cfg.subagentes?.[t] })) })),
    dueno: cfg.dueno ?? { nombre: 'Dalonso', rol: 'Dueño', camisa: '#1d1e22' }, visita: visitaDe(agentes, cfg.minutosVisita), consultas: consultasDe(agentes, cfg.minutosVisita),
    agentes: agentes.map(({ envios, direcciones, ...a }) => a), ordenes, tableroLanzamiento, enlaceCoordinador: cfg.enlaceCoordinador ?? null, revisores, decisiones: cfg.decisiones ?? [], codex: { ...cfg.codex, activoCon: agentes.filter((a) => a.conCodex).map((a) => a.nombre) }, avisos,
  };
}
