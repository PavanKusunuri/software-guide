const g = new TicTacToe(3);
['0,0', '1,0', '0,1', '1,1'].forEach((m) => g.play(...m.split(',').map(Number)));
check('game continues until a line is complete', g.status === 'IN_PROGRESS' && g.current === 'X');
check('row win is detected on the third mark', g.play(0, 2) === 'WIN' && g.winner === 'X');
let over = false; try { g.play(2, 2); } catch (e) { over = true; }
check('no moves allowed after a win', over);
const d = new TicTacToe(3); [[0, 0], [0, 1], [1, 1], [0, 2], [2, 2]].forEach(([r, c]) => d.play(r, c));
check('diagonal win', d.winner === 'X');
const a = new TicTacToe(3); [[0, 2], [0, 0], [1, 1], [0, 1], [2, 0]].forEach(([r, c]) => a.play(r, c));
check('anti-diagonal win', a.winner === 'X');
const draw = new TicTacToe(3);
[[0, 0], [0, 1], [0, 2], [1, 1], [1, 0], [1, 2], [2, 1], [2, 0], [2, 2]].forEach(([r, c]) => draw.play(r, c));
check('full board without a line is a draw', draw.status === 'DRAW' && draw.winner === null);
let taken = false; const t = new TicTacToe(3); t.play(1, 1); try { t.play(1, 1); } catch (e) { taken = true; }
check('cannot play a taken cell', taken);
const big = new TicTacToe(5); for (let i = 0; i < 4; i++) { big.play(i, 0); big.play(i, 1); } 
check('works for larger boards (5x5)', big.play(4, 0) === 'WIN');
log(d.render());
