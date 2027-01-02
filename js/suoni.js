// Suoni delle mosse (come su chess.com / lichess): un "toc" per la mossa, uno più
// pieno per la cattura (registrazioni in assets/suoni). Quelli del quiz li genera il browser.
// Si accendono e spengono dal menu ⚙ (salvato nel browser).
const CHIAVE = 'scacchi-stile-v1:suoni';
export const suoniAttivi = () => localStorage.getItem(CHIAVE) !== 'off';
export const impostaSuoni = (si) => localStorage.setItem(CHIAVE, si ? 'on' : 'off');

let ctx = null;
// registrazioni vere di legno ("Impact Sounds" di Kenney, kenney.nl, pubblico dominio CC0)
const REGISTRATI = { mossa: { volume: 0.32 }, cattura: { volume: 0.4 } };
for (const [nome, file] of [['mossa', 'mossa'], ['cattura', 'presa']]) {
  REGISTRATI[nome].dati = fetch(new URL(`../assets/suoni/${file}.mp3`, import.meta.url)).then((r) => { if (!r.ok) throw new Error(r.status); return r.arrayBuffer(); });
  REGISTRATI[nome].dati.catch(() => {});
}
async function registrato(r) {
  r.pronto ||= r.dati.then((d) => ctx.decodeAudioData(d));
  const src = ctx.createBufferSource(), g = ctx.createGain();
  src.buffer = await r.pronto;
  src.playbackRate.value = 0.97 + Math.random() * 0.06;   // mai due colpi identici, come dal vero
  g.gain.value = r.volume;
  src.connect(g).connect(ctx.destination);
  src.start();
}

// una nota breve (per i suoni del quiz)
function nota(freq, durata, volume, ritardo = 0, forma = 'triangle') {
  const t = ctx.currentTime + ritardo;
  const o = ctx.createOscillator();
  o.type = forma; o.frequency.value = freq;
  const g = ctx.createGain();
  g.gain.setValueAtTime(volume, t);
  g.gain.exponentialRampToValueAtTime(0.001, t + durata);
  o.connect(g).connect(ctx.destination);
  o.start(t); o.stop(t + durata);
}

export function suona(tipo) {
  if (!suoniAttivi()) return;
  try {
    ctx ||= new (window.AudioContext || window.webkitAudioContext)();
    if (ctx.state === 'suspended') ctx.resume();
    if (tipo === 'giusto') { nota(660, 0.12, 0.18); nota(880, 0.18, 0.18, 0.09); }
    else if (tipo === 'festa') { [523, 659, 784, 1047].forEach((f, i) => nota(f, 0.22, 0.2, i * 0.09)); }
    else if (tipo === 'errore') { nota(196, 0.28, 0.22, 0, 'sawtooth'); nota(147, 0.3, 0.2, 0.12, 'sawtooth'); }
    else registrato(REGISTRATI[tipo] || REGISTRATI.mossa).catch(() => {});
  } catch { /* niente audio: pazienza */ }
}

// Segue la scacchiera: a ogni mossa (1 pezzo che si sposta, arrocco, presa) fa il suono.
// I salti di posizione (nuovo esercizio, inizio/fine partita) restano muti.
export function aggiungiSuoni(cg) {
  const foto = () => new Map([...cg.state.pieces].map(([k, p]) => [k, p.color + p.role]));
  let prima = foto();
  return () => {
    const ora = foto();
    let cambi = 0;
    for (const k of new Set([...prima.keys(), ...ora.keys()])) if (prima.get(k) !== ora.get(k)) cambi++;
    if (cambi >= 2 && cambi <= 4 && prima.size && ora.size) suona(ora.size < prima.size ? 'cattura' : 'mossa');
    prima = ora;
  };
}
