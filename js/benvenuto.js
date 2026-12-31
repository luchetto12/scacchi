// Prima apertura dell'app pubblicata: chiede il nome utente di chess.com, così ognuno ha le sue partite
// e i suoi errori. I dati restano nel browser di chi la usa. Sul computer di casa (localhost) non compare.
const CHIAVE_UTENTE = 'scacchi-revisione-v1:utente';
const PRESI = 'telefono:progressi-presi';   // qui sono arrivati i progressi che una volta erano pubblicati con l'app
const FATTO = 'benvenuto:fatto';   // non inizia con "scacchi-": non viaggia coi backup
export const pubblicata = !/^(localhost|127\.0\.0\.1|\[::1\])$/.test(location.hostname);

export function serveBenvenuto() {
  return pubblicata && !localStorage.getItem(CHIAVE_UTENTE) && !localStorage.getItem('scacchi-revisione-v1:partite') && !localStorage.getItem(FATTO);
}

export function apriBenvenuto(scegliBackup) {
  if (document.querySelector('.benvenuto')) return;
  const box = document.createElement('div');
  box.className = 'benvenuto';
  box.innerHTML = `
    <form class="benvenuto-carta" role="dialog" aria-modal="true" aria-labelledby="benvenuto-titolo">
      <h2 id="benvenuto-titolo">♞ Benvenuto!</h2>
      <p>Questa app trova gli errori nelle <b>tue</b> partite e ti allena su quelli.</p>
      <label for="benvenuto-nome">Come ti chiami su chess.com?</label>
      <input id="benvenuto-nome" autocomplete="off" autocapitalize="none" spellcheck="false" placeholder="nome utente" required>
      <p class="benvenuto-errore" role="alert"></p>
      <button type="submit" class="primario">Trova le mie partite</button>
      <button type="button" data-a="backup">⬆ Ho già un backup</button>
      <button type="button" data-a="dopo">Più tardi: voglio solo le aperture</button>
      <p class="benvenuto-nota">I tuoi progressi restano su questo dispositivo.</p>
    </form>`;
  const form = box.querySelector('form'), nome = box.querySelector('input'), err = box.querySelector('.benvenuto-errore');
  const vai = form.querySelector('[type="submit"]');
  // i tasti rapidi della pagina sotto non devono scattare mentre scrivi
  box.addEventListener('keydown', (e) => e.stopPropagation());
  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    const u = nome.value.trim().replace(/^@/, '');
    if (!u) return;
    err.textContent = '';
    vai.disabled = true;
    vai.textContent = 'Controllo…';
    try {
      const r = await fetch(`https://api.chess.com/pub/player/${encodeURIComponent(u.toLowerCase())}`);
      if (r.status === 404) throw new Error(`«${u}» non esiste su chess.com: controlla come è scritto.`);
      if (!r.ok) throw new Error('chess.com non risponde, riprova tra poco.');
      localStorage.setItem(CHIAVE_UTENTE, u);
      localStorage.setItem(FATTO, '1');
      sessionStorage.setItem('prima-analisi', '1');   // «I miei errori» fa partire subito l'analisi
      location.href = 'errori.html';
    } catch (x) {
      err.textContent = x instanceof TypeError ? 'Non riesco a collegarmi a chess.com: controlla internet.' : x.message;
      vai.disabled = false;
      vai.textContent = 'Trova le mie partite';
    }
  });
  form.querySelector('[data-a="backup"]').addEventListener('click', scegliBackup);
  form.querySelector('[data-a="dopo"]').addEventListener('click', () => { localStorage.setItem(FATTO, '1'); box.remove(); });
  document.body.append(box);
  nome.focus();
}

// Fino a dicembre 2026 chi apriva l'app riceveva le partite di chi l'ha fatta: una volta sola si chiede di chi sono.
export const serveSeiTu = () => pubblicata && !!localStorage.getItem(PRESI) && !!localStorage.getItem(CHIAVE_UTENTE) && !localStorage.getItem(FATTO);

// di chi sono le partite salvate (il nome più frequente): conta questo, non quello scritto nelle impostazioni
function padrone() {
  const conta = {};
  try {
    for (const s of JSON.parse(localStorage.getItem('scacchi-revisione-v1:partite')) || []) {
      const n = new RegExp(`\\[${s.colore === 'black' ? 'Black' : 'White'} "([^"]+)"`).exec(s.pgn)?.[1];
      if (n) conta[n] = (conta[n] || 0) + 1;
    }
  } catch { /* niente */ }
  return Object.entries(conta).sort((x, y) => y[1] - x[1])[0]?.[0];
}

export function apriSeiTu() {
  const box = document.createElement('div');
  box.className = 'benvenuto';
  box.innerHTML = `
    <div class="benvenuto-carta" role="dialog" aria-modal="true" aria-labelledby="seitu-titolo">
      <h2 id="seitu-titolo"></h2>
      <p>In questa app ci sono già le partite e gli errori di <b class="seitu-nome"></b>.</p>
      <button type="button" class="primario" data-a="no">No: pulisci tutto e metti le mie partite</button>
      <button type="button" data-a="si">Sì, sono io: lascia tutto così</button>
    </div>`;
  const nome = padrone() || localStorage.getItem(CHIAVE_UTENTE);
  box.querySelector('h2').textContent = `♞ Sei ${nome}?`;
  box.querySelector('.seitu-nome').textContent = nome;
  box.addEventListener('keydown', (e) => e.stopPropagation());
  box.querySelector('[data-a="no"]').addEventListener('click', ricominciaDaZero);
  box.querySelector('[data-a="si"]').addEventListener('click', () => { localStorage.setItem(FATTO, '1'); box.remove(); });
  document.body.append(box);
}

// Cancella tutto da questo dispositivo (restano aspetto e suoni) e torna alla schermata di benvenuto.
export async function ricominciaDaZero() {
  if (!confirm('Cancellare da questo dispositivo partite, errori e progressi?\nNon si può annullare: se ti servono, prima premi «Salva backup».')) return;
  for (const k of Object.keys(localStorage)) {
    if ((k.startsWith('scacchi-') && !k.startsWith('scacchi-stile')) || k.startsWith('copia-') || k === FATTO || k === PRESI) localStorage.removeItem(k);
  }
  sessionStorage.clear();
  try { await caches.delete('chesscom-mesi'); await caches.delete('pulizia-tolti'); } catch { /* niente copia */ }
  location.href = 'index.html';
}
