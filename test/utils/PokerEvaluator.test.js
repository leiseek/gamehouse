const PokerEvaluator = require('../../server/utils/PokerEvaluator');

describe('PokerEvaluator', () => {
  let evaluator;

  beforeEach(() => {
    evaluator = new PokerEvaluator();
  });

  test('should detect high card', () => {
    const cards = [
      { rank: '2', suit: 'hearts', value: 2 },
      { rank: '5', suit: 'diamonds', value: 5 },
      { rank: '8', suit: 'clubs', value: 8 },
      { rank: 'K', suit: 'spades', value: 13 },
      { rank: 'A', suit: 'hearts', value: 14 }
    ];
    
    const result = evaluator.evaluateHand(cards);
    expect(result.rank).toBe('high card');
    expect(result.score).toBeGreaterThan(0);
  });

  test('should detect one pair', () => {
    const cards = [
      { rank: 'K', suit: 'hearts', value: 13 },
      { rank: 'K', suit: 'diamonds', value: 13 },
      { rank: '5', suit: 'clubs', value: 5 },
      { rank: '8', suit: 'spades', value: 8 },
      { rank: '2', suit: 'hearts', value: 2 }
    ];
    
    const result = evaluator.evaluateHand(cards);
    expect(result.rank).toBe('one pair');
  });

  test('should detect two pairs', () => {
    const cards = [
      { rank: 'K', suit: 'hearts', value: 13 },
      { rank: 'K', suit: 'diamonds', value: 13 },
      { rank: '8', suit: 'clubs', value: 8 },
      { rank: '8', suit: 'spades', value: 8 },
      { rank: '2', suit: 'hearts', value: 2 }
    ];
    
    const result = evaluator.evaluateHand(cards);
    expect(result.rank).toBe('two pairs');
  });

  test('should detect three of a kind', () => {
    const cards = [
      { rank: 'K', suit: 'hearts', value: 13 },
      { rank: 'K', suit: 'diamonds', value: 13 },
      { rank: 'K', suit: 'clubs', value: 13 },
      { rank: '8', suit: 'spades', value: 8 },
      { rank: '2', suit: 'hearts', value: 2 }
    ];
    
    const result = evaluator.evaluateHand(cards);
    expect(result.rank).toBe('three of a kind');
  });

  test('should detect straight', () => {
    const cards = [
      { rank: '5', suit: 'hearts', value: 5 },
      { rank: '6', suit: 'diamonds', value: 6 },
      { rank: '7', suit: 'clubs', value: 7 },
      { rank: '8', suit: 'spades', value: 8 },
      { rank: '9', suit: 'hearts', value: 9 }
    ];
    
    const result = evaluator.evaluateHand(cards);
    expect(result.rank).toBe('straight');
  });

  test('should detect wheel straight (A-2-3-4-5)', () => {
    const cards = [
      { rank: 'A', suit: 'hearts', value: 14 },
      { rank: '2', suit: 'diamonds', value: 2 },
      { rank: '3', suit: 'clubs', value: 3 },
      { rank: '4', suit: 'spades', value: 4 },
      { rank: '5', suit: 'hearts', value: 5 }
    ];
    
    const result = evaluator.evaluateHand(cards);
    expect(result.rank).toBe('straight');
  });

  test('should detect flush', () => {
    const cards = [
      { rank: '2', suit: 'hearts', value: 2 },
      { rank: '5', suit: 'hearts', value: 5 },
      { rank: '8', suit: 'hearts', value: 8 },
      { rank: 'K', suit: 'hearts', value: 13 },
      { rank: 'A', suit: 'hearts', value: 14 }
    ];
    
    const result = evaluator.evaluateHand(cards);
    expect(result.rank).toBe('flush');
  });

  test('should detect full house', () => {
    const cards = [
      { rank: 'K', suit: 'hearts', value: 13 },
      { rank: 'K', suit: 'diamonds', value: 13 },
      { rank: 'K', suit: 'clubs', value: 13 },
      { rank: '8', suit: 'spades', value: 8 },
      { rank: '8', suit: 'hearts', value: 8 }
    ];
    
    const result = evaluator.evaluateHand(cards);
    expect(result.rank).toBe('full house');
  });

  test('should detect four of a kind', () => {
    const cards = [
      { rank: 'K', suit: 'hearts', value: 13 },
      { rank: 'K', suit: 'diamonds', value: 13 },
      { rank: 'K', suit: 'clubs', value: 13 },
      { rank: 'K', suit: 'spades', value: 13 },
      { rank: '2', suit: 'hearts', value: 2 }
    ];
    
    const result = evaluator.evaluateHand(cards);
    expect(result.rank).toBe('four of a kind');
  });

  test('should detect straight flush', () => {
    const cards = [
      { rank: '5', suit: 'hearts', value: 5 },
      { rank: '6', suit: 'hearts', value: 6 },
      { rank: '7', suit: 'hearts', value: 7 },
      { rank: '8', suit: 'hearts', value: 8 },
      { rank: '9', suit: 'hearts', value: 9 }
    ];
    
    const result = evaluator.evaluateHand(cards);
    expect(result.rank).toBe('straight flush');
  });

  test('should detect royal flush', () => {
    const cards = [
      { rank: '10', suit: 'hearts', value: 10 },
      { rank: 'J', suit: 'hearts', value: 11 },
      { rank: 'Q', suit: 'hearts', value: 12 },
      { rank: 'K', suit: 'hearts', value: 13 },
      { rank: 'A', suit: 'hearts', value: 14 }
    ];
    
    const result = evaluator.evaluateHand(cards);
    expect(result.rank).toBe('royal flush');
  });

  test('should get best 5 cards from 7 cards', () => {
    const cards = [
      { rank: 'A', suit: 'hearts', value: 14 },
      { rank: 'K', suit: 'hearts', value: 13 },
      { rank: 'Q', suit: 'hearts', value: 12 },
      { rank: 'J', suit: 'hearts', value: 11 },
      { rank: '10', suit: 'hearts', value: 10 },
      { rank: '9', suit: 'hearts', value: 9 },
      { rank: '2', suit: 'diamonds', value: 2 }
    ];
    
    const result = evaluator.getBestHand(cards);
    expect(result.rank).toBe('royal flush');
    expect(result.cards.length).toBe(5);
  });

  test('should compare hands correctly - royal flush vs straight flush', () => {
    const royalFlush = [
      { rank: 'A', suit: 'hearts', value: 14 },
      { rank: 'K', suit: 'hearts', value: 13 },
      { rank: 'Q', suit: 'hearts', value: 12 },
      { rank: 'J', suit: 'hearts', value: 11 },
      { rank: '10', suit: 'hearts', value: 10 }
    ];
    
    const straightFlush = [
      { rank: '9', suit: 'hearts', value: 9 },
      { rank: '8', suit: 'hearts', value: 8 },
      { rank: '7', suit: 'hearts', value: 7 },
      { rank: '6', suit: 'hearts', value: 6 },
      { rank: '5', suit: 'hearts', value: 5 }
    ];
    
    const royalResult = evaluator.evaluateHand(royalFlush);
    const straightResult = evaluator.evaluateHand(straightFlush);
    
    expect(royalResult.score).toBeGreaterThan(straightResult.score);
  });

  test('should handle empty cards', () => {
    const result = evaluator.evaluateHand([]);
    expect(result.rank).toBe('high card');
  });

  test('should handle less than 5 cards', () => {
    const cards = [
      { rank: 'A', suit: 'hearts', value: 14 },
      { rank: 'K', suit: 'diamonds', value: 13 },
      { rank: 'Q', suit: 'clubs', value: 12 }
    ];
    
    const result = evaluator.evaluateHand(cards);
    expect(result.rank).toBe('high card');
  });

  test('should return hand description', () => {
    const cards = [
      { rank: 'K', suit: 'hearts', value: 13 },
      { rank: 'K', suit: 'diamonds', value: 13 },
      { rank: '8', suit: 'clubs', value: 8 },
      { rank: '8', suit: 'spades', value: 8 },
      { rank: '2', suit: 'hearts', value: 2 }
    ];
    
    const result = evaluator.evaluateHand(cards);
    expect(result.rank).toBeDefined();
    expect(result.score).toBeGreaterThan(0);
    expect(result.cards).toBeDefined();
  });
});
