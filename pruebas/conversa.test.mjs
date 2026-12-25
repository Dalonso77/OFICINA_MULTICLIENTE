// La conversación: qué se le entrega a Claude, qué se acepta de vuelta y que un cliente no la tenga. No gasta cupo: Claude no se llama aquí.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { armarPedido, conversar, entornoLimpio, leerRespuesta, nombrar, presentesDe } from '../servidor/conversa.mjs';
import { armarEmpresa } from '../servidor/organigrama.mjs';
import { limpiarResumen } from '../servidor/resumen.mjs';

const leer = async (f) => JSON.parse(await readFile(new URL(`../${f}`, import.meta.url), 'utf8'));
const [org, empresa, ficha] = await Promise.all(['organigrama.json', 'empresa.json', 'clientes/nlurin/ficha.json'].map(leer));
const ahora = Date.now();
const resumen = limpiarResumen({ cliente: 'nlurin', fecha: ahora, areas: {
  ingenieria: { estado: 'esperando', pendientes: 2, ultimaActividad: ahora, tarea: 'TEXTO PRIVADO', puestos: {} },
  marketing: { estado: 'trabajando', enCurso: [13, 17, 9, 99, 'TEXTO PRIVADO'], teEspera: [12], pendientes: 0, ultimaActividad: ahora, puestos: { video: { estado: 'trabajando', con: 'marketing' } } },
  operaciones: { estado: 'desconectado', puestos: {} } }, tareas: { 'en curso': 3 } }, org, ficha);
const datos = armarEmpresa(org, empresa, [ficha], [resumen], ahora);

test('solo contesta quien existe y tiene su sesión abierta', () => {
  const ids = presentesDe(datos).map((g) => g.id);
  assert.ok(ids.includes('ingenieria') && ids.includes('marketing/video') && ids.includes('gobierno'));
  for (const no of ['operaciones', 'operaciones/asesor', 'marketing/pauta', 'ingenieria/programador', 'b2b', 'legal']) assert.ok(!ids.includes(no), no);
});

test('el pedido lleva estados reales y ningún texto de trabajo ni dinero', () => {
  const t = armarPedido({ texto: '¿qué te falta?', cerca: ['marketing/video', 'inventado'] }, datos);
  assert.match(t, /CRM · .*en pausa hasta que Diego le responda; espera de Diego 2 respuestas/);
  assert.match(t, /Cerca de Diego.*: marketing\/video\./);
  assert.match(t, /Tareas de NLURIN: 3 en curso\./);
  assert.match(t, /no pueden contestar: AURA/);
  assert.doesNotMatch(t, /TEXTO PRIVADO|S\/ ?\d|US\$|clave|Escritorio|inventado/i);
});

test('de vuelta solo pasan avatares reales, hasta tres, y ninguna cifra inventada', () => {
  const pedido = armarPedido({ texto: 'hola' }, datos);
  const r = leerRespuesta(['Claro, aquí va:', 'ingenieria | Diego, espero 2 respuestas tuyas.', 'marketing | Vamos al 87 %, Diego.', 'legal | Hola', 'operaciones | Hola', 'marketing/video | «Hola, Diego.»', 'gobierno | Hola, Diego.', 'producto | Hola, Diego.'].join('\n'), datos, pedido);
  assert.deepEqual(r.map((x) => [x.de, x.texto]), [['ingenieria', 'Diego, espero 2 respuestas tuyas.'], ['marketing/video', 'Hola, jefe.'], ['gobierno', 'Hola, Diego.']]);
});

test('no pasa un avance o una tarea inventada; sí lo que la oficina sabe', () => {
  const pasa = (x) => leerRespuesta('marketing | ' + x, datos, '').length === 1;
  for (const no of ['Diego, tengo en curso «Teaser de marca»; Video está con eso.', 'Video me acompaña en esas, Diego.', 'Diego, aquí sigo ordenando piezas que saldrán al público.', 'Diego, estoy armando un video.', 'Sí, Diego, estoy en medio de una tarea del CRM.', 'Todo va bien, Diego.', 'Diego, ya casi termino.', 'Listo, Diego, lo haré ahora.', 'Diego, no espero nada de ti.', 'Por ahora no necesito nada, Diego.']) assert.ok(!pasa(no), no);
  for (const si of ['Sí, Diego, estoy con una tarea en curso.', 'Diego, sigo trabajando en una tarea; desde aquí no se ve cuál es.', 'Diego, sigo esperando tu respuesta.', '¡Feliz Navidad, Diego!', 'Diego, hay tareas de NLURIN que te esperan.', 'Sí, Diego. MARCA, AURA y yo estamos con una tarea en curso.', 'Diego, ningún compañero espera tu respuesta.']) assert.ok(pasa(si), si);
});

