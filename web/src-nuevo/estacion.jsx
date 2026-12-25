// Lo propio del diseño nuevo: la ciudad de noche, las plataformas flotantes, el núcleo, los puentes de luz y los hologramas.
import { Caja, Cilindro, Disco, Pared, ParedDerecha, U, p, pts } from './iso.jsx';

const CIAN = '#7fe3f0';
const azar = (n) => { const r = Math.sin(n * 12.9898) * 43758.5453; return r - Math.floor(r); }; // siempre la misma ciudad

/** Ventanas de la oficina: la ciudad iluminada bajo un cielo violeta. */
export function Horizonte({ largo, semilla }) {
  const w = largo * U;
  const h = 4.3 * U;
  const torres = Array.from({ length: Math.ceil(largo / 0.95) }, (_, i) => ({ x: i * 0.95 * U, a: 26 + azar(i * semilla + 1) * 66, c: azar(i * 3 + semilla) }));
  return (
    <g>
      <rect width={w} height={h} fill="url(#cielo)" />
      {Array.from({ length: Math.round(largo * 1.4) }, (_, i) => <circle key={i} cx={azar(i + semilla) * w} cy={6 + azar(i * 7 + semilla) * h * 0.4} r={0.8 + azar(i) * 1.3} fill="#fff" opacity=".8" />)}
      {torres.map((t, i) => <g key={i}><rect x={t.x} y={h - t.a} width={0.95 * U + 1} height={t.a} fill={i % 2 ? '#0c1330' : '#111a3e'} /><path d={`M${t.x + 9} ${h - t.a + 9}V${h - 14}M${t.x + 21} ${h - t.a + 9}V${h - 14}`} stroke={t.c > 0.6 ? '#ffd98a' : CIAN} strokeWidth="4" strokeDasharray="4 9" opacity=".55" /></g>)}
      <rect width={w} height="6" fill="#c8f4ff" /><rect y="6" width={w} height="10" fill={CIAN} opacity=".3" /><rect y={h - 9} width={w} height="9" fill="#0b1230" />
    </g>
  );
}

const Torre = ({ x, y, z, l, n }) => {
  const suelo = z - 13;
  const cara = (a, b) => pts([...a, z], [...b, z], [...b, suelo], [...a, suelo]);
  const luces = [0.25, 0.5, 0.75].map((k) => `M${p(x + l * k, y + l, z - 0.6).join(' ')}L${p(x + l * k, y + l, suelo + 4).join(' ')}M${p(x + l, y + l * k, z - 0.6).join(' ')}L${p(x + l, y + l * k, suelo + 4).join(' ')}`).join('');
  return (
    <g>
      <polygon points={cara([x, y + l], [x + l, y + l])} fill="url(#torreA)" /><polygon points={cara([x + l, y + l], [x + l, y])} fill="url(#torreB)" />
      <polygon points={pts([x, y, z], [x + l, y, z], [x + l, y + l, z], [x, y + l, z])} fill="#1b2752" stroke="#3b4f92" strokeWidth="2" />
      <path d={luces} stroke={['#ffd98a', CIAN, '#b59bff'][n % 3]} strokeWidth="5" strokeDasharray="6 16" opacity=".3" />
    </g>
  );
};

/** La ciudad, muy abajo. La oficina flota encima. */
export function Ciudad({ v }) {
  const torres = [];
  for (let i = -9; i < 17; i++) for (let j = -9; j < 17; j++) {
    const n = (i + 9) * 31 + j;
    if (azar(n) < 0.4) continue;
    const t = { x: i * 9 + azar(n + 5) * 3, y: j * 9 + azar(n + 9) * 3, z: -9 + azar(n + 2) * 7, l: 4 + azar(n + 3) * 2.4, n };
    const [a, b] = p(t.x, t.y, t.z);
    if (a > v.x - 700 && a < v.x + v.w + 700 && b > v.y + v.h * 0.12 && b < v.y + v.h + 700) torres.push(t);
  }
  return (
    <g className="fijo">
      <defs>
        <linearGradient id="torreA" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#16204a" /><stop offset="1" stopColor="#16204a" stopOpacity="0" /></linearGradient>
        <linearGradient id="torreB" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#0e1636" /><stop offset="1" stopColor="#0e1636" stopOpacity="0" /></linearGradient>
        <radialGradient id="halo"><stop offset="0" stopColor="#3f6bff" stopOpacity=".42" /><stop offset="1" stopColor="#3f6bff" stopOpacity="0" /></radialGradient>
        <linearGradient id="haz" x1="0" y1="1" x2="0" y2="0"><stop offset="0" stopColor={CIAN} stopOpacity=".5" /><stop offset="1" stopColor={CIAN} stopOpacity="0" /></linearGradient>
      </defs>
      {Array.from({ length: 90 }, (_, i) => <circle key={i} cx={v.x + azar(i + 1) * v.w} cy={v.y + azar(i * 5 + 2) * v.h * 0.42} r={1.5 + azar(i * 3) * 2.6} fill="#cfe0ff" opacity={0.25 + azar(i * 11) * 0.5} />)}
      <g opacity=".62">{torres.sort((a, b) => a.x + a.y - b.x - b.y).map((t) => <Torre key={t.n} {...t} />)}</g>
      <ellipse cx={v.x + v.w / 2} cy={v.y + v.h * 0.56} rx={v.w * 0.52} ry={v.h * 0.5} fill="url(#halo)" />
    </g>
  );
}

