import { describe, it, expect, vi } from 'vitest';
import { mount } from '@vue/test-utils';
import Layout from '../Layout.vue';
import { createRouter, createWebHistory } from 'vue-router';

const router = createRouter({
  history: createWebHistory(),
  routes: [{ path: '/dashboard', name: 'Dashboard', component: { render: () => null } }]
});

describe('Layout.vue', () => {
  it('renders correctly', async () => {
    router.push('/dashboard');
    await router.isReady();
    
    const wrapper = mount(Layout, {
      global: {
        plugins: [router]
      }
    });
    expect(wrapper.find('.layout').exists()).toBe(true);
    expect(wrapper.text()).toContain('管理仪表盘');
  });
});
