<template>
  <div class="profile-page page-container">
    <van-nav-bar title="个人中心" left-arrow @click-left="router.back()" />

    <div class="user-header">
      <van-uploader :after-read="afterRead">
        <van-image round width="80" height="80" :src="userStore.user?.avatar || 'https://fastly.jsdelivr.net/npm/@vant/assets/cat.jpeg'" />
      </van-uploader>
      <div class="username">{{ userStore.user?.username }}</div>
      <div class="user-stats">
        <div class="stat-item">
          <div class="value">{{ userStore.user?.gold }}</div>
          <div class="label">金币</div>
        </div>
        <div class="stat-item">
          <div class="value">{{ userStore.user?.level }}</div>
          <div class="label">等级</div>
        </div>
        <div class="stat-item">
          <div class="value">{{ userStore.user?.vipLevel }}</div>
          <div class="label">VIP</div>
        </div>
      </div>
    </div>

    <van-cell-group inset style="margin-top: 20px;">
      <van-cell title="战绩查询" is-link to="/history" icon="clock-o" />
      <van-cell title="修改昵称" is-link @click="showUpdateName = true" icon="edit" />
      <van-cell title="实名认证" is-link icon="idcard" />
      <van-cell title="联系客服" is-link icon="service-o" />
    </van-cell-group>

    <div style="margin: 32px 16px;">
      <van-button block round type="danger" @click="handleLogout">退出登录</van-button>
    </div>

    <van-dialog v-model:show="showUpdateName" title="修改昵称" show-cancel-button @confirm="handleUpdateName">
      <div class="p-20">
        <van-field v-model="newNickname" placeholder="输入新昵称" />
      </div>
    </van-dialog>
  </div>
</template>

<script setup>
import { ref } from 'vue';
import { useRouter } from 'vue-router';
import { useUserStore } from '../store/user';
import { showToast } from 'vant';

const router = useRouter();
const userStore = useUserStore();

const showUpdateName = ref(false);
const newNickname = ref('');

const handleLogout = () => {
  userStore.logout();
  router.push('/login');
};

const handleUpdateName = async () => {
  // Implement update profile API call here
  showToast('更新成功');
};

const afterRead = (file) => {
  // Implement avatar upload here
  console.log(file);
};
</script>

<style lang="scss" scoped>
.user-header {
  background: white;
  padding: 30px 0;
  display: flex;
  flex-direction: column;
  align-items: center;

  .username {
    margin-top: 12px;
    font-size: 18px;
    font-weight: bold;
  }

  .user-stats {
    display: flex;
    justify-content: space-around;
    width: 100%;
    margin-top: 20px;

    .stat-item {
      text-align: center;
      .value {
        font-size: 18px;
        font-weight: bold;
        color: #1989fa;
      }
      .label {
        font-size: 12px;
        color: #969799;
      }
    }
  }
}
</style>
