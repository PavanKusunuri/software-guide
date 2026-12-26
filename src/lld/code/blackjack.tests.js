const hand = (...ranks) => ranks.reduce((h, r) => h.add(new Card(r, '♠')), new BlackjackHand());
// a deck that deals the given ranks in this order
const stacked = (...ranks) => { const d = new Deck(); d.cards = ranks.map((r) => new Card(r, '♥')).reverse(); return d; };

const d = new Deck();
check('52 different cards', new Set(d.cards.map(String)).size === 52);
d.shuffle();
check('shuffling loses nothing', new Set(d.cards.map(String)).size === 52);
d.deal();
check('dealing removes a card', d.left === 51);

check('ace counts 11 if it fits', hand('A', '6').score === 17);
check('ace counts 1 if it must', hand('A', '6', 'K').score === 17);
check('two aces are 12', hand('A', 'A').score === 12);
check('three cards with 21 are not a blackjack', hand('7', '7', '7').score === 21 && !hand('7', '7', '7').isBlackjack);

let g = new Blackjack(stacked('A', '9', 'K', '9')); // player A K, dealer 9 9
check('blackjack wins at once', g.over && g.result === 'player');
g = new Blackjack(stacked('10', '9', '6', '8', 'K')); // player 16, dealer 17
g.hit();
check('over 21 loses', g.result === 'dealer');
g = new Blackjack(stacked('10', '10', '9', '6', 'Q')); // player 19, dealer 16 draws a queen
g.stand();
check('dealer draws below 17 and busts', g.dealer.isBust && g.result === 'player');
let threw = false; try { g.hit(); } catch (e) { threw = true; }
check('no move after the end', threw);
g = new Blackjack(stacked('10', '10', '8', '8'));
g.stand();
check('equal scores are a draw', g.result === 'draw');

// fairness: where does the first card end up?
const spot = new Array(52).fill(0);
for (let i = 0; i < 5200; i++) { const x = new Deck(); const first = x.cards[0]; x.shuffle(); spot[x.cards.indexOf(first)]++; }
check('every place is roughly equally likely', Math.min(...spot) > 50 && Math.max(...spot) < 160);
log('places of the first card, least and most often:', Math.min(...spot), Math.max(...spot));
