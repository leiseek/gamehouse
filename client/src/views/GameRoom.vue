<template>
  <div class="game-room page-container">
    <van-nav-bar :title="gameTitle" left-arrow @click-left="confirmExit" class="glass-header">
      <template #right>
        <van-icon name="info-o" size="20" @click="showInfo = true" />
      </template>
    </van-nav-bar>

    <div class="game-board">
      <div v-if="loading" class="loading-overlay flex-center">
        <van-loading size="44px" vertical color="#fff">进入对局中...</van-loading>
      </div>

      <template v-else>
        <!-- Seats Layer -->
        <div class="seats-layer">
          <Seat 
            v-for="seat in seats" 
            :key="seat.index" 
            :player="seat.player"
            :isActive="activePlayerId === seat.player?.userId"
            :countdown="countdown"
            :class="[`seat-${seat.index}`, `layout-${gameType}`]"
            @sit-down="handleSitDown(seat.index)"
          />
        </div>

        <!-- Center Game Area -->
        <div class="center-area">
          <PokerGame v-if="gameType === 'poker'" :pot="pot" :communityCards="communityCards" />
          <ZhajinhuaGame v-else-if="gameType === 'zhajinhua'" :pot="pot" :round="roundNumber" />
          <BlackjackGame v-else-if="gameType === 'blackjack'" :dealerCards="dealerCards" :dealerScore="dealerScore" :pot="pot" />
          <DoudizhuGame v-else-if="gameType === 'doudizhu' || gameType === 'guandan'" :dizhuCards="extraCards" :showDizhuCards="true" :multiplier="multiplier" :lastMove="lastMove" />
          <BaccaratGame v-else-if="gameType === 'baccarat'" 
            :bankerCards="dealerCards" 
            :playerCards="playerCards" 
            :bankerScore="dealerScore" 
            :playerScore="playerScore" 
            :myBet="myBet"
            @bet="type => handleAction('bet', { type, amount: 100 })" />
          <div v-else class="generic-center">
            <div v-if="pot > 0" class="pot-display animate-pulse">奖池: {{ pot.toLocaleString() }}</div>
            <div v-if="gameStatus === 'waiting'" class="waiting-hint">等待玩家准备...</div>
          </div>
        </div>

        <!-- My Actions -->
        <div class="my-action-layer" v-if="isMyTurn">
          <div class="action-bubble glass">
            <Actions :gameType="gameType" @action="handleAction" @show-raise="showRaise = true" />
          </div>
        </div>

        <!-- Chat Area -->
        <div class="chat-layer">
          <Chat :messages="chatMessages" @send="handleSendMessage" />
        </div>

        <!-- Ready Button -->
        <div class="bottom-controls" v-if="!isMyTurn && gameStatus === 'waiting' && !isReady">
          <van-button block type="success" size="large" round @click="handleReady" class="animate-pulse">
            准备开始
          </van-button>
        </div>
      </template>
    </div>

    <!-- Modals -->
    <van-action-sheet v-model:show="showRaise" title="调整加注金额" class="modern-action-sheet">
      <div class="p-24">
        <div class="raise-display">{{ raiseAmount.toLocaleString() }}</div>
        <van-slider v-model="raiseAmount" :min="minRaise" :max="maxRaise" step="10" bar-height="4px" active-color="#07c160" />
        <div class="slider-labels">
          <span>{{ minRaise }}</span>
          <span>{{ maxRaise }}</span>
        </div>
        <div class="flex-center" style="margin-top: 32px;">
          <van-button type="primary" block round size="large" @click="handleAction('raise', raiseAmount)">
            确认加注
          </van-button>
        </div>
      </div>
    </van-action-sheet>

    <van-dialog v-model:show="showInfo" title="对局详情" class="modern-dialog">
      <div class="p-20 info-content">
        <div class="info-row"><span>房号</span><span>{{ gameId }}</span></div>
        <div class="info-row"><span>模式</span><span>{{ gameTitle }}</span></div>
        <div class="info-row"><span>状态</span><span>{{ gameStatus }}</span></div>
      </div>
    </van-dialog>
  </div>
