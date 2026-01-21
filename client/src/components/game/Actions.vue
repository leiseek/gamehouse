<template>
  <div class="actions">
    <template v-if="gameType === 'poker' || gameType === 'zhajinhua'">
      <van-button size="small" type="danger" @click="$emit('action', 'fold')">弃牌</van-button>
      <van-button size="small" type="warning" @click="$emit('action', 'check')">过牌/跟注</van-button>
      <van-button size="small" type="primary" @click="$emit('show-raise')">加注</van-button>
    </template>
    <template v-else-if="gameType === 'blackjack'">
      <van-button size="small" type="primary" @click="$emit('action', 'hit')">要牌</van-button>
      <van-button size="small" type="warning" @click="$emit('action', 'stand')">停牌</van-button>
      <van-button size="small" type="danger" @click="$emit('action', 'double')">加倍</van-button>
    </template>
    <template v-else-if="gameType === 'doudizhu'">
      <!-- Doudizhu actions -->
      <van-button size="small" type="primary" @click="$emit('action', 'play')">出牌</van-button>
      <van-button size="small" type="warning" @click="$emit('action', 'pass')">不出</van-button>
    </template>
  </div>
</template>

<script setup>
defineProps({
  gameType: String
});

defineEmits(['action', 'show-raise']);
</script>

<style lang="scss" scoped>
.actions {
  display: flex;
  gap: 10px;
}
</style>
