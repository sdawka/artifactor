<template>
  <div class="artifact-viewer" data-testid="artifact-viewer">
    <!-- Header -->
    <div class="artifact-viewer__header">
      <div class="artifact-viewer__title-section">
        <h3 class="artifact-viewer__title">{{ artifact.name }}</h3>
        <div class="artifact-viewer__meta">
          <span class="artifact-viewer__type">{{ getTypeLabel(artifact.type) }}</span>
          <span class="artifact-viewer__version">v{{ artifact.version }}</span>
          <span class="artifact-viewer__modified">
            Modified {{ formatModifiedTime(artifact.lastModified) }} by {{ getModifierName(artifact.modifiedBy) }}
          </span>
        </div>
      </div>
      
      <div class="artifact-viewer__actions">
        <button
          v-if="hasVersionHistory"
          class="artifact-viewer__action-btn"
          :class="{ 'artifact-viewer__action-btn--active': showHistory }"
          :aria-label="'Show version history'"
          @click="showHistory = !showHistory"
        >
          📜
        </button>
        <button
          v-if="canCompare"
          class="artifact-viewer__action-btn"
          :class="{ 'artifact-viewer__action-btn--active': showDiff }"
          :aria-label="'Show diff view'"
          data-testid="diff-toggle"
          @click="toggleDiffMode"
        >
          🔀
        </button>
        <button
          class="artifact-viewer__action-btn"
          :aria-label="'Copy content'"
          @click="handleCopy"
        >
          📋
        </button>
        <button
          v-if="canEdit"
          class="artifact-viewer__action-btn"
          :aria-label="'Edit artifact'"
          @click="handleEdit"
        >
          ✏️
        </button>
        <button
          class="artifact-viewer__action-btn"
          :aria-label="'Close viewer'"
          @click="handleClose"
        >
          ✕
        </button>
      </div>
    </div>

    <!-- Version History Sidebar -->
    <div v-if="showHistory" class="artifact-viewer__history" data-testid="version-history">
      <div class="artifact-viewer__history-header">
        <h4>Version History</h4>
        <button
          class="artifact-viewer__history-close"
          @click="showHistory = false"
        >
          ✕
        </button>
      </div>
      
      <div class="artifact-viewer__history-list">
        <div
          v-for="version in versionHistory"
          :key="version.version"
          class="artifact-viewer__history-item"
          :class="{ 'artifact-viewer__history-item--current': version.version === artifact.version }"
          @click="handleVersionSelect(version)"
        >
          <div class="artifact-viewer__history-version">v{{ version.version }}</div>
          <div class="artifact-viewer__history-time">{{ formatModifiedTime(version.timestamp) }}</div>
          <div class="artifact-viewer__history-modifier">{{ getModifierName(version.modifiedBy) }}</div>
          <div v-if="version.description" class="artifact-viewer__history-description">
            {{ version.description }}
          </div>
        </div>
      </div>
    </div>

    <!-- Content Area -->
    <div class="artifact-viewer__content" :class="{ 'artifact-viewer__content--with-history': showHistory }">
      <!-- Diff Mode -->
      <div v-if="showDiff && compareVersion" class="artifact-viewer__diff-container" data-testid="diff-view">
        <div class="artifact-viewer__diff-header">
          <div class="artifact-viewer__diff-controls">
            <select v-model="compareVersionNumber" class="artifact-viewer__version-select">
              <option value="">Select version to compare</option>
              <option
                v-for="version in availableVersions"
                :key="version.version"
                :value="version.version"
              >
                v{{ version.version }} - {{ formatModifiedTime(version.timestamp) }}
              </option>
            </select>
            <button
              class="artifact-viewer__diff-mode-btn"
              :class="{ 'artifact-viewer__diff-mode-btn--active': diffMode === 'side-by-side' }"
              @click="diffMode = diffMode === 'side-by-side' ? 'unified' : 'side-by-side'"
            >
              {{ diffMode === 'side-by-side' ? '📑' : '📄' }}
            </button>
          </div>
        </div>

        <!-- Side-by-side diff -->
        <div v-if="diffMode === 'side-by-side'" class="artifact-viewer__diff-side-by-side">
          <div class="artifact-viewer__diff-panel">
            <div class="artifact-viewer__diff-panel-header">
              v{{ compareVersion.version }} ({{ formatModifiedTime(compareVersion.timestamp) }})
            </div>
            <div class="artifact-viewer__diff-content">
              <pre class="artifact-viewer__diff-code">{{ compareVersion.content }}</pre>
            </div>
          </div>
          
          <div class="artifact-viewer__diff-panel">
            <div class="artifact-viewer__diff-panel-header">
              v{{ artifact.version }} (Current)
            </div>
            <div class="artifact-viewer__diff-content">
              <pre class="artifact-viewer__diff-code">{{ artifact.content }}</pre>
            </div>
          </div>
        </div>

        <!-- Unified diff -->
        <div v-else class="artifact-viewer__diff-unified">
          <div class="artifact-viewer__diff-stats">
            <span class="artifact-viewer__diff-stat artifact-viewer__diff-stat--additions">
              +{{ diffStats.additions }}
            </span>
            <span class="artifact-viewer__diff-stat artifact-viewer__diff-stat--deletions">
              -{{ diffStats.deletions }}
            </span>
          </div>
          <div class="artifact-viewer__diff-content">
            <div
              v-for="(line, index) in unifiedDiff"
              :key="index"
              :class="[
                'artifact-viewer__diff-line',
                `artifact-viewer__diff-line--${line.type}`
              ]"
            >
              <span class="artifact-viewer__diff-line-number">{{ line.lineNumber }}</span>
              <span class="artifact-viewer__diff-line-prefix">{{ line.prefix }}</span>
              <span class="artifact-viewer__diff-line-content">{{ line.content }}</span>
            </div>
          </div>
        </div>
      </div>

      <!-- Regular Content View -->
      <div v-else class="artifact-viewer__display">
        <!-- Rendered Content (for supported types) -->
        <div v-if="canRender" class="artifact-viewer__rendered" data-testid="rendered-content">
          <!-- Markdown rendering -->
          <div v-if="artifact.type === 'markdown'" class="artifact-viewer__markdown" v-html="renderedMarkdown"></div>
          
          <!-- JSON with syntax highlighting -->
          <div v-else-if="artifact.type === 'json'" class="artifact-viewer__json">
            <pre class="artifact-viewer__json-content">{{ formattedJson }}</pre>
          </div>
          
          <!-- Plain text -->
          <div v-else class="artifact-viewer__text">
            <pre class="artifact-viewer__text-content">{{ artifact.content }}</pre>
          </div>
        </div>

        <!-- Raw Content View -->
        <div v-else class="artifact-viewer__raw">
          <div class="artifact-viewer__raw-header">
            <span>Raw Content</span>
            <button
              class="artifact-viewer__toggle-render"
              @click="canRender = true"
            >
              Show Rendered
            </button>
          </div>
          <pre class="artifact-viewer__raw-content">{{ artifact.content }}</pre>
        </div>

        <!-- Content Navigation (for long content) -->
        <div v-if="hasContentNavigation" class="artifact-viewer__navigation">
          <div class="artifact-viewer__nav-header">Navigation</div>
          <div class="artifact-viewer__nav-items">
            <div
              v-for="heading in contentHeadings"
              :key="heading.id"
              class="artifact-viewer__nav-item"
              :class="`artifact-viewer__nav-item--level-${heading.level}`"
              @click="scrollToHeading(heading.id)"
            >
              {{ heading.text }}
            </div>
          </div>
        </div>
      </div>
    </div>

    <!-- Status Bar -->
    <div class="artifact-viewer__status-bar">
      <div class="artifact-viewer__status-left">
        <span class="artifact-viewer__content-stats">
          {{ getContentStats() }}
        </span>
        <span v-if="artifact.metadata && Object.keys(artifact.metadata).length > 0" class="artifact-viewer__metadata-indicator">
          Metadata available
        </span>
      </div>
      
      <div class="artifact-viewer__status-right">
        <span class="artifact-viewer__encoding">UTF-8</span>
        <span class="artifact-viewer__language">{{ getLanguage(artifact.type) }}</span>
        <span v-if="isValidContent" class="artifact-viewer__validation">✓ Valid</span>
        <span v-else class="artifact-viewer__validation artifact-viewer__validation--invalid">✗ Invalid</span>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref, computed, watch } from 'vue'
