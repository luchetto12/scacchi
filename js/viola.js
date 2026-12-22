// Icone a linea al posto delle emoji, negli elenchi e nei tasti (stile dell'app Ripetizioni).
// Le pagine continuano a scrivere le emoji come prima: qui si cambiano solo a schermo.
const ICONE = {
  libro: 'M12 6.500C10 4.800 7 4.500 3.500 4.800v13.700c3.500-.3 6.500 0 8.500 1.700 2-1.700 5-2 8.500-1.700V4.800C17 4.500 14 4.800 12 6.500zM12 6.500v13.700',
  lente: 'M10.500 17.500a7 7 0 1 0 0-14 7 7 0 0 0 0 14zM15.700 15.700 20.500 20.500',
  puzzle: 'M4 8h4.200a2.300 2.300 0 1 1 4.600 0H17v4.200a2.300 2.300 0 1 1 0 4.600V21H4z',
  bersaglio: 'M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18zM12 16a4 4 0 1 0 0-8 4 4 0 0 0 0 8zM12 12v.1',
  ripeti: 'M4.500 11a7.500 7.500 0 0 1 13-4.500L20 9M20 4v5h-5M19.500 13a7.500 7.500 0 0 1-13 4.500L4 15M4 20v-5h5',
  cavallo: 'M7 20h11c0-7 .5-12-5.500-14.500L11 3.500 10 6l-5 5.500 1.500 2.500 4.500-1.500c0 3-4 4-4 7.500zM11.500 9v.1',
  forchetta: 'M7 3v5a5 5 0 0 0 10 0V3M12 3v18',
  spillo: 'M9 3.500h6M10 3.500V10l-3 4h10l-3-4V3.500M12 14v7',
  dono: 'M4 11h16v9.500H4zM3 7h18v4H3zM12 7v13.500M12 7C8 7 7 3 9.500 3S12 7 12 7s0-4 2.500-4S16 7 12 7z',
  gabbia: 'M5 11h14v9.500H5zM8 11V8a4 4 0 0 1 8 0v3M12 14.500v2.500',
  corona: 'M4 18.500h16M4.500 15 3.500 7l5 3.500L12 5l3.500 5.500 5-3.500-1 8z',
  muro: 'M3.500 5h17v14h-17zM3.500 9.700h17M3.500 14.300h17M12 5v4.700M8 9.700v4.600M16 9.700v4.600M12 14.300V19',
  spiedo: 'M3.500 20.500 20.500 3.500M14.500 3.500h6v6M7 11l6 6M10.500 7.500l6 6',
  strati: 'M12 3.500 3 8l9 4.500L21 8zM3 12.500l9 4.500 9-4.500M3 17l9 4.500L21 17',
  calamita: 'M5 4h4.500v8a2.500 2.500 0 0 0 5 0V4H19v8a7 7 0 0 1-14 0zM5 8h4.500M14.500 8H19',
  scudo: 'M12 3 4.500 6v5.500c0 4.500 3 7.800 7.500 9.500 4.500-1.700 7.500-5 7.500-9.500V6z',
  pedone: 'M12 10.500a3.500 3.500 0 1 0 0-7 3.500 3.500 0 0 0 0 7zM9 10.500h6M10.500 10.500c0 4-1 6-3.500 7.500h10c-2.500-1.500-3.500-3.500-3.500-7.500M6 21h12',
  bandiera: 'M5 21V4M5 4.500h13.500L16 9l2.500 4.500H5',
  grafico: 'M3.500 17 9 11.500l4 3.500 7.500-8M15 7h5.500v5.500',
  tempo: 'M12 21a8 8 0 1 0 0-16 8 8 0 0 0 0 16zM12 9v4l2.500 2M9.500 2.500h5',
  lampadina: 'M9 18h6M10 21h4M8.500 14.500a6 6 0 1 1 7 0c-.6.500-1 1.200-1 2h-5c0-.8-.4-1.500-1-2z',
  occhio: 'M2.500 12S6 5.500 12 5.500 21.500 12 21.500 12 18 18.500 12 18.500 2.500 12 2.500 12zM12 15a3 3 0 1 0 0-6 3 3 0 0 0 0 6z',
  dado: 'M5 4h14a1 1 0 0 1 1 1v14a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V5a1 1 0 0 1 1-1zM8.500 8.500v.1M15.500 8.500v.1M12 12v.1M8.500 15.500v.1M15.500 15.500v.1',
  giu: 'M12 4v11M7.500 10.500 12 15l4.500-4.500M4.500 19.500h15',
  bilancia: 'M12 4v16M8 20h8M5 7h14M5 7l-2.500 6.500h5zM19 7l-2.500 6.500h5z',
  attento: 'M12 4 2.800 19.500h18.400zM12 10v4.500M12 17v.1',
  si: 'M5 12.500l4.500 4.500L19 7.500',
  no: 'M6 6l12 12M18 6 6 18',
  cestino: 'M4.500 7h15M9 7V4.500h6V7M6.500 7l1 13h9l1-13',
};
const EMOJI = { '⚖': 'bilancia', '⚠': 'attento', '✅': 'si', '🤷': 'si', '❌': 'no', '🎯': 'bersaglio', '🔁': 'ripeti', '🐴': 'cavallo', '🍴': 'forchetta', '📌': 'spillo', '🎁': 'dono', '💰': 'dono', '🪤': 'gabbia', '♚': 'corona', '♛': 'corona', '🧱': 'muro', '🍢': 'spiedo', '🎭': 'strati', '🧲': 'calamita', '🛡': 'scudo', '♟': 'pedone', '🏁': 'bandiera', '🧩': 'puzzle', '📈': 'grafico', '⏱': 'tempo', '📖': 'libro', '💡': 'lampadina', '👁': 'occhio', '🔍': 'lente', '🔎': 'lente', '🎲': 'dado', '⬇': 'giu', '🗑': 'cestino', '🔄': 'ripeti' };
const COLORI = ['#7a2cff', '#2f7bff', '#00a7b5', '#19a34a', '#e0a100', '#e8622c', '#e0356b', '#b52fd6'];
const INIZIO = new RegExp(`^\\s*(${Object.keys(EMOJI).join('|')})\\uFE0F?\\s*`, 'u');
const svg = (n, classe = '') => `<svg class="${classe}" viewBox="0 0 24 24" aria-hidden="true"><path d="${ICONE[n]}"/></svg>`;

