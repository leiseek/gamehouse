const BotPersonality = require('./BotPersonality');

class BotPlayer {
  constructor(id, gameType, chips = 1000) {
    this.id = id;
    this.gameType = gameType;
    this.chips = chips;
    this.personality = new BotPersonality();
    this.handCards = [];
    this.seat = null;
    this.status = 'waiting';
    this.betAmount = 0;
    this.lastAction = null;
    this.actionTime = 0;
    this.gameHistory = [];
    this.bluffFactor = Math.random() * 0.3 + 0.1; // 10%-40%的虚张声势概率
  }

  // 进入游戏
  joinGame(game, seat) {
    this.seat = seat;
    this.game = game;
    this.status = 'waiting';
    console.log(`🤖 机器人 ${this.id} (${this.personality.type}) 加入座位 ${seat}`);
  }

  // 离开游戏
  leaveGame() {
    this.seat = null;
    this.handCards = [];
    this.betAmount = 0;
    this.status = 'waiting';
    this.lastAction = null;
  }

  // 接收手牌
  receiveCards(cards) {
    this.handCards = cards;
    this.personality.updateConfidence(cards);
  }

  // 做出决定
  makeDecision(gameState) {
    if (this.status === 'folded' || this.status === 'all-in') {
      return null;
    }

    // 思考时间（模拟人类思考）
    this.actionTime = this.calculateThinkingTime(gameState);

    // 基于个性和游戏状态做出决策
    const decision = this.analyzeGameState(gameState);
    
    this.lastAction = decision.action;
    this.gameHistory.push({
      round: gameState.round,
      action: decision.action,
      amount: decision.amount,
      confidence: this.personality.confidence
    });

    return decision;
  }

  // 分析游戏状态
  analyzeGameState(gameState) {
    const { round, currentBet, pot, players, communityCards } = gameState;
    
    // 计算手牌强度
    const handStrength = this.evaluateHandStrength(communityCards);
    
    // 获取行为倾向
    const tendencies = this.personality.getActionTendencies(round);

    // 基于概率做出决策
    const action = this.selectAction(handStrength, tendencies, currentBet);
    const amount = this.calculateBetAmount(action, handStrength, pot, currentBet);

    return {
      action,
      amount,
      handStrength,
      confidence: this.personality.confidence
    };
  }

  // 评估手牌强度（0-1的范围）
  evaluateHandStrength(communityCards) {
    if (this.gameType === 'blackjack') {
      return this.evaluateBlackjackHand();
    } else if (this.gameType === 'poker') {
      return this.evaluatePokerHand(communityCards);
    }
    return 0.5;
  }

  // 评估Blackjack手牌
  evaluateBlackjackHand() {
    const total = this.calculateBlackjackTotal();
    
    if (total === 21) return 1.0; // Blackjack
    if (total > 21) return 0.1; // 爆牌
    if (total >= 19) return 0.9;
    if (total >= 17) return 0.8;
    if (total >= 15) return 0.6;
    if (total >= 13) return 0.5;
    if (total >= 11) return 0.7; // 可以双倍下注
    return 0.4;
  }

  // 评估德州扑克手牌
  evaluatePokerHand(communityCards) {
    if (!communityCards || communityCards.length === 0) {
      // Pre-flop 手牌评估
      return this.evaluatePreFlopHand();
    } else {
      // 翻牌后评估
      return this.evaluatePostFlopHand(communityCards);
    }
  }

  // Preflop手牌评估
  evaluatePreFlopHand() {
    const [card1, card2] = this.handCards;
    
    // 对子
    if (card1.rank === card2.rank) {
      if (['A', 'K', 'Q', 'J'].includes(card1.rank)) return 0.9;
      if (['10', '9', '8'].includes(card1.rank)) return 0.8;
      return 0.7;
    }

    // 同花
    if (card1.suit === card2.suit) {
      const highCard = Math.max(this.cardValue(card1), this.cardValue(card2));
      if (highCard >= 12) return 0.75; // A/K同花
      if (highCard >= 10) return 0.65; // Q/J同花
      return 0.55;
    }

    // 高牌组合
    const values = [this.cardValue(card1), this.cardValue(card2)].sort((a, b) => b - a);
    if (values[0] >= 14 && values[1] >= 10) return 0.7; // AK, AQ, AJ
    if (values[0] >= 13 && values[1] >= 10) return 0.6; // KQ, KJ, KT
    if (values[0] >= 12 && values[1] >= 10) return 0.55; // QJ, QT
    if (values[0] >= 11 && values[1] >= 10) return 0.5; // JT

    return 0.3 + Math.random() * 0.2; // 随机因素
  }

  // 计算牌面值
  cardValue(card) {
    const values = { '2': 2, '3': 3, '4': 4, '5': 5, '6': 6, '7': 7, '8': 8, '9': 9, '10': 10, 'J': 11, 'Q': 12, 'K': 13, 'A': 14 };
    return values[card.rank] || 0;
  }

