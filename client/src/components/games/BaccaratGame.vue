<template>
  <div class="baccarat-table">
    <div class="felt">
      <div class="dealer-side">
        <div class="label">庄 (BANKER)</div>
        <div class="cards">
          <Card v-for="(card, i) in bankerCards" :key="i" :suit="card.suit" :rank="card.rank" />
        </div>
        <div class="score" v-if="bankerScore >= 0">{{ bankerScore }}</div>
      </div>
      
      <div class="player-side">
        <div class="label">闲 (PLAYER)</div>
        <div class="cards">
          <Card v-for="(card, i) in playerCards" :key="i" :suit="card.suit" :rank="card.rank" />
        </div>
        <div class="score" v-if="playerScore >= 0">{{ playerScore }}</div>
      </div>
    </div>
    
    <div class="betting-areas">
      <div class="bet-box player" :class="{ active: myBet === 'player' }" @click="$emit('bet', 'player')">闲</div>
      <div class="bet-box tie" :class="{ active: myBet === 'tie' }" @click="$emit('bet', 'tie')">和</div>
      <div class="bet-box banker" :class="{ active: myBet === 'banker' }" @click="$emit('bet', 'banker')">庄</div>
    </div>
  </div>
</template>

<script setup>
import Card from '../Card.vue';

defineProps({
  bankerCards: Array,
  playerCards: Array,
  bankerScore: Number,
  playerScore: Number,
  myBet: String
});

defineEmits(['bet']);
</script>

<style lang="scss" scoped>
.baccarat-table {
  width: 100%;
  height: 100%;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
}

.felt {
  display: flex;
  gap: 60px;
  background: rgba(0,0,0,0.2);
  padding: 20px 40px;
  border-radius: 40px;
}

.dealer-side, .player-side {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 8px;
  .label { font-size: 12px; color: rgba(255,255,255,0.6); }
  .cards { display: flex; gap: 4px; }
  .score { font-size: 24px; font-weight: bold; color: #ff976a; }
}

.betting-areas {
  margin-top: 30px;
  display: flex;
  gap: 20px;
  .bet-box {
    width: 60px;
    height: 60px;
    border: 2px solid rgba(255,255,255,0.3);
    border-radius: 10px;
    display: flex;
    align-items: center;
    justify-content: center;
    font-weight: bold;
    cursor: pointer;
    &.active {
      background: #07c160;
      border-color: #07c160;
      color: white;
    }
  }
}
</style>
