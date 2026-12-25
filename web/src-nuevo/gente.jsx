// Quién está en la oficina, dónde le toca estar y cómo camina hasta allí.
import { useEffect, useRef, useState } from 'react';
import { p } from './iso.jsx';
import { Personaje, aspectoDe } from './personaje.jsx';
import { CONSULTA, ESPERA, LIDER, PUESTOS, VISITA, silla } from './plano.js';
import { COLOR } from './comun.js';
import { apilar } from './medidas.js';

const VELOCIDAD = 2.2;
const PRISA = 5; // cuando Diego le indica a dónde ir
const AMPLIAR = 1.3;

/** Puestos de una sala, cada uno en su sitio. */
export const puestosDe = (area) => area.puestos.map((q, lugar) => ({ ...q, lugar }));

/** ¿Este agente tiene una tarea ahora, según su sesión? */
const conTarea = (a) => a.estado === 'trabajando' || (a.estado === 'libre' && !!a.enUso);

export function listarGente(plano, datos) {
  const mio = plano.despacho[0];
  const lista = [{ id: 'dueno', nombre: datos.dueno.nombre, cargo: datos.dueno.rol, color: datos.dueno.camisa, tinte: '#e9bd62', aspecto: datos.dueno.aspecto, escala: 1, modo: 'descanso', ronda: true, inicio: [mio.x, mio.y], destino: 'direccion' }];
  // Solo se sale de la sala para acudir a otra área, y solo si hay una señal real de eso.
  const cupos = new Map();
  const ir = (id) => {
    const sala = plano.salas.find((q) => q.area?.id === id);
    const n = cupos.get(id) ?? 0;
    if (!sala || n >= CONSULTA.length) return null;
    cupos.set(id, n + 1);
    return { modo: 'puesto', sitio: [sala.x + CONSULTA[n][0], sala.y + CONSULTA[n][1]], pose: 'conversar', accion: true };
  };
  for (const s of plano.salas) {
    const { area } = s;
    if (!area?.agente) continue;
    const en = ([x, y]) => [s.x + x, s.y + y];
    const a = area.agente;
    const base = { id: area.id, nombre: a.nombre, area: area.corto, jefe: true, color: area.color, escala: 1, destino: area.id, cargo: area.nombre, estado: a.estado };
    if (a.clase === 'coordinador') {
      const sala = datos.visita && plano.salas.find((q) => q.area?.id === datos.visita);
      lista.push({ ...base, aspecto: aspectoDe('coordinador'), holograma: true, modo: 'puesto', inicio: en(LIDER), ...(sala ? { sitio: [sala.x + VISITA[0], sala.y + VISITA[1]], pose: 'conversar', accion: true, deVisita: true, con: sala.area.agente.nombre } : { sitio: en(LIDER), pose: 'quieto' }) });
    } else if (a.clase === 'sesion') {
      const jefe = { ...base, aspecto: a.aspecto, lider: true, pendiente: a.pendientes > 0, accion: datos.visita === area.id || conTarea(a) };
      const consulta = datos.consultas?.find((c) => c.de === area.id);
      const fuera = consulta && (a.estado === 'trabajando' || a.estado === 'libre') ? ir(consulta.con) : null;
      if (fuera) lista.push({ ...jefe, ...fuera });
      else if (a.estado === 'esperando') lista.push({ ...jefe, modo: 'puesto', sitio: en(ESPERA), pose: 'esperando' });
      else if (a.estado === 'desconectado') lista.push({ ...jefe, modo: 'puesto', sitio: en(LIDER), pose: 'desconectado', holograma: true });
      else if (conTarea(a)) lista.push({ ...jefe, modo: 'puesto', sitio: en(LIDER), pose: 'trabajando' });
      else if (a.estado === 'sindatos') lista.push({ ...jefe, modo: 'puesto', sitio: en(LIDER), pose: 'quieto' });
      else lista.push({ ...jefe, modo: 'descanso', sitio: en(LIDER) });
    } // Codex es el robot de su sala: se dibuja con los muebles
    // Solo hay avatar donde hay alguien: subagentes (S) y personas (P). Lo cubierto (C) y lo que falta crear (X) no tienen.
    puestosDe(area).forEach((q) => {
      if (q.tipo !== 'S' && q.tipo !== 'P') return;
      const activo = q.estado === 'trabajando';
      lista.push({ id: `${area.id}/${q.id}`, nombre: q.corto, area: area.corto, color: q.tipo === 'P' ? '#a9b2ba' : area.color, aspecto: aspectoDe(q.subagente ?? q.id), escala: 0.8, persona: q.tipo === 'P', estado: q.estado,
        modo: 'puesto', sitio: en(silla(PUESTOS[q.lugar])), pose: activo ? 'trabajando' : 'quieto', destino: `${area.id}/${q.id}`, accion: activo,
        ...(activo && area.agente.clase === 'codex' && q.con ? ir(q.con) : null) }); // un revisor acude al área que lo llamó
    });
  }
  return lista;
}

