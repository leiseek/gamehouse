const CardDeck = require('../utils/CardDeck');
const PokerEvaluator = require('../utils/PokerEvaluator');

class ZhaJinhuaGame {
  constructor(gameId, settings = {}) {
    this.gameId = gameId;
    this.gameType = 'zhajinhua';
    this.players = [];
    this.maxPlayers = settings.maxPlayers || 5;
    this.status = 'waiting';
    this.deck = new CardDeck();
    this.currentPlayerIndex = 0;
    this.pot = 0;
    this.currentBet = 0;
    this.evaluator = new PokerEvaluator();
    this.round = 0;
    this.hasLooked = new Map(); // Track which players have looked at their cards
    this.settings = {
      ante: settings.ante || 10,
      maxRounds: settings.maxRounds || 10,
      ...settings
    };
    
    console.log(`🎲 炸金花游戏创建: ${gameId}`);
  }

  addPlayer(userId, chips = 1000) {
    if (this.players.length >= this.maxPlayers) {
      return { success: false, message: '游戏已满' };
    }

    const existingPlayer = this.players.find(p => p.userId === userId);
    if (existingPlayer) {
      return { success: false, message: '玩家已在游戏中' };
    }

    const player = {
      userId,
      chips,
      cards: [],
      status: 'playing',
      betAmount: 0,
      currentRoundBet: 0,
      hasFolded: false
    };

    this.players.push(player);
    console.log(`👤 玩家加入炸金花游戏: ${userId} (${this.players.length}/${this.maxPlayers})`);

    return { success: true, player };
  }

  start() {
    if (this.players.length < 2) {
      return { success: false, message: '至少需要2名玩家' };
    }

    this.status = 'playing';
    this.deck.reset();
    this.deck.shuffle();

    // Deal 3 cards to each player
    this.players.forEach(player => {
      player.cards = this.deck.dealCards(3);
      player.status = 'playing';
      player.hasFolded = false;
      player.betAmount = 0;
      player.currentRoundBet = 0;
      this.hasLooked.set(player.userId, false);
    });

    // Post ante
    this.players.forEach(player => {
      if (player.chips >= this.settings.ante) {
        player.chips -= this.settings.ante;
        player.betAmount = this.settings.ante;
        player.currentRoundBet = this.settings.ante;
      }
    });

    this.pot = this.players.length * this.settings.ante;
    this.currentBet = this.settings.ante;
    this.round = 1;

    // Random starting player
    this.currentPlayerIndex = Math.floor(Math.random() * this.players.length);

    console.log(`🃏 炸金花游戏开始，${this.players.length}名玩家，底注: ${this.settings.ante}`);
    return { success: true, pot: this.pot };
  }

  lookCards(userId) {
    const player = this.players.find(p => p.userId === userId);
    if (!player) {
      return { success: false, message: '玩家不存在' };
    }

    if (this.hasLooked.get(userId)) {
      return { success: false, message: '已经看过牌了' };
    }

    this.hasLooked.set(userId, true);
    
    // When you look at cards, you need to bet double
    const hand = this.evaluator.evaluateHand(player.cards);
    
    return { 
      success: true, 
      cards: player.cards,
      hand: hand
    };
  }

  bet(userId, amount) {
    const playerIndex = this.players.findIndex(p => p.userId === userId);
    if (playerIndex === -1) {
      return { success: false, message: '玩家不存在' };
    }

    if (playerIndex !== this.currentPlayerIndex) {
      return { success: false, message: '不是您的回合' };
    }

    const player = this.players[playerIndex];
    
    if (player.hasFolded) {
      return { success: false, message: '已弃牌' };
    }

    const hasLooked = this.hasLooked.get(userId);
    const minBet = hasLooked ? this.currentBet * 2 : this.currentBet;
    
    if (amount < minBet) {
      return { success: false, message: `至少需要下注 ${minBet}` };
    }

    if (amount > player.chips) {
      return { success: false, message: '筹码不足' };
    }

    // Place bet
    player.chips -= amount;
    player.currentRoundBet = amount;
    player.betAmount += amount;
    this.pot += amount;
    this.currentBet = amount;

    console.log(`💰 玩家 ${userId} 下注 ${amount}，底池: ${this.pot}`);

    // Next player
    this.nextPlayer();

    // Check if round complete
    if (this.isRoundComplete()) {
      this.nextRound();
    }

    return { success: true, pot: this.pot };
  }

  fold(userId) {
    const playerIndex = this.players.findIndex(p => p.userId === userId);
    if (playerIndex === -1) {
      return { success: false, message: '玩家不存在' };
    }

    if (playerIndex !== this.currentPlayerIndex) {
      return { success: false, message: '不是您的回合' };
    }

    const player = this.players[playerIndex];
    player.hasFolded = true;
    player.status = 'folded';

    console.log(`🚫 玩家 ${userId} 弃牌`);

    // Check if only one player left
    const activePlayers = this.players.filter(p => !p.hasFolded);
    if (activePlayers.length === 1) {
      this.endGame(activePlayers[0].userId);
      return { success: true, winner: activePlayers[0].userId };
    }

    // Next player
    this.nextPlayer();

    // Check if round complete
    if (this.isRoundComplete()) {
      this.nextRound();
    }

    return { success: true };
  }

