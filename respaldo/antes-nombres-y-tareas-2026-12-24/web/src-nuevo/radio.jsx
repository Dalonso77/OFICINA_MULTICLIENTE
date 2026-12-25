// La radio de la zona de café: el video de YouTube en chico, el volumen y la casilla del enlace. Empieza siempre apagada.
import { useEffect, useRef, useState } from 'react';
import { leerEnlace } from './enlace.js';

const GUARDADO = 'radio';
// El playlist que eligió Diego el 24/12. Se cambia en la casilla.
const INICIAL = { lista: 'PLGJe_ufrJni6egR1HLeqhsFQeMTB4CNPy', video: 'gkr_KzjaUY4', indice: 0 };
const leer = () => { try { return JSON.parse(localStorage.getItem(GUARDADO)) ?? {}; } catch { return {}; } };
const guardar = (x) => localStorage.setItem(GUARDADO, JSON.stringify({ ...leer(), ...x }));
// La misma oficina, con su otro nombre: para el navegador es otro sitio, y YouTube no puede ver las claves de esta página.
const SITIO = `http://${location.hostname === 'localhost' ? '127.0.0.1' : 'localhost'}:${location.port}`;
const TEXTO = {
  cargando: 'Buscando la música…', pausa: 'En pausa. Toca ▶ en el video para seguir.',
  noempezo: 'No empezó. Toca ▶ en el video. Si no hay nada, revisa que el playlist sea público.',
  sininternet: 'No hay internet o YouTube no responde. Revisa la conexión y vuelve a prender la radio.',
  prohibido: 'No se puede poner: el playlist no existe, es privado o YouTube no lo deja sonar fuera de su página. Prueba con otro.',
  noexiste: 'Ese playlist no existe o es privado. Prueba con otro enlace.',
  otro: 'YouTube no pudo poner esta música. Prueba con otro enlace.',
};

export function Radio({ apagar, alSonar }) {
  const marco = useRef(null);
  const [puesta, setPuesta] = useState(() => { const r = leer(); return r.lista || r.video ? r : INICIAL; });
  const [volumen, setVolumen] = useState(() => leer().volumen ?? 40);
  const [enlace, setEnlace] = useState('');
  const [cambiar, setCambiar] = useState(!puesta);
  const [estado, setEstado] = useState('cargando');
  const [titulo, setTitulo] = useState('');
  const [error, setError] = useState(null);
  const pedir = (x) => marco.current?.contentWindow?.postMessage(x, SITIO);
  const ahora = useRef(null);
  ahora.current = { puesta, volumen };
  const poner = () => { const { puesta: q, volumen: v } = ahora.current; if (q) pedir({ hacer: 'poner', lista: q.lista ?? null, video: q.lista && q.indice ? null : q.video ?? null, indice: q.indice ?? 0, volumen: v }); };

  useEffect(() => {
    const oir = (e) => {
      if (e.origin !== SITIO || e.source !== marco.current?.contentWindow || !e.data?.radio) return;
      const x = e.data;
      if (x.estado === 'lista') { poner(); return; }
      setEstado(x.estado === 'error' ? x.motivo : x.estado);
      if (x.estado === 'sonando') { setTitulo(x.titulo); guardar({ indice: x.indice }); }
    };
    addEventListener('message', oir);
    return () => removeEventListener('message', oir);
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => { alSonar(estado === 'sonando'); return () => alSonar(false); }, [estado, alSonar]);

  const usar = (e) => {
    e.preventDefault();
    const r = leerEnlace(enlace);
    if (r.error) { setError(r.error); return; }
    const nueva = { ...r, indice: 0 };
    guardar(nueva);
    ahora.current = { puesta: nueva, volumen };
    setPuesta(nueva); setEstado('cargando'); setTitulo(''); setError(null); setEnlace(''); setCambiar(false);
    if (marco.current) poner(); // si el reproductor recién aparece, pide solo su música
  };
  const subir = (e) => { const v = Number(e.target.value); setVolumen(v); guardar({ volumen: v }); pedir({ hacer: 'volumen', volumen: v }); };

  return (
    <section className="radio" aria-label="Radio de la oficina">
      <header><b>Radio</b>{puesta && !cambiar && <button className="enlace" onClick={() => { setCambiar(true); setError(null); }}>Cambiar playlist</button>}<button className="boton suave" onClick={apagar}>Apagar</button></header>
      {puesta && <iframe ref={marco} src={`${SITIO}/radio`} title="Reproductor de YouTube" allow="autoplay; encrypted-media; fullscreen" />}
      {puesta && <p className="suena" role="status">{estado === 'sonando' ? `Suena: ${titulo || 'música de YouTube'}` : TEXTO[estado]}</p>}
      {puesta && <label className="volumen">Volumen<input type="range" min="0" max="100" step="5" value={volumen} onChange={subir} /></label>}
      {(cambiar || !puesta) && <form onSubmit={usar}>
        <label htmlFor="playlist">Enlace del playlist de YouTube</label>
        <div><input id="playlist" autoComplete="off" autoFocus placeholder="Pégalo aquí" value={enlace} onChange={(e) => setEnlace(e.target.value)} /><button className="boton" disabled={!enlace.trim()}>Poner</button></div>
        {error && <p className="malo" role="alert">{error}</p>}
        {puesta && <button type="button" className="enlace" onClick={() => setCambiar(false)}>Dejar el que está</button>}
      </form>}
    </section>
  );
}
