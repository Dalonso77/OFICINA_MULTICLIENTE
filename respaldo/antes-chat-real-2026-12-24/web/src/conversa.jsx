// La caja fija del panel derecho: lo que Diego escribe sale como globo sobre su avatar. No se envía a ninguna sesión.
import { useState } from 'react';

export function CajaOficina({ decir, aviso }) {
  const [texto, setTexto] = useState('');
  const enviar = (e) => { e.preventDefault(); if (!texto.trim()) return; decir(texto.trim()); setTexto(''); };
  return (
    <form className="caja-oficina" onSubmit={enviar}>
      <label htmlFor="decir">Conversa en la oficina</label>
      <div><input id="decir" autoComplete="off" maxLength={140} placeholder="Di algo…" value={texto} onChange={(e) => setTexto(e.target.value)} /><button className="boton" disabled={!texto.trim()}>Decir</button></div>
      <small role="status">{aviso ?? 'Te contestan los que están cerca. No llega a los agentes.'}</small>
    </form>
  );
}
