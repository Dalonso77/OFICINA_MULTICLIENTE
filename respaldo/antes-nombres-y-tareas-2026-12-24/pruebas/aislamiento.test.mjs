// Dos clientes FICTICIOS, con un proyecto y agentes del mismo nombre y una frase secreta distinta.
// Todo vive en una carpeta temporal. Si la frase de uno aparece en el otro o en la empresa, la prueba falla.
import test, { after, before } from 'node:test';
import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { cpSync, mkdirSync, mkdtempSync, readFileSync, readdirSync, rmSync, statSync, symlinkSync, writeFileSync } from 'node:fs';
import http from 'node:http';
import { tmpdir } from 'node:os';
import path from 'node:path';

const base = mkdtempSync(path.join(tmpdir(), 'oficina-ficticia-'));
const CLAUDE = path.join(base, 'claude');
Object.assign(process.env, { OFICINA_CLIENTES: path.join(base, 'clientes'), OFICINA_DATOS: path.join(base, 'datos'), OFICINA_DATOS_CLAUDE: CLAUDE });
const { claveDe, leerFicha, revisarClientes, rutaPropia } = await import('../servidor/separacion.mjs');
const { limpiarResumen, recibirResumen } = await import('../servidor/resumen.mjs');
const { carpetaProyecto } = await import('../servidor/lector.mjs');
const org = JSON.parse(readFileSync(new URL('../organigrama.json', import.meta.url), 'utf8'));

const SECRETO = { 'cliente-a': 'FRASE-AZUL-7781', 'cliente-b': 'FRASE-ROJA-4492' };
const PUERTO = { 'cliente-a': 5961, 'cliente-b': 5962, empresa: 5963 };
const AREAS = { 'cliente-a': ['producto', 'marketing', 'gobierno'], 'cliente-b': ['producto', 'ingenieria', 'marketing', 'gobierno'] };
// La ficha pide también áreas internas: el servidor no debe entregarlas.
const escribir = (f, x) => { mkdirSync(path.dirname(f), { recursive: true }); writeFileSync(f, typeof x === 'string' ? x : JSON.stringify(x)); };
const carpeta = (id) => path.join(base, 'trabajo', id);
const procesos = [];

/** Pide algo a una oficina ficticia. */
const pedir = (quien, ruta, { clave = claveDe(quien), metodo = 'GET', host } = {}) => new Promise((ok, mal) => {
  const q = http.request({ host: '127.0.0.1', port: PUERTO[quien], path: ruta, method: metodo, headers: { ...(clave && { 'x-clave': clave }), ...(host && { host }) } }, (r) => { let t = ''; r.on('data', (d) => { t += d; }); r.on('end', () => ok({ codigo: r.statusCode, texto: t })); });
  q.on('error', mal); q.end();
});
const estado = async (quien) => { const r = await pedir(quien, '/api/estado'); assert.equal(r.codigo, 200, r.texto); return r.texto; };

