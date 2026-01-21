<template>
  <div class="history-page page-container">
    <div class="header-bg"></div>
    <van-nav-bar title="对局战绩" left-arrow @click-left="router.back()" class="glass-header" />

    <van-pull-refresh v-model="refreshing" @refresh="onRefresh" class="list-container">
      <van-list
        v-model:loading="loading"
        :finished="finished"
        finished-text="没有更多记录了"
        @load="onLoad"
      >
        <div v-for="item in historyList" :key="item.gameId" class="history-card glass animate-fade-in">
          <div class="card-top">
            <div class="game-info">
              <van-tag :type="getGameTagType(item.gameType)" size="medium">{{ getGameName(item.gameType) }}</van-tag>
              <span class="room-id">#{{ item.gameId }}</span>
            </div>
            <span class="time">{{ formatDate(item.playedAt) }}</span>
          </div>
          <div class="card-main">
            <div class="result-box" :class="item.result">
              <van-icon :name="item.result === 'win' ? 'award-o' : 'info-o'" />
              {{ item.result === 'win' ? '胜利' : '战败' }}
            </div>
            <div class="profit" :class="{ positive: item.profit > 0 }">
              {{ item.profit > 0 ? '+' : '' }}{{ item.profit?.toLocaleString() }}
            </div>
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

const getGameTagType = (type) => {
  switch(type) {
    case 'poker': return 'danger';
    case 'blackjack': return 'primary';
    case 'doudizhu': return 'warning';
    case 'guandan': return 'success';
    default: return 'default';
  }
};

const formatDate = (dateStr) => {
  const date = new Date(dateStr);
  const now = new Date();
  if (date.toDateString() === now.toDateString()) {
    return `今天 ${date.getHours().toString().padStart(2, '0')}:${date.getMinutes().toString().padStart(2, '0')}`;
  }
  return `${date.getMonth() + 1}-${date.getDate()} ${date.getHours().toString().padStart(2, '0')}:${date.getMinutes().toString().padStart(2, '0')}`;
};

const onLoad = async () => {
  if (refreshing.value) {
    historyList.value = [];
    refreshing.value = false;
  }

  try {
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
  } catch (err) {
    finished.value = true;
  } finally {
    loading.value = false;
  }
};

const onRefresh = () => {
  page.value = 1;
  finished.value = false;
  loading.value = true;
  onLoad();
};
</script>

<style lang="scss" scoped>
.history-page {
  background-color: #f7f8fa;
  position: relative;
}

.header-bg {
  position: absolute;
  top: 0;
  left: 0;
  right: 0;
  height: 120px;
  background: linear-gradient(135deg, #1989fa 0%, #07c160 100%);
  border-bottom-left-radius: 30px;
  border-bottom-right-radius: 30px;
}

.glass-header {
  background: transparent !important;
  :deep(.van-nav-bar__title) { color: #fff; }
  :deep(.van-icon) { color: #fff; }
}

.list-container {
  padding: 12px 16px;
  margin-top: 10px;
  z-index: 1;
}

.history-card {
  margin-bottom: 12px;
  padding: 16px;
  border-radius: 16px;
  box-shadow: 0 4px 15px rgba(0,0,0,0.03);
  background: rgba(255, 255, 255, 0.9);

  .card-top {
    display: flex;
    justify-content: space-between;
    align-items: center;
    margin-bottom: 16px;
    
    .game-info {
      display: flex;
      align-items: center;
      gap: 8px;
      .room-id { font-size: 12px; color: #969799; font-family: monospace; }
    }
    
    .time { font-size: 12px; color: #969799; }
  }

  .card-main {
    display: flex;
    justify-content: space-between;
    align-items: center;

    .result-box {
      display: flex;
      align-items: center;
      gap: 4px;
      font-size: 18px;
      font-weight: 600;
      &.win { color: #07c160; }
      &.lose { color: #ee0a24; }
    }

    .profit {
      font-size: 20px;
      font-weight: 700;
      color: #ee0a24;
      &.positive { color: #07c160; }
    }
  }
}

@keyframes fadeIn {
  from { opacity: 0; transform: translateY(10px); }
  to { opacity: 1; transform: translateY(0); }
}

.animate-fade-in {
  animation: fadeIn 0.4s ease-out forwards;
}
</style>