/** Plataforma flotante: casco oscuro, cuadrícula y canto de luz. */
export const Plataforma = ({ x, y, w, d, luz, alto = 1.3 }) => {
  const canto = (z) => pts([x, y + d, z], [x + w, y + d, z], [x + w, y, z]);
  const n = (l) => Array.from({ length: Math.ceil(l / 2) - 1 }, (_, i) => (i + 1) * 2);
  return (
    <g>
      <Caja x={x} y={y} z={-alto} w={w} d={d} h={alto} color="#1a2650" techo="#121c3b" />
      <path d={n(w).map((k) => `M${p(x + k, y).join(' ')}L${p(x + k, y + d).join(' ')}`).join('') + n(d).map((k) => `M${p(x, y + k).join(' ')}L${p(x + w, y + k).join(' ')}`).join('')} stroke="#22315f" strokeWidth="1.5" />
      <polyline points={canto(-0.12)} fill="none" stroke={luz} strokeWidth="16" opacity=".22" /><polyline points={canto(-0.12)} fill="none" stroke={luz} strokeWidth="4.5" />
      {alto > 1 && <polyline points={canto(-0.85)} fill="none" stroke={luz} strokeWidth="5" strokeDasharray="5 30" opacity=".75" />}
    </g>
  );
};

/** El corazón de la oficina: un planeta holográfico sobre un haz de luz. */
export function Nucleo({ x, y, r }) {
  const [a, b] = p(x, y, 4.6);
  const [, piso] = p(x, y, 0.7);
  return (
    <g>
      <Cilindro x={x} y={y} r={r} h={0.35} color="#22336a" techo="#1a2a5a" /><Cilindro x={x} y={y} z={0.35} r={r * 0.72} h={0.35} color="#2d4488" techo="#0d1938" />
      <Disco x={x} y={y} z={0.36} r={r * 0.94} fill="none" stroke={CIAN} strokeWidth="4" /><Disco x={x} y={y} z={0.71} r={r * 0.6} fill={CIAN} fillOpacity=".3" stroke="#dffaff" strokeWidth="3" />
      <path d={`M${a - 70} ${piso}L${a - 124} ${b - 60}H${a + 124}L${a + 70} ${piso}Z`} fill="url(#haz)" />
      <g transform={`translate(${a} ${b})`} fill="none" stroke={CIAN} strokeWidth="2.6"><g className="flotar">
        <circle r="92" fill="#1b5fae" fillOpacity=".38" strokeWidth="3.5" /><circle r="70" fill="#58c8ff" fillOpacity=".12" stroke="none" />
        {[-52, 0, 52].map((k) => <ellipse key={k} cy={k} rx={Math.sqrt(92 * 92 - k * k)} ry={Math.sqrt(92 * 92 - k * k) * 0.28} opacity=".7" />)}
        <ellipse className="giro" rx="42" ry="92" /><ellipse rx="150" ry="36" transform="rotate(-14)" stroke="#ffc65c" strokeWidth="4" /><ellipse rx="172" ry="44" transform="rotate(-14)" stroke="#ffc65c" strokeWidth="1.5" strokeDasharray="18 12" />
        <circle cx="140" cy="-48" r="9" fill="#ffc65c" stroke="none" />
      </g></g>
    </g>
  );
}

/** Un aro del túnel de luz que cruza un puente. */
export function AroPuente({ q, t, luz }) {
  const ancho = q.eje === 'x' ? q.d : q.w;
  const punto = (k) => { const u = (ancho / 2) * (1 - Math.cos(k)); const z = 2.9 * Math.sin(k) ** 0.7; return q.eje === 'x' ? [q.x + t, q.y + u, z] : [q.x + u, q.y + t, z]; };
  const linea = pts(...Array.from({ length: 17 }, (_, i) => punto((Math.PI * i) / 16)));
  return <g className="fijo" fill="none" strokeLinecap="round"><polyline points={linea} fill={luz} fillOpacity=".06" stroke={luz} strokeWidth="14" strokeOpacity=".22" /><polyline points={linea} stroke={luz} strokeWidth="4.5" /></g>;
}

/** Holograma de cada sección, sobre su sitio libre: un edificio para comercializar, código para software. */
export function Emblema({ x, y, luz, tipo }) {
  const [a, b] = p(x, y, 2.6);
  const [, piso] = p(x, y, 0.3);
  return (
    <g className="fijo">
      <Cilindro x={x} y={y} r={1.5} h={0.3} color="#22336a" techo="#101a38" /><Disco x={x} y={y} z={0.31} r={1.2} fill={luz} fillOpacity=".25" stroke={luz} strokeWidth="3" />
      <path d={`M${a - 40} ${piso}L${a - 74} ${b}H${a + 74}L${a + 40} ${piso}Z`} fill={luz} opacity=".1" />
      <g transform={`translate(${a} ${b - 26})`} fill="none" stroke={luz} strokeWidth="5" strokeLinejoin="round" strokeLinecap="round"><g className="flotar">
        {tipo === 'software' ? <><rect x="-74" y="-50" width="148" height="96" rx="10" fill={luz} fillOpacity=".14" /><path d="M-74 -28H74" strokeWidth="3" /><path d="M-24 -12L-46 9L-24 30M24 -12L46 9L24 30M8 -14L-8 32" /></>
          : <><path d="M-62 44V-8L-32 -26V44M-32 44V-58L10 -82V44M10 -30L52 -10V44M-74 44H66" fill={luz} fillOpacity=".14" /><path d="M-18 -40V30M-4 -48V30M26 -8V30M38 -2V30M-47 4V30" strokeWidth="4" strokeDasharray="7 9" /></>}
      </g></g>
    </g>
  );
}
