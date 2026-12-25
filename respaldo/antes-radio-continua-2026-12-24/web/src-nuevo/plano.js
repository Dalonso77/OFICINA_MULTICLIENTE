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
const EN_CAFE = { // la plaza central: el núcleo al medio y el descanso alrededor
  mesaBaja: [6.6, 6.7, 6.4, 6.4], // el núcleo holográfico
  barra: [5, 0.8, 9.2, 1.4],
  capsulaA: [14.8, 0.8, 2.1, 2.1], capsulaB: [17, 3.2, 2.1, 2.1],
  sofaA: [0.8, 5, 1.5, 6], sofaB: [2.4, 14.6, 6, 1.5],
  mesaAlta: [15, 8.4, 1.6, 1.6], mesaAltaB: [14, 13, 1.6, 1.6],
  radio: [9.7, 14.7, 2.9, 1.5],
  arbol: [15.6, 15.8, 3.2, 3.2], arbolB: [0.7, 0.8, 3.2, 3.2],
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
  ...[1, 2, 3].map((i) => [i * 2.2, 0, 2.2, 0.16]), // se entra por la esquina, desde el pasadizo
  ...[0, 1, 2, 3].map((i) => [0, i * 2.1, 0.16, 2.1]),
];
const LUGARES = [
  { g: 'cafe', x: 6.4, y: 3.2, pose: 'cafe' }, { g: 'cafe', x: 9.6, y: 3.2, pose: 'cafe' }, { g: 'cafe', x: 12.8, y: 3.2, pose: 'cafe' },
  { g: 'sofa', x: 1.8, y: 6, pose: 'sentado', z: 0.5 }, { g: 'sofa', x: 1.8, y: 9.8, pose: 'sentado', z: 0.5 },
  { g: 'sofa', x: 3.4, y: 15.6, pose: 'sentado', z: 0.5 }, { g: 'sofa', x: 7.2, y: 15.6, pose: 'sentado', z: 0.5 },
  { g: 'mesa', x: 14.2, y: 10.4, pose: 'conversar' }, { g: 'mesa', x: 17.4, y: 9.2, pose: 'conversar' },
  { g: 'mesaB', x: 13.2, y: 14.4, pose: 'cafe' }, { g: 'mesaB', x: 16.2, y: 15, pose: 'conversar' },
  { g: 'capsulas', x: 15.9, y: 2.2, pose: 'sentado', z: 0.62 }, { g: 'capsulas', x: 18.1, y: 4.6, pose: 'sentado', z: 0.62 },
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
  if (s.izq) { enY(0, 0, a, true); enY(0, b, L, true); enX(0, 0, L, false); enX(L - g, 0, L, true); enY(L - g, 0, L, true); return l; }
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

/**
 * Tres plataformas. Al centro, el equipo alrededor de una plaza con el núcleo; un anillo de pasadizos pasa por todas las puertas.
 * Dos pasadizos del anillo salen como puentes: uno a las marcas para comercializar y otro a las de desarrollo de software.
 */
export function crearPlano(areas, secciones = []) {
  const X = 55.8;
  const Y1 = 41.8; // la plataforma tiene una esquina recortada: hasta aquí llega el lado izquierdo
  const Y2 = 51.6;
  const ventas = areas.filter((a) => a.apartado);
  const propias = areas.filter((a) => !a.apartado);
  // Las áreas de venta quedan junto al puente de las marcas para comercializar.
  const sitios = [
    { x: 17.4, y: 0.4, pared: 'y' }, { x: 29.8, y: 0.4, pared: 'y' }, { x: 42.2, y: 0.4, pared: 'y' },
    { x: 44.2, y: 15.9, atras: true }, { x: 32.3, y: 40, atras: true }, { x: 44.2, y: 27.5, izq: true, puerta: [6, 8.3] },
  ];
  const junto = [{ x: 4.4, y: 30.2, enY: true }, { x: 20.4, y: 40, atras: true }];
  if (propias.length > sitios.length || ventas.length > junto.length) throw new Error('No hay sitio para tantas áreas.');
  const salas = [...propias.map((area, k) => ({ area, ...sitios[k] })), ...ventas.map((area, k) => ({ area, ...junto[k] }))];
  const ceo = { x: 0.4, y: 0.4, l: CEO.l, puerta: CEO.puerta, enY: true };
  const directorio = { x: 0.6, y: 17.8, w: DIR.w, d: DIR.d };
  const juegos = { x: 44.2, y: 40.1, l: LADO_JUEGOS };
  const cafe = { x: 20.2, y: 16, w: 19.6, d: 19.8 };
  const nucleo = { x: cafe.x + 9.8, y: cafe.y + 9.9, r: 3.2 };
  const pasadizos = [
    [16.2, 12, X - 16.2, 3.6], [16.2, 15.6, 3.6, Y2 - 15.6], [19.8, 36.2, 24, 3.4], [40.2, 15.6, 3.6, 20.6], [12.6, 15.9, 3.6, 1.8],
  ];

  const marcas = [];
  const espacios = [];
  const puentes = [];
  secciones.forEach((sec, n) => {
    const largo = (sec.clientes.length + 1) * P + 0.5;
    const alLado = n === 1; // la segunda sección sale por la derecha
    const m = alLado ? { ...sec, x: X + 4, y: 3.8, w: 15.8, d: largo, alLado } : { ...sec, x: 5.6, y: Y2 + 4, w: largo, d: 15.8 };
    const en = (k) => (alLado ? { x: m.x + 4.3, y: m.y + 0.6 + k * P, izq: true } : { x: m.x + 0.6 + k * P, y: m.y + 4.3, atras: true });
    sec.clientes.forEach((cliente, k) => espacios.push({ cliente, ...en(k) }));
    m.libre = en(sec.clientes.length);
    marcas.push(m);
    puentes.push(alLado ? { x: X, y: 11.7, w: 4, d: 4.2, eje: 'x', texto: sec.arco } : { x: 15.9, y: Y2, w: 4.2, d: 4, eje: 'y', texto: sec.arco });
    pasadizos.push(alLado ? [m.x + 0.4, m.y + 0.4, 3.4, m.d - 0.8] : [m.x + 0.4, m.y + 0.4, m.w - 0.8, 3.4], alLado ? [X, 12, 4.4, 3.6] : [16.2, Y2, 3.6, 4.4]);
  });
  if (secciones.length > 2) throw new Error('No hay sitio para más de dos secciones.');
  const base = [{ x: 0, y: 0, w: X, d: Y1 }, { x: 15.6, y: Y1, w: X - 15.6, d: Y2 - Y1 }];
  const suelos = [...base, ...puentes, ...marcas];
  const ancho = X;
  const fondo = Y1;

  directorio.asientos = SILLAS.map(([x, y]) => [directorio.x + x, directorio.y + y]);
  directorio.muros = murosDirectorio(directorio);

  const ubicar = (zona, lista) => Object.entries(lista).map(([k, [x, y, w, d]]) => [k, { x: zona.x + x, y: zona.y + y, w, d }]);
  const muebles = Object.fromEntries([...ubicar(cafe, EN_CAFE), ...ubicar(juegos, EN_JUEGOS)]);
  const barandas = BARANDAS.map(([x, y, w, d]) => [juegos.x + x, juegos.y + y, w, d]);
  const choques = [...Object.values(muebles).map(({ x, y, w, d }) => [x, y, w, d]), ...barandas];
  for (const s of salas) {
    choques.push([s.x + MESA.x, s.y + MESA.y, MESA.w, MESA.d], ...muros(s));
    for (const [x, y] of PUESTOS) choques.push([s.x + x, s.y + y, MESITA.w, MESITA.d]);
  }
  for (const s of espacios) choques.push(...muros(s), [s.x + MAQUETA[0], s.y + MAQUETA[1], 3.3, 2.4]);
  for (const q of puentes) {
    q.muros = q.eje === 'x' ? [q.y, q.y + q.d - 0.16].map((y) => [q.x, y, q.w, 0.16]) : [q.x, q.x + q.w - 0.16].map((x) => [x, q.y, 0.16, q.d]);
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
  const pisar = (q) => (adentro(q) ? camino.libre(q, [18, 14]) : null);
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
  return { espacios, marcas, puentes, suelos, base, nucleo, zonas, zonaDe, juntoA, pisar, directorio, ceo, despacho, rondas, salas, ancho, fondo, cafe, juegos, pasadizos, muebles, barandas, choques, lugares, camino };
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
