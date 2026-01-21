<template>
  <div class="chat-container glass">
    <div class="messages" ref="msgContainer">
      <div v-for="(msg, i) in messages" :key="i" class="message">
        <span class="sender">{{ msg.username }}:</span>
        <span class="text">{{ msg.message }}</span>
      </div>
    </div>
    <div class="input-area">
      <input v-model="inputText" placeholder="聊点什么..." @keyup.enter="send" />
      <van-button size="mini" type="primary" @click="send">发送</van-button>
    </div>
  </div>
</template>

<script setup>
import { ref, watch, nextTick } from 'vue';

const props = defineProps({
  messages: Array
});

const emit = defineEmits(['send']);

const inputText = ref('');
const msgContainer = ref(null);

const send = () => {
  if (!inputText.value.trim()) return;
  emit('send', inputText.value);
  inputText.value = '';
};

watch(() => props.messages.length, () => {
  nextTick(() => {
    if (msgContainer.value) {
      msgContainer.value.scrollTop = msgContainer.value.scrollHeight;
    }
  });
});
</script>

<style lang="scss" scoped>
.chat-container {
  width: 200px;
  height: 150px;
  display: flex;
  flex-direction: column;
  border-radius: 10px;
  overflow: hidden;
}

.messages {
  flex: 1;
  overflow-y: auto;
  padding: 8px;
  font-size: 11px;
  display: flex;
  flex-direction: column;
  gap: 4px;
  
  .message {
    word-break: break-all;
    .sender { color: #ff976a; font-weight: bold; margin-right: 4px; }
    .text { color: #fff; }
  }
}

.input-area {
  display: flex;
  padding: 4px;
  background: rgba(0,0,0,0.2);
  gap: 4px;
  
  input {
    flex: 1;
    background: transparent;
    border: none;
    color: #fff;
    font-size: 11px;
    outline: none;
    &::placeholder { color: rgba(255,255,255,0.4); }
  }
}
</style>
