// Conversación de ambiente dentro de la oficina. Las respuestas salen de estas listas: no las escribe ningún agente y nada se envía.
// Cuando se pregunta qué hacen, cada uno dice su estado real, el mismo que muestra su ficha. Ninguna frase inventa avances.
export const plano = (t) => t.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');
const corto = (t, n = 95) => (t.length <= n ? t : `${t.slice(0, t.lastIndexOf(' ', n))}…`);
const mezclar = (l) => l.map((x) => [Math.random(), x]).sort((a, b) => a[0] - b[0]).map(([, x]) => x);

/** Lo que está haciendo de verdad, según dónde está y su estado. */
function haciendo(g) {
  if (g.estado === 'esperando') return ['Espero una respuesta suya, jefe.', 'Aquí, a la espera de su respuesta.', 'Tengo algo pendiente con usted en mi sesión.'];
  if (g.estado === 'trabajando') return g.tarea ? [`Trabajando en esto: ${corto(g.tarea)}`, `Ahora mismo: ${corto(g.tarea)}`] : ['Trabajando, jefe.', 'Con una tarea en curso, jefe.'];
  if (g.estado === 'conversando') return [`Conversando con ${g.con}.`];
  if (g.estado === 'nube') return ['Atento, pero trabajo fuera de esta laptop.', 'Aquí, conectado desde la nube.'];
  if (g.estado === 'sindatos') return ['Sin datos por ahora, jefe.'];
  if (g.estado === 'puesto') return ['En mi puesto, sin tarea por ahora.', 'Sin tarea en este momento, jefe.', 'Aquí en mi sitio, por si me necesitan.'];
  if (g.caminando) return ['Estirando un poco las piernas.', 'Dando una vuelta, estoy en descanso.', 'Paseando un rato, no tengo tarea ahora.'];
  if (g.zona === 'juegos') return ['Jugando un rato, estoy en descanso.', 'Aquí en los juegos, sin tarea por ahora.', 'Un descansito con los videojuegos, jefe.', 'Echando una partida mientras no hay tarea.'];
  if (g.zona === 'cafe') return ['Tomando un café, estoy en descanso.', 'Aquí, en un descanso con cafecito.', 'Descansando un rato, sin tarea por ahora.'];
  return ['En un descanso, jefe.', 'Sin tarea por ahora, jefe.', 'Descansando un ratito.'];
}
const libre = (g) => g.estado === 'descanso' || g.estado === 'puesto';

