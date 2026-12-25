// La conversación entre Dalonso y un agente, leída de su transcripción. Solo lectura: aquí no se envía nada.
import { ocultarClaves } from './textos.mjs';

const LARGO = 6000;

/** Texto fácil de leer: sin marcas de formato, sin claves y sin avisos internos del sistema. */
export function textoDeChat(t) {
  const s = ocultarClaves(t)
    .replace(/<(system-reminder|command-[a-z]+|local-command-[a-z]+)>[\s\S]*?<\/\1>/g, '')
    .replace(/!?\[([^\]]*)\]\([^)]*\)/g, '$1')
    .replace(/^\s*```.*$/gm, '')
    .replace(/^#{1,6}\s+/gm, '')
    .replace(/\*\*|`/g, '')
    .replace(/^(\s*)[-*]\s+/gm, '$1• ')
    .replace(/\n{3,}/g, '\n\n')
    .trim();
  return s.length > LARGO ? `${s.slice(0, LARGO)}…` : s;
}

const partes = (c) => (typeof c === 'string' ? c : (Array.isArray(c) ? c : []).filter((x) => x.type === 'text').map((x) => x.text).join('\n'));
const conImagen = (c) => Array.isArray(c) && c.some((x) => x.type === 'image');

/** Lo que importa de una transcripción: qué dijo cada uno y qué archivos mostró el agente. */
export function eventosDe(filas) {
  const lista = [];
  const poner = (de, contenido, fecha, final = true, enTuNombre = false) => {
    const texto = partes(contenido) || (conImagen(contenido) ? '(imagen)' : '');
    if (texto.trim()) lista.push({ de, texto, fecha: Date.parse(fecha) || null, final, ...(enTuNombre && { enTuNombre }) });
  };
  for (const o of filas) {
    if (o.isSidechain) continue;
    // fromConnector: no lo tecleó él, llegó por un conector
    if (o.type === 'user' && !o.isMeta && !o.isCompactSummary && o.origin?.kind === 'human') poner('dalonso', o.message?.content, o.timestamp, true, !!o.fromConnector);
    // Lo que se escribe mientras el agente trabaja se guarda aparte.
    else if (o.type === 'attachment' && o.attachment?.type === 'queued_command' && o.attachment.origin?.kind === 'human') poner('dalonso', o.attachment.prompt, o.timestamp, true, !!(o.fromConnector ?? o.attachment.fromConnector));
    else if (o.type === 'assistant') {
      for (const c of Array.isArray(o.message?.content) ? o.message.content : []) {
        if (c.type === 'tool_use' && c.name === 'SendUserFile' && Array.isArray(c.input?.files)) lista.push({ archivos: c.input.files.filter((x) => typeof x === 'string'), nota: c.input.caption ? ocultarClaves(c.input.caption) : null, fecha: Date.parse(o.timestamp) || null });
      }
      poner('agente', o.message?.content, o.timestamp, o.message?.stop_reason === 'end_turn');
    }
  }
  return lista;
}

/** Mensajes que escribió Dalonso y respuestas del agente. Lo que se dicen los agentes entre ellos no entra. */
export function mensajesDe(eventos, maximo = 40) {
  const lista = eventos.filter((e) => e.de).map((e) => ({ ...e, texto: textoDeChat(e.texto) })).filter((m) => m.texto && !m.texto.startsWith('[Request interrupted'));
  // De lo que el agente va contando mientras trabaja, solo interesa lo más reciente.
  return lista.filter((m, i) => m.final || i === lista.length - 1).slice(-maximo);
}
export const conversacion = (filas, maximo) => mensajesDe(eventosDe(filas), maximo);

/** Dirección para abrir la sesión exacta: en la app de Claude o, si corre en una terminal, por Remote Control. */
export function enlaceDe(sesion) {
  if (/^local_[\w-]+$/.test(sesion?.hostSessionId ?? '')) return { tipo: 'app', url: `claude://claude.ai/epitaxy/${sesion.hostSessionId}` };
  if (/^session_\w+$/.test(sesion?.bridgeSessionId ?? '')) return { tipo: 'web', url: `https://claude.ai/code/${sesion.bridgeSessionId}` };
  return null;
}
