import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { armarEmpresa, armarEspacio, estadoPuesto } from '../servidor/organigrama.mjs';
import { pasoDe } from '../servidor/estado.mjs';
import { crearPlano } from '../web/src/plano.js';

const json = (f) => JSON.parse(readFileSync(new URL(`../${f}`, import.meta.url), 'utf8'));
const org = json('organigrama.json');
const empresa = json('empresa.json');
const nlurin = json('clientes/nlurin/ficha.json');
const de = (id) => org.areas.find((a) => a.id === id);
const oficina = (agentes = [], codex = []) => ({ fecha: 1, avisos: [], visita: null, consultas: [], agentes, codex: { activoCon: codex } });
const crm = (x = {}) => ({ id: 'ingenieria', nombre: 'CRM', encontrada: true, estado: 'trabajando', detalle: 'TEXTO PRIVADO', contexto: 'TEXTO PRIVADO', espera: { total: 2, frase: 'TEXTO PRIVADO' }, equipo: [], ...x });
const ORDENES = '## Orden 9: X\nEstado: en curso: TEXTO PRIVADO, comisión 5 %\n';

test('las áreas, los agentes y los tipos son los de la base confirmada', () => {
  assert.equal(org.areas.length + 1, 9); // más Dirección General
  assert.deepEqual(nlurin.areas, org.areas.filter((a) => a.numero).map((a) => a.id));
  assert.equal(org.direccion.persona, 'Diego');
  assert.deepEqual(org.areas.filter((a) => a.numero).map((a) => [a.nombre, a.agente.nombre, a.puestos.map((q) => q.tipo).join('')]), [
    ['Producto y Proyectos', 'Coordinador', 'CSSS'], ['Ingeniería, Data e IA', 'CRM', 'CSSCC'], ['Marketing y Creatividad', 'MARCA', 'SCSSX'],
    ['Operaciones Comerciales', 'AURA', 'SCPPC'], ['Gobierno, Calidad y Seguridad', 'Codex', 'SSSC']]);
  const puestos = org.areas.filter((a) => a.numero).flatMap((a) => a.puestos);
  assert.deepEqual(['S', 'X'].map((t) => puestos.filter((q) => q.tipo === t).length), [12, 1]); // 13 subagentes: 12 existen y 1 por crear (Pauta)
  // Lo aprobado por Diego el 24/12: un jefe por área y sus subagentes, todo «por crear»; valida una persona.
  for (const [id, subagentes, personas] of [['administracion', ['Facturas y pagos', 'Comisiones de líderes y asesores', 'Control de gastos'], ['Contador']], ['b2b', ['Responsable de nuevos clientes', 'Buscador de oportunidades', 'Propuestas y presentaciones', 'Seguimiento de contratos'], []], ['legal', ['Contratos', 'Revisión de publicidad y promesas', 'Datos personales'], ['Abogado']]]) {
    const a = de(id);
    assert.ok(!a.agente && !a.numero && a.responde && a.jefe.tipo === 'X' && a.puestos.every((q) => q.tipo === 'X'));
    assert.deepEqual(a.puestos.filter((q) => !q.persona).map((q) => q.nombre), subagentes);
    assert.deepEqual(a.puestos.filter((q) => q.persona).map((q) => q.nombre), personas);
  }
  for (const q of org.areas.flatMap((a) => a.puestos)) { assert.ok(q.funcion && q.porque && q.referencia.texto && q.tipo in org.tipos); assert.equal(!!q.cubre, q.tipo === 'C'); }
});

test('sin líderes de venta, y sin dinero en lo que llega a un cliente', () => {
  assert.doesNotMatch(JSON.stringify([org, empresa, nlurin]), /l[ií]der(es)? de venta/i);
  assert.doesNotMatch(JSON.stringify([org.areas.filter((a) => a.numero), org.decide, org.tipos, org.direccion, nlurin]), /costo|comisi|ganancia|\bS\/ ?\d|US\$/i);
});

