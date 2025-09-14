<template>
  <div class="workspace-view">
    <WorkspaceOverview />
  </div>
</template>

<script setup lang="ts">
import WorkspaceOverview from '../components/workspace/WorkspaceOverview.vue'
</script>

<style scoped>
.workspace-view {
  min-height: 60vh;
}
</style>