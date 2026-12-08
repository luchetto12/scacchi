// Finali di pedoni per la pagina Allenamento.
// Le regole con re e pedone contro re usano la tabella esatta di js/kpk.js: ogni volta esce una
// posizione nuova e ogni mossa è giudicata con certezza (vince / è patta), senza aspettare Stockfish.
// Il pedone è sempre del Bianco: per vincere giochi col Bianco, per pattare col Nero.
// tipo: 'quiz' (rispondi sì/no) · 'gioca' (giochi contro la tabella) · 'fisso' (posizione fissa contro Stockfish)
// idea = la regola, mostrata prima · spiega = mostrata quando ci riesci · perche = mostrata quando sbagli
import { valore, mosse, esiste, casa } from './kpk.js';
const { col, riga, dist, nome, numero } = casa;

const a64 = () => Math.floor(Math.random() * 64);
// cerca una posizione a caso che rispetti la prova; muove = 'w', 'b' oppure null (a caso)
function cerca(muove, prova) {
  for (let i = 0; i < 400000; i++) {
    const x = { bianco: muove ? muove === 'w' : Math.random() < 0.5, wk: a64(), bk: a64(), p: 8 + Math.floor(Math.random() * 48) };
    if (esiste(x) && prova(x)) return x;
  }
  return null;
}
// la posizione dopo una mossa della tabella (null se il pedone è stato preso o è diventato donna)
export function dopo(x, m) {
  if (m.promuove || m.prende) return null;
  const da = numero(m.da), a = numero(m.a);
  if (!x.bianco) return { bianco: true, wk: x.wk, bk: a, p: x.p };
  return { bianco: false, wk: x.wk === da ? a : x.wk, bk: x.bk, p: x.p === da ? a : x.p };
}
const promo = (x) => 56 + col(x.p);
const passi = (x) => 7 - riga(x.p);                     // mosse che servono al pedone per fare donna
const reLontano = (x) => dist(x.wk, x.p) >= 3 && dist(x.wk, promo(x)) >= 3 && !(col(x.wk) === col(x.p) && riga(x.wk) > riga(x.p));
// il quadrato del pedone, disegnato dal lato dove sta il re nero
export function quadrato(x) {
  const n = passi(x), c = col(x.p);
  let verso = Math.sign(col(x.bk) - c) || (c + n <= 7 ? 1 : -1);
  if (c + verso * n < 0 || c + verso * n > 7) { if (c - verso * n >= 0 && c - verso * n <= 7 && col(x.bk) === c) verso = -verso; }
  const out = [];
  for (let r = riga(x.p); r <= 7; r++) for (let k = 0; k <= n; k++) { const f = c + verso * k; if (f >= 0 && f <= 7) out.push(nome(r * 8 + f)); }
  return out;
}
export const nelQuadrato = (x, s = x.bk) => dist(s, promo(x)) <= passi(x);
// le «case chiave»: se il re bianco ne occupa una, il pedone passa
export function caseChiave(x) {
  const c = col(x.p), r = riga(x.p), righe = r <= 3 ? [r + 2] : [r + 1, r + 2].filter((y) => y <= 7);
  const out = [];
  for (const y of righe) for (const f of [c - 1, c, c + 1]) if (f >= 0 && f <= 7) out.push(nome(y * 8 + f));
  return out;
}
const conta = (x) => { const ms = mosse(x); return { tutte: ms, vincenti: ms.filter((m) => m.vince), patte: ms.filter((m) => !m.vince) }; };
const centrale = (x) => col(x.p) >= 1 && col(x.p) <= 6;

