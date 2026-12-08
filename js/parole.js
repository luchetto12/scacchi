// Trasforma una mossa (oggetto "verbose" di chess.js) in parole: "cavallo in f3",
// "pedone prende pedone in d4", "arrocco corto", ...

const PEZZI = { p: 'pedone', n: 'cavallo', b: 'alfiere', r: 'torre', q: 'donna', k: 're' };

export function inParole(m) {
  let t;
  if (m.flags.includes('k')) t = 'arrocco corto';
  else if (m.flags.includes('q')) t = 'arrocco lungo';
  else {
    const pezzo = PEZZI[m.piece];
    // "da b8" solo se due pezzi uguali possono andare nella stessa casa (es. cavallo da b8 in d7)
    const ambigua = m.piece !== 'p' && /^[NBRQK][a-h1-8]{1,2}x?[a-h][1-8]/.test(m.san);
    const da = ambigua ? ` da ${m.from}` : '';
    t = m.captured
      ? `${pezzo}${da} prende ${PEZZI[m.captured]} in ${m.to}`
      : `${pezzo}${da} in ${m.to}`;
    if (m.promotion) t += ` e diventa ${PEZZI[m.promotion]}`;
  }
  if (m.san.endsWith('#')) t += ' (scacco matto)';
  else if (m.san.endsWith('+')) t += ' (scacco)';
  return t;
}

// La prima lettera maiuscola, per i titoli dei messaggi.
export const maiuscola = (s) => s.charAt(0).toUpperCase() + s.slice(1);
