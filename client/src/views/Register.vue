<template>
  <div class="register-page page-container flex-center">
    <div class="register-card">
      <h1 class="title">加入我们</h1>
      <van-form @submit="onSubmit">
        <van-cell-group inset>
          <van-field
            v-model="username"
            name="用户名"
            label="用户名"
            placeholder="3-20个字符"
            :rules="[{ required: true, message: '请填写用户名' }]"
          />
          <van-field
            v-model="email"
            name="邮箱"
            label="邮箱"
            placeholder="邮箱地址"
            :rules="[{ required: true, message: '请填写邮箱' }, { type: 'email', message: '请输入正确的邮箱格式' }]"
          />
          <van-field
            v-model="password"
            type="password"
            name="密码"
            label="密码"
            placeholder="至少8位"
            :rules="[{ required: true, message: '请填写密码' }, { min: 8, message: '密码至少8位' }]"
          />
        </van-cell-group>
        <div style="margin: 16px;">
          <van-button round block type="primary" native-type="submit" :loading="loading">
            注册
          </van-button>
        </div>
      </van-form>
      <div class="footer-links">
        <router-link to="/login">已有账号？返回登录</router-link>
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
const email = ref('');
const password = ref('');
const loading = ref(false);

const onSubmit = async () => {
  loading.value = true;
  const res = await userStore.register(username.value, email.value, password.value);
  loading.value = false;
  
  if (res.success) {
    showToast('注册成功');
    router.push('/lobby');
  } else {
    showToast(res.message);
  }
};
</script>

<style lang="scss" scoped>
.register-page {
  background: linear-gradient(135deg, #07c160 0%, #06ae56 100%);
}

.register-card {
  width: 90%;
  max-width: 400px;
  background: white;
  border-radius: 12px;
  padding: 24px;
  box-shadow: 0 4px 12px rgba(0, 0, 0, 0.15);

  .title {
    text-align: center;
    color: #07c160;
    margin-bottom: 32px;
    font-size: 24px;
  }
}

.footer-links {
  text-align: center;
  margin-top: 16px;
  font-size: 14px;
  a {
    color: #07c160;
  }
}
</style>
