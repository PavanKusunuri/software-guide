// A general deck of cards, and Blackjack as one game on top of it.
const SUITS = ['♠', '♥', '♦', '♣'];
const RANKS = ['A', '2', '3', '4', '5', '6', '7', '8', '9', '10', 'J', 'Q', 'K'];

class Card {
  constructor(rank, suit) { this.rank = rank; this.suit = suit; Object.freeze(this); }
  toString() { return this.rank + this.suit; }
}

class Deck {
  constructor(random = Math.random) {  // pass a cryptographic source when it is about money
    this.random = random;
    this.cards = SUITS.flatMap((s) => RANKS.map((r) => new Card(r, s)));
  }
  shuffle() { // Fisher-Yates: every order is equally likely
    for (let i = this.cards.length - 1; i > 0; i -= 1) {
      const j = Math.floor(this.random() * (i + 1));
      [this.cards[i], this.cards[j]] = [this.cards[j], this.cards[i]];
    }
    return this;
  }
  deal() { if (!this.cards.length) throw new Error('the deck is empty'); return this.cards.pop(); }
  get left() { return this.cards.length; }
}

class Hand { // what every card game needs
  constructor() { this.cards = []; }
  add(card) { this.cards.push(card); return this; }
}

class BlackjackHand extends Hand { // only this class knows what a card is worth
  static worth(card) { return card.rank === 'A' ? 1 : ['J', 'Q', 'K'].includes(card.rank) ? 10 : Number(card.rank); }
  get score() {
    const low = this.cards.reduce((s, c) => s + BlackjackHand.worth(c), 0);
    const ace = this.cards.some((c) => c.rank === 'A');
    return ace && low + 10 <= 21 ? low + 10 : low; // at most one ace can count as 11
  }
  get isBust() { return this.score > 21; }
  get isBlackjack() { return this.cards.length === 2 && this.score === 21; }
}

class Blackjack {
  constructor(deck) {
    this.deck = deck; this.player = new BlackjackHand(); this.dealer = new BlackjackHand();
    for (let i = 0; i < 2; i += 1) { this.player.add(deck.deal()); this.dealer.add(deck.deal()); }
    this.over = this.player.isBlackjack || this.dealer.isBlackjack;
  }
  hit() {
    if (this.over) throw new Error('the round is over');
    this.player.add(this.deck.deal());
    if (this.player.isBust) this.over = true;
  }
  stand() {
    if (this.over) throw new Error('the round is over');
    while (this.dealer.score < 17) this.dealer.add(this.deck.deal()); // the dealer has no choice
    this.over = true;
  }
  get result() {
    if (!this.over) return 'running';
    const [p, d] = [this.player, this.dealer];
    if (p.isBust) return 'dealer';
    if (d.isBust) return 'player';
    if (p.isBlackjack !== d.isBlackjack) return p.isBlackjack ? 'player' : 'dealer';
    return p.score === d.score ? 'draw' : p.score > d.score ? 'player' : 'dealer';
  }
}
