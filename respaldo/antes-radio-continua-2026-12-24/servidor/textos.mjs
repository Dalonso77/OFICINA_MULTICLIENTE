// Reglas simples (sin IA) para convertir una transcripción en frases cortas.

const CLAVES = [
  /\b(sk|pk|rk|sb|sbp|ghp|gho|github_pat|xox[abprs])[-_][A-Za-z0-9_-]{12,}/g,
  /\beyJ[A-Za-z0-9_-]{10,}(\.[A-Za-z0-9_-]+){0,2}/g,
  /\bEAA[A-Za-z0-9]{20,}/g,
  /\b[a-z]+:\/\/[^\s:/@]+:[^\s@]+@\S+/gi,
  /\b(contraseña|password|passwd|clave|token|secret|api[_-]?key)\b\s*[:=]\s*\S+/gi,
];

export function ocultarClaves(t) {
  return CLAVES.reduce((s, r) => s.replace(r, '[oculto]'), String(t ?? ''));
}

export function limpiar(t) {
  return ocultarClaves(t)
    .replace(/```[\s\S]*?```/g, ' ')
    .replace(/!?\[([^\]]*)\]\([^)]*\)/g, '$1')
    .replace(/[*`]+/g, '')
    .replace(/^\s*(#{1,6}|>|[-•]|\d+[.)])\s+/gm, '')
    .replace(/\s+/g, ' ')
    .trim();
}

export function recortar(t, n = 180) {
  if (t.length <= n) return t;
  const c = t.slice(0, n);
  const i = c.lastIndexOf(' ');
  return (i > n * 0.6 ? c.slice(0, i) : c).replace(/[,;:.]$/, '') + '…';
}

export function primeraFrase(t, n = 180) {
  const l = limpiar(t);
  const m = l.match(/^.{15,}?[.!?:](?=\s|$)/);
  return recortar((m ? m[0] : l).replace(/:$/, '.'), n);
}

// Preguntas dirigidas a Dalonso. Se ignoran las citadas entre «comillas» y los títulos.
function preguntasDe(texto) {
  const salida = [];
  for (const linea of texto.split('\n')) {
    const l = linea.trim();
    if (!l || l.startsWith('|') || /^#{1,6}\s/.test(l) || /^\*\*[^*]+\*\*$/.test(l)) continue;
    const plano = limpiar(l);
    const guia = plano.replace(/«[^»]*»/g, (m) => m.replace(/[¿?]/g, ' '));
    for (const m of guia.matchAll(/¿[^¿?]+\?/g)) {
      const inicio = guia.slice(0, m.index).match(/[^.!?:)]*$/)[0]; // «Si pasa X, ¿hago Y?» se muestra completa
      salida.push(plano.slice(m.index - inicio.length, m.index + m[0].length).trim());
    }
  }
  return salida;
}

const ESPERA = [
  /^DECISIÓN:/i,
  /\b(esperando|a la espera de|pendiente de)\b.{0,80}(\bDalonso\b|\btus?\b|\brespuestas?\b|\baprobación\b|\bdecisi)/i,
  /\b(espero|espera|esperan)\b (a Dalonso|tu |tus |que (me |lo |la )?(respondas|elijas|decidas|apruebes|confirmes))/i,
  /\b(necesito|falta|faltan)\b.{0,40}(\btus?\b|\bde Dalonso\b|que (me |lo |la )?(respondas|elijas|decidas|apruebes|confirmes|autorices))/i,
  /\bdime\b.{0,20}\b(cuál|qué|si apruebas|si confirmas)\b/i,
];

/** Devuelve { frase, total, tema, original } si el texto espera algo de Dalonso; si no, null. */
export function buscarEspera(texto) {
  if (!texto) return null;
  const limpio = texto.replace(/```[\s\S]*?```/g, '');
  const parrafos = limpio.split(/\n\s*\n/).map((p) => p.trim()).filter(Boolean);
  if (!parrafos.length) return null;
  const todas = preguntasDe(limpio);
  const cierre = preguntasDe(parrafos.at(-1));

  if (cierre.length === 1) return { frase: recortar(cierre[0], 220), total: 1, tema: null, original: recortar(limpiar(parrafos.at(-1)), 600) };
  if (todas.length) {
    const tema = limpiar(limpio).match(/\bDe: ([^.¿?:]{4,90})\./)?.[1] ?? null;
    const frase = todas.length === 1 ? todas[0] : `${todas.length} respuestas tuyas${tema ? ` sobre ${tema}` : ''}. La primera: ${todas[0]}`;
    return { frase: recortar(frase, 220), total: todas.length, lista: todas.map((q) => recortar(q, 260)), tema, original: recortar(todas.map((q, i) => `${i + 1}. ${q}`).join(' '), 1200) };
  }
  for (const p of [...parrafos].reverse()) {
    for (const f of limpiar(p).split(/(?<=[.!])\s+/).reverse()) {
      if (ESPERA.some((r) => r.test(f))) return { frase: recortar(f, 220), total: 1, tema: null, original: recortar(limpiar(p), 600) };
    }
  }
  return null;
}

// Algunas sesiones describen sus comandos en inglés: en la oficina se cuenta en español, sin traducir palabra por palabra.
const INGLES = /^(add|append|apply|build|capture|check|commit|compare|confirm|convert|copy|count|create|download|dump|edit|extract|fetch|find|fix|generate|get|inspect|install|kill|launch|list|load|locate|look|make|mark|measure|move|open|preview|print|query|read|record|register|remove|rename|render|replace|restart|review|run|save|search|see|set|show|start|stop|test|update|validate|verify|view|wait|write)\b|\b(the|and|with|from|for|of|into|this)\b/i;
export function enEspanol(t, otro) {
  if (!t || !INGLES.test(t)) return t || otro;
  if (/\b(tests?|lint|build|validate|verify)\b/i.test(t)) return 'Haciendo pruebas';
  if (/^(check|compare|count|find|get|inspect|list|locate|look|read|review|search|see|show|view)\b/i.test(t)) return 'Revisando archivos';
  return otro;
}

const base = (r) => String(r ?? '').split(/[\\/]/).filter(Boolean).at(-1) ?? '';

/** Qué hace una herramienta, en palabras simples. */
export function describirHerramienta(uso) {
  if (!uso) return null;
  const e = uso.input ?? {};
  const n = uso.name ?? '';
  let t;
  if (n === 'Bash' || n === 'PowerShell') {
    t = usaCodex(uso) ? 'Consultando a Codex' : enEspanol(e.description, 'Ejecutando un comando');
  } else if (n === 'Read') t = `Leyendo ${base(e.file_path)}`;
  else if (n === 'Edit' || n === 'NotebookEdit') t = `Editando ${base(e.file_path ?? e.notebook_path)}`;
  else if (n === 'Write') t = `Escribiendo ${base(e.file_path)}`;
  else if (n === 'Grep' || n === 'Glob') t = 'Buscando en los archivos';
  else if (n === 'Agent' || n === 'Task') t = `Encargando a su equipo: ${enEspanol(e.description, 'una tarea')}`;
  else if (n === 'WebSearch' || n === 'WebFetch') t = 'Buscando en internet';
  else if (n === 'Skill') t = `Usando la guía ${e.skill ?? ''}`;
  else if (n === 'AskUserQuestion') t = 'Haciéndote una pregunta';
  else if (/Browser|chrome/i.test(n)) t = 'Revisando una página en el navegador';
  else if (/Notification/.test(n)) t = 'Leyendo sus mensajes';
  else if (/SendMessage|send_message/.test(n)) t = 'Escribiendo a otro agente';
  else t = `Usando ${n.split('__').at(-1).replace(/_/g, ' ')}`;
  return recortar(limpiar(t), 140);
}

export function usaCodex(uso) {
  return /codex\.mjs["']?\s+(plan|auditar|consulta)\b/.test(uso?.input?.command ?? '');
}

/** ¿El propio agente dice que está usando su tiempo libre en trabajo seguro? */
export function esTrabajoSeguro(textos) {
  return textos.some((t) => /\b(estando|como (estoy|sigo)|mientras (estoy|sigo)|en mi tiempo) libre\b|\btiempo libre\b.{0,60}\b(hago|haré|reviso|preparo|pruebo)|\btrabajo seguro\b.{0,40}\b(hago|haré|empiezo|sigo)|\b(hago|haré|empiezo|sigo con)\b.{0,40}\btrabajo seguro\b|\bborrador sin aceptar\b/i.test(t));
}

export function tipoTrabajoSeguro(t) {
  if (/prueb|test|vitest|lint|build/i.test(t)) return 'pruebas';
  if (/revis|audit|compar|leyendo/i.test(t)) return 'revisiones';
  if (/borrador|escrib|edita|prepar/i.test(t)) return 'borradores';
  return 'trabajo seguro';
}
