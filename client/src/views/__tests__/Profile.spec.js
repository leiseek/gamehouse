import { describe, it, expect, vi, beforeEach } from 'vitest';
import { mount } from '@vue/test-utils';
import Profile from '../Profile.vue';
import { createPinia, setActivePinia } from 'pinia';
import { createRouter, createWebHistory } from 'vue-router';
import { useUserStore } from '../../store/user';

vi.mock('../../store/user');

const router = createRouter({
  history: createWebHistory(),
  routes: [{ path: '/login', name: 'Login', component: { render: () => null } }]
});

describe('Profile.vue', () => {
  let userStore;

  beforeEach(() => {
    setActivePinia(createPinia());
    userStore = {
      user: { username: 'testuser', gold: 1000, level: 5, vipLevel: 1 },
      logout: vi.fn()
    };
    useUserStore.mockReturnValue(userStore);
    vi.clearAllMocks();
  });

  it('renders user info', () => {
    const wrapper = mount(Profile, {
      global: {
        plugins: [router]
      }
    });
    // It's a h3 now
    expect(wrapper.find('h3').text()).toBe('testuser');
  });

  it('calls logout', async () => {
    const wrapper = mount(Profile, {
      global: {
        plugins: [router]
      }
    });

    await wrapper.find('.van-button--danger').trigger('click');
    expect(userStore.logout).toHaveBeenCalled();
  });
});
