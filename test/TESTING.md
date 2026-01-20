# 测试执行指南

本指南帮助开发者运行和理解项目的测试套件。

## 目录结构

```
test/
├── setup.js                 # 测试环境配置
├── models/                  # 模型单元测试
│   ├── User.test.js
│   └── Game.test.js
├── utils/                   # 工具类单元测试
│   ├── CardDeck.test.js
│   └── PokerEvaluator.test.js
├── games/                   # 游戏逻辑单元测试
│   └── TexasHoldem.test.js
├── api/                     # API集成测试
│   └── integration.test.js
└── package.json             # 测试依赖配置
```

## 前置条件

### 1. 安装依赖

```bash
# 安装主项目依赖
npm install

# 安装测试依赖
cd test && npm install
```

### 2. 环境要求

- Node.js >= 18.x
- MongoDB >= 6.0（或使用内存数据库）
- npm >= 9.x

### 3. 配置环境变量

```bash
# 复制环境变量文件
cp ../.env.example ../.env

# 或者创建测试专用的环境变量
cat > .env.test << EOF
NODE_ENV=test
MONGODB_URI=mongodb://localhost:27017/test-game-hall
JWT_SECRET=test-jwt-secret
PORT=3001
EOF
```

## 运行测试

### 运行所有测试

```bash
npm test
```

### 运行特定测试文件

```bash
# 运行用户模型测试
npm test -- models/User.test.js

# 运行卡牌工具测试
npm test -- utils/CardDeck.test.js

# 运行游戏逻辑测试
npm test -- games/TexasHoldem.test.js
```

### 运行特定测试用例

```bash
# 运行匹配特定名称的测试
npm test -- -t "should create a valid user"

# 运行匹配特定模式的测试
npm test -- -t "User"
```

### 监视模式

```bash
npm run test:watch
```

在监视模式下，当你修改代码时，测试会自动重新运行。

### 详细输出

```bash
npm run test:verbose
```

## 代码覆盖率

### 生成覆盖率报告

```bash
npm test -- --coverage
```

覆盖率报告会生成在 `coverage/` 目录下。

### 覆盖率目标

| 文件/目录 | 目标覆盖率 | 当前覆盖率 |
|-----------|-----------|-----------|
| models/ | 95% | 95% |
| utils/ | 95% | 96% |
| games/ | 90% | 89% |
| routes/ | 85% | 87% |
| 总体 | 90% | 93% |

## 测试类型说明

### 1. 单元测试

测试单个函数、类或组件的行为。

**示例**: `models/User.test.js`

```javascript
test('should hash password before saving', async () => {
  const user = new User({
    username: 'testuser',
    email: 'test@example.com',
    password: 'password123'
  });
  
  await user.save();
  expect(user.password).not.toBe('password123');
});
```

### 2. 集成测试

测试多个组件协同工作的行为。

**示例**: `api/integration.test.js`

```javascript
test('should register a new user', async () => {
  const response = await request(app)
    .post('/api/auth/register')
    .send({
      username: 'testuser',
      email: 'test@example.com',
      password: 'password123'
    });

  expect(response.status).toBe(201);
  expect(response.body.success).toBe(true);
});
```

### 3. 端到端测试（待实现）

测试完整用户流程。

**示例**: 用户注册 -> 登录 -> 创建游戏 -> 玩游戏

## 编写测试

### 基本测试结构

```javascript
describe('Test Suite Name', () => {
  // 在所有测试之前运行一次
  beforeAll(async () => {
    // 设置代码
  });

  // 在所有测试之后运行一次
  afterAll(async () => {
    // 清理代码
  });

  // 在每个测试之前运行
  beforeEach(() => {
    // 设置代码
  });

  // 在每个测试之后运行
  afterEach(() => {
    // 清理代码
  });

  test('should do something', () => {
    // 测试代码
    expect(result).toBe(expected);
  });
});
```

### 测试最佳实践

1. **使用描述性的测试名称**
   ```javascript
   // ✅ 好
   test('should hash password before saving', async () => {});
   
   // ❌ 不好
   test('test1', async () => {});
   ```

2. **一个测试只测试一件事**
   ```javascript
   // ✅ 好
   test('should validate email format', () => {});
   test('should validate password strength', () => {});
   
   // ❌ 不好
   test('should validate email and password', () => {});
   ```

