const Game = require('../models/Game');
const User = require('../models/User');
const BotPlayer = require('../ai/BotPlayer');
const CardDeck = require('../utils/CardDeck');
const PokerEvaluator = require('../utils/PokerEvaluator');
const { v4: uuidv4 } = require('uuid');

class GameManager {
  constructor() {
    this.games = new Map(); // 当前运行的游戏
    this.bots = new Map();  // AI机器人池
    this.gameTimers = new Map(); // 游戏计时器
    this.cardDeck = new CardDeck();
    this.evaluator = new PokerEvaluator();
    this.botIdCounter = 1;
    
    // 初始化机器人池
    this.initializeBotPool();
    
    console.log('🎮 游戏管理器初始化完成');
  }

  // 初始化AI机器人池
  initializeBotPool() {
    const botCount = 20; // 预生成20个机器人
    for (let i = 0; i < botCount; i++) {
      const botId = `BOT_${String(i + 1).padStart(3, '0')}`;
      const bot = new BotPlayer(botId, 'poker', 1000 + Math.random() * 2000);
      this.bots.set(botId, bot);
    }
    console.log(`🤖 机器人池初始化完成: ${botCount}个AI玩家就绪`);
  }

  // 获取游戏统计
  getGameStats() {
    const stats = {
      totalGames: this.games.size,
      activeGames: 0,
      waitingGames: 0,
      totalPlayers: 0,
      botPlayers: 0
    };

    this.games.forEach(game => {
      if (game.status === 'playing') stats.activeGames++;
      if (game.status === 'waiting') stats.waitingGames++;
      stats.totalPlayers += game.players.length;
      stats.botPlayers += game.players.filter(p => p.isBot).length;
    });

    return stats;
  }

  // 创建游戏
  async createGame(gameType, settings = {}) {
    try {
      const gameId = uuidv4().slice(0, 8).toUpperCase();
      
      const gameData = {
        gameType,
        gameId,
        maxPlayers: settings.maxPlayers || (gameType === 'blackjack' ? 7 : 9),
        blinds: settings.blinds || { small: 10, big: 20 },
        settings: {
          timeLimit: settings.timeLimit || 30,
          autoStart: settings.autoStart !== false,
          allowRebuy: settings.allowRebuy !== false,
          maxRebuy: settings.maxRebuy || 3,
          ...settings
        }
      };

      const game = new Game(gameData);
      await game.save();
      
      this.games.set(gameId, game);
      
      console.log(`🎲 游戏创建成功: ${gameId} (${gameType})`);
      return game;
    } catch (error) {
      console.error('❌ 创建游戏失败:', error);
      throw error;
    }
  }

  // 获取可用游戏列表
  async getAvailableGames(gameType = null) {
    try {
      const query = { status: 'waiting' };
      if (gameType) query.gameType = gameType;
      
      const games = await Game.find(query)
        .populate('players.userId', 'username avatar level')
        .sort({ createdAt: -1 })
        .limit(20);

      return games;
    } catch (error) {
      console.error('❌ 获取游戏列表失败:', error);
      return [];
    }
  }

  // 玩家加入游戏
  async joinGame(gameId, userId, buyIn = 1000) {
    try {
      const game = await Game.findOne({ gameId });
      if (!game) {
        throw new Error('游戏不存在');
      }

      if (game.status !== 'waiting') {
        throw new Error('游戏已开始，无法加入');
      }

      if (game.players.length >= game.maxPlayers) {
        throw new Error('游戏已满');
      }

      // 检查用户余额
      const user = await User.findById(userId);
      if (!user || user.gold < buyIn) {
        throw new Error('余额不足');
      }

      // 检查是否已在游戏中
      const existingPlayer = game.players.find(p => p.userId.toString() === userId.toString());
      if (existingPlayer) {
        throw new Error('您已在游戏中');
      }

      // 添加玩家
      const player = game.addPlayer(userId, buyIn);
      if (!player) {
        throw new Error('加入游戏失败');
      }

      // 扣除买入费用
      user.gold -= buyIn;
      await user.save();

      await game.save();
      this.games.set(gameId, game);

      console.log(`👤 玩家 ${user.username} 加入游戏 ${gameId}`);

      // 检查是否需要添加机器人
      if (game.players.length >= 2 && game.settings.autoStart) {
        this.startGame(gameId);
      }

      return { success: true, game, player };
    } catch (error) {
      console.error('❌ 加入游戏失败:', error);
      throw error;
    }
  }

