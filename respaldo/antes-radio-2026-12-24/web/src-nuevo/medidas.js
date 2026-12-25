// Medidas y cuentas sin dibujo, para poder probarlas.
export const U = 36;
const C = 0.866 * U;
const S = 0.5 * U;
export const p = (x, y, z = 0) => [(x - y) * C, (x + y) * S - z * U];

/** Al revés de «p»: qué punto del piso (z = 0) está en ese lugar del dibujo. */
export const alPiso = (a, b) => [(a / C + b / S) / 2, (b / S - a / C) / 2];

/** Cuánto hay que subir cada globo para que ninguno tape a otro. Cada uno es { x, y, w, h }, con «x, y» en su punta de abajo. */
export function apilar(globos, aire = 5) {
  const puestos = [];
  const sube = new Map();
  for (const g of [...globos].sort((a, b) => b.y - a.y || a.x - b.x)) { // primero el de más adelante
    let y = g.y;
    for (let choca = true; choca;) {
      choca = false;
      for (const o of puestos) if (Math.abs(o.x - g.x) < (o.w + g.w) / 2 + aire && y > o.y - o.h - aire && y - g.h < o.y + aire) { y = o.y - o.h - aire; choca = true; }
    }
    puestos.push({ ...g, y });
    sube.set(g, g.y - y);
  }
  return globos.map((g) => sube.get(g));
}

/** Días que faltan para una fecha «AAAA-MM-DD», contados por calendario. */
export function diasPara(fecha, hoy = new Date()) {
  const [a, m, d] = fecha.split('-').map(Number);
  return Math.round((Date.UTC(a, m - 1, d) - Date.UTC(hoy.getFullYear(), hoy.getMonth(), hoy.getDate())) / 86_400_000);
}
