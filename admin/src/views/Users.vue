<template>
  <div class="users-page">
    <van-search v-model="searchQuery" placeholder="搜索用户名" @search="onSearch" />
    
    <van-list
      v-model:loading="loading"
      :finished="finished"
      finished-text="没有更多了"
      @load="onLoad"
    >
      <van-cell v-for="user in userList" :key="user._id" :title="user.username" :label="user.email">
        <template #right-icon>
          <van-switch :model-value="user.status === 'active'" @update:model-value="val => toggleUserStatus(user, val)" />
        </template>
        <template #value>
          <span class="gold">{{ user.gold }} 金币</span>
        </template>
      </van-cell>
    </van-list>
  </div>
</template>

<script setup>
import { ref } from 'vue';
import { getUsers, updateUser } from '../api/admin';
import { showToast } from 'vant';

const searchQuery = ref('');
const loading = ref(false);
const finished = ref(false);
const userList = ref([]);
const page = ref(1);

const onLoad = async () => {
  const res = await getUsers({ page: page.value, limit: 20, q: searchQuery.value });
  if (res.success) {
    userList.value.push(...res.data.users);
    page.value++;
    if (userList.value.length >= res.data.total) {
      finished.value = true;
    }
  } else {
    finished.value = true;
  }
  loading.value = false;
};

const onSearch = () => {
  userList.value = [];
  page.value = 1;
  finished.value = false;
  onLoad();
};

const toggleUserStatus = async (user, active) => {
  const newStatus = active ? 'active' : 'banned';
  const res = await updateUser(user._id, { status: newStatus });
  if (res.success) {
    user.status = newStatus;
    showToast(active ? '已启用' : '已禁用');
  }
};
</script>

<style scoped>
.gold { color: #ff976a; font-weight: bold; }
</style>
