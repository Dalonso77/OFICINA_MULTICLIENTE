import test from 'node:test';
import assert from 'node:assert/strict';
import { buscarEspera, ocultarClaves, describirHerramienta } from '../servidor/textos.mjs';
import { decidirEstado, leerOrdenes, subagenteActivo } from '../servidor/estado.mjs';
import { resumirFilas, mismoNombre } from '../servidor/lector.mjs';

const final = (texto) => ({ textos: [{ texto, final: true }] });
const quieta = { status: 'idle' };
const ocupada = { status: 'busy' };

test('desconectado: sin sesión abierta', () => assert.equal(decidirEstado({ trans: final('Listo.') }).estado, 'desconectado'));

test('esperando: la pregunta del cierre es la frase', () => {
  const r = decidirEstado({ sesion: quieta, trans: final('Hice todo.\n\n¿Qué método eliges (A, B o C)?') });
  assert.equal(r.estado, 'esperando');
  assert.equal(r.detalle, '¿Qué método eliges (A, B o C)?');
});

test('esperando: varias preguntas se cuentan con su tema', () => {
  const e = buscarEspera('**De: más plazo (0044).** Necesito que me respondas:\n1. **¿Uno?** Así está.\n2. **¿Dos?**\n\nCon eso cerrado, sigo.');
  assert.equal(e.total, 2);
  assert.match(e.frase, /^2 respuestas tuyas sobre más plazo \(0044\)\. La primera: ¿Uno\?/);
});

test('esperando: también sin signo de pregunta', () =>
  assert.match(buscarEspera('Listo.\n\nYo sigo esperando las respuestas de Dalonso sobre la landing.').frase, /esperando las respuestas/));

test('no confunde esperar al revisor, citas ni títulos con esperar a Dalonso', () => {
  assert.equal(buscarEspera('Espero al revisor y sigo.'), null);
  assert.equal(buscarEspera('El control pregunta «¿habla de dinero?» y nada más.'), null);
  assert.equal(buscarEspera('## ¿Qué cambió?\nDos archivos.'), null);
});

test('esperando: permiso y pregunta con botones', () => {
  const permiso = decidirEstado({ sesion: { status: 'waiting' }, trans: { textos: [], pendiente: { name: 'Bash', input: { description: 'Correr las pruebas' } } } });
  assert.equal(permiso.detalle, 'Tu permiso para seguir: Correr las pruebas');
  const p = decidirEstado({ sesion: { status: 'waiting' }, trans: { textos: [], pendiente: { name: 'AskUserQuestion', input: { questions: [{ question: '¿A o B?' }] } } } });
  assert.equal(p.detalle, '¿A o B?');
});

test('trabajando y libre con trabajo seguro', () => {
  const uso = { uso: { name: 'Bash', input: { description: 'Correr las pruebas' } } };
  assert.equal(decidirEstado({ sesion: ocupada, trans: { textos: [{ texto: 'Voy.' }], ultimaHerramienta: uso } }).estado, 'trabajando');
  const l = decidirEstado({ sesion: ocupada, trans: { textos: [{ texto: 'Como estoy libre, corro las pruebas.' }], ultimaHerramienta: uso } });
  assert.deepEqual([l.estado, l.actividad], ['libre', 'pruebas']);
});

test('quieta: libre, o trabajando si su equipo sigue', () => {
  assert.equal(decidirEstado({ sesion: quieta, trans: final('Terminado.') }).estado, 'libre');
  assert.equal(decidirEstado({ sesion: quieta, trans: final('Terminado.'), activos: [{ tarea: 'Render' }] }).estado, 'trabajando');
});

test('una respuesta de Dalonso borra la pregunta anterior; un aviso automático no', () => {
  const pregunta = { type: 'assistant', message: { stop_reason: 'end_turn', content: [{ type: 'text', text: '¿Sigo?' }] } };
  const de = (kind) => ({ type: 'user', origin: { kind }, message: { content: 'texto' } });
  assert.equal(resumirFilas([pregunta, de('human')]).textos.length, 0);
  assert.equal(resumirFilas([pregunta, de('task-notification')]).textos.length, 1);
});

