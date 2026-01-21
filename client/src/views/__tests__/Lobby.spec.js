import { describe, it, expect, vi, beforeEach } from 'vitest';
import { mount } from '@vue/test-utils';
import Lobby from '../Lobby.vue';
import { createPinia, setActivePinia } from 'pinia';
import { createRouter, createWebHistory } from 'vue-router';
import * as gameApi from '../../api/game';
import { useUserStore } from '../../store/user';

vi.mock('../../api/game', () => ({
  getGameList: vi.fn(),
  createGame: vi.fn(),
  joinGame: vi.fn()
}));

vi.mock('../../store/user', () => ({
  useUserStore: vi.fn(() => ({
    user: { username: 'testuser', gold: 1000 },
    fetchProfile: vi.fn()
  }))
}));

const router = createRouter({
  history: createWebHistory(),
  routes: [{ path: '/game/:gameType/:gameId', name: 'GameRoom', component: { render: () => null } }]
});

describe('Lobby.vue', () => {
  beforeEach(() => {
    setActivePinia(createPinia());
    vi.clearAllMocks();
  });

  it('renders correctly and fetches games', async () => {
    gameApi.getGameList.mockResolvedValue({
      success: true,
      data: [{ _id: '1', gameId: 'ABC', gameType: 'poker', players: [], maxPlayers: 9 }]
    });

    const wrapper = mount(Lobby, {
      global: {
        plugins: [router]
      }
    });

    await new Promise(resolve => setTimeout(resolve, 0)); // wait for promises
    
    expect(wrapper.text()).toContain('游戏大厅');
    expect(wrapper.text()).toContain('ABC');
  });

  it('joins game when clicking on game card', async () => {
    gameApi.getGameList.mockResolvedValue({
      success: true,
      data: [{ _id: '1', gameId: 'ABC', gameType: 'poker', players: [], maxPlayers: 9 }]
    });
    gameApi.joinGame.mockResolvedValue({ success: true });

    const wrapper = mount(Lobby, {
      global: {
        plugins: [router]
      }
    });

    await new Promise(resolve => setTimeout(resolve, 0));
    await wrapper.find('.game-card').trigger('click');

    expect(gameApi.joinGame).toHaveBeenCalledWith({ gameId: 'ABC', buyIn: 1000 });
  });
});
