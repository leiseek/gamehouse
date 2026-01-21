<template>
  <div class="dashboard p-20">
    <van-row gutter="16">
      <van-col span="12">
        <div class="stat-card m-b-16">
          <div class="label">在线用户</div>
          <div class="value">{{ stats.overview?.onlineUsers || 0 }}</div>
          <div class="trend up">↑ 12%</div>
        </div>
      </van-col>
      <van-col span="12">
        <div class="stat-card m-b-16">
          <div class="label">今日流水</div>
          <div class="value">{{ stats.overview?.totalGold?.toLocaleString() || 0 }}</div>
          <div class="trend down">↓ 5%</div>
        </div>
      </van-col>
      <van-col span="12">
        <div class="stat-card m-b-16">
          <div class="label">总用户数</div>
          <div class="value">{{ stats.overview?.totalUsers || 0 }}</div>
        </div>
      </van-col>
      <van-col span="12">
        <div class="stat-card m-b-16">
          <div class="label">活跃对局</div>
          <div class="value">{{ stats.overview?.activeGames || 0 }}</div>
        </div>
      </van-col>
    </van-row>

    <div class="chart-container-card m-b-20">
      <div class="chart-header">7日营收趋势</div>
      <div class="chart-content" ref="chartRef" style="height: 240px;"></div>
    </div>

    <div class="recent-list-card">
      <div class="list-header">
        <span>最新活跃房间</span>
        <van-button size="mini" plain type="primary" to="/games">查看全部</van-button>
      </div>
      <van-cell-group inset>
        <van-cell v-for="game in recentGames.slice(0, 5)" :key="game._id" :title="getGameName(game.gameType)" :value="game.status">
          <template #label>
            ID: {{ game.gameId }} | 玩家: {{ game.players?.length }}
          </template>
        </van-cell>
      </van-cell-group>
    </div>
  </div>
</template>

<script setup>
import { ref, onMounted } from 'vue';
import * as echarts from 'echarts';
import { getStats, getGames } from '../api/admin';

const stats = ref({
  overview: {}
});
const recentGames = ref([]);
const chartRef = ref(null);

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

const initChart = () => {
  if (!chartRef.value) return;
  const myChart = echarts.init(chartRef.value);
  myChart.setOption({
    grid: { left: '3%', right: '4%', bottom: '3%', containLabel: true },
    xAxis: { type: 'category', data: ['周一', '周二', '周三', '周四', '周五', '周六', '周日'], axisLine: { show: false } },
    yAxis: { type: 'value', splitLine: { lineStyle: { type: 'dashed' } } },
    series: [{ 
      data: [820, 932, 901, 934, 1290, 1330, 1320], 
      type: 'line', 
      smooth: true,
      areaStyle: {
        color: new echarts.graphic.LinearGradient(0, 0, 0, 1, [
          { offset: 0, color: 'rgba(25, 137, 250, 0.3)' },
          { offset: 1, color: 'rgba(25, 137, 250, 0)' }
        ])
      },
      itemStyle: { color: '#1989fa' }
    }]
  });
};

onMounted(async () => {
  initChart();
  try {
    const res = await getStats();
    if (res.success) {
      stats.value = res.data;
    }
    
    const gamesRes = await getGames({ status: 'playing', limit: 10 });
    if (gamesRes.success) {
      recentGames.value = gamesRes.data.games;
    }
  } catch (err) {
    console.error(err);
  }
});
</script>

<style lang="scss" scoped>
.m-b-16 { margin-bottom: 16px; }

.stat-card {
  background: white;
  padding: 16px;
  border-radius: 12px;
  position: relative;
  overflow: hidden;
  .label { color: #8c8c8c; font-size: 12px; }
  .value { color: #262626; font-size: 20px; font-weight: bold; margin-top: 4px; }
  .trend {
    position: absolute;
    bottom: 12px;
    right: 12px;
    font-size: 10px;
    &.up { color: #52c41a; }
    &.down { color: #ff4d4f; }
  }
}

.chart-container-card {
  background: white;
  padding: 16px;
  border-radius: 12px;
  .chart-header { font-size: 14px; font-weight: 600; margin-bottom: 16px; color: #262626; }
}

.recent-list-card {
  background: white;
  border-radius: 12px;
  padding-bottom: 16px;
  .list-header {
    display: flex;
    justify-content: space-between;
    align-items: center;
    padding: 16px;
    font-size: 14px;
    font-weight: 600;
  }
  :deep(.van-cell-group) { margin: 0; }
}
</style>
