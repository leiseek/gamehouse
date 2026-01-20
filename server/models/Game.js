const mongoose = require('mongoose');

const gameSchema = new mongoose.Schema({
  gameType: {
    type: String,
    required: true,
    enum: ['poker', 'blackjack', 'mahjong', 'doudizhu', 'guandan', 'zhajinhua', 'baccarat']
  },
  gameId: {
    type: String,
    required: true,
    unique: true
  },
  players: [{
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User'
    },
    seat: {
      type: Number,
      required: true
    },
    chips: {
      type: Number,
      default: 1000
    },
    status: {
      type: String,
      enum: ['waiting', 'playing', 'folded', 'all-in'],
      default: 'waiting'
    },
    cards: [{
      suit: String,
      rank: String,
      value: Number
    }],
    handRank: {
      type: String,
      default: null
    }
  }],
  dealerSeat: {
    type: Number,
    default: 0
  },
  smallBlindSeat: {
    type: Number,
    default: 1
  },
  bigBlindSeat: {
    type: Number,
    default: 2
  },
  pot: {
    type: Number,
    default: 0
  },
  sidePots: [{
    amount: Number,
    eligiblePlayers: [String]
  }],
  communityCards: [{
    suit: String,
    rank: String,
    value: Number
  }],
  currentBet: {
    type: Number,
    default: 0
  },
  minRaise: {
    type: Number,
    default: 0
  },
  currentPlayerIndex: {
    type: Number,
    default: 0
  },
  round: {
    type: String,
    enum: ['preflop', 'flop', 'turn', 'river', 'showdown', 'finished'],
    default: 'preflop'
  },
  deck: [{
    suit: String,
    rank: String,
    value: Number
  }],
  blinds: {
    small: {
      type: Number,
      default: 10
    },
    big: {
      type: Number,
      default: 20
    }
  },
  maxPlayers: {
    type: Number,
    default: 9
  },
  status: {
    type: String,
    enum: ['waiting', 'playing', 'paused', 'finished'],
    default: 'waiting'
  },
  winner: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    default: null
  },
  winners: [{
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User'
    },
    winAmount: Number,
    hand: String
  }],
  startedAt: {
    type: Date,
    default: null
  },
  finishedAt: {
    type: Date,
    default: null
  },
  aiBots: [{
    botId: String,
    seat: Number,
    chips: Number,
    personality: String
  }],
  settings: {
    timeLimit: {
      type: Number,
      default: 30
    },
    autoStart: {
      type: Boolean,
      default: true
    },
    allowRebuy: {
      type: Boolean,
      default: true
    },
    maxRebuy: {
      type: Number,
      default: 3
    }
  }
}, {
  timestamps: true
});

// 索引
gameSchema.index({ gameType: 1, status: 1 });
gameSchema.index({ gameId: 1 });
gameSchema.index({ 'players.userId': 1 });

// 获取玩家
gameSchema.methods.getPlayer = function(userId) {
  return this.players.find(p => p.userId.toString() === userId.toString());
};

// 添加玩家
gameSchema.methods.addPlayer = function(userId, chips = 1000) {
  const availableSeat = this.getAvailableSeat();
  if (availableSeat === -1) return null;

  const player = {
    userId,
    seat: availableSeat,
    chips,
    status: 'waiting',
    cards: [],
    handRank: null
  };

  this.players.push(player);
  return player;
};

// 获取可用座位
gameSchema.methods.getAvailableSeat = function() {
  const occupiedSeats = new Set(this.players.map(p => p.seat));
  for (let i = 0; i < this.maxPlayers; i++) {
    if (!occupiedSeats.has(i)) return i;
  }
  return -1;
};

// 检查游戏是否可以开始
gameSchema.methods.canStart = function() {
  const realPlayers = this.players.filter(p => !p.isBot).length;
  return realPlayers >= 2 && this.status === 'waiting';
};

module.exports = mongoose.model('Game', gameSchema);