test('subagentes activos y terminados', () => {
  const ahora = 1e12;
  const s = { terminado: false, metaMs: ahora, ultimoMs: ahora - 60_000 };
  assert.equal(subagenteActivo(s, true, ahora), true);
  assert.equal(subagenteActivo(s, false, ahora), false);
  assert.equal(subagenteActivo({ ...s, terminado: true, metaMs: s.ultimoMs }, true, ahora), false);
  assert.equal(subagenteActivo({ ...s, ultimoMs: ahora - 3_600_000 }, true, ahora), false);
});

test('las copias «fork» no se confunden con el agente', () => {
  assert.equal(mismoNombre('MARCA NLURIN', 'MARCA NLURIN (fork)'), false);
  assert.equal(mismoNombre('MARCA NLURIN', 'marca nlurin '), true);
});

test('órdenes y claves ocultas', () => {
  const o = leerOrdenes('# x\n## Orden 9: CRM\nEstado: en curso (esperando decisiones de Dalonso)\n## Nota\n## Orden 3: Brochure\nEstado: en espera\n');
  assert.deepEqual(o.map((x) => [x.numero, x.grupo]), [[3, 'en espera'], [9, 'esperando']]);
  assert.doesNotMatch(ocultarClaves('password: hola123 y sk-ant-abcdefghijklmnop'), /hola123|abcdefgh/);
  assert.equal(describirHerramienta({ name: 'Read', input: { file_path: 'D:\\a\\b.md' } }), 'Leyendo b.md');
});

test('los caminos existen y no atraviesan muebles, con 5 y con 8 áreas', async () => {
  const { crearPlano, ESPERA, LIDER, PUESTOS, silla } = await import('../web/src/plano.js');
  for (const n of [5, 8]) {
    const plan = crearPlano(Array.from({ length: n }, (_, i) => ({ id: `a${i}` })));
    assert.equal(plan.salas.filter((s) => s.area).length, n);
    const cajas = plan.choques; // muebles, escritorios y muros
    for (const s of plan.salas.filter((q) => q.area)) for (const q of [ESPERA, LIDER, ...PUESTOS.map(silla)]) for (const l of plan.lugares) {
      const ruta = plan.camino([s.x + q[0], s.y + q[1]], [l.x, l.y]);
      assert.ok(ruta.length > 2, `sin camino a ${l.g}`);
      for (const [x, y] of ruta.slice(1, -1)) assert.ok(!cajas.some(([a, b, w, d]) => x > a && x < a + w && y > b && y < b + d));
    }
  }
});

test('reconoce los mensajes del coordinador en la nube y no los de otros agentes ni textos copiados', async () => {
  const { resumirFilas } = await import('../servidor/lector.mjs');
  const { visitaDe } = await import('../servidor/estado.mjs');
  const aviso = '--- Notification 1 of 1 · origin: message from another Claude session · queued at: x ---\n<cross-session-message from-session="session_abc">hola';
  const uso = (name) => ({ type: 'assistant', timestamp: '2026-12-23T10:00:00Z', message: { content: [{ type: 'tool_use', id: 'u1', name, input: {} }] } });
  const res = { type: 'user', timestamp: '2026-12-23T10:00:01Z', message: { content: [{ type: 'tool_result', tool_use_id: 'u1', content: aviso }] } };
  assert.equal(resumirFilas([uso('ReadNotifications'), res]).coordinador, '2026-12-23T10:00:01Z');
  assert.equal(resumirFilas([uso('Bash'), res]).coordinador, null);
  assert.equal(resumirFilas([{ type: 'user', timestamp: 'x', origin: { kind: 'peer', from: 'local_1' }, message: { content: 'hola' } }]).coordinador, null);
  const t = Date.parse('2026-12-23T10:00:00Z');
  const lista = [{ id: 'marca', coordinadorMs: t }, { id: 'crm', coordinadorMs: t + 1000 }];
  assert.equal(visitaDe(lista, 5, t + 60000).agente, 'crm');
  assert.equal(visitaDe(lista, 5, t + 600000), null);
});

