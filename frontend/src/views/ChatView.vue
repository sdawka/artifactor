<template>
  <div class="chat-view">
    <div class="view-header">
      <h2>AI Chat</h2>
      <p>Interact with your AI agents through natural conversation</p>
    </div>
    
    <div class="chat-content">
      <ChatInterface />
    </div>
  </div>
</template>

<script setup lang="ts">
import ChatInterface from '../components/chat/ChatInterface.vue'
</script>

<style scoped>
.chat-view {
  min-height: 60vh;
  display: flex;
  flex-direction: column;
}

.view-header {
  margin-bottom: 2rem;
  text-align: center;
  flex-shrink: 0;
}

.view-header h2 {
  color: #2c3e50;
  margin-bottom: 0.5rem;
}

.view-header p {
  color: #6c757d;
  font-size: 1.125rem;
}

.chat-content {
  flex: 1;
  display: flex;
  flex-direction: column;
  max-width: 1000px;
  margin: 0 auto;
  width: 100%;
}
</style>