import { describe, it, expect, vi, beforeEach } from 'vitest';
import { mount } from '@vue/test-utils';
import Login from '../Login.vue';
import { createRouter, createWebHistory } from 'vue-router';

const router = createRouter({
  history: createWebHistory(),
  routes: [{ path: '/dashboard', name: 'Dashboard', component: { render: () => null } }]
});

describe('Login.vue', () => {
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

    await wrapper.find('input[placeholder="请输入管理员账号"]').setValue('admin');
    await wrapper.find('input[type="password"]').setValue('admin123');
    await wrapper.find('form').trigger('submit');

    expect(localStorage.getItem('admin_token')).toBe('mock_token');
  });
});
