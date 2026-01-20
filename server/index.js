const express = require('express');
const http = require('http');
const socketIo = require('socket.io');
const mongoose = require('mongoose');
const cors = require('cors');
const path = require('path');
require('dotenv').config();

const authRoutes = require('./routes/auth');
const gameRoutes = require('./routes/game');
const adminRoutes = require('./routes/admin');
const userRoutes = require('./routes/user');
const GameManager = require('./managers/GameManager');
const WebSocketHandler = require('./handlers/WebSocketHandler');

const app = express();
const server = http.createServer(app);
const io = socketIo(server, {
  cors: {
    origin: process.env.CLIENT_URL || "http://localhost:3000",
    methods: ["GET", "POST"]
  }
});

const PORT = process.env.PORT || 3001;

// 中间件
app.use(cors());
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// 数据库连接
mongoose.connect(process.env.MONGODB_URI || 'mongodb://localhost:27017/game-hall', {
  useNewUrlParser: true,
  useUnifiedTopology: true,
});

mongoose.connection.on('connected', () => {
  console.log('✅ 数据库连接成功');
});

mongoose.connection.on('error', (err) => {
  console.error('❌ 数据库连接错误:', err);
});

// 初始化游戏管理器
const gameManager = new GameManager();
global.gameManager = gameManager;

// Socket.io 处理程序
const wsHandler = new WebSocketHandler(io, gameManager);
wsHandler.setupHandlers();

// API路由
app.use('/api/auth', authRoutes);
app.use('/api/game', gameRoutes);
app.use('/api/admin', adminRoutes);
app.use('/api/user', userRoutes);

// 静态文件服务
app.use('/uploads', express.static(path.join(__dirname, '../uploads')));

// 健康检查
app.get('/health', (req, res) => {
  res.json({
    status: 'OK',
    timestamp: new Date().toISOString(),
    games: gameManager.getGameStats()
  });
});

server.listen(PORT, () => {
  console.log(`🚀 游戏服务器启动成功！`);
  console.log(`📡 WebSocket端口: ${PORT}`);
  console.log(`🎮 支持游戏: 棋牌、Blackjack、德州扑克`);
});

module.exports = app;