test('el espacio de NLURIN no recibe textos, dinero, rutas ni áreas internas', () => {
  const t = JSON.stringify(armarEspacio(org, nlurin, oficina([crm()]), ORDENES));
  assert.doesNotMatch(t, /TEXTO PRIVADO|comisi|ganancia|costo|b2b|administracion"|"legal"|Escritorio|Cliente [BC]/i);
  assert.equal(JSON.parse(t).trabajo.tareas.find((x) => x.numero === 9).paso, 'en curso');
  assert.equal(JSON.parse(t).trabajo.tareas.find((x) => x.numero === 4).paso, 'sin datos'); // la orden no está: no se inventa
});

test('una orden en curso que espera algo de Diego sale entre sus decisiones', () => {
  assert.equal(pasoDe('en curso (18/12). Falta: prueba en celular (espera su cuenta de GitHub).'), 'te espera');
  assert.equal(pasoDe('en curso. Falta: probar en celular.'), 'en curso');
});

test('sin señal real dice «sin datos»; nada se inventa', () => {
  const s = { tipo: 'S', subagente: 'probador-qa' };
  assert.equal(estadoPuesto(s, [crm()]).estado, 'sindatos');
  assert.equal(estadoPuesto(s, [crm({ equipo: [{ tipo: 'probador-qa', activo: false, ultimoMs: 5 }] })]).estado, 'libre');
  assert.equal(estadoPuesto(s, [crm({ equipo: [{ tipo: 'probador-qa', activo: true, ultimoMs: 5 }] })]).estado, 'trabajando');
  assert.deepEqual(['X', 'C', 'P'].map((tipo) => estadoPuesto({ tipo }, [crm()]).estado), ['porcrear', 'cubierto', 'sindatos']);
  const sinClientes = armarEmpresa(org, empresa, [nlurin], [null]);
  assert.ok(sinClientes.areas.filter((a) => a.agente).every((a) => a.agente.estado === 'sindatos'));
  assert.equal(sinClientes.cartera[0].resumen, null);
  assert.ok(sinClientes.cartera[0].dinero.every((d) => d.valor === null));
  assert.equal(sinClientes.avisos.length, 1);
});

test('las oficinas caben sin que las salas se encimen, y se puede caminar', () => {
  for (const ids of [org.areas.map((a) => a.id), nlurin.areas, ['producto', 'ingenieria', 'gobierno'], ['producto', 'marketing', 'operaciones', 'gobierno'], ['marketing']]) {
    const plan = crearPlano(ids.map(de));
    const salas = plan.salas.filter((s) => s.area);
    assert.equal(salas.length, ids.length);
    const cajas = [plan.ceo, plan.juegos, ...salas].map((s) => [s.x, s.y, s.l ?? 11.2]);
    cajas.forEach(([x, y, l], i) => cajas.slice(i + 1).forEach(([a, b, m]) => assert.ok(x + l <= a || a + m <= x || y + l <= b || b + m <= y)));
    for (const r of plan.rondas) assert.ok(plan.camino([plan.despacho[0].x, plan.despacho[0].y], [r.x, r.y]).length > 2);
  }
});

test('NLURIN es una sala dentro de la oficina, en la zona de marcas, con su propio pasadizo', () => {
  const plan = crearPlano(org.areas, empresa.secciones.map((q) => ({ ...q, clientes: q.clientes.map((id) => ({ id })) })));
  const [comercializar, software] = plan.marcas;
  assert.deepEqual([comercializar.nombre, software.nombre, software.clientes.length], ['Marcas para comercializar', 'Marcas de desarrollo de software', 0]);
  const [n] = plan.espacios;
  const dentro = (q, z) => q.x >= z.x && q.y >= z.y && q.x + 11.2 <= z.x + z.w && q.y + 11.2 <= z.y + z.d;
  for (const q of [n, comercializar.libre]) assert.ok(dentro(q, comercializar));
  assert.ok(dentro(software.libre, software));
  assert.ok(plan.camino([n.x + 7, n.y + 1.5], [software.libre.x + 5, software.libre.y + 5]).length > 3);
  for (const s of plan.salas.filter((s) => s.area.apartado)) assert.ok(dentro(s, plan.anexo));
  assert.deepEqual(plan.puentes.map((q) => q.texto), ['VENTAS', 'COMERCIALIZAR', 'SOFTWARE']);
  for (const s of plan.salas.filter((s) => !s.area.apartado)) assert.ok(dentro(s, plan.suelos[0]), s.area.id);
  const cajas = [n, comercializar.libre, software.libre, ...plan.salas];
  cajas.forEach((a, i) => cajas.slice(i + 1).forEach((b) => assert.ok(a.x + 11.2 <= b.x || b.x + 11.2 <= a.x || a.y + 11.2 <= b.y || b.y + 11.2 <= a.y)));
  assert.equal(plan.zonaDe(n.x + 5, n.y + 5), 'cliente-nlurin');
  // Se llega caminando desde la oficina de Diego, y solo por el pasadizo.
  const ruta = plan.camino([plan.despacho[0].x, plan.despacho[0].y], [n.x + 7, n.y + 1.5]);
  assert.ok(ruta.length > 3);
  let antes = ruta[0];
  for (const q of ruta) { for (let k = 0; k <= 20; k++) { const [x, y] = [0, 1].map((i) => antes[i] + ((q[i] - antes[i]) * k) / 20); assert.ok(plan.suelos.some((z) => x >= z.x && x <= z.x + z.w && y >= z.y && y <= z.y + z.d), `sale del edificio en ${x}, ${y}`); } antes = q; }
});

test('de cada cliente, la sala recibe solo la tarjeta y estados; un cliente no recibe la cartera', () => {
  const nada = { estado: 'libre', pendientes: 0, puestos: {} };
  const r = { fecha: 1, visita: null, consultas: [], tareas: {}, areas: Object.fromEntries(nlurin.areas.map((id) => [id, nada])) };
  const [c] = armarEmpresa(org, empresa, [nlurin], [r]).cartera;
  assert.deepEqual(Object.keys(c.resumen).sort(), ['estados', 'fecha', 'pendientes', 'tareas', 'trabajando']);
  assert.ok(Object.values(c.resumen.estados).every((e) => e === 'libre'));
  assert.doesNotMatch(JSON.stringify(c), /clave|Escritorio|carpeta/i);
  assert.equal(armarEspacio(org, nlurin, oficina([crm()]), ORDENES).cartera, undefined);
  // NLURIN va en su sección; un cliente sin sección no desaparece.
  const donde = (id) => armarEmpresa(org, empresa, [{ ...nlurin, id }], [null]).secciones.map((q) => q.clientes);
  assert.deepEqual([donde('nlurin'), donde('otro')], [[['nlurin'], []], [['otro'], []]]);
});

test('quien no tiene tarea registrada nunca dice que está trabajando', async () => {
  const { contestar } = await import('../web/src/frases.js');
  const yo = { x: 0, y: 0, zona: null, juntoA: [] };
  for (const estado of ['nube', 'sindatos', 'conversando', 'puesto', 'descanso', 'esperando']) for (const texto of ['a trabajar', '¿qué hacen?', 'apúrense']) for (let i = 0; i < 40; i++) {
    const [r] = contestar(texto, [{ id: 'a', nombre: 'A', x: 1, y: 1, zona: null, estado, con: 'CRM' }], yo, { zonas: [] });
    assert.doesNotMatch(r.texto, /en eso estoy|aquí seguimos|^¡sí, jefe|trabajando/i, `${estado}: ${r.texto}`);
  }
});

test('diseño nuevo: tres zonas separadas, nada se encima y se llega caminando a todo', async () => {
  const nuevo = await import('../web/src-nuevo/plano.js');
  const { areas } = armarEmpresa(org, empresa, [nlurin], [null]);
  const plan = nuevo.crearPlano(areas, empresa.secciones.map((q) => ({ ...q, clientes: q.clientes.map((id) => ({ id })) })));
  assert.equal(plan.salas.length, 8); // la gente, una sola vez
  assert.deepEqual(plan.espacios.map((s) => s.cliente.id), ['nlurin']);
  assert.deepEqual(plan.marcas.map((m) => [m.nombre, m.clientes.length]), [['Marcas para comercializar', 1], ['Marcas de desarrollo de software', 0]]);
  const L = (q) => q.l ?? q.w ?? nuevo.R;
  const D = (q) => q.l ?? q.d ?? nuevo.R;
  const cajas = [...plan.salas, ...plan.espacios, ...plan.marcas.map((m) => m.libre), plan.ceo, plan.directorio, plan.juegos, plan.cafe];
  cajas.forEach((a, i) => cajas.slice(i + 1).forEach((b) => assert.ok(a.x + L(a) <= b.x || b.x + L(b) <= a.x || a.y + D(a) <= b.y || b.y + D(b) <= a.y, `${JSON.stringify([a.x, a.y])} con ${JSON.stringify([b.x, b.y])}`)));
  const pasillo = [18, 14];
  const destinos = [...plan.salas.map((s) => [s.x + 6, s.y + 6.6]), ...plan.espacios.map((s) => [s.x + 7, s.y + 7]), ...plan.marcas.map((m) => [m.libre.x + 5, m.libre.y + 5]), ...plan.lugares.filter((l) => l.pose !== 'sentado').map((l) => [l.x, l.y]), [plan.directorio.x + 13, plan.directorio.y + 2]];
  for (const q of destinos) { const a = plan.camino.libre(q, pasillo); assert.ok(Math.hypot(a[0] - q[0], a[1] - q[1]) < 1.2, `no se llega a ${q}`); }
});

test('los subagentes que se muestran como creados tienen su guía, y los dos de Producto solo leen', async () => {
  const { readFile } = await import('node:fs/promises');
  for (const q of org.areas.flatMap((a) => a.puestos).filter((x) => x.tipo === 'S')) {
    const carpetas = [...new Set(nlurin.sesiones.map((s) => s.carpeta))]; // el de Aura está en su propia carpeta
    const guia = await Promise.any(carpetas.map((c) => readFile(`${c}/.claude/agents/${q.subagente}.md`, 'utf8')));
    assert.match(guia, new RegExp(`^name: ${q.subagente}\\s*$`, 'm'));
    if (['custodio', 'lanzamiento'].includes(q.id)) assert.match(guia, /^tools: Read, Grep, Glob(, mcp__kanban__(resumen|ver_tablero|buscar_tareas|ver_tarea|actividad_reciente|listar_personas))*\s*$/m);
  }
});

test('del kanban salen solo los tableros del cliente, y solo la columna', async () => {
  const { DatabaseSync } = await import('node:sqlite');
  const { mkdtempSync } = await import('node:fs');
  const { tmpdir } = await import('node:os');
  const { join } = await import('node:path');
  const { ordenesDelKanban } = await import('../servidor/kanban.mjs');
  const { tareasDe } = await import('../servidor/organigrama.mjs');
  const { revisarClientes } = await import('../servidor/separacion.mjs');
  const f = join(mkdtempSync(join(tmpdir(), 'kanban-')), 'k.db');
  const db = new DatabaseSync(f);
  db.exec(`CREATE TABLE projects(id INTEGER, key TEXT); CREATE TABLE board_columns(id INTEGER, name TEXT); CREATE TABLE issues(id INTEGER, project_id INTEGER, column_id INTEGER, title TEXT);
    INSERT INTO projects VALUES (1,'MIO'),(2,'AJENO');
    INSERT INTO board_columns VALUES (1,'Pendiente'),(2,'Espera a Dalonso'),(3,'Aprobado'),(4,'En curso'),(5,'Hecho'),(6,'Otra');
    INSERT INTO issues VALUES (1,1,1,'Orden 1: TEXTO PRIVADO'),(2,1,2,'Orden 2: x'),(3,1,3,'Orden 3: x'),(4,1,4,'Orden 4: x'),(5,1,5,'Orden 5: x'),(6,1,6,'Orden 6: x'),(7,2,4,'Orden 7: x'),(8,1,4,'Sin número');`);
  db.close();
  const md = ordenesDelKanban(['MIO'], f);
  assert.doesNotMatch(md, /PRIVADO|Sin número/);
  const lista = Object.fromEntries([1, 2, 3, 4, 5, 6, 7].map((n) => [n, { nombre: 'x', area: 'marketing', tipo: 'tarea' }]));
  assert.deepEqual(tareasDe(md, lista).map((t) => t.paso), ['pendiente', 'te espera', 'pendiente', 'en curso', 'listo', 'sin datos', 'sin datos']);
  assert.throws(() => ordenesDelKanban(['MIO'], `${f}.no`));
  const c = (id, puerto) => ({ id, puerto, carpeta: `C:\\x\\${id}`, sesiones: [], kanban: ['MIO'] });
  assert.throws(() => revisarClientes([c('a', 1), c('b', 2)], 3), /tablero/);
});