  // Flop后手牌评估
  evaluatePostFlopHand(communityCards) {
    // 这里可以集成实际的扑克评估算法
    // 简化版本：基于对子、同花、顺子潜力
    const allCards = [...this.handCards, ...communityCards];
    
    let strength = 0.3;

    // 检查对子及以上
    const rankGroups = {};
    allCards.forEach(card => {
      rankGroups[card.rank] = (rankGroups[card.rank] || 0) + 1;
    });

    const maxGroup = Math.max(...Object.values(rankGroups));
    if (maxGroup >= 4) strength = 0.95; // 四条
    else if (maxGroup === 3) {
      const pairs = Object.values(rankGroups).filter(count => count === 2).length;
      strength = pairs > 0 ? 0.9 : 0.7; // 葫芦或三条
    } else if (maxGroup === 2) {
      const pairs = Object.values(rankGroups).filter(count => count === 2).length;
      strength = pairs >= 2 ? 0.6 : 0.5; // 两对或一对
    }

    // 考虑虚张声势
    if (Math.random() < this.bluffFactor && communityCards.length >= 3) {
      strength += 0.3;
    }

    return Math.min(strength, 1.0);
  }

  // BlackJack计算
  calculateBlackjackTotal() {
    let total = 0;
    let aceCount = 0;

    this.handCards.forEach(card => {
      if (card.rank === 'A') {
        aceCount++;
        total += 11;
      } else if (['J', 'Q', 'K'].includes(card.rank)) {
        total += 10;
      } else {
        total += parseInt(card.rank) || 0;
      }
    });

    while (total > 21 && aceCount > 0) {
      total -= 10;
      aceCount--;
    }

    return total;
  }

  // 选择行为
  selectAction(handStrength, tendencies, currentBet) {
    const { fold, call, raise } = tendencies;
    
    // 如果已经下注，需要跟注
    if (currentBet > this.betAmount) {
      const callAmount = currentBet - this.betAmount;
      const potOdds = this.calculatePotOdds(callAmount, currentBet);
      
      if (potOdds < handStrength || handStrength > 0.6) {
        return handStrength > 0.8 && raise > Math.random() ? 'raise' : 'call';
      }
      return fold > Math.random() * 0.5 ? 'fold' : 'call';
    }

    // 没有下注，可以选择过牌或加注
    if (handStrength > 0.8) {
      return raise > 0.7 ? 'raise' : 'call';
    } else if (handStrength > 0.5) {
      return call > 0.5 ? 'call' : 'check';
    } else {
      return fold > 0.6 ? 'fold' : 'check';
    }
  }

  // 计算下注金额
  calculateBetAmount(action, handStrength, pot, currentBet) {
    if (action === 'fold' || action === 'check') return 0;
    
    if (action === 'call') {
      return pot > 0 ? currentBet : 0;
    }

    // Raise
    const baseRaise = currentBet > 0 ? currentBet * 2 : pot * 0.5;
    
    if (handStrength > 0.9) {
      return Math.floor(baseRaise * (1.5 + Math.random()));
    } else if (handStrength > 0.7) {
      return Math.floor(baseRaise * (1 + Math.random() * 0.5));
    } else {
      return Math.floor(baseRaise * (0.5 + Math.random() * 0.5)); // 虚张声势
    }
  }

  // 计算思考时间
  calculateThinkingTime(gameState) {
    const baseTime = 1000; // 1秒基础时间
    const complexity = gameState.players.filter(p => p.inHand).length;
    const roundMultiplier = ['preflop', 'flop', 'turn', 'river'].indexOf(gameState.round) + 1;
    
    return baseTime + (complexity * 500 * roundMultiplier) + Math.random() * 2000;
  }

  // 计算底池赔率
  calculatePotOdds(callAmount, pot) {
    if (pot === 0) return 1;
    return callAmount / (pot + callAmount);
  }

  // 聊天功能（增加真实感）
  generateChatMessage(action) {
    const messages = {
      fold: ["牌太差了", "放弃", "下次再来"],
      call: ["跟了", "看看牌", "跟注"],
      raise: ["加注！", "有人敢跟吗？", "我很有信心"],
      check: ["过牌", "看看情况", "暂时不跟"]
    };

    const actionMessages = messages[action] || ["继续"];
    return actionMessages[Math.floor(Math.random() * actionMessages.length)];
  }

  // 更新筹码
  updateChips(amount) {
    this.chips += amount;
    if (this.chips <= 0) {
      this.status = 'busted';
    }
  }

  // 重置回合
  resetRound() {
    this.handCards = [];
    this.betAmount = 0;
    this.status = 'waiting';
  }
}

module.exports = BotPlayer;