import type { UIArtifact, ArtifactType } from '../../types/Artifact'
import { ArtifactValidator } from '../../types/Artifact'

// Props
interface ArtifactViewerProps {
  artifact: UIArtifact
  canEdit?: boolean
  versionHistory?: Array<{
    version: number
    content: string
    timestamp: Date
    modifiedBy: string
    description?: string
  }>
  agents?: Array<{ id: string; name: string }>
}

const props = withDefaults(defineProps<ArtifactViewerProps>(), {
  canEdit: true,
  versionHistory: () => [],
  agents: () => []
})

// Events
interface ArtifactViewerEvents {
  'artifact:edit': [artifactId: string]
  'artifact:close': [artifactId: string]
  'version:select': [version: number]
}

const emit = defineEmits<ArtifactViewerEvents>()

// Reactive state
const showHistory = ref(false)
const showDiff = ref(false)
const canRender = ref(true)
const compareVersionNumber = ref<number>()
const diffMode = ref<'side-by-side' | 'unified'>('side-by-side')

// Computed properties
const hasVersionHistory = computed(() => props.versionHistory.length > 1)

const canCompare = computed(() => hasVersionHistory.value)

const compareVersion = computed(() => {
  if (!compareVersionNumber.value) return null
  return props.versionHistory.find(v => v.version === compareVersionNumber.value) || null
})

