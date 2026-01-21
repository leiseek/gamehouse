import request from './request';

export function getUsers(params) {
  return request({ url: '/users', method: 'get', params });
}

export function updateUser(id, data) {
  return request({ url: `/users/${id}`, method: 'put', data });
}

export function getStats() {
  return request({ url: '/stats', method: 'get' });
}

export function getActiveGames() {
  return request({ url: '/games/active', method: 'get' });
}
