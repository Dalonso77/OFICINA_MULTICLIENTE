import { useEffect, useMemo, useRef, useState } from 'react';
import { Caja, Cilindro, Disco, Pared, ParedDerecha, Piso, U, p, pts, tono } from './iso.jsx';
import { DIR, LIDER, LOGO, MAQUETA, MESA, MESITA, P, PUESTOS, R, PUERTA_ATRAS, crearPlano, muros, puertaDe, silla } from './plano.js';
import { Gente, Globo, listarGente, presentes, puestosDe } from './gente.jsx';
import { Personaje, aspectoDe } from './personaje.jsx';
import { Maqueta, ORO, ROJO, PanelAreas, Tablero, PisoCEO, mueblesCEO } from './ceo.jsx';
import { SalaDirectorio, mueblesDirectorio } from './directorio.jsx';
import { alTocar as saludo, contestar } from './frases.js';
import { alPiso } from './medidas.js';
import { COLOR, ETIQUETA, textoAgente, textoPuesto } from './comun.js';

const BLANCO = '#dfe7ee';
const ACERO = '#8b9aa8';
const CIAN = '#7fe3f0';
const ALTO = 4.3;
const NEON = '#ff5cc0';

/* ---------- Ventanal: atardecer sobre los cerros y el mar de un valle costero ---------- */
export function Ventanal({ largo, semilla }) {
  const w = largo * U;
  const h = ALTO * U;
  const estrellas = Array.from({ length: Math.round(largo * 2.2) }, (_, i) => { const r = Math.abs(Math.sin((i + 1) * 12.9898 * semilla) * 43758.5453) % 1; const q = Math.abs(Math.sin((i + 3) * 78.233 * semilla) * 12543.123) % 1; return [r * w, 8 + q * h * 0.45, 0.8 + ((r * 10) % 1.4)]; });
  const cerro = (base, amp, k) => `M0 ${h}` + Array.from({ length: 25 }, (_, i) => `L${(w * i) / 24} ${base - amp * (Math.sin(i * 0.7 * k + semilla) + 0.6 * Math.sin(i * 1.7 * k))}`).join('') + `L${w} ${h}Z`;
  return (
    <g>
      <rect width={w} height={h} fill="url(#cielo)" />
      {estrellas.map(([x, y, r], i) => <circle key={i} className={i % 4 ? '' : 'pulso'} cx={x} cy={y} r={r} fill="#fff" opacity=".75" />)}
      <path d={cerro(h * 0.72, 13, 1)} fill="#3a4568" />
      <path d={cerro(h * 0.84, 9, 1.4)} fill="#232d48" />
      <g stroke="#0f161e" strokeWidth="5">{Array.from({ length: Math.floor(largo / 2.35) + 1 }, (_, i) => <path key={i} d={`M${i * 2.35 * U} 0V${h}`} />)}</g>
      <rect width={w} height="7" fill="#c9d5df" /><rect y={h - 12} width={w} height="12" fill="#26323d" />
      <rect y={h - 14} width={w} height="3" fill={CIAN} opacity=".8" />
    </g>
  );
}

/* ---------- Pantalla de cada sala, sobre el ventanal ---------- */
function Pantalla({ estado, color }) {
  const c = COLOR[estado] ?? '#5b6d7c';
  const w = 3.4 * U;
  const h = 1.75 * U;
  const apagada = !estado || estado === 'desconectado';
  return (
    <g>
      <rect width={w} height={h} rx="7" fill="#0c141c" opacity=".9" stroke={apagada ? '#46535f' : color} strokeWidth="2" />
      {estado === 'trabajando' && [0, 1, 2].map((i) => <rect key={i} className="linea" style={{ '--retraso': `${i * 0.35}s` }} x="12" y={14 + i * 15} width={[92, 66, 80][i]} height="7" rx="3.5" fill={i === 1 ? c : '#6f8494'} />)}
      {estado === 'libre' && [0, 1].map((i) => <g key={i} transform={`translate(13 ${16 + i * 18})`}><path d="M0 5l4 4 8-9" fill="none" stroke={c} strokeWidth="3" strokeLinecap="round" /><rect x="20" y="1" width={[68, 50][i]} height="7" rx="3.5" fill="#6f8494" /></g>)}
      {estado === 'esperando' && <g className="pulso"><path d={`M${w / 2} 14v20`} stroke={c} strokeWidth="7" strokeLinecap="round" /><circle cx={w / 2} cy="47" r="4.4" fill={c} /></g>}
    </g>
  );
}

/* ---------- Muebles ---------- */
export function Mesa({ x, y, w, d, h, luz, pantalla = true }) {
  return (
    <g>
      <Caja x={x + 0.15} y={y + 0.15} w={w - 0.3} d={d - 0.3} h={h - 0.14} color="#33414e" />
      <polyline points={pts([x + 0.15, y + d - 0.15, 0.08], [x + w - 0.15, y + d - 0.15, 0.08], [x + w - 0.15, y + 0.15, 0.08])} fill="none" stroke={luz ?? '#53626f'} strokeWidth="3" />
      <Caja x={x} y={y} z={h - 0.14} w={w} d={d} h={0.14} color={BLANCO} />
      {pantalla && <g className={luz ? 'pantalla' : ''} opacity={luz ? 1 : 0.35}>
        <Pared x={x + w / 2 - 0.5} y={y + d * 0.7} z={h + 0.85}><rect width={1 * U} height={0.62 * U} rx="3" fill={luz ?? ACERO} opacity=".38" stroke={luz ?? ACERO} strokeWidth="1.6" /></Pared>
      </g>}
    </g>
  );
}

const Propuesta = ([x, y], w = MESITA.w, d = MESITA.d) => (
  <g opacity=".85">
    <Piso x={x} y={y} z={0.62} w={w} d={d} color="#dbe6ee" fillOpacity=".08" stroke="#dbe6ee" strokeWidth="1.8" strokeDasharray="6 5" />
    <polyline points={pts([x, y + d, 0.62], [x, y + d, 0], [x + w, y + d, 0], [x + w, y, 0], [x + w, y, 0.62])} fill="none" stroke="#dbe6ee" strokeWidth="1.8" strokeDasharray="6 5" />
    <path d={`M${p(x + w, y + d, 0.62).join(' ')}L${p(x + w, y + d).join(' ')}`} stroke="#dbe6ee" strokeWidth="1.8" strokeDasharray="6 5" />
  </g>
);

function Codex({ x, y, activo }) {
  const luz = activo ? COLOR.trabajando : CIAN;
  const [a, b] = p(x, y, 0.4);
  return (
    <g>
      <Cilindro x={x} y={y} r={0.75} h={0.4} color="#3a4855" techo="#51616f" />
      <Disco x={x} y={y} z={0.42} r={0.55} fill="none" stroke={luz} strokeWidth="3" />
      <g className="flota" transform={`translate(${a} ${b})`}>
        <rect x="-25" y="-92" width="50" height="76" rx="24" fill="#e6edf3" /><rect x="-19" y="-83" width="38" height="28" rx="13" fill="#101a24" />
        <g className="ojos" fill={luz}><circle cx="-8" cy="-69" r="4" /><circle cx="8" cy="-69" r="4" /></g>
        <rect className={activo ? 'linea' : ''} x="-12" y="-42" width="24" height="4" rx="2" fill={luz} />
      </g>
      {activo && <g transform={`translate(${a + 14} ${b - 84})`}><g className="escala-fija"><Globo /></g></g>}
    </g>
  );
}

