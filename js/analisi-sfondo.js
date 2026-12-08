// L'analisi delle partite continua anche quando non sei nella pagina "I miei errori":
// questo file la fa ripartire in ogni altra pagina e mostra un piccolo avviso in alto.
import { inizia } from './auto-analisi.js';

const chip = document.createElement('a');
chip.className = 'analisi-chip';
chip.href = 'errori.html';
chip.title = 'Sto analizzando le tue partite: clicca per vedere o mettere in pausa';
chip.hidden = true;
(document.querySelector('.top .stats') || document.querySelector('.top').lastElementChild).before(chip);

inizia({
  aggiorna({ testo, tipo }) {
    const m = /partita (\d+) di (\d+)(?: \((\d+)%\))?/.exec(testo);
    chip.hidden = tipo !== 'lavoro' || !/Analizzo/.test(testo);
    chip.textContent = m ? `Analisi ${m[1]}/${m[2]}${m[3] ? ' · ' + m[3] + '%' : ''}` : 'Analisi nuova partita…';
  },
  partitaFatta() {},
});
