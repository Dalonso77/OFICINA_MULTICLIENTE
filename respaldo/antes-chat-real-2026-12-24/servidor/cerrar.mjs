// Cierra la oficina de la empresa y los espacios de los clientes. No detiene ningún otro programa.
import { readFileSync } from 'node:fs';
import path from 'node:path';
import { RAIZ, claveDe, listarClientes } from './separacion.mjs';

const { puerto } = JSON.parse(readFileSync(path.join(RAIZ, 'organigrama.json'), 'utf8'));
let n = 0;
for (const [quien, p] of [['empresa', puerto], ...listarClientes().map((f) => [f.id, f.puerto])]) {
  try { const r = await fetch(`http://localhost:${p}/api/cerrar`, { method: 'POST', headers: { 'x-clave': claveDe(quien) }, signal: AbortSignal.timeout(2500) }); if (r.ok) n++; } catch { /* ya estaba cerrada */ }
}
console.log(n ? 'Oficinas cerradas. Ya puedes cerrar sus ventanas.' : 'Las oficinas ya estaban cerradas.');
