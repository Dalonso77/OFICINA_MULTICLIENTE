// Plano de la oficina: dónde va cada sala, cada mueble y cada lugar de descanso. También calcula los caminos.
export const R = 11.2; // lado de una sala
export const P = 11.9; // de una sala a la siguiente, a lo largo de un pasadizo

// Medidas dentro de una sala.
export const MESA = { x: 3.3, y: 3.3, w: 3.6, d: 1.3 };
export const LIDER = [4.9, 2.65];
export const ESPERA = [7.8, 3.8];
export const VISITA = [3.9, 6.8]; // donde se para el coordinador cuando va a conversar
export const CONSULTA = [[2.1, 6.9], [5.2, 7.5], [8.3, 7.3]]; // donde se para quien viene de otra área a pedir algo
export const MAQUETA = [2.4, 2.9]; // en la sala de un cliente
export const RONDA = [6.4, 6.6]; // donde se para Diego cuando pasa por una sala
export const PUESTOS = [[0.8, 8.4], [3.8, 8.4], [8.8, 1.3], [0.5, 5.1], [8.8, 5.4]];
export const MESITA = { w: 1.5, d: 0.8 };
export const PUERTA = [7, 9.8]; // tramo abierto, en el lado de adelante
export const PUERTA_ATRAS = [5.9, 8.6]; // en las salas que quedan del otro lado del pasadizo, la puerta va atrás
export const silla = ([x, y]) => [x + 0.75, y - 0.35];

// Café, al frente. [x, y, ancho, fondo] desde su esquina.
const EN_CAFE = {
  barra: [1, 0.6, 9.2, 1.4],
  capsulaA: [11.6, 0.7, 2.1, 2.1], capsulaB: [14.8, 0.7, 2.1, 2.1],
  sofaA: [0.6, 5.2, 1.5, 6], sofaB: [2.8, 4.8, 6, 1.5],
  mesaBaja: [4.4, 7.8, 2.4, 2.4],
  mesaAlta: [10.8, 4.6, 1.6, 1.6], mesaAltaB: [10.6, 8.4, 1.6, 1.6],
  arbol: [13.8, 7.6, 3.2, 3.2],
};
// Sala de videojuegos, en la esquina de adelante.
const EN_JUEGOS = {
  pantalla: [3.2, 0.6, 6.4, 0.5],
  arcadeA: [0.4, 2.6, 1.5, 1.4], arcadeB: [0.4, 4.8, 1.5, 1.4], arcadeC: [0.4, 7, 1.5, 1.4],
  juego: [5.6, 5.7, 4, 2.2],
  simuladorA: [3.4, 9.4, 2.6, 1.6], simuladorB: [7.4, 9.4, 2.6, 1.6],
};
const LADO_JUEGOS = 11.5;
const BARANDAS = [
  ...[0, 1, 2, 3].map((i) => [i * 2.2, 0, 2.2, 0.16]),
  ...[0, 1, 2, 3].map((i) => [0, i * 2.1, 0.16, 2.1]),
];
const LUGARES = [
  { g: 'cafe', x: 2.2, y: 3.1, pose: 'cafe' }, { g: 'cafe', x: 5.4, y: 3.1, pose: 'cafe' }, { g: 'cafe', x: 8.6, y: 3.1, pose: 'cafe' },
  { g: 'sofa', x: 1.6, y: 6.2, pose: 'sentado', z: 0.5 }, { g: 'sofa', x: 1.6, y: 10, pose: 'sentado', z: 0.5 },
  { g: 'sofa', x: 3.8, y: 5.8, pose: 'sentado', z: 0.5 }, { g: 'sofa', x: 7.6, y: 5.8, pose: 'sentado', z: 0.5 },
  { g: 'mesa', x: 10, y: 6.6, pose: 'conversar' }, { g: 'mesa', x: 13.2, y: 5.4, pose: 'conversar' },
  { g: 'mesaB', x: 9.8, y: 9.8, pose: 'cafe' }, { g: 'mesaB', x: 12.8, y: 10.4, pose: 'conversar' },
  { g: 'capsulas', x: 12.7, y: 2.1, pose: 'sentado', z: 0.62 }, { g: 'capsulas', x: 15.9, y: 2.1, pose: 'sentado', z: 0.62 },
  { g: 'consola', x: 4.8, y: 3.6, pose: 'jugar', juegos: true }, { g: 'consola', x: 8.2, y: 3.6, pose: 'jugar', juegos: true },
  { g: 'arcade', x: 2.7, y: 5.5, pose: 'jugar', juegos: true }, { g: 'arcade', x: 2.7, y: 7.7, pose: 'jugar', juegos: true },
  { g: 'hockey', x: 4.6, y: 6.8, pose: 'jugar', juegos: true }, { g: 'hockey', x: 10.6, y: 6.8, pose: 'jugar', juegos: true },
  { g: 'simulador', x: 4.4, y: 10.4, pose: 'sentado', z: 0.5, juegos: true }, { g: 'simulador', x: 8.4, y: 10.4, pose: 'sentado', z: 0.5, juegos: true },
];

