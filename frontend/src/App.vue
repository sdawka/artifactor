<template>
  <div id="app">
    <Suspense>
      <template #default>
        <MainLayout />
      </template>
      <template #fallback>
        <div class="loading-app">
          <div class="spinner"></div>
          <p>Loading Artifactor...</p>
        </div>
      </template>
    </Suspense>
  </div>
</template>

<script setup lang="ts">
import { provide, onErrorCaptured, ref } from 'vue'
import MainLayout from './components/layout/MainLayout.vue'

// Global error handling
const globalError = ref<string | null>(null)

onErrorCaptured((error: Error) => {
  console.error('Global error caught:', error)
  globalError.value = error.message
  return false
})

// Provide global error state for child components
provide('globalError', globalError)
</script>

<style scoped>
.loading-app {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  min-height: 100vh;
  gap: 1rem;
}

.loading-app p {
  color: #6c757d;
  font-size: 1.125rem;
}

#app {
  min-height: 100vh;
  display: flex;
  flex-direction: column;
}
</style>