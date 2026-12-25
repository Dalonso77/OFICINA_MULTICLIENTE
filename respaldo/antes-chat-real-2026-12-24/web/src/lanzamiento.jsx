// Tablero del lanzamiento: lo que dice ORDENES.md, sin agregar nada.
import { diasPara } from './medidas.js';

export const PASOS = { listo: ['Listo', '#62cf93'], 'en curso': ['En curso', '#7dbcf5'], 'te espera': ['Te espera', '#ffb84d'], pendiente: ['Sin empezar', '#8a97a3'], 'en espera': ['En pausa', '#8a97a3'], otro: ['Ver detalle', '#8a97a3'] };

export function Lanzamiento({ datos, responder }) {
  const { lista, propia } = datos.tableroLanzamiento;
  const dias = datos.lanzamiento ? diasPara(datos.lanzamiento) : null;
  const grupos = Object.keys(PASOS).map((k) => [k, lista.filter((x) => x.paso === k)]);
  const orden = ['te espera', 'en curso', 'pendiente', 'en espera', 'otro', 'listo'];
  return (
    <div className="lanzamiento">
      <header><div><h2>Lanzamiento</h2><p className="quieto">{propia ? 'La lista de lo mínimo que está en ORDENES.md.' : 'ORDENES.md todavía no tiene una lista de lo mínimo para el sábado 26. Aquí ves las órdenes del lanzamiento, con lo que dice cada una.'}</p></div>
        {dias !== null && <p className="cuenta-dias"><b>{Math.max(0, dias)}</b>{dias === 1 ? 'día' : 'días'}</p>}</header>
      <div className="resumen">{grupos.filter(([, l]) => l.length).map(([k, l]) => <span key={k} style={{ '--c': PASOS[k][1] }}><b>{l.length}</b>{PASOS[k][0]}</span>)}</div>
      {!lista.length && <p>No encontré órdenes del lanzamiento en ORDENES.md.</p>}
      <ul>
        {lista.toSorted((a, b) => orden.indexOf(a.paso) - orden.indexOf(b.paso)).map((x) => {
          const a = datos.agentes.find((g) => g.id === x.agente);
          return (
            <li key={x.id} style={{ '--c': PASOS[x.paso][1] }}>
              <div><strong>{x.nombre}</strong><small>{[x.numero && `Orden ${x.numero}`, a?.nombre].filter(Boolean).join(' · ')}</small></div>
              <span className="paso">{PASOS[x.paso][0]}</span>
              <p>{x.falta ? <><b>Falta:</b> {x.falta}</> : x.estado}</p>
              {x.falta && <details><summary>Ver el estado completo</summary><p>{x.estado}</p></details>}
              {x.paso === 'te espera' && a?.espera && <button className="boton suave" onClick={() => responder(a.id)}>Ver los pendientes de {a.nombre}</button>}
            </li>
          );
        })}
      </ul>
    </div>
  );
}
