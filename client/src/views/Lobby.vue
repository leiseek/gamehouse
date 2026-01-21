<template>
  <div class="lobby-page page-container">
    <div class="lobby-bg"></div>
    <van-nav-bar title="游戏大厅" class="glass-header">
      <template #right>
        <van-icon name="user-o" size="20" @click="router.push('/profile')" />
      </template>
    </van-nav-bar>

    <div class="banner-section m-16">
      <van-swipe class="my-swipe" :autoplay="3000" indicator-color="white" round>
        <van-swipe-item>
          <div class="banner-card poker">
            <h3>德州扑克大赛</h3>
            <p>赢取百万奖池</p>
          </div>
        </van-swipe-item>
        <van-swipe-item>
          <div class="banner-card doudizhu">
            <h3>斗地主挑战赛</h3>
            <p>每日签到送豪礼</p>
          </div>
        </van-swipe-item>
      </van-swipe>
    </div>

    <div class="user-bar glass m-16">
      <div class="user-info">
        <van-image round width="44" height="44" :src="userStore.user?.avatar || 'https://fastly.jsdelivr.net/npm/@vant/assets/cat.jpeg'" />
        <div class="details">
          <div class="username">{{ userStore.user?.username }}</div>
          <div class="gold">
            <van-icon name="gold-coin" color="#ff976a" />
            {{ userStore.user?.gold?.toLocaleString() }}
          </div>
        </div>
      </div>
      <van-button size="small" type="success" round @click="showCreateGame = true">
        <template #icon><van-icon name="plus" /></template>
        创建房间
      </van-button>
    </div>

    <van-tabs v-model:active="activeCategory" sticky background="transparent" @change="onCategoryChange">
      <van-tab v-for="cat in categories" :key="cat.id" :title="cat.name" :name="cat.id">
        <van-pull-refresh v-model="refreshing" @refresh="onRefresh">
          <div class="game-grid">
            <van-empty v-if="gameList.length === 0" description="暂无游戏，快去创建一个吧" />
            <div v-for="game in gameList" :key="game._id" class="game-card glass animate-fade-in" @click="handleJoinGame(game)">
              <div class="game-badge" :class="game.gameType">{{ getGameName(game.gameType) }}</div>
              <div class="game-content">
                <div class="game-title">房间 #{{ game.gameId }}</div>
                <div class="game-meta">
                  <span><van-icon name="friends-o" /> {{ game.players?.length }}/{{ game.maxPlayers }}</span>
                </div>
              </div>
              <div class="game-action">
                <van-button size="small" type="primary" round>立即加入</van-button>
              </div>
            </div>
          </div>
        </van-pull-refresh>
      </van-tab>
    </van-tabs>

    <van-dialog v-model:show="showCreateGame" title="创建新对局" show-cancel-button @confirm="handleCreateGame" class="modern-dialog">
      <van-form class="p-20">
        <van-field name="gameType" label="游戏选择">
          <template #input>
            <van-radio-group v-model="newGame.gameType" direction="horizontal" class="game-selector">
              <van-radio v-for="cat in categories.slice(1)" :key="cat.id" :name="cat.id">{{ cat.name }}</van-radio>
            </van-radio-group>
          </template>
        </van-field>
        <van-field v-model="newGame.settings.buyIn" type="number" name="buyIn" label="携带金币" placeholder="建议 1,000" />
      </van-form>
    </van-dialog>
  </div>
</template>

<script setup>
import { ref, onMounted } from 'vue';
import { useRouter } from 'vue-router';
import { useUserStore } from '../store/user';
import { getGameList, createGame, joinGame } from '../api/game';
import { showToast, showLoadingToast, closeToast } from 'vant';

const router = useRouter();
const userStore = useUserStore();

const activeCategory = ref('all');
const refreshing = ref(false);
const gameList = ref([]);
const showCreateGame = ref(false);

const categories = [
  { id: 'all', name: '全部分类' },
  { id: 'poker', name: '德州扑克' },
  { id: 'blackjack', name: '21点' },
  { id: 'doudizhu', name: '斗地主' },
  { id: 'guandan', name: '掼蛋' },
  { id: 'zhajinhua', name: '炸金花' },
  { id: 'baccarat', name: '百家乐' },
];

const newGame = ref({
  gameType: 'poker',
  settings: {
    buyIn: 1000,
    maxPlayers: 9
  }
});

const getGameName = (type) => {
  const cat = categories.find(c => c.id === type);
  return cat ? cat.name : type;
};

const fetchGames = async () => {
  const params = activeCategory.value === 'all' ? {} : { gameType: activeCategory.value };
  const res = await getGameList(params);
  if (res.success) {
    gameList.value = res.data;
  }
};

