<template>
  <div class="login-page page-container flex-center">
    <div class="login-card">
      <h1 class="title">H5游戏大厅</h1>
      <van-form @submit="onSubmit">
        <van-cell-group inset>
          <van-field
            v-model="username"
            name="用户名"
            label="用户名"
            placeholder="用户名"
            :rules="[{ required: true, message: '请填写用户名' }]"
          />
          <van-field
            v-model="password"
            type="password"
            name="密码"
            label="密码"
            placeholder="密码"
            :rules="[{ required: true, message: '请填写密码' }]"
          />
        </van-cell-group>
        <div style="margin: 16px;">
          <van-button round block type="primary" native-type="submit" :loading="loading">
            登录
          </van-button>
        </div>
      </van-form>
      <div class="footer-links">
        <router-link to="/register">没有账号？立即注册</router-link>
      </div>
    </div>
  </div>
</template>

<script setup>
import { ref } from 'vue';
import { useRouter } from 'vue-router';
import { useUserStore } from '../store/user';
import { showToast } from 'vant';

const router = useRouter();
const userStore = useUserStore();

const username = ref('');
const password = ref('');
const loading = ref(false);

const onSubmit = async () => {
  loading.value = true;
  const res = await userStore.login(username.value, password.value);
  loading.value = false;
  
  if (res.success) {
    showToast('登录成功');
    router.push('/lobby');
  } else {
    showToast(res.message);
  }
};
</script>

<style lang="scss" scoped>
.login-page {
  background: linear-gradient(135deg, #1989fa 0%, #0570db 100%);
}

.login-card {
  width: 90%;
  max-width: 400px;
  background: white;
  border-radius: 12px;
  padding: 24px;
  box-shadow: 0 4px 12px rgba(0, 0, 0, 0.15);

  .title {
    text-align: center;
    color: #1989fa;
    margin-bottom: 32px;
    font-size: 24px;
  }
}

.footer-links {
  text-align: center;
  margin-top: 16px;
  font-size: 14px;
  a {
    color: #1989fa;
  }
}
</style>
