<template>
  <div class="workspace-overview" data-testid="workspace-overview">
    <!-- Header -->
    <div class="workspace-overview__header">
      <div class="workspace-overview__title-section">
        <h2 class="workspace-overview__title">{{ workspace.name }}</h2>
        <div class="workspace-overview__subtitle">
          {{ workspace.description || 'No description provided' }}
        </div>
        <div class="workspace-overview__meta">
          <span class="workspace-overview__version">v{{ workspace.version }}</span>
          <span class="workspace-overview__last-saved">
            Last saved {{ formatLastSaved(workspace.lastSaved) }}
          </span>
          <span v-if="workspace.autoSave" class="workspace-overview__auto-save">
            🔄 Auto-save enabled
          </span>
        </div>
      </div>
      
      <div class="workspace-overview__actions">
        <button
          class="workspace-overview__action-btn"
          :aria-label="'Refresh workspace'"
          @click="handleRefresh"
        >
          🔄
        </button>
        <button
          class="workspace-overview__action-btn"
          :aria-label="'Workspace settings'"
          @click="showSettings = !showSettings"
        >
          ⚙️
        </button>
        <button
          class="workspace-overview__action-btn workspace-overview__action-btn--primary"
          :aria-label="'Save workspace'"
          :disabled="saving"
          @click="handleSave"
        >
          <span v-if="saving" class="workspace-overview__spinner"></span>
          <span v-else>💾</span>
        </button>
      </div>
    </div>

    <!-- Settings Panel -->
    <div v-if="showSettings" class="workspace-overview__settings" data-testid="settings-panel">
      <div class="workspace-overview__settings-header">
        <h4>Workspace Settings</h4>
        <button
          class="workspace-overview__settings-close"
          @click="showSettings = false"
        >
          ✕
        </button>
      </div>
      
      <div class="workspace-overview__settings-content">
        <div class="workspace-overview__setting-group">
          <label class="workspace-overview__setting">
            <span>Workspace Name:</span>
            <input
              v-model="workspaceSettings.name"
              type="text"
              class="workspace-overview__input"
              maxlength="100"
            />
          </label>
          
          <label class="workspace-overview__setting">
            <span>Description:</span>
            <textarea
              v-model="workspaceSettings.description"
              class="workspace-overview__textarea"
              rows="3"
              maxlength="500"
            ></textarea>
          </label>
          
          <label class="workspace-overview__setting">
            <input
              v-model="workspaceSettings.autoSave"
              type="checkbox"
              class="workspace-overview__checkbox"
            />
            Enable auto-save
          </label>
          
          <div class="workspace-overview__setting-actions">
            <button
              class="workspace-overview__setting-btn"
              @click="saveSettings"
            >
              Save Settings
            </button>
            <button
              class="workspace-overview__setting-btn workspace-overview__setting-btn--secondary"
              @click="resetSettings"
            >
              Reset
            </button>
          </div>
        </div>
      </div>
    </div>

    <!-- Statistics Overview -->
    <div class="workspace-overview__stats" data-testid="stats-overview">
      <div class="workspace-overview__stat-cards">
        <div
          v-for="stat in mainStats"
          :key="stat.label"
          class="workspace-overview__stat-card"
          :class="`workspace-overview__stat-card--${stat.type}`"
          @click="handleStatClick(stat.type)"
        >
          <div class="workspace-overview__stat-icon">{{ stat.icon }}</div>
          <div class="workspace-overview__stat-content">
            <div class="workspace-overview__stat-value">{{ stat.value }}</div>
            <div class="workspace-overview__stat-label">{{ stat.label }}</div>
            <div v-if="stat.change" class="workspace-overview__stat-change" :class="stat.changeType">
              {{ stat.change }}
            </div>
          </div>
        </div>
      </div>
    </div>

    <!-- Quick Actions -->
    <div class="workspace-overview__quick-actions" data-testid="quick-actions">
      <h3 class="workspace-overview__section-title">Quick Actions</h3>
      <div class="workspace-overview__action-grid">
        <button
          class="workspace-overview__quick-action"
          @click="handleCreateAgent"
        >
          <span class="workspace-overview__quick-action-icon">🤖</span>
          <span class="workspace-overview__quick-action-label">Create Agent</span>
        </button>
        
        <button
          class="workspace-overview__quick-action"
          @click="handleCreateArtifact"
        >
          <span class="workspace-overview__quick-action-icon">📄</span>
          <span class="workspace-overview__quick-action-label">New Artifact</span>
        </button>
        
        <button
          class="workspace-overview__quick-action"
          @click="handleViewGraph"
        >
          <span class="workspace-overview__quick-action-icon">🕸️</span>
          <span class="workspace-overview__quick-action-label">View Graph</span>
        </button>
        
        <button
          class="workspace-overview__quick-action"
          @click="handleStartChat"
        >
          <span class="workspace-overview__quick-action-icon">💬</span>
          <span class="workspace-overview__quick-action-label">Start Chat</span>
        </button>
      </div>
    </div>

    <!-- Recent Activity -->
    <div class="workspace-overview__recent-activity" data-testid="recent-activity">
      <h3 class="workspace-overview__section-title">Recent Activity</h3>
      
      <div v-if="recentActivity.length === 0" class="workspace-overview__empty-activity">
        <div class="workspace-overview__empty-icon">📝</div>
        <div class="workspace-overview__empty-text">No recent activity</div>
      </div>
      
      <div v-else class="workspace-overview__activity-list">
        <div
          v-for="activity in recentActivity"
          :key="activity.id"
          class="workspace-overview__activity-item"
          :class="`workspace-overview__activity-item--${activity.type}`"
        >
          <div class="workspace-overview__activity-icon">{{ getActivityIcon(activity.type) }}</div>
          <div class="workspace-overview__activity-content">
            <div class="workspace-overview__activity-description">{{ activity.description }}</div>
            <div class="workspace-overview__activity-meta">
              <span class="workspace-overview__activity-time">{{ formatActivityTime(activity.timestamp) }}</span>
              <span v-if="activity.entityName" class="workspace-overview__activity-entity">
                {{ activity.entityName }}
              </span>
            </div>
          </div>
          <button
            v-if="activity.actionable"
            class="workspace-overview__activity-action"
            @click="handleActivityAction(activity)"
          >
            {{ activity.actionLabel }}
          </button>
        </div>
      </div>
    </div>

    <!-- Active Entities Preview -->
    <div class="workspace-overview__entities" data-testid="entities-preview">
      <div class="workspace-overview__entity-section">
        <div class="workspace-overview__entity-header">
          <h4 class="workspace-overview__entity-title">
            Recent Agents ({{ Object.values(workspace.agents).length }})
          </h4>
          <button
            class="workspace-overview__view-all"
            @click="handleViewAllAgents"
          >
            View All
          </button>
        </div>
        
        <div v-if="recentAgents.length === 0" class="workspace-overview__empty-entities">
          No agents created yet
        </div>
        
        <div v-else class="workspace-overview__entity-grid">
          <div
            v-for="agent in recentAgents"
            :key="agent.id"
            class="workspace-overview__entity-card"
            @click="handleAgentSelect(agent.id)"
          >
            <div class="workspace-overview__entity-avatar" :style="{ backgroundColor: agent.color }">
              {{ agent.template.icon }}
            </div>
            <div class="workspace-overview__entity-info">
              <div class="workspace-overview__entity-name">{{ agent.name }}</div>
              <div class="workspace-overview__entity-meta">{{ agent.template.name }}</div>
              <div class="workspace-overview__entity-status" :class="`status--${agent.status}`">
                {{ agent.status }}
              </div>
            </div>
          </div>
        </div>
      </div>

      <div class="workspace-overview__entity-section">
        <div class="workspace-overview__entity-header">
          <h4 class="workspace-overview__entity-title">
            Recent Artifacts ({{ Object.values(workspace.artifacts).length }})
          </h4>
          <button
            class="workspace-overview__view-all"
            @click="handleViewAllArtifacts"
          >
            View All
          </button>
        </div>
        
        <div v-if="recentArtifacts.length === 0" class="workspace-overview__empty-entities">
          No artifacts created yet
        </div>
        
        <div v-else class="workspace-overview__entity-grid">
          <div
            v-for="artifact in recentArtifacts"
            :key="artifact.id"
            class="workspace-overview__entity-card"
            @click="handleArtifactSelect(artifact.id)"
          >
            <div class="workspace-overview__entity-avatar workspace-overview__entity-avatar--artifact">
              {{ getArtifactIcon(artifact.type) }}
            </div>
            <div class="workspace-overview__entity-info">
              <div class="workspace-overview__entity-name">{{ artifact.name }}</div>
              <div class="workspace-overview__entity-meta">{{ getArtifactTypeLabel(artifact.type) }}</div>
              <div class="workspace-overview__entity-status">
                v{{ artifact.version }}
                <span v-if="artifact.isDirty" class="workspace-overview__dirty-indicator">●</span>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>

    <!-- Health & Performance -->
    <div class="workspace-overview__health" data-testid="health-section">
      <h3 class="workspace-overview__section-title">Workspace Health</h3>
      
      <div class="workspace-overview__health-indicators">
        <div class="workspace-overview__health-item">
          <div class="workspace-overview__health-label">Entity References</div>
          <div class="workspace-overview__health-status" :class="referenceHealth.status">
            {{ referenceHealth.message }}
          </div>
        </div>
        
        <div class="workspace-overview__health-item">
          <div class="workspace-overview__health-label">Agent Connectivity</div>
          <div class="workspace-overview__health-status" :class="connectivityHealth.status">
            {{ connectivityHealth.message }}
          </div>
        </div>
        
        <div class="workspace-overview__health-item">
          <div class="workspace-overview__health-label">Data Integrity</div>
          <div class="workspace-overview__health-status" :class="integrityHealth.status">
            {{ integrityHealth.message }}
          </div>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref, computed, watch, onMounted } from 'vue'
