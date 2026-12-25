// La radio: qué enlaces acepta y que YouTube quede aislado de las claves de la oficina. No usa internet.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { leerEnlace } from '../web/src-nuevo/enlace.js';

const L = 'PLabcdefghij1234567890';
test('acepta los enlaces de playlist y de video que da YouTube', () => {
  for (const t of [`https://www.youtube.com/playlist?list=${L}`, `youtube.com/playlist?list=${L}&si=x`, `https://music.youtube.com/playlist?list=${L}`, `  https://m.youtube.com/playlist?list=${L} `]) assert.deepEqual(leerEnlace(t), { lista: L, video: null }, t);
  assert.deepEqual(leerEnlace(`https://www.youtube.com/watch?v=abcdefghijk&list=${L}&index=3`), { lista: L, video: 'abcdefghijk' });
  assert.deepEqual(leerEnlace(`https://youtu.be/abcdefghijk?list=${L}`), { lista: L, video: 'abcdefghijk' });
  assert.deepEqual(leerEnlace('https://youtu.be/abcdefghijk'), { lista: null, video: 'abcdefghijk' });
});

test('lo que no sirve se explica con palabras claras', () => {
  assert.match(leerEnlace('').error, /Pega el enlace/);
  assert.match(leerEnlace('hola qué tal').error, /no parece un enlace/);
  for (const t of ['https://open.spotify.com/playlist/123', 'https://youtube.com.malo.pe/playlist?list=' + L, 'https://malo.pe/?u=youtube.com']) assert.match(leerEnlace(t).error, /no es de YouTube/, t);
  assert.match(leerEnlace('https://www.youtube.com/playlist?list=WL').error, /privada/);
  assert.match(leerEnlace('https://www.youtube.com/@canal').error, /no trae un playlist/);
  assert.match(leerEnlace('https://www.youtube.com/playlist?list=<script>').error, /no trae un playlist/);
});

test('YouTube solo se carga en la página de la radio, y esa página no tiene claves', async () => {
  const leer = (f) => readFile(new URL('../' + f, import.meta.url), 'utf8');
  const [servidor, radio, html, app] = await Promise.all(['servidor/index.mjs', 'web/publico/radio.js', 'web/publico/nuevo.html', 'web/src-nuevo/radio.jsx'].map(leer));
  assert.doesNotMatch(html, /youtube/i);
  assert.doesNotMatch(radio, /localStorage|x-clave|\/api\//);
  assert.match(servidor, /ruta === '\/radio' \? CABECERAS_RADIO/);
  assert.match(app, /'127\.0\.0\.1' : 'localhost'/); // otro sitio para el navegador
  assert.doesNotMatch(app, /clave:|x-clave/);
});