</template>

<script setup>
import { ref, computed, onMounted, onUnmounted } from 'vue';
import { useRoute, useRouter } from 'vue-router';
import { useUserStore } from '../store/user';
import socket from '../utils/socket';
import Card from '../components/Card.vue';
import Seat from '../components/game/Seat.vue';
import Actions from '../components/game/Actions.vue';
import Chat from '../components/game/Chat.vue';
import PokerGame from '../components/games/PokerGame.vue';
import BlackjackGame from '../components/games/BlackjackGame.vue';
import DoudizhuGame from '../components/games/DoudizhuGame.vue';
import ZhajinhuaGame from '../components/games/ZhajinhuaGame.vue';
import { showConfirmDialog, showToast } from 'vant';
import confetti from 'canvas-confetti';

const route = useRoute();
const router = useRouter();
const userStore = useUserStore();

const gameType = route.params.gameType;
const gameId = route.params.gameId;

const loading = ref(true);
const gameStatus = ref('waiting');
const players = ref([]);
const communityCards = ref([]);
const pot = ref(0);
const activePlayerId = ref(null);
const countdown = ref(0);
const isMyTurn = ref(false);
const isReady = ref(false);
const showRaise = ref(false);
const raiseAmount = ref(0);
const minRaise = ref(0);
const maxRaise = ref(0);
const showInfo = ref(false);

// Game specific states
const dealerCards = ref([]);
const dealerScore = ref(0);
const playerCards = ref([]);
const playerScore = ref(0);
const extraCards = ref([]);
const multiplier = ref(1);
const lastMove = ref(null);
const myBet = ref(null);
const roundNumber = ref(1);
const chatMessages = ref([]);

const gameTitle = computed(() => {
  const titles = {
    poker: '德州扑克',
    blackjack: '21点',
    doudizhu: '斗地主',
    guandan: '掼蛋',
    zhajinhua: '炸金花',
    baccarat: '百家乐'
  };
  return titles[gameType] || '游戏房间';
});

const seats = computed(() => {
  const maxSeats = gameType === 'poker' ? 9 : (gameType === 'doudizhu' ? 3 : 6);
  const result = [];
  for (let i = 0; i < maxSeats; i++) {
    const player = players.value.find(p => p.seat === i);
    result.push({ index: i, player });
  }
  return result;
});

const confirmExit = () => {
  showConfirmDialog({
    title: '退出房间',
    message: '退出后对局将继续，确定要离开吗？',
    confirmButtonText: '狠心离开',
    cancelButtonText: '留下继续'
  }).then(() => {
    socket.emit('game:leave', { gameId, userId: userStore.user?._id });
    router.back();
  }).catch(() => {});
};

const handleSitDown = (seatIndex) => {
  socket.emit('game:action', { gameId, userId: userStore.user?._id, action: 'sitDown', amount: seatIndex });
};

const handleReady = () => {
  socket.emit('game:action', { gameId, userId: userStore.user?._id, action: 'ready' });
  isReady.value = true;
};

const handleAction = (action, amount) => {
  socket.emit('game:action', { gameId, userId: userStore.user?._id, action, amount });
  isMyTurn.value = false;
  showRaise.value = false;
};

const handleSendMessage = (message) => {
  socket.emit('game:chat', { gameId, userId: userStore.user?._id, message });
};

let timer = null;
const startCountdown = (seconds) => {
  countdown.value = seconds;
  if (timer) clearInterval(timer);
  timer = setInterval(() => {
    if (countdown.value > 0) {
      countdown.value--;
    } else {
      clearInterval(timer);
    }
  }, 1000);
};

