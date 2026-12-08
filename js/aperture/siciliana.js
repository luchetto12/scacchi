// Repertorio: Difesa Siciliana (Najdorf) — tu giochi il Nero.
// "mosse" = la linea in notazione standard (serve al programma, non viene mostrata).
// "peso"  = quanto spesso il Bianco sceglie quella linea (più alto = più comune).
// "note"  = spiegazione mostrata dopo la TUA mossa. La chiave è la mossa in notazione
//           (es. "5...a6"); il testo è scritto a parole.
//
// Regola: in ogni posizione il Nero ha UNA sola mossa giusta.
// Controllo: npm run verifica

export default {
  id: 'siciliana',
  nome: 'Difesa Siciliana (Najdorf)',
  colore: 'black',
  linee: [
  // ───────────── SICILIANA APERTA — NAJDORF ─────────────
  {
    gruppo: 'Siciliana aperta · Najdorf', nome: 'Attacco inglese · alfiere in e3 e pedone in f3', peso: 10,
    mosse: '1.e4 c5 2.Nf3 d6 3.d4 cxd4 4.Nxd4 Nf6 5.Nc3 a6 6.Be3 e5 7.Nb3 Be6 8.f3 Be7 9.Qd2 O-O 10.O-O-O Nbd7 11.g4 b5 12.g5 b4',
    note: {
      '8...Be7': 'Sviluppi l\'alfiere in e7: prepara l\'arrocco corto e protegge il cavallo in f6.',
      '10...Nbd7': 'Il cavallo in d7 protegge il pedone in e5 e libera la strada alla torre verso c8.',
      '1...c5': 'Questa è la Siciliana: lotti per il centro (la casa d4) senza copiare la mossa del Bianco. La posizione diventa sbilanciata e il Nero ha buone chance di vincere.',
      '2...d6': 'Il pedone in d6 prepara il cavallo in f6 e impedisce al Bianco di spingere il pedone in e5 per cacciarlo.',
      '3...cxd4': 'Cambi il pedone laterale (c) con un pedone centrale del Bianco: avrai più pedoni al centro.',
      '4...Nf6': 'Il cavallo attacca il pedone in e4 e obbliga il Bianco a difenderlo col cavallo in c3.',
      '5...a6': 'La Najdorf: il pedone in a6 controlla la casa b5 (niente cavallo o alfiere bianco in b5) e prepara il pedone in e5 o in b5.',
      '6...e5': 'Cacci il cavallo bianco dal centro e prendi spazio. La casa d5 si indebolisce, ma il gioco attivo compensa.',
      '7...Be6': 'L\'alfiere in e6 controlla d5, la casa più importante di questa posizione.',
      '9...O-O': 'Arrocchi corto. Il Bianco arroccherà lungo: chi attacca prima il re avversario vince.',
      '11...b5': 'Il tuo attacco parte subito sul lato di donna: pedoni avanti in b4 e a5.',
      '12...b4': 'Il pedone caccia il cavallo da c3 e apre la strada verso il re bianco.',
    },
  },
  {
    gruppo: 'Siciliana aperta · Najdorf', nome: 'Attacco inglese · donna in d2 prima del pedone in f3', peso: 4,
    mosse: '1.e4 c5 2.Nf3 d6 3.d4 cxd4 4.Nxd4 Nf6 5.Nc3 a6 6.Be3 e5 7.Nb3 Be6 8.Qd2 Be7 9.f3 O-O 10.O-O-O Nbd7',
    note: { '8...Be7': 'Stesso piano: sviluppi l\'alfiere in e7 e poi arrocchi corto. Si torna alla linea principale dell\'attacco inglese.' },
  },
  {
    gruppo: 'Siciliana aperta · Najdorf', nome: 'Alfiere in e3, il cavallo torna in f3', peso: 3,
    mosse: '1.e4 c5 2.Nf3 d6 3.d4 cxd4 4.Nxd4 Nf6 5.Nc3 a6 6.Be3 e5 7.Nf3 Be7 8.Bc4 O-O 9.O-O Be6',
    note: {
      '7...Be7': 'Alfiere in e7: sviluppo e preparazione dell\'arrocco.',
      '8...O-O': 'Arrocchi: il re è al sicuro prima che il Bianco attacchi.', '9...Be6': 'L\'alfiere in e6 sfida l\'alfiere bianco in c4 e controlla la casa d5.' },
  },
  {
    gruppo: 'Siciliana aperta · Najdorf', nome: 'Pedone in f3 (attacco inglese con un altro ordine)', peso: 3,
    mosse: '1.e4 c5 2.Nf3 d6 3.d4 cxd4 4.Nxd4 Nf6 5.Nc3 a6 6.f3 e5 7.Nb3 Be6 8.Be3 Be7 9.Qd2 O-O 10.O-O-O Nbd7',
    note: {
      '7...Be6': 'L\'alfiere in e6 controlla la casa d5, importante per il Bianco, e si sviluppa.', '6...e5': 'Rispondi come contro l\'alfiere in e3: si arriva alla stessa posizione dell\'attacco inglese.' },
  },
  {
    gruppo: 'Siciliana aperta · Najdorf', nome: 'Linea classica · alfiere in g5', peso: 7,
    mosse: '1.e4 c5 2.Nf3 d6 3.d4 cxd4 4.Nxd4 Nf6 5.Nc3 a6 6.Bg5 e6 7.f4 Be7 8.Qf3 Qc7 9.O-O-O Nbd7 10.g4 b5',
    note: {
      '9...Nbd7': 'Il cavallo in d7 protegge il cavallo in f6 (attaccato dall\'alfiere in g5) e prepara il pedone in b5.',
      '6...e6': 'Contro l\'alfiere in g5 metti il pedone in e6: se l\'alfiere prende il cavallo in f6, riprendi senza rovinare i pedoni.',
      '7...Be7': 'L\'alfiere in e7 protegge il cavallo inchiodato e prepara l\'arrocco.',
      '8...Qc7': 'La donna in c7 controlla la casa e5 e la colonna c.',
      '10...b5': 'Contrattacco immediato sul lato di donna con il pedone.',
    },
  },
  {
    gruppo: 'Siciliana aperta · Najdorf', nome: 'Classica · alfiere in e2', peso: 5,
    mosse: '1.e4 c5 2.Nf3 d6 3.d4 cxd4 4.Nxd4 Nf6 5.Nc3 a6 6.Be2 e5 7.Nb3 Be7 8.O-O O-O 9.Be3 Be6',
    note: {
      '7...Be7': 'Alfiere in e7: sviluppo e preparazione dell\'arrocco.',
      '8...O-O': 'Arrocchi: il re è al sicuro.',
      '9...Be6': 'L\'alfiere in e6 controlla la casa d5, la casa chiave di questa struttura.', '6...e5': 'Contro un Bianco tranquillo prendi spazio al centro con il pedone in e5.' },
  },
  {
    gruppo: 'Siciliana aperta · Najdorf', nome: 'Classica · alfiere in e2, poi alfiere in e3', peso: 2,
    mosse: '1.e4 c5 2.Nf3 d6 3.d4 cxd4 4.Nxd4 Nf6 5.Nc3 a6 6.Be2 e5 7.Nb3 Be7 8.Be3 Be6 9.O-O O-O',
    note: {
      '8...Be6': 'L\'alfiere in e6 controlla la casa d5 e si sviluppa.',
      '9...O-O': 'Arrocchi: tutti i pezzi minori sono fuori e il re è al sicuro.',
    },
  },
  {
    gruppo: 'Siciliana aperta · Najdorf', nome: 'Attacco Fischer · alfiere in c4', peso: 4,
    mosse: '1.e4 c5 2.Nf3 d6 3.d4 cxd4 4.Nxd4 Nf6 5.Nc3 a6 6.Bc4 e6 7.Bb3 b5 8.O-O Be7 9.Qf3 Qc7',
    note: {
      '8...Be7': 'Alfiere in e7: sviluppo e preparazione dell\'arrocco.',
      '6...e6': 'Il pedone in e6 chiude la strada all\'alfiere bianco, che mirava al tuo pedone in f7.',
      '7...b5': 'Guadagni spazio e minacci di spingere ancora il pedone in b4 contro il cavallo.',
      '9...Qc7': 'La donna in c7 si sviluppa e difende la torre in a8 da trucchi con il pedone in e5.',
    },
  },
  {
    gruppo: 'Siciliana aperta · Najdorf', nome: 'Attacco Adams · pedone in h3', peso: 3,
    mosse: '1.e4 c5 2.Nf3 d6 3.d4 cxd4 4.Nxd4 Nf6 5.Nc3 a6 6.h3 e5 7.Nde2 h5 8.g3 Be6',
    note: {
      '6...e5': 'Il pedone in e5 caccia il cavallo dal centro e controlla le case d4 e f4.',
      '8...Be6': 'L\'alfiere in e6 si sviluppa e controlla la casa d5.', '7...h5': 'Il pedone in h5 ferma il Bianco, che voleva spingere il pedone in g4.' },
  },
  {
    gruppo: 'Siciliana aperta · Najdorf', nome: 'Fianchetto · pedone in g3', peso: 2,
    mosse: '1.e4 c5 2.Nf3 d6 3.d4 cxd4 4.Nxd4 Nf6 5.Nc3 a6 6.g3 e5 7.Nde2 Be7 8.Bg2 O-O',
    note: {
      '6...e5': 'Il pedone in e5 caccia il cavallo dal centro.',
      '7...Be7': 'Alfiere in e7: sviluppo e preparazione dell\'arrocco.',
      '8...O-O': 'Arrocchi: il re è al sicuro.',
    },
  },
  {
    gruppo: 'Siciliana aperta · Najdorf', nome: 'Attacco Amsterdam · pedone in f4', peso: 2,
    mosse: '1.e4 c5 2.Nf3 d6 3.d4 cxd4 4.Nxd4 Nf6 5.Nc3 a6 6.f4 e5 7.Nf3 Nbd7 8.a4 Be7 9.Bd3 O-O',
    note: {
      '6...e5': 'Il pedone in e5 attacca il cavallo in d4 e sfida il pedone in f4.',
      '8...Be7': 'Alfiere in e7: sviluppo e preparazione dell\'arrocco.',
      '9...O-O': 'Arrocchi: il re è al sicuro.', '7...Nbd7': 'Il cavallo in d7 difende il pedone in e5 e mantiene la tensione al centro.' },
  },

  // ───────────── SICILIANA APERTA — ALTRE MOSSE DEL BIANCO ─────────────
  {
    gruppo: 'Siciliana aperta · altre mosse del Bianco', nome: 'Variante ungherese · la donna riprende in d4', peso: 2,
    mosse: '1.e4 c5 2.Nf3 d6 3.d4 cxd4 4.Qxd4 Nc6 5.Bb5 Bd7 6.Bxc6 Bxc6 7.Nc3 Nf6 8.Bg5 e6 9.O-O-O Be7',
    note: {
      '5...Bd7': 'L\'alfiere in d7 para l\'inchiodatura: ora il cavallo in c6 è protetto.',
      '6...Bxc6': 'Riprendi con l\'alfiere: dalla casa c6 punta sul pedone in e4.',
      '7...Nf6': 'Il cavallo in f6 si sviluppa e attacca il pedone in e4.',
      '8...e6': 'Il pedone in e6 apre la strada all\'alfiere in e7.',
      '9...Be7': 'L\'alfiere in e7 toglie l\'inchiodatura del cavallo in f6 e prepara l\'arrocco.', '4...Nc6': 'Il cavallo in c6 si sviluppa attaccando la donna bianca: guadagni tempo.' },
  },
  {
    gruppo: 'Siciliana aperta · altre mosse del Bianco', nome: 'Attacco di Mosca · alfiere in b5 con scacco, poi arrocco', peso: 5,
    mosse: '1.e4 c5 2.Nf3 d6 3.Bb5+ Bd7 4.Bxd7+ Qxd7 5.O-O Nc6 6.c3 Nf6 7.d4 cxd4 8.cxd4 d5 9.e5 Ne4',
    note: {
      '4...Qxd7': 'Riprendi con la donna: così il cavallo in b8 può andare in c6.',
      '5...Nc6': 'Il cavallo in c6 si sviluppa e controlla la casa d4.',
      '6...Nf6': 'Il cavallo in f6 si sviluppa e attacca il pedone in e4.',
      '7...cxd4': 'Cambi i pedoni: apri la colonna c per la tua torre.',
      '9...Ne4': 'Il cavallo salta in e4: è un avamposto forte al centro.',
      '3...Bd7': 'Pari lo scacco mettendo l\'alfiere in d7: così cambi un pezzo che altrimenti avrebbe poco spazio.',
      '8...d5': 'Colpo al centro: se il Bianco spinge il pedone in e5, il tuo cavallo salta in e4, una casa forte.',
    },
  },
  {
    gruppo: 'Siciliana aperta · altre mosse del Bianco', nome: 'Attacco di Mosca · torre in e1', peso: 2,
    mosse: '1.e4 c5 2.Nf3 d6 3.Bb5+ Bd7 4.Bxd7+ Qxd7 5.O-O Nc6 6.c3 Nf6 7.Re1 e6 8.d4 cxd4 9.cxd4 d5 10.e5 Ne4',
    note: {
      '7...e6': 'Il pedone in e6 prepara il pedone in d5 e l\'alfiere in e7.',
      '8...cxd4': 'Cambi i pedoni: apri la colonna c per la torre.',
      '9...d5': 'Il pedone in d5 attacca il pedone in e4 e prende spazio al centro.',
      '10...Ne4': 'Il cavallo salta in e4: avamposto forte al centro.',
    },
  },
  {
    gruppo: 'Siciliana aperta · altre mosse del Bianco', nome: 'Attacco di Mosca · pedone in c4 (struttura Maroczy)', peso: 3,
    mosse: '1.e4 c5 2.Nf3 d6 3.Bb5+ Bd7 4.Bxd7+ Qxd7 5.c4 Nc6 6.Nc3 Nf6 7.d4 cxd4 8.Nxd4 g6',
    note: {
      '5...Nc6': 'Il cavallo in c6 controlla la casa d4.',
      '6...Nf6': 'Il cavallo in f6 si sviluppa e attacca il pedone in e4.',
      '7...cxd4': 'Cambi i pedoni: apri la colonna c.', '8...g6': 'Contro i pedoni bianchi in c4 ed e4, il tuo alfiere in g7 sarà il pezzo migliore.' },
  },
  {
    gruppo: 'Siciliana aperta · altre mosse del Bianco', nome: 'Cavallo in c3 alla terza mossa', peso: 2,
    mosse: '1.e4 c5 2.Nf3 d6 3.Nc3 Nf6 4.d4 cxd4 5.Nxd4 a6',
    note: {
      '3...Nf6': 'Sviluppi il cavallo: aspetti il pedone in d4 per tornare nella Najdorf.',
      '4...cxd4': 'Cambi il tuo pedone laterale con il pedone centrale del Bianco: è l\'idea della Siciliana.',
    },
  },
  {
    gruppo: 'Siciliana aperta · altre mosse del Bianco', nome: 'Alfiere in c4 alla terza mossa', peso: 1,
    mosse: '1.e4 c5 2.Nf3 d6 3.Bc4 Nf6 4.d3 e6 5.O-O Be7',
    note: {
      '3...Nf6': 'Il cavallo in f6 attacca il pedone in e4.',
      '5...Be7': 'Alfiere in e7: prepari l\'arrocco corto.', '4...e6': 'Il pedone in e6 chiude la strada all\'alfiere bianco verso il tuo pedone in f7.' },
  },

  // ───────────── ALAPIN (pedone in c3) ─────────────
  {
    gruppo: 'Alapin · pedone in c3', nome: 'Linea principale · cavallo in f3', peso: 6,
    mosse: '1.e4 c5 2.c3 Nf6 3.e5 Nd5 4.d4 cxd4 5.Nf3 Nc6 6.cxd4 d6 7.Bc4 Nb6 8.Bb5 dxe5 9.Nxe5 Bd7',
    note: {
      '3...Nd5': 'Il cavallo va al centro in d5, dove non può essere cacciato da un pedone.',
      '4...cxd4': 'Cambi i pedoni: il Bianco non avrà il pedone in c3 dietro al pedone in d4.',
      '8...dxe5': 'Prendi il pedone in e5: elimini il pedone che dava spazio al Bianco.',
      '9...Bd7': 'L\'alfiere in d7 protegge il cavallo in c6 dall\'inchiodatura.',
      '2...Nf6': 'Il cavallo attacca subito il pedone in e4: il Bianco deve spingerlo in e5 e il tuo cavallo va in d5.',
      '5...Nc6': 'Ti sviluppi e fai pressione sul pedone in d4.',
      '6...d6': 'Il pedone in d6 attacca il pedone bianco in e5, la punta della sua catena.',
      '7...Nb6': 'Il cavallo va in b6 attaccando l\'alfiere bianco: guadagni tempo.',
    },
  },
  {
    gruppo: 'Alapin · pedone in c3', nome: 'Alfiere in c4', peso: 3,
    mosse: '1.e4 c5 2.c3 Nf6 3.e5 Nd5 4.d4 cxd4 5.Nf3 Nc6 6.Bc4 Nb6 7.Bb3 d5 8.exd6 Qxd6',
    note: {
      '6...Nb6': 'Il cavallo in b6 attacca l\'alfiere in c4.',
      '8...Qxd6': 'Riprendi il pedone con la donna: posizione aperta e sviluppo libero.', '7...d5': 'Il pedone in d5 libera il gioco al centro, approfittando che il pedone in d4 è attaccato.' },
  },
  {
    gruppo: 'Alapin · pedone in c3', nome: 'Il pedone riprende in d4', peso: 3,
    mosse: '1.e4 c5 2.c3 Nf6 3.e5 Nd5 4.d4 cxd4 5.cxd4 d6 6.Nf3 Nc6 7.Bc4 Nb6 8.Bb5 dxe5 9.Nxe5 Bd7',
    note: {
      '5...d6': 'Il pedone in d6 attacca il pedone in e5 per rompere il centro bianco.',
      '6...Nc6': 'Il cavallo in c6 aumenta la pressione su e5 e d4.',
    },
  },
  {
    gruppo: 'Alapin · pedone in c3', nome: 'La donna riprende in d4', peso: 2,
    mosse: '1.e4 c5 2.c3 Nf6 3.e5 Nd5 4.d4 cxd4 5.Qxd4 e6 6.Nf3 Nc6 7.Qe4 d6',
    note: {
      '5...e6': 'Il pedone in e6 protegge il cavallo in d5 e prepara l\'alfiere.',
      '6...Nc6': 'Il cavallo in c6 attacca la donna: guadagni tempo.',
      '7...d6': 'Il pedone in d6 attacca il pedone in e5.',
    },
  },
  {
    gruppo: 'Alapin · pedone in c3', nome: 'Cavallo in f3 senza pedone in d4', peso: 2,
    mosse: '1.e4 c5 2.c3 Nf6 3.e5 Nd5 4.Nf3 Nc6 5.Bc4 Nb6 6.Bb3 c4 7.Bc2 g6 8.Na3 d5 9.exd6 Qxd6 10.O-O Bg7',
    note: {
      '4...Nc6': 'Il cavallo in c6 si sviluppa e attacca il pedone in e5.',
      '5...Nb6': 'Il cavallo in b6 attacca l\'alfiere in c4.',
      '7...g6': 'Il pedone in g6 prepara l\'alfiere in g7, che punterà sul pedone in e5.',
      '9...Qxd6': 'Riprendi il pedone con la donna: sviluppo libero.', '6...c4': 'Il pedone in c4 caccia l\'alfiere e guadagna spazio; poi il pedone in g6 prepara l\'alfiere in g7.', '8...d5': 'Il pedone in d5 attacca il pedone in e5 e libera il gioco.', '10...Bg7': 'Alfiere in g7: punta sulla grande diagonale. Poi arrocchi.' },
  },

  // ───────────── CHIUSA / GRAND PRIX ─────────────
  {
    gruppo: 'Siciliana chiusa e Grand Prix', nome: 'Cavallo in c3, poi si torna alla Najdorf', peso: 3,
    mosse: '1.e4 c5 2.Nc3 d6 3.Nf3 Nf6 4.d4 cxd4 5.Nxd4 a6',
    note: { '2...d6': 'Resti flessibile: se il Bianco mette il cavallo in f3 e il pedone in d4, torni nella Najdorf.' },
  },
  {
    gruppo: 'Siciliana chiusa e Grand Prix', nome: 'Siciliana chiusa · alfiere in e3', peso: 3,
    mosse: '1.e4 c5 2.Nc3 d6 3.g3 Nc6 4.Bg2 g6 5.d3 Bg7 6.Be3 e5',
    note: {
      '3...Nc6': 'Il cavallo in c6 controlla la casa d4.',
      '5...Bg7': 'L\'alfiere in g7 punta sulla grande diagonale.',
      '6...e5': 'Il pedone in e5 toglie la casa d4 all\'alfiere e prende spazio.', '4...g6': 'Il Bianco ha messo l\'alfiere in g2: fai lo stesso con il tuo, pedone in g6 e alfiere in g7.' },
  },
  {
    gruppo: 'Siciliana chiusa e Grand Prix', nome: 'Siciliana chiusa · pedone in f4', peso: 2,
    mosse: '1.e4 c5 2.Nc3 d6 3.g3 Nc6 4.Bg2 g6 5.d3 Bg7 6.f4 e6 7.Nf3 Nge7 8.O-O O-O',
    note: {
      '6...e6': 'Il pedone in e6 prepara il cavallo in e7, che non verrà bloccato dal pedone in f4.',
      '8...O-O': 'Arrocchi: il re è al sicuro.', '7...Nge7': 'Il cavallo in e7 non blocca l\'alfiere in g7 e può andare poi in d4 o f5.' },
  },
  {
    gruppo: 'Siciliana chiusa e Grand Prix', nome: 'Grand Prix · alfiere in c4', peso: 3,
    mosse: '1.e4 c5 2.Nc3 d6 3.f4 Nc6 4.Nf3 g6 5.Bc4 Bg7 6.O-O e6 7.d3 Nge7',
    note: {
      '3...Nc6': 'Il cavallo in c6 controlla la casa d4.',
      '4...g6': 'Il pedone in g6 prepara l\'alfiere in g7.',
      '5...Bg7': 'L\'alfiere in g7 punta sulla grande diagonale.',
      '7...Nge7': 'Il cavallo in e7 si sviluppa: prepara il pedone in d5 e protegge f5.', '6...e6': 'Il pedone in e6 chiude la strada all\'alfiere bianco verso il tuo pedone in f7.' },
  },
  {
    gruppo: 'Siciliana chiusa e Grand Prix', nome: 'Grand Prix · alfiere in b5', peso: 2,
    mosse: '1.e4 c5 2.Nc3 d6 3.f4 Nc6 4.Nf3 g6 5.Bb5 Bd7 6.O-O Bg7 7.d3 a6',
    note: {
      '5...Bd7': 'L\'alfiere in d7 protegge il cavallo in c6.',
      '6...Bg7': 'L\'alfiere in g7 punta sulla grande diagonale.',
      '7...a6': 'Il pedone in a6 chiede all\'alfiere bianco cosa vuole fare.',
    },
  },
  {
    gruppo: 'Siciliana chiusa e Grand Prix', nome: 'Grand Prix con il pedone in f4 subito', peso: 2,
    mosse: '1.e4 c5 2.f4 d5 3.exd5 Nf6 4.Bb5+ Bd7 5.Bxd7+ Qxd7 6.c4 e6',
    note: {
      '4...Bd7': 'L\'alfiere in d7 para lo scacco.',
      '5...Qxd7': 'Riprendi con la donna: poi riprenderai il pedone in d5.',
      '6...e6': 'Il pedone in e6 attacca il pedone in d5: recuperi il pedone.',
      '2...d5': 'Gambetto Tal: colpisci subito al centro con il pedone in d5.',
      '3...Nf6': 'Non riprendi subito il pedone: il cavallo in f6 si sviluppa e il pedone in d5 cadrà comunque.',
    },
  },

  // ───────────── GAMBETTI E SISTEMI RARI ─────────────
  {
    gruppo: 'Gambetti e sistemi rari', nome: 'Gambetto Smith-Morra · il pedone riprende in d4', peso: 3,
    mosse: '1.e4 c5 2.d4 cxd4 3.c3 Nf6 4.e5 Nd5 5.cxd4 d6 6.Nf3 Nc6 7.Bc4 Nb6 8.Bb5 dxe5 9.Nxe5 Bd7',
    note: {
      '2...cxd4': 'Prendi il pedone: è l\'idea della Siciliana, un pedone laterale per uno centrale.',
      '4...Nd5': 'Il cavallo va in d5, al centro, dove nessun pedone lo può cacciare.',
      '3...Nf6': 'Non accetti il gambetto: con il cavallo in f6 arrivi a posizioni dell\'Alapin, che conosci già.',
    },
  },
  {
    gruppo: 'Gambetti e sistemi rari', nome: 'Gambetto Smith-Morra · cavallo in f3', peso: 2,
    mosse: '1.e4 c5 2.d4 cxd4 3.c3 Nf6 4.e5 Nd5 5.Nf3 Nc6 6.cxd4 d6',
  },
  {
    gruppo: 'Gambetti e sistemi rari', nome: 'Pedone in d4 subito, poi cavallo in f3', peso: 2,
    mosse: '1.e4 c5 2.d4 cxd4 3.Nf3 d6 4.Nxd4 Nf6 5.Nc3 a6',
    note: {
      '3...d6': 'Il pedone in d6 controlla la casa e5: si torna nella Najdorf.',
    },
  },
  {
    gruppo: 'Gambetti e sistemi rari', nome: 'Pedone in d4 subito, la donna riprende', peso: 1,
    mosse: '1.e4 c5 2.d4 cxd4 3.Qxd4 Nc6 4.Qe3 Nf6 5.Nc3 e6',
    note: {
      '3...Nc6': 'Il cavallo in c6 attacca la donna: guadagni tempo.',
      '4...Nf6': 'Il cavallo in f6 si sviluppa e attacca il pedone in e4.',
      '5...e6': 'Il pedone in e6 prepara l\'alfiere e il pedone in d5.',
    },
  },
  {
    gruppo: 'Gambetti e sistemi rari', nome: 'Gambetto dell\'ala · pedone in b4', peso: 1,
    mosse: '1.e4 c5 2.b4 cxb4 3.a3 d5 4.exd5 Qxd5',
    note: {
      '2...cxb4': 'Prendi il pedone: il gambetto non è pericoloso.',
      '4...Qxd5': 'Riprendi il pedone con la donna: sei un pedone avanti.', '3...d5': 'Restituisci subito il pedone e ottieni gioco libero al centro.' },
  },
  {
    gruppo: 'Gambetti e sistemi rari', nome: 'Pedone in b3', peso: 1,
    mosse: '1.e4 c5 2.b3 Nc6 3.Bb2 e5',
    note: {
      '2...Nc6': 'Il cavallo in c6 si sviluppa e controlla le case d4 ed e5.', '3...e5': 'Il pedone in e5 blocca la diagonale dell\'alfiere bianco in b2.' },
  },
  {
    gruppo: 'Gambetti e sistemi rari', nome: 'Attacco est-indiano · pedone in d3', peso: 1,
    mosse: '1.e4 c5 2.d3 Nc6 3.g3 g6 4.Bg2 Bg7',
    note: {
      '2...Nc6': 'Il cavallo in c6 si sviluppa e controlla la casa d4.',
      '3...g6': 'Il pedone in g6 prepara l\'alfiere in g7, come il Bianco.',
      '4...Bg7': 'L\'alfiere in g7 punta sulla grande diagonale.',
    },
  },
  {
    gruppo: 'Gambetti e sistemi rari', nome: 'Keres · cavallo in e2', peso: 1,
    mosse: '1.e4 c5 2.Ne2 d6 3.d4 cxd4 4.Nxd4 Nf6 5.Nc3 a6',
    note: {
      '2...d6': 'Il pedone in d6 prepara il cavallo in f6, come nella Najdorf.',
      '3...cxd4': 'Prendi il pedone in d4: un pedone laterale per uno centrale.',
    },
  },
],
};