const Sofa = ({ x, y, w, d, lado }) => (
  <g>
    {lado === 'x' ? <Caja x={x} y={y} w={0.42} d={d} h={1.2} color="#5a6fc0" /> : <Caja x={x} y={y} w={w} d={0.42} h={1.2} color="#5a6fc0" />}
    <Caja x={lado === 'x' ? x + 0.42 : x} y={lado === 'x' ? y : y + 0.42} w={lado === 'x' ? w - 0.42 : w} d={lado === 'x' ? d : d - 0.42} h={0.55} color="#6f86d8" />
  </g>
);

const Capsula = ({ x, y }) => {
  const [a, b] = p(x + 1.05, y + 1.05);
  return (
    <g transform={`translate(${a} ${b}) scale(1.45)`}>
      <ellipse cy="2" rx="34" ry="17" fill="#000" opacity=".3" /><path d="M-9 0h18l-4-16h-8Z" fill={ACERO} />
      <path d="M-40-52C-42-112 42-112 40-52C38-20-38-20-40-52Z" fill="#eaf0f5" /><path d="M-30-52C-32-98 34-98 32-50C28-28-26-28-30-52Z" fill="#35425a" />
      <path d="M-26-40C-14-28 16-28 28-40" fill="none" stroke="#e59a6b" strokeWidth="11" strokeLinecap="round" />
      <path d="M-40-52C-42-112 42-112 40-52" fill="none" stroke={CIAN} strokeWidth="2.5" opacity=".8" />
    </g>
  );
};

function Arbol({ x, y }) {
  const [a, b] = p(x + 1.6, y + 1.6, 0.7);
  return (
    <g>
      <Cilindro x={x + 1.6} y={y + 1.6} r={1.55} h={0.7} color={BLANCO} techo="#3c342e" />
      <Disco x={x + 1.6} y={y + 1.6} z={0.08} r={1.58} fill="none" stroke="#8fe3a8" strokeWidth="3" />
      <g transform={`translate(${a} ${b}) scale(1.4)`}>
        <path d="M-5 0C-3-30-12-46-16-62M4 0C3-34 13-50 18-72M0-28L1-96" fill="none" stroke="#6d5442" strokeWidth="8" strokeLinecap="round" />
        <g className="copa"><circle cx="-24" cy="-82" r="27" fill="#3d8a63" /><circle cx="25" cy="-92" r="29" fill="#357b58" /><circle cx="0" cy="-118" r="33" fill="#4ba274" /><circle cx="-8" cy="-126" r="15" fill="#67bd8d" /></g>
      </g>
    </g>
  );
}

/* ---------- Paredes, mamparas y puertas ---------- */
const MURO = 2.1;

function Tabique({ x, y, w, d, vidrio, color }) {
  if (!vidrio) return <g className="fijo"><Caja x={x} y={y} w={w} d={d} h={MURO} color={tono(color, -0.32)} techo={color} /></g>;
  const cara = w > d
    ? (a, b) => pts([x, y + d, b], [x + w, y + d, b], [x + w, y + d, a], [x, y + d, a])
    : (a, b) => pts([x + w, y, b], [x + w, y + d, b], [x + w, y + d, a], [x + w, y, a]);
  const brillo = w > d
    ? pts([x + w * 0.25, y + d, 1.85], [x + w * 0.5, y + d, 1.85], [x + w * 0.3, y + d, 0.5], [x + w * 0.05, y + d, 0.5])
    : pts([x + w, y + d * 0.75, 1.85], [x + w, y + d * 0.5, 1.85], [x + w, y + d * 0.7, 0.5], [x + w, y + d * 0.95, 0.5]);
  return (
    <g className="fijo">
      <Caja x={x} y={y} w={w} d={d} h={0.3} color={color} />
      <polygon points={cara(0.3, MURO - 0.1)} fill="#bfe9f5" fillOpacity=".13" stroke={tono(color, 0.35)} strokeWidth="1.8" />
      <polygon points={brillo} fill="#fff" opacity=".1" />
      <Caja x={x} y={y} z={MURO - 0.1} w={w} d={d} h={0.1} color={tono(color, 0.15)} />
    </g>
  );
}

/** Marco de la puerta con el nombre del área, y su hoja de vidrio corrida a un lado. */
function piezasPuerta(s) {
  const { color, corto } = s.area;
  const { enY } = s;
  const L = s.l ?? R;
  const [a, b] = puertaDe(s);
  const g = 0.22;
  const c = tono(color, -0.1);
  const caja = (desde, largo, z, h, fuera = 0) => (enY ? { x: s.x + L - g + fuera, y: s.y + desde, w: g, d: largo, z, h } : { x: s.x + desde, y: s.atras ? s.y + fuera : s.y + L - g + fuera, w: largo, d: g, z, h });
  const prof = (q) => q.x + q.y + (q.w + q.d) / 2;
  const izq = caja(a, g, 0, 2.3);
  const der = caja(b - g, g, 0, 2.3);
  const dintel = caja(a, b - a, 2.3, 0.62);
  const hoja = caja(a - 1.5, 1.5, 0.05, 2, 0.1);
  const ancho = (b - a) * U;
  const texto = <text x={ancho / 2} y="17" textAnchor="middle" className="rotulo-puerta">{corto.toUpperCase()}</text>;
  const vidrio = enY
    ? pts([hoja.x + g, hoja.y, 2], [hoja.x + g, hoja.y + 1.5, 2], [hoja.x + g, hoja.y + 1.5, 0.05], [hoja.x + g, hoja.y, 0.05])
    : pts([hoja.x, hoja.y + g, 2], [hoja.x + 1.5, hoja.y + g, 2], [hoja.x + 1.5, hoja.y + g, 0.05], [hoja.x, hoja.y + g, 0.05]);
  return [
    ['hoja', prof(hoja) + 0.1, <polygon className="fijo" points={vidrio} fill="#d6f4fb" fillOpacity=".2" stroke="#e8f8fc" strokeWidth="2.5" />],
    ['izq', prof(izq), <g className="fijo"><Caja {...izq} color={c} /></g>],
    ['der', prof(der), <g className="fijo"><Caja {...der} color={c} /></g>],
    ['dintel', prof(der) + 0.05, <g className="fijo"><Caja {...dintel} color={color} />
      {enY ? <ParedDerecha x={dintel.x + g} y={s.y + b} z={2.92}><rect width={ancho} height={0.62 * U} fill={color} />{texto}</ParedDerecha>
        : <Pared x={s.x + a} y={dintel.y + g} z={2.92}><rect width={ancho} height={0.62 * U} fill={color} />{texto}</Pared>}</g>],
  ];
}

