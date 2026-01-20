const CardDeck = require('../utils/CardDeck');

class GuandanGame {
  constructor(gameId, settings = {}) {
    this.gameId = gameId;
    this.gameType = 'guandan';
    this.players = [];
    this.maxPlayers = 4; // Guandan is 4 players in 2 teams
    this.status = 'waiting';
    this.deck = new CardDeck();
    this.teams = {
      A: [null, null], // Team A: players 0 and 2
      B: [null, null]  // Team B: players 1 and 3
    };
    this.currentPlayerIndex = 0;
    this.pot = 0;
    this.currentTrick = [];
    this.tricksWon = {
      A: 0,
      B: 0
    };
    this.trumpSuit = null;
    this.currentRound = 0;
    this.level = 2; // Starting level
    this.settings = {
      baseScore: settings.baseScore || 1,
      maxRounds: 12,
      ...settings
    };
    
    console.log(`🎴 掼蛋游戏创建: ${gameId}`);
  }

  addPlayer(userId, chips = 1000) {
    if (this.players.length >= this.maxPlayers) {
      return { success: false, message: '游戏已满' };
    }

    const existingPlayer = this.players.find(p => p.userId === userId);
    if (existingPlayer) {
      return { success: false, message: '玩家已在游戏中' };
    }

    // Assign to team
    const playerIndex = this.players.length;
    const team = playerIndex % 2 === 0 ? 'A' : 'B';
    const teamPosition = team === 'A' ? Math.floor(playerIndex / 2) : Math.floor((playerIndex - 1) / 2);
    
    this.teams[team][teamPosition] = userId;

    const player = {
      userId,
      chips,
      cards: [],
      status: 'waiting',
      team,
      teamPosition,
      tricksWon: 0,
      score: 0
    };

    this.players.push(player);
    console.log(`👤 玩家加入掼蛋游戏: ${userId} (${team}队)`);

    if (this.players.length === this.maxPlayers) {
      this.dealCards();
    }

    return { success: true, player, team };
  }

  dealCards() {
    this.deck.reset();
    this.deck.shuffle();

    // Deal 27 cards to each player (108 total cards with 2 decks)
    // Using single deck for simplicity: 13 cards each
    this.players.forEach(player => {
      player.cards = this.deck.dealCards(13);
      this.sortCards(player.cards);
    });

    // Determine trump suit based on level
    this.setTrumpSuit();

    this.status = 'playing';
    this.currentPlayerIndex = 0;
    this.currentRound = 1;

    console.log(`🃏 掼蛋发牌完成，王牌: ${this.trumpSuit}`);
    return { success: true };
  }

  setTrumpSuit() {
    // Use level to determine trump suit
    const suits = ['clubs', 'diamonds', 'hearts', 'spades', 'nt']; // nt = no trump
    const suitIndex = (this.level - 2) % 5;
    this.trumpSuit = suits[suitIndex];
  }