test('el chat muestra a Dalonso y al agente, sin otros agentes, avisos ni claves', async () => {
  const { conversacion, enlaceDe } = await import('../servidor/chat.mjs');
  const u = (content, kind = 'human', x = {}) => ({ type: 'user', timestamp: '2026-12-23T10:00:00Z', origin: { kind }, message: { content }, ...x });
  const a = (text, stop_reason) => ({ type: 'assistant', timestamp: '2026-12-23T10:00:05Z', message: { stop_reason, content: [{ type: 'text', text }] } });
  const l = conversacion([
    u('¿Qué hacen?<system-reminder>interno</system-reminder>'), u('hola de otro agente', 'peer'), u('aviso', 'task-notification'), u('resumen', 'human', { isCompactSummary: true }),
    a('Reviso los archivos', 'tool_use'), a('**Listo**\n- uno\nclave: abc12345', 'end_turn'),
    { type: 'attachment', timestamp: '2026-12-23T10:01:00Z', attachment: { type: 'queued_command', origin: { kind: 'human' }, prompt: 'TRABAJEN' } }, a('Empiezo', 'tool_use'),
  ]);
  assert.deepEqual(l.map((m) => [m.de, m.texto, m.final]), [['dalonso', '¿Qué hacen?', true], ['agente', 'Listo\n• uno\n[oculto]', true], ['dalonso', 'TRABAJEN', true], ['agente', 'Empiezo', false]]);
  assert.equal(conversacion([u('x', 'human', { fromConnector: true })])[0].enTuNombre, true);
  assert.equal(enlaceDe({ hostSessionId: 'local_ab-1', bridgeSessionId: 'session_1' }).url, 'claude://claude.ai/epitaxy/local_ab-1');
  assert.equal(enlaceDe({ bridgeSessionId: 'session_1A' }).url, 'https://claude.ai/code/session_1A');
  assert.equal(enlaceDe({ hostSessionId: 'javascript:x', bridgeSessionId: '../x' }), null);
});

test('Dalonso puede llegar a todas las salas y al espacio común', async () => {
  const { crearPlano } = await import('../web/src/plano.js');
  const plan = crearPlano(Array.from({ length: 5 }, (_, i) => ({ id: `a${i}` })));
  assert.equal(plan.rondas.length, 5);
  const cajas = [plan.ceo, plan.juegos, ...plan.salas].map((s) => [s.x, s.y, s.l ?? 11.2]);
  cajas.forEach(([x, y, l], i) => cajas.slice(i + 1).forEach(([a, b, m]) => assert.ok(x + l <= a || a + m <= x || y + l <= b || b + m <= y, 'dos salas se enciman')));
  const inicio = [plan.rondas[0].x, plan.rondas[0].y];
  for (const l of [...plan.rondas.slice(1), ...plan.despacho, ...plan.lugares]) {
    const ruta = plan.camino(inicio, [l.x, l.y]);
    assert.ok(ruta.length > 2, `sin camino a ${l.g}`);
    for (const [x, y] of ruta.slice(1, -1)) assert.ok(!plan.choques.some(([cx, cy, w, d]) => x > cx && x < cx + w && y > cy && y < cy + d));
  }
});

test('Dalonso nunca tapa el tablero de la pared al caminar por su oficina', async () => {
  const { crearPlano } = await import('../web/src/plano.js');
  const plan = crearPlano(Array.from({ length: 5 }, (_, i) => ({ id: `a${i}` })));
  const destinos = [...plan.despacho, ...plan.rondas, plan.lugares[0]].map((l) => [l.x, l.y]);
  // Mide 4,5 de alto: a menos de 3,1 de la pared su cabeza llegaría al panel (de x 1,3 a 10,9).
  for (const d of plan.despacho) for (const h of destinos) for (const [x, y] of [...plan.camino([d.x, d.y], h), ...plan.camino(h, [d.x, d.y])]) assert.ok(y > 3.1 || x - y > 11.5, `tapa el tablero en ${x}, ${y}`);
});

