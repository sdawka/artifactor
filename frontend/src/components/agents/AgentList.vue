<template>
  <div class="agent-list" data-testid="agent-list">
    <!-- Search and filter controls -->
    <div class="agent-list__controls">
      <div class="agent-list__search">
        <input
          v-model="searchQuery"
          type="text"
          placeholder="Search agents..."
          class="agent-list__search-input"
          data-testid="search-input"
          :aria-label="'Search agents'"
        />
        <span class="agent-list__search-icon">🔍</span>
      </div>

      <div class="agent-list__filters">
        <select
          v-model="statusFilter"
          class="agent-list__filter-select"
          data-testid="status-filter"
          :aria-label="'Filter by status'"
        >
          <option value="">All Status</option>
          <option value="idle">Idle</option>
          <option value="processing">Processing</option>
          <option value="error">Error</option>
        </select>

        <select
          v-model="templateFilter"
          class="agent-list__filter-select"
          data-testid="template-filter"
          :aria-label="'Filter by template'"
        >
          <option value="">All Templates</option>
          <option
            v-for="template in uniqueTemplates"
            :key="template.id"
            :value="template.id"
          >
            {{ template.name }}
          </option>
        </select>

        <button
          class="agent-list__filter-clear"
          data-testid="clear-filters"
          :aria-label="'Clear all filters'"
          @click="clearFilters"
          :disabled="!hasActiveFilters"
        >
          Clear Filters
        </button>
      </div>
    </div>

    <!-- Sort controls -->
    <div class="agent-list__sort">
      <label class="agent-list__sort-label">Sort by:</label>
      <select
        v-model="sortBy"
        class="agent-list__sort-select"
        data-testid="sort-select"
        :aria-label="'Sort agents by'"
      >
        <option value="name">Name</option>
        <option value="lastActivity">Last Activity</option>
        <option value="status">Status</option>
        <option value="template">Template</option>
      </select>
      <button
        class="agent-list__sort-order"
        data-testid="sort-order"
        :aria-label="`Sort ${sortOrder === 'asc' ? 'descending' : 'ascending'}`"
        @click="toggleSortOrder"
      >
        {{ sortOrder === 'asc' ? '↑' : '↓' }}
      </button>
    </div>

    <!-- Results summary -->
    <div class="agent-list__summary" data-testid="results-summary">
      Showing {{ filteredAgents.length }} of {{ agents.length }} agents
      <span v-if="hasActiveFilters" class="agent-list__filter-indicator">
        (filtered)
      </span>
    </div>

    <!-- Loading state -->
    <div v-if="loading" class="agent-list__loading" data-testid="loading">
      <span class="agent-list__loading-spinner"></span>
      Loading agents...
    </div>

    <!-- Empty state -->
    <div
      v-else-if="filteredAgents.length === 0 && !loading"
      class="agent-list__empty"
      data-testid="empty-state"
    >
      <div class="agent-list__empty-icon">🤖</div>
      <div class="agent-list__empty-title">
        {{ agents.length === 0 ? 'No agents yet' : 'No agents match your filters' }}
      </div>
      <div class="agent-list__empty-description">
        {{ agents.length === 0 
          ? 'Create your first agent to get started' 
          : 'Try adjusting your search or filters' 
        }}
      </div>
      <button
        v-if="hasActiveFilters"
        class="agent-list__empty-action"
        @click="clearFilters"
      >
        Clear Filters
      </button>
    </div>

    <!-- Agent grid -->
    <div
      v-else
      class="agent-list__grid"
      data-testid="agent-grid"
      :class="{ 'agent-list__grid--compact': viewMode === 'compact' }"
    >
      <AgentCard
        v-for="agent in paginatedAgents"
        :key="agent.id"
        :agent="agent"
        :selected="selectedAgentIds.includes(agent.id)"
        :show-relationships="showRelationships"
        @select="handleAgentSelect"
        @edit="handleAgentEdit"
        @delete="handleAgentDelete"
        @chat="handleAgentChat"
      />
    </div>

    <!-- Pagination -->
    <div
      v-if="totalPages > 1"
      class="agent-list__pagination"
      data-testid="pagination"
    >
      <button
        class="agent-list__page-btn"
        :disabled="currentPage === 1"
        @click="goToPage(currentPage - 1)"
        :aria-label="'Previous page'"
      >
        ←
      </button>
      
      <span class="agent-list__page-info">
        Page {{ currentPage }} of {{ totalPages }}
      </span>
      
      <button
        class="agent-list__page-btn"
        :disabled="currentPage === totalPages"
        @click="goToPage(currentPage + 1)"
        :aria-label="'Next page'"
      >
        →
      </button>
    </div>

    <!-- Bulk actions (when multiple selected) -->
    <div
      v-if="selectedAgentIds.length > 0"
      class="agent-list__bulk-actions"
      data-testid="bulk-actions"
    >
      <div class="agent-list__bulk-info">
        {{ selectedAgentIds.length }} agent{{ selectedAgentIds.length === 1 ? '' : 's' }} selected
      </div>
      <div class="agent-list__bulk-buttons">
        <button
          class="agent-list__bulk-btn"
          @click="clearSelection"
        >
          Clear Selection
        </button>
        <button
          class="agent-list__bulk-btn agent-list__bulk-btn--danger"
          @click="handleBulkDelete"
        >
          Delete Selected
        </button>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref, computed, onMounted, watch } from 'vue'
