import { tono } from './iso.jsx';

const PELO = {
  corto: <path d="M-19-91C-22-113 21-116 19-90C15-99 6-102-3-101C-11-101-16-98-19-91Z" />,
  ondas: <path d="M-20-78C-30-92-21-116 0-115C22-116 29-92 21-77C19-84 18-92 14-97C4-94-9-95-14-99C-17-93-18-86-20-78Z" />,
  recogido: <><circle cx="0" cy="-117" r="8.5" /><path d="M-19-88C-22-113 22-113 19-88C14-99-13-100-19-88Z" /></>,
  liso: <path d="M-20-70C-25-96-18-115 0-115C18-115 25-96 20-70L15-74C17-86 15-94 11-98C2-93-9-94-14-98C-16-90-16-82-15-74Z" />,
};

function Accesorio({ tipo }) {
  if (tipo === 'lentes') return <g fill="none" stroke="#20262c" strokeWidth="1.8"><circle cx="-7" cy="-87" r="5.2" /><circle cx="7" cy="-87" r="5.2" /><path d="M-1.8-87h3.6" /></g>;
  if (tipo === 'audifonos') return <g fill="none" stroke="#e8edf0" strokeWidth="3"><path d="M-19-88C-21-116 21-116 19-88" /><path d="M-18-82C-17-72-9-71-5-73" strokeWidth="1.8" /><path d="M-19-91v9M19-91v9" strokeWidth="6" strokeLinecap="round" /></g>;
  if (tipo === 'lapiz') return <path d="M12-100L27-107" stroke="#f2c14e" strokeWidth="3.4" strokeLinecap="round" />;
  return null;
}

/**
 * Personaje dibujado de frente; el origen está en sus pies.
 * pose: trabajando, esperando, cafe, conversar, jugar, sentado, caminando, quieto, desconectado o cara
 */
export function Personaje({ aspecto = {}, color, pose, retraso = 0 }) {
  const { piel = '#dba888', pelo = '#2c2523', peinado = 'corto', accesorio } = aspecto;
  const manga = tono(color, -0.14);
  const dormido = pose === 'desconectado';
  const sentado = pose === 'sentado';
  const mano = (x, y) => <circle cx={x} cy={y} r="5" fill={piel} />;
  const brazo = (d) => <path d={d} fill="none" stroke={manga} strokeWidth="8.5" strokeLinecap="round" />;
  const taza = (
    <g transform="translate(0 -49)"><rect x="-7" y="-7" width="12" height="13" rx="2.5" fill="#f4f7fa" /><path d="M5-4c6 0 6 7 0 7" fill="none" stroke="#f4f7fa" strokeWidth="2.4" />
      <path className="vapor" d="M-3-10c-3-4 3-6 0-10M2-10c-3-4 3-6 0-10" fill="none" stroke="#fff" strokeWidth="1.5" strokeLinecap="round" /></g>
  );
  return (
    <g className={`personaje pose-${pose}`} style={{ '--retraso': `${retraso}s` }}>
      {!sentado && <ellipse cx="0" cy="0" rx="22" ry="9" fill="#000" opacity=".3" />}
      {['a', 'b'].map((l) => {
        const x = l === 'a' ? -8 : 8;
        return (
          <g key={l} className={`pierna-${l}`}>
            <path d={sentado ? `M${x}-30L${x * 1.3}-20V-4` : `M${x}-32V-5`} fill="none" stroke="#33404d" strokeWidth="11" strokeLinecap="round" strokeLinejoin="round" />
            <path d={`M${x * (sentado ? 1.3 : 1) - 5}-1h10`} stroke="#eef2f5" strokeWidth="6" strokeLinecap="round" />
          </g>
        );
      })}
      <g className="cuerpo">
        <path d="M-18-34C-20-52-17-67 0-68C17-67 20-52 18-34C8-29-8-29-18-34Z" fill={color} />
        <path className="rostro" d="M-6-68L0-58L6-68Z" fill="#f4f1ea" />
        {pose === 'trabajando' && <>
          <g className="brazo-a">{brazo('M-16-59C-26-50-22-41-11-40')}{mano(-9, -40)}</g>
          <g className="brazo-b">{brazo('M16-59C26-50 22-41 11-40')}{mano(9, -40)}</g>
        </>}
        {(pose === 'esperando' || pose === 'conversar') && <>
          {brazo('M-16-59C-24-50-24-42-21-34')}{mano(-21, -32)}{brazo('M16-59C24-50 24-42 21-34')}{mano(21, -32)}
        </>}
        {(pose === 'cafe' || sentado) && <>
          {brazo('M-16-59C-26-50-22-42-9-43')}{brazo('M16-59C25-50 20-43 8-43')}{taza}{mano(-9, -44)}{mano(9, -44)}
        </>}
        {pose === 'jugar' && <>
          <g className="brazo-juega">{brazo('M-16-59C-27-54-27-47-22-42')}{mano(-20, -40)}</g>
          <g className="brazo-juega otro">{brazo('M16-59C27-54 27-47 22-42')}{mano(20, -40)}</g>
        </>}
        {pose === 'caminando' && <>
          <g className="brazo-camina-a">{brazo('M-16-59C-23-50-23-43-21-36')}{mano(-21, -33)}</g>
          <g className="brazo-camina-b">{brazo('M16-59C23-50 23-43 21-36')}{mano(21, -33)}</g>
        </>}
        {(dormido || pose === 'quieto') && brazo('M-16-59C-26-46-20-38-10-37M16-59C26-46 20-38 10-37')}
        <g className="cabeza">
          <path d="M-5-72h10v9q-5 4-10 0Z" fill={tono(piel, -0.14)} />
          <ellipse cx="0" cy="-87" rx="17.5" ry="18.5" fill={piel} />
          <g fill={pelo}>{PELO[peinado] ?? PELO.corto}</g>
          <g className="rostro">
            {dormido
              ? <path d="M-11-86q4 3 8 0M3-86q4 3 8 0" fill="none" stroke="#2a2320" strokeWidth="1.8" strokeLinecap="round" />
              : <g className="ojos" fill="#231d1b"><circle cx="-7" cy="-87" r="2.2" /><circle cx="7" cy="-87" r="2.2" /></g>}
            <path d={pose === 'esperando' ? 'M-3-78h6' : 'M-4-79q4 4 8 0'} fill="none" stroke="#8a4c3b" strokeWidth="1.8" strokeLinecap="round" />
            <Accesorio tipo={accesorio} />
          </g>
          <path className="nuca" d="M-18-90C-19-112 19-112 18-90C18-76 10-70 0-70C-10-70-18-76-18-90Z" fill={pelo} />
        </g>
      </g>
    </g>
  );
}

const PIELES = ['#e3b08c', '#c98e68', '#f0c8a8', '#a86f4d', '#d9a27c'];
const PELOS = ['#2a2224', '#5a3726', '#1c1b20', '#80563a', '#3b2d2a'];
const PEINADOS = ['corto', 'ondas', 'recogido', 'liso'];
/** Cada tipo de subagente recibe siempre el mismo aspecto, también los que aparezcan después. */
export function aspectoDe(tipo) {
  let h = 7;
  for (const c of tipo) h = (h * 31 + c.charCodeAt(0)) >>> 0;
  return { piel: PIELES[h % 5], pelo: PELOS[(h >> 4) % 5], peinado: PEINADOS[(h >> 7) % 4], accesorio: [null, 'lentes', null, 'audifonos'][(h >> 10) % 4] };
}
