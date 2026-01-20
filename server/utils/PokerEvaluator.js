class PokerEvaluator {
  constructor() {
    this.handRanks = {
      'ROYAL_FLUSH': 10,
      'STRAIGHT_FLUSH': 9,
      'FOUR_OF_A_KIND': 8,
      'FULL_HOUSE': 7,
      'FLUSH': 6,
      'STRAIGHT': 5,
      'THREE_OF_A_KIND': 4,
      'TWO_PAIR': 3,
      'ONE_PAIR': 2,
      'HIGH_CARD': 1
    };
  }

  // 评估手牌
  evaluateHand(cards) {
    if (!cards || cards.length < 5) {
      throw new Error('至少需要5张牌');
    }

    const suits = {};
    const ranks = {};
    const values = [];

    cards.forEach(card => {
      suits[card.suit] = (suits[card.suit] || 0) + 1;
      ranks[card.rank] = (ranks[card.rank] || 0) + 1;
      values.push(card.value);
    });

    values.sort((a, b) => b - a);

    const isFlush = Object.values(suits).some(count => count >= 5);
    const isStraight = this.checkStraight(values);
    
    if (isFlush && isStraight) {
      if (values[0] === 14 && values[1] === 13 && values[2] === 12 && values[3] === 11 && values[4] === 10) {
        return { rank: 'ROYAL_FLUSH', name: '皇家同花顺', value: values };
      }
      return { rank: 'STRAIGHT_FLUSH', name: '同花顺', value: values };
    }

    const fourOfAKind = this.checkNOfAKind(ranks, 4);
    if (fourOfAKind) {
      return { rank: 'FOUR_OF_A_KIND', name: '四条', value: fourOfAKind };
    }

    const fullHouse = this.checkFullHouse(ranks);
    if (fullHouse) {
      return { rank: 'FULL_HOUSE', name: '葫芦', value: fullHouse };
    }

    if (isFlush) {
      return { rank: 'FLUSH', name: '同花', value: values };
    }

    if (isStraight) {
      return { rank: 'STRAIGHT', name: '顺子', value: values };
    }

    const threeOfAKind = this.checkNOfAKind(ranks, 3);
    if (threeOfAKind) {
      return { rank: 'THREE_OF_A_KIND', name: '三条', value: threeOfAKind };
    }

    const twoPair = this.checkTwoPair(ranks);
    if (twoPair) {
      return { rank: 'TWO_PAIR', name: '两对', value: twoPair };
    }

    const onePair = this.checkNOfAKind(ranks, 2);
    if (onePair) {
      return { rank: 'ONE_PAIR', name: '一对', value: onePair };
    }

    return { rank: 'HIGH_CARD', name: '高牌', value: values };
  }

  checkStraight(values) {
    const uniqueValues = [...new Set(values)];
    
    if (uniqueValues.length < 5) return false;

    // 检查普通的顺子
    for (let i = 0; i <= uniqueValues.length - 5; i++) {
      if (uniqueValues[i] - uniqueValues[i + 4] === 4 &&
          uniqueValues[i] - uniqueValues[i + 1] === 1 &&
          uniqueValues[i + 1] - uniqueValues[i + 2] === 1 &&
          uniqueValues[i + 2] - uniqueValues[i + 3] === 1 &&
          uniqueValues[i + 3] - uniqueValues[i + 4] === 1) {
        return [uniqueValues[i], uniqueValues[i + 1], uniqueValues[i + 2], uniqueValues[i + 3], uniqueValues[i + 4]];
      }
    }

    // 检查A-2-3-4-5顺子
    if (uniqueValues.includes(14) && uniqueValues.includes(2) && uniqueValues.includes(3) && uniqueValues.includes(4) && uniqueValues.includes(5)) {
      return [5, 4, 3, 2, 1]; // A作为1使用
    }

    return false;
  }

  checkNOfAKind(ranks, n) {
    const groups = Object.entries(ranks).filter(([rank, count]) => count === n);
    if (groups.length === 0) return null;

    const mainRank = groups[0][0];
    const otherRanks = Object.entries(ranks)
      .filter(([rank, count]) => rank !== mainRank)
      .sort((a, b) => this.getRankValue(b[0]) - this.getRankValue(a[0]));

    const values = [mainRank];
    otherRanks.forEach(([rank, count]) => {
      for (let i = 0; i < count; i++) {
        values.push(rank);
      }
    });

    return values;
  }

  checkFullHouse(ranks) {
    const threeOfAKind = Object.entries(ranks).filter(([rank, count]) => count === 3);
    const pair = Object.entries(ranks).filter(([rank, count]) => count >= 2);

    if (threeOfAKind.length >= 1 && pair.length >= 2) {
      return [threeOfAKind[0][0], pair.find(([rank, count]) => rank !== threeOfAKind[0][0])[0]];
    }
    return null;
  }

  checkTwoPair(ranks) {
    const pairs = Object.entries(ranks).filter(([rank, count]) => count === 2);
    if (pairs.length >= 2) {
      pairs.sort((a, b) => this.getRankValue(b[0]) - this.getRankValue(a[0]));
      const kickers = Object.entries(ranks)
        .filter(([rank, count]) => !pairs.some(([pairRank]) => pairRank === rank))
        .sort((a, b) => this.getRankValue(b[0]) - this.getRankValue(a[0]));
      return [pairs[0][0], pairs[1][0], ...(kickers.length > 0 ? [kickers[0][0]] : [])];
    }
    return null;
  }

  getRankValue(rank) {
    const values = { '2': 2, '3': 3, '4': 4, '5': 5, '6': 6, '7': 7, '8': 8, '9': 9, '10': 10, 'J': 11, 'Q': 12, 'K': 13, 'A': 14 };
    return values[rank] || 0;
  }

  // 比较两个手牌
  compareHands(hand1, hand2) {
    const rank1 = this.handRanks[hand1.rank];
    const rank2 = this.handRanks[hand2.rank];

    if (rank1 !== rank2) {
      return rank1 > rank2 ? 1 : -1;
    }

    // 同一牌型，比较具体牌值
    for (let i = 0; i < Math.min(hand1.value.length, hand2.value.length); i++) {
      const val1 = typeof hand1.value[i] === 'string' ? this.getRankValue(hand1.value[i]) : hand1.value[i];
      const val2 = typeof hand2.value[i] === 'string' ? this.getRankValue(hand2.value[i]) : hand2.value[i];
      
      if (val1 !== val2) {
        return val1 > val2 ? 1 : -1;
      }
    }

    return 0; // 平局
  }

  // 计算最佳5张牌
  getBestHand(sevenCards) {
    if (sevenCards.length < 5) return null;
    
    let bestHand = null;
    let bestRank = 0;

    // 从7张牌中选出5张的所有组合
    for (let i = 0; i < sevenCards.length - 4; i++) {
      for (let j = i + 1; j < sevenCards.length - 3; j++) {
        for (let k = j + 1; k < sevenCards.length - 2; k++) {
          for (let l = k + 1; l < sevenCards.length - 1; l++) {
            for (let m = l + 1; m < sevenCards.length; m++) {
              const fiveCards = [sevenCards[i], sevenCards[j], sevenCards[k], sevenCards[l], sevenCards[m]];
              const hand = this.evaluateHand(fiveCards);
              const rank = this.handRanks[hand.rank];
              
              if (rank > bestRank || (rank === bestRank && this.compareHands(hand, bestHand) > 0)) {
                bestHand = hand;
                bestRank = rank;
              }
            }
          }
        }
      }
    }

    return bestHand;
  }

  // Blackjack手牌计算
  calculateBlackjackValue(cards) {
    let total = 0;
    let aceCount = 0;

    cards.forEach(card => {
      if (card.rank === 'A') {
        aceCount++;
        total += 11;
      } else if (['J', 'Q', 'K'].includes(card.rank)) {
        total += 10;
      } else {
        total += parseInt(card.rank);
      }
    });

    // Aces调整
    while (total > 21 && aceCount > 0) {
      total -= 10;
      aceCount--;
    }

    return total;
  }

  // 检查Blackjack
  isBlackjack(cards) {
    return cards.length === 2 && this.calculateBlackjackValue(cards) === 21;
  }

  // 判断是否爆牌
  isBust(cards) {
    return this.calculateBlackjackValue(cards) > 21;
  }
}

module.exports = PokerEvaluator;