// Backup dei progressi: tutto ciò che l'app salva nel browser (chiavi "scacchi-…")
// finisce in un file .json che puoi tenere sul computer e ricaricare quando vuoi.

import { suoniAttivi, impostaSuoni, suona } from './suoni.js';
import { pubblicata, serveBenvenuto, apriBenvenuto, serveSeiTu, apriSeiTu, ricominciaDaZero } from './benvenuto.js';

const PREFISSO = 'scacchi-';

function salvaBackup() {
  const dati = {};
  for (let i = 0; i < localStorage.length; i++) {
    const k = localStorage.key(i);
    if (k.startsWith(PREFISSO)) dati[k] = localStorage.getItem(k);
  }
  const file = { app: 'scacchi-aperture', versione: 1, data: new Date().toISOString(), dati };
  const blob = new Blob([JSON.stringify(file, null, 1)], { type: 'application/json' });
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob);
  a.download = `scacchi-backup-${new Date().toISOString().slice(0, 10)}.json`;
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 1000);
}

async function caricaBackup(file) {
  let f;
  try { f = JSON.parse(await file.text()); } catch { alert('Questo file non è un backup valido.'); return; }
  if (f?.app !== 'scacchi-aperture' || typeof f.dati !== 'object') { alert('Questo file non è un backup dell\'app.'); return; }
  const quando = f.data ? new Date(f.data).toLocaleString('it-IT') : 'data sconosciuta';
  if (!confirm(`Caricare il backup del ${quando}?\nI progressi attuali verranno sostituiti.`)) return;
  // copia di sicurezza: se il backup non entra nel browser, rimetto tutto com'era
  const prima = {};
  for (const k of Object.keys(localStorage)) if (k.startsWith(PREFISSO)) { prima[k] = localStorage.getItem(k); localStorage.removeItem(k); }
  try {
    for (const [k, v] of Object.entries(f.dati)) if (k.startsWith(PREFISSO) && typeof v === 'string') localStorage.setItem(k, v);
  } catch {
    for (const k of Object.keys(localStorage)) if (k.startsWith(PREFISSO)) localStorage.removeItem(k);
    for (const [k, v] of Object.entries(prima)) localStorage.setItem(k, v);
    alert('Il backup è troppo grande per il browser: non ho cambiato niente.');
    return;
  }
  location.reload();
}

// pulsante nell'intestazione con un piccolo menu
const top = document.querySelector('.top');
if (top) {
  const box = document.createElement('div');
  box.className = 'backup';
  box.innerHTML = `
    <button type="button" class="backup-btn" aria-haspopup="true" aria-expanded="false" aria-label="Impostazioni" title="Impostazioni della scacchiera e backup dei progressi">⚙</button>
    <div class="backup-menu" hidden>
      <span class="voce">Scacchiera e pezzi</span>
      <button type="button" data-a="suoni"></button>
      <button type="button" data-a="leggera" title="Sul telefono: Stockfish pensa meno, un motore alla volta, le partite si analizzano solo se premi ▶"></button>
      <span class="voce voce-backup">Progressi</span>
      <button type="button" data-a="salva">⬇ Salva backup</button>
      <button type="button" data-a="carica">⬆ Carica backup</button>
      <button type="button" data-a="vecchi" title="Tieni solo le partite e gli errori da una data in poi">🗑 Togli errori vecchi</button>
      <button type="button" data-a="zero" hidden title="Cancella partite, errori e progressi da questo dispositivo">🗑 Ricomincia da zero</button>
      <input type="file" accept=".json,application/json" hidden>
    </div>`;
  const btn = box.querySelector('.backup-btn');
  const menu = box.querySelector('.backup-menu');
  const input = box.querySelector('input');
  const apri = (si) => { menu.hidden = !si; btn.setAttribute('aria-expanded', si); };
  btn.addEventListener('click', () => apri(menu.hidden));
  menu.querySelector('[data-a="salva"]').addEventListener('click', () => { apri(false); salvaBackup(); });
  menu.querySelector('[data-a="carica"]').addEventListener('click', () => { apri(false); input.click(); });
  menu.querySelector('[data-a="vecchi"]').addEventListener('click', async () => { apri(false); (await import('./pulizia.js')).apriPulizia(); });
  // solo nell'app pubblicata: sul computer di casa i progressi stanno anche nel file del server
  const bz = menu.querySelector('[data-a="zero"]');
  bz.hidden = !pubblicata;
  bz.addEventListener('click', () => { apri(false); ricominciaDaZero(); });
  const bl = menu.querySelector('[data-a="leggera"]');
  bl.textContent = window.Leggera?.attiva ? '🪶 Modalità leggera: accesa' : '🪶 Modalità leggera: spenta';
  bl.addEventListener('click', () => { window.Leggera.imposta(!window.Leggera.attiva); location.reload(); });
  const bs = menu.querySelector('[data-a="suoni"]');
  const scriviSuoni = () => { bs.textContent = suoniAttivi() ? '🔊 Suoni: accesi' : '🔇 Suoni: spenti'; };
  scriviSuoni();
  bs.addEventListener('click', () => { impostaSuoni(!suoniAttivi()); scriviSuoni(); suona('mossa'); });
  input.addEventListener('change', () => { if (input.files[0]) caricaBackup(input.files[0]); input.value = ''; });
  document.addEventListener('click', (e) => { if (!box.contains(e.target)) apri(false); });
  // la scelta dei pezzi (creata da stile.js) sta dentro questo menu, così l'intestazione resta su una riga
  const pezzi = document.querySelector('.scelta-pezzi');
  if (pezzi) menu.querySelector('.voce').after(pezzi); else menu.querySelector('.voce').remove();
  top.append(box);
  if (serveBenvenuto()) apriBenvenuto(() => input.click());
  else if (serveSeiTu()) apriSeiTu();
  window.apriBenvenuto = () => apriBenvenuto(() => input.click());
}
