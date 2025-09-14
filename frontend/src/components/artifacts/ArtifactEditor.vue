<template>
  <div class="artifact-editor" data-testid="artifact-editor">
    <!-- Header -->
    <div class="artifact-editor__header">
      <div class="artifact-editor__title-section">
        <h3 class="artifact-editor__title">{{ artifact.name }}</h3>
        <div class="artifact-editor__info">
          <span class="artifact-editor__type">{{ getTypeLabel(artifact.type) }}</span>
          <span class="artifact-editor__version">v{{ artifact.version }}</span>
          <span v-if="artifact.isDirty" class="artifact-editor__dirty">●</span>
          <span class="artifact-editor__modified">
            Modified {{ formatModifiedTime(artifact.lastModified) }}
          </span>
        </div>
      </div>
      
      <div class="artifact-editor__actions">
        <button
          v-if="hasUndoRedo"
          class="artifact-editor__action-btn"
          :disabled="!canUndo"
          :aria-label="'Undo'"
          @click="handleUndo"
        >
          ↶
        </button>
        <button
          v-if="hasUndoRedo"
          class="artifact-editor__action-btn"
          :disabled="!canRedo"
          :aria-label="'Redo'"
          @click="handleRedo"
        >
          ↷
        </button>
        <button
          class="artifact-editor__action-btn"
          :aria-label="'Settings'"
          @click="showSettings = !showSettings"
        >
          ⚙️
        </button>
        <button
          class="artifact-editor__action-btn"
          :disabled="!artifact.isDirty || saving"
          :aria-label="'Save'"
          data-testid="save-button"
          @click="handleSave"
        >
          <span v-if="saving" class="artifact-editor__spinner"></span>
          <span v-else>💾</span>
        </button>
        <button
          class="artifact-editor__action-btn"
          :aria-label="'Close'"
          @click="handleClose"
        >
          ✕
        </button>
      </div>
    </div>

    <!-- Settings panel (collapsible) -->
    <div v-if="showSettings" class="artifact-editor__settings" data-testid="settings-panel">
      <div class="artifact-editor__setting-group">
        <label class="artifact-editor__setting">
          <span>Theme:</span>
          <select v-model="editorSettings.theme" class="artifact-editor__select">
            <option value="vs">Light</option>
            <option value="vs-dark">Dark</option>
            <option value="hc-black">High Contrast</option>
          </select>
        </label>
        
        <label class="artifact-editor__setting">
          <span>Font Size:</span>
          <input
            v-model.number="editorSettings.fontSize"
            type="range"
            min="10"
            max="24"
            class="artifact-editor__range"
          />
          <span>{{ editorSettings.fontSize }}px</span>
        </label>
        
        <label class="artifact-editor__setting">
          <input
            v-model="editorSettings.wordWrap"
            type="checkbox"
            class="artifact-editor__checkbox"
          />
          Word Wrap
        </label>
        
        <label class="artifact-editor__setting">
          <input
            v-model="editorSettings.minimap"
            type="checkbox"
            class="artifact-editor__checkbox"
          />
          Show Minimap
        </label>
        
        <label class="artifact-editor__setting">
          <input
            v-model="editorSettings.lineNumbers"
            type="checkbox"
            class="artifact-editor__checkbox"
          />
          Line Numbers
        </label>
      </div>
    </div>

    <!-- Pending changes notification -->
    <div 
      v-if="pendingChanges.length > 0" 
      class="artifact-editor__pending-changes"
      data-testid="pending-changes"
    >
      <div class="artifact-editor__pending-header">
        <span class="artifact-editor__pending-icon">🔄</span>
        <span class="artifact-editor__pending-text">
          {{ pendingChanges.length }} pending change{{ pendingChanges.length === 1 ? '' : 's' }} from agents
        </span>
        <button
          class="artifact-editor__pending-toggle"
          @click="showPendingDetails = !showPendingDetails"
        >
          {{ showPendingDetails ? '▼' : '▶' }}
        </button>
      </div>
      
      <div v-if="showPendingDetails" class="artifact-editor__pending-details">
        <div
          v-for="change in pendingChanges"
          :key="change.id"
          class="artifact-editor__pending-change"
        >
          <div class="artifact-editor__change-header">
            <span class="artifact-editor__change-agent">{{ getAgentName(change.agentId) }}</span>
            <span class="artifact-editor__change-confidence">
              {{ Math.round(change.confidence * 100) }}% confidence
            </span>
            <span class="artifact-editor__change-time">
              {{ formatChangeTime(change.createdAt) }}
            </span>
          </div>
          <div class="artifact-editor__change-reason">{{ change.reason }}</div>
          <div class="artifact-editor__change-preview">
            <pre>{{ change.preview }}</pre>
          </div>
          <div class="artifact-editor__change-actions">
            <button
              class="artifact-editor__change-btn artifact-editor__change-btn--approve"
              @click="handleApproveChange(change.id)"
            >
              ✓ Apply
            </button>
            <button
              class="artifact-editor__change-btn artifact-editor__change-btn--reject"
              @click="handleRejectChange(change.id)"
            >
              ✗ Reject
            </button>
          </div>
        </div>
      </div>
    </div>

    <!-- Monaco Editor Container -->
    <div 
      ref="editorContainer"
      class="artifact-editor__monaco"
      data-testid="monaco-editor"
      :class="{ 'artifact-editor__monaco--loading': loading }"
    >
      <!-- Loading state -->
      <div v-if="loading" class="artifact-editor__loading">
        <span class="artifact-editor__loading-spinner"></span>
        Loading editor...
      </div>
      
      <!-- Error state -->
      <div v-else-if="error" class="artifact-editor__error">
        <span class="artifact-editor__error-icon">⚠️</span>
        <div class="artifact-editor__error-content">
          <div class="artifact-editor__error-title">Failed to load editor</div>
          <div class="artifact-editor__error-message">{{ error }}</div>
          <button
            class="artifact-editor__error-retry"
            @click="handleRetryLoad"
          >
            Retry
          </button>
        </div>
      </div>
      
      <!-- Editor will be mounted here -->
    </div>

    <!-- Status bar -->
    <div class="artifact-editor__status-bar">
      <div class="artifact-editor__status-left">
        <span v-if="cursorPosition" class="artifact-editor__cursor-position">
          Ln {{ cursorPosition.lineNumber }}, Col {{ cursorPosition.column }}
        </span>
        <span v-if="selection" class="artifact-editor__selection">
          ({{ selection.selectionStartLineNumber }},{{ selection.selectionStartColumn }} - 
          {{ selection.endLineNumber }},{{ selection.endColumn }})
        </span>
      </div>
      
      <div class="artifact-editor__status-right">
        <span class="artifact-editor__encoding">UTF-8</span>
        <span class="artifact-editor__language">{{ getLanguage(artifact.type) }}</span>
        <span v-if="isValidContent" class="artifact-editor__validation">✓ Valid</span>
        <span v-else class="artifact-editor__validation artifact-editor__validation--invalid">✗ Invalid</span>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref, computed, watch, onMounted, onUnmounted, nextTick } from 'vue'
