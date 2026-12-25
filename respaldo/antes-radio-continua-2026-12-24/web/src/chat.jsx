// Chat con cada agente, en su pestaña. Las respuestas se leen de la sesión; lo que escribe Dalonso se copia y él lo pega allí.
import { useLayoutEffect, useRef, useState } from 'react';
import { COLOR, hace } from './comun.js';
import { Contactos, Encabezado, copiarYAbrir, elegirAgente, igual, useSesion } from './compartido.jsx';

function Caja({ nombre, texto, escribir, enviar, ayuda }) {
  return (
    <>
      <form onSubmit={(e) => { e.preventDefault(); enviar(); }}>
        <textarea id="mensaje" aria-label={`Mensaje para ${nombre}`} placeholder={`Escribe a ${nombre}…`} maxLength={8000} rows={2} value={texto} onChange={(e) => escribir(e.target.value)}
          onKeyDown={(e) => { if (e.key === 'Enter' && !e.shiftKey && !e.nativeEvent.isComposing) { e.preventDefault(); enviar(); } }} />
        <button className="boton" disabled={!texto.trim()}>Copiar y abrir</button>
      </form>
      <p className="ayuda" role="status">{ayuda}</p>
    </>
  );
}

/** Mensajes y caja para escribir. */
function Conversacion({ a, sesion, error, borradores, setBorradores, porPegar, setPorPegar, children }) {
  const { id } = a;
  const [aviso, setAviso] = useState(null);
  const caja = useRef(null);
  const todos = sesion?.mensajes ?? [];
  const mensajes = todos;
  // Un mensaje deja de estar «por pegar» cuando aparece en la sesión del agente.
  const sueltos = (porPegar[id] ?? []).filter((m) => !todos.some((x) => x.de === 'dalonso' && x.fecha > m.fecha - 60000 && igual(x.texto).includes(igual(m.texto).slice(0, 2000))));
  const ultima = `${mensajes.at(-1)?.fecha}|${mensajes.length}|${sueltos.length}`;
  const vista = useRef(false);
  useLayoutEffect(() => { // baja solo si ya estaba abajo o si recién se abre
    const m = caja.current;
    if (!vista.current || m.scrollHeight - m.scrollTop - m.clientHeight < 260) m.scrollTop = m.scrollHeight;
    if (mensajes.length) vista.current = true;
  }, [ultima]); // eslint-disable-line react-hooks/exhaustive-deps

  const copiar = async (t) => { const [bien, nota] = await copiarYAbrir(t, a.nombre, sesion?.enlace); setAviso(nota); return bien; };
  const texto = borradores[id] ?? '';
  const escribir = (t) => { setAviso(null); setBorradores((b) => ({ ...b, [id]: t })); };
  const enviar = async () => {
    const t = texto.trim();
    if (!t || !(await copiar(t))) return;
    setPorPegar((q) => ({ ...q, [id]: [...sueltos, { texto: t, fecha: Date.now() }] }));
    setBorradores((b) => ({ ...b, [id]: '' }));
  };
  const quitar = (m) => setPorPegar((q) => ({ ...q, [id]: (q[id] ?? []).filter((x) => x !== m) }));
  return (
    <>
      <div className="mensajes" ref={caja} role="log" tabIndex={0} aria-label={`Conversación con ${a.nombre}`}>
        {!sesion && !error && <p className="quieto">Leyendo la conversación…</p>}
        {sesion && !mensajes.length && <p className="quieto">Todavía no hay mensajes recientes.</p>}
        {mensajes.map((m, i) => (
          <article key={`${m.fecha}-${i}`} className={`${m.de} ${m.final ? '' : 'en-curso'} ${m.enTuNombre ? 'en-tu-nombre' : ''}`}>
            <small>{m.de !== 'dalonso' ? a.nombre : m.enTuNombre ? 'Enviado en tu nombre' : 'Tú'} · {m.final ? hace(m.fecha) : 'sigue trabajando'}</small><p>{m.texto}</p>
          </article>
        ))}
        {sueltos.map((m) => (
          <article key={m.fecha} className="dalonso por-pegar"><small>Tú · falta pegarlo en su sesión</small><p>{m.texto}</p>
            <div><button className="enlace" onClick={() => copiar(m.texto)}>Copiar y abrir otra vez</button><button className="enlace" onClick={() => quitar(m)}>Quitar</button></div></article>
        ))}
      </div>
      {children}
      <Caja nombre={a.nombre} {...{ texto, escribir, enviar }} ayuda={error ?? aviso ?? 'Enter copia tu mensaje y abre su sesión: allí pegas con Ctrl+V y presionas Enter.'} />
    </>
  );
}

export function Chat({ datos, elegido, setElegido, verPendientes, Cara, ...resto }) {
  const a = elegirAgente(datos, elegido);
  const { id } = a;
  const [sesion, error] = useSesion(id);
  const estado = sesion?.estado ?? a.estado;
  const espera = sesion ? sesion.espera : a.espera;
  return (
    <div className="chat">
      <Contactos {...{ datos, id, setElegido, Cara }} titulo="Agentes">{datos.enlaceCoordinador && <p className="quieto"><a className="enlace" href={datos.enlaceCoordinador} target="_blank" rel="noopener noreferrer">Abrir el chat del coordinador</a></p>}</Contactos>
      <section className="conversacion" style={{ '--a': a.color, '--c': COLOR[estado] }}>
        <Encabezado {...{ a, sesion, Cara }} />
        <Conversacion key={id} {...{ a, sesion, error, ...resto }}>
          {espera && <div className="te-espera"><strong>{estado === 'desconectado' ? 'Quedó esperando tu respuesta' : 'Espera tu respuesta'}</strong><p>{espera.frase}</p><button className="enlace" onClick={() => verPendientes(id)}>Responder sus pendientes uno por uno</button></div>}
        </Conversacion>
      </section>
    </div>
  );
}
