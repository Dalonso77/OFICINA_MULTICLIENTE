// El reproductor oficial de YouTube, en una página aparte: así el programa de YouTube no puede ver las claves ni los datos de la oficina.
// La oficina le dice qué poner; esta página le contesta si suena o por qué no. Nada se descarga.
const PADRE = `http://${location.hostname === 'localhost' ? '127.0.0.1' : 'localhost'}:${location.port}`;
const avisar = (x) => parent.postMessage({ radio: true, ...x }, PADRE);
let api = false; let pedido = null; let player = null; let fallas = 0; let reloj = null;

function poner() {
  if (!pedido) return;
  clearTimeout(reloj);
  reloj = setTimeout(() => avisar({ estado: api && navigator.onLine ? 'noempezo' : 'sininternet' }), 15000);
  if (!api) return;
  fallas = 0;
  player?.destroy?.();
  document.body.querySelector('#aqui')?.remove();
  const caja = document.createElement('div'); caja.id = 'aqui'; document.body.prepend(caja);
  const { lista, video, volumen, indice } = pedido;
  const suena = () => { clearTimeout(reloj); fallas = 0; const p = player; avisar({ estado: 'sonando', titulo: String(p.getVideoData?.().title ?? '').slice(0, 90), indice: Math.max(0, p.getPlaylistIndex?.() ?? 0) }); };
  player = new YT.Player('aqui', {
    width: '100%', height: '100%', host: 'https://www.youtube-nocookie.com', ...(video ? { videoId: video } : {}),
    playerVars: { autoplay: 1, playsinline: 1, rel: 0, hl: 'es', origin: location.origin, ...(lista ? { listType: 'playlist', list: lista, ...(indice ? { index: indice } : {}) } : {}) },
    events: {
      onReady: ({ target }) => { target.setVolume(volumen); target.unMute(); if (lista) target.setLoop(true); target.playVideo(); },
      onStateChange: ({ data, target }) => {
        if (data === 1) suena();
        else if (data === 2) avisar({ estado: 'pausa' });
        else if (data === 0 && !lista) target.playVideo(); // un solo video se repite
      },
      onError: ({ data, target }) => {
        fallas += 1;
        const cuantos = target.getPlaylist?.()?.length ?? 0;
        if (cuantos > 1 && fallas < Math.min(6, cuantos)) return target.nextVideo(); // ese video no se puede poner aquí: pasa al siguiente
        clearTimeout(reloj);
        avisar({ estado: 'error', motivo: data === 101 || data === 150 ? 'prohibido' : data === 2 || data === 100 ? 'noexiste' : 'otro' });
      },
    },
  });
}

window.onYouTubeIframeAPIReady = () => { api = true; poner(); };
addEventListener('message', (e) => {
  if (e.source !== parent || e.origin !== PADRE) return;
  const x = e.data ?? {};
  if (x.hacer === 'poner') { pedido = x; poner(); }
  if (x.hacer === 'volumen') { if (pedido) pedido.volumen = x.volumen; player?.setVolume?.(x.volumen); }
});
const s = document.createElement('script');
s.src = 'https://www.youtube.com/iframe_api';
s.onerror = () => avisar({ estado: 'sininternet' });
document.head.append(s);
avisar({ estado: 'lista' });
