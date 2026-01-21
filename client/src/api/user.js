import request from './request';

export function login(data) {
  return request({
    url: '/auth/login',
    method: 'post',
    data
  });
}

export function register(data) {
  return request({
    url: '/auth/register',
    method: 'post',
    data
  });
}

export function getProfile() {
  return request({
    url: '/user/profile',
    method: 'get'
  });
}

export function getHistory(params) {
  return request({
    url: '/user/history',
    method: 'get',
    params
  });
}

export function getBalance() {
  return request({
    url: '/user/balance',
    method: 'get'
  });
}
