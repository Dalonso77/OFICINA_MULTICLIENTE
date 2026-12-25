// Páginas de lectura: cartera (solo empresa), trabajo (solo cliente) y cómo trabajamos.
import { COLOR, textoAgente } from './comun.js';
import { SalaProyecto } from './sala.jsx';

export const Enlace = ({ r }) => (r.url ? <a href={r.url} target="_blank" rel="noreferrer">{r.texto}</a> : <span>{r.texto}</span>);
const PASO = { 'te espera': COLOR.esperando, 'en curso': '#6fb7ff', pendiente: '#c3a9ff', 'en espera': COLOR.desconectado, listo: COLOR.trabajando, 'sin datos': COLOR.sindatos };
const Paso = ({ p }) => <span className="estado" style={{ '--c': PASO[p] }}><i />{p === 'te espera' ? 'espera a Diego' : p}</span>;
const nombreArea = (datos, id) => datos.areas.find((a) => a.id === id)?.corto ?? id;

export function Cartera({ datos, entrar }) {
  const { cartera, ejemplos } = datos;
  return (
    <div className="pagina">
      <h2>Cartera de clientes</h2>
      <p className="intro">El cliente no es un área: recibe servicios de las áreas. De cada uno, la empresa ve su tarjeta (nombre, proyecto, servicios y responsable) y cuántas cosas hay en cada estado. No ve conversaciones, textos de órdenes ni archivos.</p>
      <div className="fichas">
        {cartera.map((c) => (
          <article key={c.id} className="ficha">
            <header><h3>{c.nombre}</h3><p>{c.proyecto}</p></header>
            <dl>
              <div><dt>Sección</dt><dd>{datos.secciones.find((q) => q.clientes.includes(c.id))?.nombre}</dd></div>
              <div><dt>Servicios</dt><dd>{c.servicios.map((s) => s.nombre).join(', ')}</dd></div>
              <div><dt>Responsable</dt><dd>{c.responsable}</dd></div>
              <div><dt>Respuestas que esperan a Diego</dt><dd>{c.resumen ? c.resumen.pendientes : 'Sin datos'}</dd></div>
              <div><dt>Áreas trabajando ahora</dt><dd>{!c.resumen ? 'Sin datos' : c.resumen.trabajando.map((id) => nombreArea(datos, id)).join(', ') || 'Ninguna'}</dd></div>
              <div><dt>Tareas y entregables</dt><dd className="pasos">{!c.resumen ? 'Sin datos' : Object.entries(c.resumen.tareas).filter(([, n]) => n).map(([p, n]) => <span key={p}>{n} <Paso p={p} /></span>)}</dd></div>
            </dl>
            <section className="dinero"><h4>Solo se ve en la empresa</h4><dl>{c.dinero.map((d) => <div key={d.nombre}><dt>{d.nombre}</dt><dd>{d.valor ?? 'Sin datos'}</dd></div>)}</dl></section>
            <button className="entrar" onClick={() => entrar(c)} disabled={!c.resumen}>Entrar a la sala de {c.nombre}</button>
          </article>))}
        {ejemplos.map((e) => <article key={e.nombre} className="ficha ejemplo"><header><h3>{e.nombre}</h3><p>Ejemplo, no es un cliente real</p></header><p>Recibiría {e.servicio}, de {e.area}. No vería nada de los demás.</p></article>)}
      </div>
      <h2>Carga de trabajo por área</h2>
      <div className="tabla"><table><thead><tr><th>Área</th><th>Agente</th><th>Ahora</th><th>Espera a Diego</th><th>Subagentes trabajando</th></tr></thead>
        <tbody>{datos.areas.map((a) => <tr key={a.id}><th>{a.nombre}</th>{a.agente ? <><td>{a.agente.nombre}</td><td>{textoAgente(a.agente)}</td><td>{a.agente.estado === 'sindatos' || a.agente.clase === 'codex' ? 'Sin datos' : a.agente.pendientes}</td><td>{a.puestos.every((q) => q.tipo !== 'S' || q.estado === 'sindatos') ? 'Sin datos' : a.puestos.filter((q) => q.estado === 'trabajando').length}</td></> : <><td>{a.responde}</td><td colSpan="3">Por crear</td></>}</tr>)}</tbody></table></div>
    </div>
  );
}

