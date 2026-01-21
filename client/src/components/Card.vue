<template>
  <div class="card" :class="[suit, { hidden: !show }]">
    <div v-if="show" class="card-content">
      <div class="card-rank">{{ rank }}</div>
      <div class="card-suit">{{ suitIcon }}</div>
    </div>
    <div v-else class="card-back"></div>
  </div>
</template>

<script setup>
import { computed } from 'vue';

const props = defineProps({
  suit: String, // hearts, diamonds, clubs, spades
  rank: String, // 2, 3, ..., 10, J, Q, K, A
  show: {
    type: Boolean,
    default: true
  }
});

const suitIcon = computed(() => {
  switch (props.suit) {
    case 'hearts': return '♥️';
    case 'diamonds': return '♦️';
    case 'clubs': return '♣️';
    case 'spades': return '♠️';
    default: return '';
  }
});
</script>

<style lang="scss" scoped>
.card {
  width: 50px;
  height: 70px;
  background: white;
  border-radius: 4px;
  border: 1px solid #ccc;
  display: flex;
  flex-direction: column;
  justify-content: space-between;
  padding: 4px;
  box-sizing: border-box;
  position: relative;
  user-select: none;

  &.hearts, &.diamonds {
    color: red;
  }
  &.clubs, &.spades {
    color: black;
  }

  &.hidden {
    background: #1989fa;
  }

  .card-content {
    height: 100%;
    display: flex;
    flex-direction: column;
    justify-content: space-between;
  }

  .card-rank {
    font-size: 16px;
    font-weight: bold;
    line-height: 1;
  }

  .card-suit {
    font-size: 20px;
    align-self: flex-end;
    line-height: 1;
  }

  .card-back {
    width: 100%;
    height: 100%;
    background-image: repeating-linear-gradient(45deg, #1989fa, #1989fa 5px, #0570db 5px, #0570db 10px);
    border-radius: 2px;
  }
}
</style>