import type { Workspace, WorkspaceView } from '../../types/Workspace'
import type { UIAgent } from '../../types/Agent'
import type { UIArtifact } from '../../types/Artifact'
import { WorkspaceUtils, WorkspaceValidator } from '../../types/Workspace'

// Props
interface WorkspaceOverviewProps {
  workspace: Workspace
  recentActivity?: Array<{
    id: string
    type: 'agent_created' | 'artifact_created' | 'chat_started' | 'relationship_added' | 'change_applied'
    description: string
    timestamp: Date
    entityName?: string
    actionable?: boolean
    actionLabel?: string
  }>
  loading?: boolean
}

const props = withDefaults(defineProps<WorkspaceOverviewProps>(), {
  recentActivity: () => [],
  loading: false
})

// Events
interface WorkspaceOverviewEvents {
  'workspace:save': []
  'workspace:refresh': []
  'workspace:update': [updates: Record<string, any>]
  'view:change': [view: WorkspaceView]
  'agent:create': []
  'agent:select': [agentId: string]
  'artifact:create': []
  'artifact:select': [artifactId: string]
  'chat:start': []
  'activity:action': [activity: any]
}

const emit = defineEmits<WorkspaceOverviewEvents>()

// Reactive state
const showSettings = ref(false)
const saving = ref(false)

