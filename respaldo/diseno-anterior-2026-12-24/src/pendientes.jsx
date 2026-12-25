// Los pendientes de un solo jefe: cada pregunta con su respuesta, y el trabajo que mostró para comparar antes de escoger.
import { useEffect, useMemo, useRef, useState } from 'react';
import { hace } from './comun.js';
import { Contactos, Encabezado, copiarYAbrir, elegirAgente, useSesion } from './compartido.jsx';

const NOMBRE_TIPO = { foto: 'Foto', video: 'Video', audio: 'Audio', pdf: 'PDF', texto: 'Texto' };

function Contenido({ f, url, grande }) {
  const [texto, setTexto] = useState(null);
  useEffect(() => {
    if (f.tipo !== 'texto' || !grande) return undefined;
    const corte = new AbortController();
    fetch(url, { signal: corte.signal }).then((r) => (r.ok ? r.text() : Promise.reject(new Error()))).then(setTexto).catch((e) => { if (e.name !== 'AbortError') setTexto('No pude abrir este texto.'); });
    return () => corte.abort();
  }, [f.tipo, url, grande]);
  if (f.tipo === 'foto') return <img src={url} alt={f.nombre} loading="lazy" />;
  if (f.tipo === 'video') return <video src={url} controls={grande} preload="metadata" playsInline aria-label={f.nombre} />;
  if (f.tipo === 'audio') return <audio src={url} controls preload="none" aria-label={f.nombre} />;
  if (f.tipo === 'texto' && grande) return <pre tabIndex={0}>{texto ?? 'Abriendo…'}</pre>;
  if (f.tipo === 'pdf' && grande) return <p><a href={url} target="_blank" rel="noreferrer">Abrir el PDF en otra pestaña</a></p>;
  return <span className="hoja" aria-hidden="true">{NOMBRE_TIPO[f.tipo]}</span>;
}

/** Miniaturas del material; al tocar una se abre en grande. */
function Material({ lista, urlDe, alAbrir }) {
  return (
    <div className="material">
      {lista.map((f) => (
        f.tipo === 'audio'
          ? <figure key={f.id}><Contenido f={f} url={urlDe(f)} /><figcaption>{f.nombre}</figcaption></figure>
          : <button type="button" key={f.id} onClick={() => alAbrir(f)} title={f.nombre}><Contenido f={f} url={urlDe(f)} /><span>{NOMBRE_TIPO[f.tipo]} · {f.nombre}</span></button>
      ))}
    </div>
  );
}

/** Ver en grande, de a uno o dos lado a lado. */
function Visor({ lista, inicio, urlDe, cerrar }) {
  const dialogo = useRef(null);
  const [lados, setLados] = useState([inicio.id]);
  useEffect(() => { const d = dialogo.current; d.showModal(); return () => d.close(); }, []);
  const dos = lados.length === 2;
  const cambiar = (k, id) => setLados((l) => l.map((x, i) => (i === k ? id : x)));
  const comparar = () => setLados((l) => (dos ? [l[0]] : [l[0], (lista.find((f) => f.id !== l[0] && f.tipo === lista.find((x) => x.id === l[0]).tipo) ?? lista.find((f) => f.id !== l[0])).id]));
  return (
    <dialog ref={dialogo} className="visor" onClose={cerrar} aria-label="Ver el trabajo">
      <div className="visor-barra">
        <strong>Ver el trabajo</strong>
        {lista.length > 1 && <button className="boton suave" onClick={comparar}>{dos ? 'Ver uno solo' : 'Comparar lado a lado'}</button>}
        <button className="boton suave" onClick={cerrar}>Cerrar</button>
      </div>
      <div className={`lados ${dos ? 'dos' : ''}`}>
        {lados.map((id, k) => {
          const f = lista.find((x) => x.id === id) ?? lista[0];
          return (
            <section key={k}>
              {lista.length > 1 && <select aria-label={dos ? `Trabajo ${k + 1}` : 'Trabajo'} value={f.id} onChange={(e) => cambiar(k, e.target.value)}>{lista.map((x) => <option key={x.id} value={x.id}>{NOMBRE_TIPO[x.tipo]} · {x.nombre}</option>)}</select>}
              <div className="pieza" key={f.id}><Contenido f={f} url={urlDe(f)} grande /></div>
              {f.nota && <p className="quieto">{f.nota}</p>}
            </section>
          );
        })}
      </div>
    </dialog>
  );
}

const respuestaDe = (r) => [r?.opcion && `Elijo ${r.opcion}.`, r?.texto?.trim()].filter(Boolean).join(' ');

