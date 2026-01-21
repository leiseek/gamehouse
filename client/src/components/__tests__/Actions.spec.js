import { describe, it, expect } from 'vitest';
import { mount } from '@vue/test-utils';
import Actions from '../game/Actions.vue';
import { Button } from 'vant';

describe('Actions.vue', () => {
  it('renders poker actions when gameType is poker', () => {
    const wrapper = mount(Actions, {
      props: { gameType: 'poker' }
    });
    expect(wrapper.text()).toContain('弃牌');
    expect(wrapper.text()).toContain('跟注');
    expect(wrapper.text()).toContain('加注');
  });

  it('renders blackjack actions when gameType is blackjack', () => {
    const wrapper = mount(Actions, {
      props: { gameType: 'blackjack' }
    });
    expect(wrapper.text()).toContain('要牌');
    expect(wrapper.text()).toContain('停牌');
  });

  it('emits action event when button is clicked', async () => {
    const wrapper = mount(Actions, {
      props: { gameType: 'poker' }
    });
    const buttons = wrapper.findAllComponents(Button);
    await buttons[0].trigger('click'); // Fold button
    expect(wrapper.emitted().action[0]).toEqual(['fold']);
  });
});
