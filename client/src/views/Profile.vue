<template>
  <div class="profile-page page-container">
    <div class="profile-bg"></div>
    <van-nav-bar title="个人中心" left-arrow @click-left="router.back()" class="glass-header" />

    <div class="user-card glass m-16">
      <div class="avatar-section">
        <van-uploader :after-read="afterRead">
          <div class="avatar-wrapper">
            <van-image round width="88" height="88" :src="userStore.user?.avatar || 'https://fastly.jsdelivr.net/npm/@vant/assets/cat.jpeg'" />
            <div class="edit-hint"><van-icon name="photograph" /></div>
          </div>
        </van-uploader>
        <div class="username-display">
          <h3>{{ userStore.user?.username }}</h3>
          <van-tag round type="primary" size="small">LV.{{ userStore.user?.level || 1 }}</van-tag>
        </div>
      </div>
      
      <div class="user-stats">
        <div class="stat-item">
          <div class="value">{{ userStore.user?.gold?.toLocaleString() }}</div>
          <div class="label">账户余额</div>
        </div>
        <div class="stat-line"></div>
        <div class="stat-item">
          <div class="value">{{ userStore.user?.vipLevel || 0 }}</div>
          <div class="label">VIP等级</div>
        </div>
      </div>
    </div>

    <van-cell-group inset class="menu-list glass">
      <van-cell title="我的战绩" is-link to="/history" icon="chart-trending-o" />
      <van-cell title="修改昵称" is-link @click="showUpdateName = true" icon="edit" />
      <van-cell title="安全设置" is-link icon="shield-check-o" />
      <van-cell title="联系客服" is-link icon="chat-o" />
      <van-cell title="关于平台" is-link icon="info-o" />
    </van-cell-group>

    <div class="logout-btn-wrapper">
      <van-button block round plain type="danger" @click="handleLogout">
        退出登录
      </van-button>
    </div>

    <van-dialog v-model:show="showUpdateName" title="修改昵称" show-cancel-button @confirm="handleUpdateName" class="modern-dialog">
      <div class="p-24">
        <van-field v-model="newNickname" placeholder="请输入新昵称" maxlength="12" show-word-limit border />
      </div>
    </van-dialog>
  </div>
</template>

<script setup>
import { ref } from 'vue';
import { useRouter } from 'vue-router';
import { useUserStore } from '../store/user';
import { showToast, showLoadingToast, closeToast } from 'vant';

const router = useRouter();
const userStore = useUserStore();

const showUpdateName = ref(false);
const newNickname = ref('');

const handleLogout = () => {
  userStore.logout();
  showToast('已退出登录');
  router.push('/login');
};

const handleUpdateName = async () => {
  if (!newNickname.value.trim()) return;
  showLoadingToast('修改中...');
  // Mock API call
  setTimeout(() => {
    userStore.user.nickname = newNickname.value;
    closeToast();
    showToast('修改成功');
  }, 500);
};

const afterRead = (file) => {
  showLoadingToast('上传中...');
  setTimeout(() => {
    closeToast();
    showToast('头像更新成功');
  }, 1000);
};
</script>

<style lang="scss" scoped>
.profile-page {
  background-color: #f7f8fa;
  position: relative;
}

.profile-bg {
  position: absolute;
  top: 0;
  left: 0;
  right: 0;
  height: 200px;
  background: linear-gradient(135deg, #07c160 0%, #1989fa 100%);
  border-bottom-left-radius: 40px;
  border-bottom-right-radius: 40px;
}

.glass-header {
  background: transparent !important;
  :deep(.van-nav-bar__title) { color: #fff; }
  :deep(.van-icon) { color: #fff; }
}

.user-card {
  margin-top: 20px;
  padding: 24px;
  border-radius: 20px;
  display: flex;
  flex-direction: column;
  gap: 20px;
  box-shadow: 0 10px 25px rgba(0,0,0,0.05);

  .avatar-section {
    display: flex;
    align-items: center;
    gap: 16px;

    .avatar-wrapper {
      position: relative;
      .edit-hint {
        position: absolute;
        bottom: 0;
        right: 0;
        background: #07c160;
        color: white;
        width: 24px;
        height: 24px;
        border-radius: 50%;
        display: flex;
        align-items: center;
        justify-content: center;
        border: 2px solid #fff;
        font-size: 12px;
      }
    }

    .username-display {
      h3 { margin: 0 0 4px 0; font-size: 20px; color: #fff; }
    }
  }
}

.m-16 { margin: 16px; }

.user-stats {
  display: flex;
  justify-content: space-around;
  align-items: center;
  background: rgba(255, 255, 255, 0.1);
  padding: 16px;
  border-radius: 12px;
  
  .stat-item {
    text-align: center;
    .value { font-size: 18px; font-weight: bold; color: #fff; }
    .label { font-size: 11px; color: rgba(255, 255, 255, 0.8); margin-top: 2px; }
  }
  
  .stat-line {
    width: 1px;
    height: 30px;
    background: rgba(255, 255, 255, 0.2);
  }
}

.menu-list {
  margin-top: 8px;
  border-radius: 20px;
  overflow: hidden;
  :deep(.van-cell) {
    padding: 16px;
    background: transparent;
  }
}

.logout-btn-wrapper {
  margin: 40px 16px;
}

.modern-dialog {
  border-radius: 16px;
  .p-24 { padding: 24px; }
}
</style>