const ORDEN = ['te espera', 'en curso', 'pendiente', 'en espera', 'sin datos', 'listo'];
const Agente = ({ datos, id }) => { const a = datos.areas.find((x) => x.id === id); return <span className="lleva" style={{ '--a': a?.color ?? '#8a97a3' }}><i />{a?.agente.nombre ?? 'Sin agente'}</span>; };
const Lista = ({ datos, tareas, vacio }) => (tareas.length
  ? <ul className="tareas">{tareas.map((t) => <li key={t.numero} className={t.paso === 'te espera' ? 'urge' : ''}><strong>{t.nombre}</strong><Agente datos={datos} id={t.area} /><Paso p={t.paso} /></li>)}</ul>
  : <p className="quieto">{vacio}</p>);

/** La sala de un cliente: solo su proyecto. La gente está una sola vez, en la oficina grande. */
export function Proyecto({ datos }) {
  const { tareas, recursos } = datos.trabajo;
  // Sin una sola orden leída no se puede decir que no hay pendientes.
  const leidas = tareas.some((t) => t.paso !== 'sin datos');
  const cuantas = (p) => tareas.filter((t) => t.paso === p).length;
  const hay = ORDEN.filter(cuantas);
  const abiertas = (tipo) => tareas.filter((t) => t.tipo === tipo && (tipo === 'entregable' || t.paso !== 'listo')).sort((a, b) => ORDEN.indexOf(a.paso) - ORDEN.indexOf(b.paso));
  const listas = tareas.filter((t) => t.tipo === 'tarea' && t.paso === 'listo');
  return (
    <div className="pagina proyecto">
      <section className="portada">
        <SalaProyecto cliente={datos.cliente} pasos={hay.map((p) => [PASO[p], cuantas(p)])} />
        <div className="avance">
          <h2>Avance</h2>
          {leidas ? <>
            <p className="cifra"><b>{cuantas('listo')}</b> de {tareas.length} trabajos listos</p>
            <div className="barra-avance" aria-hidden="true">{[...hay].reverse().map((p) => <i key={p} style={{ flex: cuantas(p), background: PASO[p], opacity: p === 'listo' ? 1 : 0.55 }} />)}</div>
            <ul className="conteo">{hay.map((p) => <li key={p}><b>{cuantas(p)}</b><Paso p={p} /></li>)}</ul>
          </> : <p className="quieto">Sin datos.</p>}
          <p className="nota">Cuenta los trabajos por el estado escrito en las órdenes. No mide cuánto falta de cada uno.</p>
        </div>
      </section>
      <div className="columnas dos">
        <section><h2>Pendientes</h2><Lista datos={datos} tareas={abiertas('tarea')} vacio={leidas ? 'Nada pendiente.' : 'Sin datos.'} /></section>
        <section><h2>Piezas</h2><Lista datos={datos} tareas={abiertas('entregable')} vacio="Sin datos." /></section>
        <section><h2>Ya listo</h2><Lista datos={datos} tareas={listas} vacio={leidas ? 'Todavía nada.' : 'Sin datos.'} /></section>
        <section><h2>Lo que usa el proyecto</h2><ul className="tareas">{recursos.map((r) => <li key={r.nombre}><strong>{r.nombre}</strong><Agente datos={datos} id={r.area} /><span className="quieto">cifras: sin datos</span></li>)}</ul></section>
      </div>
      <p className="nota">Al lado de cada cosa, el agente que la lleva.</p>
    </div>
  );
}