// Workspace settings (local state for editing)
const workspaceSettings = ref({
  name: props.workspace.name,
  description: props.workspace.description || '',
  autoSave: props.workspace.autoSave
})

// Computed properties
const mainStats = computed(() => {
  const stats = WorkspaceUtils.getWorkspaceStats(props.workspace)
  
  return [
    {
      type: 'agents',
      label: 'Agents',
      value: stats.agentCount,
      icon: '🤖',
      change: null,
      changeType: null
    },
    {
      type: 'artifacts',
      label: 'Artifacts',
      value: stats.artifactCount,
      icon: '📄',
      change: null,
      changeType: null
    },
    {
      type: 'relationships',
      label: 'Relationships',
      value: stats.relationshipCount,
      icon: '🔗',
      change: null,
      changeType: null
    },
    {
      type: 'chats',
      label: 'Active Chats',
      value: stats.activeChats,
      icon: '💬',
      change: null,
      changeType: null
    }
  ]
})

const recentAgents = computed(() => {
  return Object.values(props.workspace.agents)
    .sort((a, b) => b.lastActivity.getTime() - a.lastActivity.getTime())
    .slice(0, 6)
})

const recentArtifacts = computed(() => {
  return Object.values(props.workspace.artifacts)
    .sort((a, b) => b.lastModified.getTime() - a.lastModified.getTime())
    .slice(0, 6)
})

const referenceHealth = computed(() => {
  const errors = WorkspaceUtils.validateEntityReferences(props.workspace)
  
  if (errors.length === 0) {
    return { status: 'healthy', message: 'All references valid' }
  } else if (errors.length <= 3) {
    return { status: 'warning', message: `${errors.length} reference issues` }
  } else {
    return { status: 'error', message: `${errors.length} reference errors` }
  }
})

