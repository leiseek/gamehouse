const express = require('express');
const auth = require('../middleware/auth');
const User = require('../models/User');
const Game = require('../models/Game');
const router = express.Router();

// 管理员授权中间件
const requireAdmin = (req, res, next) => {
  if (!req.user || req.user.role !== 'admin') {
    return res.status(403).json({
      success: false,
      message: '需要管理员权限'
    });
  }
  next();
};

// 获取用户列表
router.get('/users', auth, async (req, res) => {
  try {
    const { page = 1, limit = 20, search, status } = req.query;
    
    const query = {};
    if (search) {
      query.$or = [
        { username: { $regex: search, $options: 'i' } },
        { email: { $regex: search, $options: 'i' } }
      ];
    }
    if (status) {
      query.status = status;
    }

    const users = await User.find(query)
      .select('-password')
      .sort({ createdAt: -1 })
      .limit(limit * 1)
      .skip((page - 1) * limit);

    const total = await User.countDocuments(query);

    res.json({
      success: true,
      data: {
        users,
        pagination: {
          page: parseInt(page),
          limit: parseInt(limit),
          total,
          pages: Math.ceil(total / limit)
        }
      }
    });

  } catch (error) {
    console.error('❌ 获取用户列表失败:', error);
    res.status(500).json({
      success: false,
      message: '获取用户列表失败'
    });
  }
});

// 获取用户详情
router.get('/users/:userId', auth, async (req, res) => {
  try {
    const { userId } = req.params;
    
    const user = await User.findById(userId)
      .select('-password');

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
    console.error('❌ 获取用户详情失败:', error);
    res.status(500).json({
      success: false,
      message: '获取用户详情失败'
    });
  }
});

// 修改用户状态
router.put('/users/:userId/status', auth, async (req, res) => {
  try {
    const { userId } = req.params;
    const { status } = req.body;

    if (!['active', 'banned', 'frozen'].includes(status)) {
      return res.status(400).json({
        success: false,
        message: '无效的状态值'
      });
    }

    const user = await User.findByIdAndUpdate(
      userId,
      { status },
      { new: true }
    ).select('-password');

    if (!user) {
      return res.status(404).json({
        success: false,
        message: '用户不存在'
      });
    }

    console.log(`🔒 用户 ${user.username} 状态修改为: ${status}`);

    res.json({
      success: true,
      message: '状态修改成功',
      data: user
    });

  } catch (error) {
    console.error('❌ 修改用户状态失败:', error);
    res.status(500).json({
      success: false,
      message: '修改状态失败'
    });
  }
});

// 手动给用户充值元宝
router.post('/users/:userId/recharge', auth, async (req, res) => {
  try {
    const { userId } = req.params;
    const { amount, reason } = req.body;

    if (!amount || amount <= 0) {
      return res.status(400).json({
        success: false,
        message: '充值金额必须大于0'
      });
    }

    if (amount > 1000000) {
      return res.status(400).json({
        success: false,
        message: '单次充值不能超过100万'
      });
    }

    const user = await User.findById(userId);
    if (!user) {
      return res.status(404).json({
        success: false,
        message: '用户不存在'
      });
    }

    // 充值元宝
    user.gold += amount;
    user.totalRecharge += amount;
    await user.save();

    // TODO: 充值日志记录
    console.log(`💎 手动充值: 用户 ${user.username} +${amount} 元宝 (${reason || '无原因'})`);

    res.json({
      success: true,
      message: '充值成功',
      data: {
        userId: user._id,
        username: user.username,
        gold: user.gold,
        rechargeAmount: amount
      }
    });

  } catch (error) {
    console.error('❌ 充值失败:', error);
    res.status(500).json({
      success: false,
      message: '充值失败'
    });
  }
});

