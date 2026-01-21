<template>
  <div class="seat" :class="{ active: isActive }">
    <div v-if="player" class="player-info">
      <van-image round width="40" height="40" :src="player.avatar" />
      <div class="name">{{ player.username }}</div>
      <div class="chips">{{ player.chips }}</div>
      <div v-if="player.status === 'ready'" class="status-ready">已准备</div>
      
      <div class="player-cards" v-if="player.cards">
        <Card v-for="(card, i) in player.cards" :key="i" :suit="card.suit" :rank="card.rank" :show="card.show" />
      </div>
      <div v-if="isActive" class="countdown">{{ countdown }}</div>
    </div>
    <div v-else class="empty-seat" @click="$emit('sit-down')">
      <van-icon name="plus" />
    </div>
  </div>
</template>

<script setup>
import Card from '../Card.vue';

defineProps({
  player: Object,
  isActive: Boolean,
  countdown: Number
});

defineEmits(['sit-down']);
</script>

<style lang="scss" scoped>
.seat {
  position: relative;
  width: 80px;
  height: 80px;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;

  &.active {
    .player-info {
      border: 2px solid #ff976a;
      border-radius: 8px;
      padding: 4px;
    }
  }
}

.player-info {
  text-align: center;
  position: relative;
  .name { font-size: 12px; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; max-width: 60px; }
  .chips { font-size: 10px; color: #ff976a; }
  .status-ready { font-size: 10px; color: #07c160; }
}

.empty-seat {
  width: 40px;
  height: 40px;
  border: 1px dashed rgba(255, 255, 255, 0.5);
  border-radius: 50%;
  display: flex;
  align-items: center;
  justify-content: center;
  color: rgba(255, 255, 255, 0.5);
}

.player-cards {
  position: absolute;
  bottom: -20px;
  left: 50%;
  transform: translateX(-50%);
  display: flex;
  gap: 2px;
  z-index: 10;
}

.countdown {
  position: absolute;
  top: -15px;
  right: -15px;
  background: #ee0a24;
  color: white;
  border-radius: 50%;
  width: 20px;
  height: 20px;
  font-size: 12px;
  display: flex;
  align-items: center;
  justify-content: center;
}
</style>
