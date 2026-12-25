// Reunión de directorio: un solo mensaje para todos los jefes. Se copia una vez por jefe y Dalonso lo pega en cada sesión.
import { useEffect, useState } from 'react';
import { COLOR, ETIQUETA, hace } from './comun.js';
import { copiarYAbrir, igual, useSesion } from './compartido.jsx';

/** Un jefe convocado: si ya recibió el mensaje y qué respondió. */
function Convocado({ a, reunion, anotar, siguiente, hablarCon, Cara }) {
  const [sesion, error] = useSesion(a.id);
  const [aviso, setAviso] = useState(null);
  const recibido = reunion.recibidos[a.id];
  const llego = sesion?.mensajes.find((m) => m.de === 'dalonso' && m.fecha > reunion.fecha - 60000 && igual(m.texto).includes(igual(reunion.texto).slice(0, 2000)))?.fecha;
  useEffect(() => { if (llego && !recibido) { anotar('recibidos', a.id, llego); setAviso(null); } }, [llego, recibido]); // eslint-disable-line react-hooks/exhaustive-deps
  const respuesta = recibido && sesion?.mensajes.filter((m) => m.de !== 'dalonso' && m.final && m.fecha > recibido).at(-1);
  const copiado = reunion.copiados[a.id];
  const copiar = async () => { const [bien, nota] = await copiarYAbrir(reunion.texto, a.nombre, sesion?.enlace); setAviso(nota); if (bien) anotar('copiados', a.id, Date.now()); };
  const paso = respuesta ? ['Respondió', COLOR.trabajando] : recibido ? ['Lo recibió', COLOR.libre] : copiado ? ['Falta pegarlo', COLOR.esperando] : ['Sin enviar', '#8a97a3'];
  return (
    <li style={{ '--a': a.color, '--c': paso[1] }}>
      <div className="quien"><Cara aspecto={a.aspecto} color={a.color} tam={36} /><strong>{a.nombre}</strong><span className="estado"><i />{paso[0]}</span></div>
      {!recibido && <button className={`boton ${siguiente ? '' : 'suave'}`} disabled={!sesion} onClick={copiar}>{copiado ? 'Copiar y abrir otra vez' : `Copiar y abrir ${a.nombre}`}</button>}
      {!recibido && a.estado === 'desconectado' && <p className="quieto">Su sesión está cerrada: ábrela primero en Claude Code.</p>}
      {recibido && !respuesta && <p className="quieto">Todavía no responde.</p>}
      {respuesta && <><p className="respuesta">{respuesta.texto}</p><button className="enlace" onClick={() => hablarCon(a.id)}>Ver su chat · {hace(respuesta.fecha)}</button></>}
      {(error ?? aviso) && <p className="quieto" role="status">{error ?? aviso}</p>}
    </li>
  );
}

export function PanelDirectorio({ datos, reunion, setReunion, borradores, setBorradores, hablarCon, volver, Cara }) {
  const [fuera, setFuera] = useState([]); // jefes que esta vez no van
  const texto = borradores.directorio ?? '';
  const para = datos.agentes.filter((a) => !fuera.includes(a.id));
  const anotar = (que, id, valor) => setReunion((r) => r && { ...r, [que]: { ...r[que], [id]: valor } });
  const reunir = (e) => {
    e?.preventDefault();
    if (!texto.trim() || !para.length) return;
    setReunion({ texto: texto.trim(), fecha: Date.now(), para: para.map((a) => a.id), copiados: {}, recibidos: {} });
    setBorradores((b) => ({ ...b, directorio: '' }));
  };
  const convocados = reunion ? datos.agentes.filter((a) => reunion.para.includes(a.id)) : [];
  const siguiente = convocados.find((a) => !reunion.recibidos[a.id] && !reunion.copiados[a.id])?.id;
  const llegaron = convocados.filter((a) => reunion.recibidos[a.id]).length;
  return (
    <div className="detalle reunion">
      <button className="volver" onClick={volver}>← Pendientes</button>
      <header><div><h2>Directorio</h2><p>{reunion ? `${llegaron} de ${convocados.length} recibieron tu mensaje` : 'Un mensaje para todos los jefes'}</p></div></header>
      {!reunion ? (
        <form onSubmit={reunir}>
          <fieldset><legend>¿Quiénes van?</legend>{datos.agentes.map((a) => <label key={a.id} style={{ '--c': COLOR[a.estado] }}><input type="checkbox" checked={!fuera.includes(a.id)} onChange={() => setFuera((f) => (f.includes(a.id) ? f.filter((x) => x !== a.id) : [...f, a.id]))} /><strong>{a.nombre}</strong><span className="estado"><i />{ETIQUETA[a.estado]}</span></label>)}</fieldset>
          <textarea id="mensaje-directorio" aria-label="Mensaje para todos los jefes" placeholder="Escribe a todos…" maxLength={8000} rows={5} value={texto} onChange={(e) => setBorradores((b) => ({ ...b, directorio: e.target.value }))}
            onKeyDown={(e) => { if (e.key === 'Enter' && !e.shiftKey && !e.nativeEvent.isComposing) reunir(e); }} />
          <button className="boton" disabled={!texto.trim() || !para.length}>Reunir a {para.length === 1 ? para[0].nombre : `${para.length} jefes`}</button>
          <p className="quieto">Se envía a uno por uno: copias, pegas en su sesión con Ctrl+V y presionas Enter. El coordinador te acompaña en la sala, pero no recibe este mensaje.</p>
        </form>
      ) : (
        <>
          <section><h3>Tu mensaje</h3><p className="dicho">{reunion.texto}</p></section>
          <ol>{convocados.map((a) => <Convocado key={a.id} {...{ a, reunion, anotar, hablarCon, Cara }} siguiente={a.id === siguiente} />)}</ol>
          <button className="boton suave" onClick={() => setReunion(null)}>Terminar la reunión</button>
        </>
      )}
    </div>
  );
}
