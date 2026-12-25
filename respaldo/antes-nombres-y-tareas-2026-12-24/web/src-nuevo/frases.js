// Frases del saludo al hacer clic en un avatar. Lo que se contesta a un mensaje de Diego no sale de aquí: lo piensa Claude (servidor/conversa.mjs).
const mezclar = (l) => l.map((x) => [Math.random(), x]).sort((a, b) => a[0] - b[0]).map(([, x]) => x);
const AL_TOCAR = ['¡Dígame, jefe!', '¿Sí, jefe?', '¡Aquí estoy!', '¡Buenas, jefe!', '¿Me llamó?', '¡Qué gusto verlo!', '¡Uy, me asustó!', '¡Eso hace cosquillas!', '¡Choque esos cinco!', 'Lo escucho, jefe.', '¡Presente!', '¡Hola, hola!'];
const recientes = [];
const usar = (f) => { recientes.push(f); if (recientes.length > 8) recientes.shift(); return f; };

/** Lo que dice un avatar cuando Diego le hace clic. No repite las últimas frases usadas. */
export const alTocar = () => usar(mezclar(AL_TOCAR).find((f) => !recientes.includes(f)));
