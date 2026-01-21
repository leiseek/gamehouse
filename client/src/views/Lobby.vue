<template>
  <div class="lobby-page page-container">
    <van-nav-bar title="游戏大厅">
      <template #right>
        <van-icon name="user-o" size="18" @click="router.push('/profile')" />
      </template>
    </van-nav-bar>

    <div class="user-bar">
      <div class="user-info">
        <van-image round width="40" height="40" :src="userStore.user?.avatar || 'https://fastly.jsdelivr.net/npm/@vant/assets/cat.jpeg'" />
        <div class="details">
          <div class="username">{{ userStore.user?.username }}</div>
          <div class="gold">
            <van-icon name="gold-coin" color="#ff976a" />
            {{ userStore.user?.gold }}
          </div>
        </div>
      </div>
      <van-button size="small" type="primary" plain round @click="showCreateGame = true">创建房间</van-button>
    </div>

    <van-tabs v-model:active="activeCategory" sticky @change="onCategoryChange">
      <van-tab v-for="cat in categories" :key="cat.id" :title="cat.name" :name="cat.id">
        <van-pull-refresh v-model="refreshing" @refresh="onRefresh">
          <div class="game-list">
            <van-empty v-if="gameList.length === 0" description="暂无游戏，快去创建一个吧" />
            <div v-for="game in gameList" :key="game._id" class="game-card" @click="handleJoinGame(game)">
              <div class="game-type" :class="game.gameType">{{ getGameName(game.gameType) }}</div>
              <div class="game-info">
                <div class="game-id">ID: {{ game.gameId }}</div>
                <div class="players">玩家: {{ game.players?.length }}/{{ game.maxPlayers }}</div>
              </div>
              <van-button size="small" type="primary" round>加入</van-button>
            </div>
          </div>
        </van-pull-refresh>
      </van-tab>
    </van-tabs>

    <van-dialog v-model:show="showCreateGame" title="创建游戏" show-cancel-button @confirm="handleCreateGame">
      <van-form class="p-20">
        <van-field name="gameType" label="游戏类型">
          <template #input>
            <van-radio-group v-model="newGame.gameType" direction="horizontal">
              <van-radio v-for="cat in categories.slice(1)" :key="cat.id" :name="cat.id">{{ cat.name }}</van-radio>
            </van-radio-group>
          </template>
        </van-field>
        <van-field v-model="newGame.settings.buyIn" type="number" name="buyIn" label="买入金额" placeholder="默认1000" />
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
  { id: 'all', name: '全部' },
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
  showLoadingToast({ message: '正在加入...', forbidClick: true });
  const res = await joinGame({ gameId: game.gameId, buyIn: 1000 }); // Default buyIn
  closeToast();
  if (res.success) {
    router.push(`/game/${game.gameType}/${game.gameId}`);
  }
};

const handleCreateGame = async () => {
  showLoadingToast({ message: '正在创建...', forbidClick: true });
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
.user-bar {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 12px 16px;
  background: white;
  border-bottom: 1px solid #ebedf0;

  .user-info {
    display: flex;
    align-items: center;
    .details {
      margin-left: 12px;
      .username {
        font-weight: bold;
        font-size: 16px;
      }
      .gold {
        font-size: 14px;
        color: #ff976a;
        display: flex;
        align-items: center;
        gap: 4px;
      }
    }
  }
}

.game-list {
  padding: 12px;
  display: grid;
  grid-template-columns: 1fr;
  gap: 12px;
}

.game-card {
  background: white;
  border-radius: 8px;
  padding: 16px;
  display: flex;
  align-items: center;
  justify-content: space-between;
  box-shadow: 0 2px 8px rgba(0, 0, 0, 0.05);

  .game-type {
    width: 80px;
    height: 40px;
    border-radius: 4px;
    display: flex;
    align-items: center;
    justify-content: center;
    color: white;
    font-weight: bold;
    font-size: 14px;
    
    &.poker { background: #ee0a24; }
    &.blackjack { background: #1989fa; }
    &.doudizhu { background: #ff976a; }
    &.guandan { background: #07c160; }
    &.zhajinhua { background: #7232dd; }
    &.baccarat { background: #000000; }
  }

  .game-info {
    flex: 1;
    margin: 0 16px;
    .game-id {
      font-size: 14px;
      color: #323233;
    }
    .players {
      font-size: 12px;
      color: #969799;
    }
  }
}
</style>
