import axios from 'axios';
import { showToast } from 'vant';

const service = axios.create({
  baseURL: import.meta.env.VITE_API_URL || 'http://localhost:3001/api/admin',
  timeout: 10000
});

service.interceptors.request.use(
  config => {
    const token = localStorage.getItem('admin_token');
    if (token) {
      config.headers['Authorization'] = `Bearer ${token}`;
    }
    return config;
  },
  error => Promise.reject(error)
);

service.interceptors.response.use(
  response => response.data,
  error => {
    showToast(error.response?.data?.message || '网络错误');
    return Promise.reject(error);
  }
);

export default service;