test('nadie tapa el logo del centro al caminar', async () => {
  const { crearPlano, LOGO } = await import('../web/src/plano.js');
  const { p } = await import('../web/src/medidas.js');
  const plan = crearPlano(Array.from({ length: 5 }, (_, i) => ({ id: `a${i}` })));
  const [cx, cy] = p(plan.plaza.x, plan.plaza.y);
  const [ancho, alto] = [LOGO / 2 + 22, (LOGO * 433) / 1915 / 2];
  const puntos = [...plan.lugares, ...plan.rondas, ...plan.despacho].map((l) => [l.x, l.y]);
  for (const [n, a] of puntos.entries()) for (const b of puntos.slice(n + 1)) {
    const c = [a, ...plan.camino(a, b)];
    for (let i = 1; i < c.length; i++) for (let k = 0; k <= 4; k++) {
      const [x, y] = p(c[i - 1][0] + ((c[i][0] - c[i - 1][0]) * k) / 4, c[i - 1][1] + ((c[i][1] - c[i - 1][1]) * k) / 4);
      assert.ok(Math.abs(x - cx) >= ancho || y < cy - alto || y - 4.5 * 36 > cy + alto, `tapa el logo: ${c[i]}`);
    }
  }
});

test('el tablero cuenta los días por calendario', async () => {
  const { diasPara } = await import('../web/src/medidas.js');
  assert.equal(diasPara('2026-12-28', new Date(2026, 11, 23, 23, 50)), 5);
  assert.equal(diasPara('2026-12-28', new Date(2026, 11, 28, 1)), 0);
});

test('las preguntas salen una por una, con sus opciones y sin las citadas', async () => {
  const { preguntasDelMensaje } = await import('../servidor/pendientes.mjs');
  const l = preguntasDelMensaje('Frena «¿En qué te ayudo?».\n\n**Tu decisión: cómo controlar.**\n- **A) Listas.** Lo de ahora.\n- **B) IA (lo recomiendo).** Pregunta «¿habla de dinero?».\n\n**Dime (anuncio):**\n1. ¿Lo apruebas? Recomiendo que sí.\n2. **¿El botón «Hablar», o «Escríbenos»?**\n\nMúsica: ¿me autorizas?\n\n¿Qué método eliges (A o B)?');
  assert.deepEqual(l.map((q) => q.pregunta), ['Tu decisión: cómo controlar.', '¿Lo apruebas?', '¿El botón «Hablar», o «Escríbenos»?', 'Música: ¿me autorizas?']);
  assert.deepEqual(l[0].opciones.map((o) => [o.letra, o.titulo, o.texto]), [['A', 'Listas.', 'Lo de ahora.'], ['B', 'IA (lo recomiendo).', 'Pregunta «¿habla de dinero?».']]);
  assert.equal(l[1].detalle, 'Recomiendo que sí.');
  assert.equal(l[1].tema, 'Dime (anuncio)');
  assert.deepEqual(l[2].opciones.map((o) => o.titulo), ['«Hablar»', '«Escríbenos»']);
  const letras = preguntasDelMensaje('- **Preguntas nuevas:**\n  - **A.** Si pregunta «¿hay colegios?», ¿pasa a una persona?\n  - **B.** ¿Uso los del guion?\n\nNecesito tus respuestas a las preguntas A y B. ¿Me las das?');
  assert.deepEqual(letras.map((q) => [q.pregunta, q.opciones]), [['A. Si pregunta «¿hay colegios?», ¿pasa a una persona?', null], ['B. ¿Uso los del guion?', null], ['Necesito tus respuestas a las preguntas A y B. ¿Me las das?', null]]);
});

