// Repertorio: Partita Italiana (Giuoco Pianissimo) — tu giochi il Bianco.
// 1.e4 e5 2.Nf3 Nc6 3.Bc4: l'apertura più consigliata per imparare le basi:
// pedoni al centro, pezzi sviluppati in fretta, arrocco presto, attenzione alla casa f7.
// Piano tipico: pedone in c3, pedone in d3, arrocco, torre in e1, pedone in h3, cavallo in d2.
// "mosse" = la linea in notazione standard (serve al programma, non viene mostrata).
// "peso"  = quanto spesso il Nero sceglie quella risposta (più alto = più comune).
// "note"  = spiegazione mostrata dopo la TUA mossa (chiave = mossa in notazione, es. "3.Bc4").
//
// "parte" = sezione dell'elenco: P1 = Italiana vera, P2 = il Nero la evita alla seconda
//           mossa, P3 = il Nero cambia strada alla prima mossa,
//           P4 = trappole (il Nero sbaglia e tu lo punisci).
//
// Regola: in ogni posizione il Bianco ha UNA sola mossa giusta.
// Controllo: npm run verifica

const P1 = 'Partita Italiana · dopo l\'alfiere in c4';
const P2 = 'Il Nero evita l\'Italiana alla seconda mossa';
const P4 = 'Trappole · il Nero sbaglia e tu lo punisci';
const P3 = 'Il Nero cambia strada alla prima mossa';

