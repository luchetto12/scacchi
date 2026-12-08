// Scelta dei pezzi (Classici / Cicciotti), salvata nel browser e uguale su tutte le pagine.
const CHIAVE = 'scacchi-stile-v1:pezzi';
const PEZZI = { classici: '♟ Pezzi classici', cicciotti: '🫧 Pezzi cicciotti' };

const applica = (v) => document.documentElement.classList.toggle('pezzi-cicciotti', v === 'cicciotti');
let scelta = localStorage.getItem(CHIAVE);
if (!PEZZI[scelta]) scelta = 'classici';
applica(scelta);

const top = document.querySelector('.top');
if (top) {
  const sel = document.createElement('select');
  sel.className = 'scelta scelta-pezzi';
  sel.title = 'Che pezzi usare sulla scacchiera';
  sel.setAttribute('aria-label', 'Stile dei pezzi');
  for (const [v, t] of Object.entries(PEZZI)) sel.add(new Option(t, v, false, v === scelta));
  sel.addEventListener('change', () => { localStorage.setItem(CHIAVE, sel.value); applica(sel.value); });
  top.append(sel);
}
