// Solo hace falta si se cambia web/src. Usa React y el armador que ya tiene el CRM, SOLO LEYENDO:
// el resultado (web/publico/app.js) queda aquí y la app ya no necesita al CRM para funcionar.
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const RAIZ = path.dirname(fileURLToPath(import.meta.url));
const MODULOS = path.join(path.dirname(RAIZ), 'CLAUDE CODE', 'NLURIN', 'node_modules');
const { rolldown } = await import(pathToFileURL(path.join(MODULOS, 'rolldown', 'dist', 'index.mjs')));
// «nuevo.js» es la oficina de la empresa. «app.js» es la sala de cada cliente y el diseño anterior (/anterior).
for (const [origen, destino] of [['src', 'app.js'], ['src-nuevo', 'nuevo.js']]) {
  const armado = await rolldown({
    input: path.join(RAIZ, 'web', origen, 'app.jsx'),
    cwd: RAIZ,
    platform: 'browser',
    resolve: { modules: [MODULOS] },
    transform: { define: { 'process.env.NODE_ENV': '"production"' }, jsx: { runtime: 'automatic' } },
  });
  await armado.write({ file: path.join(RAIZ, 'web', 'publico', destino), format: 'esm', minify: true });
  await armado.close();
  console.log(`Lista: web/publico/${destino}`);
}