import type { UIAgent, AgentStatus } from '../../types/Agent'
import type { UITemplate } from '../../types/Template'
import AgentCard from './AgentCard.vue'

// Props
interface AgentListProps {
  agents: UIAgent[]
  loading?: boolean
  selectedAgentIds?: string[]
  showRelationships?: boolean
  viewMode?: 'grid' | 'compact'
  pageSize?: number
}

const props = withDefaults(defineProps<AgentListProps>(), {
  loading: false,
  selectedAgentIds: () => [],
  showRelationships: false,
  viewMode: 'grid',
  pageSize: 12
})

// Events
interface AgentListEvents {
  'agent:select': [agentId: string]
  'agent:edit': [agentId: string]
  'agent:delete': [agentId: string]
  'agent:chat': [agentId: string]
  'bulk:delete': [agentIds: string[]]
  'selection:change': [selectedIds: string[]]
}

const emit = defineEmits<AgentListEvents>()

// Reactive state
const searchQuery = ref('')
const statusFilter = ref<AgentStatus | ''>('')
const templateFilter = ref('')
const sortBy = ref<'name' | 'lastActivity' | 'status' | 'template'>('name')
const sortOrder = ref<'asc' | 'desc'>('asc')
const currentPage = ref(1)

// Computed properties
const uniqueTemplates = computed(() => {
  const templates = new Map<string, UITemplate>()
  props.agents.forEach(agent => {
    templates.set(agent.template.id, agent.template)
  })
  return Array.from(templates.values())
})

const hasActiveFilters = computed(() => {
  return searchQuery.value !== '' || 
         statusFilter.value !== '' || 
         templateFilter.value !== ''
})

const filteredAgents = computed(() => {
  let filtered = [...props.agents]

  // Apply search filter
  if (searchQuery.value) {
    const query = searchQuery.value.toLowerCase()
    filtered = filtered.filter(agent => 
      agent.name.toLowerCase().includes(query) ||
      agent.template.name.toLowerCase().includes(query) ||
      agent.capabilities.some(cap => cap.toLowerCase().includes(query))
    )
  }

  // Apply status filter
  if (statusFilter.value) {
    filtered = filtered.filter(agent => agent.status === statusFilter.value)
  }

  // Apply template filter
  if (templateFilter.value) {
    filtered = filtered.filter(agent => agent.template.id === templateFilter.value)
  }

  // Apply sorting
  filtered.sort((a, b) => {
    let comparison = 0
    
    switch (sortBy.value) {
      case 'name':
        comparison = a.name.localeCompare(b.name)
        break
      case 'lastActivity':
        comparison = b.lastActivity.getTime() - a.lastActivity.getTime()
        break
      case 'status':
        comparison = a.status.localeCompare(b.status)
        break
      case 'template':
        comparison = a.template.name.localeCompare(b.template.name)
        break
    }

    return sortOrder.value === 'asc' ? comparison : -comparison
  })

  return filtered
})

const totalPages = computed(() => {
  return Math.ceil(filteredAgents.value.length / props.pageSize)
})