const connectivityHealth = computed(() => {
  const agentCount = Object.keys(props.workspace.agents).length
  const relationshipCount = props.workspace.relationships.length
  
  if (agentCount === 0) {
    return { status: 'neutral', message: 'No agents to connect' }
  }
  
  const maxPossibleConnections = agentCount * (agentCount - 1)
  const connectivityRatio = relationshipCount / maxPossibleConnections
  
  if (connectivityRatio > 0.5) {
    return { status: 'healthy', message: 'Highly connected' }
  } else if (connectivityRatio > 0.2) {
    return { status: 'warning', message: 'Moderately connected' }
  } else {
    return { status: 'error', message: 'Poorly connected' }
  }
})

const integrityHealth = computed(() => {
  const errors = WorkspaceValidator.validateWorkspace(props.workspace)
  
  if (errors.length === 0) {
    return { status: 'healthy', message: 'Data integrity good' }
  } else if (errors.length <= 2) {
    return { status: 'warning', message: `${errors.length} integrity issues` }
  } else {
    return { status: 'error', message: `${errors.length} integrity errors` }
  }
})

// Methods
const formatLastSaved = (date: Date) => {
  const now = new Date()
  const diff = now.getTime() - date.getTime()
  const minutes = Math.floor(diff / (1000 * 60))
  const hours = Math.floor(diff / (1000 * 60 * 60))
  const days = Math.floor(diff / (1000 * 60 * 60 * 24))

  if (minutes < 1) return 'just now'
  if (minutes < 60) return `${minutes}m ago`
  if (hours < 24) return `${hours}h ago`
  return `${days}d ago`
}

const formatActivityTime = (date: Date) => {
  return formatLastSaved(date)
}

const getActivityIcon = (type: string) => {
  const icons = {
    agent_created: '🤖',
    artifact_created: '📄',
    chat_started: '💬',
    relationship_added: '🔗',
    change_applied: '✅'
  }
  return icons[type as keyof typeof icons] || '📝'
}

const getArtifactIcon = (type: string) => {
  const icons = {
    markdown: '📝',
    json: '📊',
    text: '📄'
  }
  return icons[type as keyof typeof icons] || '📄'
}

const getArtifactTypeLabel = (type: string) => {
  const labels = {
    markdown: 'Markdown',
    json: 'JSON',
    text: 'Text'
  }
  return labels[type as keyof typeof labels] || type
}

const handleSave = async () => {
  saving.value = true
  
  try {
    emit('workspace:save')
    // Simulate save delay
    await new Promise(resolve => setTimeout(resolve, 1000))
  } finally {
    saving.value = false
  }
}

const handleRefresh = () => {
  emit('workspace:refresh')
}

const saveSettings = () => {
  const updates = {
    name: workspaceSettings.value.name,
    description: workspaceSettings.value.description,
    autoSave: workspaceSettings.value.autoSave
  }
  
  emit('workspace:update', updates)
  showSettings.value = false
}

const resetSettings = () => {
  workspaceSettings.value = {
    name: props.workspace.name,
    description: props.workspace.description || '',
    autoSave: props.workspace.autoSave
  }
}

const handleStatClick = (type: string) => {
  const viewMap = {
    agents: 'agents',
    artifacts: 'artifacts',
    relationships: 'graph',
    chats: 'chat'
  }
  
  const view = viewMap[type as keyof typeof viewMap]
  if (view) {
    emit('view:change', view as WorkspaceView)
  }
}

const handleCreateAgent = () => {
  emit('agent:create')
}

const handleCreateArtifact = () => {
  emit('artifact:create')
}

const handleViewGraph = () => {
  emit('view:change', 'graph')
}

const handleStartChat = () => {
  emit('chat:start')
}

const handleAgentSelect = (agentId: string) => {
  emit('agent:select', agentId)
}

const handleArtifactSelect = (artifactId: string) => {
  emit('artifact:select', artifactId)
}

const handleViewAllAgents = () => {
  emit('view:change', 'agents')
}

const handleViewAllArtifacts = () => {
  emit('view:change', 'artifacts')
}

const handleActivityAction = (activity: any) => {
  emit('activity:action', activity)
}

