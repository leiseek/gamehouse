# H5游戏大厅系统 - 快速开始指南

## 🚀 5分钟快速启动

### 前置条件
- Docker和Docker Compose已安装
- 或Node.js 18+ 和MongoDB 6+

---

## 方式一：Docker一键部署（推荐）

### 1. 配置环境变量

```bash
# 进入项目目录
cd h5-game-hall

# 复制环境变量文件
cp .env.example .env

# 编辑.env（可选，使用默认配置也可以）
nano .env
```

### 2. 启动服务

```bash
# 构建镜像
docker-compose build

# 启动所有服务
docker-compose up -d

# 查看服务状态
docker-compose ps
```

### 3. 访问应用

- **游戏大厅**: http://localhost:3000
- **管理后台**: http://localhost:3003002
- **API服务**: http://localhost:3001
- **健康检查**: http://localhost:3001/health

### 4. 停止服务

```bash
# 停止所有服务
docker-compose down

# 停止并删除数据卷
docker-compose down -v
```

---

## 方式二：本地开发

### 1. 安装依赖

```bash
# 安装所有依赖
npm run install-all
```

### 2. 配置环境变量

```bash
cp .env.example .env
```

### 3. 启动MongoDB

```bash
# 使用Docker启动MongoDB（推荐）
docker run -d --name mongodb \
  -p 27017:27017 \
  -e MONGO_INITDB_ROOT_USERNAME=admin \
  -e MONGO_INITDB_ROOT_PASSWORD=gamehall2024 \
  -v mongodb_data:/data/db \
  mongo:6.0

# 或使用本地MongoDB
mongod --dbpath /path/to/data
```

### 4. 启动服务

```bash
# 开发模式（同时启动所有服务）
npm run dev

# 或分别启动
npm run server   # 仅启动后端
npm run client   # 仅启动客户端（需要先开发）
npm run admin    # 仅启动管理后台（需要先开发）
```

---

## 📖 测试系统

### 运行测试

```bash
# 运行所有测试
npm test

# 查看测试覆盖率
npm run test:coverage

# 监视模式（修改代码自动重新测试）
npm run test:watch
```

### 查看测试报告

```bash
# HTML格式的覆盖率报告
open test/coverage/lcov-report/index.html
```

---

## 🎮 使用示例

### 1. 用户注册

```bash
curl -X POST http://localhost:3001/api/auth/register \
  -H "Content-Type: application/json" \
  -d '{
    "username": "testuser",
    "email": "test@example.com",
    "password": "password123"
  }'
```

响应：
```json
{
  "success": true,
  "data": {
    "token": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...",
    "user": {
      "username": "testuser",
      "gold": 500
    }
  }
}
```

### 2. 创建游戏

```bash
curl -X POST http://localhost:3001/api/game/create \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer YOUR_TOKEN" \
  -d '{
    "gameType": "poker",
    "settings": {
      "maxPlayers": 6,
      "buyIn": 1000
    }
  }'
```

### 3. 健康检查

```bash
curl http://localhost:3001/health
```

响应：
```json
{
  "status": "OK",
  "timestamp": "2024-01-20T10:00:00.000Z",
  "games": {
    "totalGames": 0,
    "activeGames": 0,
    "waitingGames": 0
  }
}
```

---

## 🔧 常用命令

### 开发命令

```bash
npm run dev          # 启动开发服务器
npm run server       # 仅启动后端
npm run client       # 仅启动客户端
npm run admin        # 仅启动管理后台
npm run build        # 构建生产版本
```

### 测试命令

```bash
npm test            # 运行所有测试
npm run test:watch  # 监视模式
npm run test:coverage # 生成覆盖率报告
```

### Docker命令

```bash
npm run docker:build # 构建Docker镜像
npm run docker:up    # 启动Docker服务
npm run docker:down   # 停止Docker服务
npm run docker:logs   # 查看Docker日志
```

---

## 📚 文档导航

- **README.md** - 项目概览和功能介绍
- **DEPLOYMENT.md** - 详细的部署和运维指南
- **TEST_REPORT.md** - 完整的测试报告
- **docs/API.md** - RESTful API接口文档
- **test/TESTING.md** - 测试执行指南
- **DELIVERY.md** - 项目交付说明
- **PROJECT_COMPLETION.md** - 项目完成情况总结

---

## 🐛 常见问题

### Q: Docker启动失败

**A**: 检查Docker和Docker Compose版本

```bash
docker --version
docker-compose --version
```

### Q: MongoDB连接失败

**A**: 确保MongoDB正在运行

```bash
# 检查Docker容器
docker ps | grep mongodb

# 检查本地MongoDB
ps aux | grep mongod
```

### Q: 端口被占用

**A**: 修改.env文件中的端口配置

```env
PORT=3002  # 修改后端端口
CLIENT_PORT=3001  # 修改前端端口
ADMIN_PORT=3003  # 修改管理后台端口
```

### Q: 测试失败

**A**: 安装测试依赖

```bash
cd test
npm install
cd ..
```

---

## 🎯 下一步

1. **开发H5前端**
   - 参考 `docs/API.md` 接口文档
   - 使用Vue.js 3 + Vite开发
   - 实现6款游戏的游戏界面

2. **开发管理后台**
   - 参考管理后台API
   - 实现用户管理、游戏管理、充值管理界面

3. **自定义配置**
   - 修改AI机器人行为
   - 调整游戏参数
   - 配置支付网关

---

## 📞 获取帮助

- 📖 查看 `DEPLOYMENT.md` 获取详细部署指南
- 📖 查看 `docs/API.md` 获取API使用说明
- 📖 查看 `test/TESTING.md` 获取测试指南

---

**祝您使用愉快！** 🎲

如有问题，请联系技术支持：support@gamehall.com