// Se prueban en orden: primero las preguntas concretas y al final el saludo. El texto llega sin tildes y en minúsculas.
const TEMAS = [
  ['haciendo', /\bque (es lo que )?(estan? |estas |andan? |andas )?(haciendo|hacen|haces|hace)\b|\ben que (andan?|andas|estan?|estas|trabajan?|trabajas)\b|\bcomo (van?|vas)\b|\bque (cuentan?|cuentas|hay de nuevo|novedades)\b|\bnovedades\b/, haciendo],
  ['ganando', /\bquien (va |esta |van )?(gan\w+|primero|perdiendo|pierde)\b|\b(marcador|puntaje|record|van ganando)\b/, (g) => (g.zona === 'juegos' ? ['¡Yo, por supuesto!', '¡Vamos empatados!', '¡Yo voy perdiendo, pero ya remonto!', 'Aquí nadie lleva la cuenta, jefe.', '¡El próximo en ganar soy yo!'] : ['Eso lo saben en la sala de juegos.', 'Yo no estoy jugando, jefe.'])],
  ['lanzamiento', /\bcuanto(s dias)? falta\w*\b|\bcuando (es el lanzamiento|lanzamos)\b/, () => ['Aquí no tengo ese dato, jefe.', 'Eso está en la oficina de siempre, jefe.']],
  ['necesitan', /\b(necesitan?|necesitas|les falta|te falta|ayuda|algun problema)\b/, (g) => (g.estado === 'esperando' ? ['Sí, jefe: me falta su respuesta.', 'Su respuesta, en mi sesión.'] : ['Nada por ahora, gracias, jefe.', 'Por ahora no, jefe.', 'Todo bien por aquí, gracias.'])],
  ['quien', /\b(quien(es)? (eres|es|son)|como (te llamas|se llaman?))\b/, (g) => [`Soy ${g.nombre}${g.area ? `, de ${g.area}` : ''}.`]],
  ['trabajar', /\b(a (trabajar|chambear)|trabajen|trabaja|trabajemos|chambeen|apuren(se)?|apurate|muevanse|rapido|vuelvan|ponganse|se acabo el (descanso|recreo))\b/, (g) => (libre(g) ? ['¡Listo, jefe! Apenas me llegue una tarea.', 'Mándeme una tarea y arranco.', '¡Cuando haya tarea, ahí estoy!', 'Ahora no tengo tarea, jefe.'] : g.estado === 'esperando' ? ['Con su respuesta sigo, jefe.', '¡Apenas me responda, avanzo!'] : g.estado !== 'trabajando' ? haciendo(g) : ['¡En eso estoy, jefe!', '¡Aquí seguimos, jefe!', '¡Sí, jefe!'])],
  ['jugar', /\b(jugamos|jugar|juguemos|juegan|partida|revancha|te reto|los reto)\b/, (g) => (libre(g) ? ['¡Yo juego, jefe!', '¡Venga, lo reto!', '¡Una partida y vemos!', '¡Prepárese para perder!'] : ['Más tarde, jefe.', 'Ahora no puedo, ¡me guarda turno!'])],
  ['estan', /\bcomo (estan?|estas|andan?|andas|se sienten?|te sientes|les va|te va|amanecieron|amaneciste|amanecio)\b|\btodo bien\b|\bque tal\b/, () => ['¡Muy bien, jefe! ¿Y usted?', '¡Todo bien por aquí!', 'Bien, jefe, gracias por preguntar.', '¡Con buen ánimo!', 'Tranquilo por aquí. ¿Usted qué tal?']],
  ['despedida', /\b(chau|chao|adios|hasta (luego|manana)|nos vemos|me voy|descansen)\b/, () => ['¡Chau, jefe!', '¡Nos vemos, jefe!', '¡Hasta luego!', '¡Descanse, jefe!', '¡Que le vaya bien!']],
  ['gracias', /\b(gracias|agradezco|felicit\w*|buen(a|os|as)? (trabajo|chamba)|excelente|genial|bravo|bacan(es)?|crack\w*)\b/, () => ['¡Buena, jefe!', '¡Gracias, jefe!', '¡Así da gusto!', '¡Para eso estamos!', '¡Eso anima!', '¡Es trabajo de equipo!']],
  ['comida', /\b(cafe|cafecito|almuerz\w*|almorzar|almorzamos|comida|comer|hambre|pizza|ceviche|desayun\w*|cena\w*|torta|pollo)\b/, () => ['¡Yo me apunto!', '¿Usted invita, jefe?', 'Ya me dio hambre.', '¡Guárdenme uno!', '¡Esa es buena idea, jefe!']],
  ['cansancio', /\b(cansad\w+|sueno|agotad\w+|estres\w*)\b/, () => ['Un cafecito y seguimos, jefe.', 'Tómese un descanso, jefe.', '¡Ánimo, jefe!', 'Una pausa siempre ayuda.']],
  ['risa', /(ja){2,}|(je){2,}|\b(xd|lol|broma|chiste)\b/, () => ['¡Jajaja!', '¡Qué buena, jefe!', '¡Me hizo reír!', '¡Jaja, esa estuvo buena!']],
  ['animo', /\b(vamos|dale|animo|fuerza|podemos|sigan)\b/, () => ['¡Vamos con todo!', '¡Sí, jefe!', '¡Dale, equipo!', '¡Con toda la energía!', '¡Eso, eso!']],
  ['saludo', /\b(hola|holi|buen[oa]s|buen dia|saludos|hey)\b/, () => ['¡Hola, jefe!', '¡Buenas, jefe!', '¡Qué gusto verlo por aquí!', '¡Hola, hola!', '¡Bienvenido, jefe!']],
  ['pregunta', /\?|^(que|quien|como|cuando|donde|cual|cuanto|por que)\b/, () => ['Esa no la sé, jefe.', 'No sabría decirle, jefe.', 'Eso pregúntelo en mi sesión, jefe.', 'Buena pregunta. Por aquí no tengo ese dato.']],
];
const OTRAS = () => ['Lo escucho, jefe.', 'Entendido, jefe.', 'Ajá, cuénteme más.', '¡Claro, jefe!', 'Mire usted…', '¡Anda!'];
const AL_TOCAR = ['¡Dígame, jefe!', '¿Sí, jefe?', '¡Aquí estoy!', '¡Buenas, jefe!', '¿Me llamó?', '¡Qué gusto verlo!', '¡Uy, me asustó!', '¡Eso hace cosquillas!', '¡Choque esos cinco!', 'Lo escucho, jefe.', '¡Presente!', '¡Hola, hola!'];
const recientes = [];
const usar = (f) => { recientes.push(f); if (recientes.length > 8) recientes.shift(); return f; };

