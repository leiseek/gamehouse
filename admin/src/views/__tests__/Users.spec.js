import { describe, it, expect, vi, beforeEach } from 'vitest';
import { mount } from '@vue/test-utils';
import Users from '../Users.vue';
import * as adminApi from '../../api/admin';

vi.mock('../../api/admin', () => ({
  getUsers: vi.fn(),
  updateUserStatus: vi.fn()
}));

describe('Users.vue', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('renders user list', async () => {
    adminApi.getUsers.mockResolvedValue({
      success: true,
      data: {
        users: [{ _id: '1', username: 'testuser', email: 'test@example.com', gold: 1000, status: 'active' }],
        pagination: { total: 1 }
      }
    });

    const wrapper = mount(Users);
    await wrapper.vm.onLoad();
    await wrapper.vm.$nextTick();

    expect(wrapper.text()).toContain('testuser');
    expect(wrapper.text()).toContain('1000 金币');
  });
});