/** Cada sala tiene su propio piso: baldosa, madera, cuadrícula, rombos o plano de obra. */
function Trama({ s, tipo }) {
  const { x, y } = s;
  const raya = (a, b) => `M${p(...a).join(' ')}L${p(...b).join(' ')}`;
  const l = [];
  const cada = (paso, f) => { for (let k = paso; k < R - 0.01; k += paso) f(k); };
  if (tipo === 1) cada(0.8, (k) => { l.push(raya([x, y + k], [x + R, y + k])); const o = (Math.round(k / 0.8) % 3) * 1.1 + 0.8; for (let q = o; q < R; q += 3.2) l.push(raya([x + q, y + k - 0.8], [x + q, y + k])); });
  else if (tipo === 3) cada(1.2, (k) => { l.push(raya([x + k, y], [x, y + k]), raya([x + R, y + k], [x + k, y + R]), raya([x + k, y], [x + R, y + R - k]), raya([x, y + k], [x + R - k, y + R])); });
  else cada([2.4, 0, 1.2, 0, 0.8][tipo], (k) => { l.push(raya([x + k, y], [x + k, y + R]), raya([x, y + k], [x + R, y + k])); });
  return <path d={l.join('')} fill="none" stroke={tono(s.area.color, tipo === 4 ? 0.1 : -0.3)} strokeWidth="1.5" strokeDasharray={tipo === 4 ? '5 5' : undefined} opacity=".55" />;
}

/* ---------- Sala de videojuegos ---------- */
const Baranda = ({ x, y, w, d }) => (
  <g className="fijo">
    <polygon points={w > d ? pts([x, y + d, 0.95], [x + w, y + d, 0.95], [x + w, y + d, 0], [x, y + d, 0]) : pts([x + w, y, 0.95], [x + w, y + d, 0.95], [x + w, y + d, 0], [x + w, y, 0])} fill={NEON} fillOpacity=".14" stroke={NEON} strokeWidth="1.5" />
    <Caja x={x} y={y} z={0.95} w={w} d={d} h={0.1} color={NEON} />
  </g>
);

const PantallaGigante = ({ x, y, w, d }) => (
  <g>
    <Caja x={x} y={y} w={w} d={d} h={0.35} color="#241a38" />
    <Caja x={x} y={y} z={0.35} w={w} d={d} h={2.9} color="#1a1428" techo="#46346b" />
    <Pared x={x + 0.15} y={y + d + 0.01} z={3.1}>
      <rect width={(w - 0.3) * U} height={2.6 * U} rx="5" fill="#141a4a" stroke={NEON} strokeWidth="3" />
      <circle cx="158" cy="42" r="24" fill="#ffb35c" /><path d="M4 66L46 32L78 60L118 24L166 66Z" fill="#5b3a9c" /><path d="M4 64H215V90H4Z" fill="#2c1b5c" />
      <path d="M110 64L60 90M110 64L88 90M110 64L132 90M110 64L160 90M4 74H215" stroke="#4be3f0" strokeWidth="1.6" />
      <g className="nave"><path d="M100 84l10-16 10 16-10-4Z" fill="#fff" /></g>
      <rect x="10" y="9" width="52" height="7" rx="3" fill="#62cf93" /><rect x="170" y="9" width="36" height="7" rx="3" fill={NEON} />
    </Pared>
  </g>
);

const Arcade = ({ x, y, w, d, color }) => (
  <g>
    <Caja x={x} y={y} w={w} d={d} h={1.15} color="#33274d" />
    <Caja x={x} y={y} z={1.15} w={w * 0.62} d={d} h={1.75} color="#33274d" techo={color} />
    <Caja x={x + w * 0.62} y={y} z={1.15} w={w * 0.38} d={d} h={0.12} color={color} />
    <ParedDerecha x={x + w * 0.62 + 0.01} y={y + d} z={2.8}>
      <rect x="3" width={d * U - 6} height="11" rx="2" fill={color} /><rect x="4" y="16" width={d * U - 8} height="36" rx="3" fill="#0d1830" stroke={color} strokeWidth="2" />
      <g className="pulso" fill={color}><rect x="12" y="23" width="7" height="7" /><rect x="23" y="23" width="7" height="7" /><rect x="34" y="23" width="7" height="7" /></g><rect x="20" y="41" width="13" height="5" fill="#fff" />
    </ParedDerecha>
    <ParedDerecha x={x + w + 0.01} y={y + d} z={1.05}><rect x="4" y="6" width={d * U - 8} height="4" fill={color} /></ParedDerecha>
  </g>
);

const Simulador = ({ x, y, w, d, color }) => (
  <g>
    <Caja x={x} y={y} w={w} d={d} h={0.22} color="#241a38" techo="#3a2b52" />
    <Caja x={x + 0.45} y={y + 0.15} z={0.22} w={1.1} d={0.35} h={1.5} color={color} />
    <Caja x={x + 0.45} y={y + 0.5} z={0.22} w={1.1} d={0.75} h={0.42} color={tono(color, -0.25)} />
    <Caja x={x + 2.1} y={y + 0.1} z={0.22} w={0.2} d={1.4} h={0.8} color="#4a3a66" />
    <Caja x={x + 2.1} y={y + 0.05} z={1.02} w={0.14} d={1.5} h={1} color="#141a4a" techo={color} />
  </g>
);

export const Planta = ({ x, y }) => {
  const [a, b] = p(x, y, 0.6);
  return <g className="fijo"><Cilindro x={x} y={y} r={0.36} h={0.6} color={BLANCO} techo="#3c342e" /><path d={`M${a} ${b}q-24-14-28-44q24 8 28 44q-8-34 0-62q10 28 0 62q6-34 28-42q-4 28-28 42`} fill="#4ba274" stroke="#2f7352" strokeWidth="1.5" /></g>;
};

