// Repertorio: Apertura Ponziani — tu giochi il Bianco.
// 1.e4 e5 2.Nf3 Nc6 3.c3: il pedone in c3 prepara il pedone in d4 per prendere il centro.
// "mosse" = la linea in notazione standard (serve al programma, non viene mostrata).
// "peso"  = quanto spesso il Nero sceglie quella risposta (più alto = più comune).
// "note"  = spiegazione mostrata dopo la TUA mossa (chiave = mossa in notazione, es. "3.c3").
//
// "parte" = sezione dell'elenco: P1 = le linee normali, P2 = trappole.
//
// Regola: in ogni posizione il Bianco ha UNA sola mossa giusta.
// Controllo: npm run verifica

const P1 = 'Apertura Ponziani · dopo il pedone in c3';
const P2 = 'Trappole · il Nero sbaglia e tu lo punisci';

export default {
  id: 'ponziani',
  nome: 'Apertura Ponziani',
  colore: 'white',
  linee: [
  // ───────────── Il Nero attacca il pedone in e4 con il cavallo in f6 ─────────────
  {
    parte: P1, gruppo: 'Cavallo in f6 (la risposta più comune)', nome: 'Il cavallo prende in e4, poi cavallo in e7', peso: 5,
    mosse: '1.e4 e5 2.Nf3 Nc6 3.c3 Nf6 4.d4 Nxe4 5.d5 Ne7 6.Nxe5 Ng6 7.Nxg6 hxg6 8.Qe2 Qe7 9.Be3',
    note: {
      '1.e4': 'Il pedone del re avanti di due: occupa il centro e libera l\'alfiere e la donna.',
      '2.Nf3': 'Il cavallo in f3 si sviluppa e attacca il pedone nero in e5.',
      '3.c3': 'La Ponziani: il pedone in c3 prepara il pedone in d4 per avere due pedoni al centro.',
      '4.d4': 'Ecco il piano: pedone in d4, attacchi il pedone in e5 e prendi il centro.',
      '5.d5': 'Il pedone in d5 caccia il cavallo nero da c6 guadagnando tempo.',
      '6.Nxe5': 'Riprendi il pedone: hai recuperato il materiale.',
      '7.Nxg6': 'Prendi il cavallo in g6: il Nero deve riprendere col pedone e intanto il suo cavallo in e4 è ancora in aria.',
      '8.Qe2': 'La donna in e2 attacca il cavallo in e4 e controlla la colonna del re.',
      '9.Be3': 'Sviluppi l\'alfiere in e3 e ti prepari ad arroccare: posizione comoda per il Bianco.',
    },
  },
  {
    parte: P1, gruppo: 'Cavallo in f6 (la risposta più comune)', nome: 'Il cavallo prende in e4, poi cavallo torna in b8', peso: 3,
    mosse: '1.e4 e5 2.Nf3 Nc6 3.c3 Nf6 4.d4 Nxe4 5.d5 Nb8 6.Bd3 Nc5 7.Nxe5 Nxd3+ 8.Nxd3',
    note: {
      '6.Bd3': 'L\'alfiere in d3 attacca il cavallo nero in e4.',
      '7.Nxe5': 'Prendi il pedone in e5: il centro è tuo.',
      '8.Nxd3': 'Riprendi con il cavallo: sei sviluppato meglio del Nero.',
    },
  },
  {
    parte: P1, gruppo: 'Cavallo in f6 (la risposta più comune)', nome: 'Il cavallo prende in e4, poi alfiere in c5 (linea tagliente)', peso: 3,
    mosse: '1.e4 e5 2.Nf3 Nc6 3.c3 Nf6 4.d4 Nxe4 5.d5 Bc5 6.dxc6 Bxf2+ 7.Ke2 bxc6 8.Qa4 f5 9.Nbd2',
    note: {
      '6.dxc6': 'Prendi il cavallo: sei in vantaggio di un pezzo, il Nero cerca l\'attacco.',
      '7.Ke2': 'Il re va in e2: è l\'unica casa buona, e minacci di prendere l\'alfiere in f2.',
      '8.Qa4': 'La donna in a4 attacca il cavallo in e4 e i pedoni neri sul lato di donna.',
      '9.Nbd2': 'Il cavallo in d2 sfida il cavallo nero in e4. Gioca con calma: hai un pezzo in più.',
    },
  },
  {
    parte: P1, gruppo: 'Cavallo in f6 (la risposta più comune)', nome: 'Il pedone prende in d4, poi cavallo in d5', peso: 3,
    mosse: '1.e4 e5 2.Nf3 Nc6 3.c3 Nf6 4.d4 exd4 5.e5 Nd5 6.Qb3 Nb6 7.cxd4',
    note: {
      '5.e5': 'Il pedone in e5 caccia il cavallo nero da f6.',
      '6.Qb3': 'La donna in b3 attacca il cavallo in d5 e il pedone in b7.',
      '7.cxd4': 'Riprendi il pedone: hai un bel centro con i pedoni in d4 ed e5.',
    },
  },
  {
    parte: P1, gruppo: 'Cavallo in f6 (la risposta più comune)', nome: 'Il pedone prende in d4, poi cavallo in e4', peso: 2,
    mosse: '1.e4 e5 2.Nf3 Nc6 3.c3 Nf6 4.d4 exd4 5.e5 Ne4 6.Qe2 f5 7.exf6 d5 8.Nbd2 Qxf6 9.Nxe4 dxe4 10.Qxe4+ Be7 11.Bb5',
    note: {
      '9.Nxe4': 'Prendi il cavallo in e4: cambi un pezzo e il pedone nero che riprende resta debole.',
      '6.Qe2': 'La donna in e2 attacca il cavallo in e4.',
      '7.exf6': 'Prendi il pedone "al varco" (presa en passant).',
      '8.Nbd2': 'Non prendere il pedone in g7 (sarebbe un errore grave): sviluppa il cavallo in d2 e attacca il cavallo in e4.',
      '10.Qxe4+': 'Riprendi il pedone dando scacco.',
      '11.Bb5': 'L\'alfiere in b5 inchioda il cavallo in c6: poi arrocchi e sei a posto.',
    },
  },

  // ───────────── Il Nero contrattacca al centro con il pedone in d5 ─────────────
  {
    parte: P1, gruppo: 'Pedone in d5', nome: 'Pedone in f6', peso: 3,
    mosse: '1.e4 e5 2.Nf3 Nc6 3.c3 d5 4.Qa4 f6 5.Bb5 Nge7 6.exd5 Qxd5 7.d4',
    note: {
      '4.Qa4': 'La donna in a4 inchioda il cavallo in c6: se si muove, il re nero resta esposto.',
      '5.Bb5': 'L\'alfiere in b5 aumenta la pressione sul cavallo in c6.',
      '6.exd5': 'Prendi il pedone al centro.',
      '7.d4': 'Il pedone in d4 apre il centro mentre il re nero è ancora in mezzo.',
    },
  },
  {
    parte: P1, gruppo: 'Pedone in d5', nome: 'Alfiere in d7', peso: 2,
    mosse: '1.e4 e5 2.Nf3 Nc6 3.c3 d5 4.Qa4 Bd7 5.exd5 Nd4 6.Qd1 Nxf3+ 7.Qxf3',
    note: {
      '5.exd5': 'Prendi il pedone: il cavallo in c6 è attaccato.',
      '6.Qd1': 'La donna torna in d1 per non farsi attaccare dal cavallo.',
      '7.Qxf3': 'Riprendi con la donna: hai un pedone in più.',
    },
  },

  // ───────────── Risposte tranquille ─────────────
  {
    parte: P1, gruppo: 'Risposte tranquille', nome: 'Pedone in d6', peso: 2,
    mosse: '1.e4 e5 2.Nf3 Nc6 3.c3 d6 4.d4 Nf6 5.Nbd2 Be7 6.Bd3 O-O 7.O-O',
    note: {
      '4.d4': 'Il Nero gioca chiuso: tu prendi comunque il centro con il pedone in d4, che il pedone in c3 protegge.',
      '5.Nbd2': 'Il cavallo in d2 difende il pedone in e4. (In c3 non può andare: c\'è il tuo pedone.)',
      '6.Bd3': 'L\'alfiere in d3 si sviluppa e protegge il pedone in e4.',
      '7.O-O': 'Arrocco corto: il re è al sicuro e la torre entra in gioco.',
    },
  },
  {
    parte: P1, gruppo: 'Risposte tranquille', nome: 'Alfiere in c5', peso: 2,
    mosse: '1.e4 e5 2.Nf3 Nc6 3.c3 Bc5 4.d4 exd4 5.cxd4 Bb4+ 6.Bd2 Bxd2+ 7.Nbxd2 d5 8.exd5',
    note: {
      '4.d4': 'Il pedone in d4 attacca il pedone in e5 e anche l\'alfiere in c5 perde la sua diagonale.',
      '5.cxd4': 'Riprendi con il pedone: ora hai due pedoni al centro.',
      '6.Bd2': 'Pari lo scacco mettendo l\'alfiere in d2.',
      '7.Nbxd2': 'Riprendi con il cavallo, che così si sviluppa.',
      '8.exd5': 'Prendi il pedone al centro.',
    },
  },

  // ═════════════ Trappole: il Nero sbaglia e tu lo punisci ═════════════
  {
    parte: P2, gruppo: 'Trappole', nome: 'Il cavallo prende in e4, poi pedone in d6', peso: 3,
    mosse: '1.e4 e5 2.Nf3 Nc6 3.c3 Nf6 4.d4 Nxe4 5.d5 Ne7 6.Nxe5 d6 7.Bb5+ Bd7 8.Bxd7+ Qxd7 9.Nxd7',
    note: {
      '7.Bb5+': 'Il Nero attacca il tuo cavallo con il pedone in d6, ma tu dai scacco con l\'alfiere in b5: il cavallo in e5 controlla la casa d7, dove il Nero deve parare.',
      '8.Bxd7+': 'Cambia gli alfieri con scacco: ora deve riprendere la donna.',
      '9.Nxd7': 'Il cavallo prende la donna. Partita vinta.',
    },
  },
  {
    parte: P2, gruppo: 'Trappole', nome: 'Il cavallo in e4 resta inchiodato', peso: 2,
    mosse: '1.e4 e5 2.Nf3 Nc6 3.c3 Nf6 4.d4 Nxe4 5.d5 Ne7 6.Nxe5 Ng6 7.Nxg6 hxg6 8.Qe2 f5 9.f3',
    note: {
      '8.Qe2': 'La donna in e2 inchioda il cavallo in e4: dietro c\'è il re nero.',
      '9.f3': 'Il Nero ha difeso il cavallo con il pedone invece di togliere l\'inchiodatura. Il pedone in f3 lo attacca: non può muoversi, è tuo.',
    },
  },
  {
    parte: P2, gruppo: 'Trappole', nome: 'Il pedone prende in d4, poi il cavallo scappa in c5', peso: 2,
    mosse: '1.e4 e5 2.Nf3 Nc6 3.c3 Nf6 4.d4 exd4 5.e5 Ne4 6.Qe2 Nc5 7.cxd4 Ne6 8.d5',
    note: {
      '6.Qe2': 'La donna in e2 attacca il cavallo in e4.',
      '7.cxd4': 'Riprendi il pedone e attacchi di nuovo il cavallo: deve muoversi ancora.',
      '8.d5': 'Il pedone in d5 attacca due cavalli insieme (in c6 e in e6): uno dei due è tuo.',
    },
  },
  {
    parte: P2, gruppo: 'Trappole', nome: 'Alfiere in c5 · il cavallo nero resta chiuso in a5', peso: 2,
    mosse: '1.e4 e5 2.Nf3 Nc6 3.c3 Bc5 4.d4 exd4 5.cxd4 Bb6 6.d5 Na5 7.Bd3 d6 8.b4',
    note: {
      '6.d5': 'L\'alfiere si è ritirato in b6 invece di dare scacco: il pedone in d5 caccia subito il cavallo.',
      '7.Bd3': 'L\'alfiere in d3 toglie al cavallo la casa c4: non ha più uscite.',
      '8.b4': 'Il pedone in b4 attacca il cavallo, che non può scappare: è tuo.',
    },
  },
  {
    parte: P2, gruppo: 'Trappole', nome: 'Alfiere in c5 che si ritira subito in b6', peso: 1,
    mosse: '1.e4 e5 2.Nf3 Nc6 3.c3 Bc5 4.d4 Bb6 5.d5 Nce7 6.Nxe5',
    note: {
      '5.d5': 'Il Nero non ha preso in d4. Il pedone in d5 caccia il cavallo, che era l\'unico difensore del pedone in e5.',
      '6.Nxe5': 'Il cavallo prende il pedone in e5: un pedone in più e centro tutto tuo.',
    },
  },
  {
    parte: P2, gruppo: 'Trappole', nome: 'Pedone in d5 · il Nero prende in e4 e para con l\'alfiere', peso: 1,
    mosse: '1.e4 e5 2.Nf3 Nc6 3.c3 d5 4.Qa4 dxe4 5.Nxe5 Bd7 6.Nxd7 Qxd7 7.Qxe4+',
    note: {
      '5.Nxe5': 'Il cavallo prende in e5: il cavallo nero in c6 è inchiodato dalla tua donna e non può riprendere.',
      '6.Nxd7': 'Cambia il cavallo con l\'alfiere.',
      '7.Qxe4+': 'La donna prende il pedone in e4 con scacco: un pedone in più.',
    },
  },
  {
    parte: P2, gruppo: 'Trappole', nome: 'Donna in f6 · il cavallo prende in e5', peso: 1,
    mosse: '1.e4 e5 2.Nf3 Nc6 3.c3 Qf6 4.d4 exd4 5.e5 Nxe5 6.Qe2 d6 7.cxd4',
    note: {
      '4.d4': 'Pedone in d4, come sempre: prendi il centro.',
      '5.e5': 'Il pedone in e5 attacca la donna nera. Sembra regalato, ma è un\'esca.',
      '6.Qe2': 'Il cavallo ha abboccato. La donna in e2 lo inchioda: dietro c\'è il re nero.',
      '7.cxd4': 'Il pedone in d4 attacca il cavallo inchiodato: non può muoversi, è tuo.',
    },
  },
],
};
