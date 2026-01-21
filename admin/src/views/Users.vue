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
          <div class="action-group">
            <van-button size="mini" type="primary" plain @click="handleRecharge(user)">充值</van-button>
            <van-switch :model-value="user.status === 'active'" size="20px" @update:model-value="val => toggleUserStatus(user, val)" />
          </div>
        </template>
        <template #value>
          <span class="gold">{{ user.gold?.toLocaleString() }} 金币</span>
        </template>
      </van-cell>
    </van-list>

    <van-dialog v-model:show="showRecharge" title="用户充值" show-cancel-button @confirm="confirmRecharge">
      <div class="p-20">
        <div class="m-b-10">用户: {{ selectedUser?.username }}</div>
        <van-field v-model="rechargeAmount" type="number" label="充值金额" placeholder="请输入充值数额" />
        <van-field v-model="rechargeReason" label="备注" placeholder="充值原因" />
      </div>
    </van-dialog>
  </div>
</template>

<script setup>
import { ref } from 'vue';
import { getUsers, updateUserStatus, rechargeUser } from '../api/admin';
import { showToast } from 'vant';

const searchQuery = ref('');
const loading = ref(false);
const finished = ref(false);
const userList = ref([]);
const page = ref(1);

const showRecharge = ref(false);
const selectedUser = ref(null);
const rechargeAmount = ref(1000);
const rechargeReason = ref('管理员充值');

const onLoad = async () => {
  const res = await getUsers({ page: page.value, limit: 20, search: searchQuery.value });
  if (res.success) {
    userList.value.push(...res.data.users);
    page.value++;
    if (userList.value.length >= res.data.pagination.total) {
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
  const res = await updateUserStatus(user._id, newStatus);
  if (res.success) {
    user.status = newStatus;
    showToast(active ? '已启用' : '已禁用');
  }
};

const handleRecharge = (user) => {
  selectedUser.value = user;
  showRecharge.value = true;
};

const confirmRecharge = async () => {
  if (!selectedUser.value || !rechargeAmount.value) return;
  
  const res = await rechargeUser(selectedUser.value._id, {
    amount: parseInt(rechargeAmount.value),
    reason: rechargeReason.value
  });
  
  if (res.success) {
    showToast('充值成功');
    selectedUser.value.gold = res.data.gold;
    showRecharge.value = false;
  }
};
</script>

<style scoped>
.gold { color: #ff976a; font-weight: bold; }
.action-group { display: flex; align-items: center; gap: 8px; }
.m-b-10 { margin-bottom: 10px; }
</style>