const paginatedAgents = computed(() => {
  const start = (currentPage.value - 1) * props.pageSize
  const end = start + props.pageSize
  return filteredAgents.value.slice(start, end)
})

// Methods
const clearFilters = () => {
  searchQuery.value = ''
  statusFilter.value = ''
  templateFilter.value = ''
  currentPage.value = 1
}

const toggleSortOrder = () => {
  sortOrder.value = sortOrder.value === 'asc' ? 'desc' : 'asc'
}

const goToPage = (page: number) => {
  if (page >= 1 && page <= totalPages.value) {
    currentPage.value = page
  }
}

const handleAgentSelect = (agentId: string) => {
  emit('agent:select', agentId)
}

const handleAgentEdit = (agentId: string) => {
  emit('agent:edit', agentId)
}

const handleAgentDelete = (agentId: string) => {
  emit('agent:delete', agentId)
}

const handleAgentChat = (agentId: string) => {
  emit('agent:chat', agentId)
}

const handleBulkDelete = () => {
  if (props.selectedAgentIds.length > 0) {
    emit('bulk:delete', [...props.selectedAgentIds])
  }
}

const clearSelection = () => {
  emit('selection:change', [])
}

// Watchers
watch([searchQuery, statusFilter, templateFilter], () => {
  currentPage.value = 1
})

watch(() => props.selectedAgentIds, (newSelection) => {
  // Sync internal selection state if needed
}, { deep: true })

// Lifecycle
onMounted(() => {
  // Initialize any setup needed
})
</script>

<style scoped>
.agent-list {
  display: flex;
  flex-direction: column;
  gap: 16px;
  padding: 16px;
  max-width: 1200px;
  margin: 0 auto;
}

.agent-list__controls {
  display: flex;
  flex-direction: column;
  gap: 12px;
  padding: 16px;
  background: #f8fafc;
  border-radius: 8px;
  border: 1px solid #e2e8f0;
}

.agent-list__search {
  position: relative;
  max-width: 400px;
}

.agent-list__search-input {
  width: 100%;
  padding: 8px 12px 8px 36px;
  border: 1px solid #d1d5db;
  border-radius: 6px;
  font-size: 14px;
  background: white;
}

.agent-list__search-input:focus {
  outline: none;
  border-color: #6366f1;
  box-shadow: 0 0 0 3px rgba(99, 102, 241, 0.1);
}

.agent-list__search-icon {
  position: absolute;
  left: 12px;
  top: 50%;
  transform: translateY(-50%);
  color: #9ca3af;
  font-size: 14px;
}

.agent-list__filters {
  display: flex;
  gap: 12px;
  flex-wrap: wrap;
  align-items: center;
}

.agent-list__filter-select {
  padding: 6px 12px;
  border: 1px solid #d1d5db;
  border-radius: 6px;
  font-size: 14px;
  background: white;
  min-width: 120px;
}

.agent-list__filter-select:focus {
  outline: none;
  border-color: #6366f1;
  box-shadow: 0 0 0 3px rgba(99, 102, 241, 0.1);
}

.agent-list__filter-clear {
  padding: 6px 12px;
  background: #6b7280;
  color: white;
  border: none;
  border-radius: 6px;
  font-size: 14px;
  cursor: pointer;
  transition: background 0.2s ease;
}

.agent-list__filter-clear:hover:not(:disabled) {
  background: #4b5563;
}

.agent-list__filter-clear:disabled {
  background: #d1d5db;
  cursor: not-allowed;
}

.agent-list__sort {
  display: flex;
  align-items: center;
  gap: 8px;
  padding: 12px;
  background: #f1f5f9;
  border-radius: 6px;
}

.agent-list__sort-label {
  font-size: 14px;
  font-weight: 500;
  color: #4b5563;
}

.agent-list__sort-select {
  padding: 4px 8px;
  border: 1px solid #d1d5db;
  border-radius: 4px;
  font-size: 14px;
  background: white;
}

.agent-list__sort-order {
  width: 32px;
  height: 32px;
  border: 1px solid #d1d5db;
  border-radius: 4px;
  background: white;
  cursor: pointer;
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: 16px;
  transition: all 0.2s ease;
}

.agent-list__sort-order:hover {
  background: #f3f4f6;
  border-color: #9ca3af;
}

