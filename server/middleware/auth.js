const jwt = require('jsonwebtoken');
const User = require('../models/User');

// 验证JWT token的中间件
const auth = async (req, res, next) => {
  try {
    const token = req.header('Authorization')?.replace('Bearer ', '');
    
    if (!token) {
      return res.status(401).json({
        success: false,
        message: '没有提供认证token'
      });
    }

    const decoded = jwt.verify(token, process.env.JWT_SECRET || 'your-secret-key');
    const user = await User.findById(decoded.userId).select('-password');

    if (!user) {
      return res.status(401).json({
        success: false,
        message: '用户不存在'
      });
    }

    // 检查账号状态
    if (user.status !== 'active') {
      return res.status(401).json({
        success: false,
        message: '账号已被冻结或封禁'
      });
    }

    req.user = {
      userId: user._id.toString(),
      username: user.username,
      email: user.email
    };

    next();
  } catch (error) {
    console.error('❌ 认证失败:', error);
    res.status(401).json({
      success: false,
      message: '认证失败，请重新登录'
    });
  }
};

module.exports = auth;