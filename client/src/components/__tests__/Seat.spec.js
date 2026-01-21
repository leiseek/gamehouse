import { describe, it, expect } from 'vitest';
import { mount } from '@vue/test-utils';
import Seat from '../game/Seat.vue';

describe('Seat.vue', () => {
  it('renders player info when player is present', () => {
    const player = {
      username: 'testuser',
      chips: 1000,
      avatar: 'test.jpg'
    };
    const wrapper = mount(Seat, {
      props: { player }
    });
    expect(wrapper.text()).toContain('testuser');
    // It's using toLocaleString() now
    expect(wrapper.text()).toContain('1,000');
  });

  it('renders plus icon when seat is empty', () => {
    const wrapper = mount(Seat, {
      props: { player: null }
    });
    expect(wrapper.find('.empty-seat').exists()).toBe(true);
  });

  it('emits sit-down when empty seat is clicked', async () => {
    const wrapper = mount(Seat, {
      props: { player: null }
    });
    await wrapper.find('.empty-seat').trigger('click');
    expect(wrapper.emitted()).toHaveProperty('sit-down');
  });

  it('shows active border when isActive is true', () => {
    const player = { username: 'testuser' };
    const wrapper = mount(Seat, {
      props: { player, isActive: true }
    });
    expect(wrapper.classes()).toContain('is-active');
  });
});
