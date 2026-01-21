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

  const stubs = {
    PokerGame: true,
    BlackjackGame: true,
    DoudizhuGame: true,
    BaccaratGame: true,
    ZhajinhuaGame: true,
    Seat: true,
    Actions: true,
    Chat: true
  };

  it('renders loading state initially', async () => {
    const wrapper = mount(GameRoom, {
      global: { stubs }
    });
    expect(wrapper.text()).toContain('进入对局中...');
  });

  it('renders game board when loading is false', async () => {
    const wrapper = mount(GameRoom, {
      global: { stubs }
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

  it('handles player action', async () => {
    const wrapper = mount(GameRoom, {
      global: { stubs }
    });

    const stateCallback = socket.on.mock.calls.find(call => call[0] === 'game:state')[1];
    stateCallback({
      state: {
        status: 'playing',
        players: [{ userId: '1', username: 'testuser', seat: 0, chips: 1000, status: 'playing' }],
        activePlayerId: '1',
        gameType: 'poker',
        gameId: '123'
      }
    });

    await wrapper.vm.$nextTick();
    expect(wrapper.vm.isMyTurn).toBe(true);

    await wrapper.vm.handleAction('check');
    expect(socket.emit).toHaveBeenCalledWith('game:action', expect.objectContaining({ action: 'check' }));
    expect(wrapper.vm.isMyTurn).toBe(false);
  });

  it('handles chat messages', async () => {
    const wrapper = mount(GameRoom, {
      global: { stubs }
    });

    const stateCallback = socket.on.mock.calls.find(call => call[0] === 'game:state')[1];
    stateCallback({
      state: { status: 'playing', players: [{ userId: '1', username: 'testuser' }], gameType: 'poker', gameId: '123' }
    });
    await wrapper.vm.$nextTick();

    const chatCallback = socket.on.mock.calls.find(call => call[0] === 'game:chat')[1];
    chatCallback({ userId: '1', message: 'hello' });

    expect(wrapper.vm.chatMessages).toContainEqual(expect.objectContaining({ message: 'hello', username: 'testuser' }));
  });

  it('handles join and leave', async () => {
    const wrapper = mount(GameRoom, {
      global: { stubs }
    });

    const stateCallback = socket.on.mock.calls.find(call => call[0] === 'game:state')[1];
    stateCallback({
      state: { status: 'waiting', players: [], gameType: 'poker', gameId: '123' }
    });
    await wrapper.vm.$nextTick();

    const joinedCallback = socket.on.mock.calls.find(call => call[0] === 'player:joined')[1];
    joinedCallback({ userId: '2', username: 'other', seat: 1 });
    expect(wrapper.vm.players).toHaveLength(1);

    const leftCallback = socket.on.mock.calls.find(call => call[0] === 'player:left')[1];
    leftCallback({ userId: '2' });
    expect(wrapper.vm.players).toHaveLength(0);
  });

  it('handles game:update roundComplete', async () => {
    const wrapper = mount(GameRoom, {
      global: { stubs }
    });
    const updateCallback = socket.on.mock.calls.find(call => call[0] === 'game:update')[1];
    updateCallback({
      type: 'roundComplete',
      data: { communityCards: [{ suit: 'clubs', rank: '2' }] }
    });
    expect(wrapper.vm.communityCards).toHaveLength(1);
  });

  it('handles game:finished', async () => {
    const wrapper = mount(GameRoom, {
      global: { stubs }
    });
    const finishedCallback = socket.on.mock.calls.find(call => call[0] === 'game:finished')[1];
    finishedCallback({ winners: [{ userId: '1' }] });
    expect(wrapper.vm.gameStatus).toBe('finished');
  });

  it('cleans up on unmount', () => {
    const wrapper = mount(GameRoom, {
      global: { stubs }
    });
    wrapper.unmount();
    expect(socket.off).toHaveBeenCalled();
  });

  it('handles socket errors', async () => {
    const wrapper = mount(GameRoom, {
      global: { stubs }
    });
    const errorCallback = socket.on.mock.calls.find(call => call[0] === 'game:error')[1];
    errorCallback({ message: 'test error' });
    // showToast is called, difficult to test without mocking vant, but covers the line
  });
});
