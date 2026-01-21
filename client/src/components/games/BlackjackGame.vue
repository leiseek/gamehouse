<template>
  <div class="blackjack-table">
    <div class="dealer-area">
      <div class="label">庄家 (DEALER)</div>
      <div class="cards">
        <Card v-for="(card, i) in dealerCards" :key="i" :suit="card.suit" :rank="card.rank" :show="card.show" />
      </div>
      <div class="score" v-if="dealerScore > 0">{{ dealerScore }}</div>
    </div>
    
    <div class="pot-area" v-if="pot > 0">
      奖池: {{ pot }}
    </div>
  </div>
</template>

<script setup>
import Card from '../Card.vue';

defineProps({
  dealerCards: Array,
  dealerScore: Number,
  pot: Number
});
</script>

<style lang="scss" scoped>
.blackjack-table {
  width: 100%;
  height: 100%;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: flex-start;
  padding-top: 40px;
}

.dealer-area {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 10px;
  .label { font-size: 14px; font-weight: bold; color: rgba(255,255,255,0.7); letter-spacing: 2px; }
  .cards { display: flex; gap: 8px; }
  .score { 
    background: rgba(0,0,0,0.5); 
    padding: 2px 8px; 
    border-radius: 10px; 
    font-size: 14px;
  }
}

.pot-area {
  margin-top: 40px;
  font-weight: bold;
}
</style>