const Decide = ({ niveles }) => (
  <><h2>Quién decide qué</h2><div className="columnas niveles">{niveles.map((n) => <section key={n.quien} className={n.diego ? 'de-diego' : ''}><h3>{n.quien}</h3><ul>{n.que.map((x) => <li key={x}>{x}</li>)}</ul></section>)}</div></>
);

function Recorrido({ datos }) {
  const r = datos.recorrido;
  if (!r) return null;
  const c = datos.cliente;
  return (
    <>
      <h2>Cómo viaja un pedido: «{r.pedido}»</h2>
      <p className="intro">Es un ejemplo del método, no un trabajo en curso. Ningún pedido empieza sin estos cuatro datos.</p>
      <dl className="cuatro">{[['Cliente', c.nombre], ['Proyecto', c.proyecto], ['Servicio', r.servicio], ['Responsable', r.responsable]].map(([k, v]) => <div key={k}><dt>{k}</dt><dd>{v}</dd></div>)}</dl>
      <ol className="recorrido">{r.pasos.map(([quien, que], i) => <li key={i} className={quien === 'Diego' ? 'de-diego' : ''}><strong>{quien}</strong><p>{que}</p></li>)}</ol>
      <p className="nota">{r.nota}</p>
    </>
  );
}

function Metodo({ t }) {
  return (
    <>
      <h2>{t.lema}</h2>
      <p className="intro">Qué tomamos de tres empresas y cómo se aplica a lo que ya hacemos.</p>
      <div className="columnas">{t.empresas.map((e) => (
        <section key={e.nombre} className="empresa-ref"><h3>{e.nombre}</h3><p className="vision">{e.vision}</p>
          <ul>{e.ideas.map((x) => <li key={x.idea}><strong>{x.idea}</strong><p>Aquí: {x.aqui}</p>{x.falta && <p>Falta: {x.falta}</p>}<small><b className={x.estado === 'aplicado' ? 'si' : 'medio'}>{x.estado === 'aplicado' ? 'Aplicado' : 'Aplicado en parte'}</b> · <Enlace r={{ texto: x.prueba, url: x.url }} /></small></li>)}</ul></section>))}</div>
      <h2>«{t.regla}»</h2>
      <div className="columnas">
        <section><h3>Lo comparten todos</h3><ul>{t.compartido.map((x) => <li key={x}>{x}</li>)}</ul></section>
        <section><h3>Propio de cada cliente</h3><ul>{t.propio.map((x) => <li key={x}>{x}</li>)}</ul></section>
        <section><h3>Cómo va la separación</h3><ul>{t.separacion.map(([x, e]) => <li key={x}>{x}<small><b className={e === 'hecho' ? 'si' : 'medio'}>{e === 'hecho' ? 'Hecho en la oficina' : 'Falta: necesita aprobación'}</b></small></li>)}</ul></section>
      </div>
      <p className="alerta"><strong>Todavía no debe entrar un segundo cliente real.</strong> La oficina ya separa lo que muestra, pero todo corre en la misma cuenta de Windows: un agente de esta laptop aún podría abrir los archivos de otro cliente.</p>
      <h2>Qué equipo se activa según el servicio</h2>
      <div className="tabla"><table><thead><tr><th>Servicio</th><th>Agentes</th><th>Subagentes</th><th>No entra</th></tr></thead><tbody>{t.equipos.map(([n, ej, a, s, no]) => <tr key={n}><th>{n}<small>{ej}</small></th><td>{a}</td><td>{s}</td><td>{no}</td></tr>)}</tbody></table></div>
      <p className="nota">Cuenta también los 2 subagentes por crear. Codex da el control final en los tres.</p>
    </>
  );
}

export function ComoTrabajamos({ datos }) {
  const t = datos.comoTrabajamos;
  return (
    <div className="pagina">
      {t && <Metodo t={t} />}
      <Recorrido datos={datos} />
      <Decide niveles={datos.decide} />
      {t && <><h2>Falta definir</h2><ul className="simple">{t.porDefinir.map((x) => <li key={x}>{x}</li>)}</ul></>}
    </div>
  );
}
