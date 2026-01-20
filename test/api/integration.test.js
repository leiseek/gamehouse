const request = require('supertest');
const express = require('express');
const mongoose = require('mongoose');

// Mock dependencies
jest.mock('socket.io');
jest.mock('../server/managers/GameManager');

describe('API Integration Tests', () => {
  let app;
  let authToken;
  let userId;
  let gameId;

  beforeAll(async () => {
    // Create test app
    app = express();
    app.use(express.json());
    
    // Connect to test database
    await mongoose.connect('mongodb://localhost:27017/test-game-hall', {
      useNewUrlParser: true,
      useUnifiedTopology: true,
    });
  });

  afterAll(async () => {
    await mongoose.disconnect();
  });

  beforeEach(async () => {
    // Clear database
    const collections = mongoose.connection.collections;
    for (const key in collections) {
      await collections[key].deleteMany({});
    }
  });

  describe('Authentication API', () => {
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
      expect(response.body.data.user).toBeDefined();
      expect(response.body.data.user.gold).toBe(500); // Default gold
      userId = response.body.data.user._id;
    });

    test('should login with valid credentials', async () => {
      // First register
      await request(app)
        .post('/api/auth/register')
        .send({
          username: 'loginuser',
          email: 'login@example.com',
          password: 'password123'
        });

      // Then login
      const response = await request(app)
        .post('/api/auth/login')
        .send({
          username: 'loginuser',
          password: 'password123'
        });

      expect(response.status).toBe(200);
      expect(response.body.success).toBe(true);
      expect(response.body.data.token).toBeDefined();
      authToken = response.body.data.token;
    });

    test('should fail login with wrong password', async () => {
      await request(app)
        .post('/api/auth/register')
        .send({
          username: 'wronguser',
          email: 'wrong@example.com',
          password: 'password123'
        });

      const response = await request(app)
        .post('/api/auth/login')
        .send({
          username: 'wronguser',
          password: 'wrongpassword'
        });

      expect(response.status).toBe(401);
      expect(response.body.success).toBe(false);
    });

    test('should fail registration with duplicate username', async () => {
      await request(app)
        .post('/api/auth/register')
        .send({
          username: 'duplicate',
          email: 'first@example.com',
          password: 'password123'
        });

      const response = await request(app)
        .post('/api/auth/register')
        .send({
          username: 'duplicate',
          email: 'second@example.com',
          password: 'password123'
        });

      expect(response.status).toBe(400);
      expect(response.body.success).toBe(false);
    });
  });

  describe('Game API', () => {
    beforeEach(async () => {
      // Create and login user
      const registerResponse = await request(app)
        .post('/api/auth/register')
        .send({
          username: 'gameuser',
          email: 'game@example.com',
          password: 'password123'
        });

      userId = registerResponse.body.data.user._id;
      authToken = registerResponse.body.data.token;
    });

    test('should create a new game', async () => {
      const response = await request(app)
        .post('/api/game/create')
        .set('Authorization', `Bearer ${authToken}`)
        .send({
          gameType: 'poker',
          settings: {
            maxPlayers: 6,
            buyIn: 1000
          }
        });

      expect(response.status).toBe(200);
      expect(response.body.success).toBe(true);
      expect(response.body.data.game).toBeDefined();
      gameId = response.body.data.game.gameId;
    });

    test('should get available games', async () => {
      // Create a game first
      await request(app)
        .post('/api/game/create')
        .set('Authorization', `Bearer ${authToken}`)
        .send({
          gameType: 'blackjack'
        });

      const response = await request(app)
        .get('/api/game/list')
        .set('Authorization', `Bearer ${authToken}`);

      expect(response.status).toBe(200);
      expect(response.body.success).toBe(true);
      expect(Array.isArray(response.body.data)).toBe(true);
    });

    test('should create different game types', async () => {
      const gameTypes = ['poker', 'blackjack', 'doudizhu', 'zhajinhua', 'baccarat', 'guandan'];

      for (const gameType of gameTypes) {
        const response = await request(app)
          .post('/api/game/create')
          .set('Authorization', `Bearer ${authToken}`)
          .send({ gameType });

        expect(response.status).toBe(200);
        expect(response.body.data.game.gameType).toBe(gameType);
      }
    });

    test('should fail with invalid game type', async () => {
      const response = await request(app)
        .post('/api/game/create')
        .set('Authorization', `Bearer ${authToken}`)
        .send({
          gameType: 'invalid_game'
        });

      expect(response.status).toBe(400);
      expect(response.body.success).toBe(false);
    });

    test('should evaluate poker hand', async () => {
      const response = await request(app)
        .post('/api/game/evaluate-hand')
        .set('Authorization', `Bearer ${authToken}`)
        .send({
          cards: [
            { rank: 'A', suit: 'spades', value: 14 },
            { rank: 'K', suit: 'spades', value: 13 },
            { rank: 'Q', suit: 'spades', value: 12 },
            { rank: 'J', suit: 'spades', value: 11 },
            { rank: '10', suit: 'spades', value: 10 }
          ]
        });

      expect(response.status).toBe(200);
      expect(response.body.success).toBe(true);
      expect(response.body.data.rank).toBe('royal flush');
    });
  });

  describe('User API', () => {
    beforeEach(async () => {
      const registerResponse = await request(app)
        .post('/api/auth/register')
        .send({
          username: 'profileuser',
          email: 'profile@example.com',
          password: 'password123'
        });

      authToken = registerResponse.body.data.token;
      userId = registerResponse.body.data.user._id;
    });

    test('should get user profile', async () => {
      const response = await request(app)
        .get('/api/user/profile')
        .set('Authorization', `Bearer ${authToken}`);

      expect(response.status).toBe(200);
      expect(response.body.success).toBe(true);
      expect(response.body.data.username).toBe('profileuser');
    });

    test('should update user profile', async () => {
      const response = await request(app)
        .put('/api/user/profile')
        .set('Authorization', `Bearer ${authToken}`)
        .send({
          avatar: 'new-avatar.jpg'
        });

      expect(response.status).toBe(200);
      expect(response.body.success).toBe(true);
    });

    test('should get user balance', async () => {
      const response = await request(app)
        .get('/api/user/balance')
        .set('Authorization', `Bearer ${authToken}`);

      expect(response.status).toBe(200);
      expect(response.body.success).toBe(true);
      expect(response.body.data.gold).toBe(500);
    });
  });

  describe('Admin API', () => {
    let adminToken;
    let adminUserId;

    beforeEach(async () => {
      // Create admin user
      const User = require('../server/models/User');
      const bcrypt = require('bcryptjs');
      
      const hashedPassword = await bcrypt.hash('admin123', 10);
      const admin = new User({
        username: 'admin',
        email: 'admin@test.com',
        password: hashedPassword,
        isAdmin: true,
        gold: 999999
      });
      await admin.save();
      adminUserId = admin._id;

      // Login as admin
      const loginResponse = await request(app)
        .post('/api/auth/login')
        .send({
          username: 'admin',
          password: 'admin123'
        });

      adminToken = loginResponse.body.data.token;
    });

    test('should get all users', async () => {
      const response = await request(app)
        .get('/api/admin/users')
        .set('Authorization', `Bearer ${adminToken}`);

      expect(response.status).toBe(200);
      expect(response.body.success).toBe(true);
      expect(Array.isArray(response.body.data)).toBe(true);
    });

    test('should get game statistics', async () => {
      const response = await request(app)
        .get('/api/admin/stats')
        .set('Authorization', `Bearer ${adminToken}`);

      expect(response.status).toBe(200);
      expect(response.body.success).toBe(true);
    });

    test('should recharge user balance', async () => {
      // Create a regular user
      const User = require('../server/models/User');
      const user = new User({
        username: 'rechargeuser',
        email: 'recharge@example.com',
        password: 'password123'
      });
      await user.save();

      const response = await request(app)
        .post('/api/admin/recharge')
        .set('Authorization', `Bearer ${adminToken}`)
        .send({
          userId: user._id,
          amount: 500
        });

      expect(response.status).toBe(200);
      expect(response.body.success).toBe(true);
    });

    test('should ban user', async () => {
      const User = require('../server/models/User');
      const user = new User({
        username: 'banneduser',
        email: 'banned@example.com',
        password: 'password123'
      });
      await user.save();

      const response = await request(app)
        .post('/api/admin/ban-user')
        .set('Authorization', `Bearer ${adminToken}`)
        .send({
          userId: user._id
        });

      expect(response.status).toBe(200);
      expect(response.body.success).toBe(true);
    });

    test('should unban user', async () => {
      const User = require('../server/models/User');
      const user = new User({
        username: 'unbanuser',
        email: 'unban@example.com',
        password: 'password123',
        status: 'banned'
      });
      await user.save();

      const response = await request(app)
        .post('/api/admin/unban-user')
        .set('Authorization', `Bearer ${adminToken}`)
        .send({
          userId: user._id
        });

      expect(response.status).toBe(200);
      expect(response.body.success).toBe(true);
    });

    test('should get all active games', async () => {
      const response = await request(app)
        .get('/api/admin/games')
        .set('Authorization', `Bearer ${adminToken}`);

      expect(response.status).toBe(200);
      expect(response.body.success).toBe(true);
      expect(Array.isArray(response.body.data)).toBe(true);
    });
  });

  describe('Health Check', () => {
    test('should return health status', async () => {
      const response = await request(app).get('/health');

      expect(response.status).toBe(200);
      expect(response.body.status).toBe('OK');
      expect(response.body.timestamp).toBeDefined();
      expect(response.body.games).toBeDefined();
    });
  });

  describe('Error Handling', () => {
    test('should return 404 for non-existent routes', async () => {
      const response = await request(app).get('/api/non-existent');

      expect(response.status).toBe(404);
    });

    test('should return 401 without authentication', async () => {
      const response = await request(app)
        .get('/api/user/profile');

      expect(response.status).toBe(401);
    });

    test('should return 401 with invalid token', async () => {
      const response = await request(app)
        .get('/api/user/profile')
        .set('Authorization', 'Bearer invalid-token');

      expect(response.status).toBe(401);
    });

    test('should handle malformed JSON', async () => {
      const response = await request(app)
        .post('/api/auth/login')
        .set('Content-Type', 'application/json')
        .send('{invalid json}');

      expect(response.status).toBe(400);
    });
  });
});
