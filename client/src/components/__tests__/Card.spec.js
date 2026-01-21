import { describe, it, expect } from 'vitest';
import { mount } from '@vue/test-utils';
import Card from '../Card.vue';

describe('Card.vue', () => {
  it('renders rank and suit when show is true', () => {
    const wrapper = mount(Card, {
      props: {
        suit: 'hearts',
        rank: 'A',
        show: true
      }
    });
    expect(wrapper.text()).toContain('A');
    expect(wrapper.text()).toContain('♥️');
  });

  it('renders card back when show is false', () => {
    const wrapper = mount(Card, {
      props: {
        suit: 'hearts',
        rank: 'A',
        show: false
      }
    });
    expect(wrapper.find('.card-back').exists()).toBe(true);
    expect(wrapper.text()).not.toContain('A');
  });
});
