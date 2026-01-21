<template>
  <div class="zhajinhua-table">
    <div class="felt">
      <div class="pot-area" v-if="pot > 0">
        <div class="pot-label">当前奖池</div>
        <div class="pot-value">🪙 {{ pot.toLocaleString() }}</div>
      </div>
      
      <div class="game-info">
        <div class="round-badge">第 {{ round }} 轮</div>
      </div>
    </div>
  </div>
</template>

<script setup>
defineProps({
  pot: Number,
  round: { type: Number, default: 1 }
});
</script>

<style lang="scss" scoped>
.zhajinhua-table {
  width: 100%;
  height: 100%;
  display: flex;
  align-items: center;
  justify-content: center;
}

.felt {
  width: 200px;
  height: 200px;
  background: rgba(0,0,0,0.2);
  border-radius: 50%;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  border: 4px solid rgba(255,255,255,0.1);
  box-shadow: inset 0 0 20px rgba(0,0,0,0.5);
}

.pot-area {
  text-align: center;
  .pot-label { font-size: 12px; color: rgba(255,255,255,0.6); }
  .pot-value { font-size: 18px; font-weight: bold; color: #ff976a; margin-top: 4px; }
}

.game-info {
  margin-top: 12px;
  .round-badge {
    background: rgba(25, 137, 250, 0.3);
    padding: 2px 8px;
    border-radius: 10px;
    font-size: 10px;
  }
}
</style>
