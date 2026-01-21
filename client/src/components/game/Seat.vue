<template>
  <div class="seat" :class="{ 'is-active': isActive }">
    <div class="seat-inner">
      <div v-if="player" class="player-container">
        <div class="avatar-wrapper">
          <van-image round width="48" height="48" :src="player.avatar || 'https://fastly.jsdelivr.net/npm/@vant/assets/cat.jpeg'" class="avatar" />
          <div v-if="isActive" class="timer-ring">
            <svg viewBox="0 0 52 52">
              <circle cx="26" cy="26" r="24" fill="none" stroke="rgba(7, 193, 96, 0.3)" stroke-width="3" />
              <circle cx="26" cy="26" r="24" fill="none" stroke="#07c160" stroke-width="3" 
                stroke-dasharray="150.8" :stroke-dashoffset="150.8 * (1 - countdown / 30)"
                transform="rotate(-90 26 26)" />
            </svg>
          </div>
          <div v-if="isActive" class="countdown-text">{{ countdown }}</div>
        </div>
        
        <div class="player-meta glass">
          <div class="username">{{ player.username }}</div>
          <div class="chips">{{ player.chips?.toLocaleString() }}</div>
        </div>

        <div v-if="player.status === 'ready' && !isActive" class="ready-badge">已就绪</div>
        
        <!-- Private Cards -->
        <transition-group name="card-deal">
          <div class="player-cards" v-if="player.cards && player.cards.length > 0">
            <Card v-for="(card, i) in player.cards" :key="`${card.suit}-${card.rank}-${i}`" :suit="card.suit" :rank="card.rank" :show="card.show" />
          </div>
        </transition-group>
      </div>

      <div v-else class="empty-seat glass" @click="$emit('sit-down')">
        <van-icon name="plus" size="24" color="rgba(255,255,255,0.4)" />
      </div>
    </div>
  </div>
</template>

<script setup>
import Card from '../Card.vue';

defineProps({
  player: Object,
  isActive: Boolean,
  countdown: { type: Number, default: 0 }
});

defineEmits(['sit-down']);
</script>

<style lang="scss" scoped>
.seat {
  width: 90px;
  height: 120px;
  position: absolute;
  transition: all 0.3s cubic-bezier(0.4, 0, 0.2, 1);
}

.seat-inner {
  width: 100%;
  height: 100%;
  display: flex;
  flex-direction: column;
  align-items: center;
}

.player-container {
  display: flex;
  flex-direction: column;
  align-items: center;
  position: relative;
}

.avatar-wrapper {
  position: relative;
  width: 52px;
  height: 52px;
  display: flex;
  align-items: center;
  justify-content: center;
  
  .avatar {
    border: 2px solid rgba(255,255,255,0.2);
    box-shadow: 0 4px 10px rgba(0,0,0,0.3);
  }

  .timer-ring {
    position: absolute;
    top: -2px;
    left: -2px;
    width: 56px;
    height: 56px;
    svg { width: 100%; height: 100%; }
  }

  .countdown-text {
    position: absolute;
    bottom: -8px;
    background: #ee0a24;
    color: white;
    font-size: 10px;
    font-weight: bold;
    padding: 1px 5px;
    border-radius: 10px;
    z-index: 10;
  }
}

.player-meta {
  margin-top: 8px;
  padding: 2px 8px;
  border-radius: 10px;
  text-align: center;
  width: 80px;
  .username { font-size: 11px; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; color: #fff; }
  .chips { font-size: 10px; color: #ff976a; font-weight: bold; }
}

.ready-badge {
  position: absolute;
  top: -15px;
  background: #07c160;
  color: white;
  font-size: 10px;
  padding: 1px 6px;
  border-radius: 8px;
  letter-spacing: 1px;
}

.empty-seat {
  width: 52px;
  height: 52px;
  border-radius: 50%;
  display: flex;
  align-items: center;
  justify-content: center;
  cursor: pointer;
  border: 1px dashed rgba(255,255,255,0.2);
  &:active { background: rgba(255,255,255,0.1); }
}

.player-cards {
  position: absolute;
  bottom: -40px;
  left: 50%;
  transform: translateX(-50%);
  display: flex;
  gap: -30px; // Hand effect
  z-index: 20;
  :deep(.card) {
    transform: scale(0.7);
    box-shadow: 2px 2px 10px rgba(0,0,0,0.5);
  }
}

.card-deal-enter-active {
  transition: all 0.4s ease-out;
}
.card-deal-enter-from {
  opacity: 0;
  transform: translate(-50%, -100px) scale(0.1);
}

.is-active {
  .avatar-wrapper .avatar { border-color: #07c160; }
  .player-meta { background: rgba(7, 193, 96, 0.2); border-color: rgba(7, 193, 96, 0.4); }
}
</style>
