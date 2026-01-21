<template>
  <div class="game-room page-container">
    <van-nav-bar :title="gameTitle" left-arrow @click-left="confirmExit">
      <template #right>
        <van-icon name="info-o" size="18" @click="showInfo = true" />
      </template>
    </van-nav-bar>

    <div class="game-board">
      <div v-if="loading" class="flex-center" style="height: 100%;">
        <van-loading>进入中...</van-loading>
      </div>

      <template v-else>
        <div class="seats">
          <Seat 
            v-for="seat in seats" 
            :key="seat.index" 
            :player="seat.player"
            :isActive="activePlayerId === seat.player?.userId"
            :countdown="countdown"
            :class="`seat-${seat.index}`"
            @sit-down="handleSitDown(seat.index)"
          />
        </div>

        <div class="center-area">
          <div v-if="communityCards.length > 0" class="community-cards">
            <Card v-for="(card, i) in communityCards" :key="i" :suit="card.suit" :rank="card.rank" />
          </div>
          <div v-if="pot > 0" class="pot">奖池: {{ pot }}</div>
          <div v-if="gameStatus === 'waiting'" class="waiting-hint">等待玩家加入...</div>
        </div>

        <div class="action-bar" v-if="isMyTurn">
          <Actions :gameType="gameType" @action="handleAction" @show-raise="showRaise = true" />
        </div>

        <div class="bottom-bar" v-if="!isMyTurn && gameStatus === 'waiting' && !isReady">
          <van-button block type="success" @click="handleReady">准备</van-button>
        </div>
      </template>
    </div>

    <van-action-sheet v-model:show="showRaise" title="选择加注金额">
      <div class="p-20">
        <van-slider v-model="raiseAmount" :min="minRaise" :max="maxRaise" step="10" />
        <div class="flex-center" style="margin-top: 20px;">
          <van-button type="primary" @click="handleAction('raise', raiseAmount)">确认加注 {{ raiseAmount }}</van-button>
        </div>
      </div>
    </van-action-sheet>

    <van-dialog v-model:show="showInfo" title="游戏信息">
      <div class="p-20">
        <p>游戏ID: {{ gameId }}</p>
        <p>类型: {{ gameType }}</p>
        <p>状态: {{ gameStatus }}</p>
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
import { showConfirmDialog, showToast } from 'vant';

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
    title: '退出游戏',
    message: '确定要退出当前房间吗？'
  }).then(() => {
    socket.emit('leaveGame', { gameId });
    router.back();
  }).catch(() => {});
};

const handleSitDown = (seatIndex) => {
  socket.emit('sitDown', { gameId, seat: seatIndex });
};

const handleReady = () => {
  socket.emit('ready', { gameId });
  isReady.value = true;
};

const handleAction = (action, amount) => {
  socket.emit('gameAction', { gameId, action, amount });
  isMyTurn.value = false;
  showRaise.value = false;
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
  
  socket.emit('joinGame', { gameId });

  socket.on('gameState', (state) => {
    loading.value = false;
    gameStatus.value = state.status;
    players.value = state.players;
    communityCards.value = state.communityCards || [];
    pot.value = state.pot || 0;
    activePlayerId.value = state.activePlayerId;
    
    const me = state.players.find(p => p.userId === userStore.user?._id);
    if (me) {
      isMyTurn.value = state.activePlayerId === userStore.user?._id;
      isReady.value = me.status === 'ready';
    }
    
    if (state.activePlayerId && state.timeRemaining) {
      startCountdown(state.timeRemaining);
    }
  });

  socket.on('playerJoined', (player) => {
    players.value.push(player);
  });

  socket.on('playerLeft', (userId) => {
    players.value = players.value.filter(p => p.userId !== userId);
  });

  socket.on('gameStarted', () => {
    gameStatus.value = 'playing';
    showToast('游戏开始');
  });

  socket.on('turnStarted', (data) => {
    activePlayerId.value = data.userId;
    startCountdown(data.timeLimit || 30);
    if (data.userId === userStore.user?._id) {
      isMyTurn.value = true;
      showToast('到你了');
    }
  });

  socket.on('gameEnded', (data) => {
    gameStatus.value = 'finished';
    if (timer) clearInterval(timer);
    showConfirmDialog({
      title: '游戏结束',
      message: `获胜者: ${data.winnerName || '无'}, 奖金: ${data.amount || 0}`
    });
  });

  socket.on('error', (err) => {
    showToast(err.message);
  });
});

onUnmounted(() => {
  if (timer) clearInterval(timer);
  socket.off('gameState');
  socket.off('playerJoined');
  socket.off('playerLeft');
  socket.off('gameStarted');
  socket.off('turnStarted');
  socket.off('gameEnded');
  socket.off('error');
});
</script>

<style lang="scss" scoped>
.game-room {
  background: radial-gradient(circle, #2e7d32 0%, #1b5e20 100%);
  color: white;
}

.game-board {
  flex: 1;
  position: relative;
  overflow: hidden;
}

.seats {
  position: absolute;
  width: 100%;
  height: 100%;
}

.seat-0 { bottom: 10%; left: 50%; transform: translateX(-50%); }
.seat-1 { bottom: 20%; left: 10%; }
.seat-2 { top: 50%; left: 5%; transform: translateY(-50%); }
.seat-3 { top: 20%; left: 10%; }
.seat-4 { top: 10%; left: 50%; transform: translateX(-50%); }
.seat-5 { top: 20%; right: 10%; }
.seat-6 { top: 50%; right: 5%; transform: translateY(-50%); }
.seat-7 { bottom: 20%; right: 10%; }
.seat-8 { bottom: 15%; right: 30%; } // Adjusted for poker 9 seats

.center-area {
  position: absolute;
  top: 50%;
  left: 50%;
  transform: translate(-50%, -50%);
  text-align: center;

  .community-cards {
    display: flex;
    gap: 4px;
    margin-bottom: 12px;
  }
}

.action-bar {
  position: absolute;
  bottom: 0;
  width: 100%;
  padding: 12px;
  display: flex;
  justify-content: center;
  background: rgba(0, 0, 0, 0.5);
}

.bottom-bar {
  position: absolute;
  bottom: 0;
  width: 100%;
  padding: 12px;
  box-sizing: border-box;
}

.waiting-hint {
  font-size: 18px;
  opacity: 0.7;
}
</style>