/** Todo lo que se levanta del piso, con su profundidad para saber qué tapa a qué. */
function muebles(plano, alTocarCodex) {
  const l = [];
  const poner = (k, prof, el) => l.push({ k, prof, el });
  const m = plano.muebles;
  const medio = (q) => q.x + q.y + (q.w + q.d) / 2;

  for (let i = 0; i < 4; i++) {
    const q = { x: m.barra.x + i * 2.3, y: m.barra.y, w: 2.3, d: 1.4 };
    poner(`barra${i}`, medio(q), <g>
      <Caja {...q} h={1.15} color="#2f3d4a" /><Caja x={q.x} y={q.y} z={1.15} w={2.3} d={1.5} h={0.15} color={BLANCO} />
      <Pared x={q.x} y={q.y + 1.41} z={0.4}><rect width={2.3 * U} height="5" fill="#ffb877" /></Pared>
      {i === 0 && <><Caja x={q.x + 0.3} y={q.y + 0.25} z={1.3} w={1.5} d={0.9} h={1.3} color="#c65f43" /><Pared x={q.x + 0.5} y={q.y + 1.16} z={2.35}><rect width="38" height="18" rx="4" fill="#1c262f" /><circle className="pulso" cx="29" cy="9" r="4" fill="#8ff0b4" /></Pared></>}
      {i > 0 && [0.45, 1.1, 1.75].map((k) => <Cilindro key={k} x={q.x + k} y={q.y + 0.7} z={1.3} r={0.17} h={0.36} color="#f4f7fa" techo="#6b4a35" />)}
    </g>);
  }
  for (let i = 0; i < 3; i++) {
    const a = { x: m.sofaA.x, y: m.sofaA.y + i * 2, w: 1.5, d: 2 };
    const b = { x: m.sofaB.x + i * 2, y: m.sofaB.y, w: 2, d: 1.5 };
    poner(`sa${i}`, medio(a), <Sofa {...a} lado="x" />);
    poner(`sb${i}`, medio(b), <Sofa {...b} lado="y" />);
  }
  const [gx, gy] = p(m.mesaBaja.x + 1.2, m.mesaBaja.y + 1.2, 2.5);
  poner('planeta', medio(m.mesaBaja), <g>
    <Cilindro x={m.mesaBaja.x + 1.2} y={m.mesaBaja.y + 1.2} r={1.2} h={0.5} color={BLANCO} />
    <Disco x={m.mesaBaja.x + 1.2} y={m.mesaBaja.y + 1.2} z={0.52} r={0.8} fill="none" stroke={CIAN} strokeWidth="3" />
    <path d={`M${gx - 24} ${gy + 70}L${gx - 46} ${gy}H${gx + 46}L${gx + 24} ${gy + 70}Z`} fill={CIAN} opacity=".13" />
    <g className="flota" transform={`translate(${gx} ${gy})`} fill="none" stroke={CIAN} strokeWidth="2.2"><circle r="44" fill="#1c5c74" fillOpacity=".55" /><ellipse rx="44" ry="15" /><ellipse className="giro" rx="20" ry="44" /><ellipse rx="68" ry="18" transform="rotate(-16)" stroke="#ffb877" /></g>
  </g>);
  for (const k of ['mesaAlta', 'mesaAltaB']) {
    const { x, y } = m[k];
    poner(k, medio(m[k]), <g><Cilindro x={x + 0.8} y={y + 0.8} r={0.55} h={0.08} color={ACERO} /><Cilindro x={x + 0.8} y={y + 0.8} r={0.18} h={1.2} color={ACERO} /><Cilindro x={x + 0.8} y={y + 0.8} z={1.2} r={0.95} h={0.13} color={BLANCO} /><Disco x={x + 0.8} y={y + 0.8} z={1.34} r={0.7} fill="none" stroke={CIAN} strokeWidth="2" opacity=".7" /><Cilindro x={x + 0.6} y={y + 1} z={1.33} r={0.16} h={0.34} color="#f4f7fa" techo="#6b4a35" /></g>);
  }
  /* Sala de videojuegos */
  plano.barandas.forEach(([x, y, w, d], i) => poner(`bar${i}`, x + y + (w + d) / 2, <Baranda {...{ x, y, w, d }} />));
  poner('pantalla', medio(m.pantalla), <PantallaGigante {...m.pantalla} />);
  ['arcadeA', 'arcadeB', 'arcadeC'].forEach((k, i) => poner(k, medio(m[k]), <Arcade {...m[k]} color={['#ff5cc0', '#ffd166', '#4be3f0'][i]} />));
  for (let i = 0; i < 2; i++) {
    const q = { x: m.juego.x + i * 2, y: m.juego.y, w: 2, d: 2.2 };
    poner(`juego${i}`, medio(q), <g><Caja x={q.x} y={q.y} w={2} d={2.2} h={1} color="#3a2b52" techo="#101b38" /><Piso x={q.x + (i ? 0 : 0.15)} y={q.y + 0.15} z={1.02} w={1.85} d={1.9} color="none" stroke={NEON} strokeWidth="3.5" />
      {i === 1 && <g className="pelota"><circle cx={p(q.x, q.y + 1.1, 1.1)[0]} cy={p(q.x, q.y + 1.1, 1.1)[1]} r="8" fill="#fff" /></g>}</g>);
  }
  poner('simA', medio(m.simuladorA) - 0.4, <Simulador {...m.simuladorA} color="#4be3f0" />);
  poner('simB', medio(m.simuladorB) - 0.4, <Simulador {...m.simuladorB} color="#ffd166" />);
  poner('capA', medio(m.capsulaA), <Capsula {...m.capsulaA} />);
  poner('capB', medio(m.capsulaB), <Capsula {...m.capsulaB} />);
  poner('arbol', medio(m.arbol), <Arbol {...m.arbol} />);

  const suya = { ...plano.ceo, area: { color: ORO, corto: 'Diego' } };
  mueblesCEO(plano.ceo).forEach(([k, prof, el]) => poner(`ceo-${k}`, prof, el));
  muros(suya).forEach(([x, y, w, d, vidrio], i) => poner(`ceow${i}`, x + y + (w + d) / 2, <Tabique {...{ x, y, w, d, vidrio }} color={ORO} />));
  piezasPuerta(suya).forEach(([k, prof, el]) => poner(`ceo-${k}`, prof, el));
  [[14.4, 2.6], [1, 14.3], [1, 6.9]].forEach(([x, y], i) => poner(`ceo-planta${i}`, suya.x + suya.y + x + y, <Planta x={suya.x + x} y={suya.y + y} />));

  mueblesDirectorio(plano.directorio).forEach(([k, prof, el]) => poner(`dir-${k}`, prof, el));
  DIR.plantas.forEach(([x, y], i) => poner(`dir-planta${i}`, plano.directorio.x + plano.directorio.y + x + y, <Planta x={plano.directorio.x + x} y={plano.directorio.y + y} />));

  plano.puentes.forEach(({ x, y, d, texto, seccion, muros: lados }, n) => {
    const h = seccion ? 0.95 : 0.7;
    lados.forEach(([a, b, w, l2], i) => poner(`pte${n}-${i}`, a + b + (w + l2) / 2, <Tabique x={a} y={b} w={w} d={l2} vidrio color={ORO} />));
    poner(`pte${n}-arco`, x + y + d + 4.2, <g className="fijo"><Caja x={x} y={y + d - 0.2} w={0.22} d={0.22} h={2.5} color={ORO} /><Caja x={x + 4.18} y={y + d - 0.2} w={0.22} d={0.22} h={2.5} color={ORO} />
      <Caja x={x} y={y + d - 0.2} z={2.5} w={4.4} d={0.22} h={h} color={ORO} /><Pared x={x} y={y + d + 0.03} z={2.5 + h}><text x={2.2 * U} y={h * 26} textAnchor="middle" className="rotulo-puerta" style={{ fontSize: Math.min(h * 23, 205 / texto.length) }}>{texto}</text></Pared></g>);
  });
  // Sala de cada cliente: una recepción. Solo muestra su nombre y el estado de las áreas que lo atienden.
  for (const s of plano.espacios) {
    const suyo = { ...s, area: { color: CREMA, corto: s.cliente.nombre } };
    muros(suyo).forEach(([x, y, w, d, vidrio], i) => poner(`${s.cliente.id}cw${i}`, x + y + (w + d) / 2, <Tabique {...{ x, y, w, d, vidrio }} color={CREMA} />));
    piezasPuerta(suyo).forEach(([k, prof, el]) => poner(`${s.cliente.id}c-${k}`, prof, el));
    const q = { x: s.x + MAQUETA[0], y: s.y + MAQUETA[1], w: 3.3, d: 2.4 };
    poner(`${s.cliente.id}-maqueta`, medio(q), <Maqueta {...q} />);
    [[1, 1], [10.2, 1], [1, 10.2]].forEach(([x, y], i) => poner(`${s.cliente.id}-planta${i}`, s.x + s.y + x + y, <Planta x={s.x + x} y={s.y + y} />));
  }

  for (const s of plano.salas) {
    const { area } = s;
    if (!area) continue;
    const a = area.agente;
    if (!a) poner(`${area.id}-mesa`, medio({ x: s.x + MESA.x, y: s.y + MESA.y, w: MESA.w, d: MESA.d }), Propuesta([s.x + MESA.x, s.y + MESA.y], MESA.w, MESA.d)); // todavía no hay agente
    const luz = !a ? null : a.clase === 'coordinador' ? CIAN : a.estado === 'desconectado' || a.estado === 'sindatos' ? null : COLOR[a.estado];
    for (let i = 0; a && i < 2; i++) {
      const q = { x: s.x + MESA.x + (i * MESA.w) / 2, y: s.y + MESA.y, w: MESA.w / 2, d: MESA.d };
      poner(`${area.id}m${i}`, medio(q), <Mesa {...q} h={0.95} luz={luz} />);
    }
    muros(s).forEach(([x, y, w, d, vidrio], i) => poner(`${area.id}w${i}`, x + y + (w + d) / 2, <Tabique {...{ x, y, w, d, vidrio }} color={area.color} />));
    poner(`${area.id}-planta`, s.x + s.y + 1.8, <Planta x={s.x + 0.95} y={s.y + 0.95} />);
    piezasPuerta(s).forEach(([k, prof, el]) => poner(`${area.id}-${k}`, prof, el));
    puestosDe(area).forEach((q) => {
      const [x, y] = [s.x + PUESTOS[q.lugar][0], s.y + PUESTOS[q.lugar][1]];
      poner(`${area.id}p${q.id}`, x + y + (MESITA.w + MESITA.d) / 2, q.tipo === 'X' ? Propuesta([x, y]) : <Mesa x={x} y={y} {...MESITA} h={0.72} luz={q.estado === 'trabajando' ? COLOR.trabajando : null} />);
    });
    if (a?.clase === 'codex') {
      const [x, y] = [s.x + LIDER[0], s.y + LIDER[1] - 0.6];
      poner('codex', x + y, <g className="persona" onClick={(e) => { e.stopPropagation(); alTocarCodex(area); }}><Codex x={x} y={y} activo={a.estado === 'trabajando'} /></g>);
    }
  }
  return l.sort((a, b) => a.prof - b.prof);
}