  // 玩家离开游戏
  async leaveGame(gameId, userId) {
    try {
      const game = this.games.get(gameId);
      if (!game) {
        // 尝试从数据库加载（如果内存中没有）
        const dbGame = await Game.findOne({ gameId });
        if (!dbGame) return { success: false, message: '游戏不存在' };
        // 如果数据库有但内存没有，可能重启过，暂时不处理内存同步，直接返回
        return { success: false, message: '游戏不在运行中' };
      }

      const playerIndex = game.players.findIndex(p => p.userId.toString() === userId.toString());
      if (playerIndex === -1) {
        return { success: false, message: '玩家不在游戏中' };
      }

      const player = game.players[playerIndex];

      // 退还金币逻辑：如果游戏处于等待状态，或者玩家是坐下但未开始游戏的状态
      if (game.status === 'waiting') {
          const user = await User.findById(userId);
          if (user) {
              // 假设入场时扣除了 buyIn，这里简单处理：退还玩家当前的筹码数
              // 注意：这可能不准确，如果 buyIn 和 chips 不一致。
              // 最好记录 initialBuyIn。但在当前模型下，player.chips 应该是剩余筹码。
              // 如果还没输赢，chips 应该等于 buyIn。
              // 为了安全，我们退还 player.chips。
              // 另外，如果玩家已经下注了（在 waiting 状态下不太可能，除非是盲注），需要小心。
              // 简单起见，waiting 状态下全额退款（即退还当前筹码）。
              
              // 修正：joinGame 时扣除了 buyIn 并给了 player.chips = buyIn。
              // 所以退还 player.chips 是合理的。
              user.gold += player.chips;
              await user.save();
              console.log(`💰 玩家 ${user.username} 离开游戏，退还金币: ${player.chips}`);
          }
      }

      // 移除玩家
      game.players.splice(playerIndex, 1);
      
      // 如果房间空了，销毁房间
      if (game.players.length === 0) {
          this.games.delete(gameId);
          await Game.deleteOne({ gameId }); // 或者 update status = 'finished'
          console.log(`🗑️ 房间 ${gameId} 已销毁（无人）`);
      } else {
          // 如果房主离开了，可能需要移交房主（暂时不处理）
          // 如果游戏正在进行且玩家离开，可能需要处理弃牌逻辑
          if (game.status === 'playing' && player.status !== 'folded') {
              // 强制弃牌
              // 这里可能需要触发游戏逻辑更新，比较复杂，暂时略过，假设玩家在 waiting 时离开为主
          }
          await game.save();
      }

      return { success: true, gameId, userId };

    } catch (error) {
      console.error('❌ 离开游戏失败:', error);
      throw error;
    }
  }

  // AI机器人加入游戏
  async botJoinGame(gameId) {
    try {
      const game = this.games.get(gameId);
      if (!game) {
        throw new Error('游戏不存在');
      }

      if (game.players.length >= game.maxPlayers) {
        return null; // 游戏已满
      }

      // 从机器人池获取机器人
      const bot = this.getAvailableBot();
      if (!bot) {
        console.warn('⚠️ 无可用机器人');
        return null;
      }

      bot.joinGame(game, game.getAvailableSeat());
      
      // 添加机器人到游戏
      const botPlayer = {
        userId: null,
        seat: bot.seat,
        chips: bot.chips,
        status: 'waiting',
        isBot: true,
        botId: bot.id,
        cards: [],
        handRank: null
      };

      game.players.push(botPlayer);
      game.aiBots.push({
        botId: bot.id,
        seat: bot.seat,
        chips: bot.chips,
        personality: bot.personality.type
      });

      await game.save();
      this.games.set(gameId, game);

      console.log(`🤖 机器人 ${bot.id} 加入游戏 ${gameId}`);
      return bot;
    } catch (error) {
      console.error('❌ AI加入游戏失败:', error);
      return null;
    }
  }

  // 获取可用机器人
  getAvailableBot() {
    const bots = Array.from(this.bots.values());
    const availableBots = bots.filter(bot => !bot.seat); // 不在游戏中的机器人
    
    if (availableBots.length === 0) {
      // 创建新机器人
      const botId = `BOT_${String(this.botIdCounter++).padStart(3, '0')}`;
      const bot = new BotPlayer(botId, 'poker', 1000 + Math.random() * 2000);
      this.bots.set(botId, bot);
      return bot;
    }

    return availableBots[Math.floor(Math.random() * availableBots.length)];
  }