test('el panel sabe qué respondió Dalonso, el avance y qué archivos se pueden ver', async () => {
  const { armarPendientes, sinRutas } = await import('../servidor/pendientes.mjs');
  const { mkdtemp, writeFile, mkdir } = await import('node:fs/promises');
  const { tmpdir } = await import('node:os');
  const path = await import('node:path');
  const raiz = await mkdtemp(path.join(tmpdir(), 'oficina-'));
  const ver = path.join(raiz, 'ver');
  await mkdir(path.join(ver, 'respaldos'), { recursive: true });
  for (const n of ['ver/opcion_A.jpg', 'ver/opcion_B.jpg', 'ver/LEEME.md', 'ver/.env.md', 'ver/respaldos/x.jpg', 'fuera.jpg', 'ver/programa.exe']) await writeFile(path.join(raiz, n), 'x');
  const eventos = [
    { archivos: ['opcion_A.jpg', 'opcion_B.jpg', '.env.md', 'respaldos/x.jpg', '../fuera.jpg', 'programa.exe', 'no-existe.jpg'].map((n) => path.join(ver, n)), nota: 'Dos', fecha: 1 },
    { de: 'agente', final: true, fecha: 2, texto: 'Mira `LEEME.md`.\n\n**Elige:**\n- A) Mar\n- B) Cerro\n\n1. ¿Lo publico?' },
    { de: 'dalonso', final: true, fecha: 3, texto: 'Respuestas de Dalonso a tus pendientes:\n\n1. Pregunta: ¿Lo publico?\nRespuesta: Todavía no.\nEspera.' },
    { de: 'agente', final: false, fecha: 4, texto: 'Sigo con eso' },
  ];
  const p = await armarPendientes(eventos, { cwd: ver, permitidas: [ver] });
  const [g] = p.grupos;
  assert.deepEqual(g.material.map((f) => f.nombre), ['opcion_A.jpg', 'opcion_B.jpg', 'LEEME.md']);
  assert.deepEqual(g.preguntas[0].opciones.map((o) => o.material), [[g.material[0].id], [g.material[1].id]]);
  assert.equal(g.preguntas[0].recibida, undefined);
  assert.equal(g.preguntas[1].recibida.respuesta, 'Todavía no.\nEspera.');
  assert.equal(p.ultima.despues.texto, 'Sigo con eso');
  assert.ok(!JSON.stringify(sinRutas(p)).includes('real"'));
});

test('el tablero del lanzamiento repite lo que dice ORDENES.md', async () => {
  const { leerLanzamiento, llevaMucho } = await import('../servidor/estado.mjs');
  const nombres = { 1: 'Landing', 2: 'CRM', 3: 'Teaser', 4: 'Aura', 5: 'Brochure' };
  const md = '## Orden 1: L\nEstado: esperando a Dalonso (23/12): lista. Falta: su visto bueno. Estado anterior: hecha\n## Orden 2: C\nEstado: hecha (21/12)\n## Orden 3: T\nEstado: hecha como muestra. Falta: visto de Dalonso con música.\n## Orden 4: A\nEstado: en espera (solo planificar)\n## Orden 5: B\nEstado: en curso\n## Orden 9: X\nEstado: hecha\n';
  const r = leerLanzamiento(md, nombres, [{ id: 'marca', ordenes: [1] }]);
  assert.deepEqual(r.lista.map((x) => [x.nombre, x.paso]), [['Landing', 'te espera'], ['CRM', 'listo'], ['Teaser', 'te espera'], ['Aura', 'en espera'], ['Brochure', 'en curso']]);
  assert.equal(r.lista[0].falta, 'su visto bueno.');
  assert.equal(r.lista[0].agente, 'marca');
  const m = leerLanzamiento(`${md}## Mínimo para el sábado 26\n- Landing: listo\n- Aura: en curso\n- [ ] Brochure\n`, nombres);
  assert.deepEqual([m.propia, m.lista.map((x) => [x.nombre, x.paso])], [true, [['Landing', 'listo'], ['Aura', 'en curso'], ['Brochure', 'pendiente']]]);
  const ahora = Date.parse('2026-12-23T12:00:00Z');
  assert.equal(llevaMucho({ estado: 'esperando' }, '2026-12-23T09:59:00Z', 2, ahora), true);
  assert.equal(llevaMucho({ estado: 'esperando' }, '2026-12-23T10:30:00Z', 2, ahora), false);
  assert.equal(llevaMucho({ estado: 'trabajando' }, '2026-12-23T01:00:00Z', 2, ahora), false);
});

