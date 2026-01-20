const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');

const userSchema = new mongoose.Schema({
  username: {
    type: String,
    required: true,
    unique: true,
    minlength: 3,
    maxlength: 20
  },
  email: {
    type: String,
    required: true,
    unique: true,
    lowercase: true
  },
  password: {
    type: String,
    required: true,
    minlength: 6
  },
  gold: {
    type: Number,
    default: 500,
    min: 0
  },
  avatar: {
    type: String,
    default: '/uploads/avatars/default.png'
  },
  level: {
    type: Number,
    default: 1
  },
  exp: {
    type: Number,
    default: 0
  },
  vipLevel: {
    type: Number,
    default: 0
  },
  cardCounter: {
    type: Boolean,
    default: false
  },
  isBot: {
    type: Boolean,
    default: false
  },
  isOnline: {
    type: Boolean,
    default: false
  },
  lastLogin: {
    type: Date,
    default: Date.now
  },
  totalGames: {
    type: Number,
    default: 0
  },
  winGames: {
    type: Number,
    default: 0
  },
  totalRecharge: {
    type: Number,
    default: 0
  },
  registerIp: {
    type: String,
    required: true
  },
  status: {
    type: String,
    enum: ['active', 'banned', 'frozen'],
    default: 'active'
  }
}, {
  timestamps: true
});

// 密码哈希
userSchema.pre('save', async function(next) {
  if (!this.isModified('password')) return next();
  
  try {
    const salt = await bcrypt.genSalt(10);
    this.password = await bcrypt.hash(this.password, salt);
    next();
  } catch (error) {
    next(error);
  }
});

// 比较密码
userSchema.methods.comparePassword = async function(candidatePassword) {
  return bcrypt.compare(candidatePassword, this.password);
};

// 计算胜率
userSchema.methods.getWinRate = function() {
  if (this.totalGames === 0) return 0;
  return Math.round((this.winGames / this.totalGames) * 100);
};

// 添加经验
userSchema.methods.addExp = function(amount) {
  this.exp += amount;
  const newLevel = Math.floor(this.exp / 1000) + 1;
  if (newLevel > this.level) {
    this.level = newLevel;
  }
};

module.exports = mongoose.model('User', userSchema);