// 批量充值
router.post('/recharge-batch', auth, async (req, res) => {
  try {
    const { userIds, amount, reason } = req.body;

    if (!Array.isArray(userIds) || userIds.length === 0) {
      return res.status(400).json({
        success: false,
        message: '用户ID列表不能为空'
      });
    }

    if (!amount || amount <= 0) {
      return res.status(400).json({
        success: false,
        message: '充值金额必须大于0'
      });
    }

    const results = [];
    for (const userId of userIds) {
      try {
        const user = await User.findById(userId);
        if (user) {
          user.gold += amount;
          user.totalRecharge += amount;
          await user.save();

          results.push({
            userId: user._id,
            username: user.username,
            success: true,
            newGold: user.gold
          });
        }
      } catch (err) {
        results.push({
          userId,
          success: false,
          error: err.message
        });
      }
    }

    console.log(`💎 批量充值: ${results.filter(r => r.success).length} 个用户，每人 +${amount} 元宝`);

    res.json({
      success: true,
      message: '批量充值完成',
      data: results
    });

  } catch (error) {
    console.error('❌ 批量充值失败:', error);
    res.status(500).json({
      success: false,
      message: '批量充值失败'
    });
  }
});

// 获取游戏列表
router.get('/games', auth, async (req, res) => {
  try {
    const { page = 1, limit = 20, status, gameType } = req.query;

    const query = {};
    if (status) query.status = status;
    if (gameType) query.gameType = gameType;

    const games = await Game.find(query)
      .populate('players.userId', 'username')
      .sort({ createdAt: -1 })
      .limit(limit * 1)
      .skip((page - 1) * limit);

    const total = await Game.countDocuments(query);

    res.json({
      success: true,
      data: {
        games,
        pagination: {
          page: parseInt(page),
          limit: parseInt(limit),
          total,
          pages: Math.ceil(total / limit)
        }
      }
    });

  } catch (error) {
    console.error('❌ 获取游戏列表失败:', error);
    res.status(500).json({
      success: false,
      message: '获取游戏列表失败'
    });
  }
});

// 获取游戏详情
router.get('/games/:gameId', auth, async (req, res) => {
  try {
    const { gameId } = req.params;
    const game = await Game.findOne({ gameId })
      .populate('players.userId', 'username avatar level')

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

// 结束游戏
router.post('/games/:gameId/end', auth, async (req, res) => {
  try {
    const { gameId } = req.params;
    const game = await Game.findOneAndUpdate(
      { gameId },
      { 
        status: 'finished',
        finishedAt: new Date()
      },
      { new: true }
    );

    if (!game) {
      return res.status(404).json({
        success: false,
        message: '游戏不存在'
      });
    }

    console.log(`🎮 管理员强制结束游戏: ${gameId}`);

    res.json({
      success: true,
      message: '游戏已结束'
    });

  } catch (error) {
    console.error('❌ 结束游戏失败:', error);
    res.status(500).json({
      success: false,
      message: '结束游戏失败'
    });
  }
});

// 获取运营数据
router.get('/statistics', auth, async (req, res) => {
  try {
    const { days = 7 } = req.query;
    const startDate = new Date();
    startDate.setDate(startDate.getDate() - days);

    const stats = await Promise.all([
      User.countDocuments(),
      User.countDocuments({ createdAt: { $gte: startDate } }),
      User.countDocuments({ isOnline: true }),
      Game.countDocuments(),
      Game.countDocuments({ createdAt: { $gte: startDate } }),
      User.aggregate([
        { $group: { _id: null, totalGold: { $sum: '$gold' } } }
      ]),
      User.countDocuments({ gold: { $gte: 10000 } }),
      Game.aggregate([
        { $match: { status: 'finished' } },
        { $group: { _id: '$gameType', count: { $sum: 1 } } }
      ])
    ]);

    const [totalUsers, newUsers, onlineUsers, totalGames, newGames, totalGoldData, richUsers, gameTypeStats] = stats;

    res.json({
      success: true,
      data: {
        overview: {
          totalUsers,
          newUsers,
          onlineUsers,
          totalGames,
          newGames,
          totalGold: totalGoldData[0]?.totalGold || 0,
          richUsers,
          activeGames: await Game.countDocuments({ status: 'playing' })
        },
        gameTypeStats,
        timestamp: new Date()
      }
    });

  } catch (error) {
    console.error('❌ 获取统计数据失败:', error);
    res.status(500).json({
      success: false,
      message: '获取统计数据失败'
    });
  }
});

module.exports = router;