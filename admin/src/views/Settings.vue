<template>
  <div class="settings-page p-20">
    <van-cell-group title="系统参数" inset>
      <van-field label="开启注册">
        <template #input>
          <van-switch v-model="settings.allowRegistration" />
        </template>
      </van-field>
      <van-field label="开启AI">
        <template #input>
          <van-switch v-model="settings.enableAI" />
        </template>
      </van-field>
      <van-field v-model="settings.minBuyIn" label="最小买入" type="number" />
      <van-field v-model="settings.maxBuyIn" label="最大买入" type="number" />
    </van-cell-group>

    <van-cell-group title="维护模式" inset style="margin-top: 20px;">
      <van-field label="全站维护">
        <template #input>
          <van-switch v-model="settings.maintenanceMode" />
        </template>
      </van-field>
    </van-cell-group>

    <div style="margin: 32px 16px;">
      <van-button round block type="primary" @click="handleSave">保存配置</van-button>
    </div>
  </div>
</template>

<script setup>
import { ref } from 'vue';
import { showToast } from 'vant';

const settings = ref({
  allowRegistration: true,
  enableAI: true,
  minBuyIn: 100,
  maxBuyIn: 100000,
  maintenanceMode: false
});

const handleSave = () => {
  // Mock save API
  showToast('保存成功');
};
</script>

<style scoped>
.settings-page {
  background: #f7f8fa;
  min-height: 100%;
}
</style>
