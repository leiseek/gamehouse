import { describe, it, expect, vi, beforeEach } from 'vitest';
import { mount } from '@vue/test-utils';
import History from '../History.vue';
import { createRouter, createWebHistory } from 'vue-router';
import * as userApi from '../../api/user';

vi.mock('../../api/user', () => ({
  getHistory: vi.fn()
}));

const router = createRouter({
  history: createWebHistory(),
  routes: [{ path: '/profile', name: 'Profile', component: { render: () => null } }]
});

describe('History.vue', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('renders history items', async () => {
    userApi.getHistory.mockResolvedValue({
      success: true,
      data: {
        games: [
          { gameId: '123', gameType: 'poker', result: 'win', profit: 500, playedAt: new Date().toISOString() }
        ],
        total: 1
      }
    });

    const wrapper = mount(History, {
      global: {
        plugins: [router]
      }
    });

    await wrapper.vm.onLoad();
    await wrapper.vm.$nextTick();
    
    expect(wrapper.text()).toContain('德州扑克');
    expect(wrapper.text()).toContain('胜利');
    expect(wrapper.text()).toContain('+500');
  });
});
