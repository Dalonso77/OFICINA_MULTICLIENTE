// La oficina de Dirección General: la sala más grande, con ventanal completo y el estado de las áreas en la pared.
import { Caja, Cilindro, Disco, Pared, ParedDerecha, Piso, U, p, pts, tono } from './iso.jsx';
import { CEO } from './plano.js';
import { COLOR } from './comun.js';

export const ORO = '#e9bd62';
export const ROJO = '#ff6b6b';
const NOGAL = '#6b4531';
const CUERO = '#2b2f38';

/** Una pantalla por área, colgadas del ventanal, con el estado real de su agente. */
export function PanelAreas({ sala, areas }) {
  const w = 2.5 * U;
  const h = 1.5 * U;
  const paso = Math.min(2.75, (sala.l - 1.2) / areas.length);
  return areas.map((area, i) => {
    const a = area.agente;
    return (
      <ParedDerecha key={area.id} x={sala.x + 0.1} y={sala.y + sala.l - 0.7 - i * paso} z={3.35}>
        <g transform={`scale(${Math.min(1, (paso - 0.2) / 2.5)})`}>
          <rect width={w} height={h} rx="6" fill="#0b121a" stroke={area.color} strokeWidth="2.5" strokeDasharray={!a ? '6 5' : undefined} />
          <rect width={w} height="16" rx="6" fill={area.color} /><text x={w / 2} y="12" textAnchor="middle" className="panel-area">{area.corto}</text>
          <circle cx="13" cy="35" r="6" fill={a ? COLOR[a.estado] : '#5b6d7c'} />
          <text x="25" y="39" className="panel-dato" fill={a ? COLOR[a.estado] : '#b3c0ca'}>{!a ? 'Por crear' : { trabajando: 'Trabaja', esperando: 'Te espera', libre: 'Libre', desconectado: 'Cerrada', sindatos: 'Sin datos' }[a.estado]}</text>
        </g>
      </ParedDerecha>
    );
  });
}

/** Tablero de la pared principal: cuántas áreas hay y cómo están cubiertos los puestos. */
export function Tablero({ areas, total }) {
  const w = 9.6 * U;
  const h = 2.7 * U;
  const puestos = areas.flatMap((a) => a.puestos);
  const n = (t) => puestos.filter((q) => q.tipo === t).length;
  const trabajan = [...areas.filter((a) => a.agente?.estado === 'trabajando'), ...puestos.filter((q) => q.estado === 'trabajando')].length;
  const filas = [
    [COLOR.libre, `${n('S')} subagentes · ${n('P')} personas`],
    [COLOR.sindatos, `${n('C')} puestos cubiertos por otro`],
    [ORO, `${n('X')} puestos por crear`],
    [trabajan ? COLOR.trabajando : COLOR.desconectado, trabajan ? `${trabajan} trabajando ahora` : 'Nadie trabaja ahora'],
  ];
  const corte = 118;
  return (
    <Pared x={1.3} y={0.1} z={4.1}>
      <rect x="-6" y="-6" width={w + 12} height={h + 12} rx="11" fill={ORO} opacity=".2" />
      <rect width={w} height={h} rx="7" fill="#0b121a" stroke={ORO} strokeWidth="3.5" />
      <g textAnchor="middle"><rect width={corte} height={h} rx="7" fill={ORO} /><text x={corte / 2} y="60" className="tablero-dias" style={{ fontSize: 56 }}>{total}</text><text x={corte / 2} y="81" className="tablero-pie">áreas</text></g>
      {filas.map(([c, texto], i) => <g key={i}><circle cx={corte + 16} cy={17 + i * 21.5} r="5" fill={c} /><text x={corte + 27} y={22.5 + i * 21.5} className="tablero-dato">{texto}</text></g>)}
    </Pared>
  );
}

export function PisoCEO({ sala, elegida }) {
  const { x, y, l } = sala;
  const m = CEO.sofa;
  const tablas = Array.from({ length: Math.floor(l / 0.9) }, (_, i) => `M${p(x, y + (i + 1) * 0.9).join(' ')}L${p(x + l, y + (i + 1) * 0.9).join(' ')}`).join('');
  return (
    <g className={`sala ${elegida ? 'elegida' : ''}`}>
      <Piso x={x} y={y} w={l} d={l} color="#2c211d" />
      <path d={tablas} stroke="#4a372e" strokeWidth="1.6" />
      <Piso x={x} y={y} w={l} d={l} color="url(#brillo)" />
      <Piso x={x + 3.4} y={y + 1.7} w={7.8} d={5} color="#23262f" stroke={ORO} strokeWidth="3" />
      <Piso x={x + 3.75} y={y + 2.05} w={7.1} d={4.3} color="none" stroke={ORO} strokeWidth="1.2" opacity=".6" />
      <Disco x={x + m[0] + 2.6} y={y + m[1] + 2} r={2.9} fill="#3b3540" stroke={ORO} strokeWidth="2" />
      <Piso x={x + l + 0.1} y={y + CEO.puerta[0] + 0.2} w={1.1} d={CEO.puerta[1] - CEO.puerta[0] - 0.4} color={ORO} opacity=".85" />
      <Piso className="borde" x={x + 0.3} y={y + 0.3} w={l - 0.6} d={l - 0.6} color="none" stroke={ORO} strokeWidth="4" />
    </g>
  );
}

