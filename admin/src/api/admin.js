import request from './request';

export function getUsers(params) {
  return request({ url: '/users', method: 'get', params });
}

export function updateUserStatus(userId, status) {
  return request({ url: `/users/${userId}/status`, method: 'put', data: { status } });
}

export function getStats(params) {
  return request({ url: '/statistics', method: 'get', params });
}

export function getGames(params) {
  return request({ url: '/games', method: 'get', params });
}

export function terminateGame(gameId) {
  return request({ url: `/games/${gameId}/end`, method: 'post' });
}

export function rechargeUser(userId, data) {
  return request({ url: `/users/${userId}/recharge`, method: 'post', data });
}
