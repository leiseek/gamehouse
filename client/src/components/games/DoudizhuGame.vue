<template>
  <div class="doudizhu-table">
    <div class="dizhu-cards">
      <Card v-for="(card, i) in dizhuCards" :key="i" :suit="card.suit" :rank="card.rank" :show="showDizhuCards" class="mini-card" />
    </div>
    
    <div class="multiplier" v-if="multiplier > 1">
      倍数: {{ multiplier }}
    </div>

    <div class="last-move-area">
      <div v-if="lastMove && lastMove.cards && lastMove.cards.length > 0" class="last-move">
        <Card v-for="(card, i) in lastMove.cards" :key="i" :suit="card.suit" :rank="card.rank" />
      </div>
    </div>
  </div>
</template>

<script setup>
import Card from '../Card.vue';

defineProps({
  dizhuCards: Array,
  showDizhuCards: Boolean,
  multiplier: Number,
  lastMove: Object
});
</script>

<style lang="scss" scoped>
.doudizhu-table {
  width: 100%;
  height: 100%;
  display: flex;
  flex-direction: column;
  align-items: center;
  padding-top: 20px;
}

.dizhu-cards {
  display: flex;
  gap: 4px;
  background: rgba(0,0,0,0.3);
  padding: 8px;
  border-radius: 8px;
  .mini-card { transform: scale(0.8); }
}

.multiplier {
  margin-top: 10px;
  background: #ff976a;
  color: white;
  padding: 2px 8px;
  border-radius: 4px;
  font-weight: bold;
}

.last-move-area {
  margin-top: 40px;
  min-height: 80px;
  display: flex;
  justify-content: center;
  .last-move { display: flex; gap: -20px; } // Overlapping cards
}
</style>
