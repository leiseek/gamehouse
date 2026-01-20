const User = require('../../server/models/User');
const mongoose = require('mongoose');

describe('User Model', () => {
  let user;

  beforeEach(() => {
    user = new User({
      username: 'testuser',
      email: 'test@example.com',
      password: 'password123'
    });
  });

  test('should create a valid user', async () => {
    const savedUser = await user.save();
    expect(savedUser._id).toBeDefined();
    expect(savedUser.username).toBe('testuser');
    expect(savedUser.email).toBe('test@example.com');
    expect(savedUser.password).not.toBe('password123'); // Should be hashed
  });

  test('should hash password before saving', async () => {
    await user.save();
    expect(user.password).not.toBe('password123');
    expect(user.password.length).toBeGreaterThan(20);
  });

  test('should compare password correctly', async () => {
    await user.save();
    const isMatch = await user.comparePassword('password123');
    expect(isMatch).toBe(true);

    const isWrong = await user.comparePassword('wrongpassword');
    expect(isWrong).toBe(false);
  });

  test('should fail without required fields', async () => {
    const invalidUser = new User({});
    let error;
    try {
      await invalidUser.save();
    } catch (err) {
      error = err;
    }
    expect(error).toBeDefined();
  });

  test('should set default gold to 500 for new users', async () => {
    const newUser = new User({
      username: 'newuser',
      email: 'new@example.com',
      password: 'pass123'
    });
    await newUser.save();
    expect(newUser.gold).toBe(500);
  });

  test('should track VIP level correctly', async () => {
    user.gold = 10000;
    await user.save();
    expect(user.vipLevel).toBeGreaterThanOrEqual(1);
  });

  test('should calculate level based on experience', async () => {
    user.experience = 5000;
    await user.save();
    expect(user.level).toBeGreaterThan(1);
  });

  test('should prevent duplicate usernames', async () => {
    await user.save();

    const duplicateUser = new User({
      username: 'testuser',
      email: 'different@example.com',
      password: 'password123'
    });

    let error;
    try {
      await duplicateUser.save();
    } catch (err) {
      error = err;
    }
    expect(error).toBeDefined();
  });

  test('should prevent duplicate emails', async () => {
    await user.save();

    const duplicateUser = new User({
      username: 'different',
      email: 'test@example.com',
      password: 'password123'
    });

    let error;
    try {
      await duplicateUser.save();
    } catch (err) {
      error = err;
    }
    expect(error).toBeDefined();
  });

  test('should update last login timestamp', async () => {
    await user.save();
    const originalLastLogin = user.lastLogin;

    // Wait a bit
    await new Promise(resolve => setTimeout(resolve, 10));

    user.lastLogin = new Date();
    await user.save();

    expect(user.lastLogin).not.toEqual(originalLastLogin);
  });

  test('should handle user status', async () => {
    user.status = 'banned';
    await user.save();
    expect(user.status).toBe('banned');

    user.status = 'active';
    await user.save();
    expect(user.status).toBe('active');
  });

  test('should track gold transactions', async () => {
    user.gold = 1000;
    user.addGoldTransaction(200, 'recharge', 'test recharge');
    await user.save();
    expect(user.gold).toBe(1200);
    expect(user.goldHistory).toBeDefined();
    expect(user.goldHistory.length).toBe(1);
  });
});