const onCategoryChange = () => {
  fetchGames();
};

const onRefresh = async () => {
  await fetchGames();
  refreshing.value = false;
};

const handleJoinGame = async (game) => {
  showLoadingToast({ message: '正在进入...', forbidClick: true });
  const res = await joinGame({ gameId: game.gameId, buyIn: 1000 });
  closeToast();
  if (res.success) {
    router.push(`/game/${game.gameType}/${game.gameId}`);
  }
};

const handleCreateGame = async () => {
  showLoadingToast({ message: '房间准备中...', forbidClick: true });
  const res = await createGame(newGame.value);
  closeToast();
  if (res.success) {
    router.push(`/game/${res.data.game.gameType}/${res.data.game.gameId}`);
  }
};

onMounted(() => {
  fetchGames();
  userStore.fetchProfile();
});
</script>

<style lang="scss" scoped>
.lobby-page {
  position: relative;
  background-color: #0d1117;
  color: #fff;
}

.lobby-bg {
  position: absolute;
  top: 0;
  left: 0;
  right: 0;
  height: 240px;
  background: linear-gradient(180deg, #07c160 0%, rgba(7, 193, 96, 0) 100%);
  opacity: 0.3;
  pointer-events: none;
}

.glass-header {
  border: none;
  background: transparent !important;
  :deep(.van-nav-bar__title) { color: #fff; }
  :deep(.van-icon) { color: #fff; }
}

.banner-section {
  height: 120px;
  border-radius: 16px;
  overflow: hidden;
  box-shadow: 0 10px 30px rgba(0,0,0,0.3);
}

.banner-card {
  height: 120px;
  display: flex;
  flex-direction: column;
  justify-content: center;
  padding: 20px;
  color: #fff;
  h3 { margin: 0; font-size: 18px; }
  p { margin: 4px 0 0 0; opacity: 0.8; font-size: 12px; }
  &.poker { background: linear-gradient(90deg, #ee0a24 0%, #ff4d4f 100%); }
  &.doudizhu { background: linear-gradient(90deg, #ff976a 0%, #ffc069 100%); }
}

.user-bar {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 16px;
  border-radius: 16px;
  
  .user-info {
    display: flex;
    align-items: center;
    .details {
      margin-left: 12px;
      .username {
        font-weight: 600;
        font-size: 16px;
        color: #fff;
      }
      .gold {
        font-size: 14px;
        color: #ff976a;
        display: flex;
        align-items: center;
        gap: 4px;
        margin-top: 2px;
      }
    }
  }
}

.m-16 { margin: 16px; }

.game-grid {
  padding: 12px;
  display: flex;
  flex-direction: column;
  gap: 12px;
}

.game-card {
  position: relative;
  border-radius: 16px;
  padding: 16px;
  display: flex;
  align-items: center;
  justify-content: space-between;
  overflow: hidden;
  transition: transform 0.2s;

  &:active {
    transform: scale(0.98);
  }

  .game-badge {
    position: absolute;
    top: 0;
    left: 0;
    padding: 4px 12px;
    font-size: 10px;
    font-weight: bold;
    border-bottom-right-radius: 12px;
    text-transform: uppercase;
    
    &.poker { background: #ee0a24; }
    &.blackjack { background: #1989fa; }
    &.doudizhu { background: #ff976a; }
    &.guandan { background: #07c160; }
    &.zhajinhua { background: #7232dd; }
    &.baccarat { background: #000000; border: 1px solid #333; }
  }

  .game-content {
    flex: 1;
    margin-top: 8px;
    .game-title {
      font-size: 16px;
      font-weight: 600;
      color: #fff;
    }
    .game-meta {
      font-size: 12px;
      color: rgba(255, 255, 255, 0.6);
      margin-top: 4px;
      display: flex;
      gap: 12px;
    }
  }
}

.game-selector {
  display: grid;
  grid-template-columns: repeat(3, 1fr);
  gap: 8px;
  width: 100%;
  :deep(.van-radio) {
    margin: 4px 0;
  }
}

@keyframes fadeIn {
  from { opacity: 0; transform: translateY(10px); }
  to { opacity: 1; transform: translateY(0); }
}

.animate-fade-in {
  animation: fadeIn 0.4s ease-out forwards;
}

:deep(.van-tabs__nav) {
  background-color: transparent;
}
:deep(.van-tab) {
  color: rgba(255, 255, 255, 0.6);
}
:deep(.van-tab--active) {
  color: #fff;
  font-weight: 600;
}
:deep(.van-tabs__line) {
  background-color: #07c160;
}
</style>