onMounted(() => {
  socket.connect(userStore.token);
  
  if (userStore.user) {
    socket.emit('user:auth', { userId: userStore.user._id, token: userStore.token });
    socket.emit('game:join', { gameId, userId: userStore.user._id });
  }

  socket.on('game:state', (data) => {
    const state = data.state;
    loading.value = false;
    gameStatus.value = state.status;
    players.value = state.players;
    communityCards.value = state.communityCards || [];
    pot.value = state.pot || 0;
    activePlayerId.value = state.activePlayerId || state.currentPlayerIndex;
    dealerCards.value = state.dealerCards || state.bankerHand || [];
    dealerScore.value = state.dealerScore || state.bankerScore || 0;
    playerCards.value = state.playerCards || state.playerHand || [];
    playerScore.value = state.playerScore || 0;
    extraCards.value = state.extraCards || [];
    multiplier.value = state.multiplier || 1;
    lastMove.value = state.lastMove || null;
    roundNumber.value = state.round || 1;
    
    const me = state.players.find(p => p.userId === userStore.user?._id);
    if (me) {
      isMyTurn.value = activePlayerId.value === userStore.user?._id;
      isReady.value = me.status === 'ready' || me.status === 'playing';
      myBet.value = me.currentBet?.type;
    }
    
    if (state.timeRemaining) {
      startCountdown(state.timeRemaining);
    }
  });

  socket.on('game:update', (update) => {
    if (update.type === 'playerAction') {
      const { playerId, action, amount, gameState } = update.data;
      // Update local state from gameState
      players.value = gameState.players;
      pot.value = gameState.pot;
      activePlayerId.value = gameState.activePlayerId || gameState.currentPlayerIndex;
      
      if (playerId === userStore.user?._id) {
        isMyTurn.value = false;
      } else if (activePlayerId.value === userStore.user?._id) {
        isMyTurn.value = true;
        showToast({ message: '轮到你了', icon: 'bulb-o' });
      }
    } else if (update.type === 'roundComplete') {
      communityCards.value = update.data.communityCards;
    }
  });

  socket.on('player:joined', (player) => {
    // If not already in list
    if (!players.value.find(p => p.userId === player.userId)) {
      players.value.push(player);
    }
  });

  socket.on('player:left', (data) => {
    players.value = players.value.filter(p => p.userId !== data.userId);
  });

  socket.on('game:start', () => {
    gameStatus.value = 'playing';
    showToast({ message: '对局开始', icon: 'play-circle-o' });
  });

  socket.on('game:finished', (data) => {
    gameStatus.value = 'finished';
    if (timer) clearInterval(timer);
    
    // Check if I won
    const me = players.value.find(p => p.userId === userStore.user?._id);
    if (data.winners && data.winners.some(w => w.userId === userStore.user?._id)) {
      confetti({
        particleCount: 150,
        spread: 70,
        origin: { y: 0.6 }
      });
      showToast({ message: '恭喜获胜！', icon: 'award-o', duration: 5000 });
    }

    showConfirmDialog({
      title: '对局结果',
      message: '对局已结束，请查看结算界面',
      showCancelButton: false
    });
  });

  socket.on('game:chat', (data) => {
    // Find username for display
    const player = players.value.find(p => p.userId === data.userId);
    const username = player ? player.username : '系统';
    chatMessages.value.push({ ...data, username });
  });

  socket.on('game:error', (err) => {
    showToast({ message: err.message, type: 'fail' });
  });
});

onUnmounted(() => {
  if (timer) clearInterval(timer);
  socket.off('game:state');
  socket.off('game:update');
  socket.off('player:joined');
  socket.off('player:left');
  socket.off('game:start');
  socket.off('game:finished');
  socket.off('game:error');
});
</script>