import * as monaco from 'monaco-editor'
import type { UIArtifact, PendingChange, UpdateArtifactParams } from '../../types/Artifact'
import { ArtifactValidator } from '../../types/Artifact'

// Props
interface ArtifactEditorProps {
  artifact: UIArtifact
  loading?: boolean
  readonly?: boolean
  agents?: Array<{ id: string; name: string }>
}

const props = withDefaults(defineProps<ArtifactEditorProps>(), {
  loading: false,
  readonly: false,
  agents: () => []
})

// Events
interface ArtifactEditorEvents {
  'content:change': [content: string]
  'artifact:save': [artifactId: string, content: string]
  'artifact:close': [artifactId: string]
  'change:approve': [changeId: string]
  'change:reject': [changeId: string]
}

const emit = defineEmits<ArtifactEditorEvents>()

// Reactive state
const editorContainer = ref<HTMLDivElement>()
const showSettings = ref(false)
const showPendingDetails = ref(false)
const saving = ref(false)
const error = ref('')
const editor = ref<monaco.editor.IStandaloneCodeEditor>()
const cursorPosition = ref<monaco.Position>()
const selection = ref<monaco.Selection>()

// Editor settings
const editorSettings = ref({
  theme: 'vs' as 'vs' | 'vs-dark' | 'hc-black',
  fontSize: 14,
  wordWrap: true,
  minimap: true,
  lineNumbers: true
})

// Computed properties
const pendingChanges = computed(() => props.artifact.pendingChanges || [])

const hasUndoRedo = computed(() => !!editor.value)

const canUndo = computed(() => {
  return editor.value?.getModel()?.canUndo() ?? false
})

const canRedo = computed(() => {
  return editor.value?.getModel()?.canRedo() ?? false
})

const isValidContent = computed(() => {
  if (!editor.value) return true
  const content = editor.value.getValue()
  return ArtifactValidator.validateContent(content, props.artifact.type)
})