const CREMA = '#e8dcc0';

/** Sitio para el próximo cliente: solo su contorno en el piso, sin paredes ni gente. */
const SitioLibre = ({ x, y }) => (
  <g>
    <Piso x={x} y={y} w={R} d={R} color="#1a242e" stroke={CREMA} strokeWidth="3" strokeDasharray="16 12" />
    <Piso x={x + 1.2} y={y + 1.2} w={R - 2.4} d={R - 2.4} color="none" stroke={CREMA} strokeWidth="1.5" strokeDasharray="8 10" opacity=".5" />
  </g>
);

/** Piso y pared de la sala de un cliente. Las luces dicen cómo está cada área que lo atiende. */
function PisoCliente({ s, areas }) {
  const { x, y, cliente } = s;
  const estados = cliente.areas.map((id) => cliente.resumen?.estados[id] ?? 'sindatos');
  const [a, b] = p(x + 7.5, y + 7.5);
  return (
    <g className="sala cliente">
      <Piso x={x} y={y} w={R} d={R} color="#0b2f22" />
      <Piso x={x + MAQUETA[0] - 1} y={y + MAQUETA[1] - 1} w={5.3} d={4.4} color="#144734" stroke={ORO} strokeWidth="2" />
      <Piso className="borde" x={x + 0.35} y={y + 0.35} w={R - 0.7} d={R - 0.7} color="none" stroke={CREMA} strokeWidth="4" />
      <Piso x={x + PUERTA_ATRAS[0] + 0.3} y={y - 0.6} w={2.1} d={0.5} color={CREMA} opacity=".9" />
      <text x={a} y={b} textAnchor="middle" className="rotulo-plaza" style={{ fontSize: Math.min(48, 270 / cliente.nombre.length) }}>{cliente.nombre}</text>
      {estados.map((e, i) => <g key={i}><title>{`${areas.find((q) => q.id === cliente.areas[i])?.nombre}: ${ETIQUETA[e]}`}</title><Disco x={x + 9.6} y={y + 3 + i * 1.15} r={0.36} fill={COLOR[e]} stroke="#071c14" strokeWidth="2" /></g>)}
    </g>
  );
}

/** Un bloque de piso con su canto iluminado. */
const Bloque = ({ x, y, w, d, calido }) => (
  <g>
    <Caja x={x} y={y} z={-0.5} w={w} d={d} h={0.5} color={calido ? '#7a6234' : '#4a5a68'} techo={calido ? '#5a4a2c' : '#3b4a57'} />
    <polyline points={pts([x, y + d, -0.25], [x + w, y + d, -0.25], [x + w, y, -0.25])} fill="none" stroke={calido ? ORO : CIAN} strokeWidth="4" />
    <path d={Array.from({ length: Math.ceil(w / 1.57) - 1 }, (_, i) => `M${p(x + (i + 1) * 1.57, y).join(' ')}L${p(x + (i + 1) * 1.57, y + d).join(' ')}`).join('') + Array.from({ length: Math.ceil(d / 1.57) - 1 }, (_, i) => `M${p(x, y + (i + 1) * 1.57).join(' ')}L${p(x + w, y + (i + 1) * 1.57).join(' ')}`).join('')} stroke={calido ? '#6d5b39' : '#485968'} strokeWidth="1.4" />
  </g>
);

const Jardin = ({ x, y, w, d }) => (
  <g>
    <Caja x={x} y={y} z={-0.5} w={w} d={d} h={0.4} color="#2c6148" techo="#24513d" />
    {Array.from({ length: Math.floor(w / 2.6) }, (_, i) => { const [a, b] = p(x + 1.4 + i * 2.6, y + d / 2 + (i % 2 ? 0.6 : -0.6), -0.1); return <g key={i}><ellipse cx={a} cy={b} rx="20" ry="9" fill="#1a3d2d" /><circle cx={a} cy={b - 15} r="16" fill={i % 2 ? '#3d8a63' : '#4ba274'} /><circle cx={a - 5} cy={b - 21} r="8" fill="#67bd8d" /></g>; })}
  </g>
);