/** Cada quien con el lugar donde está ahora y su estado real, para que conteste con sentido. */
export function presentes(gente, lugares, plano) {
  return gente.map((g) => {
    const e = lugares.get(g.id);
    const [x, y] = e ? [e.x, e.y] : g.sitio ?? g.inicio;
    let estado = g.modo === 'descanso' ? 'descanso' : 'puesto';
    if (g.deVisita) estado = 'conversando';
    else if (g.holograma && g.estado === 'sindatos') estado = 'nube';
    else if (['desconectado', 'esperando', 'sindatos'].includes(g.estado)) estado = g.estado;
    else if (g.accion) estado = 'trabajando';
    return { id: g.id, nombre: g.nombre, area: g.area, lider: g.lider, jefe: g.jefe, persona: g.persona, x, y, zona: plano.zonaDe(x, y), caminando: !!e?.ruta.length, estado, con: g.con ?? null };
  });
}

/** Globo de chat abierto: está trabajando o conversando. Sus puntos se mueven; el globo no se cierra. */
export const Globo = () => (
  <g className="charla"><path d="M2-26a10 10 0 0 1 10-10h26a10 10 0 0 1 10 10v7a10 10 0 0 1-10 10H18l-12 9 2-12a10 10 0 0 1-6-8Z" fill="#eaf3f8" stroke="#10161c" strokeWidth="1.2" />{[15, 25, 35].map((x, i) => <circle key={x} className="punto" style={{ '--retraso': `${i * 0.25}s` }} cx={x} cy="-22.5" r="3.2" fill="#2c3a47" />)}</g>
);

/** Por defecto solo se ve el color de su área. El nombre sale si tiene un pendiente con Diego, o al pasar el mouse. */
function Persona({ persona, registrar, alTocar, alElegir, indice }) {
  const [pose, setPose] = useState(persona.modo === 'puesto' ? persona.pose : 'caminando');
  const ref = useRef(null);
  useEffect(() => registrar(persona.id, { el: ref.current, setPose }), [persona.id, registrar]);
  const texto = persona.pendiente ? `${persona.nombre} te espera` : `${persona.nombre} · ${persona.cargo ?? persona.area}`;
  const ancho = texto.length * 7.1 + 16;
  return (
    <g ref={ref} className={`persona ${persona.holograma ? 'holograma' : ''} ${persona.deVisita ? 'de-visita' : ''} ${persona.pendiente ? 'pendiente' : ''}`} onClick={(e) => { e.stopPropagation(); if (e.detail < 2) alTocar(persona); }} onDoubleClick={() => alElegir(persona.destino)}>
      <title>{texto}</title>
      <g transform={`scale(${persona.escala * AMPLIAR})`}>
        {pose === 'esperando' && <ellipse className="pulso" rx="36" ry="18" fill="none" stroke={COLOR.esperando} strokeWidth="3" />}
        <Personaje aspecto={persona.aspecto} color={persona.color} pose={pose} retraso={(indice % 7) * 0.4} />
      </g>
      <g transform={`translate(0 ${-122 * persona.escala * AMPLIAR})`}>
        <g className="escala-fija">
          {persona.accion && <g transform={`translate(${14 * persona.escala + 6} 34)`}><Globo /></g>}
          <g className="nombre" transform={persona.pendiente ? `translate(${persona.destino === 'operaciones' ? 38 : -27} 0)` : undefined}><rect x={-ancho / 2} y="-24" width={ancho} height="22" rx="7" fill={persona.tinte ?? persona.color} /><text textAnchor="middle" y="-8.5">{texto}</text></g>
          {persona.pendiente && <g className="senal" style={{ '--m': `${ancho / 2 + 12}px` }}><g transform={`translate(${-ancho / 2 - 44} -13)`}><g className="flota"><path d="M0-17l17 17-17 17-17-17Z" fill={COLOR.esperando} stroke="#10161c" strokeWidth="1.2" /><path d="M0-9v9" stroke="#2b1d00" strokeWidth="4" strokeLinecap="round" /><circle cy="7" r="2.4" fill="#2b1d00" /></g></g></g>}
        </g>
      </g>
    </g>
  );
}