// Methods
const getTypeLabel = (type: string) => {
  const labels = {
    markdown: 'Markdown',
    json: 'JSON',
    text: 'Text'
  }
  return labels[type as keyof typeof labels] || type
}

const getLanguage = (type: string) => {
  const languages = {
    markdown: 'Markdown',
    json: 'JSON',
    text: 'Plain Text'
  }
  return languages[type as keyof typeof languages] || 'Text'
}

const getMonacoLanguage = (type: string) => {
  const monacoLanguages = {
    markdown: 'markdown',
    json: 'json',
    text: 'plaintext'
  }
  return monacoLanguages[type as keyof typeof monacoLanguages] || 'plaintext'
}

const formatModifiedTime = (date: Date) => {
  const now = new Date()
  const diff = now.getTime() - date.getTime()
  const minutes = Math.floor(diff / (1000 * 60))
  const hours = Math.floor(diff / (1000 * 60 * 60))
  const days = Math.floor(diff / (1000 * 60 * 60 * 24))

  if (minutes < 1) return 'now'
  if (minutes < 60) return `${minutes}m ago`
  if (hours < 24) return `${hours}h ago`
  return `${days}d ago`
}

const formatChangeTime = (date: Date) => {
  return formatModifiedTime(date)
}

const getAgentName = (agentId: string) => {
  const agent = props.agents.find(a => a.id === agentId)
  return agent?.name || agentId
}

const initializeEditor = async () => {
  if (!editorContainer.value) return

  try {
    error.value = ''
    
    // Create Monaco editor instance
    editor.value = monaco.editor.create(editorContainer.value, {
      value: props.artifact.content,
      language: getMonacoLanguage(props.artifact.type),
      theme: editorSettings.value.theme,
      fontSize: editorSettings.value.fontSize,
      wordWrap: editorSettings.value.wordWrap ? 'on' : 'off',
      minimap: { enabled: editorSettings.value.minimap },
      lineNumbers: editorSettings.value.lineNumbers ? 'on' : 'off',
      readOnly: props.readonly,
      automaticLayout: true,
      scrollBeyondLastLine: false,
      renderWhitespace: 'selection',
      folding: true,
      renderLineHighlight: 'line',
      selectionHighlight: true,
      occurrencesHighlight: true,
      contextmenu: true,
      mouseWheelZoom: true
    })

    // Set up event listeners
    editor.value.onDidChangeModelContent(() => {
      if (editor.value) {
        const content = editor.value.getValue()
        emit('content:change', content)
      }
    })

    editor.value.onDidChangeCursorPosition((e) => {
      cursorPosition.value = e.position
    })

    editor.value.onDidChangeCursorSelection((e) => {
      selection.value = e.selection
    })

    // Add custom commands
    editor.value.addCommand(monaco.KeyMod.CtrlCmd | monaco.KeyCode.KeyS, () => {
      handleSave()
    })

    // Focus editor
    editor.value.focus()
    
  } catch (err) {
    error.value = err instanceof Error ? err.message : 'Failed to initialize editor'
    console.error('Monaco editor initialization failed:', err)
  }
}

const handleSave = async () => {
  if (!editor.value || saving.value) return
  
  saving.value = true
  
  try {
    const content = editor.value.getValue()
    emit('artifact:save', props.artifact.id, content)
    
    // Add artificial delay for UX
    await new Promise(resolve => setTimeout(resolve, 500))
  } finally {
    saving.value = false
  }
}

const handleClose = () => {
  emit('artifact:close', props.artifact.id)
}

const handleUndo = () => {
  editor.value?.getModel()?.undo()
}

const handleRedo = () => {
  editor.value?.getModel()?.redo()
}

const handleRetryLoad = () => {
  error.value = ''
  nextTick(() => {
    initializeEditor()
  })
}

const handleApproveChange = (changeId: string) => {
  emit('change:approve', changeId)
}

const handleRejectChange = (changeId: string) => {
  emit('change:reject', changeId)
}

const updateEditorSettings = () => {
  if (!editor.value) return

  editor.value.updateOptions({
    theme: editorSettings.value.theme,
    fontSize: editorSettings.value.fontSize,
    wordWrap: editorSettings.value.wordWrap ? 'on' : 'off',
    minimap: { enabled: editorSettings.value.minimap },
    lineNumbers: editorSettings.value.lineNumbers ? 'on' : 'off'
  })
}

const resizeEditor = () => {
  if (editor.value) {
    editor.value.layout()
  }
}