  // 开始游戏
  async startGame(gameId) {
    try {
      const game = this.games.get(gameId);
      if (!game) {
        throw new Error('游戏不存在');
      }

      if (game.players.length < 2) {
        // 玩家不足，添加机器人
        const botsNeeded = 2 - game.players.length;
        for (let i = 0; i < botsNeeded; i++) {
          await this.botJoinGame(gameId);
        }
      }

      if (game.players.length < 2) {
        throw new Error('游戏人数不足');
      }

      // 更新游戏状态
      game.status = 'playing';
      game.startedAt = new Date();
      
      // 初始化牌局
      this.initializeGameRound(game);
      
      await game.save();
      
      console.log(`🎮 游戏开始: ${gameId} (${game.players.length} 玩家)`);
      
      return game;
    } catch (error) {
      console.error('❌ 游戏开始失败:', error);
      throw error;
    }
  }

  // 初始化游戏回合
  initializeGameRound(game) {
    // 重置牌堆
    this.cardDeck.reset();
    
    // 设置庄家位置
    game.dealerSeat = (game.dealerSeat + 1) % game.players.length;
    game.smallBlindSeat = (game.dealerSeat + 1) % game.players.length;
    game.bigBlindSeat = (game.smallBlindSeat + 1) % game.players.length;
    
    // 发私人牌
    game.players.forEach((player, index) => {
      if (!player.isBot) {
        player.cards = this.cardDeck.dealCards(2);
      } else {
        // AI机器人接收牌
        const bot = this.bots.get(player.botId);
        if (bot) {
          const cards = this.cardDeck.dealCards(2);
          bot.receiveCards(cards);
          player.cards = cards;
        }
      }
      player.status = 'playing';
      player.betAmount = 0;
    });

    // 设置盲注
    this.postBlinds(game);
    
    // 设置当前玩家
    game.currentPlayerIndex = (game.bigBlindSeat + 1) % game.players.length;
    game.round = 'preflop';
    game.communityCards = [];
    game.pot = 0;
  }

  // 下盲注
  postBlinds(game) {
    const smallBlindPlayer = game.players[game.smallBlindSeat];
    const bigBlindPlayer = game.players[game.bigBlindSeat];

    if (smallBlindPlayer && smallBlindPlayer.chips >= game.blinds.small) {
      smallBlindPlayer.betAmount = game.blinds.small;
      smallBlindPlayer.chips -= game.blinds.small;
    }

    if (bigBlindPlayer && bigBlindPlayer.chips >= game.blinds.big) {
      bigBlindPlayer.betAmount = game.blinds.big;
      bigBlindPlayer.chips -= game.blinds.big;
    }

    game.currentBet = game.blinds.big;
    game.pot = (smallBlindPlayer?.betAmount || 0) + (bigBlindPlayer?.betAmount || 0);
  }

  // 处理玩家行动
  async handlePlayerAction(gameId, userId, action, amount = 0) {
    try {
      const game = this.games.get(gameId);
      if (!game) {
        throw new Error('游戏不存在');
      }

      const player = game.players.find(p => p.userId.toString() === userId.toString());
      if (!player) {
        throw new Error('玩家不在游戏中');
      }

      // 如果是回合制操作，检查是否轮到该玩家
      const turnBasedActions = ['fold', 'check', 'call', 'bet', 'raise', 'all-in'];
      if (turnBasedActions.includes(action)) {
        const currentPlayer = game.players[game.currentPlayerIndex];
        if (!currentPlayer || currentPlayer.userId.toString() !== userId.toString()) {
          throw new Error('不是您的回合');
        }
      }

      // 验证行动
      this.validateAction(game, player, action, amount);
      
      // 执行行动
      this.executeAction(game, player, action, amount);

      // 检查是否需要继续
      if (turnBasedActions.includes(action)) { 
        if (this.shouldContinue(game)) {
          this.nextPlayer(game);
        } else {
          this.proceedToNextRound(game);
        }
      }

      await game.save();
      return { success: true, game };
    } catch (error) {
      console.error('❌ 处理玩家行动失败:', error);
      return { success: false, message: error.message };
    }
  }

  // 验证行动
  validateAction(game, player, action, amount) {
    // 允许特殊行动（如坐下、准备等）
    if (['sitDown', 'standUp', 'ready'].includes(action)) {
      return;
    }

    if (player.status === 'folded') {
      throw new Error('您已弃牌');
    }

    const validActions = this.getValidActions(game, player);
    if (!validActions.includes(action)) {
      throw new Error(`无效的行动: ${action}`);
    }

    if (['bet', 'raise'].includes(action) && amount <= 0) {
      throw new Error('下注金额必须大于0');
    }

    if (amount > player.chips) {
      throw new Error('筹码不足');
    }
  }

