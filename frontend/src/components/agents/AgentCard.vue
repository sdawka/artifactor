<template>
  <div
    :class="['agent-card', { selected: selected }]"
    :style="{ '--agent-color': agent.color }"
    :aria-label="`Agent card for ${agent.name}`"
    tabindex="0"
    data-testid="agent-card"
    @click="handleSelect"
    @keydown.enter="handleSelect"
    @keydown.space.prevent="handleSelect"
  >
    <!-- Header with name and status -->
    <div class="agent-card__header">
      <div class="agent-card__info">
        <h3 class="agent-card__name">{{ agent.name }}</h3>
        <div 
          :class="['agent-card__status', `status--${agent.status}`]"
          :aria-label="`Status: ${agent.status}`"
        >
          <span class="agent-card__status-indicator"></span>
          {{ getStatusText(agent.status) }}
        </div>
      </div>
      
      <!-- Action buttons -->
      <div class="agent-card__actions">
        <button
          class="agent-card__action-btn"
          data-testid="chat-button"
          :aria-label="`Start chat with ${agent.name}`"
          @click.stop="handleChat"
        >
          💬
        </button>
        <button
          class="agent-card__action-btn"
          data-testid="edit-button"
          :aria-label="`Edit ${agent.name}`"
          @click.stop="handleEdit"
        >
          ✏️
        </button>
        <button
          class="agent-card__action-btn agent-card__action-btn--danger"
          data-testid="delete-button"
          :aria-label="`Delete ${agent.name}`"
          @click.stop="handleDelete"
        >
          🗑️
        </button>
      </div>
    </div>

    <!-- Template info -->
    <div class="agent-card__template">
      <span class="agent-card__template-icon">{{ agent.template.icon }}</span>
      <span class="agent-card__template-name">{{ agent.template.name }}</span>
    </div>

    <!-- Capabilities -->
    <div class="agent-card__capabilities" v-if="agent.capabilities.length > 0">
      <div class="agent-card__capabilities-label">Capabilities:</div>
      <div class="agent-card__capability-tags">
        <span
          v-for="capability in agent.capabilities.slice(0, 3)"
          :key="capability"
          class="agent-card__capability-tag"
        >
          {{ capability }}
        </span>
        <span 
          v-if="agent.capabilities.length > 3" 
          class="agent-card__capability-tag agent-card__capability-tag--more"
        >
          +{{ agent.capabilities.length - 3 }}
        </span>
      </div>
    </div>

    <!-- Relationships (conditional) -->
    <div 
      v-if="showRelationships && agent.relationships.length > 0"
      class="agent-card__relationships"
      data-testid="relationships"
    >
      <div class="agent-card__relationships-label">Relationships:</div>
      <div class="agent-card__relationship-list">
        <div
          v-for="relationship in agent.relationships.slice(0, 2)"
          :key="relationship.id"
          class="agent-card__relationship"
        >
          <span class="agent-card__relationship-type">{{ getRelationshipIcon(relationship.type) }}</span>
          <span class="agent-card__relationship-target">{{ relationship.targetAgentId }}</span>
        </div>
        <div 
          v-if="agent.relationships.length > 2"
          class="agent-card__relationship agent-card__relationship--more"
        >
          +{{ agent.relationships.length - 2 }} more
        </div>
      </div>
    </div>

    <!-- Last activity -->
    <div class="agent-card__footer">
      <span class="agent-card__last-activity">
        Last active: {{ formatLastActivity(agent.lastActivity) }}
      </span>
    </div>
  </div>
</template>

<script setup lang="ts">
import { computed } from 'vue'
import type { UIAgent, AgentRelationshipType } from '../../types/Agent'

// Props
interface AgentCardProps {
  agent: UIAgent
  selected?: boolean
  showRelationships?: boolean
}

const props = withDefaults(defineProps<AgentCardProps>(), {
  selected: false,
  showRelationships: false
})

// Events
interface AgentCardEvents {
  select: [agentId: string]
  edit: [agentId: string]
  delete: [agentId: string]
  chat: [agentId: string]
}

const emit = defineEmits<AgentCardEvents>()

// Computed
const agentColor = computed(() => props.agent.color)

// Methods
const handleSelect = () => {
  emit('select', props.agent.id)
}

const handleEdit = () => {
  emit('edit', props.agent.id)
}

const handleDelete = () => {
  emit('delete', props.agent.id)
}

const handleChat = () => {
  emit('chat', props.agent.id)
}

const getStatusText = (status: string) => {
  const statusMap = {
    idle: 'Idle',
    processing: 'Processing',
    error: 'Error'
  }
  return statusMap[status as keyof typeof statusMap] || status
}

const getRelationshipIcon = (type: AgentRelationshipType) => {
  const iconMap = {
    collaborates: '🤝',
    reviews: '👁️',
    depends_on: '⬅️',
    notifies: '📢'
  }
  return iconMap[type] || '🔗'
}

const formatLastActivity = (date: Date) => {
  const now = new Date()
  const diff = now.getTime() - date.getTime()
  const minutes = Math.floor(diff / (1000 * 60))
  const hours = Math.floor(diff / (1000 * 60 * 60))
  const days = Math.floor(diff / (1000 * 60 * 60 * 24))

  if (minutes < 1) return 'Just now'
  if (minutes < 60) return `${minutes}m ago`
  if (hours < 24) return `${hours}h ago`
  return `${days}d ago`
}

