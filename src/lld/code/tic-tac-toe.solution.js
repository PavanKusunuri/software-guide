// N x N tic-tac-toe with O(1) win detection using running counters.
class TicTacToe {
  constructor(n = 3, players = ['X', 'O']) {
    this.n = n; this.players = players; this.turn = 0; this.moves = 0; this.winner = null;
    this.grid = Array.from({ length: n }, () => Array(n).fill(null));
    // Counters per player: +1 for each mark in a row/column/diagonal. Reaching n means that line is complete.
    this.rows = players.map(() => Array(n).fill(0));
    this.cols = players.map(() => Array(n).fill(0));
    this.diag = players.map(() => 0);
    this.anti = players.map(() => 0);
  }
  get current() { return this.players[this.turn]; }
  get status() { return this.winner ? 'WIN' : this.moves === this.n * this.n ? 'DRAW' : 'IN_PROGRESS'; }
  play(r, c) {
    if (this.winner) throw new Error('game is over');
    if (r < 0 || c < 0 || r >= this.n || c >= this.n) throw new Error('out of bounds');
    if (this.grid[r][c]) throw new Error('cell taken');
    const p = this.turn;
    this.grid[r][c] = this.players[p]; this.moves++;
    if (++this.rows[p][r] === this.n || ++this.cols[p][c] === this.n) this.winner = this.players[p];
    if (r === c && ++this.diag[p] === this.n) this.winner = this.players[p];
    if (r + c === this.n - 1 && ++this.anti[p] === this.n) this.winner = this.players[p];
    if (!this.winner) this.turn = (this.turn + 1) % this.players.length;
    return this.status;
  }
  render() { return this.grid.map((row) => row.map((x) => x || '.').join(' ')).join('\n'); }
}
