import { describe, it, expect, vi, beforeEach } from 'vitest';
import { mount } from '@vue/test-utils';
import Users from '../Users.vue';
import * as adminApi from '../../api/admin';

vi.mock('../../api/admin', () => ({
  getUsers: vi.fn(),
  updateUserStatus: vi.fn(),
  rechargeUser: vi.fn()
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
    expect(wrapper.text()).toContain('1,000 金币');
  });

  it('searches for users', async () => {
    adminApi.getUsers.mockResolvedValue({
      success: true,
      data: { users: [], pagination: { total: 0 } }
    });
    const wrapper = mount(Users);
    wrapper.vm.searchQuery = 'searchterm';
    await wrapper.vm.onSearch();
    expect(adminApi.getUsers).toHaveBeenCalledWith(expect.objectContaining({ search: 'searchterm' }));
  });

  it('toggles user status', async () => {
    const user = { _id: '1', username: 'u1', status: 'active' };
    adminApi.getUsers.mockResolvedValue({
      success: true,
      data: { users: [user], pagination: { total: 1 } }
    });
    adminApi.updateUserStatus.mockResolvedValue({ success: true });
    
    const wrapper = mount(Users);
    await wrapper.vm.onLoad();
    
    await wrapper.vm.toggleUserStatus(user, false);
    expect(adminApi.updateUserStatus).toHaveBeenCalledWith('1', 'banned');
    expect(user.status).toBe('banned');
  });

  it('handles recharge', async () => {
    const user = { _id: '1', username: 'u1', gold: 1000 };
    adminApi.rechargeUser.mockResolvedValue({ success: true, data: { gold: 2000 } });
    
    const wrapper = mount(Users);
    wrapper.vm.handleRecharge(user);
    expect(wrapper.vm.showRecharge).toBe(true);
    expect(wrapper.vm.selectedUser).toStrictEqual(user);
    
    wrapper.vm.rechargeAmount = 1000;
    await wrapper.vm.confirmRecharge();
    
    expect(adminApi.rechargeUser).toHaveBeenCalledWith('1', expect.objectContaining({ amount: 1000 }));
    expect(user.gold).toBe(2000);
  });
});
