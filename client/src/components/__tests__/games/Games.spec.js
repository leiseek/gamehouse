import { describe, it, expect } from 'vitest';
import { mount } from '@vue/test-utils';
import PokerGame from '../../games/PokerGame.vue';
import BlackjackGame from '../../games/BlackjackGame.vue';
import DoudizhuGame from '../../games/DoudizhuGame.vue';
import BaccaratGame from '../../games/BaccaratGame.vue';

describe('Game Components', () => {
  it('renders PokerGame correctly', () => {
    const wrapper = mount(PokerGame, {
      props: { pot: 1000, communityCards: [{ suit: 'hearts', rank: 'A' }] }
    });
    expect(wrapper.text()).toContain('奖池: 1,000');
    expect(wrapper.findAllComponents({ name: 'Card' }).length).toBe(1);
  });

  it('renders BlackjackGame correctly', () => {
    const wrapper = mount(BlackjackGame, {
      props: { dealerCards: [{ suit: 'spades', rank: 'K', show: true }], dealerScore: 13, pot: 500 }
    });
    expect(wrapper.text()).toContain('庄家');
    expect(wrapper.text()).toContain('13');
    expect(wrapper.text()).toContain('500');
  });

  it('renders DoudizhuGame correctly', () => {
    const wrapper = mount(DoudizhuGame, {
      props: { dizhuCards: [], showDizhuCards: true, multiplier: 2, lastMove: { cards: [] } }
    });
    expect(wrapper.text()).toContain('倍数: 2');
  });

  it('renders BaccaratGame correctly', () => {
    const wrapper = mount(BaccaratGame, {
      props: { bankerCards: [], playerCards: [], bankerScore: 8, playerScore: 7, myBet: 'banker' }
    });
    expect(wrapper.text()).toContain('庄');
    expect(wrapper.text()).toContain('闲');
    expect(wrapper.text()).toContain('8');
    expect(wrapper.text()).toContain('7');
    expect(wrapper.find('.bet-box.banker.active').exists()).toBe(true);
  });
});
