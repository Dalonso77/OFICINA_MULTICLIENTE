// La sala de directorio: mesa grande, sillas y pantalla.
import { Caja, Disco, Pared, ParedDerecha, Piso, U, pts } from './iso.jsx';
import { DIR } from './plano.js';

const ORO = '#d9c08a';
const NOGAL = '#5b3d2c';
const CUERO = '#2b3a4d';
const ALTO = 3.5;

/** Piso, pared del fondo y pantalla. Van detrás de todo lo que se mueve. */
export function SalaDirectorio({ sala, areas, elegida }) {
  const { x, y, w, d } = sala;
  const van = areas.filter((a) => a.agente);
  const sitio = (i) => (3.9 + (i - (van.length - 1) / 2) * 1.5) * U;
  return (
    <g className={`sala ${elegida ? 'elegida' : ''}`}>
      <Piso x={x} y={y} w={w} d={d} color="#1f2c3a" />
      <Piso x={x + DIR.puerta[0]} y={y - 0.6} w={DIR.puerta[1] - DIR.puerta[0]} d={1.2} color={ORO} opacity=".85" />
      <Piso x={x + 2.5} y={y + 2.5} w={12.1} d={6.3} color="#2d3f55" stroke={ORO} strokeWidth="3" />
      <Piso className="borde" x={x + 0.3} y={y + 0.3} w={w - 0.6} d={d - 0.6} color="none" stroke={ORO} strokeWidth="3.5" />
      <Caja x={x} y={y} w={0.16} d={d} h={ALTO} color="#33475c" techo={ORO} />
      <ParedDerecha x={x + 0.18} y={y + d - 1.6} z={3.1}>
        <rect width={7.8 * U} height={2.3 * U} rx="6" fill="#071018" stroke={ORO} strokeWidth="3" />
        <text x={3.9 * U} y={0.62 * U} textAnchor="middle" className="dir-titulo">DIRECTORIO</text>
        {van.map((a, i) => <g key={a.id}><circle cx={sitio(i)} cy={1.12 * U} r={0.2 * U} fill={a.color} /><text x={sitio(i)} y={1.66 * U} textAnchor="middle" className="dir-dias">{a.agente.nombre}</text></g>)}
      </ParedDerecha>
    </g>
  );
}

function Silla({ x, y, lado }) {
  const r = 0.55;
  const respaldo = { fondo: [x - r, y - r - 0.12, 2 * r, 0.18], frente: [x - r, y + r, 2 * r, 0.18], izquierda: [x - r - 0.12, y - r, 0.18, 2 * r] }[lado];
  const [a, b, w, d] = respaldo;
  const espaldar = <Caja x={a} y={b} z={0.35} w={w} d={d} h={1.35} color={CUERO} techo={ORO} />;
  const asiento = <><Disco x={x} y={y} r={0.4} fill="#0d141b" /><Caja x={x - r} y={y - r} z={0.32} w={2 * r} d={2 * r} h={0.2} color="#3a4d64" /></>;
  return lado === 'fondo' || lado === 'izquierda' ? <g>{espaldar}{asiento}</g> : <g>{asiento}{espaldar}</g>;
}

/** Muebles y mamparas: [clave, profundidad, dibujo]. */
export function mueblesDirectorio(sala) {
  const l = [];
  const [mx, my, mw, md] = DIR.mesa;
  for (let i = 0; i < 4; i++) {
    const q = { x: sala.x + mx + (i * mw) / 4, y: sala.y + my, w: mw / 4, d: md };
    l.push([`mesa${i}`, q.x + q.y + (q.w + q.d) / 2, <g>
      <Caja x={q.x} y={q.y + 0.5} w={q.w} d={q.d - 1} h={0.85} color="#2c211d" /><Caja {...q} z={0.85} h={0.16} color={NOGAL} techo="#7b5540" />
      <Piso x={q.x + 0.1} y={q.y + 0.95} z={1.02} w={q.w - 0.2} d={0.5} color={ORO} opacity=".75" />
      {[0.25, md - 0.75].map((k) => <Piso key={k} x={q.x + 0.65} y={q.y + k} z={1.03} w={0.8} d={0.5} color="#dfe7ee" />)}
    </g>]);
  }
  sala.asientos.forEach(([x, y], i) => {
    const lado = i === 0 ? 'izquierda' : i < 5 ? 'fondo' : 'frente';
    l.push([`silla${i}`, x + y - (i < 5 ? 0.1 : -0.1), <Silla {...{ x, y, lado }} />]);
  });
  sala.muros.forEach(([x, y, w, d], i) => {
    if (i === 0) return; // la pared maciza ya está dibujada al fondo
    const h = y > sala.y + 1 ? 1.5 : 2.3; // las mamparas de adelante son bajas para que se vea la mesa
    const [a, b] = w > d ? [[x, y + d], [x + w, y + d]] : [[x + w, y], [x + w, y + d]];
    l.push([`muro${i}`, x + y + (w + d) / 2, <g style={{ pointerEvents: 'none' }}>
      <polygon points={pts([...a, 0], [...b, 0], [...b, h], [...a, h])} fill="#bfe9f5" fillOpacity=".1" stroke="#d9c08a" strokeWidth="1.4" strokeOpacity=".8" />
      <polyline points={pts([...a, h], [...b, h])} fill="none" stroke={ORO} strokeWidth="4" />
    </g>]);
  });
  const [px, py] = [sala.x + DIR.puerta[0], sala.y];
  const ancho = DIR.puerta[1] - DIR.puerta[0];
  l.push(['dintel', px + py + 1.2, <g style={{ pointerEvents: 'none' }}><polyline points={pts([px, py, 0], [px, py, 2.9], [px + ancho, py, 2.9], [px + ancho, py, 0])} fill="none" stroke={ORO} strokeWidth="6" /><Pared x={px} y={py + 0.02} z={3.1}><rect width={ancho * U} height={0.55 * U} rx="3" fill={ORO} /><text x={(ancho * U) / 2} y={0.42 * U} textAnchor="middle" className="dir-puerta">DIRECTORIO</text></Pared></g>]);
  return l;
}