// Watchers
watch(() => props.workspace, (workspace) => {
  workspaceSettings.value = {
    name: workspace.name,
    description: workspace.description || '',
    autoSave: workspace.autoSave
  }
}, { deep: true })

// Lifecycle
onMounted(() => {
  // Initialize any setup needed
})
</script>

<style scoped>
.workspace-overview {
  display: flex;
  flex-direction: column;
  gap: 24px;
  padding: 24px;
  background: #f9fafb;
  min-height: 100vh;
}

.workspace-overview__header {
  display: flex;
  justify-content: space-between;
  align-items: flex-start;
  background: white;
  padding: 24px;
  border-radius: 12px;
  border: 1px solid #e5e7eb;
  box-shadow: 0 1px 3px rgba(0, 0, 0, 0.1);
}

.workspace-overview__title-section {
  flex: 1;
  min-width: 0;
}

.workspace-overview__title {
  margin: 0 0 8px 0;
  font-size: 28px;
  font-weight: 700;
  color: #111827;
}

.workspace-overview__subtitle {
  font-size: 16px;
  color: #6b7280;
  margin-bottom: 8px;
  line-height: 1.5;
}

.workspace-overview__meta {
  display: flex;
  gap: 16px;
  align-items: center;
  font-size: 14px;
  color: #9ca3af;
}

.workspace-overview__version {
  background: #e0e7ff;
  color: #3730a3;
  padding: 2px 8px;
  border-radius: 12px;
  font-weight: 500;
}

.workspace-overview__auto-save {
  background: #d1fae5;
  color: #065f46;
  padding: 2px 8px;
  border-radius: 12px;
  font-weight: 500;
}

.workspace-overview__actions {
  display: flex;
  gap: 8px;
  flex-shrink: 0;
}

.workspace-overview__action-btn {
  width: 40px;
  height: 40px;
  border: 1px solid #d1d5db;
  border-radius: 8px;
  background: white;
  cursor: pointer;
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: 16px;
  transition: all 0.2s ease;
}

.workspace-overview__action-btn:hover:not(:disabled) {
  background: #f3f4f6;
  border-color: #9ca3af;
  transform: translateY(-1px);
}

.workspace-overview__action-btn--primary {
  background: #6366f1;
  border-color: #6366f1;
  color: white;
}

.workspace-overview__action-btn--primary:hover:not(:disabled) {
  background: #5b21b6;
  border-color: #5b21b6;
}

.workspace-overview__action-btn:disabled {
  opacity: 0.5;
  cursor: not-allowed;
}

.workspace-overview__spinner {
  width: 16px;
  height: 16px;
  border: 2px solid rgba(255, 255, 255, 0.3);
  border-top: 2px solid white;
  border-radius: 50%;
  animation: spin 1s linear infinite;
}

.workspace-overview__settings {
  background: white;
  border-radius: 12px;
  border: 1px solid #e5e7eb;
  overflow: hidden;
}

.workspace-overview__settings-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 16px 20px;
  border-bottom: 1px solid #e5e7eb;
  background: #f8fafc;
}

.workspace-overview__settings-header h4 {
  margin: 0;
  font-size: 16px;
  font-weight: 600;
  color: #1f2937;
}

.workspace-overview__settings-close {
  background: none;
  border: none;
  cursor: pointer;
  font-size: 18px;
  color: #6b7280;
  padding: 4px;
  border-radius: 4px;
  transition: background 0.2s ease;
}

.workspace-overview__settings-close:hover {
  background: #e5e7eb;
}

.workspace-overview__settings-content {
  padding: 20px;
}

.workspace-overview__setting-group {
  display: flex;
  flex-direction: column;
  gap: 16px;
}

.workspace-overview__setting {
  display: flex;
  flex-direction: column;
  gap: 6px;
  font-size: 14px;
  color: #374151;
}

.workspace-overview__setting > span {
  font-weight: 500;
}

.workspace-overview__input,
.workspace-overview__textarea {
  padding: 8px 12px;
  border: 1px solid #d1d5db;
  border-radius: 6px;
  font-size: 14px;
  transition: border-color 0.2s ease;
}

.workspace-overview__input:focus,
.workspace-overview__textarea:focus {
  outline: none;
  border-color: #6366f1;
  box-shadow: 0 0 0 3px rgba(99, 102, 241, 0.1);
}

.workspace-overview__checkbox {
  margin-right: 8px;
}

