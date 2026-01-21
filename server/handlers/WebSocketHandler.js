class WebSocketHandler {
  constructor(io, gameManager) {
    this.io = io;
    this.gameManager = gameManager;
    this.connectedUsers = new Map(); // userId -> socketId
    this.userSockets = new Map(); // socketId -> userId
    
    this.setupGlobalHandlers();
    console.log('🔌 WebSocket处理器初始化完成');
  }

  setupGlobalHandlers() {
    this.io.on('connection', (socket) => {
      console.log(`🔗 Socket连接成功: ${socket.id}`);
      
      this.setupSocketHandlers(socket);
      
      socket.on('disconnect', () => {
        this.handleDisconnect(socket);
      });
    });
  }

  setupSocketHandlers(socket) {
    // 用户认证
    socket.on('user:auth', async ({ userId, token }) => {
      await this.handleUserAuth(socket, userId, token);
    });

    // 加入游戏房间
    socket.on('game:join', async ({ gameId, userId }) => {
      await this.handleGameJoin(socket, gameId, userId);
    });

    // 离开游戏房间
    socket.on('game:leave', async ({ gameId, userId }) => {
      await this.handleGameLeave(socket, gameId, userId);
    });

    // 玩家行动
    socket.on('game:action', async ({ gameId, userId, action, amount }) => {
      await this.handleGameAction(socket, gameId, userId, action, amount);
    });

    // 聊天消息
    socket.on('game:chat', async ({ gameId, userId, message }) => {
      await this.handleChatMessage(socket, gameId, userId, message);
    });

    // 心跳检测
    socket.on('ping', () => {
      socket.emit('pong');
    });
  }

  async handleUserAuth(socket, userId, token) {
    try {
      if (!userId || !token) {
        socket.emit('auth:error', { message: '认证信息不完整' });
        return;
      }

      // 验证token
      const jwt = require('jsonwebtoken');
      jwt.verify(token, process.env.JWT_SECRET || 'your-secret-key');

      // 保存连接关系
      this.connectedUsers.set(userId, socket.id);
      this.userSockets.set(socket.id, userId);
      
      socket.join(`user:${userId}`);
      
      console.log(`✅ 用户认证成功: ${userId} -> ${socket.id}`);
      socket.emit('auth:success', { userId });

    } catch (error) {
      console.error('❌ 用户认证失败:', error);
      socket.emit('auth:error', { message: '认证失败' });
    }
  }

  async handleGameJoin(socket, gameId, userId) {
    try {
      console.log(`🎮 用户 ${userId} 加入游戏房间: ${gameId}`);
      
      socket.join(`game:${gameId}`);
      
      // 广播给其他玩家
      socket.to(`game:${gameId}`).emit('player:joined', {
        userId,
        timestamp: Date.now()
      });

      // 发送当前游戏状态
      const game = await this.gameManager.games.get(gameId);
      if (game) {
        socket.emit('game:state', {
          gameId,
          state: game,
          timestamp: Date.now()
        });
      }

    } catch (error) {
      console.error('❌ 加入游戏房间失败:', error);
      socket.emit('game:error', { message: '加入游戏失败' });
    }
  }

  async handleGameLeave(socket, gameId, userId) {
    try {
      console.log(`🚪 用户 ${userId} 离开游戏房间: ${gameId}`);
      
      // 调用 GameManager 处理离开逻辑（退款、销毁房间等）
      const result = await this.gameManager.leaveGame(gameId, userId);
      
      socket.leave(`game:${gameId}`);
      
      // 广播给其他玩家
      socket.to(`game:${gameId}`).emit('player:left', {
        userId,
        timestamp: Date.now()
      });

      if (result.success) {
         // 如果房间被销毁了，可能不需要额外广播，或者可以广播房间已关闭
         // 这里主要依靠前端收到 player:left 更新列表
      }

    } catch (error) {
      console.error('❌ 离开游戏房间失败:', error);
    }
  }

  async handleGameAction(socket, gameId, userId, action, amount) {
    try {
      console.log(`🎯 玩家行动: ${userId} ${action} ${amount || ''} in game ${gameId}`);
      
      // 处理游戏逻辑
      const result = await this.gameManager.handlePlayerAction(gameId, userId, action, amount);
      
      if (!result.success) {
        socket.emit('game:error', { message: result.message });
        return;
      }

      const game = result.game;
      
      // 广播更新给房间所有人
      this.io.to(`game:${gameId}`).emit('game:update', {
        type: 'playerAction',
        data: {
          gameId,
          playerId: userId,
          action,
          amount,
          gameState: this.getGameStateForClient(game),
          timestamp: Date.now()
        }
      });

      // 如果这个行动完成了回合，准备下一轮
      if (this.shouldProceedToNextRound(game)) {
        setTimeout(() => {
          this.proceedToNextRound(gameId);
        }, 1000);
      }

    } catch (error) {
      console.error('❌ 处理游戏行动失败:', error);
      socket.emit('game:error', { message: error.message });
    }
  }

  async handleChatMessage(socket, gameId, userId, message) {
    try {
      // 验证消息
      if (!message || message.trim().length === 0) {
        return;
      }

      if (message.length > 200) {
        socket.emit('game:error', { message: '消息过长' });
        return;
      }

      console.log(`💬 聊天消息: ${userId} 在 ${gameId}: ${message}`);
      
      // 广播聊天消息到游戏房间
      this.io.to(`game:${gameId}`).emit('game:chat', {
        userId,
        message: message.trim(),
        timestamp: Date.now()
      });

    } catch (error) {
      console.error('❌ 处理聊天消息失败:', error);
    }
  }

  handleDisconnect(socket) {
    try {
      const userId = this.userSockets.get(socket.id);
      if (userId) {
        console.log(`❌ 用户断开连接: ${userId} -> ${socket.id}`);
        
        // 清理连接映射
        this.connectedUsers.delete(userId);
        this.userSockets.delete(socket.id);
        
        // 通知其他用户
        socket.rooms.forEach(room => {
          if (room.startsWith('game:')) {
            socket.to(room).emit('player:disconnected', {
              userId,
              timestamp: Date.now()
            });
          }
        });
      }
    } catch (error) {
      console.error('❌ 处理断开连接失败:', error);
    }
  }

  getGameStateForClient(game) {
    // 为客户度端准备好游戏状态
    return {
      gameId: game.gameId,
      gameType: game.gameType,
      status: game.status,
      round: game.round,
      pot: game.pot,
      currentBet: game.currentBet,
      currentPlayerIndex: game.currentPlayerIndex,
      dealerSeat: game.dealerSeat,
      smallBlindSeat: game.smallBlindSeat,
      bigBlindSeat: game.bigBlindSeat,
      players: game.players.map(p => ({
        userId: p.userId,
        seat: p.seat,
        chips: p.chips,
        status: p.status,
        betAmount: p.betAmount,
        // 对于公共牌，只显示公共信息
        cards: game.round === 'showdown' ? p.cards : (p.cards ? p.cards.length : 0)
      })),
      communityCards: game.communityCards,
      winners: game.winners
    };
  }

  shouldProceedToNextRound(game) {
    const activePlayers = game.players.filter(p => p.status === 'playing');
    if (activePlayers.length <= 1) return true;

    return activePlayers.every(p => p.betAmount === game.currentBet);
  }

  async proceedToNextRound(gameId) {
    try {
      const gameManager = this.gameManager;
      const game = gameManager.games.get(gameId);
      
      if (!game) return;

      gameManager.proceedToNextRound(game);
      await game.save();

      // 广播给所有玩家
      this.io.to(`game:${gameId}`).emit('game:update', {
        type: 'roundComplete',
        data: {
          gameId,
          newRound: game.round,
          dealerSeat: game.dealerSeat,
          communityCards: game.communityCards,
          gameState: this.getGameStateForClient(game),
          timestamp: Date.now()
        }
      });

      // 如果游戏结束
      if (game.round === 'finished') {
        this.io.to(`game:${gameId}`).emit('game:finished', {
          gameId,
          winners: game.winners,
          timestamp: Date.now()
        });
      }

    } catch (error) {
      console.error('❌ 进入下一轮失败:', error);
    }
  }

  // 通知用户游戏邀请
  sendGameInvite(userId, gameData) {
    const socketId = this.connectedUsers.get(userId);
    if (socketId) {
      this.io.to(`user:${userId}`).emit('game:invite', {
        type: 'gameInvite',
        data: gameData
      });
    }
  }

  // 通知用户游戏开始
  sendGameStart(gameId, gameData) {
    this.io.to(`game:${gameId}`).emit('game:start', {
      type: 'gameStart',
      data: gameData
    });
  }

  // 广播游戏更新
  broadcastGameUpdate(gameId, updateType, data) {
    this.io.to(`game:${gameId}`).emit('game:update', {
      type: updateType,
      data,
      timestamp: Date.now()
    });
  }

  // 发送个人消息
  sendPersonalMessage(userId, type, data) {
    this.io.to(`user:${userId}`).emit(type, data);
  }

  // 获取在线用户数
  getOnlineCount() {
    return this.connectedUsers.size;
  }

  // 获取用户的socket
  getUserSocket(userId) {
    const socketId = this.connectedUsers.get(userId);
    return socketId ? this.io.sockets.sockets.get(socketId) : null;
  }
}

module.exports = WebSocketHandler;