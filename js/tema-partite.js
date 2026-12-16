// Cerca un tema (forchette di cavallo, inchiodature) in tutte le partite analizzate.
// Rileggere una partita costa (15 ms sul PC, di più sul telefono): il risultato resta in una copia e
// si leggono solo le partite nuove. La chiave non deve cominciare con "scacchi-": non fa parte dei progressi.
import { leggiPgn } from './giudizi.js';
import { wp } from './errori-dati.js';

// trova(fen, uci) → { da, casa, vera, presa, … } oppure null; possibili(fen) → tutte quelle della posizione;
// allena(f) → vale la pena allenarla?; lettere = primo carattere degli id [tua, finta tua, finta sua]
export function creaLettore({ chiave, trova, possibili, allena = () => true, lettere }) {
  let lette = null;
  const copia = () => { if (!lette) { try { lette = JSON.parse(localStorage.getItem(chiave)) || {}; } catch { lette = {}; } } return lette; };

  // { c: [tue fatte, tue sfuggite, sue fatte, sue sfuggite], p: posizioni da allenare }
  function leggiPartita(s, conFinte) {
    const out = { c: [0, 0, 0, 0], p: [] };
    let p;
    try { p = leggiPgn(s.pgn); } catch { return out; }
    if (s.val?.length !== p.mosse.length + 1) return out;
    const io = s.colore[0];
    let finteTue = !conFinte, finteSue = !conFinte;
    p.mosse.forEach((m, i) => {
      const v = s.val[i], dopo = s.val[i + 1], mia = m.colore === io, giocata = m.from + m.to + (m.promotion || '');
      const persa = wp(v, m.colore) - wp(dopo, m.colore);
      const f1 = persa < 5 && trova(m.prima, giocata), fatta = !!f1?.vera;
      const f2 = !fatta && trova(m.prima, v.migliore), sfuggita = !!f2?.vera;
      if (fatta || sfuggita) out.c[(mia ? 0 : 2) + (fatta ? 0 : 1)]++;
      if (!mia) return;
      const base = { colore: io, titolo: s.titolo, data: s.data, valPrima: v, numero: `${Math.floor(i / 2) + 1}` };
      const prima = p.mosse[i - 1], ult = prima ? [prima.from, prima.to] : null;
      if (fatta || sfuggita) {
        if (allena(fatta ? f1 : f2)) out.p.push({ ...base, id: `${lettere[0]}|${s.id}|${i}`, gruppo: 'punisci', fen: m.prima, ult, migliore: fatta ? giocata : v.migliore });
        return;
      }
      const mio = wp(v, io);
      if (i < 6 || v.matto != null || dopo.matto != null || mio < 15 || mio > 90) return;
      if (!finteTue) {
        const f = possibili(m.prima);
        if (f.length && !f.some((y) => y.vera)) {
          finteTue = true;
          out.p.push({ ...base, id: `${lettere[1]}|${s.id}|${i}`, gruppo: 'niente', fen: m.prima, ult, migliore: v.migliore, finta: f[0].da + f[0].casa });
          return;
        }
      }
      if (!finteSue && persa < 5) {   // mossa tua buona: l'avversario sembra avere il tema, ma non funziona
        const f = possibili(m.dopo);
        if (f.length && !f.some((y) => y.vera)) {
          finteSue = true;
          out.p.push({ ...base, id: `${lettere[2]}|${s.id}|${i}`, gruppo: 'sicura', fen: m.prima, mia: giocata, risposta: dopo.migliore, finta: f[0].da + f[0].casa });
        }
      }
    });
    return out;
  }

  // Legge fino a "quante" partite nuove; restituisce quante ne mancano ancora.
  function leggiPartite(partite, quante) {
    const c = copia();
    let nuove = 0, mancano = 0;
    partite.forEach((s, i) => {
      if (c[s.id]) return;
      if (nuove >= quante) { mancano++; return; }
      c[s.id] = leggiPartita(s, i < 60);
      nuove++;
    });
    return mancano;
  }
  function salvaLette() {
    try { localStorage.setItem(chiave, JSON.stringify(copia())); } catch { /* niente spazio: si rifà la prossima volta */ }
  }
  // { partite, conta, pos } di quelle già lette
  function lette_(partite) {
    const c = copia(), conta = [0, 0, 0, 0], pos = [];
    let n = 0;
    for (const s of partite) {
      const r = c[s.id];
      if (!r) continue;
      n++;
      r.c.forEach((x, i) => { conta[i] += x; });
      pos.push(...r.p);
    }
    return { partite: n, conta, pos };
  }

  return { leggiPartite, salvaLette, lette: lette_ };
}

// I tuoi errori dopo i quali la risposta migliore dell'avversario era proprio il tema.
export function subite(trova, esercizi) {
  const out = [];
  for (const e of Object.values(esercizi)) {
    const f = trova(e.fenDopo, e.valDopo?.migliore);
    if (f?.vera) out.push({ e, f });
  }
  return out;
}

// la voce più frequente di un elenco
export function piuFrequente(voci) {
  const conta = new Map();
  for (const v of voci) conta.set(v, (conta.get(v) || 0) + 1);
  return [...conta].sort((a, b) => b[1] - a[1])[0]?.[0] || '';
}
