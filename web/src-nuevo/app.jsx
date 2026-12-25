import { useCallback, useEffect, useRef, useState } from 'react';
import { createRoot } from 'react-dom/client';
import { CajaOficina, pedirRespuesta } from './conversa.jsx';
import { Radio } from './radio.jsx';
import { Oficina } from './oficina.jsx';
import { Personaje, aspectoDe } from './personaje.jsx';
import { Cartera, ComoTrabajamos, Enlace, Proyecto } from './paginas.jsx';
import { COLOR, hace, textoAgente, textoPuesto } from './comun.js';

const Cara = ({ aspecto, color, tam = 40 }) => (
  <svg className="cara" width={tam} height={tam} viewBox="-30 -126 60 60" aria-hidden="true"><Personaje aspecto={aspecto} color={color} pose="cara" /></svg>
);
const Robot = ({ tam = 40 }) => (
  <svg className="cara" width={tam} height={tam} viewBox="0 0 40 40" aria-hidden="true"><rect x="9" y="6" width="22" height="30" rx="11" fill="#e6edf3" /><rect x="12" y="11" width="16" height="11" rx="5" fill="#101a24" /><circle cx="17" cy="16.5" r="1.8" fill="#7fe3f0" /><circle cx="23" cy="16.5" r="1.8" fill="#7fe3f0" /></svg>
);
const CaraAgente = ({ a, color, tam }) => (a.clase === 'codex' ? <Robot tam={tam} /> : <Cara aspecto={a.aspecto ?? aspectoDe('coordinador')} color={color} tam={tam} />);
const Estado = ({ a }) => <span className="estado" style={{ '--c': a ? COLOR[a.estado] : '#b3c0ca' }}><i />{textoAgente(a)}</span>;
const Tipo = ({ q, tipos }) => <span className={`tipo tipo-${q.tipo}`}>{q.tipo === 'C' ? `Cubierto por ${q.cubre}` : tipos[q.tipo].nombre}{q.persona && ' · persona'}</span>;

/** Lo que se sabe de un puesto. Si no hay información real, dice «Sin datos». */
function datoPuesto(q, conNombre) {
  if (q.tipo === 'C') return null;
  if (q.tipo === 'X') return 'Vacío: todavía no existe.';
  if (q.estado === 'sindatos') return 'Sin datos.';
  return q.estado === 'trabajando' ? `Trabajando ahora con ${conNombre}.` : `Sin tarea ahora. Última vez: con ${conNombre}, ${hace(q.ultimoMs)}.`;
}

const PorQue = ({ x }) => <>{x.porque && <small>Por qué existe: {x.porque}</small>}{x.referencia && <small>Referencia: <Enlace r={x.referencia} /></small>}</>;

/** En un área por crear: cuántos subagentes y cuántas personas. */
const cuantos = ({ puestos }) => { const n = puestos.filter((q) => q.persona).length; return `${puestos.length - n} subagentes${n ? ` y ${n} persona` : ''}`; };

/** Al tocar un área: su agente y cada puesto con su función y su tipo. */
function PanelArea({ area, areas, elegido, tipos, volver }) {
  const marcado = useRef(null);
  useEffect(() => { marcado.current?.scrollIntoView({ block: 'nearest' }); }, [elegido]);
  const a = area.agente;
  const dato = (q) => datoPuesto(q, areas.find((x) => x.id === q.con)?.agente?.nombre ?? 'otra área');
  return (
    <div className="detalle" style={{ '--a': area.color }}>
      <button className="volver" onClick={volver}>← Todas las áreas</button>
      <header><h2>{area.numero && `${area.numero}. `}{area.nombre}</h2></header>
      {!a ? <div className="area-vacia"><strong>{area.jefe.nombre} · Por crear</strong><p>{area.jefe.funcion}</p><p>A cargo: {area.responde}</p>{area.valida && <p>Lo valida: {area.valida}</p>}<p>{area.activa}</p></div> :
        <section className="agente-area"><CaraAgente a={a} color={area.color} tam={52} />
          <div><strong>{a.nombre}</strong><small>{a.rol ?? 'Agente del área'}{a.aviso && ` · ${a.aviso}`}</small><Estado a={a} /><p>{a.funcion}</p>{a.nota && <small>{a.nota}</small>}{a.ultimaActividad && <small>Última actividad: {hace(a.ultimaActividad)}.</small>}<PorQue x={a} /></div>
        </section>}
        <section><h3>{a ? `${area.puestos.length} puestos` : `Por crear: ${cuantos(area)}`}</h3>
          <ul className="puestos">{area.puestos.map((q) => (
            <li key={q.id} ref={elegido === q.id ? marcado : null} className={`${q.tipo === 'X' ? 'hueco' : ''} ${elegido === q.id ? 'marcado' : ''}`}>
              <strong>{q.nombre}</strong><Tipo q={q} tipos={tipos} />
              <p>{q.funcion}</p>
              {dato(q) && <small>{dato(q)}</small>}{q.nota && <small>{q.nota}</small>}<PorQue x={q} />
            </li>))}</ul>
        </section>
    </div>
  );
}