// Validate required props
if (!props.agent) {
  throw new Error('Agent prop is required')
}

// Validate agent structure for better error messages
if (!props.agent.id || !props.agent.name || !props.agent.template) {
  console.warn('Agent missing required properties:', props.agent)
}
</script>

<style scoped>
.agent-card {
  --agent-color: #6366f1;
  
  background: white;
  border: 2px solid #e5e7eb;
  border-radius: 12px;
  padding: 16px;
  cursor: pointer;
  transition: all 0.2s ease;
  position: relative;
  min-height: 200px;
  display: flex;
  flex-direction: column;
}

.agent-card:hover {
  border-color: var(--agent-color);
  box-shadow: 0 4px 12px rgba(0, 0, 0, 0.1);
  transform: translateY(-2px);
}

.agent-card:focus {
  outline: none;
  border-color: var(--agent-color);
  box-shadow: 0 0 0 3px rgba(99, 102, 241, 0.1);
}

.agent-card.selected {
  border-color: var(--agent-color);
  background: rgba(99, 102, 241, 0.05);
  box-shadow: 0 0 0 3px rgba(99, 102, 241, 0.1);
}

.agent-card__header {
  display: flex;
  justify-content: space-between;
  align-items: flex-start;
  margin-bottom: 12px;
}

.agent-card__info {
  flex: 1;
  min-width: 0;
}

.agent-card__name {
  font-size: 18px;
  font-weight: 600;
  color: #1f2937;
  margin: 0 0 4px 0;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}

.agent-card__status {
  display: flex;
  align-items: center;
  gap: 6px;
  font-size: 12px;
  font-weight: 500;
  text-transform: uppercase;
  letter-spacing: 0.5px;
}

.agent-card__status-indicator {
  width: 8px;
  height: 8px;
  border-radius: 50%;
  background: #6b7280;
}

.status--idle .agent-card__status-indicator {
  background: #10b981;
}

.status--processing .agent-card__status-indicator {
  background: #f59e0b;
  animation: pulse 2s infinite;
}

.status--error .agent-card__status-indicator {
  background: #ef4444;
}

@keyframes pulse {
  0%, 100% { opacity: 1; }
  50% { opacity: 0.5; }
}

.agent-card__actions {
  display: flex;
  gap: 4px;
  margin-left: 8px;
}

.agent-card__action-btn {
  width: 32px;
  height: 32px;
  border: none;
  border-radius: 6px;
  background: #f3f4f6;
  cursor: pointer;
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: 14px;
  transition: all 0.2s ease;
}

.agent-card__action-btn:hover {
  background: #e5e7eb;
  transform: scale(1.1);
}

.agent-card__action-btn--danger:hover {
  background: #fee2e2;
}

.agent-card__template {
  display: flex;
  align-items: center;
  gap: 8px;
  padding: 8px 12px;
  background: #f8fafc;
  border-radius: 8px;
  margin-bottom: 12px;
}

.agent-card__template-icon {
  font-size: 16px;
}

.agent-card__template-name {
  font-size: 14px;
  color: #6b7280;
  font-weight: 500;
}

.agent-card__capabilities {
  margin-bottom: 12px;
}

.agent-card__capabilities-label {
  font-size: 12px;
  color: #6b7280;
  font-weight: 500;
  margin-bottom: 6px;
}

.agent-card__capability-tags {
  display: flex;
  flex-wrap: wrap;
  gap: 4px;
}

.agent-card__capability-tag {
  padding: 2px 8px;
  background: var(--agent-color);
  color: white;
  border-radius: 12px;
  font-size: 11px;
  font-weight: 500;
}

.agent-card__capability-tag--more {
  background: #6b7280;
}

.agent-card__relationships {
  margin-bottom: 12px;
}

.agent-card__relationships-label {
  font-size: 12px;
  color: #6b7280;
  font-weight: 500;
  margin-bottom: 6px;
}

.agent-card__relationship-list {
  display: flex;
  flex-direction: column;
  gap: 4px;
}

.agent-card__relationship {
  display: flex;
  align-items: center;
  gap: 6px;
  font-size: 12px;
  color: #4b5563;
}

.agent-card__relationship-type {
  font-size: 14px;
}

.agent-card__relationship--more {
  color: #6b7280;
  font-style: italic;
}

.agent-card__footer {
  margin-top: auto;
  padding-top: 8px;
  border-top: 1px solid #f3f4f6;
}

.agent-card__last-activity {
  font-size: 11px;
  color: #9ca3af;
}

/* Responsive design */
@media (max-width: 640px) {
  .agent-card {
    padding: 12px;
  }
  
  .agent-card__name {
    font-size: 16px;
  }
  
  .agent-card__actions {
    flex-direction: column;
  }
  
  .agent-card__action-btn {
    width: 28px;
    height: 28px;
    font-size: 12px;
  }
}

/* High contrast mode */
@media (prefers-contrast: high) {
  .agent-card {
    border-width: 3px;
  }
  
  .agent-card__status-indicator {
    border: 2px solid #000;
  }
}

/* Reduced motion */
@media (prefers-reduced-motion: reduce) {
  .agent-card {
    transition: none;
  }
  
  .agent-card__action-btn {
    transition: none;
  }
  
  .status--processing .agent-card__status-indicator {
    animation: none;
  }
}
</style>