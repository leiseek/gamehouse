<template>
  <div class="poker-game">
    <!-- Poker specific UI: Chips on table, Pot, etc. -->
    <div class="pot">Pot: {{ pot }}</div>
    <div class="community-cards">
      <Card v-for="(card, i) in communityCards" :key="i" :suit="card.suit" :rank="card.rank" />
    </div>
  </div>
</template>

<script setup>
import Card from '../Card.vue';

const props = defineProps({
  pot: Number,
  communityCards: Array
});
</script>

<style scoped>
.poker-game {
  display: flex;
  flex-direction: column;
  align-items: center;
}
.pot { margin-bottom: 20px; font-weight: bold; }
.community-cards { display: flex; gap: 5px; }
</style>