export const puertaDe = (s) => s.puerta ?? (s.atras ? PUERTA_ATRAS : PUERTA);

/** Paredes de una sala: macizas hacia el fondo y mamparas de vidrio hacia adelante, con una puerta. Cada tramo es [x, y, ancho, fondo, esVidrio]. */
export function muros(s) {
  const l = [];
  const g = 0.16;
  const L = s.l ?? R;
  const [a, b] = puertaDe(s);
  const tramos = (desde, hasta) => { const n = Math.max(1, Math.round((hasta - desde) / 1.6)); return Array.from({ length: n }, (_, i) => [desde + ((hasta - desde) * i) / n, (hasta - desde) / n]); };
  const enX = (y, desde, hasta, v) => tramos(desde, hasta).forEach(([x, w]) => l.push([s.x + x, s.y + y, w, g, v]));
  const enY = (x, desde, hasta, v) => tramos(desde, hasta).forEach(([y, d]) => l.push([s.x + x, s.y + y, g, d, v]));
  if (s.atras) { enX(0, 0, a, true); enX(0, b, L, true); } else if (s.y > 1) enX(0, 0, L, false);
  if (s.x > 1) enY(0, 0, L, false);
  if (s.enY) { enX(L - g, 0, L, true); enY(L - g, 0, a, true); enY(L - g, b, L, true); } // se abre hacia la derecha
  else if (s.atras) { enX(L - g, 0, L, true); enY(L - g, 0, L, true); }
  else { enY(L - g, 0, L, true); enX(L - g, 0, a, true); enX(L - g, b, L, true); }
  return l;
}

/** Oficina de Diego, en la esquina principal. Medidas desde su propia esquina: [x, y, ancho, fondo]. */
export const CEO = {
  l: 15.4, puerta: [11.6, 14.6],
  escritorio: [4.8, 4, 5.1, 1.7], silla: [6.7, 2.3, 1.3, 0.35],
  sofa: [1, 8.6, 1.6, 4], mesita: [3.7, 9.8, 1.4, 1.8],
  maqueta: [8.4, 9.2, 3.3, 2.4], trofeos: [11.6, 0.6, 3, 0.8],
};
const LUGARES_CEO = [
  { x: 7.35, y: 3.2, pose: 'trabajando' }, { x: 2, y: 9.5, pose: 'sentado', z: 0.5 }, { x: 2, y: 11.6, pose: 'sentado', z: 0.5 },
  { x: 10, y: 12.5, pose: 'conversar' }, { x: 12.4, y: 5, pose: 'cafe' },
];

/** Sala de directorio: un salón de vidrio junto a la oficina de Diego. Medidas desde su esquina. */
export const DIR = { w: 15.4, d: 11, puerta: [12.4, 14.8], mesa: [4.4, 4.3, 8.4, 2.4], plantas: [[14.3, 1.1], [1.1, 9.9]] };
const SILLAS = [ // la cabecera es de Diego; las cuatro del fondo miran hacia la pantalla del usuario
  [3.4, 5.5], [5.45, 3.6], [7.55, 3.6], [9.65, 3.6], [11.75, 3.6], [5.45, 7.7], [7.55, 7.7], [9.65, 7.7], [11.75, 7.7],
];
function murosDirectorio({ x, y, w, d }) {
  const g = 0.16;
  const [a, b] = DIR.puerta;
  const l = [[x, y, g, d], [x + b, y, w - b, g]]; // el primero es la pared maciza
  for (let i = 0; i < 6; i++) l.push([x + (a * i) / 6, y, a / 6, g]);
  for (let i = 0; i < 8; i++) l.push([x + (w * i) / 8, y + d - g, w / 8, g]);
  for (let i = 0; i < 6; i++) l.push([x + w - g, y + (d * i) / 6, g, d / 6]);
  return l;
}

/** Ancho del logo del centro, de frente a la pantalla. */
export const LOGO = 360;

