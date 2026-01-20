class CardDeck {
  constructor() {
    this.suits = ['spades', 'hearts', 'diamonds', 'clubs'];
    this.ranks = ['2', '3', '4', '5', '6', '7', '8', '9', '10', 'J', 'Q', 'K', 'A'];
    this.values = {
      '2': 2, '3': 3, '4': 4, '5': 5, '6': 6, '7': 7, '8': 8, '9': 9, '10': 10,
      'J': 11, 'Q': 12, 'K': 13, 'A': 14
    };
    this.deck = [];
    this.initializeDeck();
  }

  initializeDeck() {
    this.deck = [];
    for (let suit of this.suits) {
      for (let rank of this.ranks) {
        this.deck.push({
          suit,
          rank,
          value: this.values[rank]
        });
      }
    }
  }

  addJokers() {
    // Add small joker
    this.deck.push({
      suit: 'joker',
      rank: 'joker_small',
      value: 15
    });
    // Add big joker
    this.deck.push({
      suit: 'joker',
      rank: 'joker_big',
      value: 16
    });
  }

  shuffle() {
    for (let i = this.deck.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [this.deck[i], this.deck[j]] = [this.deck[j], this.deck[i]];
    }
  }

  deal() {
    return this.deck.pop();
  }

  dealCards(count) {
    const cards = [];
    for (let i = 0; i < count; i++) {
      cards.push(this.deal());
    }
    return cards;
  }

  getRemainingCards() {
    return this.deck.length;
  }

  // 重置牌堆
  reset() {
    this.initializeDeck();
    this.shuffle();
  }
}

module.exports = CardDeck;