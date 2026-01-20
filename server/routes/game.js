const express = require('express');
const auth = require('../middleware/auth');
const Game = require('../models/Game');
const User = require('../models/User');
const router = express.Router();

// 创建游戏
router.post('/create', auth, async (req, res) => {
  try {
    const { gameType, settings } = req.body;
    const userId = req.user.userId;

    if (!gameType || !['poker', 'blackjack', 'mahjong', 'doudizhu', 'guandan', 'zhajinhua', 'baccarat'].includes(gameType)) {
      return res.status(400).json({
        success: false,
        message: '无效的游戏类型'
      });
    }

    const gameManager = global.gameManager;
    const game = await gameManager.createGame(gameType, settings);

    // 自动加入游戏
    const result = await gameManager.joinGame(game.gameId, userId, settings?.buyIn || 1000);

    res.json({
      success: true,
      message: '游戏创建成功',
      data: {
        game: result.game,
        player: result.player
      }
    });

  } catch (error) {
    console.error('❌ 创建游戏失败:', error);
    res.status(500).json({
      success: false,
      message: '创建游戏失败'
    });
  }
});

// 获取游戏列表
router.get('/list', auth, async (req, res) => {
  try {
    const { gameType, status } = req.query;
    const gameManager = global.gameManager;
    
    const games = await gameManager.getAvailableGames(gameType);
    
    res.json({
      success: true,
      data: games
    });

  } catch (error) {
    console.error('❌ 获取游戏列表失败:', error);
    res.status(500).json({
      success: false,
      message: '获取游戏列表失败'
    });
  }
});

// 加入游戏
router.post('/join', auth, async (req, res) => {
  try {
    const { gameId, buyIn } = req.body;
    const userId = req.user.userId;

    if (!gameId) {
      return res.status(400).json({
        success: false,
        message: '游戏ID不能为空'
      });
    }

    const gameManager = global.gameManager;
    const result = await gameManager.joinGame(gameId, userId, buyIn || 1000);

    res.json({
      success: true,
      message: '加入游戏成功',
      data: result
    });

  } catch (error) {
    console.error('❌ 加入游戏失败:', error);
    res.status(500).json({
      success: false,
      message: error.message || '加入游戏失败'
    });
  }
});

// 离开游戏
router.post('/leave', auth, async (req, res) => {
  try {
    const { gameId } = req.body;
    const userId = req.user.userId;

    const gameManager = global.gameManager;
    const success = await gameManager.leaveGame(gameId, userId);

    res.json({
      success,
      message: success ? '离开游戏成功' : '离开游戏失败'
    });

  } catch (error) {
    console.error('❌ 离开游戏失败:', error);
    res.status(500).json({
      success: false,
      message: '离开游戏失败'
    });
  }
});

// 获取游戏详情
router.get('/:gameId', auth, async (req, res) => {
  try {
    const { gameId } = req.params;
    const game = await Game.findOne({ gameId })
      .populate('players.userId', 'username avatar level');

    if (!game) {
      return res.status(404).json({
        success: false,
        message: '游戏不存在'
      });
    }

    res.json({
      success: true,
      data: game
    });

  } catch (error) {
    console.error('❌ 获取游戏详情失败:', error);
    res.status(500).json({
      success: false,
      message: '获取游戏详情失败'
    });
  }
});

// 游戏历史记录
router.get('/history/:userId', auth, async (req, res) => {
  try {
    const { userId } = req.params;
    const { limit } = req.query;

    const gameManager = global.gameManager;
    const history = await gameManager.getGameHistory(userId, parseInt(limit) || 50);

    res.json({
      success: true,
      data: history
    });

  } catch (error) {
    console.error('❌ 获取游戏历史失败:', error);
    res.status(500).json({
      success: false,
      message: '获取游戏历史失败'
    });
  }
});

// 购买增值服务 - 记牌器
router.post('/buy-card-counter', auth, async (req, res) => {
  try {
    const userId = req.user.userId;
    const price = 199; // 记牌器价格：199元宝

    const user = await User.findById(userId);
    
    if (!user) {
      return res.status(404).json({
        success: false,
        message: '用户不存在'
      });
    }

    if (user.gold < price) {
      return res.status(400).json({
        success: false,
        message: '元宝不足'
      });
    }

    if (user.cardCounter) {
      return res.status(400).json({
        success: false,
        message: '您已购买记牌器'
      });
    }

    // 扣除元宝并开通记牌器
    user.gold -= price;
    user.cardCounter = true;
    await user.save();

    console.log(`💰 用户 ${user.username} 购买记牌器，消耗 ${price} 元宝`);

    res.json({
      success: true,
      message: '购买记牌器成功',
      data: {
        gold: user.gold,
        cardCounter: user.cardCounter
      }
    });

  } catch (error) {
    console.error('❌ 购买记牌器失败:', error);
    res.status(500).json({
      success: false,
      message: '购买失败'
    });
  }
});

// 评估手牌
router.post('/evaluate-hand', auth, async (req, res) => {
  try {
    const { cards, communityCards } = req.body;

    if (!cards || !Array.isArray(cards)) {
      return res.status(400).json({
        success: false,
        message: '无效的牌数据'
      });
    }

    const PokerEvaluator = require('../utils/PokerEvaluator');
    const evaluator = new PokerEvaluator();
    
    let hand;
    if (communityCards && communityCards.length > 0) {
      // 如果有公共牌，评估最佳5张牌
      hand = evaluator.getBestHand([...cards, ...communityCards]);
    } else {
      // 只有手牌
      hand = evaluator.evaluateHand(cards);
    }

    res.json({
      success: true,
      data: hand
    });

  } catch (error) {
    console.error('❌ 评估手牌失败:', error);
    res.status(500).json({
      success: false,
      message: '评估失败'
    });
  }
});

module.exports = router;