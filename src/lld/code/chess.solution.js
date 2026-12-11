// Chess move validation (no castling or en passant) with check detection.
// Each piece type is a small movement rule (Strategy); the board handles blocking, captures and turns.
const DIRS = { rook: [[1, 0], [-1, 0], [0, 1], [0, -1]], bishop: [[1, 1], [1, -1], [-1, 1], [-1, -1]] };
DIRS.queen = [...DIRS.rook, ...DIRS.bishop];
const KNIGHT = [[1, 2], [2, 1], [-1, 2], [-2, 1], [1, -2], [2, -1], [-1, -2], [-2, -1]];

const RULES = {
  // each rule returns the squares a piece can reach, given a function to read the board
  slide: (dirs) => (b, r, c, color) => {
    const out = [];
    for (const [dr, dc] of dirs) {
      for (let nr = r + dr, nc = c + dc; b.inside(nr, nc); nr += dr, nc += dc) {
        const t = b.at(nr, nc);
        if (!t) { out.push([nr, nc]); continue; }
        if (t.color !== color) out.push([nr, nc]); // capture, then stop
        break;                                     // blocked either way
      }
    }
    return out;
  },
  step: (offsets) => (b, r, c, color) => offsets.map(([dr, dc]) => [r + dr, c + dc]).filter(([nr, nc]) => b.inside(nr, nc) && b.at(nr, nc)?.color !== color),
  pawn: (b, r, c, color) => {
    const dir = color === 'white' ? 1 : -1, start = color === 'white' ? 1 : 6, out = [];
    if (b.inside(r + dir, c) && !b.at(r + dir, c)) {
      out.push([r + dir, c]);
      if (r === start && !b.at(r + 2 * dir, c)) out.push([r + 2 * dir, c]);
    }
    for (const dc of [-1, 1]) { const t = b.inside(r + dir, c + dc) && b.at(r + dir, c + dc); if (t && t.color !== color) out.push([r + dir, c + dc]); }
    return out;
  },
};
RULES.rook = RULES.slide(DIRS.rook); RULES.bishop = RULES.slide(DIRS.bishop); RULES.queen = RULES.slide(DIRS.queen);
RULES.knight = RULES.step(KNIGHT); RULES.king = RULES.step(DIRS.queen);

const sq = (s) => [Number(s[1]) - 1, s.charCodeAt(0) - 97]; // 'e2' -> [row 1, col 4]

class Board {
  // rows: 8 strings from rank 8 down to rank 1; uppercase = white, lowercase = black, '.' = empty (p r n b q k)
  constructor(rows) {
    this.g = Array.from({ length: 8 }, () => Array(8).fill(null));
    rows.forEach((line, i) => [...line].forEach((ch, c) => {
      if (ch === '.') return;
      const type = { p: 'pawn', r: 'rook', n: 'knight', b: 'bishop', q: 'queen', k: 'king' }[ch.toLowerCase()];
      this.g[7 - i][c] = { type, color: ch === ch.toUpperCase() ? 'white' : 'black' };
    }));
  }
  inside(r, c) { return r >= 0 && r < 8 && c >= 0 && c < 8; }
  at(r, c) { return this.g[r][c]; }
  reach(r, c) { const p = this.at(r, c); return p ? RULES[p.type](this, r, c, p.color) : []; }
  kingOf(color) { for (let r = 0; r < 8; r++) for (let c = 0; c < 8; c++) { const p = this.at(r, c); if (p && p.type === 'king' && p.color === color) return [r, c]; } }
  inCheck(color) {
    const k = this.kingOf(color); if (!k) return false; // test positions may omit a king
    const [kr, kc] = k;
    for (let r = 0; r < 8; r++) for (let c = 0; c < 8; c++) {
      const p = this.at(r, c);
      if (p && p.color !== color && this.reach(r, c).some(([a, b]) => a === kr && b === kc)) return true;
    }
    return false;
  }
  _apply(from, to) { const saved = [this.g[to[0]][to[1]], this.g[from[0]][from[1]]]; this.g[to[0]][to[1]] = saved[1]; this.g[from[0]][from[1]] = null; return saved; }
  _undo(from, to, saved) { this.g[to[0]][to[1]] = saved[0]; this.g[from[0]][from[1]] = saved[1]; }
  legal(from, to) { // pseudo-legal AND does not leave own king in check
    const p = this.at(...from); if (!p) return false;
    if (!this.reach(...from).some(([r, c]) => r === to[0] && c === to[1])) return false;
    const saved = this._apply(from, to); const ok = !this.inCheck(p.color); this._undo(from, to, saved); return ok;
  }
}

class Game {
  constructor(rows = ['rnbqkbnr', 'pppppppp', '........', '........', '........', '........', 'PPPPPPPP', 'RNBQKBNR']) { this.board = new Board(rows); this.turn = 'white'; }
  move(a, b) {
    const from = sq(a), to = sq(b), p = this.board.at(...from);
    if (!p) throw new Error('no piece on ' + a);
    if (p.color !== this.turn) throw new Error("it is " + this.turn + "'s turn");
    if (!this.board.legal(from, to)) throw new Error('illegal move ' + a + b);
    this.board._apply(from, to);
    if (p.type === 'pawn' && (to[0] === 7 || to[0] === 0)) this.board.g[to[0]][to[1]] = { type: 'queen', color: p.color }; // auto-promote
    this.turn = this.turn === 'white' ? 'black' : 'white';
    return this.board.inCheck(this.turn) ? 'check' : 'ok';
  }
}