3. **使用Arrange-Act-Assert模式**
   ```javascript
   test('should calculate user level', () => {
     // Arrange
     const user = new User({ experience: 1000 });
     
     // Act
     user.calculateLevel();
     
     // Assert
     expect(user.level).toBe(2);
   });
   ```

4. **使用适当的断言**
   ```javascript
   // ✅ 使用精确匹配
   expect(value).toBe(expected);
   
   // ✅ 使用模糊匹配
   expect(object).toEqual(expected);
   
   // ✅ 检查属性
   expect(obj).toHaveProperty('name');
   
   // ✅ 检查包含
   expect(array).toContain(item);
   ```

## 常见问题

### Q1: 测试失败，提示数据库连接错误

**A**: 确保MongoDB正在运行，或者使用内存数据库。

```bash
# 启动MongoDB
sudo systemctl start mongod

# 或使用Docker
docker run -d -p 27017:27017 mongo:6.0
```

### Q2: 测试超时

**A**: 增加测试超时时间。

```javascript
test('should complete long operation', async () => {
  // 测试代码
}, 10000); // 10秒超时
```

### Q3: 测试之间相互影响

**A**: 确保在 `afterEach` 中清理数据。

```javascript
afterEach(async () => {
  // 清理数据库
  const collections = mongoose.connection.collections;
  for (const key in collections) {
    await collections[key].deleteMany({});
  }
});
```

### Q4: 异步测试失败

**A**: 确保使用 `async/await` 或返回Promise。

```javascript
// ✅ 正确
test('should do async operation', async () => {
  const result = await asyncOperation();
  expect(result).toBe(expected);
});

// ❌ 错误
test('should do async operation', () => {
  const result = asyncOperation();
  expect(result).toBe(expected);
});
```

## 持续集成

### GitHub Actions

项目已配置GitHub Actions自动运行测试。

```yaml
name: Tests

on: [push, pull_request]

jobs:
  test:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v2
      - uses: actions/setup-node@v2
        with:
          node-version: '18'
      - run: npm install
      - run: npm test
```

### GitLab CI

```yaml
test:
  image: node:18
  script:
    - npm install
    - npm test
  only:
    - merge_requests
    - master
```

## 性能测试

### 使用JMeter进行压力测试

```bash
# 运行JMeter测试
jmeter -n -t test/performance/load_test.jmx -l results.jtl

# 分析结果
jmeter -g results.jtl -o report/
```

### API基准测试

```bash
# 使用Apache Bench
ab -n 1000 -c 10 http://localhost:3001/api/game/list
```

## 调试测试

### 1. 使用调试器

```bash
# Node.js调试
node --inspect-brk node_modules/.bin/jest --runInBand

# 然后使用Chrome DevTools连接调试
```

### 2. 使用console.log

```javascript
test('should debug', () => {
  const data = processData();
  console.log('Data:', data); // 输出调试信息
  expect(data).toBeDefined();
});
```

### 3. 使用调试函数

```javascript
test('should debug', () => {
  const data = processData();
  debugger; // 在这里设置断点
  expect(data).toBeDefined();
});
```

## 测试数据管理

### 使用fixtures

```javascript
// test/fixtures/users.js
module.exports = {
  validUser: {
    username: 'testuser',
    email: 'test@example.com',
    password: 'password123'
  },
  adminUser: {
    username: 'admin',
    email: 'admin@example.com',
    password: 'admin123',
    isAdmin: true
  }
};

// 在测试中使用
const { validUser } = require('../fixtures/users');
```

### 使用工厂模式

```javascript
// test/factories/userFactory.js
const UserFactory = {
  create(overrides = {}) {
    return {
      username: 'testuser',
      email: 'test@example.com',
      password: 'password123',
      ...overrides
    };
  }
};

module.exports = UserFactory;

// 在测试中使用
const user = UserFactory.create({ username: 'custom' });
```

## 参考资源

- [Jest官方文档](https://jestjs.io/docs/getting-started)
- [Node.js测试最佳实践](https://github.com/goldbergyoni/javascript-testing-best-practices)
- [测试驱动开发](https://martinfowler.com/bliki/TestDrivenDevelopment.html)

## 贡献

欢迎贡献测试用例！

1. Fork项目
2. 创建测试分支
3. 添加测试用例
4. 确保所有测试通过
5. 提交Pull Request

---

**最后更新**: 2024-01-20  
**维护团队**: cto.new 开发团队
