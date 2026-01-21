<template>
  <div class="dashboard p-20">
    <van-row gutter="20">
      <van-col span="12">
        <div class="stat-card">
          <div class="label">在线用户</div>
          <div class="value">{{ stats.onlineUsers || 0 }}</div>
        </div>
      </van-col>
      <van-col span="12">
        <div class="stat-card">
          <div class="label">今日营收</div>
          <div class="value">{{ stats.todayRevenue || 0 }}</div>
        </div>
      </van-col>
    </van-row>

    <div class="chart-container" ref="chartRef" style="height: 300px; margin-top: 20px;"></div>

    <van-cell-group title="最近对局" style="margin-top: 20px;">
      <van-cell v-for="game in recentGames" :key="game._id" :title="game.gameType" :value="game.status" :label="game.gameId" />
    </van-cell-group>
  </div>
</template>

<script setup>
import { ref, onMounted } from 'vue';
import * as echarts from 'echarts';
import { getStats, getActiveGames } from '../api/admin';

const stats = ref({});
const recentGames = ref([]);
const chartRef = ref(null);

const initChart = () => {
  if (!chartRef.value) return;
  const myChart = echarts.init(chartRef.value);
  myChart.setOption({
    title: { text: '活跃用户趋势' },
    xAxis: { type: 'category', data: ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'] },
    yAxis: { type: 'value' },
    series: [{ data: [150, 230, 224, 218, 135, 147, 260], type: 'line' }]
  });
};

onMounted(async () => {
  initChart();
  try {
    const res = await getStats();
    if (res.success) stats.value = res.data;
    
    const gamesRes = await getActiveGames();
    if (gamesRes.success) recentGames.value = gamesRes.data;
  } catch (err) {
    console.error(err);
  }
});
</script>

<style lang="scss" scoped>
.stat-card {
  background: white;
  padding: 20px;
  border-radius: 8px;
  text-align: center;
  box-shadow: 0 2px 12px rgba(0,0,0,0.1);
  .label { color: #969799; font-size: 14px; }
  .value { color: #1989fa; font-size: 24px; font-weight: bold; margin-top: 8px; }
}
</style>
