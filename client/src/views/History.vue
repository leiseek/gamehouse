<template>
  <div class="history-page page-container">
    <van-nav-bar title="对局记录" left-arrow @click-left="router.back()" />

    <van-pull-refresh v-model="refreshing" @refresh="onRefresh">
      <van-list
        v-model:loading="loading"
        :finished="finished"
        finished-text="没有更多了"
        @load="onLoad"
      >
        <div v-for="item in historyList" :key="item.gameId" class="history-item">
          <div class="header">
            <span class="game-type">{{ getGameName(item.gameType) }}</span>
            <span class="time">{{ formatDate(item.playedAt) }}</span>
          </div>
          <div class="body">
            <div class="result" :class="item.result">{{ item.result === 'win' ? '胜利' : '失败' }}</div>
            <div class="profit" :class="{ positive: item.profit > 0 }">
              {{ item.profit > 0 ? '+' : '' }}{{ item.profit }}
            </div>
          </div>
          <div class="footer">
            房间ID: {{ item.gameId }}
          </div>
        </div>
      </van-list>
    </van-pull-refresh>
  </div>
</template>

<script setup>
import { ref } from 'vue';
import { useRouter } from 'vue-router';
import { getHistory } from '../api/user';

const router = useRouter();

const loading = ref(false);
const finished = ref(false);
const refreshing = ref(false);
const historyList = ref([]);
const page = ref(1);

const getGameName = (type) => {
  const titles = {
    poker: '德州扑克',
    blackjack: '21点',
    doudizhu: '斗地主',
    guandan: '掼蛋',
    zhajinhua: '炸金花',
    baccarat: '百家乐'
  };
  return titles[type] || type;
};

const formatDate = (dateStr) => {
  const date = new Date(dateStr);
  return `${date.getMonth() + 1}-${date.getDate()} ${date.getHours()}:${date.getMinutes()}`;
};

const onLoad = async () => {
  if (refreshing.value) {
    historyList.value = [];
    refreshing.value = false;
  }

  const res = await getHistory({ page: page.value, limit: 20 });
  if (res.success) {
    historyList.value.push(...res.data.games);
    page.value++;
    if (historyList.value.length >= res.data.total) {
      finished.value = true;
    }
  } else {
    finished.value = true;
  }
  loading.value = false;
};

const onRefresh = () => {
  page.value = 1;
  finished.value = false;
  loading.value = true;
  onLoad();
};
</script>

<style lang="scss" scoped>
.history-item {
  background: white;
  margin: 12px;
  padding: 16px;
  border-radius: 8px;
  box-shadow: 0 2px 8px rgba(0,0,0,0.05);

  .header {
    display: flex;
    justify-content: space-between;
    margin-bottom: 12px;
    .game-type { font-weight: bold; }
    .time { font-size: 12px; color: #969799; }
  }

  .body {
    display: flex;
    justify-content: space-between;
    align-items: center;
    margin-bottom: 8px;

    .result {
      font-size: 18px;
      font-weight: bold;
      &.win { color: #07c160; }
      &.lose { color: #ee0a24; }
    }

    .profit {
      font-size: 20px;
      font-weight: bold;
      color: #ee0a24;
      &.positive { color: #07c160; }
    }
  }

  .footer {
    font-size: 12px;
    color: #969799;
  }
}
</style>