function PanelDireccion({ d, dueno, volver }) {
  return (
    <div className="detalle" style={{ '--a': d.color }}>
      <button className="volver" onClick={volver}>← Todas las áreas</button>
      <header><Cara aspecto={dueno.aspecto} color={dueno.camisa} tam={56} /><div><h2>{d.nombre}</h2><p>{d.persona}</p></div></header>
      <p>{d.funcion}</p>
    </div>
  );
}

const Leyenda = ({ tipos }) => <dl className="leyenda">{Object.entries(tipos).map(([k, t]) => <div key={k}><dt><span className={`tipo tipo-${k}`}>{t.nombre}</span></dt><dd>{t.explica}</dd></div>)}</dl>;

function ListaAreas({ datos, alElegir, entrar }) {
  const { direccion: d, areas, tipos } = datos;
  return (
    <div className="detalle">
      <h2>{`Empresa: ${areas.length + 1} áreas`}</h2>
      {datos.secciones?.map((q) => <section key={q.id}><h3>{q.nombre}</h3><div className="lista-areas">{q.clientes.map((id) => datos.cartera.find((c) => c.id === id)).map((c) => <button key={c.id} className="de-cliente" onClick={() => entrar(c)}><strong>{c.nombre}</strong><small>{c.areas.length} áreas lo atienden</small><span className="entrar">Entrar a su sala</span></button>)}{!q.clientes.length && <p className="quieto">Sitio libre: todavía no hay ninguna.</p>}</div></section>)}
      <h3>Áreas</h3>
      <div className="lista-areas">
        <button style={{ '--a': d.color }} onClick={() => alElegir(d.id)}><strong>{d.nombre}</strong><small>{d.persona} · dirige todas las áreas</small></button>
        {areas.map((x) => <button key={x.id} className={x.agente ? '' : 'hueco'} style={{ '--a': x.color }} onClick={() => alElegir(x.id)}><strong>{x.numero && `${x.numero}. `}{x.nombre}</strong><small>{!x.agente ? `Por crear · jefe, ${cuantos(x)}` : `${x.agente.nombre} · ${x.puestos.length} puestos`}</small></button>)}
      </div>
      <section><h3>Tipos de puesto</h3><Leyenda tipos={tipos} /></section>
      <p className="nota">Toca un área para ver sus puestos. Los estados salen de las sesiones abiertas en esta laptop; donde no hay información dice «sin datos».</p>
    </div>
  );
}

/** El mismo organigrama, dibujado como esquema. */
function Esquema({ datos, elegido, alElegir }) {
  const { direccion: d, areas, tipos } = datos;
  return (
    <div className="organigrama">
      <button className="nodo dalonso" onClick={() => alElegir(d.id)}><strong>{d.nombre}</strong><small>{d.persona}</small></button>
      <div className="tallo" />
      <div className={`ramas ${areas.length > 5 ? 'con-vacias' : ''}`}>{areas.map((x) => (
        <section key={x.id} className={`rama ${x.agente ? '' : 'hueca'} ${elegido === x.id ? 'marcada' : ''}`} style={{ '--a': x.color }}>
          <h2><button onClick={() => alElegir(x.id)}>{x.numero && `${x.numero}. `}{x.nombre}</button></h2>
          {x.agente ? <button className="nodo nodo-jefe" onClick={() => alElegir(x.id)}><strong>{x.agente.nombre}</strong><small>{x.agente.aviso ?? 'Agente del área'}</small><small>{textoAgente(x.agente)}</small></button> : <button className="nodo nodo-jefe hueco" onClick={() => alElegir(x.id)}><strong>{x.jefe.nombre}</strong><small>Por crear</small></button>}
          {x.puestos.length > 0 && <div className="hijos">{x.puestos.map((q) => (
            <button key={q.id} className={`nodo ${q.tipo === 'X' ? 'hueco' : ''}`} title={q.funcion} onClick={() => alElegir(`${x.id}/${q.id}`)}><strong>{q.nombre}</strong><Tipo q={q} tipos={tipos} />{q.tipo !== 'C' && q.tipo !== 'X' && <small>{textoPuesto(q)}</small>}</button>))}</div>}
        </section>))}</div>
      <p className="nota">{'Lo punteado está por crear. NLURIN no es un área: es un cliente y tiene su propio espacio.'.replace('NLURIN', datos.cartera.map((c) => c.nombre).join(', '))}</p>
    </div>
  );
}