const availableVersions = computed(() => {
  return props.versionHistory.filter(v => v.version !== props.artifact.version)
})

const isValidContent = computed(() => {
  return ArtifactValidator.validateContent(props.artifact.content, props.artifact.type)
})

const renderedMarkdown = computed(() => {
  if (props.artifact.type !== 'markdown') return ''
  
  // Basic markdown rendering (in a real app, use a proper markdown library)
  let html = props.artifact.content
    .replace(/^### (.*$)/gim, '<h3>$1</h3>')
    .replace(/^## (.*$)/gim, '<h2>$1</h2>')
    .replace(/^# (.*$)/gim, '<h1>$1</h1>')
    .replace(/\*\*(.*)\*\*/gim, '<strong>$1</strong>')
    .replace(/\*(.*)\*/gim, '<em>$1</em>')
    .replace(/!\[([^\]]*)\]\(([^\)]*)\)/gim, '<img alt="$1" src="$2" />')
    .replace(/\[([^\]]*)\]\(([^\)]*)\)/gim, '<a href="$2">$1</a>')
    .replace(/\n/gim, '<br>')
  
  return html
})

const formattedJson = computed(() => {
  if (props.artifact.type !== 'json') return ''
  
  try {
    const parsed = JSON.parse(props.artifact.content)
    return JSON.stringify(parsed, null, 2)
  } catch {
    return props.artifact.content
  }
})