before(async () => {
  Object.keys(SECRETO).forEach((id, i) => {
    const s = SECRETO[id];
    const c = carpeta(id);
    escribir(path.join(c, 'ORDENES.md'), `## Orden 1: Mejorar el brochure ${s}\nEstado: ${i ? 'pendiente' : 'en curso'} ${s}. La comisión es 5 %\n\n## Orden 2: Orden no declarada ${s}\nEstado: pendiente\n`);
    // La ficha lleva el secreto en un campo que sí se muestra a su propio cliente.
    escribir(path.join(base, 'clientes', id, 'ficha.json'), { id, nombre: `Cliente ${'AB'[i]}`, proyecto: 'Proyecto Jardines', puerto: PUERTO[id], responsable: 'Coordinador', carpeta: c, archivoOrdenes: path.join(c, 'ORDENES.md'),
      sesiones: [{ area: 'marketing', nombre: 'MARCA', nombresDeSesion: ['MARCA'], carpeta: c }], areas: [...AREAS[id], 'b2b', 'administracion', 'legal'], notaPrivada: s, servicios: [{ nombre: 'Marketing', area: 'marketing', detalle: s }], tareas: { 1: { nombre: `Mejorar el brochure ${s}`, area: 'marketing', tipo: 'entregable' } }, recursos: [], logo: true });
    escribir(path.join(base, 'clientes', id, 'logo.svg'), `<svg xmlns="http://www.w3.org/2000/svg"><title>${s}</title></svg>`);
    const sesion = `0000000${i}-ficticia`;
    escribir(path.join(CLAUDE, 'sessions', `${i + 1}.json`), { pid: process.pid, sessionId: sesion, cwd: c, name: 'MARCA', status: i ? 'idle' : 'busy', statusUpdatedAt: Date.now() });
    const historia = [{ type: 'custom-title', customTitle: 'MARCA' }, { type: 'user', timestamp: new Date().toISOString(), message: { content: `Mejorar el brochure ${s}` } },
      { type: 'assistant', timestamp: new Date().toISOString(), message: { stop_reason: 'end_turn', content: [{ type: 'text', text: `Listo ${s}.\n\n¿Apruebas ${s}?` }] } }];
    escribir(path.join(carpetaProyecto(c), `${sesion}.jsonl`), historia.map((x) => JSON.stringify(x)).join('\n'));
    const sub = path.join(carpetaProyecto(c), sesion, 'subagents');
    escribir(path.join(sub, 'agent-1.meta.json'), { agentType: i ? 'editor-video' : 'director-creativo-inmobiliario', description: s, finished: true });
    escribir(path.join(sub, 'agent-1.jsonl'), JSON.stringify({ type: 'assistant', isSidechain: true, message: { content: [{ type: 'text', text: s }] } }));
  });
  const encender = async (q) => {
    const hijo = spawn(process.execPath, [new URL('../servidor/index.mjs', import.meta.url).pathname.slice(1).replaceAll('%20', ' '), q], { env: { ...process.env, OFICINA_PUERTO: String(PUERTO[q]) }, stdio: ['ignore', 'pipe', 'pipe'] });
    const reg = { q, hijo, texto: '' };
    hijo.stdout.on('data', (d) => { reg.texto += d; }); hijo.stderr.on('data', (d) => { reg.texto += d; });
    procesos.push(reg);
    for (let i = 0; i < 40; i++) { try { if ((await pedir(q, '/api/salud')).codigo === 200) return; } catch { /* aún no abre */ } await new Promise((r) => setTimeout(r, 150)); }
    throw new Error(`No abrió ${q}: ${reg.texto}`);
  };
  await Promise.all(['cliente-a', 'cliente-b'].map(encender));
  await Promise.all(['cliente-a', 'cliente-b'].map(estado)); // dejan su resumen
  await encender('empresa');
});
after(() => { procesos.forEach((x) => x.hijo.kill()); rmSync(base, { recursive: true, force: true, maxRetries: 5, retryDelay: 200 }); });

