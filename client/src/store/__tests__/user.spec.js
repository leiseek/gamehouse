import { describe, it, expect, vi, beforeEach } from 'vitest';
import { setActivePinia, createPinia } from 'pinia';
import { useUserStore } from '../user';
import * as userApi from '../../api/user';

vi.mock('../../api/user');

describe('User Store', () => {
  beforeEach(() => {
    setActivePinia(createPinia());
    vi.clearAllMocks();
    localStorage.clear();
  });

  it('logs in successfully', async () => {
    const userStore = useUserStore();
    userApi.login.mockResolvedValue({
      success: true,
      data: { token: 'fake-token', user: { username: 'testuser' } }
    });

    const result = await userStore.login('testuser', 'password');
    expect(result.success).toBe(true);
    expect(userStore.token).toBe('fake-token');
    expect(localStorage.getItem('token')).toBe('fake-token');
  });

  it('registers successfully', async () => {
    const userStore = useUserStore();
    userApi.register.mockResolvedValue({
      success: true,
      data: { token: 'fake-token', user: { username: 'testuser' } }
    });

    const result = await userStore.register('testuser', 'test@example.com', 'password');
    expect(result.success).toBe(true);
    expect(userStore.user.username).toBe('testuser');
  });

  it('handles failed login', async () => {
    const userStore = useUserStore();
    userApi.login.mockResolvedValue({
      success: false,
      message: 'Invalid credentials'
    });

    const result = await userStore.login('testuser', 'password');
    expect(result.success).toBe(false);
    expect(result.message).toBe('Invalid credentials');
  });

  it('handles login exception', async () => {
    const userStore = useUserStore();
    userApi.login.mockRejectedValue({
      response: { data: { message: 'Network error' } }
    });

    const result = await userStore.login('testuser', 'password');
    expect(result.success).toBe(false);
    expect(result.message).toBe('Network error');
  });

  it('fetches profile', async () => {
    const userStore = useUserStore();
    userApi.getProfile.mockResolvedValue({
      success: true,
      data: { username: 'testuser', gold: 2000 }
    });

    await userStore.fetchProfile();
    expect(userStore.user.gold).toBe(2000);
  });

  it('handles profile fetch error', async () => {
    const userStore = useUserStore();
    userApi.getProfile.mockRejectedValue(new Error('Fetch failed'));
    await userStore.fetchProfile();
    // Should not crash
  });

  it('logs out', () => {
    const userStore = useUserStore();
    userStore.token = 'fake-token';
    userStore.logout();
    expect(userStore.token).toBe('');
    expect(localStorage.getItem('token')).toBe(null);
  });
});