function Pisos({ plano, elegido, centro, areas }) {
  const { cafe, juegos, plaza, pasadizos, puentes, anexo, marcas, terraza } = plano;
  return (
    <g>
      <Bloque {...plano.suelos[0]} />
      {puentes[0] && <><Jardin x={anexo.x} y={puentes[0].y + 0.3} w={puentes[0].x - anexo.x - 0.2} d={puentes[0].d - 0.6} /><Jardin x={puentes[0].x + 4.6} y={puentes[0].y + 0.3} w={anexo.x + anexo.w - puentes[0].x - 4.6} d={puentes[0].d - 0.6} /></>}
      {puentes[0] && <><Bloque {...puentes[0]} /><Bloque {...anexo} /></>}
      {marcas.length > 0 && <><Jardin x={anexo.x} y={puentes[1].y + 0.3} w={puentes[1].x - anexo.x - 0.2} d={puentes[1].d - 0.6} />{puentes.slice(1, -1).map((q, i) => <Jardin key={q.x} x={q.x + 4.6} y={q.y + 0.3} w={puentes[i + 2].x - q.x - 4.8} d={q.d - 0.6} />)}</>}
      {marcas.map((m, i) => <g key={m.id}><Bloque {...puentes[i + 1]} /><Bloque {...m} calido /></g>)}
      {terraza && <Bloque {...terraza} />}
      {pasadizos.map(([x, y, w, d]) => <Piso key={`${x}-${y}`} x={x} y={y} w={w} d={d} color="#5b6f7f" />)}
      {pasadizos.map(([x, y, w, d]) => { const alo = w > d; return <path key={`${x}-${y}`} className="flujo" d={alo ? `M${p(x + 0.4, y + d / 2).join(' ')}L${p(x + w - 0.4, y + d / 2).join(' ')}` : `M${p(x + w / 2, y + 0.4).join(' ')}L${p(x + w / 2, y + d - 0.4).join(' ')}`} stroke={CIAN} strokeWidth="3" />; })}
      <Disco x={plaza.x} y={plaza.y} r={plaza.r + 0.55} fill={ORO} opacity=".25" />
      <Disco x={plaza.x} y={plaza.y} r={plaza.r} fill="#052116" stroke={ORO} strokeWidth="5" />
      <Disco x={plaza.x} y={plaza.y} r={plaza.r - 0.35} fill="none" stroke={ORO} strokeWidth="1.5" opacity=".7" />
      {centro.logo ? <image href={centro.logo} x={p(plaza.x, plaza.y)[0] - LOGO / 2} y={p(plaza.x, plaza.y)[1] - (LOGO * 433) / 1915 / 2} width={LOGO} height={(LOGO * 433) / 1915} />
        : <text x={p(plaza.x, plaza.y)[0]} y={p(plaza.x, plaza.y)[1] + 16} textAnchor="middle" className="rotulo-plaza" style={{ fontSize: Math.min(46, 330 / centro.nombre.length) }}>{centro.nombre}</text>}
      <Piso x={cafe.x} y={cafe.y} w={cafe.w} d={cafe.d} color="#3d322d" stroke="#ffb877" strokeWidth="4" />
      <Piso x={cafe.x + 0.4} y={cafe.y + 0.3} w={10.4} d={3.6} color="#54423a" />
      <Disco x={cafe.x + 5.6} y={cafe.y + 9} r={2.6} fill="#34466b" />
      <Piso x={juegos.x} y={juegos.y} w={juegos.l} d={juegos.l} color="#1d1236" stroke={NEON} strokeWidth="5" />
      <path d={Array.from({ length: 8 }, (_, i) => { const k = (i + 1) * (juegos.l / 9); const { x: gx, y: gy, l } = juegos; return `M${p(gx + k, gy).join(' ')}L${p(gx + k, gy + l).join(' ')}M${p(gx, gy + k).join(' ')}L${p(gx + l, gy + k).join(' ')}`; }).join('')} stroke="#7a3fd0" strokeWidth="1.6" opacity=".7" />
      <PisoCEO sala={plano.ceo} elegida={elegido === 'ceo'} />
      {marcas.map((m) => <SitioLibre key={m.id} {...m.libre} />)}
      {plano.espacios.map((s) => <PisoCliente key={s.cliente.id} s={s} areas={areas} />)}
      {plano.salas.filter((s) => s.area).map((s, n) => (
        <g key={s.area.id} className={`sala ${elegido === s.area.id ? 'elegida' : ''}`}>
          <Piso x={s.x} y={s.y} w={R} d={R} color={tono(s.area.color, -0.56)} />
          <Trama s={s} tipo={n % 5} />
          <Piso x={s.x + puertaDe(s)[0] + 0.3} y={s.atras ? s.y - 0.6 : s.y + R + 0.05} w={2.2} d={0.5} color={s.area.color} opacity=".9" />
          <Piso x={s.x + 2} y={s.y + 1.4} w={6.2} d={4.1} color={tono(s.area.color, -0.38)} />
          <Piso className="borde" x={s.x + 0.35} y={s.y + 0.35} w={R - 0.7} d={R - 0.7} color="none" stroke={tono(s.area.color, 0.2)} strokeWidth="3" />
        </g>
      ))}
    </g>
  );
}

/** Pared del fondo de cada sala, pintada con el color de su área. */
const Fondo = ({ color }) => <><rect width={R * U} height={2.9 * U} fill={tono(color, -0.42)} /><rect width={R * U} height="8" fill={color} /></>;

/** Globo con texto sobre un avatar. Va en una capa por encima de los letreros y camina con él. */
function Dicho({ de, texto, color, automatico, fijo, verFicha }) {
  const lineas = [''];
  for (const w of texto.split(/\s+/).flatMap((p) => p.match(/.{1,30}/gu) ?? [])) { if (lineas.at(-1) && (lineas.at(-1) + w).length > 31) lineas.push(''); lineas[lineas.length - 1] += `${lineas.at(-1) ? ' ' : ''}${w}`; }
  const w = Math.max(...lineas.map((l) => l.length)) * 6.9 + 26;
  const h = lineas.length * 17 + 13 + (verFicha ? 26 : 0);
  return (
    <g data-de={de} transform={fijo ? `translate(${fijo.join(' ')})` : 'translate(-9999 -9999)'}><g transform="translate(0 -128)"><g className="escala-fija">
      <g className={`dicho-globo ${automatico ? 'automatico' : ''}`} data-w={w} data-h={h + 12}>
        <line className="hilo" stroke={color} strokeWidth="3" />
        <g className="sube">
        <path d="M-9 -13L0 0L9 -13Z" fill={color} />
        <rect x={-w / 2} y={-h - 12} width={w} height={h} rx="11" fill="#f5f9fb" stroke={color} strokeWidth="3" />
        {lineas.map((l, i) => <text key={i} textAnchor="middle" y={-h + 6 + i * 17}>{l}</text>)}
        {verFicha && <g className="ver-ficha" role="button" onClick={verFicha}><rect x="-36" y="-39" width="72" height="21" rx="6" /><text textAnchor="middle" y="-24.5">Ver ficha</text></g>}
        </g>
      </g>
    </g></g></g>
  );
}