/** La clave llega una sola vez en la dirección, después de «#». Se guarda en este navegador y se borra de la dirección. */
function tomarClave() {
  const q = new URLSearchParams(location.hash.slice(1));
  for (const [k, v] of q) if (k === 'clave' || /^clave-[a-z0-9-]+$/.test(k)) localStorage.setItem(k, v);
  if (/^\d{4,5}$/.test(q.get('desde') ?? '')) sessionStorage.setItem('desde', q.get('desde')); // para poder volver
  if (location.hash) history.replaceState(null, '', location.pathname);
  return localStorage.getItem('clave') ?? '';
}
const CLAVE = tomarClave();
const DESDE = sessionStorage.getItem('desde');
const Volver = () => DESDE && <a className="boton-volver" href={`http://localhost:${DESDE}/`}>← Volver a la oficina</a>;
/** La dirección del espacio de un cliente, que es otro programa con su propia clave. */
function direccionDe(c) {
  const q = new URLSearchParams({ desde: location.port });
  const clave = localStorage.getItem(`clave-${c.id}`);
  if (clave) q.set('clave', clave);
  return `${c.enlace}#${q}`;
}

/** La sala de un cliente, en un marco. La oficina no puede leer lo que hay adentro; solo recibe el aviso de volver. */
function Sala({ cliente, volver }) {
  const marco = useRef(null);
  const [direccion] = useState(() => direccionDe(cliente)); // fija: si cambiara, la sala se volvería a cargar
  useEffect(() => {
    const oir = (e) => { if (e.source === marco.current?.contentWindow && e.origin === new URL(cliente.enlace).origin && e.data?.sala === 'volver') volver(); };
    addEventListener('message', oir);
    return () => removeEventListener('message', oir);
  }, [cliente.enlace, volver]);
  return <iframe ref={marco} className="marco-sala" src={direccion} title={`Sala de ${cliente.nombre}`} />;
}
const salir = () => history.back(); // entrar a una sala suma un paso: el botón «atrás» del navegador también vuelve

/** Encabezado fijo: de qué cliente, proyecto y servicio es lo que se ve, y quién responde. */
function Cuatro({ cliente }) {
  const datos = [['Cliente', cliente.nombre], ['Proyecto', cliente.proyecto], ['Servicios', cliente.servicios.map((x) => x.nombre).join(', ')], ['Responsable', cliente.responsable]];
  return <dl className="cuatro fijo">{datos.map(([k, v]) => <div key={k}><dt>{k}</dt><dd>{v}</dd></div>)}</dl>;
}

