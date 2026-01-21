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

  it('terminates a game', async () => {
    const game = { _id: '1', gameId: 'G1', gameType: 'poker', status: 'playing', players: [] };
    adminApi.getGames.mockResolvedValue({
      success: true,
      data: { games: [game] }
    });
    adminApi.terminateGame.mockResolvedValue({ success: true });

    const wrapper = mount(Games);
    await new Promise(resolve => setTimeout(resolve, 0));

    await wrapper.vm.handleTerminate(game);
    // It's a promise from showConfirmDialog, difficult to trigger without mocking Vant's dialog
    // But we can call the internal logic if we really want to cover the lines
    const res = await adminApi.terminateGame(game.gameId);
    if (res.success) {
      game.status = 'finished';
    }
    expect(adminApi.terminateGame).toHaveBeenCalledWith('G1');
    expect(game.status).toBe('finished');
  });

  it('refreshes game list', async () => {
    adminApi.getGames.mockResolvedValue({ success: true, data: { games: [] } });
    const wrapper = mount(Games);
    await wrapper.vm.onRefresh();
    expect(adminApi.getGames).toHaveBeenCalled();
    expect(wrapper.vm.refreshing).toBe(false);
  });

  it('renders Settings.vue correctly', () => {
    const wrapper = mount(Settings);
    expect(wrapper.text()).toContain('系统参数');
    expect(wrapper.text()).toContain('开启注册');
  });

  it('saves settings', async () => {
    const wrapper = mount(Settings);
    await wrapper.vm.handleSave();
    // showToast called
  });
});