/** Lo que dice un avatar cuando Diego le hace clic. No repite las últimas frases usadas. */
export const alTocar = () => usar(mezclar(AL_TOCAR).find((f) => !recientes.includes(f)));

export const temaDe = (texto) => TEMAS.find(([, r]) => r.test(plano(texto)))?.[0] ?? null;

const CERCA = 6;
/** A quién le habla: a quien nombra, a la zona que menciona o, si no, a los que tiene al lado. */
export function oyentes(texto, personas, yo, zonas) {
  const dicho = ` ${plano(texto).replace(/[^a-z0-9 ]/g, ' ').replace(/\s+/g, ' ')} `;
  const lejos = (g) => Math.hypot(g.x - yo.x, g.y - yo.y);
  const pueden = personas.filter((g) => g.id !== 'dueno' && !g.persona && g.estado !== 'desconectado').sort((a, b) => lejos(a) - lejos(b));
  const nombrados = pueden.filter((g) => dicho.includes(` ${plano(g.nombre)} `));
  if (nombrados.length) return nombrados.slice(0, 4);
  const mencion = dicho.match(/ (?:zona|sala|los|las|gente|equipo) de(?:l| la| los)? (\w+)/)?.[1];
  const zona = mencion && zonas.find((z) => z.nombres.includes(mencion))?.k;
  if (zona) return pueden.filter((g) => g.zona === zona).slice(0, 4);
  if (/ jefes /.test(dicho)) return pueden.filter((g) => g.lider || g.jefe).slice(0, 4);
  // Dentro de una zona le contestan los de ahí. En el pasillo, los de la zona pegada y quien esté a pocos pasos.
  const mismas = pueden.filter((g) => g.zona && (yo.zona ? g.zona === yo.zona : yo.juntoA.includes(g.zona)));
  const lista = yo.zona && mismas.length ? mismas : [...new Set([...mismas, ...pueden.filter((g) => lejos(g) <= CERCA)])].sort((a, b) => lejos(a) - lejos(b));
  if (/ (todos|todas|equipo) /.test(dicho)) for (const g of [...pueden.filter((x) => x.lider || x.jefe), ...pueden]) if (!lista.includes(g) && !lista.some((e) => e.area === g.area)) lista.push(g);
  return lista.slice(0, 4);
}

/** Quiénes contestan, con qué frase y en cuánto tiempo (ms). Vacío si no hay nadie cerca. */
export function contestar(texto, personas, yo, contexto) {
  const frasesDe = TEMAS.find(([, r]) => r.test(plano(texto)))?.[2] ?? OTRAS;
  const dichas = [];
  return oyentes(texto, personas, yo, contexto.zonas).map((g, i) => {
    const l = mezclar(frasesDe(g, contexto)).filter((f) => !dichas.includes(f));
    const frase = usar(l.find((f) => !recientes.includes(f)) ?? l[0] ?? 'Lo mismo por aquí, jefe.');
    dichas.push(frase);
    return { de: g.id, nombre: g.nombre, texto: frase, en: 900 + i * 1100 + Math.random() * 400 };
  });
}
