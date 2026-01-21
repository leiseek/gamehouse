import { describe, it, expect, vi, beforeEach } from 'vitest';
import { mount } from '@vue/test-utils';
import Login from '../Login.vue';
import { createPinia, setActivePinia } from 'pinia';
import { createRouter, createWebHistory } from 'vue-router';
import { useUserStore } from '../../store/user';

vi.mock('../../store/user');

const router = createRouter({
  history: createWebHistory(),
  routes: [
    { path: '/lobby', name: 'Lobby', component: { render: () => null } },
    { path: '/register', name: 'Register', component: { render: () => null } }
  ]
});

describe('Login.vue', () => {
  let userStore;

  beforeEach(() => {
    setActivePinia(createPinia());
    userStore = {
      login: vi.fn()
    };
    useUserStore.mockReturnValue(userStore);
    vi.clearAllMocks();
  });

  it('renders correctly', () => {
    const wrapper = mount(Login, {
      global: {
        plugins: [router]
      }
    });
    expect(wrapper.find('.title').text()).toBe('H5游戏大厅');
  });

  it('calls login on submit', async () => {
    userStore.login.mockResolvedValue({ success: true });
    
    const wrapper = mount(Login, {
      global: {
        plugins: [router]
      }
    });

    wrapper.vm.username = 'testuser';
    wrapper.vm.password = 'password123';
    await wrapper.vm.onSubmit();

    expect(userStore.login).toHaveBeenCalledWith('testuser', 'password123');
  });
});
