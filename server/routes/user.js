const express = require('express');
const auth = require('../middleware/auth');
const User = require('../models/User');
const Game = require('../models/Game');
const router = express.Router();

// 获取用户信息
router.get('/profile', auth, async (req, res) => {
  try {
    const userId = req.user.userId;
    const user = await User.findById(userId).select('-password');

    if (!user) {
      return res.status(404).json({
        success: false,
        message: '用户不存在'
      });
    }

    res.json({
      success: true,
      data: user
    });

  } catch (error) {
    console.error('❌ 获取用户资料失败:', error);
    res.status(500).json({
      success: false,
      message: '获取用户资料失败'
    });
  }
});

// 更新用户信息
router.put('/profile', auth, async (req, res) => {
  try {
    const userId = req.user.userId;
    const { avatar } = req.body;

    const user = await User.findByIdAndUpdate(
      userId,
      { avatar },
      { new: true }
    ).select('-password');

    if (!user) {
      return res.status(404).json({
        success: false,
        message: '用户不存在'
      });
    }

    res.json({
      success: true,
      message: '资料更新成功',
      data: user
    });

  } catch (error) {
    console.error('❌ 更新用户资料失败:', error);
    res.status(500).json({
      success: false,
      message: '更新用户资料失败'
    });
  }
});

// 获取用户游戏统计
router.get('/stats', auth, async (req, res) => {
  try {
    const userId = req.user.userId;
    
    const [user, gameStats] = await Promise.all([
      User.findById(userId).select('-password'),
      Game.aggregate([
        { $match: { 'players.userId': userId } },
        {
          $group: {
            _id: null,
            totalGames: { $sum: 1 },
            pokerGames: {
              $sum: { $cond: [{ $eq: ['$gameType', 'poker'] }, 1, 0] }
            },
            blackjackGames: {
              $sum: { $cond: [{ $eq: ['$gameType', 'blackjack'] }, 1, 0] }
            },
            mahjongGames: {
              $sum: { $cond: [{ $eq: ['$gameType', 'mahjong'] }, 1, 0] }
            }
          }
        }
      ])
    ]);

    if (!user) {
      return res.status(404).json({
        success: false,
        message: '用户不存在'
      });
    }

    const stats = gameStats[0] || { totalGames: 0, pokerGames: 0, blackjackGames: 0, mahjongGames: 0 };

    res.json({
      success: true,
      data: {
        user,
        gameStats: {
          totalGames: stats.totalGames,
          pokerGames: stats.pokerGames,
          blackjackGames: stats.blackjackGames,
          mahjongGames: stats.mahjongGames,
          winRate: user.getWinRate()
        }
      }
    });

  } catch (error) {
    console.error('❌ 获取用户统计失败:', error);
    res.status(500).json({
      success: false,
      message: '获取用户统计失败'
    });
  }
});

// 获取用户排行榜
router.get('/leaderboard', auth, async (req, res) => {
  try {
    const { type = 'gold', limit = 20 } = req.query;

    let sortField = 'gold';
    let sortOrder = -1;

    switch (type) {
      case 'level':
        sortField = 'level';
        break;
      case 'winrate':
        sortField = 'winGames';
        break;
      case 'experience':
        sortField = 'exp';
        break;
      default:
        sortField = 'gold';
    }

    const users = await User.find({ status: 'active' })
      .select('username level exp gold winGames totalGames vipLevel avatar')
      .sort({ [sortField]: sortOrder })
      .limit(parseInt(limit));

    // 添加排名
    const leaderboard = users.map((user, index) => ({
      ...user.toObject(),
      rank: index + 1,
      winRate: user.getWinRate()
    }));

    res.json({
      success: true,
      data: leaderboard
    });

  } catch (error) {
    console.error('❌ 获取排行榜失败:', error);
    res.status(500).json({
      success: false,
      message: '获取排行榜失败'
    });
  }
});

// 获取在线用户
router.get('/online', auth, async (req, res) => {
  try {
    const { limit = 50 } = req.query;

    const users = await User.find({ isOnline: true, status: 'active' })
      .select('username level avatar lastLogin')
      .sort({ lastLogin: -1 })
      .limit(parseInt(limit));

    res.json({
      success: true,
      data: users
    });

  } catch (error) {
    console.error('❌ 获取在线用户失败:', error);
    res.status(500).json({
      success: false,
      message: '获取在线用户失败'
    });
  }
});

module.exports = router;