// Reglas de separación. Cada proceso atiende a UNA oficina: la empresa o un solo cliente.
import { randomBytes, timingSafeEqual } from 'node:crypto';
import { mkdirSync, readFileSync, readdirSync, realpathSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { carpetaProyecto } from './lector.mjs';

export const RAIZ = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
// Las variables solo sirven para las pruebas con clientes ficticios.
export const CLIENTES = process.env.OFICINA_CLIENTES ?? path.join(RAIZ, 'clientes');
export const DATOS = process.env.OFICINA_DATOS ?? path.join(RAIZ, 'datos');
const ID = /^[a-z0-9]+(-[a-z0-9]+)*$/;
const leer = (f) => JSON.parse(readFileSync(f, 'utf8'));
const norma = (r) => path.resolve(r).toLowerCase();

/** ¿«ruta» está dentro de «raiz» (o es la misma)? */
export function dentro(ruta, raiz) {
  if (!ruta || !raiz) return false;
  const r = path.relative(norma(raiz), norma(ruta));
  return r === '' || (r !== '..' && !r.startsWith(`..${path.sep}`) && !path.isAbsolute(r));
}

/** Igual que «dentro», pero siguiendo los accesos directos. Si la ruta no existe, no vale. */
export function dentroDeVerdad(ruta, raiz) {
  try { return dentro(realpathSync.native(ruta), realpathSync.native(raiz)); } catch { return false; }
}

/** Devuelve la ruta real solo si no se sale de la carpeta del cliente, ni con un acceso directo. */
export function rutaPropia(ruta, raiz) {
  const real = realpathSync(ruta);
  if (!dentro(real, realpathSync(raiz))) throw new Error('Archivo fuera de la carpeta del cliente.');
  return real;
}

export function leerFicha(id) {
  if (!ID.test(id ?? '') || id === 'empresa') throw new Error('Cliente no válido.');
  const f = leer(path.join(CLIENTES, id, 'ficha.json'));
  if (f.id !== id) throw new Error('La ficha no corresponde a su carpeta.');
  // Lo que la empresa ve debe ser texto corto: nunca notas ni datos metidos en otro campo.
  const corto = (t) => typeof t === 'string' && t.length > 0 && t.length <= 80 && !/[\r\n]/.test(t);
  if (![f.nombre, f.proyecto, f.responsable, ...f.servicios.flatMap((s) => [s.nombre, s.area]), ...f.areas].every(corto) || !Number.isInteger(f.puerto)) throw new Error('La ficha tiene un dato con formato no permitido.');
  // La carpeta declarada debe ser la verdadera, no un acceso directo a la de otro.
  if (norma(realpathSync.native(f.carpeta)) !== norma(f.carpeta)) throw new Error('La carpeta del cliente es un acceso directo.');
  for (const s of f.sesiones) if (!dentroDeVerdad(s.carpeta, f.carpeta)) throw new Error('Una sesión está fuera de la carpeta del cliente.');
  if (f.kanban !== undefined && !(Array.isArray(f.kanban) && f.kanban.length && f.kanban.every((k) => typeof k === 'string' && /^[A-Z][A-Z0-9]{0,9}$/.test(k)))) throw new Error('Los tableros del kanban no son válidos.');
  if (f.archivoOrdenes && !dentroDeVerdad(f.archivoOrdenes, f.carpeta)) throw new Error('Las órdenes están fuera de la carpeta del cliente.');
  return f;
}
/** Lo único de la ficha que ve la empresa. Todo lo demás se queda con el cliente. */
export const tarjetaDe = (f) => ({ id: f.id, nombre: f.nombre, proyecto: f.proyecto, responsable: f.responsable, areas: f.areas, servicios: f.servicios.map((s) => ({ nombre: s.nombre, area: s.area })) });

export const listarClientes = () => readdirSync(CLIENTES, { withFileTypes: true }).filter((d) => d.isDirectory() && ID.test(d.name)).map((d) => leerFicha(d.name));

/** Antes de abrir: dos clientes nunca comparten puerto, carpeta, historial ni tablero del kanban. */
export function revisarClientes(fichas, puertoEmpresa) {
  const puertos = new Set([puertoEmpresa]);
  fichas.forEach((a, i) => {
    if (puertos.has(a.puerto)) throw new Error(`El puerto ${a.puerto} está repetido.`);
    puertos.add(a.puerto);
    for (const b of fichas.slice(i + 1)) {
      if (dentro(a.carpeta, b.carpeta) || dentro(b.carpeta, a.carpeta)) throw new Error(`${a.id} y ${b.id} comparten carpeta.`);
      if ((a.kanban ?? []).some((k) => b.kanban?.includes(k))) throw new Error(`${a.id} y ${b.id} comparten tablero del kanban.`);
      const de = (f) => [f.carpeta, ...f.sesiones.map((s) => s.carpeta)].map((c) => carpetaProyecto(c).toLowerCase());
      if (de(a).some((x) => de(b).includes(x))) throw new Error(`${a.id} y ${b.id} comparten historial.`);
    }
  });
}

/** Clave de entrada de una oficina. Se crea sola la primera vez y nunca se muestra. */
export function claveDe(quien) {
  if (!ID.test(quien)) throw new Error('Oficina no válida.');
  const f = path.join(DATOS, 'acceso', `${quien}.clave`);
  try { return readFileSync(f, 'utf8').trim(); } catch (e) { if (e.code !== 'ENOENT') throw e; }
  mkdirSync(path.dirname(f), { recursive: true });
  try { writeFileSync(f, randomBytes(32).toString('hex'), { mode: 0o600, flag: 'wx' }); } catch (e) { if (e.code !== 'EEXIST') throw e; }
  return readFileSync(f, 'utf8').trim();
}
export function claveCorrecta(dada, buena) {
  const [a, b] = [Buffer.from(String(dada ?? '')), Buffer.from(buena)];
  return a.length === b.length && timingSafeEqual(a, b);
}
