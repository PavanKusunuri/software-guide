const tryMove = (g, a, b) => { try { return g.move(a, b); } catch (e) { return 'ERR:' + e.message; } };
const g = new Game();
check('pawn may advance two squares from its start', tryMove(g, 'e2', 'e4') === 'ok');
check('turns alternate (white cannot move twice)', tryMove(g, 'd2', 'd4').startsWith('ERR'));
check('knight jumps over pieces', tryMove(g, 'g8', 'f6') === 'ok');
check('bishop path blocked by an own piece is illegal', tryMove(new Game(), 'c1', 'e3').startsWith('ERR'));
const g2 = new Game(); g2.move('e2', 'e4'); g2.move('e7', 'e5');
check('pawns cannot capture straight ahead', tryMove(g2, 'e4', 'e5').startsWith('ERR'));

// Custom position: white king on e1 attacked by a black rook on e8 -> check
const pos = new Game(['....r...', '........', '........', '........', '........', '........', '........', '....K...']);
check('rook gives check along an open file', pos.board.inCheck('white') === true);
check('a move that leaves the king in check is illegal', tryMove(pos, 'e1', 'e2').startsWith('ERR'));
check('stepping out of the file is legal', tryMove(pos, 'e1', 'd1') === 'ok');
const pin = new Game(['....r...', '........', '........', '........', '........', '....B...', '........', '....K...']);
check('a pinned bishop cannot leave the line', tryMove(pin, 'e3', 'd4').startsWith('ERR'));
const promo = new Game(['........', '..P.....', '........', '........', '........', '........', '........', 'k.K.....']);
promo.move('c7', 'c8');
check('pawn auto-promotes to a queen on the last rank', promo.board.at(7, 2).type === 'queen');
