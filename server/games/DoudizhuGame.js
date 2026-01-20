const CardDeck = require('../utils/CardDeck');

class DoudizhuGame {
  constructor(gameId, settings = {}) {
    this.gameId = gameId;
    this.gameType = 'doudizhu';
    this.players = [];
    this.maxPlayers = 3;
    this.status = 'waiting';
    this.landlord = null;
    this.deck = new CardDeck();
    this.landlordCards = [];
    this.currentPlayerIndex = 0;
    this.lastPlay = null;
    this.lastPlayerIndex = -1;
    this.passCount = 0;
    this.pot = 0;
    this.settings = {
      baseScore: settings.baseScore || 1,
      maxPlayers: 3,
      ...settings
    };
    
    // Remove jokers from deck for standard deck, but for Doudizhu we need jokers
    this.deck.addJokers();
    console.log(`🃏 斗地主游戏创建: ${gameId}`);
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
      role: 'peasant', // landlord or peasant
      status: 'waiting',
      bid: 0
    };

    this.players.push(player);
    console.log(`👤 玩家加入斗地主游戏: ${userId} (${this.players.length}/3)`);

    if (this.players.length === this.maxPlayers) {
      this.dealCards();
    }

    return { success: true, player };
  }

  dealCards() {
    this.deck.reset();
    this.deck.addJokers();
    this.deck.shuffle();

    // Deal 17 cards to each player
    this.players.forEach(player => {
      player.cards = this.deck.dealCards(17);
      this.sortCards(player.cards);
    });

    // Keep 3 cards for landlord
    this.landlordCards = this.deck.dealCards(3);

    this.status = 'bidding';
    console.log(`🃏 发牌完成，开始叫地主`);
    return { success: true, landlordCards: this.landlordCards };
  }

  sortCards(cards) {
    // Sort by value descending
    cards.sort((a, b) => b.value - a.value);
  }

  bid(userId, score) {
    const player = this.players.find(p => p.userId === userId);
    if (!player) {
      return { success: false, message: '玩家不存在' };
    }

    if (this.status !== 'bidding') {
      return { success: false, message: '当前不是叫分阶段' };
    }

    player.bid = score;
    console.log(`🎯 玩家 ${userId} 叫分: ${score}`);

    // Check if all players have bid or someone bid 3
    const maxBid = Math.max(...this.players.map(p => p.bid));
    const allBid = this.players.every(p => p.bid > 0);

    if (maxBid === 3 || allBid) {
      this.setLandlord();
    }

    return { success: true, currentBid: maxBid };
  }

  setLandlord() {
    const maxBid = Math.max(...this.players.map(p => p.bid));
    const bidders = this.players.filter(p => p.bid === maxBid);
    
    // Randomly select from highest bidders
    const landlordIndex = Math.floor(Math.random() * bidders.length);
    const landlord = bidders[landlordIndex];

    landlord.role = 'landlord';
    landlord.cards.push(...this.landlordCards);
    this.sortCards(landlord.cards);
    this.landlord = landlord.userId;

    // Update pot based on bid
    this.pot = maxBid * this.settings.baseScore * this.maxPlayers;

    this.status = 'playing';
    this.currentPlayerIndex = this.players.indexOf(landlord);

    console.log(`🏠 地主确定: ${landlord.userId}, 叫分: ${maxBid}`);
    return { success: true, landlord: landlord.userId };
  }

  playCards(userId, cards) {
    const playerIndex = this.players.findIndex(p => p.userId === userId);
    if (playerIndex === -1) {
      return { success: false, message: '玩家不存在' };
    }

    if (this.status !== 'playing') {
      return { success: false, message: '游戏未开始' };
    }

    if (playerIndex !== this.currentPlayerIndex) {
      return { success: false, message: '不是您的回合' };
    }

    const player = this.players[playerIndex];

    // Validate cards belong to player
    const validCards = this.validateCards(player.cards, cards);
    if (!validCards) {
      return { success: false, message: '无效的牌' };
    }

    // Validate play type
    const playType = this.getPlayType(cards);
    if (!playType) {
      return { success: false, message: '无效的牌型' };
    }

    // Check if play beats last play
    if (this.lastPlay && this.lastPlayerIndex !== playerIndex) {
      if (!this.canBeat(cards, this.lastPlay.cards, playType, this.lastPlay.type)) {
        return { success: false, message: '打不过上家的牌' };
      }
    }

    // Remove cards from player's hand
    cards.forEach(card => {
      const index = player.cards.findIndex(
        c => c.rank === card.rank && c.suit === card.suit
      );
      if (index !== -1) {
        player.cards.splice(index, 1);
      }
    });

    // Update last play
    this.lastPlay = { cards, type: playType, playerId: userId };
    this.lastPlayerIndex = playerIndex;
    this.passCount = 0;

    // Check if player won
    if (player.cards.length === 0) {
      this.endGame(player.userId);
      return { success: true, winner: player.userId };
    }

    // Next player
    this.nextPlayer();

    return { success: true, playType };
  }

  pass(userId) {
    const playerIndex = this.players.findIndex(p => p.userId === userId);
    if (playerIndex === -1) {
      return { success: false, message: '玩家不存在' };
    }

    if (this.status !== 'playing') {
      return { success: false, message: '游戏未开始' };
    }

    if (playerIndex !== this.currentPlayerIndex) {
      return { success: false, message: '不是您的回合' };
    }

    // Cannot pass if you're the last player who played
    if (this.lastPlayerIndex === playerIndex) {
      return { success: false, message: '必须出牌' };
    }

    this.passCount++;
    this.nextPlayer();

    // If two players pass, reset last play
    if (this.passCount >= 2) {
      this.lastPlay = null;
      this.lastPlayerIndex = -1;
      this.passCount = 0;
    }

    return { success: true };
  }

  validateCards(playerCards, playedCards) {
    return playedCards.every(card =>
      playerCards.some(c => c.rank === card.rank && c.suit === card.suit)
    );
  }

  getPlayType(cards) {
    const len = cards.length;
    if (len === 0) return null;

    const values = cards.map(c => c.value).sort((a, b) => a - b);
    const counts = {};
    values.forEach(v => counts[v] = (counts[v] || 0) + 1);
    const countValues = Object.values(counts).sort((a, b) => b - a);

    // Single
    if (len === 1) return 'single';

    // Pair
    if (len === 2 && countValues[0] === 2) return 'pair';

    // Rocket (two jokers)
    if (len === 2 && values.some(v => v === 16) && values.some(v => v === 17)) {
      return 'rocket';
    }

    // Triple
    if (len === 3 && countValues[0] === 3) return 'triple';

    // Triple with single
    if (len === 4 && countValues[0] === 3) return 'triple_single';

    // Triple with pair
    if (len === 5 && countValues[0] === 3 && countValues[1] === 2) {
      return 'triple_pair';
    }

    // Bomb (four of a kind)
    if (len === 4 && countValues[0] === 4) return 'bomb';

    // Straight (5+ consecutive singles)
    if (len >= 5 && countValues.every(c => c === 1)) {
      if (this.isConsecutive(values)) return 'straight';
    }

    // Consecutive pairs (3+ pairs)
    if (len >= 6 && len % 2 === 0 && countValues.every(c => c === 2)) {
      const uniqueValues = [...new Set(values)];
      if (this.isConsecutive(uniqueValues)) return 'consecutive_pairs';
    }

    // Plane (consecutive triples)
    if (len >= 6 && countValues[0] === 3 && countValues.every(c => c === 3)) {
      const tripleValues = Object.keys(counts)
        .filter(k => counts[k] === 3)
        .map(Number);
      if (this.isConsecutive(tripleValues)) return 'plane';
    }

    return null;
  }

  isConsecutive(values) {
    for (let i = 1; i < values.length; i++) {
      if (values[i] - values[i-1] !== 1) return false;
    }
    return true;
  }

  canBeat(cards, lastCards, playType, lastPlayType) {
    // Rocket beats everything
    if (playType === 'rocket') return true;
    if (lastPlayType === 'rocket') return false;

    // Bomb beats everything except rocket and bigger bomb
    if (playType === 'bomb') {
      if (lastPlayType !== 'bomb') return true;
      return this.getCardValue(cards[0]) > this.getCardValue(lastCards[0]);
    }

    // Same type comparison
    if (playType !== lastPlayType) return false;
    if (cards.length !== lastCards.length) return false;

    return this.getCardValue(cards[0]) > this.getCardValue(lastCards[0]);
  }

  getCardValue(card) {
    // Jokers have highest values
    if (card.rank === 'joker_small') return 16;
    if (card.rank === 'joker_big') return 17;
    return card.value;
  }

  nextPlayer() {
    this.currentPlayerIndex = (this.currentPlayerIndex + 1) % this.maxPlayers;
  }

  endGame(winnerId) {
    this.status = 'finished';
    const winner = this.players.find(p => p.userId === winnerId);
    
    // Calculate winnings
    const multiplier = this.getMultiplier();
    const winAmount = this.pot * multiplier;
    
    if (winner.role === 'landlord') {
      winner.chips += winAmount * 2; // Win from both peasants
      this.players.forEach(p => {
        if (p.role === 'peasant') {
          p.chips -= winAmount;
        }
      });
    } else {
      // Peasants win
      const peasantWin = winAmount * 1.5;
      this.players.forEach(p => {
        if (p.role === 'peasant') {
          p.chips += peasantWin;
        } else {
          p.chips -= winAmount * 3;
        }
      });
    }

    console.log(`🏆 游戏结束，获胜者: ${winnerId}, 赢得: ${winAmount}`);
  }

  getMultiplier() {
    let multiplier = 1;
    // Check for bombs played
    if (this.lastPlay && this.lastPlay.type === 'bomb') {
      multiplier *= 2;
    }
    // Can add more logic for rocket count, etc.
    return multiplier;
  }

  getGameState() {
    return {
      gameId: this.gameId,
      gameType: this.gameType,
      status: this.status,
      players: this.players.map(p => ({
        userId: p.userId,
        role: p.role,
        cardCount: p.cards.length,
        status: p.status,
        bid: p.bid
      })),
      currentPlayerIndex: this.currentPlayerIndex,
      lastPlay: this.lastPlay ? {
        type: this.lastPlay.type,
        cardCount: this.lastPlay.cards.length,
        playerId: this.lastPlay.playerId
      } : null,
      pot: this.pot,
      landlord: this.landlord
    };
  }
}

module.exports = DoudizhuGame;
