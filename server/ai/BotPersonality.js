class BotPersonality {
  constructor() {
    this.types = ['aggressive', 'conservative', 'balanced', 'bluffer', 'mathematician'];
    this.type = this.types[Math.floor(Math.random() * this.types.length)];
    this.confidence = 0.5;
    this.tiltLevel = 0; // 情绪失控指数
    this.adaptiveness = Math.random() * 0.5 + 0.5; // 适应能力
    this.experience = Math.random() * 100; // 经验值
    
    // 个性化参数
    this.initPersonalityParams();
  }

  initPersonalityParams() {
    switch (this.type) {
      case 'aggressive':
        this.raiseThreshold = 0.6;      // 较低加注门槛
        this.bluffFrequency = 0.4;      // 较高虚张声势频率
        this.foldThreshold = 0.3;       // 较高弃牌门槛
        this.callThreshold = 0.4;       // 跟注门槛
        this.riskTolerance = 0.8;       // 高风险承受
        this.patience = 0.3;            // 低耐心
        break;

      case 'conservative':
        this.raiseThreshold = 0.8;      // 很高加注门槛
        this.bluffFrequency = 0.1;      // 很低虚张声势
        this.foldThreshold = 0.6;       // 较低弃牌门槛
        this.callThreshold = 0.7;       // 高跟注门槛
        this.riskTolerance = 0.3;       // 低风险承受
        this.patience = 0.9;            // 高耐心
        break;

      case 'balanced':
        this.raiseThreshold = 0.7;
        this.bluffFrequency = 0.25;
        this.foldThreshold = 0.45;
        this.callThreshold = 0.55;
        this.riskTolerance = 0.5;
        this.patience = 0.6;
        break;

      case 'bluffer':
        this.raiseThreshold = 0.5;      // 很低加注门槛
        this.bluffFrequency = 0.6;      // 极高虚张声势
        this.foldThreshold = 0.4;
        this.callThreshold = 0.5;
        this.riskTolerance = 0.9;       // 极高风险承受
        this.patience = 0.2;            // 极低耐心
        break;

      case 'mathematician':
        this.raiseThreshold = 0.75;
        this.bluffFrequency = 0.2;
        this.foldThreshold = 0.5;
        this.callThreshold = 0.6;
        this.riskTolerance = 0.4;
        this.patience = 0.8;
        break;
    }
  }

  // 更新信心指数
  updateConfidence(cards) {
    const baseConfidence = this.calculateBaseConfidence(cards);
    this.confidence = baseConfidence + (Math.random() - 0.5) * 0.2; // 加入随机因素
    this.confidence = Math.max(0.1, Math.min(1.0, this.confidence));
  }

  // 计算基础信心
  calculateBaseConfidence(cards) {
    if (!cards || cards.length === 0) return 0.5;

    const [card1, card2] = cards;
    let confidence = 0.3; // 基础值

    // 对子加成
    if (card1.rank === card2.rank) {
      confidence += 0.4;
      const highCards = ['A', 'K', 'Q', 'J'];
      if (highCards.includes(card1.rank)) confidence += 0.2;
    }

    // 同花加成
    if (card1.suit === card2.suit) {
      confidence += 0.15;
    }

    // 连牌加成
    const rankDiff = Math.abs(this.cardRankValue(card1.rank) - this.cardRankValue(card2.rank));
    if (rankDiff === 1) confidence += 0.1;

    // 高牌加成
    const avgRank = (this.cardRankValue(card1.rank) + this.cardRankValue(card2.rank)) / 2;
    if (avgRank >= 12) confidence += 0.15; // J以上

    return Math.min(confidence, 1.0);
  }

  // 牌面值转换
  cardRankValue(rank) {
    const values = {
      '2': 2, '3': 3, '4': 4, '5': 5, '6': 6, '7': 7, '8': 8, '9': 9, '10': 10,
      'J': 11, 'Q': 12, 'K': 13, 'A': 14
    };
    return values[rank] || 0;
  }

  // 获取行为倾向
  getActionTendencies(round) {
    // 根据游戏回合调整个性参数
    const roundMultiplier = this.getRoundMultiplier(round);
    
    return {
      fold: this.adjustProbability(this.foldThreshold, roundMultiplier),
      call: this.adjustProbability(this.callThreshold, roundMultiplier),
      raise: this.adjustProbability(this.raiseThreshold, roundMultiplier) * (1 - this.bluffFrequency),
      bluff: this.bluffFrequency * this.riskTolerance
    };
  }

  // 获取回合乘数
  getRoundMultiplier(round) {
    const multipliers = {
      'preflop': 1.0,
      'flop': 1.1,
      'turn': 1.2,
      'river': 1.3,
      'blackjack': 1.0
    };
    return multipliers[round] || 1.0;
  }

  // 调整概率
  adjustProbability(baseProbability, multiplier) {
    return Math.min(0.95, baseProbability * multiplier);
  }

  // 学习适应
  learnFromOutcome(won, amount, context) {
    if (!this.adaptiveness) return;

    const learningRate = this.adaptiveness * 0.1;
    
    if (won && amount > 0) {
      // 胜利学习
      this.confidence += learningRate;
      if (context && context.wasBluff) {
        this.bluffFrequency = Math.min(0.8, this.bluffFrequency + learningRate * 0.5);
      }
    } else if (!won && amount < 0) {
      // 失败学习
      this.confidence -= learningRate;
      this.tiltLevel = Math.min(1.0, this.tiltLevel + 0.1); // 增加失控指数
      
      if (context && context.shouldHaveFolded) {
        this.foldThreshold = Math.min(0.9, this.foldThreshold + learningRate);
      }
    }

    // 经验增长
    this.experience += 1;

    // 恢复随时间
    this.tiltLevel = Math.max(0, this.tiltLevel - 0.01);
    this.confidence = Math.max(0.1, Math.min(1.0, this.confidence));
  }

  // 获取聊天风格
  getChatStyle() {
    const styles = {
      'aggressive': ['挑衅', '自信', '好胜'],
      'conservative': ['谨慎', '稳重', '沉着'],
      'balanced': ['理智', '客观', '平和'],
      'bluffer': ['夸张', '狡猾', '神秘'],
      'mathematician': ['精确', '理性', '计算']
    };
    return styles[this.type] || ['正常'];
  }

  // 生成情绪反应
  generateEmotionalReaction(context) {
    const reactions = {
      'aggressive': {
        'win': ["太弱了！", "还有谁敢挑战我？", "小意思！"],
        'lose': ["运气不好", "再来！", "我不服！"],
        'bluff_success': ["被我骗了吧！", "心理战我赢了！", "你的读牌能力太差！"],
        'bluff_fail': ["这次被你发现了", "算你走运", "下次不会了"]
      },
      'conservative': {
        'win': ["稳扎稳打", "谨慎总是有回报", "不错的收益"],
        'lose': ["预料之中", "风险太大了", "还好我收手了"],
        'bluff_success': ["偶尔也需要变通", "特殊情况特殊处理", "出其不意"],
        'bluff_fail': ["不该冒险的", "回到保守策略", "还是稳妥好"]
      },
      'balanced': {
        'win': ["很好", "策略有效", "继续保持"],
        'lose': ["分析原因", "调整策略", "下次改进"],
        'bluff_success': ["时机把握得不错", "风险评估准确", "灵活应对"],
        'bluff_fail': ["重新评估", "回到正轨", "理性决策"]
      },
      'bluffer': {
        'win': ["人生如戏，全靠演技", "心理战的艺术", "读心术了解一下"],
        'lose': ["这次演砸了", "对手不简单啊", "下次演得更像"],
        'bluff_success': ["奥斯卡欠我一座奖杯", "影帝级别表演", "这就是心理战"],
        'bluff_fail': ["被看穿了？", "演技还需提高", "对手太敏锐"]
      },
      'mathematician': {
        'win': ["概率站在我这边", "数学不会骗人", "期望值正确"],
        'lose': ["小概率事件", "长期期望为正", "统计波动"],
        'bluff_success': ["博弈论应用成功", "心理博弈计算准确", "纳什均衡"],
        'bluff_fail': ["重新计算概率", "模型需要调整", "数据不足"]
      }
    };

    const typeReactions = reactions[this.type] || reactions['balanced'];
    const situationReactions = typeReactions[context] || ["继续"];
    
    return situationReactions[Math.floor(Math.random() * situationReactions.length)];
  }

  // 适应性调整
  adaptToOpponents(opponentStyles) {
    if (!this.adaptiveness || !opponentStyles) return;

    const adaptationStrength = this.adaptiveness * 0.2;

    // 分析对手风格
    const styleCounts = {};
    opponentStyles.forEach(style => {
      styleCounts[style] = (styleCounts[style] || 0) + 1;
    });

    // 根据主要对手风格调整
    const dominantStyle = Object.keys(styleCounts).reduce((a, b) => 
      styleCounts[a] > styleCounts[b] ? a : b
    );

    switch (dominantStyle) {
      case 'aggressive':
        // 面对激进对手，变得更保守
        this.foldThreshold = Math.min(0.9, this.foldThreshold + adaptationStrength);
        this.raiseThreshold = Math.min(0.95, this.raiseThreshold + adaptationStrength * 0.5);
        break;
      case 'conservative':
        // 面对保守对手，变得更激进
        this.bluffFrequency = Math.min(0.7, this.bluffFrequency + adaptationStrength);
        this.raiseThreshold = Math.max(0.3, this.raiseThreshold - adaptationStrength);
        break;
      case 'bluffer':
        // 面对喜欢虚张声势的对手，提高跟注门槛
        this.callThreshold = Math.min(0.8, this.callThreshold + adaptationStrength);
        break;
    }

    this.experience += opponentStyles.length * 0.5;
  }
}

module.exports = BotPersonality;