test('cada agente conoce el nombre de sus tareas, y solo las suyas', () => {
  const t = armarPedido({ texto: '¿en qué están?' }, datos);
  const linea = (id) => t.split('\n').find((l) => l.startsWith(`${id} ·`));
  assert.match(linea('marketing'), /tareas en curso: «Teaser de marca»; tareas que esperan una decisión de Diego: «Brochure»$/); // 9 y 17 son de otra área; 99 no existe
  assert.match(linea('ingenieria'), /tareas en curso: no se conocen/);
  assert.match(linea('marketing/video'), /MARCA tiene en curso: «Teaser de marca»/);
  // Con dos clientes, cada tarea dice de quién es.
  const dos = { ...datos, cartera: [...datos.cartera, { ...datos.cartera[0], id: 'otro', nombre: 'Otro' }] };
  assert.match(armarPedido({ texto: 'hola' }, dos), /tareas en curso: «Teaser de marca» \(de NLURIN\)/);
  // Un cliente que no lo permite en su ficha no muestra ninguna.
  const { empresaVeTareas, ...cerrada } = ficha;
  assert.equal(empresaVeTareas, true);
  assert.deepEqual(limpiarResumen({ cliente: 'nlurin', areas: { marketing: { enCurso: [13] } } }, org, cerrada).areas.marketing.enCurso, []);
});

test('unos le dicen «Diego» y otros «jefe»', () => {
  assert.match(armarPedido({ texto: 'hola' }, datos), /^marketing · .*le dice «Diego»/m);
  assert.match(armarPedido({ texto: 'hola' }, datos), /^marketing\/video · .*le dice «jefe»/m);
  assert.equal(nombrar('Hola, Diego. Todo listo.', 'marketing/video'), 'Hola, jefe. Todo listo.');
  assert.equal(nombrar('Diego, hay tareas que esperan a Diego y a ti.', 'marketing/video'), 'Jefe, hay tareas que esperan a Diego y a ti.');
  assert.equal(nombrar('¡Feliz Navidad, jefe!', 'marketing'), '¡Feliz Navidad, Diego!');
});

test('los mensajes esperan su turno, y si Claude no sirve se dice claro', async () => {
  let soltar;
  const lenta = conversar({ texto: 'hola' }, datos, { pregunta: () => new Promise((r) => { soltar = r; }) });
  const orden = [];
  const otra = (n) => conversar({ texto: 'otra' }, datos, { pregunta: async () => { orden.push(n); return { result: 'marketing | Hola, Diego.' }; } });
  const [b, c] = [otra('b'), otra('c')];
  await assert.rejects(otra('d'), /Todavía te están contestando/);
  assert.deepEqual(orden, []);
  soltar({ result: 'marketing | Hola, Diego.' });
  assert.equal((await lenta).respuestas.length, 1);
  await Promise.all([b, c]);
  assert.deepEqual(orden, ['b', 'c']);
  await assert.rejects(conversar({ texto: 'hola' }, datos, { pregunta: async () => ({ result: 'nada útil' }) }), /Nadie supo contestar/);
  await assert.rejects(conversar({ texto: '  ' }, datos), /Escribe algo/);
});

test('no usa claves de API ni la sesión de otro agente', () => {
  assert.deepEqual(entornoLimpio({ ANTHROPIC_API_KEY: 'x', CLAUDE_CODE_SESSION_ID: 'y', Path: 'z' }), { Path: 'z' });
});

test('Claude contesta sin herramientas y sin guardar la conversación', async () => {
  const t = await readFile(new URL('../servidor/conversa.mjs', import.meta.url), 'utf8');
  assert.match(t, /'--tools', '',/); assert.match(t, /'--no-session-persistence'/); assert.match(t, /'--safe-mode'/);
});
