// Elenco delle aperture disponibili. Per aggiungerne una: crea il file in questa
// cartella (vedi siciliana.js o ponziani.js) e aggiungilo qui sotto.
import siciliana from './siciliana.js';
import ponziani from './ponziani.js';
import italiana from './italiana.js';
import londra from './londra.js';
import scandinava from './scandinava.js';
import carokann from './carokann.js';

export const APERTURE = [siciliana, scandinava, carokann, ponziani, italiana, londra];

// La vecchia raccolta "Bianco: le altre risposte del Nero" ora sta dentro la Partita Italiana:
// i progressi già fatti su quelle linee passano lì (una volta sola, anche dopo un backup vecchio).
try {
  const P = 'scacchi-aperture-v1:';
  const vecchi = JSON.parse(localStorage.getItem(P + 'bianco-altre') || 'null');
  if (vecchi) {
    const dati = JSON.parse(localStorage.getItem(P + 'italiana') || '{}');
    dati.linee = { ...(vecchi.linee || {}), ...(dati.linee || {}) };
    localStorage.setItem(P + 'italiana', JSON.stringify(dati));
    localStorage.removeItem(P + 'bianco-altre');
    if (localStorage.getItem(P + 'scelta') === 'bianco-altre') localStorage.setItem(P + 'scelta', 'italiana');
  }
} catch { /* fuori dal browser (npm run verifica) non c'è niente da spostare */ }