// Watchers
watch(() => props.artifact.content, (newContent) => {
  if (editor.value && editor.value.getValue() !== newContent) {
    editor.value.setValue(newContent)
  }
})

watch(editorSettings, () => {
  updateEditorSettings()
}, { deep: true })

// Lifecycle
onMounted(() => {
  nextTick(() => {
    if (!props.loading) {
      initializeEditor()
    }
  })
  
  // Handle window resize
  window.addEventListener('resize', resizeEditor)
})

onUnmounted(() => {
  window.removeEventListener('resize', resizeEditor)
  
  if (editor.value) {
    editor.value.dispose()
  }
})

// Watch for loading state changes
watch(() => props.loading, (loading) => {
  if (!loading && !editor.value) {
    nextTick(() => {
      initializeEditor()
    })
  }
})
</script>

<style scoped>
.artifact-editor {
  display: flex;
  flex-direction: column;
  height: 100%;
  background: white;
  border-radius: 8px;
  overflow: hidden;
  border: 1px solid #e5e7eb;
}

.artifact-editor__header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 12px 16px;
  border-bottom: 1px solid #e5e7eb;
  background: #f8fafc;
}

.artifact-editor__title-section {
  display: flex;
  flex-direction: column;
  gap: 4px;
  min-width: 0;
  flex: 1;
}

