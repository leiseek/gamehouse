import { describe, it, expect, vi, beforeEach } from 'vitest';
import { mount } from '@vue/test-utils';
import Login from '../Login.vue';
import { createRouter, createWebHistory } from 'vue-router';

const router = createRouter({
  history: createWebHistory(),
  routes: [{ path: '/dashboard', name: 'Dashboard', component: { render: () => null } }]
});

describe('Login.vue', () => {
  beforeEach(() => {
    localStorage.clear();
    vi.clearAllMocks();
  });

  it('renders correctly', () => {
    const wrapper = mount(Login, {
      global: {
        plugins: [router]
      }
    });
    expect(wrapper.text()).toContain('管理员登录');
  });

  it('logs in with correct credentials', async () => {
    const wrapper = mount(Login, {
      global: {
        plugins: [router]
      }
    });

    // Directly set values on the component instance
    wrapper.vm.username = 'admin';
    wrapper.vm.password = 'admin123';
    
    // Call onSubmit directly
    await wrapper.vm.onSubmit();

    expect(localStorage.getItem('admin_token')).toBe('mock_token');
  });

  it('shows error with incorrect credentials', async () => {
    const wrapper = mount(Login, {
      global: {
        plugins: [router]
      }
    });

    wrapper.vm.username = 'wrong';
    wrapper.vm.password = 'wrong';
    
    await wrapper.vm.onSubmit();

    expect(localStorage.getItem('admin_token')).toBeNull();
  });
});
