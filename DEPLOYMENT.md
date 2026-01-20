# H5游戏大厅系统 - 部署运维手册

## 📋 目录

- [环境要求](#环境要求)
- [快速部署](#快速部署)
- [生产环境部署](#生产环境部署)
- [Docker部署](#docker部署)
- [配置说明](#配置说明)
- [监控与日志](#监控与日志)
- [备份与恢复](#备份与恢复)
- [故障排查](#故障排查)
- [性能优化](#性能优化)
- [安全加固](#安全加固)

---

## 环境要求

### 最低配置

- **CPU**: 2核
- **内存**: 4GB
- **硬盘**: 20GB SSD
- **操作系统**: Ubuntu 20.04+ / CentOS 8+ / Debian 11+

### 推荐配置（生产环境）

- **CPU**: 4核+
- **内存**: 8GB+
- **硬盘**: 50GB+ SSD
- **网络**: 100Mbps+
- **操作系统**: Ubuntu 22.04 LTS

### 软件依赖

- Node.js >= 18.x
- MongoDB >= 6.0
- Docker >= 20.10 (如使用Docker部署)
- Docker Compose >= 2.0 (如使用Docker部署)
- Nginx >= 1.20 (如不使用Docker)

---

## 快速部署

### 1. 克隆项目

```bash
git clone <repository-url>
cd h5-game-hall
```

### 2. 安装依赖

```bash
# 安装Node.js依赖
npm install

# 安装客户端依赖
cd client && npm install && cd ..

# 安装管理后台依赖
cd admin && npm install && cd ..
```

### 3. 配置环境变量

```bash
cp .env.example .env
```

编辑 `.env` 文件：

```env
# 服务器配置
PORT=3001
NODE_ENV=production

# 数据库配置
MONGODB_URI=mongodb://localhost:27017/game-hall

# JWT配置
JWT_SECRET=your-secure-jwt-secret-key-change-this

# 前端配置
CLIENT_URL=http://localhost:3000
ADMIN_URL=http://localhost:3002

# MongoDB密码（生产环境必须修改）
MONGO_PASSWORD=secure-mongodb-password
```

### 4. 启动MongoDB

```bash
# 使用Docker启动MongoDB
docker run -d \
  --name mongodb \
  -p 27017:27017 \
  -e MONGO_INITDB_ROOT_USERNAME=admin \
  -e MONGO_INITDB_ROOT_PASSWORD=your-password \
  -v mongodb_data:/data/db \
  mongo:6.0
```

### 5. 启动服务

```bash
# 构建前端
cd client && npm run build && cd ..

# 构建管理后台
cd admin && npm run build && cd ..

# 启动后端服务
npm start
```

### 6. 访问应用

- **游戏大厅**: http://localhost:3000
- **管理后台**: http://localhost:3002
- **API服务**: http://localhost:3001
- **健康检查**: http://localhost:3001/health

---

## 生产环境部署

### 使用PM2部署

#### 1. 安装PM2

```bash
npm install -g pm2
```

#### 2. 创建PM2配置文件

创建 `ecosystem.config.js`：

```javascript
module.exports = {
  apps: [
    {
      name: 'game-hall-server',
      script: './server/index.js',
      instances: 2, // 根据CPU核心数调整
      exec_mode: 'cluster',
      env: {
        NODE_ENV: 'production',
        PORT: 3001
      },
      env_production: {
        NODE_ENV: 'production',
        PORT: 3001
      },
      error_file: './logs/server-error.log',
      out_file: './logs/server-out.log',
      log_date_format: 'YYYY-MM-DD HH:mm:ss',
      merge_logs: true,
      autorestart: true,
      max_restarts: 10,
      min_uptime: '10s',
      max_memory_restart: '1G'
    }
  ]
};
```

#### 3. 启动应用

```bash
# 启动应用
pm2 start ecosystem.config.js --env production

# 查看状态
pm2 status

# 查看日志
pm2 logs game-hall-server

# 设置开机自启
pm2 startup
pm2 save
```

### 使用Nginx反向代理

#### 1. 安装Nginx

```bash
sudo apt update
sudo apt install nginx -y
```

#### 2. 配置Nginx

创建 `/etc/nginx/sites-available/game-hall`：

```nginx
upstream game_backend {
    least_conn;
    server 127.0.0.1:3001;
    # 如果使用PM2集群，添加多个实例
    # server 127.0.0.1:3002;
}

server {
    listen 80;
    server_name your-domain.com;

    # 重定向到HTTPS
    return 301 https://$server_name$request_uri;
}

server {
    listen 443 ssl http2;
    server_name your-domain.com;

    # SSL证书配置
    ssl_certificate /etc/ssl/certs/your-domain.crt;
    ssl_certificate_key /etc/ssl/private/your-domain.key;
    ssl_protocols TLSv1.2 TLSv1.3;
    ssl_ciphers HIGH:!aNULL:!MD5;

    # 客户端静态文件
    location / {
        root /var/www/game-hall/client/dist;
        try_files $uri $uri/ /index.html;
    }

    # 管理后台静态文件
    location /admin {
        alias /var/www/game-hall/admin/dist;
        try_files $uri $uri/ /admin/index.html;
    }

    # API代理
    location /api/ {
        proxy_pass http://game_backend/api/;
        proxy_http_version 1.1;
        proxy_set_header Upgrade $http_upgrade;
        proxy_set_header Connection 'upgrade';
        proxy_set_header Host $host;
        proxy_set_header X-Real-IP $remote_addr;
        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto $scheme;
        proxy_cache_bypass $http_upgrade;
    }

    # WebSocket支持
    location /socket.io/ {
        proxy_pass http://game_backend/socket.io/;
        proxy_http_version 1.1;
        proxy_set_header Upgrade $http_upgrade;
        proxy_set_header Connection "upgrade";
        proxy_set_header Host $host;
        proxy_set_header X-Real-IP $remote_addr;
        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto $scheme;
    }

    # 静态文件缓存
    location ~* \.(js|css|png|jpg|jpeg|gif|ico|svg|woff|woff2|ttf|eot)$ {
        expires 1y;
        add_header Cache-Control "public, immutable";
    }

    # Gzip压缩
    gzip on;
    gzip_vary on;
    gzip_min_length 1024;
    gzip_types text/plain text/css text/xml text/javascript application/x-javascript application/xml+rss application/javascript application/json;
}
```

#### 3. 启用配置

```bash
# 创建符号链接
sudo ln -s /etc/nginx/sites-available/game-hall /etc/nginx/sites-enabled/

# 测试配置
sudo nginx -t

# 重启Nginx
sudo systemctl restart nginx
```

---

## Docker部署

### 1. 准备环境

```bash
# 安装Docker和Docker Compose
curl -fsSL https://get.docker.com -o get-docker.sh
sudo sh get-docker.sh
sudo usermod -aG docker $USER

# 安装Docker Compose
sudo apt install docker-compose-plugin -y
```

### 2. 配置环境变量

```bash
cp .env.example .env
```

编辑 `.env` 文件，设置生产环境变量。

### 3. 构建和启动

```bash
# 构建镜像
docker compose build

# 启动所有服务
docker compose up -d

# 查看状态
docker compose ps

# 查看日志
docker compose logs -f

# 停止服务
docker compose down
```

### 4. 使用生产配置

创建 `docker-compose.prod.yml`：

```yaml
version: '3.8'

services:
  mongodb:
    image: mongo:6.0
    container_name: game-hall-mongodb-prod
    restart: always
    volumes:
      - mongodb_data:/data/db
    environment:
      MONGO_INITDB_ROOT_USERNAME: admin
      MONGO_INITDB_ROOT_PASSWORD: ${MONGO_PASSWORD}
      MONGO_INITDB_DATABASE: game-hall
    networks:
      - game-hall-network
    deploy:
      resources:
        limits:
          cpus: '2'
          memory: 2G
        reservations:
          cpus: '1'
          memory: 1G

  server:
    build:
      context: .
      dockerfile: Dockerfile.server
    container_name: game-hall-server-prod
    restart: always
    environment:
      NODE_ENV: production
      MONGODB_URI: mongodb://admin:${MONGO_PASSWORD}@mongodb:27017/game-hall?authSource=admin
      JWT_SECRET: ${JWT_SECRET}
    depends_on:
      - mongodb
    networks:
      - game-hall-network
    deploy:
      replicas: 2
      resources:
        limits:
          cpus: '2'
          memory: 1G
        reservations:
          cpus: '0.5'
          memory: 512M

  client:
    build:
      context: ./client
      dockerfile: Dockerfile
    container_name: game-hall-client-prod
    restart: always
    ports:
      - "80:80"
    depends_on:
      - server
    networks:
      - game-hall-network

volumes:
  mongodb_data:

networks:
  game-hall-network:
    driver: bridge
```

启动生产环境：

```bash
docker compose -f docker-compose.prod.yml up -d
```

---

## 配置说明

### 数据库配置

#### MongoDB配置

```javascript
// server/index.js
mongoose.connect(process.env.MONGODB_URI, {
  useNewUrlParser: true,
  useUnifiedTopology: true,
  serverSelectionTimeoutMS: 5000,
  socketTimeoutMS: 45000,
  maxPoolSize: 100, // 最大连接数
  minPoolSize: 10,  // 最小连接数
  maxIdleTimeMS: 30000,
});
```

#### 数据库索引

确保创建必要的索引以提高性能：

```javascript
// 在MongoDB shell中执行
db.users.createIndex({ username: 1 }, { unique: true });
db.users.createIndex({ email: 1 }, { unique: true });
db.users.createIndex({ status: 1 });
db.games.createIndex({ gameType: 1, status: 1 });
db.games.createIndex({ gameId: 1 }, { unique: true });
db.games.createIndex({ 'players.userId': 1 });
db.games.createIndex({ createdAt: -1 });
```

### 游戏配置

在 `server/managers/GameManager.js` 中配置游戏参数：

```javascript
// AI机器人数量
const botCount = 20;

// 默认买入金额
const buyIn = 1000;

// 盲注设置
blinds: { small: 10, big: 20 }

// 游戏设置
settings: {
  timeLimit: 30,       // 每回合思考时间（秒）
  autoStart: true,     // 自动开始游戏
  allowRebuy: true,    // 允许重购
  maxRebuy: 3         // 最大重购次数
}
```

### 安全配置

#### JWT密钥

生成安全的JWT密钥：

```bash
node -e "console.log(require('crypto').randomBytes(64).toString('hex'))"
```

#### 密码策略

在 `server/models/User.js` 中增强密码验证：

```javascript
// 密码复杂度验证
userSchema.pre('save', function(next) {
  const passwordRegex = /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[@$!%*?&])[A-Za-z\d@$!%*?&]{8,}$/;
  if (!passwordRegex.test(this.password)) {
    return next(new Error('密码必须至少8位，包含大小写字母、数字和特殊字符'));
  }
  next();
});
```

---

## 监控与日志

### 日志管理

#### 使用PM2日志

```bash
# 实时查看日志
pm2 logs game-hall-server

# 清空日志
pm2 flush

# 日志轮转
pm2 install pm2-logrotate
pm2 set pm2-logrotate:max_size 10M
pm2 set pm2-logrotate:retain 7
```

#### 日志级别

在代码中使用不同日志级别：

```javascript
const winston = require('winston');

const logger = winston.createLogger({
  level: 'info',
  format: winston.format.json(),
  transports: [
    new winston.transports.File({ filename: 'logs/error.log', level: 'error' }),
    new winston.transports.File({ filename: 'logs/combined.log' })
  ]
});
```

### 性能监控

#### 使用APM工具

推荐使用以下APM工具：

1. **New Relic**
2. **Datadog**
3. **AppDynamics**
4. **Elastic APM**

#### 自定义监控

```javascript
// 添加性能监控中间件
app.use((req, res, next) => {
  const start = Date.now();
  
  res.on('finish', () => {
    const duration = Date.now() - start;
    console.log(`${req.method} ${req.url} - ${res.statusCode} (${duration}ms)`);
  });
  
  next();
});
```

### 健康检查

```bash
# 检查服务健康状态
curl http://localhost:3001/health

# 预期响应
{
  "status": "OK",
  "timestamp": "2024-01-20T10:30:00.000Z",
  "games": {
    "totalGames": 10,
    "activeGames": 5,
    "waitingGames": 3,
    "totalPlayers": 45,
    "botPlayers": 15
  }
}
```

---

## 备份与恢复

### 数据库备份

#### 自动备份脚本

创建 `scripts/backup.sh`：

```bash
#!/bin/bash

# 配置
BACKUP_DIR="/backups/mongodb"
DATE=$(date +%Y%m%d_%H%M%S)
MONGO_HOST="localhost"
MONGO_PORT="27017"
MONGO_DB="game-hall"
MONGO_USER="admin"
MONGO_PASS="your-password"

# 创建备份目录
mkdir -p $BACKUP_DIR

# 备份数据库
mongodump --host $MONGO_HOST --port $MONGO_PORT \
  --db $MONGO_DB \
  --username $MONGO_USER --password $MONGO_PASS \
  --out $BACKUP_DIR/backup_$DATE

# 压缩备份
tar -czf $BACKUP_DIR/backup_$DATE.tar.gz $BACKUP_DIR/backup_$DATE
rm -rf $BACKUP_DIR/backup_$DATE

# 删除7天前的备份
find $BACKUP_DIR -name "backup_*.tar.gz" -mtime +7 -delete

echo "Backup completed: backup_$DATE.tar.gz"
```

设置定时任务：

```bash
crontab -e

# 每天凌晨2点备份
0 2 * * * /path/to/scripts/backup.sh >> /var/log/mongodb-backup.log 2>&1
```

### 数据库恢复

```bash
# 解压备份
tar -xzf backup_20240120_020000.tar.gz

# 恢复数据
mongorestore --host localhost --port 27017 \
  --db game-hall \
  --username admin --password your-password \
  backup_20240120_020000/game-hall
```

### 文件备份

```bash
# 备份上传的文件
tar -czf uploads_backup.tar.gz uploads/

# 恢复文件
tar -xzf uploads_backup.tar.gz
```

---

## 故障排查

### 常见问题

#### 1. 数据库连接失败

**症状**: 应用启动失败，显示数据库连接错误

**解决方案**:

```bash
# 检查MongoDB状态
sudo systemctl status mongod

# 检查MongoDB日志
sudo tail -f /var/log/mongodb/mongod.log

# 重启MongoDB
sudo systemctl restart mongod

# 检查连接字符串
echo $MONGODB_URI
```

#### 2. 内存不足

**症状**: 应用频繁崩溃或响应缓慢

**解决方案**:

```bash
# 检查内存使用
free -h

# 检查进程内存
ps aux --sort=-%mem | head

# 优化Node.js内存限制
NODE_OPTIONS="--max-old-space-size=2048" npm start

# 使用PM2限制内存
pm2 start app.js --max-memory-restart 1G
```

#### 3. WebSocket连接失败

**症状**: 实时游戏无法同步

**解决方案**:

```nginx
# 检查Nginx配置
location /socket.io/ {
    proxy_pass http://backend/socket.io/;
    proxy_http_version 1.1;
    proxy_set_header Upgrade $http_upgrade;
    proxy_set_header Connection "upgrade";
    proxy_set_header Host $host;
    proxy_cache_bypass $http_upgrade;
}
```

#### 4. 端口被占用

**症状**: 启动失败，端口已被占用

**解决方案**:

```bash
# 查找占用端口的进程
sudo lsof -i :3001

# 杀死进程
sudo kill -9 <PID>

# 或更改端口
PORT=3002 npm start
```

### 日志分析

```bash
# 查看错误日志
tail -f logs/error.log

# 搜索特定错误
grep "ERROR" logs/combined.log

# 统计错误数量
grep -c "ERROR" logs/combined.log

# 查看最近100行错误
tail -n 100 logs/error.log
```

---

## 性能优化

### 数据库优化

#### 1. 查询优化

```javascript
// 使用索引
db.users.find({ username: 'test' }); // 使用username索引

// 避免全表扫描
db.games.find({ status: 'playing' }); // 使用status索引

// 使用投影减少数据传输
db.users.find({}, { username: 1, gold: 1, _id: 0 });
```

#### 2. 连接池优化

```javascript
mongoose.connect(uri, {
  maxPoolSize: 100,      // 最大连接数
  minPoolSize: 10,       // 最小连接数
  maxIdleTimeMS: 30000,  // 最大空闲时间
  waitQueueTimeoutMS: 5000
});
```

### 应用优化

#### 1. 缓存策略

```javascript
// 使用Redis缓存热门数据
const redis = require('redis');
const client = redis.createClient();

// 缓存游戏列表
async function getAvailableGames(gameType) {
  const cacheKey = `games:${gameType}`;
  const cached = await client.get(cacheKey);
  
  if (cached) {
    return JSON.parse(cached);
  }
  
  const games = await Game.find({ gameType, status: 'waiting' });
  await client.setex(cacheKey, 60, JSON.stringify(games)); // 缓存60秒
  
  return games;
}
```

#### 2. 负载均衡

```nginx
upstream game_backend {
    least_conn;
    server 127.0.0.1:3001;
    server 127.0.0.1:3002;
    server 127.0.0.1:3003;
}
```

#### 3. 静态资源优化

```nginx
# 启用Gzip压缩
gzip on;
gzip_vary on;
gzip_min_length 1024;
gzip_types text/plain text/css application/json application/javascript;

# 启用缓存
location ~* \.(js|css|png|jpg|jpeg|gif|ico|svg|woff|woff2)$ {
    expires 1y;
    add_header Cache-Control "public, immutable";
}
```

---

## 安全加固

### 1. HTTPS配置

```bash
# 使用Let's Encrypt获取免费SSL证书
sudo apt install certbot python3-certbot-nginx -y
sudo certbot --nginx -d your-domain.com
```

### 2. 防火墙配置

```bash
# 使用UFW防火墙
sudo ufw allow 22/tcp    # SSH
sudo ufw allow 80/tcp    # HTTP
sudo ufw allow 443/tcp   # HTTPS
sudo ufw enable
```

### 3. 速率限制

```nginx
# 在Nginx中配置速率限制
limit_req_zone $binary_remote_addr zone=api:10m rate=10r/s;
limit_req_zone $binary_remote_addr zone=login:10m rate=5r/m;

location /api/auth/login {
    limit_req zone=login burst=3 nodelay;
    proxy_pass http://backend;
}

location /api/ {
    limit_req zone=api burst=20 nodelay;
    proxy_pass http://backend;
}
```

### 4. 安全头

```nginx
# 添加安全响应头
add_header X-Frame-Options "SAMEORIGIN" always;
add_header X-Content-Type-Options "nosniff" always;
add_header X-XSS-Protection "1; mode=block" always;
add_header Referrer-Policy "strict-origin-when-cross-origin" always;
add_header Content-Security-Policy "default-src 'self'" always;
```

---

## 附录

### 有用的命令

```bash
# MongoDB
mongosh # MongoDB Shell
mongoexport --db game-hall --collection users --out users.json
mongoimport --db game-hall --collection users --file users.json

# PM2
pm2 list
pm2 restart all
pm2 delete all
pm2 monit

# Docker
docker ps
docker logs <container_id>
docker exec -it <container_id> /bin/bash
docker stats

# Nginx
nginx -t              # 测试配置
nginx -s reload       # 重载配置
systemctl restart nginx
```

### 联系方式

如有问题，请联系技术支持团队。

---

**文档版本**: v1.0.0  
**最后更新**: 2024-01-20  
**维护团队**: CTO.new 开发团队
