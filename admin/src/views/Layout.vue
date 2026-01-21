<template>
  <div class="layout">
    <van-nav-bar :title="title" />
    
    <div class="main-content">
      <router-view />
    </div>

    <van-tabbar v-model="activeTab" route>
      <van-tabbar-item icon="home-o" to="/dashboard">仪表盘</van-tabbar-item>
      <van-tabbar-item icon="friends-o" to="/users">用户</van-tabbar-item>
      <van-tabbar-item icon="orders-o" to="/games">游戏</van-tabbar-item>
      <van-tabbar-item icon="setting-o" to="/settings">设置</van-tabbar-item>
    </van-tabbar>
  </div>
</template>

<script setup>
import { ref, computed } from 'vue';
import { useRoute } from 'vue-router';

const route = useRoute();
const activeTab = ref(0);

const title = computed(() => {
  switch (route.name) {
    case 'Dashboard': return '管理仪表盘';
    case 'Users': return '用户管理';
    case 'Games': return '游戏监控';
    case 'Settings': return '系统设置';
    default: return '管理后台';
  }
});
</script>

<style lang="scss" scoped>
.layout {
  height: 100vh;
  display: flex;
  flex-direction: column;
}

.main-content {
  flex: 1;
  overflow-y: auto;
  padding-bottom: 50px;
}
</style>