function Pregunta({ q, n, borrador, cambiar, material, urlDe, alAbrir }) {
  const elegir = (o) => { const x = `${o.letra}) ${o.titulo ?? o.texto}`.replace(/\.$/, ''); cambiar({ ...borrador, opcion: borrador?.opcion === x ? null : x }); };
  return (
    <li className={respuestaDe(borrador) ? 'pregunta lista' : 'pregunta'}>
      <h4 id={`p-${q.id}`}><b>{n}</b>{q.pregunta}</h4>
      {q.detalle && <p className="quieto">{q.detalle}</p>}
      {q.opciones && (
        <div className="opciones" role="group" aria-labelledby={`p-${q.id}`}>
          {q.opciones.map((o) => {
            const suyo = material.filter((f) => o.material?.includes(f.id));
            const activa = borrador?.opcion?.startsWith(`${o.letra})`) ?? false;
            return (
              <article key={o.letra} className={activa ? 'activa' : ''}>
                <strong><b>{o.letra}</b>{o.titulo}</strong>
                {o.texto && <p>{o.texto}</p>}
                {suyo.length > 0 && <Material lista={suyo} urlDe={urlDe} alAbrir={alAbrir} />}
                <button type="button" className="boton suave" aria-pressed={activa} onClick={() => elegir(o)}>{activa ? 'Elegida' : `Elegir ${o.letra}`}</button>
              </article>
            );
          })}
        </div>
      )}
      <textarea aria-labelledby={`p-${q.id}`} rows={1} maxLength={3000} placeholder={q.opciones ? 'Agrega un comentario, si quieres…' : 'Tu respuesta…'} value={borrador?.texto ?? ''} onChange={(e) => cambiar({ ...borrador, texto: e.target.value })} />
    </li>
  );
}

/** Qué pasó con lo último que Dalonso le respondió. */
function Avance({ nombre, ultima, sesion }) {
  const d = ultima.despues;
  const termino = d?.final;
  return (
    <section className="avance">
      <h3>Cómo avanza con lo que le respondiste</h3>
      <ol>
        <li className="hecho">Recibió {ultima.pares.length === 1 ? 'tu respuesta' : `tus ${ultima.pares.length} respuestas`} · {hace(ultima.fecha)}</li>
        <li className={termino ? 'hecho' : sesion.estado === 'trabajando' ? 'ahora' : ''}>{termino ? 'Terminó este avance' : sesion.estado === 'trabajando' ? `Trabajando: ${sesion.detalle}` : 'Todavía no empieza'}</li>
        <li className={termino ? 'hecho' : ''}>{termino ? `Te contestó · ${hace(d.fecha)}` : 'Falta que te conteste'}</li>
      </ol>
      {d && <details open={termino}><summary>{termino ? `Lo que contestó ${nombre}` : 'Lo último que contó'}</summary><p className="largo">{d.texto}</p></details>}
      <details><summary>Lo que le respondiste</summary><ul>{ultima.pares.map((p) => <li key={p.pregunta}>{p.pregunta} <strong>{p.respuesta}</strong></li>)}</ul></details>
    </section>
  );
}