const contentHeadings = computed(() => {
  if (props.artifact.type !== 'markdown') return []
  
  const headings: Array<{ id: string; text: string; level: number }> = []
  const lines = props.artifact.content.split('\n')
  
  lines.forEach((line, index) => {
    const match = line.match(/^(#{1,6})\s+(.+)$/)
    if (match) {
      const level = match[1].length
      const text = match[2]
      const id = `heading-${index}`
      headings.push({ id, text, level })
    }
  })
  
  return headings
})

const hasContentNavigation = computed(() => {
  return contentHeadings.value.length > 2
})

const unifiedDiff = computed(() => {
  if (!compareVersion.value) return []
  
  const oldLines = compareVersion.value.content.split('\n')
  const newLines = props.artifact.content.split('\n')
  
  // Simple diff algorithm (in a real app, use a proper diff library)
  const diff: Array<{
    type: 'context' | 'addition' | 'deletion'
    lineNumber: string
    prefix: string
    content: string
  }> = []
  
  const maxLength = Math.max(oldLines.length, newLines.length)
  
  for (let i = 0; i < maxLength; i++) {
    const oldLine = oldLines[i]
    const newLine = newLines[i]
    
    if (oldLine === newLine) {
      diff.push({
        type: 'context',
        lineNumber: `${i + 1}`,
        prefix: ' ',
        content: oldLine || ''
      })
    } else {
      if (oldLine !== undefined) {
        diff.push({
          type: 'deletion',
          lineNumber: `${i + 1}`,
          prefix: '-',
          content: oldLine
        })
      }
      if (newLine !== undefined) {
        diff.push({
          type: 'addition',
          lineNumber: `${i + 1}`,
          prefix: '+',
          content: newLine
        })
      }
    }
  }
  
  return diff
})

const diffStats = computed(() => {
  const additions = unifiedDiff.value.filter(line => line.type === 'addition').length
  const deletions = unifiedDiff.value.filter(line => line.type === 'deletion').length
  
  return { additions, deletions }
})

// Methods
const getTypeLabel = (type: ArtifactType) => {
  const labels = {
    markdown: 'Markdown',
    json: 'JSON',
    text: 'Text'
  }
  return labels[type] || type
}

const getLanguage = (type: ArtifactType) => {
  const languages = {
    markdown: 'Markdown',
    json: 'JSON',
    text: 'Plain Text'
  }
  return languages[type] || 'Text'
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

const getModifierName = (modifier: string) => {
  if (modifier === 'user') return 'You'
  const agent = props.agents.find(a => a.id === modifier)
  return agent?.name || modifier
}

const getContentStats = () => {
  const content = props.artifact.content
  const lines = content.split('\n').length
  const chars = content.length
  const words = content.split(/\s+/).filter(word => word.length > 0).length
  
  return `${lines} lines, ${words} words, ${chars} characters`
}

const toggleDiffMode = () => {
  if (!showDiff.value) {
    showDiff.value = true
    if (availableVersions.value.length > 0 && !compareVersionNumber.value) {
      compareVersionNumber.value = availableVersions.value[0].version
    }
  } else {
    showDiff.value = false
  }
}

const handleEdit = () => {
  emit('artifact:edit', props.artifact.id)
}

const handleClose = () => {
  emit('artifact:close', props.artifact.id)
}

const handleCopy = async () => {
  try {
    await navigator.clipboard.writeText(props.artifact.content)
  } catch (err) {
    console.error('Failed to copy content:', err)
  }
}

const handleVersionSelect = (version: { version: number }) => {
  emit('version:select', version.version)
}

const scrollToHeading = (headingId: string) => {
  const element = document.getElementById(headingId)
  element?.scrollIntoView({ behavior: 'smooth' })
}

// Watchers
watch(() => compareVersionNumber.value, (newVersion) => {
  if (newVersion && !showDiff.value) {
    showDiff.value = true
  }
})
</script>

<style scoped>
.artifact-viewer {
  display: flex;
  flex-direction: column;
  height: 100%;
  background: white;
  border-radius: 8px;
  overflow: hidden;
  border: 1px solid #e5e7eb;
}

.artifact-viewer__header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 12px 16px;
  border-bottom: 1px solid #e5e7eb;
  background: #f8fafc;
}

.artifact-viewer__title-section {
  display: flex;
  flex-direction: column;
  gap: 4px;
  min-width: 0;
  flex: 1;
}

.artifact-viewer__title {
  margin: 0;
  font-size: 16px;
  font-weight: 600;
  color: #1f2937;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}

.artifact-viewer__meta {
  display: flex;
  align-items: center;
  gap: 8px;
  font-size: 12px;
  color: #6b7280;
}

.artifact-viewer__type {
  background: #e0e7ff;
  color: #3730a3;
  padding: 2px 6px;
  border-radius: 8px;
  font-weight: 500;
}

.artifact-viewer__version {
  font-weight: 500;
}

.artifact-viewer__actions {
  display: flex;
  gap: 4px;
  flex-shrink: 0;
}

.artifact-viewer__action-btn {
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

.artifact-viewer__action-btn:hover {
  background: #e5e7eb;
  transform: scale(1.05);
}

.artifact-viewer__action-btn--active {
  background: #6366f1;
  color: white;
}

.artifact-viewer__history {
  background: #f8fafc;
  border-right: 1px solid #e5e7eb;
  width: 300px;
  flex-shrink: 0;
  display: flex;
  flex-direction: column;
}

.artifact-viewer__history-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 12px 16px;
  border-bottom: 1px solid #e5e7eb;
}

.artifact-viewer__history-header h4 {
  margin: 0;
  font-size: 14px;
  font-weight: 600;
  color: #1f2937;
}

.artifact-viewer__history-close {
  background: none;
  border: none;
  cursor: pointer;
  font-size: 14px;
  color: #6b7280;
  padding: 4px;
  border-radius: 4px;
  transition: background 0.2s ease;
}

.artifact-viewer__history-close:hover {
  background: #e5e7eb;
}

.artifact-viewer__history-list {
  flex: 1;
  overflow-y: auto;
  padding: 8px;
}

.artifact-viewer__history-item {
  padding: 8px 12px;
  border-radius: 6px;
  cursor: pointer;
  margin-bottom: 4px;
  transition: background 0.2s ease;
}

.artifact-viewer__history-item:hover {
  background: #e5e7eb;
}

.artifact-viewer__history-item--current {
  background: #dbeafe;
  border: 1px solid #93c5fd;
}

.artifact-viewer__history-version {
  font-weight: 600;
  font-size: 14px;
  color: #1f2937;
}

.artifact-viewer__history-time,
.artifact-viewer__history-modifier {
  font-size: 12px;
  color: #6b7280;
}

.artifact-viewer__history-description {
  font-size: 12px;
  color: #4b5563;
  margin-top: 4px;
  font-style: italic;
}

.artifact-viewer__content {
  flex: 1;
  display: flex;
  overflow: hidden;
}

.artifact-viewer__content--with-history {
  /* Additional styles when history is shown */
}

.artifact-viewer__diff-container {
  flex: 1;
  display: flex;
  flex-direction: column;
  overflow: hidden;
}

.artifact-viewer__diff-header {
  padding: 12px 16px;
  border-bottom: 1px solid #e5e7eb;
  background: #f1f5f9;
}

.artifact-viewer__diff-controls {
  display: flex;
  gap: 8px;
  align-items: center;
}

.artifact-viewer__version-select {
  padding: 4px 8px;
  border: 1px solid #d1d5db;
  border-radius: 4px;
  font-size: 14px;
  background: white;
}

.artifact-viewer__diff-mode-btn {
  width: 32px;
  height: 32px;
  border: 1px solid #d1d5db;
  border-radius: 4px;
  background: white;
  cursor: pointer;
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: 14px;
  transition: all 0.2s ease;
}

.artifact-viewer__diff-mode-btn:hover {
  background: #f3f4f6;
}

.artifact-viewer__diff-mode-btn--active {
  background: #6366f1;
  color: white;
  border-color: #6366f1;
}

.artifact-viewer__diff-side-by-side {
  flex: 1;
  display: grid;
  grid-template-columns: 1fr 1fr;
  overflow: hidden;
}

.artifact-viewer__diff-panel {
  display: flex;
  flex-direction: column;
  border-right: 1px solid #e5e7eb;
}

.artifact-viewer__diff-panel:last-child {
  border-right: none;
}

.artifact-viewer__diff-panel-header {
  padding: 8px 12px;
  background: #f8fafc;
  border-bottom: 1px solid #e5e7eb;
  font-size: 12px;
  font-weight: 500;
  color: #4b5563;
}

.artifact-viewer__diff-content {
  flex: 1;
  overflow: auto;
}

.artifact-viewer__diff-code {
  margin: 0;
  padding: 16px;
  font-family: 'Monaco', 'Menlo', 'Ubuntu Mono', monospace;
  font-size: 13px;
  line-height: 1.5;
  color: #1f2937;
  white-space: pre-wrap;
}

.artifact-viewer__diff-unified {
  flex: 1;
  display: flex;
  flex-direction: column;
  overflow: hidden;
}

.artifact-viewer__diff-stats {
  padding: 8px 16px;
  background: #f8fafc;
  border-bottom: 1px solid #e5e7eb;
  display: flex;
  gap: 12px;
}

.artifact-viewer__diff-stat {
  font-size: 12px;
  font-weight: 500;
  padding: 2px 6px;
  border-radius: 4px;
}

.artifact-viewer__diff-stat--additions {
  background: #dcfce7;
  color: #16a34a;
}

.artifact-viewer__diff-stat--deletions {
  background: #fee2e2;
  color: #dc2626;
}

.artifact-viewer__diff-line {
  display: flex;
  font-family: 'Monaco', 'Menlo', 'Ubuntu Mono', monospace;
  font-size: 13px;
  line-height: 1.4;
  border-left: 4px solid transparent;
}

.artifact-viewer__diff-line--addition {
  background: #f0fdf4;
  border-left-color: #22c55e;
}

.artifact-viewer__diff-line--deletion {
  background: #fef2f2;
  border-left-color: #ef4444;
}

.artifact-viewer__diff-line--context {
  background: white;
}

.artifact-viewer__diff-line-number {
  width: 50px;
  padding: 2px 8px;
  color: #9ca3af;
  text-align: right;
  flex-shrink: 0;
  user-select: none;
}

.artifact-viewer__diff-line-prefix {
  width: 20px;
  padding: 2px 4px;
  color: #6b7280;
  text-align: center;
  flex-shrink: 0;
  user-select: none;
}

.artifact-viewer__diff-line-content {
  padding: 2px 8px;
  white-space: pre-wrap;
  word-break: break-all;
}

.artifact-viewer__display {
  flex: 1;
  display: flex;
  overflow: hidden;
}

.artifact-viewer__rendered {
  flex: 1;
  overflow: auto;
  padding: 16px;
}

.artifact-viewer__markdown {
  line-height: 1.6;
  color: #1f2937;
}

.artifact-viewer__markdown :deep(h1),
.artifact-viewer__markdown :deep(h2),
.artifact-viewer__markdown :deep(h3) {
  color: #111827;
  margin-top: 24px;
  margin-bottom: 16px;
}

.artifact-viewer__markdown :deep(h1) {
  font-size: 24px;
  border-bottom: 1px solid #e5e7eb;
  padding-bottom: 8px;
}

.artifact-viewer__markdown :deep(h2) {
  font-size: 20px;
}

.artifact-viewer__markdown :deep(h3) {
  font-size: 16px;
}

.artifact-viewer__json {
  background: #f8fafc;
  border-radius: 6px;
  overflow: auto;
}

.artifact-viewer__json-content {
  margin: 0;
  padding: 16px;
  font-family: 'Monaco', 'Menlo', 'Ubuntu Mono', monospace;
  font-size: 13px;
  line-height: 1.5;
  color: #1f2937;
}

.artifact-viewer__text-content {
  margin: 0;
  font-family: 'Monaco', 'Menlo', 'Ubuntu Mono', monospace;
  font-size: 13px;
  line-height: 1.5;
  color: #1f2937;
  white-space: pre-wrap;
}

.artifact-viewer__raw {
  flex: 1;
  display: flex;
  flex-direction: column;
  overflow: hidden;
}

.artifact-viewer__raw-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 8px 16px;
  background: #f8fafc;
  border-bottom: 1px solid #e5e7eb;
  font-size: 12px;
  color: #6b7280;
}

.artifact-viewer__toggle-render {
  background: #6366f1;
  color: white;
  border: none;
  padding: 4px 8px;
  border-radius: 4px;
  font-size: 12px;
  cursor: pointer;
  transition: background 0.2s ease;
}

.artifact-viewer__toggle-render:hover {
  background: #5b21b6;
}

.artifact-viewer__raw-content {
  flex: 1;
  margin: 0;
  padding: 16px;
  font-family: 'Monaco', 'Menlo', 'Ubuntu Mono', monospace;
  font-size: 13px;
  line-height: 1.5;
  color: #1f2937;
  white-space: pre-wrap;
  overflow: auto;
}

.artifact-viewer__navigation {
  width: 250px;
  background: #f8fafc;
  border-left: 1px solid #e5e7eb;
  display: flex;
  flex-direction: column;
  overflow: hidden;
}

.artifact-viewer__nav-header {
  padding: 12px 16px;
  border-bottom: 1px solid #e5e7eb;
  font-size: 14px;
  font-weight: 600;
  color: #1f2937;
}

.artifact-viewer__nav-items {
  flex: 1;
  overflow-y: auto;
  padding: 8px;
}

.artifact-viewer__nav-item {
  padding: 4px 8px;
  font-size: 13px;
  color: #4b5563;
  cursor: pointer;
  border-radius: 4px;
  transition: background 0.2s ease;
  margin-bottom: 2px;
}

.artifact-viewer__nav-item:hover {
  background: #e5e7eb;
}

.artifact-viewer__nav-item--level-1 {
  font-weight: 600;
  color: #1f2937;
}

.artifact-viewer__nav-item--level-2 {
  padding-left: 16px;
}

.artifact-viewer__nav-item--level-3 {
  padding-left: 24px;
}

.artifact-viewer__status-bar {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 4px 16px;
  background: #f8fafc;
  border-top: 1px solid #e5e7eb;
  font-size: 11px;
  color: #6b7280;
}

.artifact-viewer__status-left,
.artifact-viewer__status-right {
  display: flex;
  gap: 12px;
  align-items: center;
}

.artifact-viewer__content-stats,
.artifact-viewer__encoding,
.artifact-viewer__language {
  font-family: 'Monaco', 'Menlo', 'Ubuntu Mono', monospace;
}

.artifact-viewer__validation {
  font-weight: 500;
  color: #10b981;
}

.artifact-viewer__validation--invalid {
  color: #ef4444;
}

/* Responsive design */
@media (max-width: 768px) {
  .artifact-viewer__history {
    width: 250px;
  }
  
  .artifact-viewer__diff-side-by-side {
    grid-template-columns: 1fr;
    grid-template-rows: 1fr 1fr;
  }
  
  .artifact-viewer__diff-panel {
    border-right: none;
    border-bottom: 1px solid #e5e7eb;
  }
  
  .artifact-viewer__diff-panel:last-child {
    border-bottom: none;
  }
  
  .artifact-viewer__navigation {
    display: none;
  }
}

/* Reduced motion */
@media (prefers-reduced-motion: reduce) {
  .artifact-viewer__action-btn,
  .artifact-viewer__history-close,
  .artifact-viewer__history-item,
  .artifact-viewer__diff-mode-btn,
  .artifact-viewer__toggle-render,
  .artifact-viewer__nav-item {
    transition: none;
  }
}
</style>