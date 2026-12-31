// «Togli errori vecchi»: toglie partite ed errori più vecchi di una data, dal menu ⚙.
// Aperture, puzzle, Sfida e allenamenti non si toccano. Quello che si toglie resta da parte su questo
// dispositivo (fuori dai progressi), così si può rimettere com'era.
const PARTITE = 'scacchi-revisione-v1:partite', REPERTORIO = 'scacchi-revisione-v1:repertorio';
const ERRORI = 'scacchi-errori-v1:esercizi', STATO = 'scacchi-errori-v1:stato', TEMI = 'scacchi-errori-v1:temi2';
const GUARDATE = 'scacchi-errori-v1:guardate', PUNISCI = 'scacchi-punisci-v1:dati';
const DA = 'scacchi-errori-v1:tieniDa';   // "2026.12.21": l'analisi salta le partite di prima (js/auto-analisi.js)
export const DA_PARTE = 'pulizia-tolti';  // nome della Cache con le cose tolte
const POSTO = './tolti.json';

const leggi = (k, d) => { try { return JSON.parse(localStorage.getItem(k)) ?? d; } catch { return d; } };
const metti = (k, v) => localStorage.setItem(k, JSON.stringify(v));
const partitaDi = (id) => id.slice(0, id.lastIndexOf('|'));
const quante = (n, una, tante) => `${n} ${n === 1 ? una : tante}`;
const vecchia = (x, da) => !!x.data && x.data < da;   // senza data: resta

function conta(da) {
  const p = leggi(PARTITE, []), e = Object.values(leggi(ERRORI, {}));
  const vp = p.filter((x) => vecchia(x, da)).length, ve = e.filter((x) => vecchia(x, da)).length;
  return { vp, ve, rp: p.length - vp, re: e.length - ve };
}

async function daParte() {
  try { return await (await (await caches.open(DA_PARTE)).match(POSTO))?.json() ?? null; } catch { return null; }
}

async function togli(da) {
  const vecchio = await daParte();
  const partite = leggi(PARTITE, []), errori = leggi(ERRORI, {});
  const via = new Set([...partite, ...Object.values(errori).map((e) => ({ id: e.partita, data: e.data }))].filter((x) => vecchia(x, da)).map((x) => x.id));
  // divide un oggetto { idPartita|mossa: … } in [resta, tolto]
  const dividi = (o, di = partitaDi) => { const r = [{}, {}]; for (const [k, v] of Object.entries(o)) r[+via.has(di(k))][k] = v; return r; };
  const [e1, e2] = dividi(errori), [s1, s2] = dividi(leggi(STATO, {})), [t1, t2] = dividi(leggi(TEMI, {}));
  const [r1, r2] = dividi(leggi(REPERTORIO, {}), (k) => k);
  const pun = leggi(PUNISCI, null), [p1, p2] = dividi(pun?.ripassi || {});
  const unisci = (nome, x) => ({ ...vecchio?.[nome], ...x });
  // prima si mette da parte, poi si toglie: se la copia non riesce non cambia niente
  const tolti = {
    da: vecchio ? vecchio.da : localStorage.getItem(DA),
    partite: [...partite.filter((x) => via.has(x.id)), ...(vecchio?.partite || []).filter((x) => !via.has(x.id))],
    errori: unisci('errori', e2), stato: unisci('stato', s2), temi: unisci('temi', t2), repertorio: unisci('repertorio', r2), ripassi: unisci('ripassi', p2),
  };
  await (await caches.open(DA_PARTE)).put(POSTO, new Response(JSON.stringify(tolti), { headers: { 'Content-Type': 'application/json' } }));
  if ((await daParte())?.partite?.length !== tolti.partite.length) throw new Error('copia');
  metti(PARTITE, partite.filter((x) => !via.has(x.id)));
  metti(ERRORI, e1); metti(STATO, s1); metti(TEMI, t1); metti(REPERTORIO, r1);
  if (pun) metti(PUNISCI, { ...pun, ripassi: p1 });
  metti(GUARDATE, [...new Set([...leggi(GUARDATE, []), ...via])]);   // se riapri una partita vecchia, i suoi errori non tornano
  if (da > (localStorage.getItem(DA) || '')) localStorage.setItem(DA, da);
}

