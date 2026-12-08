// Tema "Galassia": colori delle frecce (la scacchiera è in css/tema.css).
// I nomi dei pennelli restano quelli di chessground, cambiano solo i colori:
//   green  → verde   (la mossa giusta / dove era meglio / il consiglio)
//   blue   → azzurro (la tua mossa migliore in partita)
//   yellow → rosa    (la mossa migliore dell'avversario)
//   red    → rosso   (mossa sbagliata)
const p = (key, color) => ({ key, color, opacity: 0.92, lineWidth: 10 });
export const PENNELLI = {
  green: p('g', '#15781b'),
  blue: p('b', '#1e88e5'),
  yellow: p('y', '#d63a9a'),
  red: p('r', '#c62828'),
  paleBlue: p('pb', '#b9a7e8'),
  paleGreen: p('pg', '#ffe9a8'),
  paleRed: p('pr', '#ff9bb0'),
  paleGrey: p('pgr', '#8c82b5'),
};

// Chessground ricorda la posizione della scacchiera sullo schermo e la ricalcola
// solo se la finestra cambia o la pagina scorre. Se invece si sposta qualcosa sopra
// (intestazione che va a capo, testo che cresce…) il clic finisce nella casa sbagliata.
// Qui la ricalcoliamo a ogni tocco/clic e ridisegniamo se la scacchiera cambia misura.
export function sistemaClic(cg, el) {
  const ricalcola = () => cg.state.dom.bounds.clear();
  for (const ev of ['pointerdown', 'mousedown', 'touchstart']) el.addEventListener(ev, ricalcola, { capture: true, passive: true });
  let attesa = 0;
  new ResizeObserver(() => {
    cancelAnimationFrame(attesa);
    attesa = requestAnimationFrame(() => { ricalcola(); cg.redrawAll(); });
  }).observe(el);
}

// il contorno della scacchiera si illumina un attimo: verde = giusto, giallo = sbagliato
export function lampo(colore) {
  const w = document.querySelector('.board-wrap');
  if (!w) return;
  w.classList.remove('lampo-verde', 'lampo-giallo');
  void w.offsetWidth;   // fa ripartire l'animazione anche se è la stessa di prima
  w.classList.add('lampo-' + colore);
}
