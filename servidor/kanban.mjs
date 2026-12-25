// Lee del kanban en qué columna está cada «Orden N». Solo lectura, y solo los tableros que la ficha del cliente declara.
import { DatabaseSync } from 'node:sqlite';

const BASE = () => process.env.KANBAN_DB || 'C:\\data\\kanban\\data\\kanban.db';
/** Columna del kanban → estado. «Aprobado» es que Dalonso está de acuerdo, no que el trabajo terminó. Una columna nueva sale «sin datos». */
const ESTADO = { pendiente: 'pendiente', 'espera a dalonso': 'esperando a Dalonso', aprobado: 'pendiente', 'en curso': 'en curso', hecho: 'hecha' };

/** Devuelve «## Orden N / Estado:», sin títulos, textos ni comentarios: esos no salen del kanban. */
export function ordenesDelKanban(tableros, base = BASE()) {
  const db = new DatabaseSync(base, { readOnly: true });
  try {
    const filas = db.prepare(`SELECT i.title AS titulo, c.name AS columna FROM issues i JOIN projects p ON p.id = i.project_id
      JOIN board_columns c ON c.id = i.column_id WHERE p.key IN (${tableros.map(() => '?').join(',')}) ORDER BY i.id`).all(...tableros);
    return filas.flatMap((f) => {
      const n = f.titulo.match(/^Orden (\d+):/)?.[1];
      return n ? [`## Orden ${n}: tarea\nEstado: ${ESTADO[f.columna.trim().toLowerCase()] ?? 'columna sin equivalencia'}\n`] : [];
    }).join('\n');
  } finally { db.close(); }
}