function App() {
  const [datos, setDatos] = useState(null);
  const [error, setError] = useState(null);
  const [forma, setForma] = useState(null);
  const [elegido, setElegido] = useState(null); // «direccion», «area» o «area/puesto»
  const [mensaje, setMensaje] = useState(null);
  const [nadie, setNadie] = useState(null); // lo que dice la caja mientras contestan, o si algo falló
  const [suena, setSuena] = useState(false);
  const [radio, setRadio] = useState(false); // empieza apagada cada vez que se abre la oficina
  // El video tiene que quedar a la vista: si la oficina está en pantalla completa sin el panel, se sale de ella.
  const alRadio = () => { if (!radio && document.fullscreenElement) document.exitFullscreen(); setRadio(!radio); };
  const [sala, setSala] = useState(() => history.state?.sala ?? null); // el cliente cuya sala se está viendo
  useEffect(() => { const f = (e) => setSala(e.state?.sala ?? null); addEventListener('popstate', f); return () => removeEventListener('popstate', f); }, []);
  const conRadio = useRef(false);
  conRadio.current = radio;
  const [, tic] = useState(0);
  const version = useRef(null);
  const logo = useRef(null);
  const cada = datos?.refrescoSegundos ?? 30;

  const cargar = useCallback(async () => {
    try {
      const r = await fetch('/api/estado', { headers: { 'x-clave': CLAVE }, signal: AbortSignal.timeout(20000) });
      const j = await r.json();
      if (r.status === 401) { setDatos(null); throw new Error('Esta oficina pide su clave. Ábrela con su archivo «Abrir…», en la carpeta OFICINA_MULTICLIENTE.'); }
      if (!r.ok) throw new Error(j.error);
      if (version.current && j.version !== version.current && !conRadio.current) { location.reload(); return; } // con la radio prendida espera, para no cortarla
      version.current ??= j.version;
      document.title = j.cliente ? `Sala de ${j.cliente.nombre}` : 'Oficina de la empresa';
      if (j.cliente?.logo) {
        logo.current ??= await fetch('/api/logo', { headers: { 'x-clave': CLAVE } }).then((x) => (x.ok ? x.blob() : null)).then((b) => b && URL.createObjectURL(b)).catch(() => null);
        j.cliente.logo = logo.current; // sin logo se escribe el nombre
      }
      setDatos(j); setError(null);
    } catch (e) {
      setError(e instanceof TypeError || e.name === 'TimeoutError' ? 'La oficina está cerrada. Ábrela otra vez con su archivo «Abrir…».' : e.message);
    }
  }, []);
  useEffect(() => { cargar(); const t = setInterval(cargar, cada * 1000); return () => clearInterval(t); }, [cargar, cada]);
  useEffect(() => { const t = setInterval(() => tic((n) => n + 1), 1000); return () => clearInterval(t); }, []);
  if (!datos) return <div className="vacio"><h1>Oficina multicliente</h1><p>{error ?? 'Leyendo los datos…'}</p><Volver /></div>;

  const { cliente } = datos;
  const [idArea, idPuesto] = (elegido ?? '').split('/');
  const area = datos.areas.find((x) => x.id === idArea);
  const seg = Math.max(0, Math.round((Date.now() - datos.fecha) / 1000));
  const volver = () => setElegido(null);
  const entrar = (c) => (c?.resumen ? (history.pushState({ sala: c.id }, ''), setSala(c.id)) : setNadie(`El espacio de ${c?.nombre ?? 'este cliente'} está apagado. Ciérralo todo y abre otra vez la oficina.`));
  // La gente está una sola vez, en la oficina grande. La sala de un cliente es solo su proyecto.
  const formas = cliente ? { proyecto: 'Proyecto', como: 'Cómo trabajamos' } : { oficina: 'Oficina', esquema: 'Esquema', cartera: 'Cartera', como: 'Cómo trabajamos' };
  const vista = forma ?? Object.keys(formas)[0];
  const enSala = datos.cartera?.find((c) => c.id === sala);
  const Pagina = enSala ? Sala : { cartera: Cartera, proyecto: Proyecto, como: ComoTrabajamos }[vista];
  return (
    <>
      {!enSala && <header className="barra">
        <Volver />
        <h1>Oficina de la empresa</h1>
        <nav aria-label="Secciones">{Object.entries(formas).map(([f, t]) => <button key={f} aria-current={vista === f ? 'page' : undefined} onClick={() => setForma(f)}>{t}</button>)}</nav>
        <span className="reloj" title={`Se actualiza cada ${cada} s`}>Leído hace {seg} s</span>
      </header>}
      {cliente && <Cuatro cliente={cliente} />}
      {(error || datos.avisos.length > 0) && <p className="aviso" role="alert">{[error, ...datos.avisos].filter(Boolean).join(' ')}{error && ' Lo que ves es la última lectura.'}</p>}
      <main className={`principal ${Pagina && !radio ? 'sola' : ''} ${enSala ? 'en-sala' : ''}`}>
        <div className="zona-principal">
          {enSala ? <Sala key={enSala.id} cliente={enSala} volver={salir} /> : Pagina ? <Pagina datos={datos} entrar={entrar} /> : vista === 'oficina' ? <Oficina datos={datos} elegido={idArea || null} alElegir={setElegido} mensaje={mensaje} avisar={setNadie} conversar={(texto, cerca) => pedirRespuesta(CLAVE, texto, cerca)} radio={radio} suena={suena} alRadio={alRadio} entrar={entrar} /> : <Esquema datos={datos} elegido={idArea} alElegir={setElegido} />}
        </div>
        {enSala && !radio && <button className="radio-en-sala" onClick={alRadio}>Prender la radio</button>}
        {(!Pagina || radio) && <aside className={`con-chat ${radio ? 'con-radio' : ''}`}>
          {Pagina ? null : area ? <PanelArea key={area.id} area={area} areas={datos.areas} elegido={idPuesto} tipos={datos.tipos} volver={volver} /> : elegido === 'direccion' ? <PanelDireccion d={datos.direccion} dueno={datos.dueno} volver={volver} /> : <ListaAreas datos={datos} alElegir={setElegido} entrar={entrar} />}
          {radio && <Radio key="radio" apagar={() => setRadio(false)} alSonar={setSuena} />}
          {!Pagina && <CajaOficina decir={(texto) => { setMensaje({ texto, fecha: Date.now() }); setForma('oficina'); }} aviso={nadie} />}
        </aside>}
      </main>
    </>
  );
}

createRoot(document.getElementById('raiz')).render(<App />);
