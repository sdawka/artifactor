<template>
  <div class="main-layout">
    <!-- Header Navigation -->
    <header class="header">
      <div class="container">
        <nav class="nav">
          <div class="nav-brand">
            <router-link to="/" class="brand-link">
              <h1>Artifactor</h1>
            </router-link>
          </div>
          
          <div class="nav-links">
            <router-link 
              to="/workspace" 
              class="nav-link"
              :class="{ 'active': $route.path.startsWith('/workspace') }"
            >
              Workspace
            </router-link>
            <router-link 
              to="/agents" 
              class="nav-link"
              :class="{ 'active': $route.path.startsWith('/agents') }"
            >
              Agents
            </router-link>
            <router-link 
              to="/artifacts" 
              class="nav-link"
              :class="{ 'active': $route.path.startsWith('/artifacts') }"
            >
              Artifacts
            </router-link>
            <router-link 
              to="/chat" 
              class="nav-link"
              :class="{ 'active': $route.path.startsWith('/chat') }"
            >
              Chat
            </router-link>
          </div>

          <!-- Workspace Selector -->
          <div class="workspace-selector" v-if="currentWorkspace">
            <select 
              v-model="selectedWorkspaceId" 
              @change="switchWorkspace"
              class="workspace-select"
            >
              <option 
                v-for="workspace in workspaces" 
                :key="workspace.id" 
                :value="workspace.id"
              >
                {{ workspace.name }}
              </option>
            </select>
          </div>
        </nav>
      </div>
    </header>

    <!-- Main Content Area -->
    <main class="main-content">
      <div class="container">
        <!-- Global Error Display -->
        <div v-if="globalError" class="error">
          <p>{{ globalError }}</p>
          <button @click="clearError" class="btn btn-secondary">
            Dismiss
          </button>
        </div>

        <!-- Loading State -->
        <div v-if="isLoading" class="loading-overlay">
          <div class="spinner"></div>
          <p>Loading...</p>
        </div>

        <!-- Router View -->
        <Suspense>
          <template #default>
            <router-view />
          </template>
          <template #fallback>
            <div class="loading-view">
              <div class="spinner"></div>
              <p>Loading view...</p>
            </div>
          </template>
        </Suspense>
      </div>
    </main>

    <!-- Footer -->
    <footer class="footer">
      <div class="container">
        <p>&copy; 2025 Artifactor - AI Agent Management System</p>
      </div>
    </footer>
  </div>
</template>

<script setup lang="ts">
import { computed, inject, ref, watch, type Ref } from 'vue'
import { useRouter } from 'vue-router'
import { useStore } from '@nanostores/vue'
import { workspaceStore, workspaceActions, workspaceName } from '../../stores/workspaceStore'

// Global error injection
const globalError = inject<Ref<string | null>>('globalError')

// Store integration
const $workspaceStore = useStore(workspaceStore)
const $workspaceName = useStore(workspaceName)
const router = useRouter()

// Reactive data
const selectedWorkspaceId = ref($workspaceStore.value?.id || null)
const isLoading = ref(false)

// Computed properties
const currentWorkspace = computed(() => $workspaceStore.value)
const workspaces = computed(() => {
  // For now, return current workspace as the only option
  // This can be extended when multiple workspace support is added
  const current = $workspaceStore.value
  return current ? [{ id: current.id, name: current.name }] : []
})

// Methods
const switchWorkspace = async () => {
  if (selectedWorkspaceId.value) {
    isLoading.value = true
    try {
      // For now, we only have one workspace loaded
      // Future enhancement: load different workspace by ID
      await router.push('/workspace')
    } catch (error) {
      console.error('Failed to switch workspace:', error)
      if (globalError) {
        globalError.value = 'Failed to switch workspace'
      }
    } finally {
      isLoading.value = false
    }
  }
}

const clearError = () => {
  if (globalError) {
    globalError.value = null
  }
}

// Watch for workspace changes from store
watch(
  () => $workspaceStore.value?.id,
  (newWorkspaceId) => {
    if (newWorkspaceId && newWorkspaceId !== selectedWorkspaceId.value) {
      selectedWorkspaceId.value = newWorkspaceId
    }
  }
)
</script>

<style scoped>
.main-layout {
  min-height: 100vh;
  display: flex;
  flex-direction: column;
}

/* Header Styles */
.header {
  background: white;
  border-bottom: 1px solid #e9ecef;
  box-shadow: 0 2px 4px rgba(0, 0, 0, 0.05);
  position: sticky;
  top: 0;
  z-index: 100;
}

.nav {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 1rem 0;
  min-height: 4rem;
}

.nav-brand {
  flex-shrink: 0;
}

.brand-link {
  text-decoration: none;
  color: #007bff;
}

.brand-link h1 {
  font-size: 1.5rem;
  font-weight: 700;
  margin: 0;
}

.nav-links {
  display: flex;
  gap: 2rem;
  flex: 1;
  justify-content: center;
}

.nav-link {
  text-decoration: none;
  color: #6c757d;
  font-weight: 500;
  padding: 0.5rem 1rem;
  border-radius: 0.375rem;
  transition: all 0.2s ease;
}

.nav-link:hover {
  color: #007bff;
  background: #f8f9fa;
}

.nav-link.active {
  color: #007bff;
  background: #e7f3ff;
  font-weight: 600;
}

.workspace-selector {
  flex-shrink: 0;
}

.workspace-select {
  padding: 0.5rem 0.75rem;
  border: 1px solid #d1d5db;
  border-radius: 0.375rem;
  background: white;
  color: #374151;
  font-size: 0.875rem;
  min-width: 160px;
}

.workspace-select:focus {
  outline: none;
  border-color: #007bff;
  box-shadow: 0 0 0 3px rgba(0, 123, 255, 0.1);
}

/* Main Content */
.main-content {
  flex: 1;
  padding: 2rem 0;
}

.loading-overlay {
  position: fixed;
  top: 0;
  left: 0;
  right: 0;
  bottom: 0;
  background: rgba(255, 255, 255, 0.9);
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: 1rem;
  z-index: 1000;
}

.loading-view {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  padding: 4rem;
  gap: 1rem;
}

.loading-view p,
.loading-overlay p {
  color: #6c757d;
  font-size: 1rem;
}

/* Footer */
.footer {
  background: #f8f9fa;
  border-top: 1px solid #e9ecef;
  padding: 1rem 0;
  margin-top: auto;
}

.footer p {
  margin: 0;
  color: #6c757d;
  font-size: 0.875rem;
  text-align: center;
}

/* Responsive Design */
@media (max-width: 768px) {
  .nav {
    flex-direction: column;
    gap: 1rem;
    padding: 1rem 0;
  }

  .nav-links {
    justify-content: flex-start;
    gap: 1rem;
    order: 2;
  }

  .workspace-selector {
    order: 1;
    align-self: stretch;
  }

  .workspace-select {
    width: 100%;
  }

  .nav-brand {
    order: 0;
  }
}

@media (max-width: 480px) {
  .nav-links {
    flex-wrap: wrap;
    justify-content: center;
  }
  
  .main-content {
    padding: 1rem 0;
  }
}
</style>