  // 获取有效行动
  getValidActions(game, player) {
    const actions = ['fold'];
    const callAmount = game.currentBet - player.betAmount;

    if (callAmount === 0) {
      actions.push('check');
      if (player.chips > 0) actions.push('bet');
    } else {
      if (player.chips >= callAmount) actions.push('call');
      if (player.chips > callAmount) actions.push('raise');
    }

    if (player.chips <= callAmount) {
      actions.push('all-in');
    }

    return actions;
  }

  // 执行行动
  executeAction(game, player, action, amount) {
    switch (action) {
      case 'sitDown':
        // 玩家坐下逻辑
        console.log(`💺 玩家 ${player.userId} 坐下，座位: ${amount}`);
        
        let targetSeat = amount;
        if (typeof amount !== 'number' || amount < 0 || amount >= game.maxPlayers) {
            // 自动分配座位 (优先使用当前座位)
            if (player.seat !== undefined && player.seat >= 0) {
                targetSeat = player.seat;
            } else {
                const takenSeats = game.players.map(p => p.seat).filter(s => s !== undefined);
                for (let i = 0; i < game.maxPlayers; i++) {
                    if (!takenSeats.includes(i)) {
                        targetSeat = i;
                        break;
                    }
                }
            }
        }

        if (targetSeat !== undefined) {
             // 检查座位是否被占用 (排除自己)
             const isSeatTaken = game.players.some(p => p.seat === targetSeat && p.userId.toString() !== player.userId.toString());
             
             if (!isSeatTaken) {
                 player.seat = targetSeat;
                 player.status = 'ready'; // 坐下后即为准备状态
                 console.log(`✅ 玩家 ${player.userId} 成功入座 ${targetSeat}`);
             } else {
                  console.warn(`⚠️ 座位 ${targetSeat} 已被占用`);
                  // 如果原座位有效，保持原座位
             }
        }
        break;
      case 'fold':
        player.status = 'folded';
        break;

      case 'check':
        // 不需要操作
        break;

      case 'call':
        const callAmount = game.currentBet - player.betAmount;
        player.chips -= callAmount;
        player.betAmount += callAmount;
        game.pot += callAmount;
        break;

      case 'bet':
      case 'raise':
        const raiseAmount = amount - player.betAmount;
        player.chips -= raiseAmount;
        player.betAmount += raiseAmount;
        game.currentBet = amount;
        game.pot += raiseAmount;
        break;

      case 'all-in':
        const allInAmount = player.chips;
        player.betAmount += allInAmount;
        player.chips = 0;
        player.status = 'all-in';
        game.pot += allInAmount;
        
        if (allInAmount > game.currentBet) {
          game.currentBet = allInAmount;
        }
        break;
    }
  }

  // 下一个玩家
  nextPlayer(game) {
    do {
      game.currentPlayerIndex = (game.currentPlayerIndex + 1) % game.players.length;
    } while (game.players[game.currentPlayerIndex].status === 'folded');
  }

  // 是否继续当前回合
  shouldContinue(game) {
    const activePlayers = game.players.filter(p => p.status !== 'folded');
    if (activePlayers.length <= 1) return false;

    const allActivePlayers = game.players.filter(p => p.status === 'playing');
    if (allActivePlayers.length === 0) return false;

    // 检查是否所有人都行动过
    const currentPlayer = game.players[game.currentPlayerIndex];
    return currentPlayer.betAmount < game.currentBet || allActivePlayers.some(p => p.betAmount !== game.currentBet);
  }

  // 进入下一轮
  proceedToNextRound(game) {
    const rounds = ['preflop', 'flop', 'turn', 'river', 'showdown'];
    const currentRoundIndex = rounds.indexOf(game.round);

    if (currentRoundIndex >= rounds.length - 1) {
      this.showdown(game);
      return;
    }

    // 进入下一轮
    game.round = rounds[currentRoundIndex + 1];
    game.currentBet = 0;
    
    // 发公共牌
    if (game.round === 'flop') {
      game.communityCards = this.cardDeck.dealCards(3);
    } else if (game.round === 'turn' || game.round === 'river') {
      game.communityCards.push(this.cardDeck.deal());
    }

    // 重置玩家下注
    game.players.forEach(player => {
      if (player.status === 'playing') {
        player.betAmount = 0;
      }
    });

    // 设置当前玩家
    const firstActivePlayer = game.players.findIndex(p => p.status === 'playing');
    game.currentPlayerIndex = firstActivePlayer >= 0 ? firstActivePlayer : 0;
  }

