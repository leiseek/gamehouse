const CardDeck = require('../utils/CardDeck');

class BaccaratGame {
  constructor(gameId, settings = {}) {
    this.gameId = gameId;
    this.gameType = 'baccarat';
    this.players = [];
    this.maxPlayers = 14; // Baccarat can have many players betting
    this.status = 'waiting';
    this.deck = new CardDeck();
    this.pot = 0;
    this.bets = new Map(); // playerId -> { type: 'player'|'banker'|'tie', amount: number }
    this.round = 0;
    this.winner = null;
    this.playerHand = [];
    this.bankerHand = [];
    this.settings = {
      minBet: settings.minBet || 100,
      maxBet: settings.maxBet || 10000,
      commission: settings.commission || 0.05, // 5% commission on banker wins
      ...settings
    };
    
    console.log(`🎰 百家乐游戏创建: ${gameId}`);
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
      status: 'betting',
      currentBet: null,
      winnings: 0
    };

    this.players.push(player);
    console.log(`👤 玩家加入百家乐游戏: ${userId} (${this.players.length}/${this.maxPlayers})`);

    return { success: true, player };
  }

  placeBet(userId, betType, amount) {
    const player = this.players.find(p => p.userId === userId);
    if (!player) {
      return { success: false, message: '玩家不存在' };
    }

    if (this.status !== 'betting') {
      return { success: false, message: '当前不能下注' };
    }

    if (!['player', 'banker', 'tie'].includes(betType)) {
      return { success: false, message: '无效的下注类型' };
    }

    if (amount < this.settings.minBet || amount > this.settings.maxBet) {
      return { success: false, message: `下注金额必须在 ${this.settings.minBet} 到 ${this.settings.maxBet} 之间` };
    }

    if (amount > player.chips) {
      return { success: false, message: '筹码不足' };
    }

    // Deduct chips
    player.chips -= amount;
    player.currentBet = { type: betType, amount };
    
    // Record bet
    this.bets.set(userId, { type: betType, amount });
    this.pot += amount;

    console.log(`💰 玩家 ${userId} 下注 ${betType} ${amount}`);

    return { success: true, pot: this.pot };
  }

  start() {
    if (this.players.length < 1) {
      return { success: false, message: '至少需要1名玩家' };
    }

    // Check if at least one player has placed a bet
    const hasBets = Array.from(this.bets.values()).length > 0;
    if (!hasBets) {
      return { success: false, message: '没有人下注' };
    }

    this.status = 'dealing';
    this.deck.reset();
    this.deck.shuffle();

    // Initial deal: 2 cards each
    this.playerHand = [this.deck.deal(), this.deck.deal()];
    this.bankerHand = [this.deck.deal(), this.deck.deal()];

    console.log(`🃏 百家乐发牌: 玩家 2张, 庄家 2张`);

    // Determine if third cards are needed
    this.dealThirdCards();

    // Calculate scores
    const playerScore = this.calculateScore(this.playerHand);
    const bankerScore = this.calculateScore(this.bankerHand);

    // Determine winner
    if (playerScore > bankerScore) {
      this.winner = 'player';
    } else if (bankerScore > playerScore) {
      this.winner = 'banker';
    } else {
      this.winner = 'tie';
    }

    this.status = 'finished';
    this.round++;

    // Calculate winnings
    this.calculateWinnings(playerScore, bankerScore);

    console.log(`🏆 百家乐结果: ${this.winner}, 玩家: ${playerScore}, 庄家: ${bankerScore}`);

    return {
      success: true,
      winner: this.winner,
      playerScore,
      bankerScore,
      playerHand: this.playerHand,
      bankerHand: this.bankerHand
    };
  }

  calculateScore(hand) {
    let score = 0;
    hand.forEach(card => {
      if (['J', 'Q', 'K'].includes(card.rank)) {
        score += 10;
      } else if (card.rank === 'A') {
        score += 1;
      } else {
        score += card.value;
      }
    });
    
    // Baccarat only uses the last digit
    return score % 10;
  }

  dealThirdCards() {
    const playerScore = this.calculateScore(this.playerHand);
    const bankerScore = this.calculateScore(this.bankerHand);

    // Player draws third card if score is 0-5
    if (playerScore <= 5) {
      this.playerHand.push(this.deck.deal());
      const newPlayerScore = this.calculateScore(this.playerHand);
      
      // Banker rules based on player's third card
      if (newPlayerScore <= 2) {
        this.bankerHand.push(this.deck.deal());
      } else if (newPlayerScore === 3 && bankerScore <= 7) {
        this.bankerHand.push(this.deck.deal());
      } else if (newPlayerScore === 4 && bankerScore <= 6) {
        this.bankerHand.push(this.deck.deal());
      } else if (newPlayerScore === 5 && bankerScore <= 5) {
        this.bankerHand.push(this.deck.deal());
      } else if (newPlayerScore === 6 && bankerScore <= 6) {
        this.bankerHand.push(this.deck.deal());
      } else if (newPlayerScore === 7 && bankerScore <= 6) {
        this.bankerHand.push(this.deck.deal());
      }
    } else {
      // Player stands (score 6-9)
      if (bankerScore <= 5) {
        this.bankerHand.push(this.deck.deal());
      }
    }
  }

  calculateWinnings(playerScore, bankerScore) {
    this.players.forEach(player => {
      const bet = this.bets.get(player.userId);
      if (!bet) return;

      let winnings = 0;

      if (this.winner === 'player' && bet.type === 'player') {
        // Player bet wins, 1:1 payout
        winnings = bet.amount * 2;
      } else if (this.winner === 'banker' && bet.type === 'banker') {
        // Banker bet wins, 1:1 payout minus 5% commission
        winnings = bet.amount * 2 * (1 - this.settings.commission);
      } else if (this.winner === 'tie' && bet.type === 'tie') {
        // Tie bet wins, 8:1 payout
        winnings = bet.amount * 9;
      } else if (this.winner === 'tie') {
        // Tie refunds original bet
        winnings = bet.amount;
      }

      player.chips += winnings;
      player.winnings = winnings;
      player.status = 'finished';

      console.log(`💵 玩家 ${player.userId} 赢得 ${winnings} 筹码`);
    });
  }

  reset() {
    this.status = 'betting';
    this.playerHand = [];
    this.bankerHand = [];
    this.winner = null;
    this.pot = 0;
    this.bets.clear();
    
    // Reset player betting status
    this.players.forEach(player => {
      player.status = 'betting';
      player.currentBet = null;
      player.winnings = 0;
    });
  }

  getGameState() {
    return {
      gameId: this.gameId,
      gameType: this.gameType,
      status: this.status,
      players: this.players.map(p => ({
        userId: p.userId,
        chips: p.chips,
        status: p.status,
        currentBet: p.currentBet,
        winnings: p.winnings
      })),
      pot: this.pot,
      round: this.round,
      winner: this.winner,
      playerScore: this.playerHand.length > 0 ? this.calculateScore(this.playerHand) : null,
      bankerScore: this.bankerHand.length > 0 ? this.calculateScore(this.bankerHand) : null,
      minBet: this.settings.minBet,
      maxBet: this.settings.maxBet
    };
  }

  getResults() {
    return {
      winner: this.winner,
      playerScore: this.calculateScore(this.playerHand),
      bankerScore: this.calculateScore(this.bankerHand),
      playerHand: this.playerHand,
      bankerHand: this.bankerHand,
      payouts: this.players.map(p => ({
        userId: p.userId,
        winnings: p.winnings,
        bet: this.bets.get(p.userId)
      }))
    };
  }
}

module.exports = BaccaratGame;
