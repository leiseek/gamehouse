import { describe, it, expect, vi, beforeEach } from 'vitest';
import { mount } from '@vue/test-utils';
import Register from '../Register.vue';
import { createPinia, setActivePinia } from 'pinia';
import { createRouter, createWebHistory } from 'vue-router';
import { useUserStore } from '../../store/user';

vi.mock('../../store/user');

const router = createRouter({
  history: createWebHistory(),
  routes: [
    { path: '/lobby', name: 'Lobby', component: { render: () => null } },
    { path: '/login', name: 'Login', component: { render: () => null } }
  ]
});

describe('Register.vue', () => {
  let userStore;

  beforeEach(() => {
    setActivePinia(createPinia());
    userStore = {
      register: vi.fn()
    };
    useUserStore.mockReturnValue(userStore);
    vi.clearAllMocks();
  });

  it('renders correctly', () => {
    const wrapper = mount(Register, {
      global: {
        plugins: [router]
      }
    });
    expect(wrapper.find('.title').text()).toBe('加入我们');
  });

  it('calls register on submit', async () => {
    userStore.register.mockResolvedValue({ success: true });
    
    const wrapper = mount(Register, {
      global: {
        plugins: [router]
      }
    });

    wrapper.vm.username = 'testuser';
    wrapper.vm.email = 'test@example.com';
    wrapper.vm.password = 'password123';
    await wrapper.vm.onSubmit();

    expect(userStore.register).toHaveBeenCalledWith('testuser', 'test@example.com', 'password123');
  });
});
