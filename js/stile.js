// Un tema comprende sia la scacchiera sia i pezzi. La vecchia preferenza resta intatta.
const CHIAVE = 'scacchi-stile-v2:tema';
const TEMI = { marmo: 'Marmo Blu', legno: 'Legno', classici: 'Classici', cicciotti: 'Cicciotti' };

function applica(tema) {
  const classi = document.documentElement.classList;
  classi.toggle('tema-marmo', tema === 'marmo');
  classi.toggle('tema-legno', tema === 'legno');
  classi.toggle('pezzi-cicciotti', tema === 'cicciotti');
}

const salvato = localStorage.getItem(CHIAVE);
const scelta = Object.hasOwn(TEMI, salvato) ? salvato : 'marmo';
applica(scelta);

const top = document.querySelector('.top');
if (top) {
  const sel = document.createElement('select');
  sel.className = 'scelta scelta-pezzi';
  sel.title = 'Scegli la scacchiera e i pezzi';
  sel.setAttribute('aria-label', 'Scacchiera e pezzi');
  for (const [v, t] of Object.entries(TEMI)) sel.add(new Option(t, v, false, v === scelta));
  sel.addEventListener('change', () => { localStorage.setItem(CHIAVE, sel.value); applica(sel.value); });
  top.append(sel);
}
