import { describe, it, expect, vi, beforeEach } from 'vitest';
import { mount } from '@vue/test-utils';
import Games from '../Games.vue';
import Settings from '../Settings.vue';
import * as adminApi from '../../api/admin';

vi.mock('../../api/admin', () => ({
  getGames: vi.fn(),
  terminateGame: vi.fn(),
  getStats: vi.fn(),
  getUsers: vi.fn()
}));

describe('Admin Extra Views', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('renders Games.vue and fetches games', async () => {
    adminApi.getGames.mockResolvedValue({
      success: true,
      data: {
        games: [{ _id: '1', gameId: 'G1', gameType: 'poker', status: 'playing', players: [], maxPlayers: 9 }]
      }
    });

    const wrapper = mount(Games);
    await new Promise(resolve => setTimeout(resolve, 0));
    
    expect(wrapper.text()).toContain('poker');
    expect(wrapper.text()).toContain('G1');
  });

  it('renders Settings.vue correctly', () => {
    const wrapper = mount(Settings);
    expect(wrapper.text()).toContain('系统参数');
    expect(wrapper.text()).toContain('开启注册');
  });
});
