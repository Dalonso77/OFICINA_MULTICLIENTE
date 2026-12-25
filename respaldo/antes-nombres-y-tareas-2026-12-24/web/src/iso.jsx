// Piezas básicas del dibujo isométrico (SVG propio, sin imágenes externas).
import { U, p } from './medidas.js';
export { U, p };
export const pts = (...l) => l.map(([x, y, z]) => p(x, y, z).map((n) => n.toFixed(1)).join(',')).join(' ');

/** Aclara (k > 0) u oscurece (k < 0) un color «#rrggbb». */
export function tono(hex, k) {
  const n = parseInt(hex.slice(1), 16);
  const f = k < 0 ? 0 : 255;
  const a = Math.abs(k);
  return `#${[16, 8, 0].map((d) => { const c = (n >> d) & 255; return Math.round(c + (f - c) * a).toString(16).padStart(2, '0'); }).join('')}`;
}

export function Caja({ x, y, z = 0, w, d, h, color, techo }) {
  const t = z + h;
  return (
    <g>
      <polygon points={pts([x, y + d, t], [x + w, y + d, t], [x + w, y + d, z], [x, y + d, z])} fill={tono(color, -0.2)} />
      <polygon points={pts([x + w, y, t], [x + w, y + d, t], [x + w, y + d, z], [x + w, y, z])} fill={tono(color, -0.42)} />
      <polygon points={pts([x, y, t], [x + w, y, t], [x + w, y + d, t], [x, y + d, t])} fill={techo ?? color} />
    </g>
  );
}

export function Piso({ x, y, z = 0, w, d, color, ...resto }) {
  return <polygon points={pts([x, y, z], [x + w, y, z], [x + w, y + d, z], [x, y + d, z])} fill={color} {...resto} />;
}

/** Círculo acostado sobre el piso, de radio r. */
export function Disco({ x, y, z = 0, r, ...resto }) {
  const [a, b] = p(x, y, z);
  return <ellipse cx={a} cy={b} rx={r * U * 1.2247} ry={r * U * 0.7071} {...resto} />;
}

export function Cilindro({ x, y, z = 0, r, h, color, techo }) {
  const [a, b] = p(x, y, z);
  const rx = r * U * 1.2247;
  const ry = r * U * 0.7071;
  return (
    <g>
      <path d={`M${a - rx} ${b - h * U}V${b}A${rx} ${ry} 0 0 0 ${a + rx} ${b}V${b - h * U}Z`} fill={tono(color, -0.28)} />
      <ellipse cx={a} cy={b - h * U} rx={rx} ry={ry} fill={techo ?? color} />
    </g>
  );
}

/** Superficie vertical que mira hacia la izquierda; adentro se dibuja en plano, hacia la derecha y abajo. */
export function Pared({ x, y, z, children }) {
  const [a, b] = p(x, y, z);
  return <g transform={`matrix(.866 .5 0 1 ${a} ${b})`}>{children}</g>;
}
/** Igual, pero mira hacia la derecha. El origen es su extremo de mayor «y». */
export function ParedDerecha({ x, y, z, children }) {
  const [a, b] = p(x, y, z);
  return <g transform={`matrix(.866 -.5 0 1 ${a} ${b})`}>{children}</g>;
}
