// Repertorio: Sistema Londra — tu giochi il Bianco.
// 1.d4 e 2.Bf4: un sistema più che un'apertura. Quasi sempre la stessa struttura:
// pedoni in d4, e3, c3; alfiere in f4, cavallo in f3, cavallo in d2, alfiere in d3, arrocco.
// "mosse" = la linea in notazione standard (serve al programma, non viene mostrata).
// "peso"  = quanto spesso il Nero sceglie quella risposta (più alto = più comune).
// "note"  = spiegazione mostrata dopo la TUA mossa (chiave = mossa in notazione, es. "2.Bf4").
//
// "parte" = sezione dell'elenco: P1 = le linee normali, P2 = trappole.
//
// Regola: in ogni posizione il Bianco ha UNA sola mossa giusta.
// Controllo: npm run verifica

const P1 = 'Sistema Londra · le linee';
const P2 = 'Trappole · il Nero sbaglia e tu lo punisci';

export default {
  id: 'londra',
  nome: 'Sistema Londra',
  colore: 'white',
  linee: [
  // ───────────── Il Nero gioca il pedone in d5 ─────────────
  {
    parte: P1, gruppo: 'Pedone in d5', nome: 'Struttura classica · alfiere nero in d6', peso: 7,
    mosse: '1.d4 d5 2.Bf4 Nf6 3.e3 e6 4.Nf3 c5 5.c3 Nc6 6.Nbd2 Bd6 7.Bg3 O-O 8.Bd3 b6 9.Ne5',
    note: {
      '1.d4': 'Il pedone della donna avanti di due: occupa il centro e libera l\'alfiere in c1.',
      '2.Bf4': 'Il Sistema Londra: l\'alfiere esce in f4 PRIMA del pedone in e3, così non resta chiuso dentro.',
      '3.e3': 'Il pedone in e3 protegge il pedone in d4 e apre la strada all\'altro alfiere.',
      '4.Nf3': 'Il cavallo in f3 si sviluppa e controlla la casa e5.',
      '5.c3': 'Il pedone in c3 protegge il pedone in d4: la struttura del Londra è una piramide di pedoni.',
      '6.Nbd2': 'Il cavallo in d2 si sviluppa senza bloccare il pedone in c3 e controlla la casa e4.',
      '7.Bg3': 'L\'alfiere si sposta in g3: così se il Nero cambia gli alfieri ti riprende un pedone e si apre la colonna h per la torre.',
      '8.Bd3': 'L\'alfiere in d3 punta verso l\'arrocco nero, sulla casa h7.',
      '9.Ne5': 'Il cavallo salta in e5: un avamposto forte al centro, pronto ad attaccare.',
    },
  },
  {
    parte: P1, gruppo: 'Pedone in d5', nome: 'La donna nera attacca il pedone in b2', peso: 5,
    mosse: '1.d4 d5 2.Bf4 Nf6 3.e3 c5 4.c3 Nc6 5.Nd2 Qb6 6.Qb3 c4 7.Qc2',
    note: {
      '4.c3': 'Il pedone in c3 protegge il pedone in d4 attaccato dal pedone in c5.',
      '5.Nd2': 'Il cavallo in d2 prima di quello in f3: così la donna può andare in b3 se il Nero attacca il pedone in b2.',
      '6.Qb3': 'La donna in b3 protegge il pedone in b2 e offre il cambio delle donne.',
      '7.Qc2': 'La donna torna in c2: da qui controlla la casa e4.',
    },
  },
  {
    parte: P1, gruppo: 'Pedone in d5', nome: 'L\'alfiere nero in f5', peso: 4,
    mosse: '1.d4 d5 2.Bf4 Nf6 3.e3 Bf5 4.Bd3 Bxd3 5.Qxd3 e6 6.Nf3 Bd6 7.Bxd6 Qxd6 8.Nbd2 O-O 9.O-O',
    note: {
      '4.Bd3': 'L\'alfiere in d3 sfida l\'alfiere nero in f5: offri il cambio.',
      '5.Qxd3': 'Riprendi con la donna: si è sviluppata e controlla la casa e4.',
      '6.Nf3': 'Il cavallo in f3 si sviluppa e controlla la casa e5.',
      '7.Bxd6': 'Cambi gli alfieri: posizione semplice e pari.',
      '8.Nbd2': 'Il cavallo in d2 controlla la casa e4 e prepara il pedone in e4.',
      '9.O-O': 'Arrocchi: il re è al sicuro e tutti i pezzi sono sviluppati.',
    },
  },
  {
    parte: P1, gruppo: 'Pedone in d5', nome: 'Pedone in e6 alla seconda mossa', peso: 3,
    mosse: '1.d4 d5 2.Bf4 e6 3.e3 Nf6 4.Nf3 Bd6 5.Bg3 O-O 6.Bd3 c5 7.c3 Nc6 8.Nbd2',
    note: {
      '3.e3': 'Il pedone in e3 protegge il pedone in d4 e libera l\'alfiere di case chiare.',
      '5.Bg3': 'L\'alfiere si sposta in g3: se il Nero lo cambia, la colonna h si apre per la tua torre.',
      '6.Bd3': 'L\'alfiere in d3 punta sulla casa h7, vicino al re nero.',
      '7.c3': 'Il pedone in c3 protegge il pedone in d4 attaccato dal pedone in c5.',
      '8.Nbd2': 'Il cavallo in d2 completa la struttura del Londra.',
    },
  },
  {
    parte: P1, gruppo: 'Pedone in d5', nome: 'Pedone in c5 alla seconda mossa', peso: 2,
    mosse: '1.d4 d5 2.Bf4 c5 3.e3 Nc6 4.c3 Qb6 5.Qb3 c4 6.Qc2',
    note: {
      '3.e3': 'Il pedone in e3 protegge il pedone in d4 e libera l\'alfiere di case chiare.',
      '4.c3': 'Il pedone in c3 protegge il pedone in d4.',
      '5.Qb3': 'La donna in b3 protegge il pedone in b2.',
      '6.Qc2': 'La donna torna in c2 e controlla la casa e4.',
    },
  },
  {
    parte: P1, gruppo: 'Pedone in d5', nome: 'Fianchetto · pedone in g6', peso: 2,
    mosse: '1.d4 d5 2.Bf4 Nf6 3.e3 g6 4.Nf3 Bg7 5.Be2 O-O 6.O-O c5 7.c3',
    note: {
      '4.Nf3': 'Il cavallo in f3 si sviluppa.',
      '5.Be2': 'L\'alfiere in e2: sviluppo tranquillo e solido.',
      '6.O-O': 'Arrocchi: il re è al sicuro.',
      '7.c3': 'Il pedone in c3 protegge il pedone in d4 e chiude la diagonale dell\'alfiere in g7.',
    },
  },

  // ───────────── Il Nero gioca il cavallo in f6 ─────────────
  {
    parte: P1, gruppo: 'Cavallo in f6', nome: 'Fianchetto · difesa est-indiana', peso: 4,
    mosse: '1.d4 Nf6 2.Bf4 g6 3.e3 Bg7 4.Nf3 O-O 5.Be2 d6 6.h3',
    note: {
      '2.Bf4': 'Il Londra si gioca anche contro il cavallo in f6: alfiere in f4 subito.',
      '3.e3': 'Il pedone in e3 protegge il pedone in d4.',
      '4.Nf3': 'Il cavallo in f3 si sviluppa.',
      '5.Be2': 'L\'alfiere in e2: sviluppo tranquillo.',
      '6.h3': 'Il pedone in h3 dà una casa di ritirata all\'alfiere in h2, se il Nero lo attacca con un cavallo o un pedone.',
    },
  },
  {
    parte: P1, gruppo: 'Cavallo in f6', nome: 'Pedone in e6, poi pedone in c5', peso: 3,
    mosse: '1.d4 Nf6 2.Bf4 e6 3.e3 c5 4.c3 Nc6 5.Nd2 d5 6.Ngf3 Bd6 7.Bg3 O-O 8.Bd3',
    note: {
      '3.e3': 'Il pedone in e3 protegge il pedone in d4.',
      '4.c3': 'Il pedone in c3 protegge il pedone in d4.',
      '5.Nd2': 'Il cavallo in d2 prima di quello in f3: pronto per la donna in b3 se il Nero attacca il pedone in b2.',
      '6.Ngf3': 'Il secondo cavallo va in f3: struttura del Londra completa.',
      '7.Bg3': 'L\'alfiere si sposta in g3: se il Nero lo cambia, si apre la colonna h.',
      '8.Bd3': 'L\'alfiere in d3 punta sulla casa h7, vicino al re nero.',
    },
  },
  {
    parte: P1, gruppo: 'Cavallo in f6', nome: 'Pedone in c5 e donna in b6', peso: 2,
    mosse: '1.d4 Nf6 2.Bf4 c5 3.e3 Qb6 4.Nc3 Qxb2 5.Nb5',
    note: {
      '3.e3': 'Il pedone in e3 protegge il pedone in d4.',
      '4.Nc3': 'Il cavallo in c3 sviluppa e prepara la trappola: se la donna prende il pedone in b2, il cavallo salta in b5.',
      '5.Nb5': 'Il cavallo in b5 minaccia di saltare in c7, con forchetta al re e alla torre.',
    },
  },

  // ───────────── Altre risposte del Nero ─────────────
  {
    parte: P1, gruppo: 'Altre risposte', nome: 'Cavallo in c6 e cavallo in h5', peso: 3,
    mosse: '1.d4 d5 2.Bf4 Nc6 3.e3 Nf6 4.Nf3 Nh5 5.Bg3 Nxg3 6.hxg3',
    note: {
      '3.e3': 'Il pedone in e3 protegge il pedone in d4 e libera l\'alfiere di case chiare.',
      '4.Nf3': 'Il cavallo in f3 si sviluppa e controlla la casa e5.',
      '5.Bg3': 'Il cavallo in h5 attacca l\'alfiere: si sposta in g3.',
      '6.hxg3': 'Riprendi verso il centro: la colonna h si apre per la tua torre.',
    },
  },
  {
    parte: P1, gruppo: 'Altre risposte', nome: 'Cavallo in c6, poi cavallo in b4', peso: 2,
    mosse: '1.d4 d5 2.Bf4 Nc6 3.e3 Nb4 4.a3 Nc6 5.Nf3',
    note: {
      '3.e3': 'Il pedone in e3 protegge il pedone in d4 e libera l\'alfiere di case chiare.',
      '4.a3': 'Il cavallo in b4 minaccia di saltare in c2 (forchetta al re e alla torre): il pedone in a3 lo caccia via.',
      '5.Nf3': 'Il cavallo in f3 si sviluppa: il Nero ha perso due tempi col cavallo.',
    },
  },
  {
    parte: P1, gruppo: 'Altre risposte', nome: 'Difesa Olandese · pedone in f5', peso: 2,
    mosse: '1.d4 f5 2.Bf4 Nf6 3.e3 e6 4.Nf3 Be7 5.h3 O-O 6.Bd3',
    note: {
      '2.Bf4': 'Anche contro il pedone in f5 giochi il Londra: alfiere in f4.',
      '3.e3': 'Il pedone in e3 protegge il pedone in d4.',
      '4.Nf3': 'Il cavallo in f3 si sviluppa e controlla le case e5 e g5.',
      '5.h3': 'Il pedone in h3 toglie la casa g4 al cavallo nero e dà una ritirata all\'alfiere.',
      '6.Bd3': 'L\'alfiere in d3 attacca il pedone in f5: è il punto debole dell\'Olandese.',
    },
  },
  {
    parte: P1, gruppo: 'Altre risposte', nome: 'Pedone in d6', peso: 2,
    mosse: '1.d4 d6 2.Bf4 Nf6 3.e3 g6 4.Nf3 Bg7 5.Be2 O-O 6.h3',
    note: {
      '2.Bf4': 'Alfiere in f4 come sempre: il Londra è lo stesso contro tutto.',
      '3.e3': 'Il pedone in e3 protegge il pedone in d4.',
      '4.Nf3': 'Il cavallo in f3 si sviluppa.',
      '5.Be2': 'L\'alfiere in e2: sviluppo tranquillo, poi arrocco.',
      '6.h3': 'Il pedone in h3 dà una casa di ritirata all\'alfiere in h2.',
    },
  },
  {
    parte: P1, gruppo: 'Altre risposte', nome: 'Pedone in g6 subito', peso: 2,
    mosse: '1.d4 g6 2.Bf4 Bg7 3.e3 d6 4.Nf3 Nf6 5.Be2 O-O 6.h3',
    note: {
      '2.Bf4': 'Alfiere in f4 come sempre.',
      '3.e3': 'Il pedone in e3 protegge il pedone in d4 dall\'alfiere in g7.',
      '4.Nf3': 'Il cavallo in f3 si sviluppa.',
      '5.Be2': 'L\'alfiere in e2: sviluppo tranquillo, poi arrocco.',
      '6.h3': 'Il pedone in h3 dà una casa di ritirata all\'alfiere in h2.',
    },
  },
  {
    parte: P1, gruppo: 'Altre risposte', nome: 'Pedone in c5 subito', peso: 2,
    mosse: '1.d4 c5 2.d5 Nf6 3.Nc3 d6 4.e4 g6 5.Nf3 Bg7 6.Be2 O-O 7.O-O',
    note: {
      '2.d5': 'Contro il pedone in c5 il Londra non funziona bene: avanzi il pedone in d5 e prendi spazio.',
      '3.Nc3': 'Il cavallo in c3 protegge il pedone in d5 e prepara il pedone in e4.',
      '4.e4': 'Il pedone in e4 completa il centro: hai molto spazio.',
      '5.Nf3': 'Il cavallo in f3 si sviluppa.',
      '6.Be2': 'L\'alfiere in e2 prepara l\'arrocco.',
      '7.O-O': 'Arrocchi: re al sicuro e centro forte.',
    },
  },

  // ═════════════ Trappole: il Nero sbaglia e tu lo punisci ═════════════
  {
    parte: P2, gruppo: 'Trappole', nome: 'Scacco matto in c8 · l\'alfiere nero in f5', peso: 3,
    mosse: '1.d4 d5 2.Bf4 Nf6 3.e3 c5 4.c3 Qb6 5.Qb3 c4 6.Qc2 Bf5 7.Qxf5 Qxb2 8.Qc8#',
    note: {
      '4.c3': 'Il pedone in c3 sostiene il pedone in d4.',
      '5.Qb3': 'La donna nera attacca il pedone in b2: la donna in b3 lo difende e propone il cambio.',
      '6.Qc2': 'Il pedone ti ha cacciato: la donna va in c2, dove difende ancora il pedone in b2.',
      '7.Qxf5': 'L\'alfiere nero attacca la tua donna, ma non lo difende nessuno: prendilo! Il Nero conta di rifarsi sul pedone in b2.',
      '8.Qc8#': 'La donna nera ha lasciato la sua casa: donna in c8, scacco matto.',
    },
  },
  {
    parte: P2, gruppo: 'Trappole', nome: 'L\'alfiere nero in f5 con i cavalli fuori', peso: 3,
    mosse: '1.d4 d5 2.Bf4 Nf6 3.e3 c5 4.c3 Nc6 5.Nd2 Qb6 6.Qb3 c4 7.Qc2 Bf5 8.Qxf5 Qxb2 9.Qb1',
    note: {
      '8.Qxf5': 'Stessa idea: l\'alfiere in f5 non è difeso, prendilo.',
      '9.Qb1': 'La donna torna in b1 e difende la torre. Qui il matto in c8 non c\'è (il cavallo nero copre), ma hai un alfiere in più per due pedoni.',
    },
  },
  {
    parte: P2, gruppo: 'Trappole', nome: 'Il Nero cambia in d4 e la donna prende in b2', peso: 2,
    mosse: '1.d4 d5 2.Bf4 c5 3.e3 cxd4 4.exd4 Qb6 5.Nc3 Qxb2 6.Nxd5 Kd8 7.Rb1 Qxa2 8.Nc7',
    note: {
      '4.exd4': 'Riprendi con il pedone: tieni il pedone al centro e apri la strada all\'alfiere.',
      '5.Nc3': 'Lasci il pedone in b2 apposta: il cavallo in c3 attacca il pedone in d5.',
      '6.Nxd5': 'La donna nera ha abboccato. Il cavallo prende in d5 e minaccia la forchetta in c7 (scacco al re e attacco alla torre).',
      '7.Rb1': 'La torre in b1 caccia la donna.',
      '8.Nc7': 'Il cavallo in c7, difeso dall\'alfiere in f4, attacca la torre in a8 che non può scappare.',
    },
  },
  {
    parte: P2, gruppo: 'Trappole', nome: 'La donna prende in b2, poi cavallo in a6', peso: 2,
    mosse: '1.d4 Nf6 2.Bf4 c5 3.e3 Qb6 4.Nc3 Qxb2 5.Nb5 Na6 6.a3',
    note: {
      '6.a3': 'Il cavallo nero ha parato la forchetta in c7, ma la donna è quasi chiusa. Il pedone in a3 le toglie la casa b4: poi alfiere in c4 e torre in b1, e la donna non ha più case.',
    },
  },
  {
    parte: P2, gruppo: 'Trappole', nome: 'Gambetto Englund · pedone in e5 alla prima mossa', peso: 3,
    mosse: '1.d4 e5 2.dxe5 Nc6 3.Nf3 Qe7 4.Bf4 Qb4+ 5.Bd2 Qxb2 6.Nc3 Bb4 7.Rb1 Qa3 8.Nd5',
    note: {
      '2.dxe5': 'Il Nero regala un pedone: prendilo.',
      '3.Nf3': 'Il cavallo in f3 difende il pedone in e5.',
      '4.Bf4': 'L\'alfiere in f4 difende ancora il pedone. Ora arriva la trappola del Nero.',
      '5.Bd2': 'Para lo scacco con l\'alfiere in d2 e lascia pure il pedone in b2.',
      '6.Nc3': 'ATTENTO: il cavallo in c3, NON l\'alfiere in c3. Con l\'alfiere in c3 il Nero inchioda con l\'alfiere in b4 e poi ti dà matto in c1.',
      '7.Rb1': 'La torre in b1 caccia la donna.',
      '8.Nd5': 'Il cavallo in d5 attacca l\'alfiere in b4 e minaccia la forchetta in c7: il Nero perde materiale.',
    },
  },
  {
    parte: P2, gruppo: 'Trappole', nome: 'Fianchetto · il Nero spinge il pedone in e5 troppo presto', peso: 2,
    mosse: '1.d4 Nf6 2.Bf4 g6 3.e3 Bg7 4.Nf3 O-O 5.Be2 d6 6.h3 e5 7.dxe5 dxe5 8.Qxd8 Rxd8 9.Bxe5',
    note: {
      '7.dxe5': 'Il pedone in e5 è difeso solo dal pedone in d6: prendilo.',
      '8.Qxd8': 'Cambia le donne: la torre nera deve riprendere e lascia solo il pedone in e5.',
      '9.Bxe5': 'L\'alfiere prende il pedone: un pedone in più, senza rischi.',
    },
  },
  {
    parte: P2, gruppo: 'Trappole', nome: 'Sacrificio in h7 · donna in h5 e cavallo in e4', peso: 1,
    mosse: '1.d4 d5 2.Bf4 Nf6 3.e3 e6 4.Nf3 c5 5.c3 Nc6 6.Nbd2 Bd6 7.Bg3 O-O 8.Bd3 Qe7 9.Ne5 Nd7 10.Nxd7 Bxd7 11.Bxd6 Qxd6 12.dxc5 Qxc5 13.Bxh7+ Kxh7 14.Qh5+ Kg8 15.Ne4 Qb5 16.Ng5',
    note: {
      '9.Ne5': 'Il cavallo in e5, come nella linea principale.',
      '10.Nxd7': 'Il Nero vuole cambiare il tuo cavallo: cambialo tu. Così toglie il suo cavallo dalla difesa del re.',
      '11.Bxd6': 'Cambia anche gli alfieri.',
      '12.dxc5': 'Prendi in c5: la donna nera riprende e si allontana dal suo re.',
      '13.Bxh7+': 'Il re nero non ha più difensori: l\'alfiere prende in h7 con scacco!',
      '14.Qh5+': 'La donna arriva in h5 con scacco.',
      '15.Ne4': 'Il colpo chiave: il cavallo in e4 attacca la donna nera e va verso g5, dove minaccia il matto in h7.',
      '16.Ng5': 'Il cavallo in g5 minaccia il matto in h7: il Nero deve dare via tanto materiale per evitarlo.',
    },
  },
  ],
};
