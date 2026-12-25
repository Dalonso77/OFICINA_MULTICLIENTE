// Saca del enlace que pega Diego el playlist o el video. No consulta internet: solo lee la dirección.
const ID = /^[\w-]{10,80}$/;

/** Devuelve { lista, video } o { error } con palabras claras. */
export function leerEnlace(texto) {
  const t = String(texto ?? '').trim();
  if (!t) return { error: 'Pega el enlace de un playlist de YouTube.' };
  let u;
  try { u = new URL(/^https?:\/\//i.test(t) ? t : `https://${t}`); } catch { return { error: 'Eso no parece un enlace. Cópialo desde YouTube, con «Compartir».' }; }
  const sitio = u.hostname.toLowerCase().replace(/^(www|m|music)\./, '');
  if (!['youtube.com', 'youtu.be', 'youtube-nocookie.com'].includes(sitio)) return { error: 'Ese enlace no es de YouTube.' };
  const lista = u.searchParams.get('list');
  if (['WL', 'LL', 'LM', 'HL'].includes(lista)) return { error: 'Esa lista es privada («Ver más tarde» o «Me gusta»). Usa un playlist público.' };
  const video = sitio === 'youtu.be' ? u.pathname.slice(1).split('/')[0] : u.searchParams.get('v') ?? u.pathname.match(/^\/(?:embed|shorts|live)\/([\w-]{11})/)?.[1];
  const r = { lista: ID.test(lista ?? '') ? lista : null, video: /^[\w-]{11}$/.test(video ?? '') ? video : null };
  return r.lista || r.video ? r : { error: 'Ese enlace de YouTube no trae un playlist. Abre el playlist y copia su enlace.' };
}
