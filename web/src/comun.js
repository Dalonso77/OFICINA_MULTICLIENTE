export const COLOR = { trabajando: '#62cf93', esperando: '#ffb84d', libre: '#7dbcf5', desconectado: '#8a97a3', sindatos: '#b3c0ca' };
export const ETIQUETA = { trabajando: 'Trabajando', esperando: 'Esperando a Diego', libre: 'Libre', desconectado: 'Sesión cerrada', sindatos: 'Sin datos' };

/** Lo que se dice de un puesto, con datos reales o «sin datos». Nunca se inventa un avance. */
export const TEXTO_PUESTO = { trabajando: 'trabajando ahora', libre: 'sin tarea ahora', sindatos: 'sin datos', porcrear: 'por crear' };
export const textoPuesto = (q) => (q.estado === 'cubierto' ? `lo cubre ${q.cubre}` : TEXTO_PUESTO[q.estado]);
export const textoAgente = (a) => (!a ? 'Por crear' : a.clase === 'codex' && a.estado !== 'sindatos' ? (a.estado === 'trabajando' ? 'Revisando ahora' : 'Sin revisión en curso') : ETIQUETA[a.estado]);

export function hace(ms, ahora = Date.now()) {
  if (!ms) return 'sin fecha';
  const m = Math.floor((ahora - ms) / 60000);
  if (m < 1) return 'hace un momento';
  if (m < 60) return `hace ${m} min`;
  const h = Math.floor(m / 60);
  if (h < 24) return `hace ${h} h`;
  const d = Math.floor(h / 24);
  return d === 1 ? 'hace 1 día' : `hace ${d} días`;
}
