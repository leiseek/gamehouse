const TexasHoldemGame = require('../../server/games/TexasHoldemGame');
const { v4: uuidv4 } = require('uuid');

describe('Texas Holdem Game', () => {
  let game;
  let playerId1;
  let playerId2;
  let playerId3;

  beforeEach(() => {
    game = new TexasHoldemGame('TEST001', {
      smallBlind: 10,
      bigBlind: 20,
      maxPlayers: 9
    });

    playerId1 = uuidv4();
    playerId2 = uuidv4();
    playerId3 = uuidv4();
  });

  test('should create a game with correct settings', () => {
    expect(game.gameId).toBe('TEST001');
    expect(game.blinds.small).toBe(10);
    expect(game.blinds.big).toBe(20);
    expect(game.players.length).toBe(0);
  });

  test('should add player to game', () => {
    const result = game.addPlayer(playerId1, 1000);
    expect(result.success).toBe(true);
    expect(game.players.length).toBe(1);
    expect(game.players[0].chips).toBe(1000);
  });

  test('should not add duplicate player', () => {
    game.addPlayer(playerId1, 1000);
    const result = game.addPlayer(playerId1, 1000);
    
    expect(result.success).toBe(false);
    expect(game.players.length).toBe(1);
  });

  test('should not exceed max players', () => {
    const maxPlayersGame = new TexasHoldemGame('TEST002', { maxPlayers: 2 });
    maxPlayersGame.addPlayer(playerId1, 1000);
    maxPlayersGame.addPlayer(playerId2, 1000);
    
    const result = maxPlayersGame.addPlayer(playerId3, 1000);
    expect(result.success).toBe(false);
  });

  test('should start game with minimum players', () => {
    game.addPlayer(playerId1, 1000);
    game.addPlayer(playerId2, 1000);
    
    const result = game.start();
    expect(result.success).toBe(true);
    expect(game.status).toBe('playing');
  });

  test('should not start game without minimum players', () => {
    game.addPlayer(playerId1, 1000);
    
    const result = game.start();
    expect(result.success).toBe(false);
    expect(game.status).toBe('waiting');
  });

  test('should deal cards to players when starting', () => {
    game.addPlayer(playerId1, 1000);
    game.addPlayer(playerId2, 1000);
    game.start();
    
    expect(game.players[0].cards.length).toBe(2);
    expect(game.players[1].cards.length).toBe(2);
  });

  test('should post blinds correctly', () => {
    game.addPlayer(playerId1, 1000);
    game.addPlayer(playerId2, 1000);
    game.start();
    
    const smallBlindPlayer = game.players.find(p => p.position === 'small_blind');
    const bigBlindPlayer = game.players.find(p => p.position === 'big_blind');
    
    expect(smallBlindPlayer.chips).toBe(990); // 1000 - 10
    expect(bigBlindPlayer.chips).toBe(980); // 1000 - 20
    expect(game.pot).toBe(30); // 10 + 20
  });

  test('should handle fold action', () => {
    game.addPlayer(playerId1, 1000);
    game.addPlayer(playerId2, 1000);
    game.start();
    
    const result = game.handleAction(playerId1, 'fold');
    expect(result.success).toBe(true);
    expect(game.players[0].status).toBe('folded');
  });

  test('should handle check action', () => {
    game.addPlayer(playerId1, 1000);
    game.addPlayer(playerId2, 1000);
    game.start();
    
    const result = game.handleAction(playerId1, 'check');
    expect(result.success).toBe(true);
  });

  test('should handle call action', () => {
    game.addPlayer(playerId1, 1000);
    game.addPlayer(playerId2, 1000);
    game.start();
    
    const result = game.handleAction(playerId1, 'call');
    expect(result.success).toBe(true);
    expect(game.players[0].chips).toBeLessThan(1000);
  });

  test('should handle raise action', () => {
    game.addPlayer(playerId1, 1000);
    game.addPlayer(playerId2, 1000);
    game.start();
    
    const result = game.handleAction(playerId1, 'raise', 50);
    expect(result.success).toBe(true);
    expect(game.currentBet).toBe(50);
  });

  test('should handle all-in action', () => {
    game.addPlayer(playerId1, 1000);
    game.addPlayer(playerId2, 1000);
    game.start();
    
    const result = game.handleAction(playerId1, 'allin');
    expect(result.success).toBe(true);
    expect(game.players[0].chips).toBe(0);
    expect(game.players[0].status).toBe('allin');
  });

  test('should deal community cards - flop', () => {
    game.addPlayer(playerId1, 1000);
    game.addPlayer(playerId2, 1000);
    game.start();
    
    // Simulate preflop round completion
    game.advanceRound();
    
    expect(game.communityCards.length).toBe(3);
    expect(game.round).toBe('flop');
  });

  test('should deal community cards - turn', () => {
    game.addPlayer(playerId1, 1000);
    game.addPlayer(playerId2, 1000);
    game.start();
    game.advanceRound(); // to flop
    game.advanceRound(); // to turn
    
    expect(game.communityCards.length).toBe(4);
    expect(game.round).toBe('turn');
  });

  test('should deal community cards - river', () => {
    game.addPlayer(playerId1, 1000);
    game.addPlayer(playerId2, 1000);
    game.start();
    game.advanceRound(); // to flop
    game.advanceRound(); // to turn
    game.advanceRound(); // to river
    
    expect(game.communityCards.length).toBe(5);
    expect(game.round).toBe('river');
  });

  test('should determine winner at showdown', () => {
    game.addPlayer(playerId1, 1000);
    game.addPlayer(playerId2, 1000);
    game.start();
    
    // Skip to showdown
    game.players.forEach(p => {
      if (p.userId !== playerId1) {
        p.status = 'folded';
      }
    });
    
    const result = game.determineWinner();
    expect(result.success).toBe(true);
    expect(result.winner).toBeDefined();
    expect(game.status).toBe('finished');
  });

  test('should award pot to winner', () => {
    game.addPlayer(playerId1, 1000);
    game.addPlayer(playerId2, 1000);
    game.start();
    
    // Fold player 2
    game.handleAction(playerId2, 'fold');
    game.handleAction(playerId1, 'fold');
    
    const result = game.determineWinner();
    
    expect(result.winner).toBe(playerId1);
    expect(game.players[0].chips).toBeGreaterThan(970); // Should have won the pot
  });

  test('should handle multiple betting rounds', () => {
    game.addPlayer(playerId1, 1000);
    game.addPlayer(playerId2, 1000);
    game.start();
    
    expect(game.round).toBe('preflop');
    
    game.handleAction(playerId1, 'call');
    game.handleAction(playerId2, 'call');
    game.advanceRound();
    
    expect(game.round).toBe('flop');
    expect(game.communityCards.length).toBe(3);
  });

  test('should track player bet amounts', () => {
    game.addPlayer(playerId1, 1000);
    game.addPlayer(playerId2, 1000);
    game.start();
    
    game.handleAction(playerId1, 'raise', 100);
    
    expect(game.players[0].betAmount).toBe(100);
    expect(game.pot).toBe(100 + 20 + 10); // raise + blinds
  });

  test('should handle side pots for all-in players', () => {
    game.addPlayer(playerId1, 50, 1000);  // Player with only 50 chips
    game.addPlayer(playerId2, 1000);
    game.addPlayer(playerId3, 1000);
    game.start();
    
    // Player 1 goes all-in
    game.handleAction(playerId1, 'allin');
    game.handleAction(playerId2, 'raise', 100);
    game.handleAction(playerId3, 'call');
    
    expect(game.sidePots.length).toBeGreaterThan(0);
  });

  test('should reset for next hand', () => {
    game.addPlayer(playerId1, 1000);
    game.addPlayer(playerId2, 1000);
    game.start();
    
    // Finish the hand
    game.players[1].status = 'folded';
    game.determineWinner();
    
    game.nextHand();
    
    expect(game.round).toBe('preflop');
    expect(game.communityCards.length).toBe(0);
    expect(game.players.every(p => p.status !== 'folded')).toBe(true);
  });

  test('should rotate dealer position', () => {
    game.addPlayer(playerId1, 1000);
    game.addPlayer(playerId2, 1000);
    game.addPlayer(playerId3, 1000);
    game.start();
    
    const originalDealer = game.dealerPosition;
    game.nextHand();
    
    expect(game.dealerPosition).not.toBe(originalDealer);
  });

  test('should validate player actions', () => {
    game.addPlayer(playerId1, 1000);
    game.addPlayer(playerId2, 1000);
    game.start();
    
    // Try to act when not your turn
    const result = game.handleAction(playerId2, 'call');
    expect(result.success).toBe(false);
  });

  test('should not allow invalid raise amounts', () => {
    game.addPlayer(playerId1, 1000);
    game.addPlayer(playerId2, 1000);
    game.start();
    
    const result = game.handleAction(playerId1, 'raise', 5); // Less than min raise
    expect(result.success).toBe(false);
  });

  test('should handle timeout and auto-fold', () => {
    game.addPlayer(playerId1, 1000);
    game.addPlayer(playerId2, 1000);
    game.start();
    
    // Simulate timeout
    game.handleTimeout(playerId1);
    
    expect(game.players[0].status).toBe('folded');
  });
});
