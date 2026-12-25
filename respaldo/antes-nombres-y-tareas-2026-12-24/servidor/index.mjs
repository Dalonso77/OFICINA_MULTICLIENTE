// Servidor local de UNA oficina: «empresa» o un cliente. Solo responde en esta laptop y solo con su clave.
// Solo lee; lo único que escribe es su resumen, en datos/resumenes, y cuánto gasta la conversación (solo números).
// La conversación existe solo en la oficina de la empresa: la sala de un cliente no la tiene.
import http from 'node:http';
import { readFile, stat } from 'node:fs/promises';
import path from 'node:path';
import { conversar } from './conversa.mjs';
import { leerEmpresa, leerEspacio } from './organigrama.mjs';
import { CLIENTES, RAIZ, claveCorrecta, claveDe, leerFicha, listarClientes, rutaPropia } from './separacion.mjs';

const QUIEN = process.argv[2] ?? 'empresa';
const esEmpresa = QUIEN === 'empresa';
const ficha = esEmpresa ? null : leerFicha(QUIEN);
const PUERTO_EMPRESA = JSON.parse(await readFile(path.join(RAIZ, 'organigrama.json'), 'utf8')).puerto;
const PUERTO = Number(process.env.OFICINA_PUERTO) || (esEmpresa ? PUERTO_EMPRESA : ficha.puerto);
const CLAVE = claveDe(QUIEN);
const publico = (f) => path.join(RAIZ, 'web', 'publico', f);
const ARCHIVOS = { '/': [publico('index.html'), 'text/html'], '/estilos.css': [publico('estilos.css'), 'text/css'], '/app.js': [publico('app.js'), 'text/javascript'], '/icono.svg': [publico('icono.svg'), 'image/svg+xml'] };
// La empresa abre el diseño nuevo; el anterior queda de respaldo en /anterior. La sala de un cliente sigue con index.html.
if (esEmpresa) Object.assign(ARCHIVOS, { '/': [publico('nuevo.html'), 'text/html'], '/nuevo': [publico('nuevo.html'), 'text/html'], '/anterior': [publico('index.html'), 'text/html'], '/nuevo.css': [publico('nuevo.css'), 'text/css'], '/nuevo.js': [publico('nuevo.js'), 'text/javascript'] });
// La radio va en una página aparte, la única que puede cargar el reproductor de YouTube. No recibe claves ni datos.
if (esEmpresa) Object.assign(ARCHIVOS, { '/radio': [publico('radio.html'), 'text/html'], '/radio.js': [publico('radio.js'), 'text/javascript'] });
const CASA = [`http://localhost:${PUERTO}`, `http://127.0.0.1:${PUERTO}`].join(' ');
// La sala de un cliente se abre en un marco dentro de la oficina, para que la radio no se corte. Siguen siendo dos programas:
// el navegador no deja que uno lea la página del otro. Solo la empresa puede mostrar una sala; una sala no puede mostrar a nadie.
const DE_LA_EMPRESA = [`http://localhost:${PUERTO_EMPRESA}`, `http://127.0.0.1:${PUERTO_EMPRESA}`].join(' ');
const MARCOS = esEmpresa ? `frame-ancestors 'none'; frame-src ${[CASA, ...listarClientes().map((f) => `http://localhost:${f.puerto}`)].join(' ')}` : `frame-ancestors ${DE_LA_EMPRESA}; frame-src 'none'`;
const CABECERAS_RADIO = {
  'Referrer-Policy': 'strict-origin-when-cross-origin', // YouTube exige saber qué página lo muestra
  'Content-Security-Policy': `default-src 'none'; script-src 'self' https://www.youtube.com; style-src 'unsafe-inline'; frame-src https://www.youtube.com https://www.youtube-nocookie.com; frame-ancestors ${CASA}`,
};
const LOGO = ficha?.logo ? rutaPropia(path.join(CLIENTES, ficha.id, 'logo.svg'), path.join(CLIENTES, ficha.id)) : null; // también pide clave
const PERMITIDOS = new Set([`localhost:${PUERTO}`, `127.0.0.1:${PUERTO}`]);

