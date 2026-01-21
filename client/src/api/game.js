import request from './request';

export function getGameList(params) {
  return request({
    url: '/game/list',
    method: 'get',
    params
  });
}

export function createGame(data) {
  return request({
    url: '/game/create',
    method: 'post',
    data
  });
}

export function joinGame(data) {
  return request({
    url: '/game/join',
    method: 'post',
    data
  });
}

export function getGameStatus(gameId) {
  return request({
    url: `/game/status/${gameId}`,
    method: 'get'
  });
}
