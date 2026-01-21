<template>
  <div class="games-page p-20">
    <van-pull-refresh v-model="refreshing" @refresh="onRefresh">
      <div v-if="gameList.length === 0" class="flex-center" style="height: 200px;">
        <van-empty description="当前无活跃游戏" />
      </div>
      <van-cell-group v-else inset>
        <van-cell v-for="game in gameList" :key="game._id" :title="game.gameType" :label="`ID: ${game.gameId} | 玩家: ${game.players?.length}/${game.maxPlayers}`">
          <template #value>
            <van-tag :type="getStatusType(game.status)">{{ game.status }}</van-tag>
          </template>
          <template #right-icon>
            <van-button size="small" type="danger" plain @click="handleTerminate(game)">结束</van-button>
          </template>
        </van-cell>
      </van-cell-group>
    </van-pull-refresh>
  </div>
</template>

<script setup>
import { ref, onMounted } from 'vue';
import { getGames, terminateGame } from '../api/admin';
import { showConfirmDialog, showToast } from 'vant';

const gameList = ref([]);
const refreshing = ref(false);

const fetchGames = async () => {
  const res = await getGames({ limit: 50 });
  if (res.success) {
    gameList.value = res.data.games;
  }
};

const onRefresh = async () => {
  await fetchGames();
  refreshing.value = false;
};

const getStatusType = (status) => {
  switch (status) {
    case 'waiting': return 'primary';
    case 'playing': return 'success';
    case 'finished': return 'warning';
    default: return 'default';
  }
};

const handleTerminate = (game) => {
  showConfirmDialog({
    title: '强制结束游戏',
    message: `确定要强制结束游戏 ${game.gameId} 吗？`
  }).then(async () => {
    const res = await terminateGame(game.gameId);
    if (res.success) {
      showToast('操作成功');
      game.status = 'finished';
    }
  }).catch(() => {});
};

onMounted(() => {
  fetchGames();
});
</script>

<style scoped>
.games-page {
  background: #f7f8fa;
  min-height: 100%;
}
</style>