test('a la sala de directorio se llega desde todas las salas sin atravesar nada', async () => {
  const { crearPlano, LIDER } = await import('../web/src/plano.js');
  const plan = crearPlano(Array.from({ length: 5 }, (_, i) => ({ id: `a${i}` })));
  for (const s of plan.salas.filter((q) => q.area)) for (const a of plan.directorio.asientos) {
    const ruta = plan.camino([s.x + LIDER[0], s.y + LIDER[1]], a);
    assert.ok(ruta.length > 2);
    for (const [x, y] of ruta.slice(1, -1)) assert.ok(!plan.choques.some(([cx, cy, w, d]) => x > cx && x < cx + w && y > cy && y < cy + d));
  }
});

test('un jefe acude a otra área solo si le mandó un mensaje hace poco', async () => {
  const { resumirFilas } = await import('../servidor/lector.mjs');
  const { consultasDe } = await import('../servidor/estado.mjs');
  const t = '2026-12-23T10:00:00Z';
  const uso = (id, name, input) => ({ type: 'assistant', timestamp: t, message: { content: [{ type: 'tool_use', id, name, input }] } });
  const res = (id, is_error) => ({ type: 'user', timestamp: t, message: { content: [{ type: 'tool_result', tool_use_id: id, is_error, content: 'x' }] } });
  const { envios } = resumirFilas([uso('1', 'SendMessage', { to: 'local_crm' }), res('1'), uso('2', 'mcp__ccd_session_mgmt__send_message', { session_id: 'local_marca' }), res('2', true), uso('3', 'Bash', { to: 'local_marca' })]);
  assert.deepEqual(envios.map((e) => e.para), ['local_crm']); // el que falló no cuenta
  const lista = [{ id: 'aura', envios, direcciones: ['local_aura'] }, { id: 'crm', envios: [{ para: 'subagente1', fecha: t }], direcciones: ['local_crm'] }];
  const ahora = Date.parse(t);
  assert.deepEqual(consultasDe(lista, 5, ahora + 60000), [{ de: 'aura', con: 'crm', ms: ahora }]);
  assert.deepEqual(consultasDe(lista, 5, ahora + 600000), []);
});

test('en la oficina contesta quien está cerca y con sentido', async () => {
  const { contestar, oyentes, temaDe } = await import('../web/src/frases.js');
  for (const x of ['que hacen', '¿Qué hacen?', 'QUE HACEN', 'hola, qué hacen', 'qué están haciendo', 'en qué andan', 'cómo van']) assert.equal(temaDe(x), 'haciendo', x);
  for (const [x, tema] of [['¿Quién gana?', 'ganando'], ['quién va ganando', 'ganando'], ['a trabajar', 'trabajar'], ['¿Cómo están?', 'estan'], ['hola', 'saludo'], ['buen trabajo', 'gracias'], ['¿cuántos días faltan?', 'lanzamiento'], ['¿jugamos?', 'jugar'], ['¿dónde queda el banco?', 'pregunta'], ['lalala', null]]) assert.equal(temaDe(x), tema, x);
  const P = (id, zona, x, estado, mas = {}) => ({ id, nombre: id.toUpperCase(), area: zona, zona, x, y: 0, estado, ...mas });
  const gente = [P('dueno', 'juegos', 0, 'descanso'), P('video', 'juegos', 3, 'descanso'), P('web', 'juegos', 9, 'descanso'), P('crm', 'sala-t', 30, 'trabajando', { lider: true, tarea: 'Revisar el plano' }), P('marca', 'sala-m', 5, 'esperando', { lider: true }), P('caido', 'juegos', 1, 'desconectado')];
  const zonas = [{ k: 'sala-t', nombres: ['tecnologia'] }, { k: 'juegos', nombres: ['juegos'] }];
  const yo = { x: 0, y: 0, zona: 'juegos', juntoA: ['juegos'] };
  const ids = (t, y = yo) => oyentes(t, gente, y, zonas).map((g) => g.id);
  assert.deepEqual(ids('que hacen'), ['video', 'web']); // los jefes no se meten
  assert.deepEqual(ids('CRM, ¿qué haces?'), ['crm']);
  assert.deepEqual(ids('¿qué hacen los de tecnología?'), ['crm']);
  assert.deepEqual(ids('hola', { x: 100, y: 0, zona: null, juntoA: [] }), []);
  assert.deepEqual(ids('hola', { x: -2, y: 0, zona: null, juntoA: ['juegos'] }), ['video', 'web']);
  for (let i = 0; i < 20; i++) {
    const r = contestar('que hacen', gente, yo, { zonas, dias: 5 });
    assert.ok(r.every((x) => /descans|sin tarea|no hay tarea/i.test(x.texto)), JSON.stringify(r));
    assert.equal(new Set(r.map((x) => x.texto)).size, r.length);
    assert.match(contestar('CRM que haces', gente, yo, { zonas })[0].texto, /Revisar el plano/);
  }
});