.workspace-overview__setting-actions {
  display: flex;
  gap: 8px;
  margin-top: 8px;
}

.workspace-overview__setting-btn {
  padding: 8px 16px;
  border: 1px solid #6366f1;
  border-radius: 6px;
  background: #6366f1;
  color: white;
  cursor: pointer;
  font-size: 14px;
  font-weight: 500;
  transition: all 0.2s ease;
}

.workspace-overview__setting-btn:hover {
  background: #5b21b6;
  border-color: #5b21b6;
}

.workspace-overview__setting-btn--secondary {
  background: white;
  color: #374151;
  border-color: #d1d5db;
}

.workspace-overview__setting-btn--secondary:hover {
  background: #f3f4f6;
  border-color: #9ca3af;
}

.workspace-overview__stats {
  background: white;
  border-radius: 12px;
  border: 1px solid #e5e7eb;
  padding: 24px;
}

.workspace-overview__stat-cards {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(200px, 1fr));
  gap: 16px;
}

.workspace-overview__stat-card {
  display: flex;
  align-items: center;
  gap: 16px;
  padding: 20px;
  background: #f8fafc;
  border-radius: 8px;
  border: 1px solid #e2e8f0;
  cursor: pointer;
  transition: all 0.2s ease;
}

.workspace-overview__stat-card:hover {
  background: #f1f5f9;
  border-color: #cbd5e1;
  transform: translateY(-2px);
  box-shadow: 0 4px 12px rgba(0, 0, 0, 0.1);
}

.workspace-overview__stat-icon {
  font-size: 32px;
  opacity: 0.8;
}

.workspace-overview__stat-content {
  flex: 1;
}

.workspace-overview__stat-value {
  font-size: 28px;
  font-weight: 700;
  color: #1f2937;
  line-height: 1;
}

.workspace-overview__stat-label {
  font-size: 14px;
  color: #6b7280;
  font-weight: 500;
  margin-top: 4px;
}

.workspace-overview__section-title {
  margin: 0 0 16px 0;
  font-size: 20px;
  font-weight: 600;
  color: #1f2937;
}

.workspace-overview__quick-actions {
  background: white;
  border-radius: 12px;
  border: 1px solid #e5e7eb;
  padding: 24px;
}

.workspace-overview__action-grid {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(150px, 1fr));
  gap: 12px;
}

.workspace-overview__quick-action {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 8px;
  padding: 20px;
  background: #f8fafc;
  border: 1px solid #e2e8f0;
  border-radius: 8px;
  cursor: pointer;
  transition: all 0.2s ease;
}

.workspace-overview__quick-action:hover {
  background: #f1f5f9;
  border-color: #cbd5e1;
  transform: translateY(-2px);
}

.workspace-overview__quick-action-icon {
  font-size: 24px;
}

.workspace-overview__quick-action-label {
  font-size: 14px;
  font-weight: 500;
  color: #374151;
  text-align: center;
}

.workspace-overview__recent-activity {
  background: white;
  border-radius: 12px;
  border: 1px solid #e5e7eb;
  padding: 24px;
}

.workspace-overview__empty-activity {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 8px;
  padding: 40px;
  color: #9ca3af;
  text-align: center;
}

.workspace-overview__empty-icon {
  font-size: 32px;
  opacity: 0.5;
}

.workspace-overview__activity-list {
  display: flex;
  flex-direction: column;
  gap: 12px;
}

.workspace-overview__activity-item {
  display: flex;
  align-items: center;
  gap: 12px;
  padding: 12px;
  background: #f8fafc;
  border-radius: 8px;
  border: 1px solid #e2e8f0;
}

.workspace-overview__activity-icon {
  font-size: 16px;
  opacity: 0.8;
}

.workspace-overview__activity-content {
  flex: 1;
  min-width: 0;
}

.workspace-overview__activity-description {
  font-size: 14px;
  color: #374151;
  font-weight: 500;
}

.workspace-overview__activity-meta {
  display: flex;
  gap: 8px;
  align-items: center;
  font-size: 12px;
  color: #9ca3af;
  margin-top: 2px;
}

.workspace-overview__activity-action {
  padding: 4px 8px;
  background: #6366f1;
  color: white;
  border: none;
  border-radius: 4px;
  font-size: 12px;
  cursor: pointer;
  transition: background 0.2s ease;
}

.workspace-overview__activity-action:hover {
  background: #5b21b6;
}