<style lang="scss" scoped>
.game-room {
  background-color: #1a1c2c;
  background-image: radial-gradient(circle at 50% 50%, #2e3152 0%, #1a1c2c 100%);
  color: white;
}

.glass-header {
  background: transparent !important;
  border: none;
  :deep(.van-nav-bar__title) { color: #fff; }
  :deep(.van-icon) { color: #fff; }
}

.game-board {
  flex: 1;
  position: relative;
  overflow: hidden;
}

.loading-overlay {
  height: 100%;
  background: rgba(0,0,0,0.5);
  backdrop-filter: blur(5px);
}

.seats-layer {
  position: absolute;
  width: 100%;
  height: 100%;
  pointer-events: none;
  z-index: 5;
  :deep(.seat) { pointer-events: auto; }
}

// Seat positioning - generic for mobile
.seat-0 { bottom: 10%; left: 50%; transform: translateX(-50%); }
.seat-1 { bottom: 20%; left: 5%; }
.seat-2 { top: 50%; left: 5%; transform: translateY(-50%); }
.seat-3 { top: 20%; left: 10%; }
.seat-4 { top: 10%; left: 50%; transform: translateX(-50%); }
.seat-5 { top: 20%; right: 10%; }
.seat-6 { top: 50%; right: 5%; transform: translateY(-50%); }
.seat-7 { bottom: 20%; right: 5%; }
.seat-8 { bottom: 15%; right: 30%; }

// Specific layouts
.layout-doudizhu {
  &.seat-0 { bottom: 10%; left: 50%; transform: translateX(-50%); }
  &.seat-1 { top: 30%; right: 10%; }
  &.seat-2 { top: 30%; left: 10%; }
}

.layout-blackjack {
  &.seat-0 { bottom: 15%; left: 50%; transform: translateX(-50%); }
  &.seat-1 { bottom: 25%; left: 20%; }
  &.seat-2 { bottom: 25%; right: 20%; }
  &.seat-3 { bottom: 40%; left: 10%; }
  &.seat-4 { bottom: 40%; right: 10%; }
}

.layout-guandan {
  &.seat-0 { bottom: 10%; left: 50%; transform: translateX(-50%); }
  &.seat-1 { top: 50%; right: 5%; transform: translateY(-50%); }
  &.seat-2 { top: 10%; left: 50%; transform: translateX(-50%); }
  &.seat-3 { top: 50%; left: 5%; transform: translateY(-50%); }
}

.center-area {
  position: absolute;
  top: 45%;
  left: 50%;
  transform: translate(-50%, -50%);
  width: 100%;
  height: 50%;
  display: flex;
  align-items: center;
  justify-content: center;
  z-index: 1;
}

.generic-center {
  text-align: center;
  .pot-display {
    font-size: 20px;
    font-weight: 600;
    color: #ff976a;
    background: rgba(0,0,0,0.3);
    padding: 8px 20px;
    border-radius: 20px;
  }
  .waiting-hint {
    margin-top: 20px;
    opacity: 0.5;
    font-size: 14px;
    letter-spacing: 1px;
  }
}

.my-action-layer {
  position: absolute;
  bottom: 0;
  width: 100%;
  padding: 24px 16px;
  display: flex;
  justify-content: center;
  z-index: 20;

  .action-bubble {
    padding: 12px 24px;
    border-radius: 30px;
    box-shadow: 0 10px 30px rgba(0,0,0,0.5);
  }
}

.chat-layer {
  position: absolute;
  bottom: 100px;
  left: 16px;
  z-index: 15;
}

.bottom-controls {
  position: absolute;
  bottom: 32px;
  left: 50%;
  transform: translateX(-50%);
  width: 70%;
  z-index: 10;
}

.modern-action-sheet {
  .p-24 { padding: 24px; }
  .raise-display {
    text-align: center;
    font-size: 32px;
    font-weight: bold;
    color: #07c160;
    margin-bottom: 24px;
  }
  .slider-labels {
    display: flex;
    justify-content: space-between;
    margin-top: 8px;
    font-size: 12px;
    color: #969799;
  }
}

.info-content {
  .info-row {
    display: flex;
    justify-content: space-between;
    padding: 12px 0;
    border-bottom: 1px solid #f0f0f0;
    &:last-child { border-bottom: none; }
    span:first-child { color: #969799; }
    span:last-child { font-weight: 500; }
  }
}
</style>
