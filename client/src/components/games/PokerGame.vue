<template>
  <div class="poker-table">
    <div class="table-felt">
      <div class="pot-area" v-if="pot > 0">
        <div class="pot-chips">🪙</div>
        <div class="pot-value">奖池: {{ pot.toLocaleString() }}</div>
      </div>
      
      <div class="community-cards">
        <transition-group name="card-pop">
          <Card 
            v-for="(card, i) in communityCards" 
            :key="`${card.suit}-${card.rank}-${i}`" 
            :suit="card.suit" 
            :rank="card.rank" 
            class="community-card"
          />
        </transition-group>
        <div v-for="i in (5 - communityCards.length)" :key="`placeholder-${i}`" class="card-placeholder"></div>
      </div>
    </div>
  </div>
</template>

<script setup>
import Card from '../Card.vue';

defineProps({
  pot: Number,
  communityCards: Array
});
</script>

<style lang="scss" scoped>
.poker-table {
  width: 100%;
  height: 100%;
  display: flex;
  align-items: center;
  justify-content: center;
}

.table-felt {
  width: 80%;
  height: 60%;
  background: radial-gradient(circle, #2e7d32 0%, #1b5e20 100%);
  border: 8px solid #3e2723;
  border-radius: 100px;
  position: relative;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  box-shadow: inset 0 0 50px rgba(0,0,0,0.5);
}

.pot-area {
  position: absolute;
  top: 20%;
  display: flex;
  flex-direction: column;
  align-items: center;
  .pot-chips { font-size: 24px; }
  .pot-value { font-size: 14px; font-weight: bold; text-shadow: 1px 1px 2px rgba(0,0,0,0.8); }
}

.community-cards {
  display: flex;
  gap: 8px;
  .community-card {
    box-shadow: 0 4px 8px rgba(0,0,0,0.3);
  }
}

.card-placeholder {
  width: 50px;
  height: 70px;
  border: 1px dashed rgba(255,255,255,0.2);
  border-radius: 4px;
}

.card-pop-enter-active {
  transition: all 0.5s cubic-bezier(0.175, 0.885, 0.32, 1.275);
}
.card-pop-enter-from {
  opacity: 0;
  transform: translateY(-20px) rotate(-10deg);
}
</style>