function sistema() {
  document.querySelectorAll('.tipo-riga .ico').forEach((x, i) => {
    x.style.setProperty('--c', COLORI[i % COLORI.length]);
    const m = INIZIO.exec(x.textContent);
    if (m) x.innerHTML = svg(EMOJI[m[1]]);
  });
  for (const b of document.querySelectorAll('button, .vai-blunder b')) {
    const t = b.firstChild;
    if (t?.nodeType !== 3) continue;
    const m = INIZIO.exec(t.data);
    if (!m || t.data.length === m[0].length) continue;   // solo l'emoji: resta
    t.data = t.data.slice(m[0].length);
    t.before(document.createRange().createContextualFragment(svg(EMOJI[m[1]], `ic ${EMOJI[m[1]]}`)));
  }
  for (const b of document.querySelectorAll('button.primario')) b.classList.toggle('salta', b.textContent.startsWith('Salta'));
  // esito, livello ed errore decisivo: al posto dell'emoji c'è un pallino luminoso (viola.css)
  for (const x of document.querySelectorAll('.es-esito, .es-decisivo, .es-livello')) {
    const pulito = x.textContent.replace(/^\s*\p{Extended_Pictographic}\uFE0F?\s*/u, '');
    if (pulito !== x.textContent) x.textContent = pulito;
  }
  // i titoletti viola non hanno bisogno di altro
  for (const x of document.querySelectorAll('.es-tipo')) if (INIZIO.test(x.textContent)) x.textContent = x.textContent.replace(INIZIO, '');
}
new MutationObserver(sistema).observe(document.body, { childList: true, subtree: true });
sistema();