async function rimetti() {
  const t = await daParte();
  if (!t) return;
  const chiavi = [PARTITE, ERRORI, STATO, TEMI, REPERTORIO, PUNISCI, DA], prima = chiavi.map((k) => [k, localStorage.getItem(k)]);
  try {
    const ora = leggi(PARTITE, []), ci = new Set(ora.map((x) => x.id));
    // quello che hai fatto nel frattempo vince su quello messo da parte
    metti(PARTITE, [...ora, ...t.partite.filter((x) => !ci.has(x.id))].sort((a, b) => (b.data || '').localeCompare(a.data || '')));
    metti(ERRORI, { ...t.errori, ...leggi(ERRORI, {}) });
    metti(STATO, { ...t.stato, ...leggi(STATO, {}) });
    metti(TEMI, { ...t.temi, ...leggi(TEMI, {}) });
    metti(REPERTORIO, { ...t.repertorio, ...leggi(REPERTORIO, {}) });
    const pun = leggi(PUNISCI, null);
    if (pun) metti(PUNISCI, { ...pun, ripassi: { ...t.ripassi, ...pun.ripassi } });
    if (t.da) localStorage.setItem(DA, t.da); else localStorage.removeItem(DA);
  } catch (e) {
    for (const [k] of prima) localStorage.removeItem(k);
    for (const [k, v] of prima) if (v != null) localStorage.setItem(k, v);
    throw e;
  }
  await caches.delete(DA_PARTE);
}

const giorniFa = (n) => { const d = new Date(); d.setDate(d.getDate() - n); return d.toLocaleDateString('sv'); };   // 2026-12-21

export async function apriPulizia() {
  if (document.querySelector('.benvenuto')) return;
  const tolti = await daParte();
  const box = document.createElement('div');
  box.className = 'benvenuto pulizia';
  box.innerHTML = `
    <form class="benvenuto-carta" role="dialog" aria-modal="true" aria-labelledby="pulizia-titolo">
      <h2 id="pulizia-titolo">Togli errori vecchi</h2>
      <p>Da quando vuoi tenere partite ed errori?</p>
      <div class="pulizia-scelte">
        <button type="button" data-g="7">Ultima settimana</button>
        <button type="button" data-g="30">Ultimo mese</button>
      </div>
      <label for="pulizia-data">Oppure dal giorno</label>
      <input id="pulizia-data" type="date" required>
      <p class="pulizia-conto" role="status"></p>
      <p class="benvenuto-errore" role="alert"></p>
      <button type="submit" class="primario">Togli</button>
      ${tolti ? '<button type="button" data-a="rimetti"></button>' : ''}
      <button type="button" data-a="chiudi">Annulla</button>
      <p class="benvenuto-nota">Aperture, puzzle, Sfida e allenamenti non cambiano. Se cambi idea, da qui puoi rimettere tutto.</p>
    </form>`;
  const form = box.querySelector('form'), data = box.querySelector('input'), conto = box.querySelector('.pulizia-conto');
  const err = box.querySelector('.benvenuto-errore'), vai = form.querySelector('[type="submit"]');
  data.max = giorniFa(0);
  const scrivi = () => {
    for (const b of form.querySelectorAll('[data-g]')) b.setAttribute('aria-pressed', data.value === giorniFa(+b.dataset.g));
    if (!data.value) { conto.textContent = ''; vai.disabled = true; return; }
    const c = conta(data.value.replaceAll('-', '.')), niente = !c.vp && !c.ve;
    conto.innerHTML = niente ? 'Non c\'è niente di più vecchio.' : `Tolgo <b>${quante(c.vp, 'partita', 'partite')}</b> e <b>${quante(c.ve, 'errore', 'errori')}</b>.<br>Restano ${quante(c.rp, 'partita', 'partite')} e ${quante(c.re, 'errore', 'errori')}.`;
    vai.disabled = niente;
  };
  const esegui = async (b, testo, cosa) => {
    const prima = b.textContent;
    b.disabled = true; b.textContent = testo; err.textContent = '';
    try { await cosa(); } catch {
      err.textContent = 'Non ci sono riuscito: non ho cambiato niente.';
      b.disabled = false; b.textContent = prima;
      return;
    }
    sessionStorage.clear();   // gli allenamenti lasciati a metà usano le posizioni di prima
    location.href = location.pathname;
  };
  const chiudi = () => box.remove();
  // i tasti rapidi della pagina sotto non devono scattare
  box.addEventListener('keydown', (e) => { e.stopPropagation(); if (e.key === 'Escape') chiudi(); });
  box.addEventListener('click', (e) => { if (e.target === box) chiudi(); });
  for (const b of form.querySelectorAll('[data-g]')) b.addEventListener('click', () => { data.value = giorniFa(+b.dataset.g); scrivi(); });
  data.addEventListener('input', scrivi);
  form.addEventListener('submit', (e) => { e.preventDefault(); if (data.value) esegui(vai, 'Tolgo…', () => togli(data.value.replaceAll('-', '.'))); });
  form.querySelector('[data-a="chiudi"]').addEventListener('click', chiudi);
  const r = form.querySelector('[data-a="rimetti"]');
  if (r) {
    r.textContent = `Rimetti quello che avevi tolto (${quante(Object.keys(tolti.errori).length, 'errore', 'errori')})`;
    r.addEventListener('click', () => esegui(r, 'Rimetto…', rimetti));
  }
  data.value = giorniFa(30);
  scrivi();
  document.body.append(box);
  form.querySelector('[data-g="30"]').focus();
}