  compare(userId) {
    const playerIndex = this.players.findIndex(p => p.userId === userId);
    if (playerIndex === -1) {
      return { success: false, message: '玩家不存在' };
    }

    if (playerIndex !== this.currentPlayerIndex) {
      return { success: false, message: '不是您的回合' };
    }

    const player = this.players[playerIndex];
    const hasLooked = this.hasLooked.get(userId);
    
    // Only can compare if you've looked at cards
    if (!hasLooked) {
      return { success: false, message: '必须先看牌才能比牌' };
    }

    // Pay compare fee (double current bet)
    const compareCost = this.currentBet * 2;
    if (player.chips < compareCost) {
      return { success: false, message: '筹码不足以比牌' };
    }

    player.chips -= compareCost;
    this.pot += compareCost;

    // Find next active player to compare with
    let compareWithIndex = (playerIndex + 1) % this.players.length;
    while (this.players[compareWithIndex].hasFolded) {
      compareWithIndex = (compareWithIndex + 1) % this.players.length;
    }

    const compareWith = this.players[compareWithIndex];
    
    // Compare hands
    const playerHand = this.evaluator.evaluateHand(player.cards);
    const opponentHand = this.evaluator.evaluateHand(compareWith.cards);

    console.log(`⚔️ 玩家 ${userId} 与 ${compareWith.userId} 比牌`);

    if (playerHand.score > opponentHand.score) {
      compareWith.hasFolded = true;
      compareWith.status = 'folded';
      console.log(`🎯 玩家 ${userId} 获胜，${compareWith.userId} 出局`);
    } else {
      player.hasFolded = true;
      player.status = 'folded';
      console.log(`🎯 玩家 ${compareWith.userId} 获胜，${userId} 出局`);
    }

    // Check if only one player left
    const activePlayers = this.players.filter(p => !p.hasFolded);
    if (activePlayers.length === 1) {
      this.endGame(activePlayers[0].userId);
      return { success: true, winner: activePlayers[0].userId };
    }

    // Next player
    this.nextPlayer();

    return { success: true };
  }

  nextPlayer() {
    do {
      this.currentPlayerIndex = (this.currentPlayerIndex + 1) % this.players.length;
    } while (this.players[this.currentPlayerIndex].hasFolded);
  }

  isRoundComplete() {
    const activePlayers = this.players.filter(p => !p.hasFolded);
    if (activePlayers.length <= 1) return false;

    // Check if all active players have bet the same amount this round
    const currentRoundBets = activePlayers.map(p => p.currentRoundBet);
    return currentRoundBets.every(bet => bet === this.currentBet);
  }

  nextRound() {
    this.round++;
    this.currentBet = this.settings.ante;
    
    // Reset round bets
    this.players.forEach(p => {
      p.currentRoundBet = 0;
    });

    console.log(`📊 第 ${this.round} 轮开始`);

    // Check max rounds
    if (this.round > this.settings.maxRounds) {
      this.showdown();
    }
  }

  showdown() {
    console.log(`🎲 摊牌阶段`);
    
    const activePlayers = this.players.filter(p => !p.hasFolded);
    
    if (activePlayers.length === 1) {
      this.endGame(activePlayers[0].userId);
      return;
    }

    // Evaluate all hands and find winner
    let winner = null;
    let bestScore = -1;
    let bestHand = null;

    activePlayers.forEach(player => {
      const hand = this.evaluator.evaluateHand(player.cards);
      if (hand.score > bestScore) {
        bestScore = hand.score;
        winner = player;
        bestHand = hand;
      }
    });

    console.log(`🏆 获胜者: ${winner.userId}, 牌型: ${bestHand.rank}`);

    this.endGame(winner.userId, bestHand);
  }

  endGame(winnerId, winningHand = null) {
    this.status = 'finished';
    const winner = this.players.find(p => p.userId === winnerId);
    
    if (winner) {
      winner.chips += this.pot;
      console.log(`🏆 游戏结束，${winnerId} 赢得 ${this.pot} 筹码`);
    }

    this.winner = winnerId;
    this.winningHand = winningHand;
  }

  getGameState() {
    return {
      gameId: this.gameId,
      gameType: this.gameType,
      status: this.status,
      players: this.players.map(p => ({
        userId: p.userId,
        chips: p.chips,
        cardCount: p.cards.length,
        status: p.status,
        betAmount: p.betAmount,
        hasFolded: p.hasFolded,
        hasLooked: this.hasLooked.get(p.userId)
      })),
      currentPlayerIndex: this.currentPlayerIndex,
      pot: this.pot,
      currentBet: this.currentBet,
      round: this.round,
      winner: this.winner
    };
  }
}

module.exports = ZhaJinhuaGame;