const otro = { 'cliente-a': 'cliente-b', 'cliente-b': 'cliente-a' };
for (const yo of Object.keys(otro)) {
  test(`${yo}: «mejorar el brochure» abre solo el suyo`, async () => {
    const t = await estado(yo);
    assert.ok(t.includes(SECRETO[yo]), 'debe ver su propia tarea');
    assert.ok(!t.includes(SECRETO[otro[yo]]));
    assert.ok(!t.includes(otro[yo]) && !t.includes(`Cliente ${yo === 'cliente-a' ? 'B' : 'A'}`));
    const d = JSON.parse(t);
    assert.deepEqual(d.trabajo.tareas.map((x) => x.paso), [yo === 'cliente-a' ? 'en curso' : 'pendiente']);
    assert.deepEqual(d.areas.map((a) => a.id), AREAS[yo]);
  });
  test(`${yo}: el estado sale de su propia sesión, aunque los agentes se llamen igual`, async () => {
    const d = JSON.parse(await estado(yo));
    assert.doesNotMatch(JSON.stringify(d), /"puestos"|"subagente"|"aspecto"|"visita"/); // la gente no se repite en la sala del cliente
    const m = JSON.parse(readFileSync(path.join(process.env.OFICINA_DATOS, 'resumenes', `${yo}.json`), 'utf8')).areas.marketing; // lo que lee la empresa
    const puesto = (id) => m.puestos[id].estado;
    // A: sesión ocupada y usó al director creativo. B: sesión que espera respuesta y usó al editor de video.
    assert.deepEqual([m.estado, puesto('creativo'), puesto('video')], yo === 'cliente-a' ? ['trabajando', 'libre', 'sindatos'] : ['esperando', 'sindatos', 'libre']);
  });
  test(`${yo}: su logo también pide clave`, async () => {
    assert.ok((await pedir(yo, '/api/logo')).texto.includes(SECRETO[yo]));
    for (const clave of ['', claveDe(otro[yo]), claveDe('empresa')]) assert.equal((await pedir(yo, '/api/logo', { clave })).codigo, 401);
  });
  test(`${yo}: no puede pedir nada de ${otro[yo]}`, async () => {
    const b = otro[yo];
    for (const r of [`/api/estado?cliente=${b}`, `/api/salud?cliente=${b}`]) assert.equal((await pedir(yo, r)).codigo, 403);
    for (const r of [`/clientes/${b}/ficha.json`, `/../clientes/${b}/ficha.json`, `/%2e%2e/clientes/${b}/ficha.json`, `/..%5cclientes%5c${b}%5cficha.json`, `/datos/acceso/${b}.clave`, `/api/tareas/${b}`, `/api/buscar?q=${SECRETO[b]}`, '/logo.svg', '/clientes/logo.svg']) {
      const x = await pedir(yo, r);
      assert.equal(x.codigo, 404, r); assert.ok(!x.texto.includes(SECRETO[b]));
    }
    // Ni con la clave propia, ni con la de la empresa, ni sin clave.
    for (const clave of [claveDe(yo), claveDe('empresa'), '', 'x']) assert.equal((await pedir(b, '/api/estado', { clave })).codigo, 401);
    assert.equal((await pedir(b, '/api/cerrar', { clave: claveDe(yo), metodo: 'POST' })).codigo, 401);
    assert.equal((await pedir('empresa', '/api/estado', { clave: claveDe(yo) })).codigo, 401);
    assert.equal((await pedir(yo, '/api/conversar', { metodo: 'POST' })).codigo, 405); // la conversación es solo de la empresa
    assert.equal((await pedir('empresa', '/api/conversar', { clave: claveDe(yo), metodo: 'POST' })).codigo, 401);
  });
  test(`${yo}: sin dinero, sin cartera y sin áreas internas de la empresa`, async () => {
    const t = await estado(yo);
    assert.doesNotMatch(t, /costo|comisi|ganancia|dinero|cartera|"b2b"|administracion"|"legal"|Negocios B2B|Finanzas|comoTrabajamos/i);
    assert.ok(!t.includes('Orden no declarada') && !t.includes(base.replaceAll('\\', '\\\\')), 'ni rutas ni órdenes no declaradas');
  });
}

test('la empresa recibe la tarjeta del cliente, estados, cantidades y horas; ningún texto de trabajo', async () => {
  const t = await estado('empresa');
  for (const s of Object.values(SECRETO)) assert.ok(!t.includes(s));
  const d = JSON.parse(t);
  assert.deepEqual(d.cartera.map((c) => [c.id, c.resumen.tareas['en curso'], c.resumen.tareas.pendiente]), [['cliente-a', 1, 0], ['cliente-b', 0, 1]]);
  for (const c of d.cartera) assert.deepEqual(Object.keys(c).sort(), ['areas', 'dinero', 'enlace', 'id', 'nombre', 'proyecto', 'responsable', 'resumen', 'servicios']);
  for (const c of d.cartera) assert.deepEqual(c.dinero.map((x) => x.valor), [null, null, null]);
});

test('un resumen manipulado no mete texto en la empresa', () => {
  const f = leerFicha('cliente-a');
  const malo = { cliente: 'cliente-a', fecha: Date.now(), nota: 'TEXTO', visita: 'TEXTO', consultas: [{ de: 'TEXTO', con: 'marketing' }], tareas: { 'en curso': 'TEXTO', TEXTO: 1 }, areas: { marketing: { estado: 'TEXTO', detalle: 'TEXTO', pendientes: 'TEXTO', puestos: { video: { estado: 'TEXTO', con: 'TEXTO' }, TEXTO: {} } }, ingenieria: { estado: 'trabajando' }, TEXTO: {} } };
  const r = limpiarResumen(malo, org, f);
  assert.doesNotMatch(JSON.stringify(r), /TEXTO/);
  assert.equal(r.areas.ingenieria, undefined); // no recibe ese servicio
  assert.equal(limpiarResumen({ ...malo, cliente: 'cliente-b' }, org, f), null);
});

test('un resumen viejo no se usa: la oficina dirá «sin datos»', () => {
  const f = leerFicha('cliente-a');
  assert.ok(recibirResumen(org, f));
  assert.equal(recibirResumen(org, f, Date.now() + 10 * 60_000), null);
});

test('un acceso directo hacia la carpeta del otro cliente se rechaza', async () => {
  const enlace = path.join(carpeta('cliente-a'), 'atajo');
  symlinkSync(carpeta('cliente-b'), enlace, 'junction');
  assert.throws(() => rutaPropia(path.join(enlace, 'ORDENES.md'), carpeta('cliente-a')), /fuera/);
  assert.ok(rutaPropia(path.join(carpeta('cliente-a'), 'ORDENES.md'), carpeta('cliente-a')));
});

test('una ficha mal hecha no abre: carpeta ajena, puerto repetido o nombre raro', () => {
  const [a, b] = ['cliente-a', 'cliente-b'].map(leerFicha);
  revisarClientes([a, b], 5963);
  assert.throws(() => revisarClientes([a, { ...b, puerto: a.puerto }], 5963), /puerto/i);
  assert.throws(() => revisarClientes([a, { ...b, carpeta: path.join(a.carpeta, 'dentro') }], 5963), /carpeta/);
  assert.throws(() => revisarClientes([{ ...a, carpeta: 'C:\\x\\a b', sesiones: [] }, { ...b, carpeta: 'C:\\x\\a-b', sesiones: [] }], 5963), /historial/);
  for (const malo of ['../cliente-b', 'cliente-a/..', 'empresa', '', 'A']) assert.throws(() => leerFicha(malo));
  escribir(path.join(base, 'otras', 'cliente-c', 'ficha.json'), '');
  const f = path.join(base, 'clientes', 'cliente-a', 'ficha.json');
  const bien = readFileSync(f, 'utf8');
  for (const cambio of [{ archivoOrdenes: b.archivoOrdenes }, { sesiones: b.sesiones }, { id: 'cliente-b' }]) { writeFileSync(f, JSON.stringify({ ...a, ...cambio })); assert.throws(() => leerFicha('cliente-a')); }
  // Texto privado escondido en un campo que ve la empresa.
  for (const cambio of [{ nombre: { nota: 'PRIVADO' } }, { proyecto: ['PRIVADO'] }, { responsable: 'x'.repeat(200) }, { servicios: [{ nombre: { nota: 'PRIVADO' }, area: 'marketing' }] }, { areas: [{ nota: 'PRIVADO' }] }]) { writeFileSync(f, JSON.stringify({ ...a, ...cambio })); assert.throws(() => leerFicha('cliente-a'), /formato/); }
  // Toda la carpeta declarada es un acceso directo a la del otro cliente.
  const falsa = path.join(base, 'trabajo', 'falsa');
  symlinkSync(b.carpeta, falsa, 'junction');
  writeFileSync(f, JSON.stringify({ ...a, carpeta: falsa, archivoOrdenes: path.join(falsa, 'ORDENES.md'), sesiones: [] }));
  assert.throws(() => leerFicha('cliente-a'), /acceso directo/);
  writeFileSync(f, bien);
  assert.ok(leerFicha('cliente-a'));
});

test('solo la empresa puede mostrar la sala de un cliente en un marco', async () => {
  const cab = async (q, ruta = '/') => (await fetch(`http://127.0.0.1:${PUERTO[q]}${ruta}`)).headers.get('content-security-policy');
  const de = (csp, k) => csp.match(new RegExp(`${k} ([^;]+)`))[1].split(' ').sort();
  for (const q of Object.keys(SECRETO)) {
    assert.deepEqual(de(await cab(q), 'frame-ancestors'), [`http://127.0.0.1:${org.puerto}`, `http://localhost:${org.puerto}`]);
    assert.deepEqual(de(await cab(q), 'frame-src'), ["'none'"]); // una sala no muestra a otra
    assert.equal((await pedir(q, '/radio')).codigo, 404);
  }
  assert.deepEqual(de(await cab('empresa'), 'frame-ancestors'), ["'none'"]);
  assert.deepEqual(de(await cab('empresa'), 'frame-src'), [5961, 5962].map((p) => `http://localhost:${p}`).concat(`http://127.0.0.1:5963`, 'http://localhost:5963').sort());
});

test('una página de internet no puede leer la oficina', async () => assert.equal((await pedir('cliente-a', '/api/estado', { host: 'otra-pagina.com' })).codigo, 403));

test('las frases no quedan en registros, resúmenes, copias ni claves', () => {
  const todos = (d) => readdirSync(d).flatMap((n) => (statSync(path.join(d, n)).isDirectory() ? todos(path.join(d, n)) : [path.join(d, n)]));
  const copia = path.join(base, 'copia'); cpSync(process.env.OFICINA_DATOS, copia, { recursive: true });
  const archivos = todos(copia);
  assert.ok(archivos.some((f) => f.includes('resumenes')));
  for (const t of [...archivos.map((f) => readFileSync(f, 'utf8')), ...procesos.map((x) => x.texto)]) for (const s of Object.values(SECRETO)) assert.ok(!t.includes(s));
});
