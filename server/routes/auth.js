const express = require('express');
const jwt = require('jsonwebtoken');
const User = require('../models/User');
const router = express.Router();

// 用户注册
router.post('/register', async (req, res) => {
  try {
    const { username, email, password, referrer } = req.body;
    
    // 验证输入
    if (!username || !email || !password) {
      return res.status(400).json({
        success: false,
        message: '请填写完整信息'
      });
    }

    // 验证用户名
    if (username.length < 3 || username.length > 20) {
      return res.status(400).json({
        success: false,
        message: '用户名长度必须在3-20个字符之间'
      });
    }

    // 验证密码
    if (password.length < 6) {
      return res.status(400).json({
        success: false,
        message: '密码长度至少6位'
      });
    }

    // 检查用户名是否已存在
    const existingUsername = await User.findOne({ username });
    if (existingUsername) {
      return res.status(400).json({
        success: false,
        message: '用户名已存在'
      });
    }

    // 检查邮箱是否已存在
    const existingEmail = await User.findOne({ email });
    if (existingEmail) {
      return res.status(400).json({
        success: false,
        message: '邮箱已注册'
      });
    }

    // 获取用户IP
    const registerIp = req.ip || req.connection.remoteAddress || '127.0.0.1';

    // 创建新用户（默认送500元宝）
    const user = new User({
      username,
      email,
      password,
      registerIp,
      gold: 500 // 注册送500元宝
    });

    await user.save();

    // 生成JWT令牌
    const token = jwt.sign(
      { userId: user._id },
      process.env.JWT_SECRET || 'your-secret-key',
      { expiresIn: '7d' }
    );

    console.log(`🎉 新用户注册成功: ${username} (ID: ${user._id})`);

    res.json({
      success: true,
      message: '注册成功',
      data: {
        token,
        user: {
          id: user._id,
          username: user.username,
          email: user.email,
          gold: user.gold,
          avatar: user.avatar,
          level: user.level,
          exp: user.exp,
          vipLevel: user.vipLevel
        }
      }
    });

  } catch (error) {
    console.error('❌ 注册失败:', error);
    res.status(500).json({
      success: false,
      message: '注册失败，请稍后重试'
    });
  }
});

// 用户登录
router.post('/login', async (req, res) => {
  try {
    const { username, password } = req.body;

    if (!username || !password) {
      return res.status(400).json({
        success: false,
        message: '请填写用户名和密码'
      });
    }

    // 查找用户
    const user = await User.findOne({
      $or: [
        { username },
        { email: username }
      ]
    });

    if (!user) {
      return res.status(400).json({
        success: false,
        message: '用户不存在'
      });
    }

    // 验证密码
    const isMatch = await user.comparePassword(password);
    if (!isMatch) {
      return res.status(400).json({
        success: false,
        message: '密码错误'
      });
    }

    // 检查账号状态
    if (user.status !== 'active') {
      return res.status(400).json({
        success: false,
        message: '账号已被冻结或封禁'
      });
    }

    // 更新最后登录时间
    user.lastLogin = new Date();
    user.isOnline = true;
    await user.save();

    // 生成JWT令牌
    const token = jwt.sign(
      { userId: user._id },
      process.env.JWT_SECRET || 'your-secret-key',
      { expiresIn: '7d' }
    );

    console.log(`👤 用户登录成功: ${user.username}`);

    res.json({
      success: true,
      message: '登录成功',
      data: {
        token,
        user: {
          id: user._id,
          username: user.username,
          email: user.email,
          gold: user.gold,
          avatar: user.avatar,
          level: user.level,
          exp: user.exp,
          vipLevel: user.vipLevel,
          cardCounter: user.cardCounter,
          totalGames: user.totalGames,
          winGames: user.winGames,
          winRate: user.getWinRate()
        }
      }
    });

  } catch (error) {
    console.error('❌ 登录失败:', error);
    res.status(500).json({
      success: false,
      message: '登录失败，请稍后重试'
    });
  }
});

// 验证token
router.post('/verify', async (req, res) => {
  try {
    const { token } = req.body;

    if (!token) {
      return res.status(400).json({
        success: false,
        message: 'Token不能为空'
      });
    }

    const decoded = jwt.verify(token, process.env.JWT_SECRET || 'your-secret-key');
    const user = await User.findById(decoded.userId).select('-password');

    if (!user) {
      return res.status(400).json({
        success: false,
        message: '用户不存在'
      });
    }

    user.isOnline = true;
    await user.save();

    res.json({
      success: true,
      data: { user }
    });

  } catch (error) {
    res.status(401).json({
      success: false,
      message: 'Token无效或已过期'
    });
  }
});

// 登出
router.post('/logout', async (req, res) => {
  try {
    const { userId } = req.body;

    if (userId) {
      await User.findByIdAndUpdate(userId, { isOnline: false });
    }

    res.json({
      success: true,
      message: '登出成功'
    });

  } catch (error) {
    res.status(500).json({
      success: false,
      message: '登出失败'
    });
  }
});

module.exports = router;