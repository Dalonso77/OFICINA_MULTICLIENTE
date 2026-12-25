// Dibujo de la sala de un cliente: su maqueta, su logo y su avance en la pared. Sin gente.
import { Caja, Disco, Pared, ParedDerecha, Piso, U, p } from './iso.jsx';
import { Mesa, Planta, Ventanal } from './oficina.jsx';
import { Maqueta, ORO } from './ceo.jsx';

const L = 12;
const ALTO = 4.3;
const LOGO = 300;

export function SalaProyecto({ cliente, pasos }) {
  const total = pasos.reduce((n, [, k]) => n + k, 0) || 1;
  const w = 7.4 * U;
  let x = 0;
  const [lx, ly] = p(9, 9);
  const v = [p(0, L)[0] - 14, p(0, 0, ALTO)[1] - 10];
  return (
    <svg className="sala-proyecto" viewBox={`${v[0]} ${v[1]} ${p(L, 0)[0] - v[0] + 14} ${p(L, L, -0.5)[1] - v[1] + 12}`} role="img" aria-label={`Sala de ${cliente.nombre}`}>
      <defs><linearGradient id="cielo" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#101a38" /><stop offset=".5" stopColor="#3b4a80" /><stop offset=".74" stopColor="#c47a78" /><stop offset="1" stopColor="#f0a878" /></linearGradient></defs>
      <Pared x={0} y={0} z={ALTO}><Ventanal largo={L} semilla={1.1} /></Pared>
      <ParedDerecha x={0} y={L} z={ALTO}><rect width={L * U} height={ALTO * U} fill="#0f3a2a" /><rect width={L * U} height="8" fill={ORO} />
        <g transform={`translate(${2.3 * U} ${1.1 * U})`}><rect x="-12" y="-14" width={w + 24} height="86" rx="8" fill="#071c14" stroke={ORO} strokeWidth="3" /><text y="12" className="sala-rotulo">AVANCE</text>
          {pasos.map(([color, k], i) => { const ancho = (w * k) / total; const caja = <rect key={i} x={x} y="28" width={Math.max(0, ancho - 4)} height="28" rx="4" fill={color} />; x += ancho; return caja; })}</g>
      </ParedDerecha>
      <Caja x={0} y={0} z={-0.5} w={L} d={L} h={0.5} color="#7a6234" techo="#0b2f22" />
      <Piso x={0.4} y={0.4} w={L - 0.8} d={L - 0.8} color="none" stroke={ORO} strokeWidth="3" />
      <Disco x={9} y={9} r={0.1} fill="none" />
      <Planta x={1} y={1} />
      <Mesa x={7.2} y={1.2} w={3.4} d={1.2} h={0.95} luz={null} />
      <g transform={`translate(${p(4.6, 4.9)[0]} ${p(4.6, 4.9)[1]}) scale(1.35)`}><Maqueta x={-1.65} y={-1.2} w={3.3} d={2.4} /></g>
      <Planta x={1} y={11} /><Planta x={11} y={4.4} />
      {cliente.logo ? <image href={cliente.logo} x={lx - LOGO / 2} y={ly - (LOGO * 433) / 1915 / 2} width={LOGO} height={(LOGO * 433) / 1915} /> : <text x={lx} y={ly + 12} textAnchor="middle" className="rotulo-plaza" style={{ fontSize: Math.min(44, 280 / cliente.nombre.length) }}>{cliente.nombre}</text>}
    </svg>
  );
}
