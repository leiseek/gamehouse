# H5游戏大厅系统 - API文档

## 📋 目录

- [API概览](#api概览)
- [认证说明](#认证说明)
- [响应格式](#响应格式)
- [用户认证API](#用户认证api)
- [用户管理API](#用户管理api)
- [游戏API](#游戏api)
- [管理后台API](#管理后台api)
- [WebSocket事件](#websocket事件)
- [错误码](#错误码)

---

## API概览

**基础URL**: `http://localhost:3001/api`

**API版本**: v1.0.0

**内容类型**: `application/json`

---

## 认证说明

### JWT Token认证

大多数API需要JWT Token认证。在请求头中添加：

```
Authorization: Bearer <token>
```

### 获取Token

登录成功后，服务器返回Token：

```json
{
  "success": true,
  "data": {
    "token": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...",
    "user": {
      "_id": "64b8f0e9e9c1e3b9c8f7d6a5",
      "username": "testuser",
      "email": "test@example.com",
      "gold": 500
    }
  }
}
```

---

## 响应格式

### 成功响应

```json
{
  "success": true,
  "message": "操作成功",
  "data": { /* 数据 */ }
}
```

### 错误响应

```json
{
  "success": false,
  "message": "错误信息",
  "error": {
    "code": "ERROR_CODE",
    "details": { /* 详细错误信息 */ }
  }
}
```

---

## 用户认证API

### 1. 用户注册

**接口**: `POST /api/auth/register`

**请求体**:

```json
{
  "username": "testuser",
  "email": "test@example.com",
  "password": "password123"
}
```

**参数说明**:

| 参数 | 类型 | 必填 | 说明 |
|------|------|------|------|
| username | String | 是 | 用户名（3-20字符）|
| email | String | 是 | 邮箱地址 |
| password | String | 是 | 密码（至少8位）|

**响应示例**:

```json
{
  "success": true,
  "message": "注册成功",
  "data": {
    "user": {
      "_id": "64b8f0e9e9c1e3b9c8f7d6a5",
      "username": "testuser",
      "email": "test@example.com",
      "gold": 500,
      "level": 1,
      "experience": 0,
      "vipLevel": 0,
      "createdAt": "2024-01-20T10:00:00.000Z"
    },
    "token": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9..."
  }
}
```

---

### 2. 用户登录

**接口**: `POST /api/auth/login`

**请求体**:

```json
{
  "username": "testuser",
  "password": "password123"
}
```

**参数说明**:

| 参数 | 类型 | 必填 | 说明 |
|------|------|------|------|
| username | String | 是 | 用户名或邮箱 |
| password | String | 是 | 密码 |

**响应示例**:

```json
{
  "success": true,
  "message": "登录成功",
  "data": {
    "token": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...",
    "user": {
      "_id": "64b8f0e9e9c1e3b9c8f7d6a5",
      "username": "testuser",
      "email": "test@example.com",
      "gold": 500,
      "level": 1
    }
  }
}
```

---

### 3. 刷新Token

**接口**: `POST /api/auth/refresh`

**请求头**:

```
Authorization: Bearer <token>
```

**响应示例**:

```json
{
  "success": true,
  "data": {
    "token": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9..."
  }
}
```

---

## 用户管理API

### 1. 获取用户信息

**接口**: `GET /api/user/profile`

**请求头**:

```
Authorization: Bearer <token>
```

**响应示例**:

```json
{
  "success": true,
  "data": {
    "_id": "64b8f0e9e9c1e3b9c8f7d6a5",
    "username": "testuser",
    "email": "test@example.com",
    "avatar": "/uploads/avatar/test.jpg",
    "gold": 1500,
    "level": 5,
    "experience": 5000,
    "vipLevel": 1,
    "cardCounter": true,
    "status": "active",
    "createdAt": "2024-01-20T10:00:00.000Z"
  }
}
```

---

### 2. 更新用户信息

**接口**: `PUT /api/user/profile`

**请求头**:

```
Authorization: Bearer <token>
```

**请求体**:

```json
{
  "avatar": "/uploads/avatar/new.jpg",
  "nickname": "新昵称"
}
```

**参数说明**:

| 参数 | 类型 | 必填 | 说明 |
|------|------|------|------|
| avatar | String | 否 | 头像URL |
| nickname | String | 否 | 昵称 |

**响应示例**:

```json
{
  "success": true,
  "message": "更新成功",
  "data": {
    "_id": "64b8f0e9e9c1e3b9c8f7d6a5",
    "username": "testuser",
    "avatar": "/uploads/avatar/new.jpg",
    "nickname": "新昵称"
  }
}
```

---

### 3. 获取用户余额

**接口**: `GET /api/user/balance`

**请求头**:

```
Authorization: Bearer <token>
```

**响应示例**:

```json
{
  "success": true,
  "data": {
    "gold": 1500,
    "vipLevel": 1,
    "cardCounter": true
  }
}
```

---

### 4. 获取用户游戏历史

**接口**: `GET /api/user/history`

**请求头**:

```
Authorization: Bearer <token>
```

**查询参数**:

| 参数 | 类型 | 必填 | 说明 |
|------|------|------|------|
| limit | Number | 否 | 返回数量（默认50）|
| page | Number | 否 | 页码（默认1）|

**响应示例**:

```json
{
  "success": true,
  "data": {
    "games": [
      {
        "gameId": "ABC123",
        "gameType": "poker",
        "result": "win",
        "profit": 500,
        "playedAt": "2024-01-20T10:00:00.000Z"
      }
    ],
    "total": 10,
    "page": 1,
    "limit": 50
  }
}
```

---

## 游戏API

### 1. 创建游戏

**接口**: `POST /api/game/create`

**请求头**:

```
Authorization: Bearer <token>
```

**请求体**:

```json
{
  "gameType": "poker",
  "settings": {
    "maxPlayers": 9,
    "buyIn": 1000,
    "blinds": {
      "small": 10,
      "big": 20
    },
    "timeLimit": 30
  }
}
```

**参数说明**:

| 参数 | 类型 | 必填 | 说明 |
|------|------|------|------|
| gameType | String | 是 | 游戏类型（poker/blackjack/doudizhu/guandan/zhajinhua/baccarat）|
| settings | Object | 否 | 游戏设置 |
| settings.maxPlayers | Number | 否 | 最大玩家数 |
| settings.buyIn | Number | 否 | 买入金额（默认1000）|
| settings.blinds | Object | 否 | 盲注设置 |
| settings.timeLimit | Number | 否 | 每回合时间限制（秒）|

**响应示例**:

```json
{
  "success": true,
  "message": "游戏创建成功",
  "data": {
    "game": {
      "_id": "64b8f0e9e9c1e3b9c8f7d6a5",
      "gameId": "ABC123",
      "gameType": "poker",
      "status": "waiting",
      "maxPlayers": 9,
      "players": [
        {
          "userId": "64b8f0e9e9c1e3b9c8f7d6a5",
          "seat": 0,
          "chips": 1000,
          "status": "waiting"
        }
      ]
    },
    "player": {
      "userId": "64b8f0e9e9c1e3b9c8f7d6a5",
      "seat": 0,
      "chips": 1000
    }
  }
}
```

---

### 2. 获取游戏列表

**接口**: `GET /api/game/list`

**请求头**:

```
Authorization: Bearer <token>
```

**查询参数**:

| 参数 | 类型 | 必填 | 说明 |
|------|------|------|------|
| gameType | String | 否 | 游戏类型筛选 |
| status | String | 否 | 状态筛选（waiting/playing/finished）|

**响应示例**:

```json
{
  "success": true,
  "data": [
    {
      "_id": "64b8f0e9e9c1e3b9c8f7d6a5",
      "gameId": "ABC123",
      "gameType": "poker",
      "status": "waiting",
      "maxPlayers": 9,
      "players": [
        {
          "userId": "64b8f0e9e9c1e3b9c8f7d6a5",
          "seat": 0,
          "username": "player1",
          "level": 5
        }
      ],
      "createdAt": "2024-01-20T10:00:00.000Z"
    }
  ]
}
```

---

### 3. 加入游戏

**接口**: `POST /api/game/join`

**请求头**:

```
Authorization: Bearer <token>
```

**请求体**:

```json
{
  "gameId": "ABC123",
  "buyIn": 1000
}
```

**参数说明**:

| 参数 | 类型 | 必填 | 说明 |
|------|------|------|------|
| gameId | String | 是 | 游戏ID |
| buyIn | Number | 是 | 买入金额 |

**响应示例**:

```json
{
  "success": true,
  "message": "加入游戏成功",
  "data": {
    "game": {
      "_id": "64b8f0e9e9c1e3b9c8f7d6a5",
      "gameId": "ABC123",
      "gameType": "poker",
      "status": "waiting",
      "players": [
        {
          "userId": "64b8f0e9e9c1e3b9c8f7d6a5",
          "seat": 0,
          "chips": 1000,
          "status": "waiting"
        },
        {
          "userId": "64b8f0e9e9c1e3b9c8f7d6a6",
          "seat": 1,
          "chips": 1000,
          "status": "waiting"
        }
      ]
    },
    "player": {
      "userId": "64b8f0e9e9c1e3b9c8f7d6a6",
      "seat": 1,
      "chips": 1000
    }
  }
}
```

---

### 4. 离开游戏

**接口**: `POST /api/game/leave`

**请求头**:

```
Authorization: Bearer <token>
```

**请求体**:

```json
{
  "gameId": "ABC123"
}
```

**响应示例**:

```json
{
  "success": true,
  "message": "离开游戏成功"
}
```

---

### 5. 获取游戏详情

**接口**: `GET /api/game/:gameId`

**请求头**:

```
Authorization: Bearer <token>
```

**响应示例**:

```json
{
  "success": true,
  "data": {
    "_id": "64b8f0e9e9c1e3b9c8f7d6a5",
    "gameId": "ABC123",
    "gameType": "poker",
    "status": "playing",
    "round": "flop",
    "pot": 150,
    "currentBet": 50,
    "communityCards": [
      {
        "suit": "hearts",
        "rank": "K",
        "value": 13
      }
    ],
    "players": [
      {
        "userId": "64b8f0e9e9c1e3b9c8f7d6a5",
        "seat": 0,
        "username": "player1",
        "chips": 950,
        "status": "playing",
        "betAmount": 50
      }
    ],
    "currentPlayerIndex": 1
  }
}
```

---

### 6. 游戏动作（通过WebSocket）

**事件**: `game:action`

**WebSocket消息**:

```json
{
  "gameId": "ABC123",
  "action": "bet",
  "amount": 50
}
```

**支持的动作**:

| 动作 | 说明 | 参数 |
|------|------|------|
| fold | 弃牌 | - |
| check | 过牌 | - |
| call | 跟注 | - |
| bet | 下注 | amount |
| raise | 加注 | amount |
| allin | 全押 | - |

---

### 7. 购买记牌器

**接口**: `POST /api/game/buy-card-counter`

**请求头**:

```
Authorization: Bearer <token>
```

**响应示例**:

```json
{
  "success": true,
  "message": "购买记牌器成功",
  "data": {
    "gold": 301,
    "cardCounter": true
  }
}
```

---

### 8. 评估手牌

**接口**: `POST /api/game/evaluate-hand`

**请求头**:

```
Authorization: Bearer <token>
```

**请求体**:

```json
{
  "cards": [
    {
      "suit": "hearts",
      "rank": "A",
      "value": 14
    },
    {
      "suit": "hearts",
      "rank": "K",
      "value": 13
    }
  ],
  "communityCards": [
    {
      "suit": "hearts",
      "rank": "Q",
      "value": 12
    }
  ]
}
```

**响应示例**:

```json
{
  "success": true,
  "data": {
    "rank": "flush",
    "score": 500,
    "cards": [
      {
        "suit": "hearts",
        "rank": "A",
        "value": 14
      }
    ]
  }
}
```

---

## 管理后台API

### 认证要求

所有管理后台API需要管理员权限。

### 1. 获取所有用户

**接口**: `GET /api/admin/users`

**请求头**:

```
Authorization: Bearer <admin_token>
```

**查询参数**:

| 参数 | 类型 | 必填 | 说明 |
|------|------|------|------|
| page | Number | 否 | 页码 |
| limit | Number | 否 | 每页数量 |
| status | String | 否 | 状态筛选 |

**响应示例**:

```json
{
  "success": true,
  "data": {
    "users": [
      {
        "_id": "64b8f0e9e9c1e3b9c8f7d6a5",
        "username": "testuser",
        "email": "test@example.com",
        "gold": 1500,
        "level": 5,
        "status": "active",
        "createdAt": "2024-01-20T10:00:00.000Z"
      }
    ],
    "total": 100,
    "page": 1,
    "limit": 20
  }
}
```

---

### 2. 封禁用户

**接口**: `POST /api/admin/ban-user`

**请求头**:

```
Authorization: Bearer <admin_token>
```

**请求体**:

```json
{
  "userId": "64b8f0e9e9c1e3b9c8f7d6a5",
  "reason": "违规操作"
}
```

**响应示例**:

```json
{
  "success": true,
  "message": "用户已封禁"
}
```

---

### 3. 解封用户

**接口**: `POST /api/admin/unban-user`

**请求头**:

```
Authorization: Bearer <admin_token>
```

**请求体**:

```json
{
  "userId": "64b8f0e9e9c1e3b9c8f7d6a5"
}
```

**响应示例**:

```json
{
  "success": true,
  "message": "用户已解封"
}
```

---

### 4. 手动充值

**接口**: `POST /api/admin/recharge`

**请求头**:

```
Authorization: Bearer <admin_token>
```

**请求体**:

```json
{
  "userId": "64b8f0e9e9c1e3b9c8f7d6a5",
  "amount": 500,
  "reason": "活动奖励"
}
```

**响应示例**:

```json
{
  "success": true,
  "message": "充值成功",
  "data": {
    "userId": "64b8f0e9e9c1e3b9c8f7d6a5",
    "balance": 2000
  }
}
```

---

### 5. 批量充值

**接口**: `POST /api/admin/batch-recharge`

**请求头**:

```
Authorization: Bearer <admin_token>
```

**请求体**:

```json
{
  "userIds": [
    "64b8f0e9e9c1e3b9c8f7d6a5",
    "64b8f0e9e9c1e3b9c8f7d6a6"
  ],
  "amount": 500,
  "reason": "新年活动"
}
```

**响应示例**:

```json
{
  "success": true,
  "message": "批量充值完成",
  "data": {
    "successCount": 2,
    "failCount": 0
  }
}
```

---

### 6. 获取游戏列表

**接口**: `GET /api/admin/games`

**请求头**:

```
Authorization: Bearer <admin_token>
```

**查询参数**:

| 参数 | 类型 | 必填 | 说明 |
|------|------|------|------|
| status | String | 否 | 状态筛选 |
| gameType | String | 否 | 游戏类型 |

**响应示例**:

```json
{
  "success": true,
  "data": [
    {
      "_id": "64b8f0e9e9c1e3b9c8f7d6a5",
      "gameId": "ABC123",
      "gameType": "poker",
      "status": "playing",
      "pot": 500,
      "playersCount": 5,
      "createdAt": "2024-01-20T10:00:00.000Z"
    }
  ]
}
```

---

### 7. 强制结束游戏

**接口**: `POST /api/admin/force-end-game`

**请求头**:

```
Authorization: Bearer <admin_token>
```

**请求体**:

```json
{
  "gameId": "ABC123",
  "reason": "维护"
}
```

**响应示例**:

```json
{
  "success": true,
  "message": "游戏已强制结束"
}
```

---

### 8. 获取统计数据

**接口**: `GET /api/admin/stats`

**请求头**:

```
Authorization: Bearer <admin_token>
```

**响应示例**:

```json
{
  "success": true,
  "data": {
    "users": {
      "total": 10000,
      "active": 5000,
      "online": 234
    },
    "games": {
      "total": 50000,
      "active": 150,
      "waiting": 50
    },
    "finance": {
      "totalGold": 5000000,
      "totalRecharge": 100000,
      "totalConsume": 50000
    },
    "gameTypes": {
      "poker": 20000,
      "blackjack": 10000,
      "doudizhu": 8000,
      "zhajinhua": 7000,
      "guandan": 3000,
      "baccarat": 2000
    }
  }
}
```

---

## WebSocket事件

### 连接

```javascript
const socket = io('http://localhost:3001', {
  auth: {
    token: 'your-jwt-token'
  }
});
```

### 事件列表

#### 1. 连接成功

**事件**: `connect`

**响应**:

```json
{
  "message": "连接成功",
  "userId": "64b8f0e9e9c1e3b9c8f7d6a5"
}
```

---

#### 2. 加入游戏房间

**事件**: `join:game`

**发送**:

```json
{
  "gameId": "ABC123"
}
```

**响应**:

```json
{
  "success": true,
  "message": "加入房间成功",
  "gameState": {
    "gameId": "ABC123",
    "players": [...]
  }
}
```

---

#### 3. 游戏状态更新

**事件**: `game:state`

**响应**:

```json
{
  "gameId": "ABC123",
  "status": "playing",
  "round": "flop",
  "pot": 150,
  "currentBet": 50,
  "communityCards": [...],
  "players": [...],
  "currentPlayerIndex": 1
}
```

---

#### 4. 玩家动作

**事件**: `player:action`

**响应**:

```json
{
  "gameId": "ABC123",
  "userId": "64b8f0e9e9c1e3b9c8f7d6a5",
  "action": "bet",
  "amount": 50,
  "timestamp": "2024-01-20T10:00:00.000Z"
}
```

---

#### 5. 游戏结束

**事件**: `game:finished`

**响应**:

```json
{
  "gameId": "ABC123",
  "winner": "64b8f0e9e9c1e3b9c8f7d6a5",
  "winners": [
    {
      "userId": "64b8f0e9e9c1e3b9c8f7d6a5",
      "winAmount": 1500,
      "hand": "flush"
    }
  ],
  "finalPot": 1500
}
```

---

#### 6. 聊天消息

**事件**: `chat:message`

**发送**:

```json
{
  "gameId": "ABC123",
  "message": "你好"
}
```

**接收**:

```json
{
  "gameId": "ABC123",
  "userId": "64b8f0e9e9c1e3b9c8f7d6a5",
  "username": "player1",
  "message": "你好",
  "timestamp": "2024-01-20T10:00:00.000Z"
}
```

---

## 错误码

| 错误码 | 说明 |
|--------|------|
| 200 | 成功 |
| 201 | 创建成功 |
| 400 | 请求参数错误 |
| 401 | 未授权 |
| 403 | 禁止访问 |
| 404 | 资源不存在 |
| 409 | 资源冲突 |
| 500 | 服务器内部错误 |
| 503 | 服务不可用 |

### 常见错误信息

| 错误信息 | 说明 |
|---------|------|
| Token已过期 | 请重新登录 |
| 密码错误 | 请检查密码 |
| 用户不存在 | 请检查用户名 |
| 余额不足 | 请充值 |
| 游戏不存在 | 请检查游戏ID |
| 游戏已开始 | 无法加入 |
| 不是您的回合 | 请等待 |
| 无效的牌型 | 请重新选择 |

---

## 速率限制

| 接口类型 | 限制 |
|---------|------|
| 登录接口 | 5次/分钟 |
| 注册接口 | 10次/小时 |
| 游戏API | 100次/分钟 |
| 管理API | 50次/分钟 |

超过限制将返回 `429 Too Many Requests`。

---

## 版本历史

### v1.0.0 (2024-01-20)
- 初始版本
- 支持6款游戏
- 完整的用户和管理系统

---

**文档版本**: v1.0.0  
**最后更新**: 2024-01-20  
**维护团队**: cto.new 开发团队
