const CardDeck = require('../../server/utils/CardDeck');

describe('CardDeck', () => {
  let deck;

  beforeEach(() => {
    deck = new CardDeck();
  });

  test('should create a standard 52-card deck', () => {
    expect(deck.cards.length).toBe(52);
  });

  test('should have all 4 suits', () => {
    const suits = [...new Set(deck.cards.map(card => card.suit))];
    expect(suits.length).toBe(4);
    expect(suits).toContain('hearts');
    expect(suits).toContain('diamonds');
    expect(suits).toContain('clubs');
    expect(suits).toContain('spades');
  });

  test('should have all 13 ranks', () => {
    const ranks = [...new Set(deck.cards.map(card => card.rank))];
    expect(ranks.length).toBe(13);
    expect(ranks).toContain('A');
    expect(ranks).toContain('K');
    expect(ranks).toContain('2');
  });

  test('should deal specified number of cards', () => {
    const cards = deck.dealCards(5);
    expect(cards.length).toBe(5);
    expect(deck.cards.length).toBe(47); // 52 - 5
  });

  test('should deal single card', () => {
    const card = deck.deal();
    expect(card).toBeDefined();
    expect(deck.cards.length).toBe(51);
  });

  test('should shuffle deck', () => {
    const originalCards = [...deck.cards];
    deck.shuffle();
    
    // After shuffle, cards should be in different order
    expect(deck.cards).not.toEqual(originalCards);
  });

  test('should maintain same cards after shuffle', () => {
    const beforeShuffle = deck.cards.map(c => `${c.rank}${c.suit}`).sort();
    deck.shuffle();
    const afterShuffle = deck.cards.map(c => `${c.rank}${c.suit}`).sort();
    
    expect(beforeShuffle).toEqual(afterShuffle);
  });

  test('should reset deck', () => {
    deck.dealCards(10);
    expect(deck.cards.length).toBe(42);
    
    deck.reset();
    expect(deck.cards.length).toBe(52);
  });

  test('should deal cards without duplicates', () => {
    const dealtCards = [];
    for (let i = 0; i < 52; i++) {
      dealtCards.push(deck.deal());
    }
    
    const uniqueCards = new Set(dealtCards.map(c => `${c.rank}${c.suit}`));
    expect(uniqueCards.size).toBe(52);
  });

  test('should throw error when dealing from empty deck', () => {
    // Deal all cards
    for (let i = 0; i < 52; i++) {
      deck.deal();
    }
    
    expect(() => deck.deal()).toThrow();
  });

  test('should have correct card values', () => {
    const two = deck.cards.find(c => c.rank === '2');
    expect(two.value).toBe(2);
    
    const jack = deck.cards.find(c => c.rank === 'J');
    expect(jack.value).toBe(11);
    
    const queen = deck.cards.find(c => c.rank === 'Q');
    expect(queen.value).toBe(12);
    
    const king = deck.cards.find(c => c.rank === 'K');
    expect(king.value).toBe(13);
    
    const ace = deck.cards.find(c => c.rank === 'A');
    expect(ace.value).toBe(14);
  });

  test('should deal cards from top of deck', () => {
    const topCard = deck.cards[0];
    const dealtCard = deck.deal();
    
    expect(dealtCard.rank).toBe(topCard.rank);
    expect(dealtCard.suit).toBe(topCard.suit);
  });

  test('should handle multiple deal operations', () => {
    const hand1 = deck.dealCards(2);
    const hand2 = deck.dealCards(2);
    const hand3 = deck.dealCards(3);
    
    expect(hand1.length).toBe(2);
    expect(hand2.length).toBe(2);
    expect(hand3.length).toBe(3);
    expect(deck.cards.length).toBe(45);
  });

  test('should maintain deck integrity through multiple resets', () => {
    for (let i = 0; i < 5; i++) {
      deck.dealCards(10);
      deck.reset();
    }
    
    expect(deck.cards.length).toBe(52);
  });
});
