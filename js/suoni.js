// Suoni delle mosse (come su chess.com / lichess): un "toc" per la mossa, uno più
// pieno per la cattura. Sono generati dal browser, senza file audio.
// Si accendono e spengono dal menu ⚙ (salvato nel browser).
const CHIAVE = 'scacchi-stile-v1:suoni';
export const suoniAttivi = () => localStorage.getItem(CHIAVE) !== 'off';
export const impostaSuoni = (si) => localStorage.setItem(CHIAVE, si ? 'on' : 'off');

let ctx = null;
function colpo(freq, durata, volume, ritardo = 0) {
  const t = ctx.currentTime + ritardo;
  const n = Math.floor(ctx.sampleRate * durata);
  const buf = ctx.createBuffer(1, n, ctx.sampleRate);
  const d = buf.getChannelData(0);
  for (let i = 0; i < n; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / n, 3);   // rumore che si spegne in fretta
  const src = ctx.createBufferSource();
  src.buffer = buf;
  const filtro = ctx.createBiquadFilter();
  filtro.type = 'bandpass'; filtro.frequency.value = freq; filtro.Q.value = 1.6;
  const g = ctx.createGain();
  g.gain.value = volume;
  src.connect(filtro).connect(g).connect(ctx.destination);
  src.start(t);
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
    else if (tipo === 'cattura') { colpo(520, 0.11, 1.5); colpo(1400, 0.05, 0.5, 0.012); }
    else colpo(900, 0.07, 1.1);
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
