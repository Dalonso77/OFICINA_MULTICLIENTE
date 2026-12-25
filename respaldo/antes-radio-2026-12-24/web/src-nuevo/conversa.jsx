// La caja fija del panel derecho: lo que Diego escribe sale como globo sobre su avatar y le contestan con Claude. No se envía a ninguna sesión.
import { useState } from 'react';

/** Pide la respuesta al servidor de esta oficina. «cerca» son los avatares más próximos a Diego. */
export async function pedirRespuesta(clave, texto, cerca) {
  let r; let j;
  try {
    r = await fetch('/api/conversar', { method: 'POST', headers: { 'x-clave': clave, 'Content-Type': 'application/json' }, body: JSON.stringify({ texto, cerca }), signal: AbortSignal.timeout(40000) });
    j = await r.json();
  } catch { throw new Error('No pude pedir la respuesta. Revisa que la oficina siga abierta.'); }
  if (!r.ok) throw new Error(j.error ?? 'No pudieron contestar ahora.');
  return j.respuestas;
}

/** aviso: texto suelto, { espera, texto } mientras contestan, o { charla } con lo último que se dijo. */
export function CajaOficina({ decir, aviso }) {
  const [texto, setTexto] = useState('');
  const espera = !!aviso?.espera;
  const enviar = (e) => { e.preventDefault(); if (!texto.trim() || espera) return; decir(texto.trim()); setTexto(''); };
  return (
    <form className="caja-oficina" onSubmit={enviar}>
      <label htmlFor="decir">Conversa en la oficina</label>
      {aviso?.charla && <ul className="ultima-charla" aria-live="polite"><li><b>Tú:</b> {aviso.charla.texto}</li>{aviso.charla.respuestas.map((r) => <li key={r.de}><b>{r.nombre}:</b> {r.texto}</li>)}</ul>}
      <div><input id="decir" autoComplete="off" maxLength={140} placeholder="Di algo…" value={texto} onChange={(e) => setTexto(e.target.value)} /><button className="boton" disabled={!texto.trim() || espera}>Decir</button></div>
      <small role="status" className={espera ? 'pensando' : ''}>{typeof aviso === 'string' ? aviso : aviso?.texto ?? 'Contesta Claude con lo que ve la oficina. No es una orden ni llega a los agentes.'}</small>
    </form>
  );
}
