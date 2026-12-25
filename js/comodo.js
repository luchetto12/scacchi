// Sul telefono il messaggio e tutti i tasti stanno sotto la scacchiera, sopra il menu: si usano
// senza scorrere. La pagina resta scritta come per il computer; qui gli elementi si spostano
// (e tornano al loro posto se la finestra si allarga). L'aspetto è in css/comodo.css.
const $ = (id) => document.getElementById(id);
const pagina = location.pathname.split('/').pop().replace('.html', '') || 'index';
const stretto = matchMedia('(max-width: 760px)');
const centro = [...document.querySelectorAll('.centro')].at(-1);
document.body.classList.add('pagina-' + pagina);

const DISEGNI = {
  indietro: 'M10 6 4 12l6 6M4 12h16',
  lampadina: 'M9 18h6M10 21h4M8.500 14.500a6 6 0 1 1 7 0c-.6.500-1 1.200-1 2h-5c0-.8-.4-1.500-1-2z',
  dacapo: 'M4.500 12a7.500 7.500 0 1 0 2.500-5.600L4 9M4 4v5h5',
  dado: 'M5 4h14a1 1 0 0 1 1 1v14a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V5a1 1 0 0 1 1-1zM8.500 8.500v.1M15.500 8.500v.1M12 12v.1M8.500 15.500v.1M15.500 15.500v.1',
  lente: 'M10.500 17.500a7 7 0 1 0 0-14 7 7 0 0 0 0 14zM15.700 15.700 20.500 20.500',
  cestino: 'M4.500 7h15M9 7V4.500h6V7M6.500 7l1 13h9l1-13',
};
let annulla = [];   // come rimettere tutto a posto, in ordine inverso

function sposta(el, dove) {
  const segno = document.createComment('');
  el.before(segno);
  dove.append(el);
  annulla.push(() => segno.replaceWith(el));
  return el;
}
// tasto quadrato: icona sopra, una parola sotto
function tasto(id, testo, disegno) {
  const b = $(id), figli = [...b.childNodes], classe = b.className;
  b.className = 'tasto';
  b.innerHTML = `<svg class="ic ${disegno}" viewBox="0 0 24 24" aria-hidden="true"><path d="${DISEGNI[disegno]}"/></svg><span>${testo}</span>`;
  annulla.push(() => { b.className = classe; b.replaceChildren(...figli); });
  return b;
}
function nuovo(tag, classe, dove) {
  const e = document.createElement(tag);
  e.className = classe;
  dove?.append(e);
  annulla.push(() => e.remove());
  return e;
}
const fila = (dove, ...els) => { const f = nuovo('div', 'fila', dove); for (const e of els) sposta(e, f); return f; };

// Messaggio breve: se il testo non ci sta compare una freccina, e un tocco lo apre
function messaggio(el) {
  sposta(el, centro);
  let titolo = '';
  const misura = () => {
    const t = el.querySelector('strong')?.textContent ?? el.textContent;
    if (t !== titolo) { titolo = t; delete el.dataset.aperto; }
    if (el.dataset.aperto === undefined) el.toggleAttribute('data-lungo', el.scrollHeight > el.clientHeight + 3);
  };
  const tocca = (e) => {
    if (e.target.closest('button, a, select') || el.dataset.lungo === undefined) return;
    el.toggleAttribute('data-aperto');
  };
  const occhio = new MutationObserver(misura);
  occhio.observe(el, { childList: true, subtree: true, characterData: true });
  const grandezza = new ResizeObserver(misura);
  grandezza.observe(el);
  el.addEventListener('click', tocca);
  misura();
  annulla.push(() => { occhio.disconnect(); grandezza.disconnect(); el.removeEventListener('click', tocca); delete el.dataset.aperto; delete el.dataset.lungo; });
}

const PAGINE = {
  aperture() {
    messaggio($('feedback'));
    const box = nuovo('div', 'azioni', centro);
    fila(box, tasto('btn-indietro', 'Indietro', 'indietro'), tasto('btn-mostra', 'Mostra', 'lampadina'), tasto('btn-ricomincia', 'Ricomincia', 'dacapo'), tasto('btn-caso', 'A caso', 'dado'));
    const riga = nuovo('div', 'fila', box);
    // livello e avversario: due caselle con il valore scritto dentro
    const casella = (tag, nome) => { const e = nuovo(tag, 'casella', riga); e.innerHTML = `<small>${nome}</small><span></span>`; return e; };
    const livello = casella('label', 'Livello'), auto = casella('button', 'Avversario');
    const sel = sposta($('livello'), livello), vero = $('btn-auto');
    auto.type = 'button';
    auto.addEventListener('click', () => vero.click());
    const scrivi = () => {
      livello.querySelector('span').textContent = sel.selectedOptions[0]?.text ?? '';
      auto.querySelector('span').textContent = vero.getAttribute('aria-pressed') === 'true' ? 'Da solo' : 'Lo muovi tu';
    };
    sel.addEventListener('change', scrivi);
    const occhio = new MutationObserver(scrivi);
    occhio.observe(vero, { attributes: true });
    annulla.push(() => { occhio.disconnect(); sel.removeEventListener('change', scrivi); });
    scrivi();
    sposta($('btn-prossima'), riga);
    nascondi(document.querySelector('.pannello > .azioni'));
  },
  errori() {
    messaggio($('feedback'));
    const box = nuovo('div', 'azioni', centro);
    tasto('btn-lib-indietro', 'Indietro', 'indietro');
    tasto('btn-lib-ricomincia', 'Da capo', 'dacapo');
    fila(box, $('libero-azioni'), tasto('btn-soluzione', 'Soluzione', 'lampadina'), tasto('btn-partita', 'Partita', 'lente'), tasto('btn-elimina', 'Togli', 'cestino'));
    sposta($('btn-prossimo'), box);
    sposta($('motore'), centro);
    nascondi(document.querySelector('.pannello > .azioni'));
  },
  revisione() {
    const nav = document.querySelector('.navigazione'), motore = $('motore');
    messaggio($('commento'));
    sposta(nav, centro);
    nav.classList.add('fila');
    annulla.push(() => nav.classList.remove('fila'));
    fila(centro, $('btn-torna'), $('btn-riprova'), $('btn-soluzione'), $('nav-errore'));
    sposta(motore, centro);
    nascondi(document.querySelector('.azioni-rev'));
  },
  sfida() {
    sposta(document.querySelector('.hud'), centro);
    messaggio($('feedback'));
    const box = sposta(document.querySelector('.pannello > .azioni'), centro);
    sposta($('btn-rifai'), box);
  },
  allena() {
    messaggio($('feedback'));
    sposta($('azioni'), centro);
    sposta($('opzioni'), centro);
    sposta($('motore'), centro);
  },
};
function nascondi(el) {
  el.hidden = true; el.style.display = 'none';
  annulla.push(() => { el.hidden = false; el.style.display = ''; });
}

function sistema() {
  if (stretto.matches && !annulla.length) PAGINE[pagina]?.();
  else if (!stretto.matches) { for (const f of annulla.reverse()) f(); annulla = []; }
}
if (centro) { sistema(); stretto.addEventListener('change', sistema); }
