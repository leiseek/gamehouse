<template>
  <div class="login-page flex-center">
    <div class="login-card">
      <h2>管理员登录</h2>
      <van-form @submit="onSubmit">
        <van-field v-model="username" label="用户名" placeholder="请输入管理员账号" :rules="[{ required: true }]" />
        <van-field v-model="password" type="password" label="密码" placeholder="请输入密码" :rules="[{ required: true }]" />
        <div style="margin: 16px;">
          <van-button round block type="primary" native-type="submit">登录</van-button>
        </div>
      </van-form>
    </div>
  </div>
</template>

<script setup>
import { ref } from 'vue';
import { useRouter } from 'vue-router';
import { showToast } from 'vant';

const router = useRouter();
const username = ref('');
const password = ref('');

const onSubmit = () => {
  // Simple mock login for now
  if (username.value === 'admin' && password.value === 'admin123') {
    localStorage.setItem('admin_token', 'mock_token');
    router.push('/dashboard');
  } else {
    showToast('账号或密码错误');
  }
};
</script>

<style lang="scss" scoped>
.login-page {
  height: 100vh;
  background: #f0f2f5;
}
.login-card {
  width: 90%;
  max-width: 400px;
  background: white;
  padding: 30px;
  border-radius: 8px;
  h2 { text-align: center; margin-bottom: 24px; }
}
.flex-center {
  display: flex;
  justify-content: center;
  align-items: center;
}
</style>