.workspace-overview__entities {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 24px;
}

.workspace-overview__entity-section {
  background: white;
  border-radius: 12px;
  border: 1px solid #e5e7eb;
  padding: 24px;
}

.workspace-overview__entity-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 16px;
}

.workspace-overview__entity-title {
  margin: 0;
  font-size: 16px;
  font-weight: 600;
  color: #1f2937;
}

.workspace-overview__view-all {
  background: none;
  border: none;
  color: #6366f1;
  font-size: 14px;
  cursor: pointer;
  text-decoration: underline;
  transition: color 0.2s ease;
}

.workspace-overview__view-all:hover {
  color: #5b21b6;
}

.workspace-overview__empty-entities {
  padding: 40px;
  text-align: center;
  color: #9ca3af;
  font-style: italic;
}

.workspace-overview__entity-grid {
  display: flex;
  flex-direction: column;
  gap: 8px;
}

.workspace-overview__entity-card {
  display: flex;
  align-items: center;
  gap: 12px;
  padding: 12px;
  background: #f8fafc;
  border-radius: 8px;
  border: 1px solid #e2e8f0;
  cursor: pointer;
  transition: all 0.2s ease;
}

.workspace-overview__entity-card:hover {
  background: #f1f5f9;
  border-color: #cbd5e1;
}

.workspace-overview__entity-avatar {
  width: 32px;
  height: 32px;
  border-radius: 50%;
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: 14px;
  color: white;
  flex-shrink: 0;
}

.workspace-overview__entity-avatar--artifact {
  background: #6b7280;
}

.workspace-overview__entity-info {
  flex: 1;
  min-width: 0;
}

.workspace-overview__entity-name {
  font-size: 14px;
  font-weight: 500;
  color: #1f2937;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}

.workspace-overview__entity-meta {
  font-size: 12px;
  color: #6b7280;
}

.workspace-overview__entity-status {
  font-size: 11px;
  color: #9ca3af;
  display: flex;
  align-items: center;
  gap: 4px;
}

.workspace-overview__dirty-indicator {
  color: #f59e0b;
}

.status--idle { color: #10b981; }
.status--processing { color: #f59e0b; }
.status--error { color: #ef4444; }

.workspace-overview__health {
  background: white;
  border-radius: 12px;
  border: 1px solid #e5e7eb;
  padding: 24px;
}

.workspace-overview__health-indicators {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(200px, 1fr));
  gap: 16px;
}

.workspace-overview__health-item {
  padding: 16px;
  background: #f8fafc;
  border-radius: 8px;
  border: 1px solid #e2e8f0;
}

.workspace-overview__health-label {
  font-size: 14px;
  font-weight: 500;
  color: #374151;
  margin-bottom: 4px;
}

.workspace-overview__health-status {
  font-size: 13px;
  font-weight: 500;
  padding: 2px 6px;
  border-radius: 4px;
  display: inline-block;
}

.workspace-overview__health-status.healthy {
  background: #d1fae5;
  color: #065f46;
}

.workspace-overview__health-status.warning {
  background: #fef3c7;
  color: #92400e;
}

.workspace-overview__health-status.error {
  background: #fee2e2;
  color: #991b1b;
}

.workspace-overview__health-status.neutral {
  background: #f3f4f6;
  color: #374151;
}

@keyframes spin {
  to { transform: rotate(360deg); }
}

/* Responsive design */
@media (max-width: 1024px) {
  .workspace-overview__entities {
    grid-template-columns: 1fr;
  }
}

@media (max-width: 768px) {
  .workspace-overview {
    padding: 16px;
    gap: 16px;
  }
  
  .workspace-overview__header {
    flex-direction: column;
    gap: 16px;
    align-items: stretch;
  }
  
  .workspace-overview__stat-cards {
    grid-template-columns: 1fr;
  }
  
  .workspace-overview__action-grid {
    grid-template-columns: repeat(2, 1fr);
  }
  
  .workspace-overview__health-indicators {
    grid-template-columns: 1fr;
  }
}

/* Reduced motion */
@media (prefers-reduced-motion: reduce) {
  .workspace-overview__action-btn,
  .workspace-overview__stat-card,
  .workspace-overview__quick-action,
  .workspace-overview__entity-card {
    transition: none;
  }
  
  .workspace-overview__spinner {
    animation: none;
  }
}
</style>