.artifact-editor__title {
  margin: 0;
  font-size: 16px;
  font-weight: 600;
  color: #1f2937;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}

.artifact-editor__info {
  display: flex;
  align-items: center;
  gap: 8px;
  font-size: 12px;
  color: #6b7280;
}

.artifact-editor__type {
  background: #e0e7ff;
  color: #3730a3;
  padding: 2px 6px;
  border-radius: 8px;
  font-weight: 500;
}

.artifact-editor__version {
  font-weight: 500;
}

.artifact-editor__dirty {
  color: #f59e0b;
  font-size: 16px;
  line-height: 1;
}

.artifact-editor__actions {
  display: flex;
  gap: 4px;
  flex-shrink: 0;
}

.artifact-editor__action-btn {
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

.artifact-editor__action-btn:hover:not(:disabled) {
  background: #e5e7eb;
  transform: scale(1.05);
}

.artifact-editor__action-btn:disabled {
  opacity: 0.5;
  cursor: not-allowed;
}

.artifact-editor__spinner {
  width: 14px;
  height: 14px;
  border: 2px solid #e5e7eb;
  border-top: 2px solid #6366f1;
  border-radius: 50%;
  animation: spin 1s linear infinite;
}

.artifact-editor__settings {
  padding: 12px 16px;
  background: #f1f5f9;
  border-bottom: 1px solid #e5e7eb;
}

.artifact-editor__setting-group {
  display: flex;
  gap: 16px;
  flex-wrap: wrap;
  align-items: center;
}

.artifact-editor__setting {
  display: flex;
  align-items: center;
  gap: 6px;
  font-size: 14px;
  color: #4b5563;
}

.artifact-editor__select {
  padding: 2px 6px;
  border: 1px solid #d1d5db;
  border-radius: 4px;
  font-size: 12px;
  background: white;
}

.artifact-editor__range {
  width: 60px;
}

.artifact-editor__checkbox {
  margin: 0;
}

.artifact-editor__pending-changes {
  background: #fef3c7;
  border-bottom: 1px solid #f59e0b;
}

.artifact-editor__pending-header {
  display: flex;
  align-items: center;
  gap: 8px;
  padding: 8px 16px;
  cursor: pointer;
}

.artifact-editor__pending-icon {
  font-size: 16px;
}

.artifact-editor__pending-text {
  flex: 1;
  font-size: 14px;
  color: #92400e;
  font-weight: 500;
}

.artifact-editor__pending-toggle {
  background: none;
  border: none;
  cursor: pointer;
  font-size: 12px;
  color: #92400e;
  padding: 2px;
}

.artifact-editor__pending-details {
  border-top: 1px solid #f59e0b;
  background: #fffbeb;
}

.artifact-editor__pending-change {
  padding: 12px 16px;
  border-bottom: 1px solid #fde68a;
}

.artifact-editor__pending-change:last-child {
  border-bottom: none;
}

.artifact-editor__change-header {
  display: flex;
  gap: 8px;
  align-items: center;
  margin-bottom: 4px;
  font-size: 12px;
}

.artifact-editor__change-agent {
  font-weight: 600;
  color: #92400e;
}

.artifact-editor__change-confidence {
  background: #f3f4f6;
  color: #4b5563;
  padding: 2px 6px;
  border-radius: 8px;
}

.artifact-editor__change-time {
  color: #6b7280;
}

.artifact-editor__change-reason {
  font-size: 13px;
  color: #374151;
  margin-bottom: 8px;
  line-height: 1.4;
}

.artifact-editor__change-preview {
  background: #f8fafc;
  border: 1px solid #e2e8f0;
  border-radius: 4px;
  margin-bottom: 8px;
  overflow-x: auto;
}

.artifact-editor__change-preview pre {
  margin: 0;
  padding: 8px;
  font-family: 'Monaco', 'Menlo', 'Ubuntu Mono', monospace;
  font-size: 11px;
  line-height: 1.3;
  color: #1f2937;
}

.artifact-editor__change-actions {
  display: flex;
  gap: 6px;
}

.artifact-editor__change-btn {
  padding: 4px 8px;
  border: none;
  border-radius: 4px;
  font-size: 12px;
  cursor: pointer;
  transition: background 0.2s ease;
}

.artifact-editor__change-btn--approve {
  background: #10b981;
  color: white;
}

.artifact-editor__change-btn--approve:hover {
  background: #059669;
}

.artifact-editor__change-btn--reject {
  background: #ef4444;
  color: white;
}

.artifact-editor__change-btn--reject:hover {
  background: #dc2626;
}

.artifact-editor__monaco {
  flex: 1;
  position: relative;
  min-height: 400px;
}

.artifact-editor__monaco--loading {
  background: #f9fafb;
}

.artifact-editor__loading {
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 8px;
  height: 100%;
  color: #6b7280;
}

.artifact-editor__loading-spinner {
  width: 16px;
  height: 16px;
  border: 2px solid #e5e7eb;
  border-top: 2px solid #6366f1;
  border-radius: 50%;
  animation: spin 1s linear infinite;
}

.artifact-editor__error {
  display: flex;
  align-items: center;
  justify-content: center;
  height: 100%;
  padding: 40px;
}

.artifact-editor__error-icon {
  font-size: 24px;
  margin-right: 12px;
}

.artifact-editor__error-content {
  text-align: center;
}

.artifact-editor__error-title {
  font-size: 16px;
  font-weight: 600;
  color: #dc2626;
  margin-bottom: 4px;
}

.artifact-editor__error-message {
  font-size: 14px;
  color: #6b7280;
  margin-bottom: 12px;
}

.artifact-editor__error-retry {
  padding: 6px 12px;
  background: #6366f1;
  color: white;
  border: none;
  border-radius: 4px;
  font-size: 14px;
  cursor: pointer;
  transition: background 0.2s ease;
}

.artifact-editor__error-retry:hover {
  background: #5b21b6;
}

.artifact-editor__status-bar {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 4px 16px;
  background: #f8fafc;
  border-top: 1px solid #e5e7eb;
  font-size: 11px;
  color: #6b7280;
}

.artifact-editor__status-left,
.artifact-editor__status-right {
  display: flex;
  gap: 12px;
  align-items: center;
}

.artifact-editor__cursor-position,
.artifact-editor__selection,
.artifact-editor__encoding,
.artifact-editor__language {
  font-family: 'Monaco', 'Menlo', 'Ubuntu Mono', monospace;
}

.artifact-editor__validation {
  font-weight: 500;
  color: #10b981;
}

.artifact-editor__validation--invalid {
  color: #ef4444;
}

@keyframes spin {
  to { transform: rotate(360deg); }
}

/* Responsive design */
@media (max-width: 640px) {
  .artifact-editor__header {
    padding: 8px 12px;
  }
  
  .artifact-editor__title {
    font-size: 14px;
  }
  
  .artifact-editor__info {
    font-size: 11px;
    gap: 6px;
  }
  
  .artifact-editor__actions {
    gap: 2px;
  }
  
  .artifact-editor__action-btn {
    width: 28px;
    height: 28px;
    font-size: 12px;
  }
  
  .artifact-editor__setting-group {
    flex-direction: column;
    align-items: stretch;
    gap: 8px;
  }
  
  .artifact-editor__status-bar {
    padding: 4px 12px;
    font-size: 10px;
  }
  
  .artifact-editor__status-left,
  .artifact-editor__status-right {
    gap: 8px;
  }
}

/* Reduced motion */
@media (prefers-reduced-motion: reduce) {
  .artifact-editor__action-btn {
    transition: none;
  }
  
  .artifact-editor__spinner,
  .artifact-editor__loading-spinner {
    animation: none;
  }
}
</style>