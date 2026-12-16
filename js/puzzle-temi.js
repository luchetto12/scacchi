// I temi dei puzzle: una lettera nel file dei puzzle, il nome nella raccolta di Lichess e come si chiamano qui.
// "cosa" = cosa cercare: si dice prima di cominciare solo quando il tema l'hai scelto tu.
export const TEMI_PUZZLE = {
  c: { li: null, icona: '🐴', nome: 'Forchette di cavallo', cosa: 'Il cavallo attacca due pezzi insieme.' },
  f: { li: 'fork', icona: '🍴', nome: 'Forchette', cosa: 'Un pezzo solo ne attacca due insieme.' },
  i: { li: 'pin', icona: '📌', nome: 'Inchiodature', cosa: 'Un pezzo non può spostarsi, perché dietro ne ha uno più importante.' },
  p: { li: 'hangingPiece', icona: '🎁', nome: 'Pezzi indifesi', cosa: 'Un pezzo avversario non è difeso, o lo è troppo poco: si prende.' },
  t: { li: 'trappedPiece', icona: '🪤', nome: 'Pezzi in trappola', cosa: 'Un pezzo avversario non ha più case sicure dove scappare.' },
  '1': { li: 'mateIn1', icona: '♚', nome: 'Matto in 1', cosa: 'Una mossa sola e la partita finisce.' },
  '2': { li: 'mateIn2', icona: '♚', nome: 'Matto in 2', cosa: 'Due mosse tue e la partita finisce.' },
  '3': { li: 'mateIn3', icona: '♚', nome: 'Matto in 3', cosa: 'Tre mosse tue e la partita finisce.' },
  b: { li: 'backRankMate', icona: '🧱', nome: 'Matto in ultima riga', cosa: 'Il re è chiuso dietro i suoi pedoni.' },
  s: { li: 'skewer', icona: '🍢', nome: 'Infilate', cosa: 'Attacchi un pezzo importante: quando si sposta, prendi quello dietro.' },
  d: { li: 'discoveredAttack', icona: '🎭', nome: 'Attacchi di scoperta', cosa: 'Sposti un pezzo e si apre l\'attacco di quello che stava dietro.' },
  e: { li: 'deflection', icona: '🧲', nome: 'Deviazioni', cosa: 'Costringi un difensore a lasciare il suo posto.' },
  g: { li: 'capturingDefender', icona: '🛡️', nome: 'Togliere il difensore', cosa: 'Prendi il pezzo che difendeva, poi quello che difendeva resta solo.' },
  n: { li: 'advancedPawn', icona: '♟️', nome: 'Pedoni avanzati', cosa: 'Un pedone vicino alla promozione decide la partita.' },
  z: { li: 'endgame', icona: '🏁', nome: 'Finali', cosa: 'Pochi pezzi sulla scacchiera: ogni mossa conta.' },
};
export const ORDINE = [...'cfipt123bsdegnz'];   // come appaiono nell'elenco
// i file dei puzzle: puzzle/<inizio>.json = difficoltà da <inizio> a <inizio + 199>
export const FASCE = [400, 600, 800, 1000, 1200, 1400, 1600, 1800];