export default {
  id: 'italiana',
  nome: 'Partita Italiana',
  colore: 'white',
  linee: [
  // ───────────── Il Nero risponde con l'alfiere in c5 (Giuoco Piano) ─────────────
  {
    parte: P1, gruppo: 'Alfiere in c5 (la risposta più comune)', nome: 'Piano principale · torre in e1 e pedone in h3', peso: 8,
    mosse: '1.e4 e5 2.Nf3 Nc6 3.Bc4 Bc5 4.c3 Nf6 5.d3 d6 6.O-O O-O 7.Re1 a6 8.Bb3 Ba7 9.h3 h6 10.Nbd2',
    note: {
      '1.e4': 'Il pedone del re avanti di due: occupa il centro e libera l\'alfiere e la donna.',
      '2.Nf3': 'Il cavallo in f3 si sviluppa verso il centro e attacca il pedone in e5.',
      '3.Bc4': 'La Partita Italiana: l\'alfiere in c4 punta sulla casa f7, il punto più debole del Nero (la protegge solo il re).',
      '4.c3': 'Il pedone in c3 prepara il pedone in d4 e toglie la casa d4 al cavallo nero.',
      '5.d3': 'Il pedone in d3 protegge il pedone in e4 attaccato dal cavallo in f6. Gioco tranquillo e solido.',
      '6.O-O': 'Arrocchi: il re va al sicuro e la torre si avvicina al centro.',
      '7.Re1': 'La torre in e1 protegge il pedone in e4 e sostiene il centro.',
      '8.Bb3': 'L\'alfiere si ritira in b3 prima che il pedone in b5 lo cacci: resta puntato su f7.',
      '9.h3': 'Il pedone in h3 impedisce all\'alfiere nero o al cavallo nero di andare in g4.',
      '10.Nbd2': 'Il cavallo in d2 si sviluppa: andrà in f1 e poi in g3. Tutti i pezzi sono fuori.',
    },
  },
  {
    parte: P1, gruppo: 'Alfiere in c5 (la risposta più comune)', nome: 'Il Nero gioca il pedone in d5', peso: 3,
    mosse: '1.e4 e5 2.Nf3 Nc6 3.Bc4 Bc5 4.c3 Nf6 5.d3 O-O 6.O-O d5 7.exd5 Nxd5 8.Re1',
    note: {
      '6.O-O': 'Arrocchi: il re va al sicuro.',
      '7.exd5': 'Prendi il pedone in d5: apri la colonna del re.',
      '8.Re1': 'La torre in e1 attacca il pedone in e5, che ora è difeso solo dal cavallo.',
    },
  },
  {
    parte: P1, gruppo: 'Alfiere in c5 (la risposta più comune)', nome: 'L\'alfiere nero torna in b6', peso: 2,
    mosse: '1.e4 e5 2.Nf3 Nc6 3.Bc4 Bc5 4.c3 Bb6 5.d3 Nf6 6.O-O d6 7.Re1',
    note: {
      '5.d3': 'Pedone in d3: centro solido, poi arrocco.',
      '6.O-O': 'Arrocchi: il re è al sicuro.',
      '7.Re1': 'La torre in e1 sostiene il pedone in e4 e prepara il pedone in d4.',
    },
  },
  {
    parte: P1, gruppo: 'Alfiere in c5 (la risposta più comune)', nome: 'Donna in e7', peso: 1,
    mosse: '1.e4 e5 2.Nf3 Nc6 3.Bc4 Bc5 4.c3 Qe7 5.O-O Nf6 6.d4 Bb6 7.Re1',
    note: {
      '5.O-O': 'Arrocchi subito: la donna nera in e7 non minaccia niente, il tuo re va al sicuro.',
      '6.d4': 'Pedone in d4: con il pedone in c3 dietro, prendi il centro e attacchi l\'alfiere in c5.',
      '7.Re1': 'La torre in e1 protegge il pedone in e4 attaccato dal cavallo.',
    },
  },

  // ───────────── Il Nero risponde con il cavallo in f6 (Due cavalli) ─────────────
  {
    parte: P1, gruppo: 'Cavallo in f6 (Difesa dei due cavalli)', nome: 'Alfiere in e7', peso: 4,
    mosse: '1.e4 e5 2.Nf3 Nc6 3.Bc4 Nf6 4.d3 Be7 5.O-O O-O 6.Re1 d6 7.c3',
    note: {
      '4.d3': 'Il pedone in d3 protegge il pedone in e4 attaccato dal cavallo. Semplice e sicuro.',
      '5.O-O': 'Arrocchi presto: il re è al sicuro.',
      '6.Re1': 'La torre in e1 sostiene il pedone in e4.',
      '7.c3': 'Il pedone in c3 prepara il pedone in d4 e una ritirata per l\'alfiere in c2.',
    },
  },
  {
    parte: P1, gruppo: 'Cavallo in f6 (Difesa dei due cavalli)', nome: 'Pedone in h6', peso: 2,
    mosse: '1.e4 e5 2.Nf3 Nc6 3.Bc4 Nf6 4.d3 h6 5.O-O d6 6.c3',
    note: {
      '5.O-O': 'Arrocchi: il re è al sicuro.',
      '6.c3': 'Il pedone in c3 prepara il pedone in d4 e dà una casa di ritirata all\'alfiere.',
    },
  },
  {
    parte: P1, gruppo: 'Cavallo in f6 (Difesa dei due cavalli)', nome: 'Pedone in d5', peso: 1,
    mosse: '1.e4 e5 2.Nf3 Nc6 3.Bc4 Nf6 4.d3 d5 5.exd5 Nxd5 6.O-O',
    note: {
      '5.exd5': 'Prendi il pedone in d5.',
      '6.O-O': 'Arrocchi: poi la torre in e1 attaccherà il pedone in e5.',
    },
  },

  // ───────────── Altre risposte ─────────────
  {
    parte: P1, gruppo: 'Altre risposte', nome: 'Alfiere in e7 (Difesa ungherese)', peso: 2,
    mosse: '1.e4 e5 2.Nf3 Nc6 3.Bc4 Be7 4.d4 d6 5.d5 Nb8 6.Bd3 Nf6 7.c4 O-O 8.Nc3',
    note: {
      '4.d4': 'Il Nero gioca passivo: tu prendi subito il centro con il pedone in d4.',
      '5.d5': 'Il pedone in d5 caccia il cavallo e ti prende tanto spazio.',
      '6.Bd3': 'L\'alfiere in d3 protegge il pedone in e4 e lascia libera la casa c4 per il pedone.',
      '7.c4': 'Il pedone in c4 protegge il pedone in d5: catena di pedoni forte.',
      '8.Nc3': 'Il cavallo in c3 si sviluppa e protegge il pedone in e4. Poi arrocchi.',
    },
  },
  {
    parte: P1, gruppo: 'Altre risposte', nome: 'Cavallo in d4 (trappola)', peso: 2,
    mosse: '1.e4 e5 2.Nf3 Nc6 3.Bc4 Nd4 4.Nxd4 exd4 5.O-O',
    note: {
      '4.Nxd4': 'Cambia il cavallo che è saltato in d4. Attento: NON prendere il pedone in e5, è una trappola (la donna nera in g5 attacca tutto).',
      '5.O-O': 'Arrocchi: il pedone nero in d4 è debole e lo attaccherai con il pedone in c3.',
    },
  },
  // ───────────── Altre casistiche dentro l'Italiana ─────────────
  {
    parte: P1, gruppo: 'Alfiere in c5 (la risposta più comune)', nome: 'Pedone in a6 · l\'alfiere nero va in a7', peso: 4,
    mosse: '1.e4 e5 2.Nf3 Nc6 3.Bc4 Bc5 4.c3 Nf6 5.d3 a6 6.O-O Ba7 7.Re1 d6 8.Bb3 O-O 9.h3',
    note: {
      '6.O-O': 'Il Nero prepara una casa sicura per l\'alfiere. Tu arrocchi come sempre.',
      '7.Re1': 'La torre in e1 sostiene il pedone in e4.',
      '8.Bb3': 'L\'alfiere si ritira in b3: così il pedone nero in b5 non lo attacca e resta puntato su f7.',
      '9.h3': 'Il pedone in h3 toglie la casa g4 all\'alfiere nero. Sei nella posizione del piano principale.',
    },
  },
  {
    parte: P1, gruppo: 'Alfiere in c5 (la risposta più comune)', nome: 'Donna in f6', peso: 1,
    mosse: '1.e4 e5 2.Nf3 Nc6 3.Bc4 Bc5 4.c3 Qf6 5.d3 h6 6.O-O Nge7 7.Be3 Bb6 8.Nbd2',
    note: {
      '5.d3': 'La donna nera esce presto ma non minaccia niente: il pedone in d3 tiene tutto solido.',
      '6.O-O': 'Arrocchi: il re va al sicuro.',
      '7.Be3': 'L\'alfiere in e3 sfida l\'alfiere nero in c5: se cambia, ti apre la colonna della torre.',
      '8.Nbd2': 'Il cavallo in d2 completa lo sviluppo. La donna nera in f6 toglie la casa migliore al suo cavallo.',
    },
  },
  {
    parte: P1, gruppo: 'Cavallo in f6 (Difesa dei due cavalli)', nome: 'Alfiere in c5 · torni nella linea principale', peso: 4,
    mosse: '1.e4 e5 2.Nf3 Nc6 3.Bc4 Nf6 4.d3 Bc5 5.c3 d6 6.O-O O-O 7.Re1',
    note: {
      '5.c3': 'Con il pedone in c3 sei nella stessa posizione della linea principale, arrivata per un\'altra strada.',
      '6.O-O': 'Arrocchi: il re va al sicuro.',
      '7.Re1': 'La torre in e1 sostiene il pedone in e4: da qui il solito piano (alfiere in b3, pedone in h3, cavallo in d2).',
    },
  },
  {
    parte: P1, gruppo: 'Cavallo in f6 (Difesa dei due cavalli)', nome: 'Pedone in d6 e alfiere in g4', peso: 2,
    mosse: '1.e4 e5 2.Nf3 Nc6 3.Bc4 Nf6 4.d3 d6 5.c3 Bg4 6.h3 Bh5 7.O-O Be7 8.Nbd2',
    note: {
      '5.c3': 'Il pedone in c3 toglie la casa d4 al cavallo nero e prepara il centro.',
      '6.h3': 'Il pedone in h3 chiede all\'alfiere cosa vuole fare. Se invece di ritirarsi il Nero spinge il pedone in h5, NON prendere l\'alfiere: ti apre la colonna sul re.',
      '7.O-O': 'Arrocchi: l\'inchiodatura del cavallo non fa danni.',
      '8.Nbd2': 'Il cavallo in d2 protegge il cavallo in f3: così la donna è libera di muoversi.',
    },
  },
  {
    parte: P1, gruppo: 'Pedone in d6', nome: 'Gioco chiuso · il solito piano', peso: 3,
    mosse: '1.e4 e5 2.Nf3 Nc6 3.Bc4 d6 4.c3 Nf6 5.d3 Be7 6.O-O O-O 7.Re1',
    note: {
      '4.c3': 'Il Nero gioca chiuso. Tu fai il piano di sempre: il pedone in c3 prepara il centro.',
      '5.d3': 'Il pedone in d3 protegge il pedone in e4 attaccato dal cavallo.',
      '6.O-O': 'Arrocchi: il re va al sicuro.',
      '7.Re1': 'La torre in e1 sostiene il centro. Hai più spazio e pezzi più attivi.',
    },
  },
  {
    parte: P1, gruppo: 'Pedone in d6', nome: 'Alfiere in g4 · inchioda il cavallo', peso: 2,
    mosse: '1.e4 e5 2.Nf3 Nc6 3.Bc4 d6 4.c3 Bg4 5.h3 Bxf3 6.Qxf3 Nf6 7.d3 Be7 8.O-O',
    note: {
      '4.c3': 'Il pedone in c3 prepara il centro, come sempre.',
      '5.h3': 'Il pedone in h3 attacca subito l\'alfiere: deve cambiare o ritirarsi.',
      '6.Qxf3': 'Riprendi con la donna: ora donna e alfiere minacciano insieme lo scacco matto in f7.',
      '7.d3': 'Il Nero ha parato con il cavallo. Il pedone in d3 protegge il pedone in e4.',
      '8.O-O': 'Arrocchi. Hai i due alfieri: un piccolo vantaggio che dura tutta la partita.',
    },
  },
  {
    parte: P1, gruppo: 'Altre risposte', nome: 'Pedone in h6 alla terza mossa', peso: 2,
    mosse: '1.e4 e5 2.Nf3 Nc6 3.Bc4 h6 4.d4 exd4 5.Nxd4 Nf6 6.Nc3 Bc5 7.Be3',
    note: {
      '4.d4': 'Il Nero ha perso un tempo con il pedone in h6: tu apri subito il centro con il pedone in d4.',
      '5.Nxd4': 'Riprendi il pedone con il cavallo: sta benissimo al centro.',
      '6.Nc3': 'Il cavallo in c3 protegge il pedone in e4.',
      '7.Be3': 'L\'alfiere in e3 protegge il cavallo in d4, attaccato due volte. Poi arrocchi.',
    },
  },
  {
    parte: P1, gruppo: 'Altre risposte', nome: 'Pedone in g6', peso: 2,
    mosse: '1.e4 e5 2.Nf3 Nc6 3.Bc4 g6 4.d4 exd4 5.Nxd4 Bg7 6.Nxc6 bxc6 7.O-O Ne7 8.Nc3',
    note: {
      '4.d4': 'Il Nero vuole l\'alfiere in g7: tu apri il centro prima che sia pronto.',
      '5.Nxd4': 'Riprendi il pedone con il cavallo.',
      '6.Nxc6': 'Cambia i cavalli: il Nero resta con i pedoni rovinati. Se riprende con il pedone in d7, l\'alfiere prende in f7 con scacco.',
      '7.O-O': 'Arrocchi: il re va al sicuro.',
      '8.Nc3': 'Il cavallo in c3 si sviluppa. Hai pedoni migliori e pezzi più attivi.',
    },
  },
  {
    parte: P1, gruppo: 'Altre risposte', nome: 'Pedone in f5 (Gambetto Rousseau)', peso: 1,
    mosse: '1.e4 e5 2.Nf3 Nc6 3.Bc4 f5 4.d3 Nf6 5.O-O Bc5 6.Nc3 d6 7.Bg5',
    note: {
      '4.d3': 'Il Nero attacca in modo azzardato. Non prendere il pedone: il pedone in d3 tiene fermo il centro.',
      '5.O-O': 'Arrocchi. Il re nero invece non può più arroccare: il tuo alfiere in c4 guarda proprio lì.',
      '6.Nc3': 'Il cavallo in c3 si sviluppa e guarda la casa d5.',
      '7.Bg5': 'L\'alfiere in g5 inchioda il cavallo: poi il tuo cavallo salta in d5 e il Nero è nei guai.',
    },
  },

  // ═════════════ Trappole: il Nero sbaglia e tu lo punisci ═════════════
  {
    parte: P4, gruppo: 'Trappole', nome: 'Il Nero attacca subito f2 con cavallo e alfiere', peso: 3,
    mosse: '1.e4 e5 2.Nf3 Nc6 3.Bc4 Bc5 4.c3 Nf6 5.d3 Ng4 6.O-O Bxf2+ 7.Rxf2 Nxf2 8.Kxf2',
    note: {
      '6.O-O': 'Il cavallo in g4 minaccia f2 insieme all\'alfiere. Niente paura: arrocchi e la torre difende la casa f2.',
      '7.Rxf2': 'Il Nero ha preso lo stesso. Riprendi con la torre.',
      '8.Kxf2': 'Riprendi con il re. Hai due pezzi (alfiere e cavallo) in cambio di torre e pedone: in apertura valgono di più. Il Nero non ha più attacco.',
    },
  },
  {
    parte: P4, gruppo: 'Trappole', nome: 'Cavallo in e7 · il cavallo nero resta chiuso in a5', peso: 2,
    mosse: '1.e4 e5 2.Nf3 Nc6 3.Bc4 Bc5 4.c3 Nge7 5.O-O O-O 6.d4 exd4 7.cxd4 Bb6 8.d5 Na5 9.Bd3 d6 10.b4',
    note: {
      '4.c3': 'Il pedone in c3, come sempre.',
      '5.O-O': 'Arrocchi. Il cavallo nero in e7 non attacca il pedone in e4: puoi spingere subito al centro.',
      '6.d4': 'Pedone in d4: con il pedone in c3 dietro prendi tutto il centro e attacchi l\'alfiere.',
      '7.cxd4': 'Riprendi con il pedone: due pedoni affiancati al centro.',
      '8.d5': 'Il pedone in d5 caccia il cavallo: gli resta solo il bordo.',
      '9.Bd3': 'L\'alfiere si ritira in d3 e toglie al cavallo la casa c4: ora non ha più uscite.',
      '10.b4': 'Il pedone in b4 attacca il cavallo, che non può scappare da nessuna parte: è tuo.',
    },
  },
  {
    parte: P4, gruppo: 'Trappole', nome: 'Due cavalli · pedone in d5 e poi arrocco', peso: 2,
    mosse: '1.e4 e5 2.Nf3 Nc6 3.Bc4 Nf6 4.d3 d5 5.exd5 Nxd5 6.O-O Bc5 7.Re1 O-O 8.Nxe5 Nxe5 9.Rxe5',
    note: {
      '7.Re1': 'La torre in e1 attacca il pedone in e5: lo difende solo il cavallo in c6.',
      '8.Nxe5': 'Il Nero ha arroccato senza difendere il pedone: prendilo con il cavallo.',
      '9.Rxe5': 'Riprendi con la torre: hai guadagnato il pedone al centro.',
    },
  },
  {
    parte: P4, gruppo: 'Trappole', nome: 'Pedone in d6 e alfiere in g4 che si ritira: donna in b3', peso: 2,
    mosse: '1.e4 e5 2.Nf3 Nc6 3.Bc4 d6 4.c3 Bg4 5.h3 Bh5 6.Qb3 Qd7 7.Qxb7 Rb8 8.Qa6',
    note: {
      '6.Qb3': 'L\'alfiere nero ha lasciato il lato di donna. La donna in b3 attacca due cose insieme: il pedone in f7 (con l\'alfiere) e il pedone in b7.',
      '7.Qxb7': 'Il Nero ha difeso f7: tu prendi il pedone in b7 e attacchi la torre.',
      '8.Qa6': 'La donna esce dalla casa b7 prima di restare chiusa. Hai un pedone in più.',
    },
  },
  {
    parte: P4, gruppo: 'Trappole', nome: 'Pedone in g6 · riprende con il pedone sbagliato', peso: 1,
    mosse: '1.e4 e5 2.Nf3 Nc6 3.Bc4 g6 4.d4 exd4 5.Nxd4 Bg7 6.Nxc6 dxc6 7.Bxf7+ Ke7 8.Qxd8+',
    note: {
      '7.Bxf7+': 'Il Nero ha ripreso con il pedone in d7 e ha aperto la colonna della donna. L\'alfiere prende in f7 con scacco: se il re lo prende, la tua donna prende la donna nera.',
      '8.Qxd8+': 'Cambia le donne: hai un pedone in più e il re nero resta al centro senza arrocco.',
    },
  },
  {
    parte: P4, gruppo: 'Trappole', nome: 'Pedone in h6 e poi pedone in d6', peso: 1,
    mosse: '1.e4 e5 2.Nf3 Nc6 3.Bc4 h6 4.d4 d6 5.dxe5 Nxe5 6.Nxe5 dxe5 7.Bxf7+ Ke7 8.Qxd8+',
    note: {
      '5.dxe5': 'Il Nero tiene il centro con il pedone in d6: tu cambi i pedoni per aprire la colonna della donna.',
      '6.Nxe5': 'Cambia i cavalli: così la colonna si apre del tutto.',
      '7.Bxf7+': 'L\'alfiere prende in f7 con scacco! Se il re lo prende, la tua donna prende la donna nera.',
      '8.Qxd8+': 'Cambia le donne: hai un pedone in più e il re nero resta al centro.',
    },
  },
  {
    parte: P4, gruppo: 'Trappole', nome: 'Gambetto Rousseau · il cavallo prende in e4', peso: 1,
    mosse: '1.e4 e5 2.Nf3 Nc6 3.Bc4 f5 4.d3 fxe4 5.dxe4 Nf6 6.O-O Nxe4 7.Qd5 Qe7 8.Qxe4',
    note: {
      '5.dxe4': 'Riprendi il pedone: il centro resta tuo e la colonna della donna si apre.',
      '6.O-O': 'Arrocchi e lasci il pedone in e4 come esca.',
      '7.Qd5': 'Il Nero ha abboccato. La donna in d5 minaccia lo scacco matto in f7 e attacca il cavallo in e4: non può parare tutte e due.',
      '8.Qxe4': 'Il Nero ha difeso il matto: tu prendi il cavallo. Un pezzo in più.',
    },
  },
  {
    parte: P4, gruppo: 'Trappole', nome: 'Donna in f6 alla terza mossa', peso: 1,
    mosse: '1.e4 e5 2.Nf3 Nc6 3.Bc4 Qf6 4.Nc3 Bc5 5.Nd5 Qd6 6.d4 Bxd4 7.Nxd4 exd4 8.Bf4 Qg6 9.Nxc7+',
    note: {
      '4.Nc3': 'La donna nera esce troppo presto. Il cavallo in c3 si prepara a saltare in d5 per attaccarla.',
      '5.Nd5': 'Il cavallo in d5 attacca la donna e minaccia anche il pedone in c7.',
      '6.d4': 'Il pedone in d4 apre la strada al tuo alfiere: vuole andare in f4 a cacciare ancora la donna.',
      '7.Nxd4': 'Riprendi l\'alfiere con il cavallo.',
      '8.Bf4': 'L\'alfiere in f4 attacca la donna: era lei che difendeva il pedone in c7.',
      '9.Nxc7+': 'Il cavallo prende in c7 con scacco e attacca la torre in a8: la torre è tua.',
    },
  },
  {
    parte: P4, gruppo: 'Trappole', nome: 'Philidor · alfiere in g4 e pedone che riprende', peso: 2,
    mosse: '1.e4 e5 2.Nf3 d6 3.d4 Bg4 4.dxe5 dxe5 5.Qxd8+ Kxd8 6.Nxe5',
    note: {
      '4.dxe5': 'L\'alfiere inchioda il cavallo, ma tu prendi il pedone in e5: se il Nero riprende con il pedone cade in trappola.',
      '5.Qxd8+': 'Cambia le donne con scacco: così il cavallo non è più inchiodato.',
      '6.Nxe5': 'Il cavallo prende il pedone e attacca insieme l\'alfiere in g4 e il pedone in f7. Un pedone in più.',
    },
  },

  // ═════════════ Il Nero evita l'Italiana alla seconda mossa (pedone in e5 senza cavallo in c6) ═════════════
  // ───────────── Pedone in e5, ma senza cavallo in c6 ─────────────
  {
    parte: P2, gruppo: 'Pedone in e5 senza cavallo in c6', nome: 'Petrov · cavallo in f6', peso: 3,
    mosse: '1.e4 e5 2.Nf3 Nf6 3.Nxe5 d6 4.Nf3 Nxe4 5.d4 d5 6.Bd3 Be7 7.O-O Nc6 8.c4',
    note: {
      '2.Nf3': 'Il cavallo in f3 si sviluppa e attacca il pedone in e5.',
      '7.O-O': 'Arrocchi prima di aprire il gioco.',
      '3.Nxe5': 'Prendi il pedone in e5.',
      '4.Nf3': 'Il cavallo torna indietro: attento, NON prendere in f7.',
      '5.d4': 'Pedone in d4: centro e sviluppo.',
      '6.Bd3': 'L\'alfiere in d3 attacca il cavallo in e4.',
      '8.c4': 'Il pedone in c4 attacca il pedone in d5.',
    },
  },
  {
    parte: P2, gruppo: 'Pedone in e5 senza cavallo in c6', nome: 'Petrov · il cavallo prende subito in e4 (errore)', peso: 2,
    mosse: '1.e4 e5 2.Nf3 Nf6 3.Nxe5 Nxe4 4.Qe2 Qe7 5.Qxe4 d6 6.d4',
    note: {
      '4.Qe2': 'Trappola! La donna in e2 attacca il cavallo in e4 sulla colonna del re.',
      '5.Qxe4': 'Prendi il cavallo: sei avanti di un pedone.',
      '6.d4': 'Pedone in d4: il tuo cavallo in e5 è ben protetto.',
    },
  },
  {
    parte: P2, gruppo: 'Pedone in e5 senza cavallo in c6', nome: 'Gambetto Stafford · cavallo in c6', peso: 2,
    mosse: '1.e4 e5 2.Nf3 Nf6 3.Nxe5 Nc6 4.Nxc6 dxc6 5.d3 Bc5 6.Be2 h5 7.c3',
    note: {
      '4.Nxc6': 'Prendi il cavallo: il Nero sacrifica un pedone per attaccare.',
      '5.d3': 'Il pedone in d3 protegge il pedone in e4. Gioca con calma.',
      '6.Be2': 'L\'alfiere in e2 blocca le minacce sul pedone in h5 e sulla casa g4.',
      '7.c3': 'Il pedone in c3 prepara il pedone in d4 per cacciare l\'alfiere nero. Sei un pedone avanti.',
    },
  },
  {
    parte: P2, gruppo: 'Pedone in e5 senza cavallo in c6', nome: 'Philidor · pedone in d6', peso: 3,
    mosse: '1.e4 e5 2.Nf3 d6 3.d4 exd4 4.Nxd4 Nf6 5.Nc3 Be7 6.Be2 O-O 7.O-O',
    note: {
      '7.O-O': 'Arrocchi: tutti i pezzi minori fuori e re al sicuro.',
      '3.d4': 'Pedone in d4: attacchi il pedone in e5.',
      '4.Nxd4': 'Riprendi con il cavallo: centro tuo.',
      '5.Nc3': 'Sviluppo semplice.',
      '6.Be2': 'Alfiere in e2: poi arrocco.',
    },
  },
  {
    parte: P2, gruppo: 'Pedone in e5 senza cavallo in c6', nome: 'Philidor · cavallo in d7', peso: 2,
    mosse: '1.e4 e5 2.Nf3 d6 3.d4 Nd7 4.Bc4 c6 5.O-O Be7 6.dxe5 dxe5 7.Ng5',
    note: {
      '5.O-O': 'Arrocchi: il re è al sicuro prima di aprire il centro.',
      '4.Bc4': 'L\'alfiere in c4 punta sulla casa f7.',
      '6.dxe5': 'Cambia i pedoni per aprire la posizione.',
      '7.Ng5': 'Il cavallo in g5 attacca la casa f7 insieme all\'alfiere.',
    },
  },
  {
    parte: P2, gruppo: 'Pedone in e5 senza cavallo in c6', nome: 'Damiano · pedone in f6 (errore)', peso: 1,
    mosse: '1.e4 e5 2.Nf3 f6 3.Nxe5 fxe5 4.Qh5+ Ke7 5.Qxe5+ Kf7 6.Bc4+ d5 7.Bxd5+ Kg6 8.Qg3+ Qg5 9.Qxc7',
    note: {
      '7.Bxd5+': 'Prendi il pedone in d5 con scacco: il re nero deve muoversi ancora.',
      '3.Nxe5': 'Il pedone in f6 è un errore: sacrifica il cavallo!',
      '4.Qh5+': 'Scacco della donna: il re nero deve muoversi.',
      '5.Qxe5+': 'Riprendi il pedone con scacco.',
      '6.Bc4+': 'Altro scacco: il re nero è in grave pericolo.',
      '8.Qg3+': 'Scacco: il Nero deve mettere la donna in g5.',
      '9.Qxc7': 'Prendi un pedone e attacchi tutto: posizione vinta.',
    },
  },

  // ═════════════ Il Nero cambia strada alla prima mossa ═════════════
  // ───────────── Siciliana (pedone in c5) → Alapin: pedone in c3 ─────────────
  {
    parte: P3, gruppo: 'Siciliana · pedone in c5', nome: 'Alapin · cavallo in f6', peso: 6,
    mosse: '1.e4 c5 2.c3 Nf6 3.e5 Nd5 4.d4 cxd4 5.Nf3 Nc6 6.cxd4 d6 7.Bc4 Nb6 8.Bb5 dxe5 9.Nxe5 Bd7 10.Nxd7 Qxd7 11.Nc3',
    note: {
      '1.e4': 'Il pedone del re avanti di due: occupa il centro e libera l\'alfiere e la donna.',
      '6.cxd4': 'Riprendi con il pedone di c3: ora hai un bel pedone in d4 al centro, protetto dal cavallo.',
      '9.Nxe5': 'Il cavallo riprende in e5: è un cavallo forte al centro e attacca il cavallo in c6.',
      '10.Nxd7': 'Cambi il cavallo con l\'alfiere nero: così il Nero perde il pezzo che difendeva meglio.',
      '2.c3': 'Contro la Siciliana giochi il pedone in c3, come nella Ponziani: prepari il pedone in d4.',
      '3.e5': 'Il pedone in e5 caccia il cavallo e ti prende spazio.',
      '4.d4': 'Ecco il pedone in d4: centro forte.',
      '5.Nf3': 'Sviluppi il cavallo; il pedone in d4 lo riprendi dopo.',
      '7.Bc4': 'L\'alfiere in c4 attacca il cavallo in d5.',
      '8.Bb5': 'L\'alfiere in b5 inchioda il cavallo in c6 al re.',
      '11.Nc3': 'Sviluppi l\'ultimo cavallo: poi arrocchi. Posizione comoda.',
    },
  },
  {
    parte: P3, gruppo: 'Siciliana · pedone in c5', nome: 'Alapin · pedone in d5', peso: 6,
    mosse: '1.e4 c5 2.c3 d5 3.exd5 Qxd5 4.d4 Nf6 5.Nf3 e6 6.Be2 Nc6 7.O-O cxd4 8.cxd4',
    note: {
      '5.Nf3': 'Il cavallo in f3 protegge il pedone in d4 e si sviluppa verso il centro.',
      '7.O-O': 'Arrocchi: il re va al sicuro e la torre si avvicina al centro.',
      '3.exd5': 'Prendi il pedone: la donna nera dovrà riprendere e uscire presto.',
      '4.d4': 'Pedone in d4: occupi il centro.',
      '6.Be2': 'Sviluppo tranquillo: alfiere in e2 e poi arrocco.',
      '8.cxd4': 'Riprendi con il pedone: hai un bel pedone in d4 al centro.',
    },
  },
  {
    parte: P3, gruppo: 'Siciliana · pedone in c5', nome: 'Alapin · pedone in d6', peso: 4,
    mosse: '1.e4 c5 2.c3 d6 3.d4 Nf6 4.Bd3 cxd4 5.cxd4 g6 6.Nc3 Bg7 7.h3 O-O 8.Nf3',
    note: {
      '5.cxd4': 'Riprendi con il pedone: due pedoni affiancati al centro, in d4 ed e4.',
      '6.Nc3': 'Il cavallo in c3 protegge il pedone in e4 e si sviluppa.',
      '8.Nf3': 'Sviluppi l\'ultimo cavallo: dopo arrocchi e hai un centro forte.',
      '3.d4': 'Il Nero non contrasta subito: tu prendi il centro con il pedone in d4.',
      '4.Bd3': 'L\'alfiere in d3 protegge il pedone in e4.',
      '7.h3': 'Il pedone in h3 impedisce all\'alfiere nero di andare in g4.',
    },
  },
  {
    parte: P3, gruppo: 'Siciliana · pedone in c5', nome: 'Alapin · cavallo in c6', peso: 4,
    mosse: '1.e4 c5 2.c3 Nc6 3.d4 cxd4 4.cxd4 d5 5.exd5 Qxd5 6.Nf3',
    note: {
      '3.d4': 'Pedone in d4: è il piano del pedone in c3, ora hai il centro.',
      '4.cxd4': 'Riprendi con il pedone: due pedoni al centro.',
      '5.exd5': 'Prendi il pedone: la donna nera riprende ed esce presto.',
      '6.Nf3': 'Sviluppi il cavallo e proteggi il pedone in d4.',
    },
  },
  {
    parte: P3, gruppo: 'Siciliana · pedone in c5', nome: 'Alapin · pedone in e6', peso: 3,
    mosse: '1.e4 c5 2.c3 e6 3.d4 d5 4.e5 Nc6 5.Nf3 Qb6 6.a3',
    note: {
      '3.d4': 'Pedone in d4: occupi il centro con due pedoni.',
      '5.Nf3': 'Il cavallo in f3 protegge sia il pedone in d4 sia il pedone in e5.',
      '4.e5': 'Il pedone in e5 chiude il centro: nasce una struttura come nella Francese.',
      '6.a3': 'Il pedone in a3 prepara il pedone in b4 e toglie la casa b4 ai pezzi neri.',
    },
  },
  {
    parte: P3, gruppo: 'Siciliana · pedone in c5', nome: 'Alapin · pedone in g6', peso: 2,
    mosse: '1.e4 c5 2.c3 g6 3.d4 cxd4 4.cxd4 d5 5.e5 Nc6 6.Nc3',
    note: {
      '3.d4': 'Pedone in d4 subito: il Nero non ha pedoni al centro.',
      '4.cxd4': 'Riprendi con il pedone: centro pieno con i pedoni in d4 ed e4.',
      '5.e5': 'Il pedone in e5 toglie la casa f6 al cavallo nero.',
      '6.Nc3': 'Il cavallo in c3 attacca il pedone in d5.',
    },
  },

  // ───────────── Francese (pedone in e6) → variante di spinta ─────────────
  {
    parte: P3, gruppo: 'Francese · pedone in e6', nome: 'Spinta · donna in b6', peso: 5,
    mosse: '1.e4 e6 2.d4 d5 3.e5 c5 4.c3 Nc6 5.Nf3 Qb6 6.a3 c4 7.Nbd2 Na5 8.Rb1 Bd7 9.Be2',
    note: {
      '2.d4': 'Contro la Francese: due pedoni al centro.',
      '3.e5': 'Il pedone in e5 guadagna spazio e toglie la casa f6 al cavallo nero.',
      '4.c3': 'Il pedone in c3 protegge il pedone in d4 (come nella Ponziani).',
      '6.a3': 'Il pedone in a3 prepara il pedone in b4 per guadagnare spazio sul lato di donna.',
      '7.Nbd2': 'Il cavallo in d2 controlla la casa c4 e si prepara a saltare.',
      '8.Rb1': 'La torre in b1 prepara il pedone in b4.',
      '9.Be2': 'Sviluppi l\'alfiere e prepari l\'arrocco.',
    },
  },
  {
    parte: P3, gruppo: 'Francese · pedone in e6', nome: 'Spinta · alfiere in d7', peso: 3,
    mosse: '1.e4 e6 2.d4 d5 3.e5 c5 4.c3 Nc6 5.Nf3 Bd7 6.Be2 Nge7 7.Na3 cxd4 8.cxd4 Nf5 9.Nc2',
    note: {
      '8.cxd4': 'Riprendi con il pedone: il cavallo in a3 andrà in c2 a difenderlo.',
      '6.Be2': 'Sviluppo semplice: alfiere in e2 e poi arrocco.',
      '7.Na3': 'Il cavallo in a3 andrà in c2 a difendere il pedone in d4.',
      '9.Nc2': 'Il cavallo in c2 protegge il pedone in d4.',
    },
  },
  {
    parte: P3, gruppo: 'Francese · pedone in e6', nome: 'Spinta · donna in b6 subito', peso: 2,
    mosse: '1.e4 e6 2.d4 d5 3.e5 c5 4.c3 Qb6 5.Nf3 Bd7 6.Be2 Bb5 7.O-O',
    note: {
      '6.Be2': 'L\'alfiere in e2 si sviluppa e si mette davanti all\'alfiere nero che vorrebbe andare in b5.',
      '5.Nf3': 'Il cavallo in f3 protegge il pedone in d4.',
      '7.O-O': 'Arrocchi: il re è al sicuro.',
    },
  },
  {
    parte: P3, gruppo: 'Francese · pedone in e6', nome: 'Spinta · il pedone prende in d4', peso: 2,
    mosse: '1.e4 e6 2.d4 d5 3.e5 c5 4.c3 cxd4 5.cxd4 Bb4+ 6.Nc3 Nc6 7.Nf3',
    note: {
      '7.Nf3': 'Il cavallo in f3 protegge il pedone in d4 attaccato dal cavallo in c6.',
      '5.cxd4': 'Riprendi con il pedone: centro forte.',
      '6.Nc3': 'Il cavallo in c3 para lo scacco.',
    },
  },

  // ───────────── Caro-Kann (pedone in c6) → variante di spinta ─────────────
  {
    parte: P3, gruppo: 'Caro-Kann · pedone in c6', nome: 'Spinta · alfiere in f5, poi pedone in c5', peso: 5,
    mosse: '1.e4 c6 2.d4 d5 3.e5 Bf5 4.Nf3 e6 5.Be2 c5 6.Be3 cxd4 7.Nxd4 Ne7 8.O-O',
    note: {
      '7.Nxd4': 'Riprendi con il cavallo: in d4 è un cavallo forte al centro.',
      '2.d4': 'Contro la Caro-Kann: due pedoni al centro.',
      '3.e5': 'Il pedone in e5 guadagna spazio.',
      '4.Nf3': 'Sviluppo semplice: cavallo in f3.',
      '5.Be2': 'Alfiere in e2: poi arrocchi.',
      '6.Be3': 'L\'alfiere in e3 protegge il pedone in d4.',
      '8.O-O': 'Arrocchi: posizione comoda.',
    },
  },
  {
    parte: P3, gruppo: 'Caro-Kann · pedone in c6', nome: 'Spinta · alfiere in f5, poi cavallo in d7', peso: 3,
    mosse: '1.e4 c6 2.d4 d5 3.e5 Bf5 4.Nf3 e6 5.Be2 Nd7 6.O-O Ne7 7.Nbd2',
    note: {
      '6.O-O': 'Arrocchi subito.',
      '7.Nbd2': 'Sviluppi l\'ultimo cavallo.',
    },
  },
  {
    parte: P3, gruppo: 'Caro-Kann · pedone in c6', nome: 'Spinta · pedone in c5', peso: 2,
    mosse: '1.e4 c6 2.d4 d5 3.e5 c5 4.dxc5 Nc6 5.Bb5 e6 6.Be3',
    note: {
      '4.dxc5': 'Prendi il pedone: il Nero dovrà perdere tempo per riprenderlo.',
      '5.Bb5': 'L\'alfiere in b5 inchioda il cavallo in c6.',
      '6.Be3': 'L\'alfiere in e3 difende il pedone in c5.',
    },
  },

  // ───────────── Scandinava (pedone in d5) ─────────────
  {
    parte: P3, gruppo: 'Scandinava · pedone in d5', nome: 'La donna riprende, poi va in a5', peso: 5,
    mosse: '1.e4 d5 2.exd5 Qxd5 3.Nc3 Qa5 4.d4 Nf6 5.Nf3 Bf5 6.Bc4 e6 7.Bd2 c6 8.Qe2',
    note: {
      '5.Nf3': 'Sviluppo naturale: il cavallo in f3 protegge il pedone in d4.',
      '2.exd5': 'Contro la Scandinava prendi il pedone.',
      '3.Nc3': 'Il cavallo in c3 attacca la donna: guadagni un tempo.',
      '4.d4': 'Pedone in d4: centro forte.',
      '6.Bc4': 'Alfiere in c4: sviluppo attivo.',
      '7.Bd2': 'L\'alfiere in d2 toglie il cavallo dall\'inchiodatura della donna nera.',
      '8.Qe2': 'Donna in e2: poi arrocco lungo o corto. Sviluppo completo.',
    },
  },
  {
    parte: P3, gruppo: 'Scandinava · pedone in d5', nome: 'La donna riprende, poi va in d6', peso: 3,
    mosse: '1.e4 d5 2.exd5 Qxd5 3.Nc3 Qd6 4.d4 Nf6 5.Nf3 a6 6.g3',
    note: {
      '4.d4': 'Pedone in d4: la donna nera esce presto, tu intanto prendi il centro.',
      '5.Nf3': 'Sviluppi il cavallo e proteggi il pedone in d4.',
      '6.g3': 'Il pedone in g3 prepara l\'alfiere in g2, lontano dagli attacchi della donna nera.',
    },
  },
  {
    parte: P3, gruppo: 'Scandinava · pedone in d5', nome: 'La donna riprende, poi torna in d8', peso: 2,
    mosse: '1.e4 d5 2.exd5 Qxd5 3.Nc3 Qd8 4.d4 Nf6 5.Nf3',
    note: {
      '4.d4': 'La donna nera è tornata a casa: hai guadagnato tempo, ora prendi il centro.',
      '5.Nf3': 'Sviluppo normale: hai più spazio e più pezzi fuori.',
    },
  },
  {
    parte: P3, gruppo: 'Scandinava · pedone in d5', nome: 'Il cavallo riprende in d5', peso: 2,
    mosse: '1.e4 d5 2.exd5 Nf6 3.d4 Nxd5 4.Nf3 g6 5.c4 Nb6 6.Nc3 Bg7 7.Be3',
    note: {
      '4.Nf3': 'Sviluppi il cavallo e proteggi il pedone in d4.',
      '6.Nc3': 'Il cavallo in c3 si sviluppa e sostiene il pedone in d5 se avanzerà.',
      '3.d4': 'Non serve difendere il pedone in d5: sviluppi e prendi il centro.',
      '5.c4': 'Il pedone in c4 caccia il cavallo dal centro.',
      '7.Be3': 'L\'alfiere in e3 protegge il pedone in d4.',
    },
  },

  // ───────────── Pirc e Moderna (pedone in d6 o in g6) ─────────────
  {
    parte: P3, gruppo: 'Pirc e Moderna · pedone in d6 o g6', nome: 'Pirc · alfiere in e3 e donna in d2', peso: 3,
    mosse: '1.e4 d6 2.d4 Nf6 3.Nc3 g6 4.Be3 Bg7 5.Qd2 c6 6.f3',
    note: {
      '2.d4': 'Il Nero lascia il centro: tu lo prendi con due pedoni.',
      '3.Nc3': 'Il cavallo in c3 protegge il pedone in e4.',
      '4.Be3': 'Piano semplice: alfiere in e3, donna in d2, pedone in f3 e arrocco lungo.',
      '5.Qd2': 'La donna in d2 si collega all\'alfiere in e3.',
      '6.f3': 'Il pedone in f3 protegge il pedone in e4 per sempre.',
    },
  },
  {
    parte: P3, gruppo: 'Pirc e Moderna · pedone in d6 o g6', nome: 'Moderna · pedone in a6', peso: 2,
    mosse: '1.e4 g6 2.d4 Bg7 3.Nc3 d6 4.Be3 a6 5.Qd2 b5 6.f3',
    note: {
      '3.Nc3': 'Il cavallo in c3 protegge il pedone in e4.',
      '4.Be3': 'Piano semplice: alfiere in e3, donna in d2, pedone in f3.',
      '5.Qd2': 'La donna in d2 si collega all\'alfiere in e3: insieme preparano l\'arrocco lungo.',
      '6.f3': 'Il pedone in f3 protegge il pedone in e4 dall\'attacco del pedone in b4.',
      '2.d4': 'Il Nero lascia il centro: tu lo prendi con due pedoni.',
    },
  },
  {
    parte: P3, gruppo: 'Pirc e Moderna · pedone in d6 o g6', nome: 'Pirc · pedone in e5', peso: 2,
    mosse: '1.e4 d6 2.d4 Nf6 3.Nc3 e5 4.Nf3 Nbd7 5.Bc4 Be7 6.O-O O-O 7.Re1',
    note: {
      '6.O-O': 'Arrocchi: il re è al sicuro.',
      '4.Nf3': 'Il cavallo in f3 attacca il pedone in e5.',
      '5.Bc4': 'L\'alfiere in c4 punta sulla casa f7, il punto debole del Nero.',
      '7.Re1': 'La torre in e1 protegge il pedone in e4.',
    },
  },

  // ───────────── Altre difese ─────────────
  {
    parte: P3, gruppo: 'Altre difese', nome: 'Alekhine · cavallo in f6, poi alfiere in g4', peso: 2,
    mosse: '1.e4 Nf6 2.e5 Nd5 3.d4 d6 4.Nf3 Bg4 5.Be2 e6 6.O-O Be7 7.c4 Nb6 8.Nc3',
    note: {
      '6.O-O': 'Arrocchi: il re va al sicuro.',
      '8.Nc3': 'Il cavallo in c3 protegge il pedone in d4 e controlla il centro.',
      '2.e5': 'Contro l\'Alekhine: il pedone in e5 caccia il cavallo.',
      '3.d4': 'Pedone in d4: centro forte.',
      '4.Nf3': 'Sviluppo semplice.',
      '5.Be2': 'L\'alfiere in e2 toglie l\'inchiodatura del cavallo in f3.',
      '7.c4': 'Il pedone in c4 caccia il cavallo.',
    },
  },
  {
    parte: P3, gruppo: 'Altre difese', nome: 'Alekhine · cavallo in f6, poi pedone in g6', peso: 1,
    mosse: '1.e4 Nf6 2.e5 Nd5 3.d4 d6 4.Nf3 g6 5.Bc4 Nb6 6.Bb3 Bg7 7.Qe2',
    note: {
      '6.Bb3': 'L\'alfiere si ritira in b3: resta puntato sulla casa f7.',
      '5.Bc4': 'L\'alfiere in c4 attacca il cavallo in d5.',
      '7.Qe2': 'La donna in e2 protegge il pedone in e5.',
    },
  },
  {
    parte: P3, gruppo: 'Altre difese', nome: 'Nimzowitsch · cavallo in c6', peso: 1,
    mosse: '1.e4 Nc6 2.Nf3 d6 3.d4 Nf6 4.Nc3 Bg4 5.Be2',
    note: {
      '2.Nf3': 'Cavallo in f3: se il Nero gioca il pedone in e5 sei nella Partita Italiana.',
      '3.d4': 'Pedone in d4: centro forte.',
      '4.Nc3': 'Sviluppo semplice.',
      '5.Be2': 'L\'alfiere in e2 toglie l\'inchiodatura del cavallo.',
    },
  },
  ],
};
