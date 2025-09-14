<template>
  <div class="agents-view">
    <div class="view-header">
      <h2>AI Agents</h2>
      <p>Manage your intelligent agents and their capabilities</p>
    </div>
    
    <div class="agents-content">
      <AgentList />
    </div>
  </div>
</template>

<script setup lang="ts">
import AgentList from '../components/agents/AgentList.vue'
</script>

<style scoped>
.agents-view {
  min-height: 60vh;
}

.view-header {
  margin-bottom: 2rem;
  text-align: center;
}

.view-header h2 {
  color: #2c3e50;
  margin-bottom: 0.5rem;
}

.view-header p {
  color: #6c757d;
  font-size: 1.125rem;
}

.agents-content {
  max-width: 1000px;
  margin: 0 auto;
}
</style>