/**
 * Edificio principal: un pasadizo largo con salas a los dos lados, que nace en la puerta de Diego.
 * Otro pasadizo baja y cruza el jardín hasta las áreas de venta («apartado» en organigrama.json).
 * Más abajo están las secciones de marcas. Cada una tiene su cruce, una sala por cliente y un sitio libre.
 */
export function crearPlano(areas, secciones = []) {
  const propias = areas.filter((a) => !a.apartado);
  const ventas = areas.filter((a) => a.apartado);
  const atras = propias.slice(0, 3);
  const frente = propias.slice(3);
  const X1 = 17.4; // donde empieza la fila del fondo
  const X2 = 40; // donde empiezan las salas de adelante, después del café
  const PASILLO = [12, 15.6];
  const fondo = 29.2;
  const salas = [
    ...atras.map((area, k) => ({ area, x: X1 + k * P, y: 0.4, pared: 'y' })),
    ...frente.map((area, k) => ({ area, x: X2 + k * P, y: 16.2, atras: true, letrero: 'abajo' })),
  ];
  const ceo = { x: 0.4, y: 0.4, l: CEO.l, puerta: CEO.puerta, enY: true };
  const juegos = { x: X1 + atras.length * P, y: 0.4, l: LADO_JUEGOS };
  const cafe = { x: 22, y: 16.8, w: 17.2, d: 11.7 };
  const directorio = { x: 0.8, y: 17.8, w: DIR.w, d: DIR.d };
  const enSala = frente.length < 2; // si sobra un sitio, el logo va ahí; si no, en la terraza del apartado
  const ancho = Math.max(juegos.x + LADO_JUEGOS, X2 + Math.max(frente.length + (enSala ? 1 : 0), 1) * P - 0.7) + 0.4;

  // Dos bloques aparte. Primero las áreas de venta; después, cada sección de marcas, con su propio pasadizo.
  let anexo = null;
  const marcas = [];
  const espacios = [];
  const puentes = [];
  const pasadizos = [[15.9, PASILLO[0], ancho - 16.1, 3.6], [12.4, PASILLO[1] + 0.3, 5.4, 1.8]];
  const Y = fondo + 4;
  let baja = fondo - 0.2; // hasta dónde llega el pasadizo que baja
  if (ventas.length || secciones.length) {
    baja = Y + 12;
    ventas.forEach((area, k) => salas.push({ area, x: k ? 22.2 + (k - 1) * P : 5.8, y: Y + 0.4, letrero: k ? 'derecha' : 'izquierda' }));
    let x = 5.2;
    for (const sec of secciones) {
      const w = (sec.clientes.length + 1) * P + 0.5;
      marcas.push({ ...sec, x, y: Y + 18.8, w, d: 15.2, cruce: marcas.length ? x + 1.2 : 17.4 });
      x += w + 2.4;
    }
    anexo = { x: 5.2, y: Y, w: Math.max(28.9 + Math.max(0, ventas.length - 2) * P, ...marcas.map((m) => m.cruce)), d: 15.2 };
    puentes.push({ x: 17.4, y: fondo, w: 4.4, d: 4, texto: 'VENTAS' });
    pasadizos.push([5.8, baja, anexo.w - 1.2, 2.8]);
  }
  for (const m of marcas) {
    puentes.push({ x: m.cruce, y: Y + anexo.d, w: 4.4, d: 3.6, texto: m.arco, seccion: true });
    m.clientes.forEach((cliente, k) => espacios.push({ cliente, x: m.x + 0.6 + k * P, y: m.y + 3.4, atras: true }));
    m.libre = { x: m.x + 0.6 + m.clientes.length * P, y: m.y + 3.4 };
    pasadizos.push([m.x + 0.4, m.y + 0.3, m.w - 0.8, 2.7], [m.cruce + 0.4, baja + 2.8, 3.6, m.y - baja - 2.5]);
  }
  pasadizos.push([17.8, PASILLO[1], 3.6, baja - PASILLO[1]]);
  const terraza = !enSala && anexo ? { x: anexo.x + anexo.w, y: Y + 3.6, w: 13.4, d: 13 } : null;
  const plaza = terraza ? { x: terraza.x + 6.7, y: terraza.y + 6.5, r: 4.9 } : enSala ? { x: X2 + frente.length * P + R / 2, y: 16.2 + 6.2, r: 4.9 } : { x: ancho + 7, y: 22, r: 4.9 };
  const suelos = [{ x: 0, y: 0, w: ancho, d: fondo }, ...puentes, anexo, ...marcas].filter(Boolean);

  directorio.asientos = SILLAS.map(([x, y]) => [directorio.x + x, directorio.y + y]);
  directorio.muros = murosDirectorio(directorio);

  const ubicar = (zona, lista) => Object.entries(lista).map(([k, [x, y, w, d]]) => [k, { x: zona.x + x, y: zona.y + y, w, d }]);
  const muebles = Object.fromEntries([...ubicar(cafe, EN_CAFE), ...ubicar(juegos, EN_JUEGOS)]);
  const barandas = BARANDAS.map(([x, y, w, d]) => [juegos.x + x, juegos.y + y, w, d]);
  const choques = [...Object.values(muebles).map(({ x, y, w, d }) => [x, y, w, d]), ...barandas];
  choques.push([plaza.x - plaza.r * 0.9, plaza.y - plaza.r * 0.9, plaza.r * 0.9 + 9, plaza.r * 0.9 + 9]); // nadie pisa el logo ni lo tapa al pasar por delante
  for (const s of salas) {
    choques.push([s.x + MESA.x, s.y + MESA.y, MESA.w, MESA.d], ...muros(s));
    for (const [x, y] of PUESTOS) choques.push([s.x + x, s.y + y, MESITA.w, MESITA.d]);
  }
  for (const s of espacios) choques.push(...muros(s), [s.x + MAQUETA[0], s.y + MAQUETA[1], 3.3, 2.4]);
  for (const q of puentes) {
    q.muros = [0, 1, 2].flatMap((i) => [q.x, q.x + q.w - 0.16].map((x) => [x, q.y + (i * q.d) / 3, 0.16, q.d / 3]));
    choques.push(...q.muros);
  }
  choques.push(...muros(ceo));
  for (const k of ['escritorio', 'silla', 'sofa', 'mesita', 'maqueta', 'trofeos']) { const [x, y, w, d] = CEO[k]; choques.push([ceo.x + x, ceo.y + y, w, d]); }
  choques.push(...directorio.muros, [directorio.x + DIR.mesa[0], directorio.y + DIR.mesa[1], DIR.mesa[2], DIR.mesa[3]]);
  const lugares = LUGARES.map((l, i) => { const z = l.juegos ? juegos : cafe; return { ...l, i, x: z.x + l.x, y: z.y + l.y }; });
  const rondas = salas.filter((s) => s.area.agente !== null).map((s, n) => ({ g: 'ronda', i: 100 + n, agente: s.area.id, x: s.x + RONDA[0], y: s.y + RONDA[1], pose: 'conversar' }));
  const despacho = LUGARES_CEO.map((l, n) => ({ ...l, g: 'ceo', i: 200 + n, x: ceo.x + l.x, y: ceo.y + l.y }));
  const largoX = Math.max(...suelos.map((q) => q.x + q.w));
  const largoY = Math.max(...suelos.map((q) => q.y + q.d));
  // Fuera de los edificios y del pasadizo no se camina.
  const adentro = ([x, y]) => suelos.some((q) => x >= q.x && y >= q.y && x <= q.x + q.w && y <= q.y + q.d);
  const camino = buscador(largoX, largoY, choques, adentro);
  // Hasta dónde puede ir Diego si toca un punto: el lugar libre más cercano al que se llega caminando. Fuera de la oficina, nada.
  const pisar = (q) => (adentro(q) ? camino.libre(q, [19.6, 14]) : null);
  // Zonas con nombre, para saber quién está junto a quién. «nombres» va sin tildes.
  const zonas = [
    { k: 'juegos', nombres: ['juegos', 'videojuegos'], x: juegos.x, y: juegos.y, w: juegos.l, d: juegos.l },
    { k: 'cafe', nombres: ['cafe', 'descanso'], ...cafe },
    { k: 'directorio', nombres: ['directorio'], x: directorio.x, y: directorio.y, w: DIR.w, d: DIR.d },
    { k: 'ceo', nombres: [], x: ceo.x, y: ceo.y, w: ceo.l, d: ceo.l },
    ...espacios.map((s) => ({ k: `cliente-${s.cliente.id}`, nombres: [], x: s.x, y: s.y, w: R, d: R })),
    ...marcas.map((m) => ({ k: `libre-${m.id}`, nombres: [], ...m.libre, w: R, d: R })),
    ...salas.map((s) => ({ k: `sala-${s.area.id}`, nombres: (s.area.corto ?? s.area.id ?? '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').split(' '), x: s.x, y: s.y, w: R, d: R })),
  ];
  const dentro = (z, x, y, m = 0) => x >= z.x - m && x <= z.x + z.w + m && y >= z.y - m && y <= z.y + z.d + m;
  const zonaDe = (x, y) => zonas.find((z) => dentro(z, x, y))?.k ?? null;
  const juntoA = (x, y) => zonas.filter((z) => dentro(z, x, y, 3)).map((z) => z.k);
  return { espacios, anexo, marcas, puentes, terraza, suelos, zonas, zonaDe, juntoA, pisar, directorio, ceo, despacho, rondas, salas, ancho, fondo, cafe, juegos, plaza, pasadizos, muebles, barandas, choques, lugares, camino };
}