  // 摊牌
  showdown(game) {
    const activePlayers = game.players.filter(p => p.status !== 'folded');
    
    if (activePlayers.length === 1) {
      // 只有一人未弃牌，直接获胜
      this.awardWinner(game, activePlayers[0]);
    } else {
      // 多人比较手牌
      const hands = activePlayers.map(player => ({
        player,
        hand: this.evaluator.getBestHand([...player.cards, ...game.communityCards])
      }));

      // 找到最好的手牌
      let bestHand = hands[0];
      const winners = [bestHand];

      for (let i = 1; i < hands.length; i++) {
        const comparison = this.evaluator.compareHands(hands[i].hand, bestHand.hand);
        if (comparison > 0) {
          bestHand = hands[i];
          winners.length = 0;
          winners.push(hands[i]);
        } else if (comparison === 0) {
          winners.push(hands[i]);
        }
      }

      // 分配奖金
      this.awardWinners(game, winners);
    }

    game.round = 'finished';
    game.finishedAt = new Date();
    game.status = 'waiting'; // 允许继续游戏
  }

  // 分配奖金给单个获胜者
  awardWinner(game, winner) {
    winner.chips += game.pot;
    game.pot = 0;
    game.winner = winner.userId;
    
    // 更新统计数据
    this.updatePlayerStats(winner.userId, true);
  }

  // 分配奖金给多个获胜者
  awardWinners(game, winners) {
    const splitAmount = Math.floor(game.pot / winners.length);
    
    winners.forEach(winner => {
      winner.player.chips += splitAmount;
      game.winners.push({
        userId: winner.player.userId,
        winAmount: splitAmount,
        hand: winner.hand.name
      });
      
      // 更新统计数据
      this.updatePlayerStats(winner.player.userId, true);
    });

    game.pot = 0;
  }

  // 更新玩家统计
  async updatePlayerStats(userId, won = false) {
    try {
      const user = await User.findById(userId);
      if (user) {
        user.totalGames += 1;
        if (won) user.winGames += 1;
        user.addExp(won ? 50 : 10);
        await user.save();
      }
    } catch (error) {
      console.error('❌ 更新玩家统计失败:', error);
    }
  }

  // 机器人决策
  async processBotActions(gameId) {
    const game = this.games.get(gameId);
    if (!game) return;

    const currentPlayer = game.players[game.currentPlayerIndex];
    if (!currentPlayer || !currentPlayer.isBot) return;

    const bot = this.bots.get(currentPlayer.botId);
    if (!bot) return;

    try {
      // 机器人思考时间
      const thinkingTime = bot.actionTime || 1000;
      await new Promise(resolve => setTimeout(resolve, thinkingTime));

      // 获取游戏状态
      const gameState = {
        round: game.round,
        currentBet: game.currentBet,
        pot: game.pot,
        players: game.players,
        communityCards: game.communityCards
      };

      // 机器人做出决策
      const decision = bot.makeDecision(gameState);
      if (decision) {
        await this.handlePlayerAction(gameId, currentPlayer.botId, decision.action, decision.amount);
        
        console.log(`🤖 机器人 ${bot.id} 行动: ${decision.action} ${decision.amount || ''}`);
      }
    } catch (error) {
      console.error('❌ 机器人决策失败:', error);
    }
  }

  // 离开游戏
  async leaveGame(gameId, userId) {
    try {
      const game = this.games.get(gameId);
      if (!game) return false;

      const playerIndex = game.players.findIndex(p => 
        p.userId && p.userId.toString() === userId.toString()
      );

      if (playerIndex === -1) return false;

      const player = game.players[playerIndex];
      const user = await User.findById(userId);
      
      if (user) {
        // 退还剩余筹码
        user.gold += player.chips;
        await user.save();
      }

      // 移除玩家
      game.players.splice(playerIndex, 1);
      
      // 如果游戏空了就删除
      if (game.players.length === 0) {
        this.games.delete(gameId);
        await Game.findOneAndDelete({ gameId });
      } else {
        await game.save();
      }

      console.log(`👤 玩家 ${userId} 离开游戏 ${gameId}`);
      return true;
    } catch (error) {
      console.error('❌ 离开游戏失败:', error);
      return false;
    }
  }

  // 获取游戏历史
  async getGameHistory(userId, limit = 50) {
    try {
      const games = await Game.find({
        'players.userId': userId,
        status: { $in: ['finished', 'waiting'] }
      })
      .populate('players.userId', 'username avatar')
      .sort({ finishedAt: -1 })
      .limit(limit);

      return games;
    } catch (error) {
      console.error('❌ 获取游戏历史失败:', error);
      return [];
    }
  }
}

module.exports = GameManager;