export function Maqueta({ x, y, w, d }) {
  const lotes = [];
  for (let i = 0; i < 4; i++) for (let j = 0; j < 3; j++) lotes.push([x + 0.35 + i * 0.72, y + 0.3 + j * 0.68, 1.02 + (3 - i) * 0.09, (i * 3 + j) % 4]);
  return (
    <g>
      <Caja x={x + 0.2} y={y + 0.2} w={w - 0.4} d={d - 0.4} h={0.85} color="#3a2a22" />
      <Caja x={x} y={y} z={0.85} w={w} d={d} h={0.14} color={ORO} techo="#7d6a4c" />
      {lotes.map(([a, b, z, k], i) => <g key={i}><Caja x={a} y={b} z={0.99} w={0.6} d={0.56} h={z - 0.93} color={['#5fae7c', '#79bf84', '#4f9a72', '#8cc78c'][k]} />{k !== 1 && <Caja x={a + 0.15} y={b + 0.13} z={z + 0.06} w={0.28} d={0.26} h={0.24} color="#f4efe4" />}</g>)}
      <polygon points={pts([x, y + d, 1.9], [x + w, y + d, 1.9], [x + w, y + d, 0.99], [x, y + d, 0.99])} fill="#bfe9f5" opacity=".12" stroke="#dff6fc" strokeWidth="1.5" />
      <polygon points={pts([x + w, y, 1.9], [x + w, y + d, 1.9], [x + w, y + d, 0.99], [x + w, y, 0.99])} fill="#bfe9f5" opacity=".16" stroke="#dff6fc" strokeWidth="1.5" />
    </g>
  );
}

/** Muebles de la oficina: [clave, profundidad, dibujo]. */
export function mueblesCEO(sala) {
  const en = ([x, y, w, d]) => ({ x: sala.x + x, y: sala.y + y, w, d });
  const prof = (q) => q.x + q.y + (q.w + q.d) / 2;
  const l = [];
  const e = en(CEO.escritorio);
  for (let i = 0; i < 3; i++) {
    const q = { ...e, x: e.x + (i * e.w) / 3, w: e.w / 3 };
    l.push([`esc${i}`, prof(q), <g>
      <Caja {...q} h={0.95} color={NOGAL} /><Caja x={q.x} y={q.y} z={0.95} w={q.w} d={q.d} h={0.13} color={tono(NOGAL, 0.18)} />
      <polyline points={pts([q.x, q.y + q.d, 0.1], [q.x + q.w, q.y + q.d, 0.1], ...(i === 2 ? [[q.x + q.w, q.y, 0.1]] : []))} fill="none" stroke={ORO} strokeWidth="4" />
      {i !== 1 && <Pared x={q.x + 0.3} y={q.y + 0.8} z={2}><rect width={1.25 * U} height={0.8 * U} rx="3" fill="#7fe3f0" opacity=".34" stroke="#7fe3f0" strokeWidth="1.8" /><path d="M7 21l8-8 7 5 12-12" fill="none" stroke={ORO} strokeWidth="2.4" /></Pared>}
      {i === 1 && <Pared x={q.x + 0.12} y={q.y + q.d + 0.01} z={0.75}><rect width={(q.w - 0.24) * U} height="17" rx="2" fill={ORO} /><text x={((q.w - 0.24) * U) / 2} y="13" textAnchor="middle" className="placa-ceo">DIEGO</text></Pared>}
    </g>]);
  }
  const s = en(CEO.silla);
  l.push(['trono', prof(s), <g><Caja {...s} z={0.3} h={2.1} color={CUERO} techo={ORO} /><Caja x={s.x} y={s.y + s.d} z={0.5} w={s.w} d={0.5} h={0.18} color={tono(CUERO, 0.12)} /></g>]);
  const f = en(CEO.sofa);
  for (let i = 0; i < 2; i++) {
    const q = { ...f, y: f.y + i * 2, d: 2 };
    l.push([`sofaceo${i}`, prof(q), <g><Caja {...q} w={0.42} h={1.25} color={CUERO} techo={tono(CUERO, 0.2)} /><Caja x={q.x + 0.42} y={q.y} w={q.w - 0.42} d={2} h={0.55} color={tono(CUERO, 0.14)} /></g>]);
  }
  const c = en(CEO.mesita);
  l.push(['mesaceo', prof(c), <g><Caja {...c} h={0.42} color="#15181d" techo="#cfe8ee" /><Piso x={c.x} y={c.y} z={0.43} w={c.w} d={c.d} color="none" stroke={ORO} strokeWidth="2.5" /><Cilindro x={c.x + 0.7} y={c.y + 0.9} z={0.43} r={0.2} h={0.3} color="#f4f7fa" techo="#6b4a35" /></g>]);
  const m = en(CEO.maqueta);
  l.push(['maqueta', prof(m), <Maqueta {...m} />]);
  const t = en(CEO.trofeos);
  l.push(['trofeos', prof(t), <g><Caja {...t} h={1.3} color={NOGAL} /><Caja x={t.x} y={t.y} z={1.3} w={t.w} d={t.d} h={0.08} color={ORO} />
    {[0.5, 1.4, 2.3].map((k, i) => <g key={k}><Cilindro x={t.x + k} y={t.y + 0.4} z={1.38} r={0.14} h={0.3} color="#8a6420" /><Cilindro x={t.x + k} y={t.y + 0.4} z={1.68} r={0.22} h={[0.34, 0.5, 0.34][i]} color={ORO} /></g>)}</g>]);
  return l;
}