const PASO = 0.5;
const AIRE = 0.3; // para no rozar los muebles

function buscador(ancho, fondo, choques, adentro) {
  const nx = Math.floor(ancho / PASO);
  const ny = Math.floor(fondo / PASO);
  const centro = (k) => [((k % nx) + 0.5) * PASO, (Math.floor(k / nx) + 0.5) * PASO];
  const tapada = Array.from({ length: nx * ny }, (_, k) => {
    const [x, y] = centro(k);
    return !adentro([x, y]) || choques.some(([cx, cy, w, d]) => x > cx - AIRE && x < cx + w + AIRE && y > cy - AIRE && y < cy + d + AIRE);
  });
  const cercana = ([x, y]) => {
    let mejor = -1;
    let dist = Infinity;
    for (let k = 0; k < tapada.length; k++) {
      if (tapada[k]) continue;
      const [a, b] = centro(k);
      const d = (a - x) ** 2 + (b - y) ** 2;
      if (d < dist) { dist = d; mejor = k; }
    }
    return mejor;
  };

  /** El punto libre más cercano entre los que se alcanzan caminando desde «pasillo». */
  let llega = null;
  const libre = ([x, y], pasillo) => {
    if (!llega) {
      const ini = cercana(pasillo);
      llega = new Set([ini]);
      for (const k of llega) { // el conjunto crece mientras se recorre
        const cx = k % nx;
        for (const v of [cx > 0 ? k - 1 : -1, cx < nx - 1 ? k + 1 : -1, k - nx, k + nx]) if (v >= 0 && v < tapada.length && !tapada[v]) llega.add(v);
      }
    }
    let mejor = null;
    let dist = Infinity;
    for (const k of llega) { const c = centro(k); const d = (c[0] - x) ** 2 + (c[1] - y) ** 2; if (d < dist) { dist = d; mejor = c; } }
    return mejor;
  };

  /** Puntos por donde caminar de un sitio a otro sin atravesar muebles. */
  const camino = (desde, hasta) => {
    const ini = cercana(desde);
    const fin = cercana(hasta);
    const [fx, fy] = centro(fin);
    const costo = new Map([[ini, 0]]);
    const previo = new Map();
    const abiertos = new Map([[ini, 0]]);
    while (abiertos.size) {
      let k = -1;
      let f = Infinity;
      for (const [c, v] of abiertos) if (v < f) { f = v; k = c; }
      if (k === fin) break;
      abiertos.delete(k);
      const cx = k % nx;
      const cy = Math.floor(k / nx);
      for (let dx = -1; dx <= 1; dx++) for (let dy = -1; dy <= 1; dy++) {
        const x = cx + dx;
        const y = cy + dy;
        const v = y * nx + x;
        if ((!dx && !dy) || x < 0 || y < 0 || x >= nx || y >= ny || tapada[v]) continue;
        if (dx && dy && (tapada[cy * nx + x] || tapada[y * nx + cx])) continue; // no cortar esquinas
        const g = costo.get(k) + Math.hypot(dx, dy);
        if (g >= (costo.get(v) ?? Infinity)) continue;
        costo.set(v, g);
        previo.set(v, k);
        const [vx, vy] = centro(v);
        abiertos.set(v, g + Math.hypot(vx - fx, vy - fy) / PASO);
      }
    }
    const ruta = [hasta];
    if (previo.has(fin)) for (let k = fin; k !== undefined; k = previo.get(k)) ruta.unshift(centro(k));
    // Se quitan los puntos intermedios de cada tramo recto.
    return ruta.filter((q, i) => {
      if (i === 0 || i === ruta.length - 1) return true;
      const [a, c] = [ruta[i - 1], ruta[i + 1]];
      return Math.abs((q[0] - a[0]) * (c[1] - q[1]) - (q[1] - a[1]) * (c[0] - q[0])) > 1e-6;
    });
  };
  return Object.assign(camino, { libre });
}