export function Oficina({ datos, elegido, alElegir, mensaje, avisar, entrar }) {
  const lugares = useRef(new Map());
  const globos = useRef(null);
  const capa = useRef(null);
  const marco = useRef(null);
  const escena = useRef(null);
  const arrastre = useRef(null);
  const [zoom, setZoom] = useState(1);
  const [cerca, setCerca] = useState(false); // la oficina de Diego está elegida
  const [centro, setCentro] = useState(null); // punto de la escena (0 a 1) que debe quedar al medio
  const [escala, setEscala] = useState(1);
  const clientes = datos.cartera ?? [];
  const secciones = (datos.secciones ?? []).map((q) => ({ ...q, clientes: q.clientes.map((id) => clientes.find((c) => c.id === id)) }));
  const claveAreas = [...datos.areas, ...secciones.flatMap((q) => [q, ...q.clientes])].map((a) => a.id).join();
  const base = useMemo(() => crearPlano(datos.areas, secciones), [claveAreas]); // eslint-disable-line react-hooks/exhaustive-deps
  const plano = useMemo(() => ({ ...base, salas: base.salas.map((s) => ({ ...s, area: datos.areas.find((a) => a.id === s.area?.id) ?? null })), espacios: base.espacios.map((s) => ({ ...s, cliente: clientes.find((c) => c.id === s.cliente.id) ?? s.cliente })) }), [base, datos]); // eslint-disable-line react-hooks/exhaustive-deps
  const objetos = useMemo(() => muebles(plano, (area) => saludar.current(area)), [plano]);
  const gente = useMemo(() => listarGente(plano, datos), [plano, datos]);
  // Conversación de ambiente: el globo de Diego y, un poco después, lo que le contestan.
  const [globosDe, setGlobosDe] = useState([]);
  const relojes = useRef([]);
  useEffect(() => () => relojes.current.forEach(clearTimeout), []);
  const luego = (f, ms) => relojes.current.push(setTimeout(f, ms));
  const mostrar = (x, ms) => {
    const clave = `${x.de}-${Date.now()}`;
    setGlobosDe((l) => [...l.filter((y) => y.de !== x.de), { ...x, clave }]);
    luego(() => setGlobosDe((l) => l.filter((y) => y.clave !== clave)), ms);
  };
  // Un clic en alguien: contesta con una frase de la oficina. Su ficha se abre con el botón del globo o con doble clic.
  const tocar = (g) => {
    if (movio.current) return;
    if (g.id === 'dueno') { document.getElementById('decir')?.focus(); return; }
    mostrar({ de: g.id, nombre: g.nombre, texto: g.pose === 'desconectado' ? 'sesión cerrada' : g.persona ? 'sin datos por ahora' : saludo(), destino: g.destino, fijo: g.fijo, color: g.color }, 6500);
  };
  const saludar = useRef(null);
  saludar.current = (area) => { if (movio.current) return; const sala = plano.salas.find((s) => s.area?.id === area.id); mostrar({ de: 'codex', nombre: 'Codex', texto: textoAgente(area.agente), destino: area.id, fijo: p(sala.x + LIDER[0], sala.y + LIDER[1] - 0.6), color: area.color }, 6500); };
  // Un clic en el suelo: el avatar de Diego camina hasta ahí.
  const movio = useRef(false);
  const [pedido, setPedido] = useState(null);
  const pisar = (e) => {
    if (movio.current) return;
    const q = new DOMPoint(e.clientX, e.clientY).matrixTransform(e.currentTarget.getScreenCTM().inverse());
    const [px, py] = alPiso(q.x, q.y);
    const zona = plano.zonaDe(px, py) ?? '';
    if (zona.startsWith('cliente-')) { entrar(clientes.find((c) => c.id === zona.slice(8))); return; } // tocar la sala de un cliente abre su espacio
    if (zona.startsWith('sala-')) alElegir(zona.slice(5)); // tocar un área muestra sus puestos
    else if (zona === 'ceo') alElegir('direccion');
    const a = plano.pisar([px, py]);
    if (!a) return;
    setPedido((x) => ({ n: (x?.n ?? 0) + 1, a }));
  };
  useEffect(() => {
    if (!mensaje || Date.now() - mensaje.fecha > 2000) return;
    setCentro(null); setZoom(1); setCerca(false); // se ve toda la oficina, para no perderse a nadie
    mostrar({ de: 'dueno', texto: mensaje.texto }, 8000 + mensaje.texto.length * 40);
    const todos = presentes(gente, lugares.current, plano);
    const yo = todos.find((g) => g.id === 'dueno');
    const lista = contestar(mensaje.texto, todos, { ...yo, juntoA: plano.juntoA(yo.x, yo.y) }, { zonas: plano.zonas });
    // Mientras conversan, nadie se va a otro lado.
    for (const id of ['dueno', ...lista.map((r) => r.de)]) { const e = lugares.current.get(id); if (e) e.hasta = Math.max(e.hasta, performance.now() + 15000); }
    lista.forEach((r) => luego(() => mostrar(r, 6500 + r.texto.length * 30), r.en));
    avisar(lista.length ? null : 'No hay nadie cerca. Acércate a alguien, nómbralo o escribe «todos».');
  }, [mensaje]); // eslint-disable-line react-hooks/exhaustive-deps

  const { ancho, fondo, cafe } = plano; // del edificio principal
  const bloques = [...plano.suelos, plano.terraza].filter(Boolean);
  const x0 = Math.min(...bloques.map((q) => p(q.x, q.y + q.d)[0])) - 100;
  const y0 = p(0, 0, ALTO)[1] - 200;
  const v = { x: x0, y: y0, w: Math.max(...bloques.map((q) => p(q.x + q.w, q.y)[0])) + 130 - x0, h: Math.max(...bloques.map((q) => p(q.x + q.w, q.y + q.d, -0.5)[1])) + 120 - y0 };
  const frac = (x, y, z = 0) => { const [a, b] = p(x, y, z); return [(a - v.x) / v.w, (b - v.y) / v.h]; };
  const paso = P * 0.866 * U * escala * 0.93; // ancho libre entre dos letreros seguidos
  const angosto = paso < 92 && zoom === 1;
  const pos = (x, y, z) => { const [a, b] = frac(x, y, z); return { left: `${a * 100}%`, top: `${b * 100}%` }; };

  // Los nombres mantienen un tamaño legible aunque la oficina se vea chica o grande.
  useEffect(() => {
    const o = new ResizeObserver(([e]) => setEscala(e.contentRect.width / v.w));
    o.observe(escena.current);
    return () => o.disconnect();
  }, [v.w]);
  useEffect(() => {
    const m = marco.current;
    const [a, b] = centro ?? [0.5, 0.5];
    m.scrollTo({ left: a * m.scrollWidth - m.clientWidth / 2, top: b * m.scrollHeight - m.clientHeight / 2 });
  }, [zoom, centro]);

  const acercar = (n) => {
    const m = marco.current;
    setCentro([(m.scrollLeft + m.clientWidth / 2) / m.scrollWidth, (m.scrollTop + m.clientHeight / 2) / m.scrollHeight]);
    setZoom((z) => Math.min(3, Math.max(1, z + n)));
  };
  const pantallaCompleta = () => (document.fullscreenElement ? document.exitFullscreen() : marco.current.parentElement.requestFullscreen());
  const { ceo } = plano;
  const verCEO = () => { setCentro(frac(ceo.x + ceo.l / 2, ceo.y + ceo.l / 2, 1.4)); setZoom(1.9); setCerca(true); alElegir('direccion'); };
  const dir = plano.directorio;
  const verDirectorio = () => { setCentro(frac(dir.x + dir.w / 2, dir.y + dir.d / 2, 1)); setZoom(1.9); setCerca(false); alElegir(null); };
  const verSala = (s) => { setCerca(false); verDeCerca(s); };
  const verDeCerca = (s) => { setCentro(frac(s.x + R / 2, s.y + R / 2, 1.2)); setZoom(2.2); alElegir(s.area.id); };

  return (
    <>
      <div className={`lienzo ${zoom > 1 ? 'cerca' : ''} ${datos.areas.length > 5 ? 'muchas' : ''} ${angosto ? 'angosto' : ''}`} ref={marco}
        onPointerDown={(e) => { movio.current = false; arrastre.current = { x: e.clientX, y: e.clientY, l: marco.current.scrollLeft, t: marco.current.scrollTop }; }}
        onPointerMove={(e) => { const d = arrastre.current; if (d && Math.hypot(d.x - e.clientX, d.y - e.clientY) > 5) movio.current = true; if (d && e.buttons) marco.current.scrollTo(d.l + d.x - e.clientX, d.t + d.y - e.clientY); }}
        onPointerUp={() => { arrastre.current = null; }}>
        <div className="escena" ref={escena} style={{ aspectRatio: `${v.w} / ${v.h}`, '--prop': v.w / v.h, '--zoom': zoom, '--inv': 1 / escala, '--paso': `${Math.max(angosto ? 0 : 92, paso)}px` }}>
          <svg viewBox={`${v.x} ${v.y} ${v.w} ${v.h}`} aria-hidden="true" onClick={pisar}>
            <defs><linearGradient id="cielo" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#101a38" /><stop offset=".5" stopColor="#3b4a80" /><stop offset=".74" stopColor="#c47a78" /><stop offset="1" stopColor="#f0a878" /></linearGradient><linearGradient id="brillo" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stopColor="#cfeefa" stopOpacity=".16" /><stop offset=".5" stopColor="#cfeefa" stopOpacity=".03" /><stop offset="1" stopColor="#cfeefa" stopOpacity=".12" /></linearGradient></defs>
            <ParedDerecha x={0} y={fondo} z={ALTO}><Ventanal largo={fondo} semilla={2.3} /></ParedDerecha>
            <Pared x={0} y={0} z={ALTO}><Ventanal largo={ancho} semilla={1.1} /></Pared>
            <Tablero areas={datos.areas} total={datos.areas.length + (datos.oficina === 'empresa' ? 1 : 0)} />
            <PanelAreas sala={ceo} areas={datos.areas} />
            {plano.salas.filter((s) => s.area?.agente && s.pared).map((s) => {
              const { estado } = s.area.agente;
              const dibujo = <Pantalla estado={estado} color={s.area.color} />;
              return (
                <g key={s.area.id}>
                  <Pared x={s.x} y={0.05} z={2.9}><Fondo color={s.area.color} /></Pared>
                  <Pared x={s.x + 5.4} y={0.1} z={2.45}>{dibujo}</Pared>
                </g>
              );
            })}
            <Pisos plano={plano} areas={datos.areas} centro={datos.cliente ?? { nombre: datos.nombre }} elegido={elegido === 'direccion' ? 'ceo' : elegido} />
            <SalaDirectorio sala={dir} areas={datos.areas} />
            {pedido && <g key={pedido.n} className="destino"><Disco x={pedido.a[0]} y={pedido.a[1]} r={0.62} fill={ORO} fillOpacity=".35" stroke={ORO} strokeWidth="4" /></g>}
            <g ref={capa}>
              {objetos.map((o) => <g key={o.k} data-p={o.prof}>{o.el}</g>)}
              <Gente {...{ gente, plano, capa, globos, alElegir, datos, pedido, lugares }} alTocar={tocar} />
            </g>
          </svg>
          <button className={`letrero ancho ${elegido === 'direccion' ? 'activo' : ''}`} style={{ ...pos(0, 0, ALTO), '--a': ORO }} onClick={verCEO} title="Acercar Dirección General">
            <strong>{datos.direccion.nombre}</strong><span className="jefe">{datos.direccion.persona}</span>
          </button>
          {plano.salas.filter((s) => s.area).map((s) => {
            const { area } = s;
            const a = area.agente;
const letrero = { abajo: pos(s.x + R * 0.5, s.y + R + 0.2), izquierda: pos(s.x - 0.2, s.y + R), derecha: pos(s.x + R + 0.2, s.y + R * 0.52) }[s.letrero] ?? pos(s.x + R * 0.5, 0, ALTO);
            const caido = a?.estado === 'desconectado';
            return (
              <div key={area.id}>
                <button className={`letrero ${s.letrero ?? ''} ${a ? '' : 'hueco'} ${elegido === area.id ? 'activo' : ''}`} style={{ ...letrero, '--a': area.color, '--c': caido ? ROJO : a ? COLOR[a.estado] : '#b3c0ca' }} onClick={() => verSala(s)} title="Ver sus puestos">
                  <strong>{area.numero && `${area.numero}. `}{angosto ? area.corto : area.nombre}</strong>{a && <span className="jefe">Agente: {a.nombre}</span>}{a?.aviso && <span className="jefe">{a.aviso}</span>}<span className="estado" title={textoAgente(a)}><i /><span>{a?.estado === 'esperando' ? 'Espera a Diego' : textoAgente(a)}</span></span>
                </button>
                {puestosDe(area).map((q) => (
                  <button key={q.id} className={`mini ${q.tipo === 'X' ? 'propuesto' : ''}`} style={{ ...pos(s.x + silla(PUESTOS[q.lugar])[0], s.y + PUESTOS[q.lugar][1] + 1), '--a': area.color }} onClick={() => alElegir(`${area.id}/${q.id}`)}>
                    {q.corto}<small>{q.tipo === 'P' ? 'persona · sin datos' : textoPuesto(q)}</small>
                  </button>
                ))}
              </div>
            );
          })}
          <button className="letrero" style={{ ...pos(0, dir.y + dir.d / 2, ALTO), '--a': '#d9c08a' }} onClick={verDirectorio} title="Acercar el directorio"><strong>Directorio</strong></button>
          {plano.marcas.map((m, i) => <span key={m.id} className={`letrero cartel ${i ? 'derecho' : ''}`} style={{ ...(i ? pos(m.x + m.w, m.y + 9) : pos(m.x + m.w - 4, m.y + m.d)), '--a': ORO }}>{m.nombre}</span>)}
          {plano.espacios.map((s) => (
            <button key={s.cliente.id} className="letrero abajo de-cliente" style={{ ...pos(s.x + R * 0.5, s.y + R + 0.2), '--a': CREMA }} onClick={() => entrar(s.cliente)} title={`Abrir el espacio de ${s.cliente.nombre}`}>
              <strong>{s.cliente.nombre}</strong><span className="jefe">Cliente</span><span className="entrar">Entrar</span>
            </button>))}
          {plano.marcas.map((m) => <span key={m.id} className="letrero adentro hueco" style={{ ...pos(m.libre.x + R * 0.5, m.libre.y + R * 0.5), '--a': CREMA }}><strong>Sitio libre</strong></span>)}
          <span className="mini zona siempre" style={pos(cafe.x + 4.5, fondo - 0.4)}>Café y descanso</span>
          <svg className="globos" ref={globos} viewBox={`${v.x} ${v.y} ${v.w} ${v.h}`}>
            {globosDe.map((x) => { const g = gente.find((y) => y.id === x.de); return (g || x.fijo) && <Dicho key={x.clave} de={x.de} fijo={x.fijo} texto={x.de === 'dueno' ? x.texto : `${x.nombre}: ${x.texto}`} color={g?.tinte ?? g?.color ?? x.color} verFicha={x.destino && (() => alElegir(x.destino))} />; })}
          </svg>
          <span className="mini zona juegos siempre encima" style={pos(plano.juegos.x + 4.6, 0, ALTO)}>Sala de videojuegos</span>
        </div>
      </div>
      <div className="zoom"><button onClick={() => acercar(-0.5)} disabled={zoom <= 1} aria-label="Alejar">−</button><button onClick={() => acercar(0.5)} disabled={zoom >= 3} aria-label="Acercar">+</button><button onClick={() => { setCentro(null); setZoom(1); setCerca(false); }} disabled={zoom === 1}>Ver todo</button><button onClick={pantallaCompleta}>Pantalla completa</button></div>
    </>
  );
}