for (const vista of ['empresa', 'nlurin']) test(`al tocar el suelo, el avatar llega sin pisar muebles ni paredes (${vista})`, async () => {
  const { crearPlano } = await import('../web/src/plano.js');
  const { alPiso, p } = await import('../web/src/medidas.js');
  const [a, b] = alPiso(...p(12.3, 4.7));
  assert.ok(Math.abs(a - 12.3) < 1e-9 && Math.abs(b - 4.7) < 1e-9);
  const org = JSON.parse(await (await import('node:fs/promises')).readFile(new URL('../organigrama.json', import.meta.url), 'utf8'));
  const plan = crearPlano(org.areas.filter((a) => vista === 'empresa' || a.numero));
  assert.equal(plan.pisar([-3, 5]), null);
  const choca = ([x, y]) => plan.choques.some(([cx, cy, w, d]) => x > cx && x < cx + w && y > cy && y < cy + d);
  let antes = [plan.despacho[3].x, plan.despacho[3].y];
  for (let x = 1; x < plan.ancho; x += 5) for (let y = 1; y < plan.fondo + 10; y += 5) {
    const hasta = plan.pisar([x, y]);
    if (!hasta) continue;
    const ruta = plan.camino(antes, hasta);
    ruta.forEach(([bx, by], i) => {
      const [ax, ay] = i ? ruta[i - 1] : antes;
      const n = Math.ceil(Math.hypot(bx - ax, by - ay) / 0.1);
      for (let k = 0; k <= n; k++) assert.ok(!choca([ax + ((bx - ax) * k) / (n || 1), ay + ((by - ay) * k) / (n || 1)]), `choca camino a ${x},${y}`);
    });
    antes = hasta;
  }
});

test('las descripciones en inglés se cuentan en español', async () => {
  const { describirHerramienta } = await import('../servidor/textos.mjs');
  const d = (description) => describirHerramienta({ name: 'Bash', input: { command: 'x', description } });
  assert.equal(d('Register usted decision and list tú texts'), 'Ejecutando un comando');
  assert.equal(d('Check file sizes'), 'Revisando archivos');
  assert.equal(d('Run tests'), 'Haciendo pruebas');
  assert.equal(d('Anotar en los informes que la descarga quedó frenada'), 'Anotar en los informes que la descarga quedó frenada');
});

test('los globos que coinciden se apilan sin taparse', async () => {
  const { apilar } = await import('../web/src/medidas.js');
  const l = [{ x: 0, y: 100, w: 200, h: 50 }, { x: 30, y: 95, w: 200, h: 50 }, { x: 60, y: 120, w: 200, h: 40 }, { x: 500, y: 100, w: 200, h: 50 }];
  const n = apilar(l);
  assert.equal(n[3], 0);
  const q = l.map((g, i) => ({ ...g, y: g.y - n[i] }));
  q.forEach((a, i) => q.slice(i + 1).forEach((b) => assert.ok(Math.abs(a.x - b.x) >= (a.w + b.w) / 2 || a.y <= b.y - b.h || b.y <= a.y - a.h)));
});