  sortCards(cards) {
    const suitOrder = { 'spades': 4, 'hearts': 3, 'diamonds': 2, 'clubs': 1 };
    const trumpOrder = this.trumpSuit === 'nt' ? {} : { [this.trumpSuit]: 5 };
    
    cards.sort((a, b) => {
      const aSuitPriority = trumpOrder[a.suit] || suitOrder[a.suit] || 0;
      const bSuitPriority = trumpOrder[b.suit] || suitOrder[b.suit] || 0;
      
      if (aSuitPriority !== bSuitPriority) {
        return bSuitPriority - aSuitPriority;
      }
      
      return b.value - a.value;
    });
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

    // Must follow suit if possible
    if (this.currentTrick.length > 0) {
      const leadSuit = this.currentTrick[0].cards[0].suit;
      const hasSuit = player.cards.some(c => c.suit === leadSuit);
      
      if (hasSuit && cards[0].suit !== leadSuit) {
        return { success: false, message: `必须跟${leadSuit}花色` };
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

    // Add to current trick
    this.currentTrick.push({ userId, cards, team: player.team });

    console.log(`🃏 玩家 ${userId} 出牌 ${cards.length}张`);

    // Check if trick complete
    if (this.currentTrick.length === this.maxPlayers) {
      const winner = this.resolveTrick();
      
      // Check if round complete
      if (this.players.every(p => p.cards.length === 0)) {
        this.endRound();
      } else {
        this.currentPlayerIndex = winner;
      }
    } else {
      this.nextPlayer();
    }

    return { success: true };
  }

  validateCards(playerCards, playedCards) {
    return playedCards.every(card =>
      playerCards.some(c => c.rank === card.rank && c.suit === card.suit)
    );
  }

  resolveTrick() {
    const leadSuit = this.currentTrick[0].cards[0].suit;
    const isTrump = leadSuit === this.trumpSuit;
    
    let winningPlay = this.currentTrick[0];
    let highestValue = this.getCardValue(winningPlay.cards[0]);

    this.currentTrick.forEach(play => {
      const card = play.cards[0];
      const cardValue = this.getCardValue(card);
      const isCardTrump = card.suit === this.trumpSuit;

      if (isCardTrump && !isTrump) {
        // Trump beats non-trump
        winningPlay = play;
        highestValue = cardValue;
      } else if (isCardTrump === isTrump) {
        // Same suit type
        if (cardValue > highestValue) {
          winningPlay = play;
          highestValue = cardValue;
        }
      }
    });

    // Award trick to winning team
    this.tricksWon[winningPlay.team]++;
    winningPlay.playerIndex = this.players.findIndex(p => p.userId === winningPlay.userId);
    
    console.log(`🏆 ${winningPlay.team}队赢得这一轮 (${this.tricksWon.A}-${this.tricksWon.B})`);

    this.currentTrick = [];
    return winningPlay.playerIndex;
  }

  getCardValue(card) {
    if (card.rank === 'A') return 14;
    if (card.rank === 'K') return 13;
    if (card.rank === 'Q') return 12;
    if (card.rank === 'J') return 11;
    return card.value;
  }

  nextPlayer() {
    this.currentPlayerIndex = (this.currentPlayerIndex + 1) % this.maxPlayers;
  }

  endRound() {
    console.log(`🏁 第${this.currentRound}轮结束`);

    // Determine round winner based on tricks won
    if (this.tricksWon.A > this.tricksWon.B) {
      this.teams.A.score += this.settings.baseScore * this.level;
      console.log(`🎉 A队获胜 (+${this.settings.baseScore * this.level}分)`);
      
      // A team goes up a level
      this.level = Math.min(this.level + 1, 14);
    } else if (this.tricksWon.B > this.tricksWon.A) {
      this.teams.B.score += this.settings.baseScore * this.level;
      console.log(`🎉 B队获胜 (+${this.settings.baseScore * this.level}分)`);
      
      // B team goes up a level
      this.level = Math.min(this.level + 1, 14);
    }

    this.currentRound++;
    this.tricksWon = { A: 0, B: 0 };

    // Check if game over
    if (this.currentRound > this.settings.maxRounds || this.level >= 14) {
      this.endGame();
    } else {
      this.startNewRound();
    }
  }

  startNewRound() {
    this.deck.reset();
    this.deck.shuffle();

    this.players.forEach(player => {
      player.cards = this.deck.dealCards(13);
      this.sortCards(player.cards);
    });

    this.setTrumpSuit();
    this.currentPlayerIndex = 0;
    this.currentTrick = [];

    console.log(`🃏 第${this.currentRound}轮开始，等级: ${this.level}`);
  }

  endGame() {
    this.status = 'finished';
    
    const winner = this.teams.A.score > this.teams.B.score ? 'A' : 'B';
    console.log(`🏆 游戏结束，${winner}队获胜! A: ${this.teams.A.score} - B: ${this.teams.B.score}`);
    
    // Award winnings
    this.players.forEach(player => {
      if (player.team === winner) {
        player.chips += 1000;
        player.score += 100;
      } else {
        player.chips = Math.max(0, player.chips - 500);
      }
      player.status = 'finished';
    });

    this.winner = winner;
    this.finalScores = {
      A: this.teams.A.score,
      B: this.teams.B.score
    };
  }

  getGameState() {
    return {
      gameId: this.gameId,
      gameType: this.gameType,
      status: this.status,
      players: this.players.map(p => ({
        userId: p.userId,
        team: p.team,
        cardCount: p.cards.length,
        status: p.status,
        chips: p.chips
      })),
      teams: {
        A: { score: this.teams.A.score, tricks: this.tricksWon.A },
        B: { score: this.teams.B.score, tricks: this.tricksWon.B }
      },
      currentPlayerIndex: this.currentPlayerIndex,
      currentRound: this.currentRound,
      level: this.level,
      trumpSuit: this.trumpSuit,
      currentTrick: this.currentTrick.map(t => ({
        userId: t.userId,
        team: t.team,
        cardCount: t.cards.length
      })),
      winner: this.winner,
      finalScores: this.finalScores
    };
  }
}

module.exports = GuandanGame;