.agent-list__summary {
  font-size: 14px;
  color: #6b7280;
  padding: 8px 0;
}

.agent-list__filter-indicator {
  font-style: italic;
  color: #7c3aed;
}

.agent-list__loading {
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 8px;
  padding: 40px;
  color: #6b7280;
}

.agent-list__loading-spinner {
  width: 16px;
  height: 16px;
  border: 2px solid #e5e7eb;
  border-top: 2px solid #6366f1;
  border-radius: 50%;
  animation: spin 1s linear infinite;
}

@keyframes spin {
  to { transform: rotate(360deg); }
}

.agent-list__empty {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  padding: 60px 20px;
  text-align: center;
}

.agent-list__empty-icon {
  font-size: 48px;
  margin-bottom: 16px;
  opacity: 0.5;
}

.agent-list__empty-title {
  font-size: 18px;
  font-weight: 600;
  color: #1f2937;
  margin-bottom: 8px;
}

.agent-list__empty-description {
  font-size: 14px;
  color: #6b7280;
  margin-bottom: 16px;
}

.agent-list__empty-action {
  padding: 8px 16px;
  background: #6366f1;
  color: white;
  border: none;
  border-radius: 6px;
  font-size: 14px;
  cursor: pointer;
  transition: background 0.2s ease;
}

.agent-list__empty-action:hover {
  background: #5b21b6;
}

.agent-list__grid {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(280px, 1fr));
  gap: 16px;
}

.agent-list__grid--compact {
  grid-template-columns: repeat(auto-fill, minmax(220px, 1fr));
  gap: 12px;
}

.agent-list__pagination {
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 16px;
  padding: 16px;
}

.agent-list__page-btn {
  width: 36px;
  height: 36px;
  border: 1px solid #d1d5db;
  border-radius: 6px;
  background: white;
  cursor: pointer;
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: 16px;
  transition: all 0.2s ease;
}

.agent-list__page-btn:hover:not(:disabled) {
  background: #f3f4f6;
  border-color: #9ca3af;
}

.agent-list__page-btn:disabled {
  background: #f9fafb;
  color: #d1d5db;
  cursor: not-allowed;
}

.agent-list__page-info {
  font-size: 14px;
  color: #6b7280;
  font-weight: 500;
}

.agent-list__bulk-actions {
  position: fixed;
  bottom: 20px;
  left: 50%;
  transform: translateX(-50%);
  background: white;
  border: 1px solid #e5e7eb;
  border-radius: 8px;
  box-shadow: 0 10px 25px rgba(0, 0, 0, 0.15);
  padding: 12px 20px;
  display: flex;
  align-items: center;
  gap: 16px;
  z-index: 50;
}

.agent-list__bulk-info {
  font-size: 14px;
  color: #4b5563;
  font-weight: 500;
}

.agent-list__bulk-buttons {
  display: flex;
  gap: 8px;
}

.agent-list__bulk-btn {
  padding: 6px 12px;
  border: 1px solid #d1d5db;
  border-radius: 6px;
  font-size: 14px;
  cursor: pointer;
  transition: all 0.2s ease;
  background: white;
}

.agent-list__bulk-btn:hover {
  background: #f3f4f6;
}

.agent-list__bulk-btn--danger {
  border-color: #ef4444;
  color: #ef4444;
}

.agent-list__bulk-btn--danger:hover {
  background: #fee2e2;
}

/* Responsive design */
@media (max-width: 768px) {
  .agent-list {
    padding: 12px;
  }
  
  .agent-list__controls {
    padding: 12px;
  }
  
  .agent-list__filters {
    flex-direction: column;
    align-items: stretch;
  }
  
  .agent-list__filter-select {
    min-width: unset;
  }
  
  .agent-list__grid {
    grid-template-columns: 1fr;
  }
  
  .agent-list__bulk-actions {
    position: static;
    transform: none;
    margin: 16px 0;
    flex-direction: column;
    text-align: center;
  }
}

/* Reduced motion */
@media (prefers-reduced-motion: reduce) {
  .agent-list__loading-spinner {
    animation: none;
  }
  
  .agent-list__sort-order,
  .agent-list__page-btn,
  .agent-list__bulk-btn {
    transition: none;
  }
}
</style>