let ultima = null; // { fecha, promesa }: varias ventanas comparten la misma lectura
function oficina() {
  if (!ultima || Date.now() - ultima.fecha > 5000) {
    const promesa = esEmpresa ? leerEmpresa() : leerEspacio(QUIEN);
    ultima = { fecha: Date.now(), promesa };
    promesa.catch(() => { ultima = null; });
  }
  return ultima.promesa;
}
// Cada cliente renueva su resumen aunque nadie tenga abierta su ventana.
if (!esEmpresa) { const renovar = () => oficina().catch((e) => console.error(e.message)); await renovar(); setInterval(renovar, 30_000).unref(); }

/** Lee un mensaje corto. Más de 4 KB no es una frase. */
async function cuerpoDe(req) {
  let t = '';
  for await (const x of req.setEncoding('utf8')) { t += x; if (t.length > 4096) return {}; }
  try { return JSON.parse(t) ?? {}; } catch { return {}; }
}

/** Cambia cuando se construye una versión nueva: la página abierta lo nota y se recarga sola. */
const version = async () => (await Promise.all(['app.js', 'estilos.css', ...(esEmpresa ? ['nuevo.js', 'nuevo.css'] : [])].map((f) => stat(publico(f))))).map((s) => Math.round(s.mtimeMs)).join('-');

const servidor = http.createServer(async (req, res) => {
  const enviar = (codigo, tipo, cuerpo, mas = {}) => {
    res.writeHead(codigo, {
      'Content-Type': `${tipo}; charset=utf-8`, 'Cache-Control': 'no-store', 'X-Content-Type-Options': 'nosniff', 'Referrer-Policy': 'no-referrer', 'Cross-Origin-Resource-Policy': 'same-origin',
      'Content-Security-Policy': "default-src 'self'; img-src 'self' blob:; style-src 'self' 'unsafe-inline'; " + MARCOS, ...mas,
    });
    res.end(cuerpo);
  };
  const json = (codigo, x) => enviar(codigo, 'application/json', JSON.stringify(x));
  // Impide que una página de internet lea estos datos a través del navegador.
  if (!PERMITIDOS.has(req.headers.host)) return enviar(403, 'text/plain', 'No permitido');
  try {
    const url = new URL(req.url, 'http://localhost');
    const ruta = url.pathname;
    if (ruta.startsWith('/api/')) {
      if (!claveCorrecta(req.headers['x-clave'], CLAVE)) return json(401, { error: 'Falta la clave de esta oficina.' });
      // Una oficina nunca contesta por otra, aunque se lo pidan con su propia clave.
      const pide = url.searchParams.get('cliente');
      if (pide !== null && pide !== QUIEN) return json(403, { error: 'Esta oficina no tiene acceso a otro cliente.' });
      if (req.method === 'POST' && ruta === '/api/cerrar') {
        json(200, { cerrada: true });
        servidor.close(() => process.exit(0));
        servidor.closeIdleConnections();
        setTimeout(() => process.exit(0), 1500);
        return;
      }
      if (req.method === 'POST' && ruta === '/api/conversar' && esEmpresa) {
        try { return json(200, await conversar(await cuerpoDe(req), await oficina())); } catch (e) { if (e.visible) return json(503, { error: e.message }); throw e; }
      }
      if (req.method !== 'GET') return json(405, { error: 'Solo lectura' });
      if (ruta === '/api/salud') return json(200, { app: 'oficina-multicliente', quien: QUIEN, pid: process.pid });
      if (ruta === '/api/estado') return json(200, { ...await oficina(), version: await version() });
      if (ruta === '/api/logo' && LOGO) return enviar(200, 'image/svg+xml', await readFile(LOGO));
      return json(404, { error: 'No existe' });
    }
    if (req.method !== 'GET') return enviar(405, 'text/plain', 'Solo lectura');
    const a = Object.hasOwn(ARCHIVOS, ruta) ? ARCHIVOS[ruta] : null;
    if (!a) return enviar(404, 'text/plain', 'No existe');
    enviar(200, a[1], await readFile(a[0]), ruta === '/radio' ? CABECERAS_RADIO : {});
  } catch (e) {
    console.error(e.message);
    if (res.headersSent) return res.destroy();
    json(500, { error: e instanceof SyntaxError ? 'Un archivo de datos tiene un error de escritura.' : 'No pude leer los datos.' });
  }
});
servidor.on('error', (e) => { console.error(e.message); process.exit(1); });
servidor.listen(PUERTO, '127.0.0.1', () => console.log(`Oficina lista en el puerto ${PUERTO}`));
