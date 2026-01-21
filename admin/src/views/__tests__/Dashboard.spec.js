import { describe, it, expect, vi, beforeEach } from 'vitest';
import { mount } from '@vue/test-utils';
import Dashboard from '../Dashboard.vue';
import * as adminApi from '../../api/admin';

vi.mock('../../api/admin', () => ({
  getStats: vi.fn(() => Promise.resolve({ success: true, data: { onlineUsers: 10, todayRevenue: 5000, totalUsers: 100, activeGames: 5 } })),
  getActiveGames: vi.fn(() => Promise.resolve({ success: true, data: [] }))
}));

// Mock echarts
vi.mock('echarts', () => ({
  init: vi.fn(() => ({
    setOption: vi.fn(),
    resize: vi.fn()
  })),
  graphic: {
    LinearGradient: vi.fn()
  }
}));

describe('Dashboard.vue', () => {
  it('renders correctly', async () => {
    const wrapper = mount(Dashboard);
    await new Promise(resolve => setTimeout(resolve, 0));
    
    expect(wrapper.text()).toContain('在线用户');
    expect(wrapper.text()).toContain('10');
    expect(wrapper.text()).toContain('今日流水');
    expect(wrapper.text()).toContain('5,000');
  });
});
