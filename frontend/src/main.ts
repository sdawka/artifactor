import { createApp } from 'vue'
import { router } from './router'
import App from './App.vue'
import './style.css'

// Initialize stores
import { initializeWorkspaceStore } from './stores/workspaceStore'

async function initializeApp() {
  try {
    // Initialize workspace store first
    await initializeWorkspaceStore()
    
    // Create and mount Vue app
    const app = createApp(App)
    app.use(router)
    app.mount('#app')
  } catch (error) {
    console.error('Failed to initialize application:', error)
    
    // Still mount the app even if store initialization fails
    const app = createApp(App)
    app.use(router)
    app.mount('#app')
  }
}

// Start the application
initializeApp()