/** Dibuja a la gente y la mueve. «capa» es el grupo donde también están los muebles, para tapar bien lo que queda atrás. */
export function Gente({ gente, plano, capa, globos, alTocar, alElegir, datos, pedido, lugares }) {
  const vistas = useRef(new Map());
  const estados = lugares; // dónde está cada uno; la conversación también lo consulta
  const actual = useRef(null);
  actual.current = { gente, plano, datos, pedido };
  const registrar = useRef((id, vista) => { vistas.current.set(id, vista); return () => { vistas.current.delete(id); estados.current.delete(id); }; }).current;

  useEffect(() => {
    const calma = matchMedia('(prefers-reduced-motion: reduce)');
    let cuadro;
    let antes = performance.now();
    const azar = (a, b) => a + Math.random() * (b - a);

    const elegirLugar = (e, plan, g) => {
      const ocupados = new Map();
      for (const o of estados.current.values()) if (o.lugar) ocupados.set(o.lugar.i, o);
      const libres = (g.ronda ? [...plan.lugares, ...plan.rondas, ...plan.despacho] : plan.lugares).filter((l) => !ocupados.has(l.i) && l.i !== e.lugar?.i);
      if (!libres.length) return null;
      // Los agentes principales, cuando están libres, prefieren la sala de videojuegos.
      const juegos = libres.filter((l) => l.juegos);
      if (g.lider && juegos.length && Math.random() < 0.8) return juegos[Math.floor(Math.random() * juegos.length)];
      if (g.ronda) {
        const azarDe = (l) => l[Math.floor(Math.random() * l.length)];
        const [suyos, salas, comunes] = ['ceo', 'ronda', null].map((k) => libres.filter((l) => (k ? l.g === k : l.g !== 'ceo' && l.g !== 'ronda')));
        // Si hay equipos trabajando, casi siempre pasa a verlos.
        const activas = salas.filter((l) => actual.current.datos.areas.some((a) => a.id === l.agente && a.agente?.estado === 'trabajando'));
        if (activas.length && Math.random() < 0.6) return azarDe(activas);
        const r = Math.random(); // 45 % su oficina, 35 % las salas, 20 % café y juegos
        return azarDe(r < 0.45 ? suyos : r < 0.8 || !comunes.length ? salas : comunes);
      }
      const grupos = new Set([...ocupados.keys()].map((i) => plan.lugares[i]?.g));
      const conAlguien = libres.filter((l) => grupos.has(l.g));
      const de = conAlguien.length && Math.random() < 0.65 ? conAlguien : libres; // les gusta juntarse
      return de[Math.floor(Math.random() * de.length)];
    };
    const ir = (e, plan, destino) => { e.ruta = calma.matches ? [] : plan.camino([e.x, e.y], destino); if (calma.matches) [e.x, e.y] = destino; };
    const poner = (e, v, pose) => { if (e.pose !== pose) { e.pose = pose; v.setPose(pose); } };

    const mover = (ahora) => {
      cuadro = requestAnimationFrame(mover);
      const dt = Math.min(0.1, (ahora - antes) / 1000);
      antes = ahora;
      const { gente: lista, plano: plan } = actual.current;
      const orden = [];

      lista.forEach((g, n) => {
        const v = vistas.current.get(g.id);
        if (!v?.el) return;
        let e = estados.current.get(g.id);
        if (!e) {
          const [ix, iy] = g.inicio ?? g.sitio;
          e = { x: ix, y: iy, ruta: [], lugar: null, pose: null, hasta: 0 };
          estados.current.set(g.id, e);
          if (g.ronda) { e.lugar = plan.despacho[0]; e.hasta = ahora + azar(9000, 14000); } // empieza en su escritorio
          else if (g.modo === 'descanso' && n % 3) { // al abrir, algunos ya están descansando y otros van en camino
            e.lugar = elegirLugar(e, plan, g);
            if (e.lugar) { e.x = e.lugar.x; e.y = e.lugar.y; e.hasta = ahora + azar(5000, 22000); }
          }
        }
        const indicado = g.ronda || g.id === 'dueno' ? actual.current.pedido : null;
        if (indicado && indicado.n !== e.pedido) { // Diego tocó el suelo: va para allá y se queda un rato
          e.pedido = indicado.n;
          if (g.modo !== 'puesto') { e.lugar = { pose: 'quieto' }; e.prisa = true; e.hasta = ahora + 30000; ir(e, plan, indicado.a); }
        }
        if (g.modo === 'puesto') {
          e.lugar = null;
          const clave = g.sitio.join();
          if (e.meta !== clave) { e.meta = clave; if (Math.hypot(e.x - g.sitio[0], e.y - g.sitio[1]) > 0.05) ir(e, plan, g.sitio); }
        } else {
          e.meta = null;
          if (!e.ruta.length && ahora > e.hasta) {
            const l = elegirLugar(e, plan, g);
            if (l) { e.lugar = l; ir(e, plan, [l.x, l.y]); }
            e.hasta = ahora + (!g.ronda ? azar(14000, 32000) : e.lugar?.g === 'ceo' ? azar(9000, 18000) : azar(5000, 10000));
          }
        }

        if (e.ruta.length) {
          let resta = (e.prisa ? PRISA : VELOCIDAD) * dt;
          let arriba = false;
          while (resta > 0 && e.ruta.length) {
            const [tx, ty] = e.ruta[0];
            const d = Math.hypot(tx - e.x, ty - e.y);
            if (d > 0.01) arriba = tx + ty - e.x - e.y < -0.05;
            if (d <= resta) { e.x = tx; e.y = ty; e.ruta.shift(); resta -= d; } else { e.x += ((tx - e.x) / d) * resta; e.y += ((ty - e.y) / d) * resta; resta = 0; }
          }
          v.el.dataset.espalda = arriba ? '1' : '';
          poner(e, v, 'caminando');
          if (!e.ruta.length && e.prisa) { e.prisa = false; e.hasta = ahora + 30000; }
          else if (!e.ruta.length) { e.hasta = ahora + (!g.ronda ? azar(14000, 32000) : e.lugar?.g === 'ceo' ? azar(9000, 18000) : azar(5000, 10000)); }
        } else {
          v.el.dataset.espalda = '';
          poner(e, v, g.modo === 'puesto' ? g.pose : e.lugar?.pose ?? 'cafe');
        }
        const alto = e.ruta.length ? 0 : g.modo === 'puesto' ? g.z ?? 0 : e.lugar?.z ?? 0;
        const [a, b] = p(e.x, e.y, alto);
        const lugar = `translate(${a.toFixed(1)} ${b.toFixed(1)})`;
        v.el.setAttribute('transform', lugar);
        if (globos.current?.firstChild) globos.current?.querySelector(`[data-de="${g.id}"]`)?.setAttribute('transform', lugar);
        orden.push({ el: v.el, prof: e.x + e.y + (alto ? (g.modo === 'puesto' ? 0.35 : 0.9) : 0) });
      });

      // Si varios hablan juntos, sus globos se apilan en vez de taparse.
      const abiertos = [...(globos.current?.children ?? [])];
      if (abiertos.length) {
        const esc = globos.current.clientWidth / globos.current.viewBox.baseVal.width;
        const cajas = abiertos.map((el) => { const m = el.transform.baseVal[0].matrix; const d = el.querySelector('.dicho-globo').dataset; return { x: m.e * esc, y: (m.f - 128) * esc, w: Number(d.w), h: Number(d.h) }; });
        apilar(cajas).forEach((n, i) => {
          abiertos[i].querySelector('.sube').setAttribute('transform', `translate(0 ${(-n).toFixed(1)})`);
          abiertos[i].querySelector('.hilo').setAttribute('y2', (-n).toFixed(1));
        });
        // Los que suben van detrás: su hilo no debe cruzar el texto de otro globo.
        const y = new Map(abiertos.map((el, i) => [el, cajas[i].y]));
        const bien = [...abiertos].sort((m, n) => y.get(m) - y.get(n));
        if (bien.some((el, i) => el !== abiertos[i])) bien.forEach((el) => el.parentNode.appendChild(el));
      }

      // Cada persona se dibuja delante de lo que tiene detrás. Solo se toca lo que cambió de orden.
      if (capa.current) {
        const muebles = [...capa.current.children].filter((h) => h.dataset.p);
        orden.sort((a, b) => b.prof - a.prof);
        let k = muebles.length - 1;
        let siguiente = null;
        for (const o of orden) {
          while (k >= 0 && Number(muebles[k].dataset.p) > o.prof) siguiente = muebles[k--];
          if (o.el.nextSibling !== siguiente) capa.current.insertBefore(o.el, siguiente);
          siguiente = o.el;
        }
      }
    };
    cuadro = requestAnimationFrame(mover);
    return () => cancelAnimationFrame(cuadro);
  }, [capa]);

  return gente.map((g, i) => <Persona key={g.id} persona={g} indice={i} registrar={registrar} alTocar={alTocar} alElegir={alElegir} />);
}