export function PanelPendientes({ datos, elegido, setElegido, respuestas, setRespuestas, porPegar, setPorPegar, verChat, Cara }) {
  const a = elegirAgente(datos, elegido);
  const { id } = a;
  const [sesion, error] = useSesion(id);
  const [aviso, setAviso] = useState(null);
  const [visor, setVisor] = useState(null); // { lista, inicio }
  useEffect(() => { setAviso(null); setVisor(null); }, [id]);
  const llegada = sesion?.pendientes.ultima?.fecha;
  useEffect(() => setAviso(null), [llegada]); // ya llegaron: el aviso de pegar sobra

  const grupos = sesion?.pendientes.grupos ?? [];
  const ultima = sesion?.pendientes.ultima ?? null;
  const mias = respuestas[id] ?? {};
  const cambiar = (q) => (r) => { setAviso(null); setRespuestas((x) => ({ ...x, [id]: { ...x[id], [q.id]: r } })); };
  const abiertas = grupos.flatMap((g) => g.preguntas.filter((q) => !q.recibida));
  const respondidas = abiertas.filter((q) => respuestaDe(mias[q.id]));
  const actuales = grupos[0]?.preguntas.filter((q) => !q.recibida) ?? [];
  const enviadas = useMemo(() => (porPegar[id] ?? []).filter((m) => m.ids && !(ultima && ultima.fecha > m.fecha - 60_000)), [porPegar, id, ultima]);

  // Cuando el agente recibe una respuesta, su borrador ya no hace falta.
  const recibidas = grupos.flatMap((g) => g.preguntas.filter((q) => q.recibida).map((q) => q.id)).join();
  useEffect(() => {
    if (!recibidas) return;
    const ya = new Set(recibidas.split(','));
    setRespuestas((x) => (Object.keys(x[id] ?? {}).some((k) => ya.has(k)) ? { ...x, [id]: Object.fromEntries(Object.entries(x[id]).filter(([k]) => !ya.has(k))) } : x));
  }, [recibidas, id, setRespuestas]);

  const enviar = async () => {
    const texto = `Respuestas de Dalonso a tus pendientes:\n\n${respondidas.map((q, i) => `${i + 1}. Pregunta: ${q.clave}\nRespuesta: ${respuestaDe(mias[q.id])}`).join('\n\n')}`;
    const [bien, nota] = await copiarYAbrir(texto, a.nombre, sesion?.enlace);
    setAviso(nota);
    if (bien) setPorPegar((p) => ({ ...p, [id]: [...(p[id] ?? []).filter((m) => !m.ids), { texto, fecha: Date.now(), ids: respondidas.map((q) => q.id) }] }));
  };
  const urlDe = (f) => `/api/material?agente=${encodeURIComponent(id)}&id=${f.id}`;

  const bloque = (g, antes) => {
    const faltan = g.preguntas.filter((q) => !q.recibida);
    if (!faltan.length) return null;
    const enOpciones = new Set(g.preguntas.flatMap((q) => q.opciones ?? []).flatMap((o) => o.material ?? []));
    const general = g.material.filter((f) => !enOpciones.has(f.id));
    const alAbrir = (f) => setVisor({ lista: g.material.filter((x) => x.tipo !== 'audio'), inicio: f });
    return (
      <section key={g.fecha} className="grupo">
        <h3>{antes ? 'Preguntas de antes' : 'Lo que te pregunta ahora'} <small>{hace(g.fecha)}</small></h3>
        {antes ? <p className="quieto">Puede que ya las hayas respondido. Contesta solo las que sigan abiertas.</p>
          : g.escribioDespues && <p className="quieto">Después de estas preguntas le llegó otro mensaje, tuyo o del coordinador. Quizá alguna ya esté respondida.</p>}
        {(general.length > 0 || g.enlaces.length > 0) && (
          <div className="trabajo"><h4>El trabajo que te muestra{g.materialDeAntes ? ' (lo envió antes)' : ''}</h4>
            {general.length > 0 && <Material lista={general} urlDe={urlDe} alAbrir={alAbrir} />}
            {g.enlaces.map((u) => <p key={u}><a href={u} target="_blank" rel="noreferrer">Abrir la página de prueba</a> <span className="quieto">(solo si {a.nombre} la tiene encendida)</span></p>)}
          </div>
        )}
        <ol>{faltan.map((q, i) => (
          <div key={q.id} role="none">{q.tema && q.tema !== faltan[i - 1]?.tema && <p className="tema">{q.tema}</p>}
            <Pregunta q={q} n={i + 1} borrador={mias[q.id]} cambiar={cambiar(q)} material={g.material} urlDe={urlDe} alAbrir={alAbrir} /></div>
        ))}</ol>
        <details><summary>Ver el mensaje completo de {a.nombre}</summary><p className="largo">{g.texto}</p></details>
      </section>
    );
  };

  const s = sesion?.enSesion;
  return (
    <div className="chat">
      <Contactos {...{ datos, id, setElegido, Cara }} titulo="Pendientes de cada jefe"><p className="quieto">Lo que escribes aquí es solo para el jefe elegido.</p></Contactos>
      <section className="conversacion" style={{ '--a': a.color }}>
        <Encabezado {...{ a, sesion, Cara }}><button className="boton suave" onClick={() => verChat(id)}>Ver su chat</button></Encabezado>
        <div className="mensajes lista-pendientes" key={id}>
          {!sesion && !error && <p className="quieto">Leyendo sus pendientes…</p>}
          {s && <section className="grupo"><h3>Se responde en su sesión</h3>
            {s.permiso && <p>Te pide permiso para: {s.permiso}</p>}
            {s.preguntas.map((q) => <div key={q.pregunta}><h4>{q.pregunta}</h4><div className="opciones">{q.opciones.map((o) => <article key={o.titulo}><strong>{o.titulo}</strong><p>{o.texto}</p></article>)}</div></div>)}
            <p className="quieto">Los permisos y las preguntas con botones solo se pueden contestar allí. Usa «Abrir su sesión».</p></section>}
          {ultima && <Avance nombre={a.nombre} ultima={ultima} sesion={sesion} />}
          {sesion && !actuales.length && !s && <p className="quieto">{a.nombre} no tiene preguntas nuevas para ti.</p>}
          {grupos.map((g, i) => (i === 0 ? bloque(g, false) : null))}
          {grupos.slice(1).some((g) => g.preguntas.some((q) => !q.recibida)) && <details className="antes"><summary>Preguntas de antes que quizá siguen abiertas ({grupos.slice(1).reduce((n, g) => n + g.preguntas.filter((q) => !q.recibida).length, 0)})</summary>{grupos.slice(1).map((g) => bloque(g, true))}</details>}
        </div>
        {abiertas.length > 0 && (
          <div className="enviar-pendientes">
            <p role="status">{error ?? aviso ?? (enviadas.length ? 'Ya copiaste respuestas, pero todavía no llegan a su sesión. Falta pegarlas con Ctrl+V y presionar Enter.' : respondidas.length ? 'Se abre su sesión: pegas con Ctrl+V y presionas Enter. Para aprobar algo, escribe «confirmo».' : 'Responde las que quieras; las demás se quedan aquí.')}</p>
            <button className="boton" disabled={!respondidas.length} onClick={enviar}>{enviadas.length ? 'Copiar otra vez' : 'Copiar y abrir'}{respondidas.length > 0 && ` · ${respondidas.length} ${respondidas.length === 1 ? 'respuesta' : 'respuestas'}`}</button>
          </div>
        )}
      </section>
      {visor && <Visor {...visor} urlDe={urlDe} cerrar={() => setVisor(null)} />}
    </div>
  );
}
