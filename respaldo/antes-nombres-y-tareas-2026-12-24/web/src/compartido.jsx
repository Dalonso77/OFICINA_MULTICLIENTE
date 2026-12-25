// Lo que usan el chat y los pendientes: la lista de jefes, la lectura en vivo y el paso de copiar y abrir.
import { useCallback, useEffect, useState } from 'react';
import { COLOR, ETIQUETA } from './comun.js';

const CADA = 3000;
export const igual = (t) => t.replace(/[*`#]/g, '').replace(/\s+/g, ' ').trim();

/** Como useState, pero sobrevive a recargar la página. Se guarda solo en este navegador. */
export function useGuardado(clave, inicial) {
  const [valor, setValor] = useState(() => { try { return JSON.parse(localStorage.getItem(clave)) ?? inicial; } catch { return inicial; } });
  useEffect(() => { try { localStorage.setItem(clave, JSON.stringify(valor)); } catch { /* sin espacio: sigue en memoria */ } }, [clave, valor]);
  return [valor, setValor];
}

/** Lee la sesión de un agente cada 3 segundos. */
export function useSesion(id) {
  const [datos, setDatos] = useState(null);
  const [error, setError] = useState(null);
  const cargar = useCallback(async (senal) => {
    try {
      const r = await fetch(`/api/chat?agente=${encodeURIComponent(id)}`, { signal: senal });
      const j = await r.json();
      if (!r.ok) throw new Error(j.error);
      setDatos({ id, ...j }); setError(null);
    } catch (e) { if (e.name !== 'AbortError') setError(e instanceof TypeError ? 'La oficina está cerrada. Ábrela otra vez para seguir.' : e.message); }
  }, [id]);
  useEffect(() => {
    const corte = new AbortController();
    setError(null);
    cargar(corte.signal);
    const t = setInterval(() => { if (!document.hidden) cargar(corte.signal); }, CADA);
    return () => { clearInterval(t); corte.abort(); };
  }, [cargar]);
  return [datos?.id === id ? datos : null, error];
}

export const abrirSesion = (enlace) => { if (enlace.tipo === 'web') window.open(enlace.url, '_blank', 'noopener'); else window.location.href = enlace.url; };

/** Copia el texto y abre la sesión. Devuelve [si se copió, aviso]. */
export async function copiarYAbrir(texto, nombre, enlace) {
  try { await navigator.clipboard.writeText(texto); } catch { return [false, 'No pude copiar el mensaje. Haz clic en esta página y prueba otra vez.']; }
  if (!enlace) return [true, `Copiado. La sesión de ${nombre} no tiene enlace: ábrela tú en Claude Code, pega con Ctrl+V y presiona Enter.`];
  abrirSesion(enlace);
  return [true, `Copiado. En la sesión de ${nombre}, pega con Ctrl+V y presiona Enter.`];
}

export const elegirAgente = (datos, elegido) => datos.agentes.find((x) => x.id === elegido) ?? datos.agentes.find((x) => x.espera) ?? datos.agentes[0];

export function Contactos({ datos, id, setElegido, Cara, titulo, children }) {
  return (
    <nav className="contactos" aria-label={titulo}>
      <h2>{titulo}</h2>
      {datos.agentes.map((x) => (
        <button key={x.id} aria-current={x.id === id ? 'true' : undefined} onClick={() => setElegido(x.id)} style={{ '--a': x.color, '--c': COLOR[x.estado] }}>
          <Cara aspecto={x.aspecto} color={x.color} tam={42} />
          <span><strong>{x.nombre}</strong><small className="estado"><i />{x.espera ? 'Te espera' : ETIQUETA[x.estado]}</small></span>
          {x.espera && <b className="cuantos">{x.espera.total}</b>}
        </button>
      ))}
      {children}
    </nav>
  );
}

export function Encabezado({ a, sesion, Cara, children }) {
  const estado = sesion?.estado ?? a.estado;
  return (
    <header style={{ '--c': COLOR[estado] }}><Cara aspecto={a.aspecto} color={a.color} tam={44} />
      <div><h2>{a.nombre}</h2><span className="estado"><i />{estado === 'esperando' ? 'Esperando tu respuesta' : estado === 'trabajando' ? `Trabajando · ${sesion?.detalle ?? a.detalle}` : ETIQUETA[estado]}</span></div>
      {children}
      {sesion?.enlace && <button className="boton suave" onClick={() => abrirSesion(sesion.enlace)}>Abrir su sesión</button>}
    </header>
  );
}
