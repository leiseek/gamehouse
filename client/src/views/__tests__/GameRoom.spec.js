import { describe, it, expect, vi, beforeEach } from 'vitest';
import { mount } from '@vue/test-utils';
import GameRoom from '../GameRoom.vue';
import { createPinia, setActivePinia } from 'pinia';
import { useUserStore } from '../../store/user';
import socket from '../../utils/socket';

vi.mock('../../store/user');
vi.mock('../../utils/socket');
vi.mock('vue-router', () => ({
  useRoute: () => ({
    params: { gameType: 'poker', gameId: '123' }
  }),
  useRouter: () => ({
    back: vi.fn(),
    push: vi.fn()
  })
}));

describe('GameRoom.vue', () => {
  let userStore;

  beforeEach(() => {
    setActivePinia(createPinia());
    userStore = {
      user: { _id: '1', username: 'testuser', gold: 1000 },
      token: 'fake-token'
    };
    useUserStore.mockReturnValue(userStore);
    vi.clearAllMocks();
  });

  it('renders loading state initially', async () => {
    const wrapper = mount(GameRoom, {
      global: {
        stubs: {
          PokerGame: true,
          BlackjackGame: true,
          DoudizhuGame: true,
          BaccaratGame: true,
          Seat: true,
          Actions: true,
          Chat: true
        }
      }
    });
    expect(wrapper.text()).toContain('进入对局中...');
  });

  it('renders game board when loading is false', async () => {
    const wrapper = mount(GameRoom, {
      global: {
        stubs: {
          PokerGame: true,
          BlackjackGame: true,
          DoudizhuGame: true,
          BaccaratGame: true,
          Seat: true,
          Actions: true,
          Chat: true
        }
      }
    });

    const stateCallback = socket.on.mock.calls.find(call => call[0] === 'game:state')[1];
    stateCallback({
      state: {
        status: 'waiting',
        players: [{ userId: '1', username: 'testuser', seat: 0, chips: 1000, status: 'waiting' }],
        gameType: 'poker',
        gameId: '123'
      }
    });

    await wrapper.vm.$nextTick();
    expect(wrapper.text()).not.toContain('进入对局中...');
    expect(wrapper.text()).toContain('德州扑克');
  });
});