export const FINALI = [
  {
    id: 'quadrato', tipo: 'quiz', icona: '❓', nome: 'Quadrato: il pedone arriva?', io: 'w', soglia: 6,
    idea: 'Il re bianco è lontano: il pedone corre da solo. Disegna con gli occhi un quadrato dal pedone fino alla casa dove diventa donna. Se il re nero è dentro (o ci entra con la sua mossa) lo prende; se resta fuori, il pedone arriva.',
    genera() {
      return cerca(null, (x) => {
        if (riga(x.p) < 2 || riga(x.p) > 5 || !reLontano(x)) return false;
        const d = dist(x.bk, promo(x)), n = passi(x);
        if (d < n - 1 || d > n + 2 || riga(x.bk) < riga(x.p) - 1) return false;
        const arriva = d > n + (x.bianco ? 0 : 1);
        return (valore(x) > 0) === arriva;      // deve valere proprio la regola, senza aiuti del re bianco
      });
    },
    aiuti: (x) => ({ case: quadrato(x) }),
  },
  {
    id: 'quadrato-fermalo', tipo: 'gioca', icona: '🤝', nome: 'Quadrato: ferma il pedone', io: 'b', scopo: 'patta', soglia: 3,
    idea: 'Stessa regola, ma difendi tu. Devi entrare nel quadrato del pedone (le case colorate) e restarci: muovi il re in diagonale verso la casa dove il pedone diventerebbe donna.',
    spiega: 'Sei rimasto nel quadrato e hai preso il pedone.',
    perche: 'Con questa mossa il tuo re resta fuori dal quadrato: il pedone corre e diventa donna.',
    genera() {
      return cerca('b', (x) => {
        if (riga(x.p) < 2 || riga(x.p) > 4 || !reLontano(x) || valore(x) > 0 || dist(x.bk, x.p) < 3) return false;
        const k = conta(x);
        return k.tutte.length >= 4 && k.patte.length <= 2;
      });
    },
    aiuti: (x) => ({ case: quadrato(x) }),
  },
  {
    id: 'case-chiave', tipo: 'gioca', icona: '🏆', nome: 'Prima il re, poi il pedone', io: 'w', scopo: 'vinci', soglia: 3,
    idea: 'Non spingere subito il pedone! Porta prima il re DAVANTI al pedone, su una delle case con il cerchio verde (le «case chiave»): quando il tuo re è lì, il pedone passa sempre.',
    spiega: 'Il re è andato avanti per primo e ha fatto strada al pedone.',
    perche: 'Così il re nero arriva davanti al tuo pedone e non lo fai più passare. Prima va avanti il re.',
    genera() {
      return cerca('w', (x) => {
        if (!centrale(x) || riga(x.p) > 3 || riga(x.wk) > riga(x.p) + 1 || dist(x.wk, x.p) > 2) return false;
        if (riga(x.bk) < riga(x.p) + 2 || Math.abs(col(x.bk) - col(x.p)) > 2 || valore(x) < 11) return false;
        const k = conta(x);
        return k.vincenti.length <= 2 && k.tutte.length >= 5 && k.vincenti.every((m) => m.da !== nome(x.p));
      });
    },
    aiuti: (x) => ({ cerchi: caseChiave(x) }),
  },
  {
    id: 'opposizione', tipo: 'gioca', icona: '🏆', nome: 'Opposizione: fatti strada', io: 'w', scopo: 'vinci', soglia: 3,
    idea: 'Il tuo re è già davanti al pedone, ma il re nero gli sbarra la strada. Quando i due re sono uno di fronte all’altro con una casa in mezzo, chi NON deve muovere comanda: l’altro è costretto a spostarsi. Qui c’è una sola mossa che vince: a volte è una mossa di re, a volte una mossa di pedone per «passare il turno».',
    spiega: 'Hai preso l’opposizione: il re nero ha dovuto farsi da parte e il tuo re è passato.',
    perche: 'Così l’opposizione la prende il re nero: resta davanti al tuo re e non passi più.',
    genera() {
      return cerca('w', (x) => {
        if (!centrale(x) || riga(x.p) > 4 || riga(x.wk) <= riga(x.p) || Math.abs(col(x.wk) - col(x.p)) > 1) return false;
        if (dist(x.wk, x.bk) !== 2 || riga(x.bk) <= riga(x.wk) || valore(x) < 9) return false;
        const k = conta(x);
        return k.vincenti.length === 1 && k.tutte.length >= 5;
      });
    },
    aiuti: (x) => ({ cerchi: caseChiave(x) }),
  },
  {
    id: 'sesta', tipo: 'gioca', icona: '🏆', nome: 'Re in sesta davanti al pedone', io: 'w', scopo: 'vinci', soglia: 3,
    idea: 'Quando il tuo re è sulla sesta riga davanti al suo pedone, vinci sempre. Sposta il re di lato per costringere l’altro re a lasciare la casa di promozione, poi spingi il pedone.',
    spiega: 'Re in sesta davanti al pedone: si vince sempre, chiunque muova.',
    perche: 'Attento allo stallo e a non lasciare al re nero la casa davanti al pedone.',
    genera() {
      return cerca('w', (x) => centrale(x) && riga(x.p) === 4 && riga(x.wk) === 5 && Math.abs(col(x.wk) - col(x.p)) <= 1
        && riga(x.bk) === 7 && Math.abs(col(x.bk) - col(x.p)) <= 1 && valore(x) > 0 && conta(x).vincenti.length <= 3);
    },
    aiuti: () => ({}),
  },
  {
    id: 'difesa', tipo: 'gioca', icona: '🤝', nome: 'Difesa: resta davanti al pedone', io: 'b', scopo: 'patta', soglia: 3,
    idea: 'Hai solo il re: per pattare resta davanti al pedone. Quando il re bianco avanza, mettiti esattamente di fronte a lui (opposizione). Se devi arretrare, torna DRITTO indietro sulla colonna del pedone, mai di lato.',
    spiega: 'Sei rimasto davanti al pedone tenendo l’opposizione: il Bianco non passa.',
    perche: 'Così il re bianco prende l’opposizione e ti caccia dalla casa davanti al pedone.',
    genera() {
      return cerca('b', (x) => {
        if (!centrale(x) || riga(x.p) < 2 || riga(x.p) > 5 || riga(x.bk) <= riga(x.p) || Math.abs(col(x.bk) - col(x.p)) > 1) return false;
        if (dist(x.wk, x.p) > 2 || riga(x.wk) < riga(x.p) || valore(x) > 0) return false;
        const k = conta(x);
        return k.patte.length === 1 && k.tutte.length >= 3 && !k.patte[0].prende;
      });
    },
    aiuti: () => ({}),
  },
  {
    id: 'bordo', tipo: 'gioca', icona: '🤝', nome: 'Pedone sul bordo: è patta', io: 'b', scopo: 'patta', soglia: 3,
    idea: 'Il pedone sulla colonna del bordo è il più debole. Ti basta arrivare nell’angolo dove diventerebbe donna: da lì nessuno ti sposta, finisce in stallo. E se il re bianco sta davanti al suo pedone, chiudilo sul bordo restandogli accanto.',
    spiega: 'Pedone sul bordo con il tuo re vicino all’angolo: patta sicura.',
    perche: 'Così il re bianco ti tiene lontano dall’angolo e il pedone diventa donna.',
    genera() {
      return cerca('b', (x) => {
        if ((col(x.p) !== 0 && col(x.p) !== 7) || riga(x.p) < 1 || riga(x.p) > 5 || valore(x) > 0) return false;
        if (dist(x.wk, x.p) > 2 || dist(x.bk, promo(x)) > 4 || dist(x.bk, promo(x)) < 2) return false;
        const k = conta(x);
        return k.patte.length <= 2 && k.tutte.length >= 4 && !k.patte.some((m) => m.prende);
      });
    },
    aiuti: (x) => ({ cerchi: [nome(promo(x))] }),
  },
  {
    id: 'sfondamento', tipo: 'fisso', icona: '🏆', nome: 'Sfondamento: tre pedoni contro tre', io: 'w', scopo: 'vinci',
    fen: '8/ppp5/8/PPP5/8/8/5k2/7K w - - 0 1',
    idea: 'I re sono lontani: decide chi fa passare un pedone. Spingi quello in mezzo: comunque lo prendano, spingi l\'altro vicino e uno dei tuoi passa.',
    spiega: 'Sacrificando due pedoni ne fai passare uno: il pedone in mezzo prima, poi quello accanto.',
  },
  {
    id: 'passato-lontano', tipo: 'fisso', icona: '🏆', nome: 'Pedone passato lontano', io: 'w', scopo: 'vinci',
    fen: '8/5ppp/8/3k4/P7/3K4/5PPP/8 w - - 0 1',
    idea: 'Il tuo pedone lontano fa da esca: il re nero deve andare a prenderlo. Intanto il tuo re va dall\'altra parte a mangiare i suoi pedoni.',
    spiega: 'Il pedone passato lontano mette il re nero davanti a una scelta: se lo insegue, il tuo re prende i pedoni dall\'altra parte; se resta, il pedone va a promozione.',
  },
];
