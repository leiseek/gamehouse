const Game = require('../../server/models/Game');

describe('Game Model', () => {
  let game;

  beforeEach(() => {
    game = new Game({
      gameType: 'poker',
      gameId: 'TEST123',
      players: [],
      maxPlayers: 9
    });
  });

  test('should create a valid game', async () => {
    const savedGame = await game.save();
    expect(savedGame._id).toBeDefined();
    expect(savedGame.gameType).toBe('poker');
    expect(savedGame.gameId).toBe('TEST123');
  });

  test('should have valid game type', async () => {
    game.gameType = 'invalid';
    let error;
    try {
      await game.save();
    } catch (err) {
      error = err;
    }
    expect(error).toBeDefined();
  });

  test('should accept valid game types', async () => {
    const validTypes = ['poker', 'blackjack', 'mahjong', 'doudizhu', 'guandan', 'zhajinhua', 'baccarat'];
    
    for (const type of validTypes) {
      const newGame = new Game({
        gameType: type,
        gameId: `TEST${type}`,
        players: []
      });
      await newGame.save();
      expect(newGame.gameType).toBe(type);
    }
  });

  test('should add player to game', () => {
    const userId = new mongoose.Types.ObjectId();
    const player = game.addPlayer(userId, 1000);
    
    expect(player).toBeDefined();
    expect(player.userId).toEqual(userId);
    expect(player.chips).toBe(1000);
    expect(game.players.length).toBe(1);
  });

  test('should add players to available seats', () => {
    const userId1 = new mongoose.Types.ObjectId();
    const userId2 = new mongoose.Types.ObjectId();
    
    game.addPlayer(userId1, 1000);
    game.addPlayer(userId2, 1000);
    
    expect(game.players.length).toBe(2);
    expect(game.players[0].seat).toBe(0);
    expect(game.players[1].seat).toBe(1);
  });

  test('should not exceed max players', () => {
    game.maxPlayers = 2;
    
    game.addPlayer(new mongoose.Types.ObjectId(), 1000);
    game.addPlayer(new mongoose.Types.ObjectId(), 1000);
    
    const result = game.addPlayer(new mongoose.Types.ObjectId(), 1000);
    expect(result).toBeNull();
  });

  test('should get player by user ID', () => {
    const userId = new mongoose.Types.ObjectId();
    game.addPlayer(userId, 1000);
    
    const player = game.getPlayer(userId);
    expect(player).toBeDefined();
    expect(player.userId).toEqual(userId);
  });

  test('should get available seat', () => {
    expect(game.getAvailableSeat()).toBe(0);
    
    game.addPlayer(new mongoose.Types.ObjectId(), 1000);
    expect(game.getAvailableSeat()).toBe(1);
    
    game.addPlayer(new mongoose.Types.ObjectId(), 1000);
    expect(game.getAvailableSeat()).toBe(2);
  });

  test('should handle filled seats correctly', () => {
    game.maxPlayers = 3;
    
    game.addPlayer(new mongoose.Types.ObjectId(), 1000);
    game.addPlayer(new mongoose.Types.ObjectId(), 1000);
    game.addPlayer(new mongoose.Types.ObjectId(), 1000);
    
    expect(game.getAvailableSeat()).toBe(-1);
  });

  test('should check if game can start', () => {
    // Add 2 real players
    game.addPlayer(new mongoose.Types.ObjectId(), 1000);
    game.addPlayer(new mongoose.Types.ObjectId(), 1000);
    
    expect(game.canStart()).toBe(true);
  });

  test('should not start with 1 player', () => {
    game.addPlayer(new mongoose.Types.ObjectId(), 1000);
    
    expect(game.canStart()).toBe(false);
  });

  test('should not start if game already playing', () => {
    game.addPlayer(new mongoose.Types.ObjectId(), 1000);
    game.addPlayer(new mongoose.Types.ObjectId(), 1000);
    game.status = 'playing';
    
    expect(game.canStart()).toBe(false);
  });

  test('should have default pot and blinds', async () => {
    await game.save();
    expect(game.pot).toBe(0);
    expect(game.blinds.small).toBe(10);
    expect(game.blinds.big).toBe(20);
  });

  test('should handle game rounds', async () => {
    await game.save();
    const rounds = ['preflop', 'flop', 'turn', 'river', 'showdown', 'finished'];
    expect(rounds).toContain(game.round);
  });

  test('should have default settings', async () => {
    await game.save();
    expect(game.settings.timeLimit).toBe(30);
    expect(game.settings.autoStart).toBe(true);
    expect(game.settings.allowRebuy).toBe(true);
    expect(game.settings.maxRebuy).toBe(3);
  });

  test('should update timestamp on save', async () => {
    const savedGame = await game.save();
    expect(savedGame.createdAt).toBeDefined();
    expect(savedGame.updatedAt).toBeDefined();
  });

  test('should handle side pots', async () => {
    game.sidePots.push({ amount: 100, eligiblePlayers: ['player1', 'player2'] });
    await game.save();
    
    expect(game.sidePots.length).toBe(1);
    expect(game.sidePots[0].amount).toBe(100);
  });

  test('should track game winner', async () => {
    const winnerId = new mongoose.Types.ObjectId();
    game.winner = winnerId;
    game.status = 'finished';
    await game.save();
    
    expect(game.winner).toEqual(winnerId);
    expect(game.status).toBe('finished');
  });

  test('should track multiple winners', async () => {
    const winner1Id = new mongoose.Types.ObjectId();
    const winner2Id = new mongoose.Types.ObjectId();
    
    game.winners.push({
      userId: winner1Id,
      winAmount: 500,
      hand: 'flush'
    });
    game.winners.push({
      userId: winner2Id,
      winAmount: 500,
      hand: 'flush'
    });
    
    await game.save();
    
    expect(game.winners.length).toBe(2);
    expect(game.winners[0].winAmount).toBe(500);
  });

  test('should handle AI bots', async () => {
    game.aiBots.push({
      botId: 'BOT_001',
      seat: 5,
      chips: 1000,
      personality: 'aggressive'
    });
    
    await game.save();
    
    expect(game.aiBots.length).toBe(1);
    expect(game.aiBots[0].personality).toBe('aggressive');
  });

  test('should require unique gameId', async () => {
    await game.save();
    
    const duplicateGame = new Game({
      gameType: 'poker',
      gameId: 'TEST123',
      players: []
    });
    
    let error;
    try {
      await duplicateGame.save();
    } catch (err) {
      error = err;
    }
    expect(error).toBeDefined();
  });
});
