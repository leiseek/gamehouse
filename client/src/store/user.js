import { defineStore } from 'pinia';
import { login, register, getProfile } from '../api/user';

export const useUserStore = defineStore('user', {
  state: () => ({
    user: JSON.parse(localStorage.getItem('user')) || null,
    token: localStorage.getItem('token') || '',
  }),
  getters: {
    isLoggedIn: (state) => !!state.token,
  },
  actions: {
    async login(username, password) {
      try {
        const res = await login({ username, password });
        if (res.success) {
          this.token = res.data.token;
          this.user = res.data.user;
          localStorage.setItem('token', this.token);
          localStorage.setItem('user', JSON.stringify(this.user));
          return { success: true };
        }
        return { success: false, message: res.message };
      } catch (err) {
        return { success: false, message: err.response?.data?.message || '登录失败' };
      }
    },
    async register(username, email, password) {
      try {
        const res = await register({ username, email, password });
        if (res.success) {
          this.token = res.data.token;
          this.user = res.data.user;
          localStorage.setItem('token', this.token);
          localStorage.setItem('user', JSON.stringify(this.user));
          return { success: true };
        }
        return { success: false, message: res.message };
      } catch (err) {
        return { success: false, message: err.response?.data?.message || '注册失败' };
      }
    },
    async fetchProfile() {
      try {
        const res = await getProfile();
        if (res.success) {
          this.user = res.data;
          localStorage.setItem('user', JSON.stringify(this.user));
        }
      } catch (err) {
        console.error('Fetch profile failed', err);
      }
    },
    logout() {
      this.token = '';
      this.user = null;
      localStorage.removeItem('token');
      localStorage.removeItem('user');
    }
  }
});
