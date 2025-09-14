<template>
  <div
    :class="[
      'chat-message',
      `chat-message--${message.sender}`,
      `chat-message--${message.type}`,
      { 'chat-message--error': hasError }
    ]"
    data-testid="chat-message"
  >
    <!-- Message header (timestamp, status, etc.) -->
    <div v-if="showTimestamp || hasMetadata" class="chat-message__header">
      <div v-if="showTimestamp" class="chat-message__timestamp">
        {{ formatTimestamp(message.timestamp) }}
      </div>
      <div v-if="message.metadata?.confidence" class="chat-message__confidence">
        Confidence: {{ Math.round(message.metadata.confidence * 100) }}%
      </div>
      <div v-if="message.metadata?.processingStatus" class="chat-message__status">
        {{ getStatusText(message.metadata.processingStatus) }}
      </div>
    </div>

    <!-- Message content area -->
    <div class="chat-message__content">
      <!-- Agent avatar (for agent messages) -->
      <div v-if="message.sender === 'agent'" class="chat-message__avatar">
        <div
          class="chat-message__avatar-image"
          :style="{ backgroundColor: agent.color }"
        >
          {{ agent.template.icon }}
        </div>
      </div>

      <!-- Message bubble -->
      <div class="chat-message__bubble">
        <!-- System message styling -->
        <div v-if="message.type === 'system'" class="chat-message__system">
          <div class="chat-message__system-icon">
            {{ getSystemIcon(message.metadata?.systemType) }}
          </div>
          <div class="chat-message__system-content">
            {{ message.content }}
          </div>
        </div>

        <!-- Artifact change message -->
        <div v-else-if="message.type === 'artifact_change'" class="chat-message__artifact-change">
          <div class="chat-message__artifact-header">
            <span class="chat-message__artifact-icon">📄</span>
            <span class="chat-message__artifact-title">Artifact Changes Suggested</span>
          </div>
          
          <div class="chat-message__artifact-content">
            {{ message.content }}
          </div>
          
          <div v-if="message.metadata?.changePreview" class="chat-message__artifact-preview">
            <div class="chat-message__preview-header">Preview:</div>
            <pre class="chat-message__preview-code">{{ message.metadata.changePreview }}</pre>
          </div>
          
          <div class="chat-message__artifact-actions">
            <button
              class="chat-message__action-btn chat-message__action-btn--primary"
              @click="handleApplyChanges"
            >
              Apply Changes
            </button>
            <button
              class="chat-message__action-btn"
              @click="handleViewArtifact"
            >
              View Artifact
            </button>
          </div>
        </div>

        <!-- Regular text message -->
        <div v-else class="chat-message__text">
          <!-- Format message content with basic markdown-like formatting -->
          <div v-html="formattedContent" class="chat-message__formatted-content"></div>
          
          <!-- Code blocks (if detected) -->
          <div v-if="codeBlocks.length > 0" class="chat-message__code-blocks">
            <div
              v-for="(block, index) in codeBlocks"
              :key="index"
              class="chat-message__code-block"
            >
              <div class="chat-message__code-header">
                <span class="chat-message__code-language">{{ block.language || 'code' }}</span>
                <button
                  class="chat-message__code-copy"
                  @click="handleCopyCode(block.code)"
                >
                  📋
                </button>
              </div>
              <pre class="chat-message__code-content"><code>{{ block.code }}</code></pre>
            </div>
          </div>
        </div>

        <!-- Message actions -->
        <div class="chat-message__actions">
          <button
            v-if="message.sender === 'agent' && message.type === 'text'"
            class="chat-message__action-btn chat-message__action-btn--small"
            :aria-label="'Retry message'"
            @click="handleRetry"
          >
            🔄
          </button>
          <button
            class="chat-message__action-btn chat-message__action-btn--small"
            :aria-label="'Copy message'"
            @click="handleCopy"
          >
            📋
          </button>
          <button
            v-if="message.sender === 'user' && canEdit"
            class="chat-message__action-btn chat-message__action-btn--small"
            :aria-label="'Edit message'"
            @click="handleEdit"
          >
            ✏️
          </button>
        </div>
      </div>

      <!-- User avatar (for user messages) -->
      <div v-if="message.sender === 'user'" class="chat-message__avatar">
        <div class="chat-message__avatar-image chat-message__avatar-image--user">
          👤
        </div>
      </div>
    </div>

    <!-- Reply indicator (if this is a reply) -->
    <div v-if="message.metadata?.replyTo" class="chat-message__reply-indicator">
      ↳ Reply to previous message
    </div>

    <!-- Error state -->
    <div v-if="hasError" class="chat-message__error">
      <span class="chat-message__error-icon">⚠️</span>
      <span class="chat-message__error-text">
        Failed to send message. 
        <button class="chat-message__error-retry" @click="handleRetry">Try again</button>
      </span>
    </div>

    <!-- Loading state for streaming responses -->
    <div v-if="isStreaming" class="chat-message__streaming">
      <span class="chat-message__streaming-dots">
        <span></span>
        <span></span>
        <span></span>
      </span>
      <span class="chat-message__streaming-text">Generating response...</span>
    </div>
  </div>
</template>

<script setup lang="ts">
import { computed, ref } from 'vue'
import type { ChatMessage, MessageMetadata } from '../../types/Chat'
import type { UIAgent } from '../../types/Agent'
import { ChatUtils } from '../../types/Chat'

// Props
interface ChatMessageProps {
  message: ChatMessage
  agent: UIAgent
  showTimestamp?: boolean
  currentUserId?: string
  canEdit?: boolean
}

const props = withDefaults(defineProps<ChatMessageProps>(), {
  showTimestamp: false,
  currentUserId: 'user',
  canEdit: false
})

// Events
interface ChatMessageEvents {
  retry: [messageId: string]
  copy: [message: ChatMessage]
  edit: [messageId: string]
  'artifact:view': [artifactId: string]
  'artifact:apply': [artifactId: string, changes: string]
}

const emit = defineEmits<ChatMessageEvents>()

// Reactive state
const isEditing = ref(false)

// Computed properties
const hasError = computed(() => {
  return props.message.metadata?.processingStatus === 'error' ||
         props.message.metadata?.systemType === 'error'
})

const hasMetadata = computed(() => {
  return !!(props.message.metadata?.confidence ||
           props.message.metadata?.processingStatus ||
           props.message.metadata?.systemType)
})

const isStreaming = computed(() => {
  return props.message.metadata?.processingStatus === 'generating'
})

const formattedContent = computed(() => {
  let content = props.message.content
  
  // Basic markdown-like formatting
  content = content
    // Bold text
    .replace(/\*\*(.*?)\*\*/g, '<strong>$1</strong>')
    // Italic text
    .replace(/\*(.*?)\*/g, '<em>$1</em>')
    // Inline code
    .replace(/`([^`]+)`/g, '<code class="chat-message__inline-code">$1</code>')
    // Line breaks
    .replace(/\n/g, '<br>')
  
  return content
})

const codeBlocks = computed(() => {
  const blocks: Array<{ language?: string; code: string }> = []
  const codeBlockRegex = /```(\w+)?\n([\s\S]*?)\n```/g
  let match
  
  while ((match = codeBlockRegex.exec(props.message.content)) !== null) {
    blocks.push({
      language: match[1],
      code: match[2].trim()
    })
  }
  
  return blocks
})

// Methods
const formatTimestamp = (timestamp: Date) => {
  return ChatUtils.formatMessageTime(timestamp)
}

const getStatusText = (status: MessageMetadata['processingStatus']) => {
  const statusMap = {
    thinking: 'Thinking...',
    generating: 'Generating...',
    complete: 'Complete'
  }
  return status ? statusMap[status] || status : ''
}

const getSystemIcon = (systemType: MessageMetadata['systemType']) => {
  const iconMap = {
    connection: '🔗',
    error: '❌',
    info: 'ℹ️',
    warning: '⚠️'
  }
  return systemType ? iconMap[systemType] || 'ℹ️' : 'ℹ️'
}

const handleRetry = () => {
  emit('retry', props.message.id)
}

const handleCopy = () => {
  emit('copy', props.message)
}

const handleEdit = () => {
  emit('edit', props.message.id)
}

const handleViewArtifact = () => {
  if (props.message.metadata?.artifactId) {
    emit('artifact:view', props.message.metadata.artifactId)
  }
}

const handleApplyChanges = () => {
  if (props.message.metadata?.artifactId && props.message.metadata?.changePreview) {
    emit('artifact:apply', props.message.metadata.artifactId, props.message.metadata.changePreview)
  }
}

const handleCopyCode = (code: string) => {
  navigator.clipboard?.writeText(code)
}
</script>

<style scoped>
.chat-message {
  display: flex;
  flex-direction: column;
  gap: 4px;
  margin-bottom: 16px;
}

.chat-message--user {
  align-items: flex-end;
}

.chat-message--agent {
  align-items: flex-start;
}

.chat-message__header {
  display: flex;
  gap: 12px;
  align-items: center;
  font-size: 11px;
  color: #9ca3af;
  padding: 0 8px;
}

.chat-message__timestamp {
  font-weight: 500;
}

.chat-message__confidence {
  background: #e0e7ff;
  color: #3730a3;
  padding: 2px 6px;
  border-radius: 8px;
}

.chat-message__status {
  background: #f3f4f6;
  color: #4b5563;
  padding: 2px 6px;
  border-radius: 8px;
}

.chat-message__content {
  display: flex;
  align-items: flex-end;
  gap: 8px;
  max-width: 70%;
}

.chat-message--user .chat-message__content {
  flex-direction: row-reverse;
  margin-left: auto;
}

.chat-message--agent .chat-message__content {
  margin-right: auto;
}

.chat-message__avatar {
  flex-shrink: 0;
  align-self: flex-end;
  margin-bottom: 4px;
}

.chat-message__avatar-image {
  width: 32px;
  height: 32px;
  border-radius: 50%;
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: 14px;
  color: white;
}

.chat-message__avatar-image--user {
  background: #6b7280;
}

.chat-message__bubble {
  background: white;
  border-radius: 18px;
  padding: 12px 16px;
  box-shadow: 0 1px 2px rgba(0, 0, 0, 0.1);
  border: 1px solid #e5e7eb;
  position: relative;
  min-width: 0;
  word-wrap: break-word;
}

.chat-message--user .chat-message__bubble {
  background: #6366f1;
  color: white;
}

.chat-message--system .chat-message__bubble {
  background: #f8fafc;
  border-color: #cbd5e1;
  max-width: 100%;
  align-self: center;
  border-radius: 8px;
}

.chat-message--artifact_change .chat-message__bubble {
  background: #eff6ff;
  border-color: #dbeafe;
  border-radius: 12px;
}

.chat-message__system {
  display: flex;
  align-items: center;
  gap: 8px;
  font-size: 14px;
  color: #64748b;
}

.chat-message__system-icon {
  font-size: 16px;
}

.chat-message__artifact-change {
  display: flex;
  flex-direction: column;
  gap: 12px;
}

.chat-message__artifact-header {
  display: flex;
  align-items: center;
  gap: 8px;
  font-weight: 600;
  color: #1e40af;
}

.chat-message__artifact-icon {
  font-size: 16px;
}

.chat-message__artifact-content {
  color: #1f2937;
  line-height: 1.5;
}

.chat-message__artifact-preview {
  background: #f1f5f9;
  border-radius: 6px;
  overflow: hidden;
}

.chat-message__preview-header {
  padding: 8px 12px;
  background: #e2e8f0;
  font-size: 12px;
  font-weight: 500;
  color: #475569;
}

.chat-message__preview-code {
  padding: 12px;
  margin: 0;
  font-family: 'Monaco', 'Menlo', 'Ubuntu Mono', monospace;
  font-size: 12px;
  line-height: 1.4;
  color: #1f2937;
  white-space: pre-wrap;
  overflow-x: auto;
}

.chat-message__artifact-actions {
  display: flex;
  gap: 8px;
}

.chat-message__text {
  line-height: 1.5;
  font-size: 14px;
}

.chat-message__formatted-content {
  word-wrap: break-word;
}

.chat-message__formatted-content :deep(strong) {
  font-weight: 600;
}

.chat-message__formatted-content :deep(em) {
  font-style: italic;
}

.chat-message__inline-code {
  background: rgba(0, 0, 0, 0.1);
  padding: 2px 4px;
  border-radius: 3px;
  font-family: 'Monaco', 'Menlo', 'Ubuntu Mono', monospace;
  font-size: 13px;
}

.chat-message--user .chat-message__inline-code {
  background: rgba(255, 255, 255, 0.2);
}

.chat-message__code-blocks {
  margin-top: 8px;
  display: flex;
  flex-direction: column;
  gap: 8px;
}

.chat-message__code-block {
  background: #f8fafc;
  border-radius: 6px;
  overflow: hidden;
  border: 1px solid #e2e8f0;
}

.chat-message__code-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 8px 12px;
  background: #f1f5f9;
  border-bottom: 1px solid #e2e8f0;
}

.chat-message__code-language {
  font-size: 12px;
  color: #475569;
  font-weight: 500;
}

.chat-message__code-copy {
  background: none;
  border: none;
  cursor: pointer;
  font-size: 12px;
  color: #64748b;
  padding: 2px 4px;
  border-radius: 3px;
  transition: background 0.2s ease;
}

.chat-message__code-copy:hover {
  background: #e2e8f0;
}

.chat-message__code-content {
  padding: 12px;
  margin: 0;
  font-family: 'Monaco', 'Menlo', 'Ubuntu Mono', monospace;
  font-size: 13px;
  line-height: 1.4;
  color: #1f2937;
  white-space: pre-wrap;
  overflow-x: auto;
}

.chat-message__actions {
  display: flex;
  gap: 4px;
  margin-top: 8px;
  opacity: 0;
  transition: opacity 0.2s ease;
}

.chat-message:hover .chat-message__actions {
  opacity: 1;
}

.chat-message__action-btn {
  background: #f3f4f6;
  border: none;
  border-radius: 4px;
  cursor: pointer;
  font-size: 12px;
  transition: background 0.2s ease;
  display: flex;
  align-items: center;
  justify-content: center;
}

.chat-message__action-btn--small {
  width: 24px;
  height: 24px;
}

.chat-message__action-btn--primary {
  background: #6366f1;
  color: white;
  padding: 6px 12px;
  border-radius: 6px;
  font-size: 14px;
  height: auto;
  width: auto;
}

.chat-message__action-btn:hover {
  background: #e5e7eb;
}

.chat-message__action-btn--primary:hover {
  background: #5b21b6;
}

.chat-message__reply-indicator {
  font-size: 11px;
  color: #9ca3af;
  margin-left: 40px;
  font-style: italic;
}

.chat-message__error {
  display: flex;
  align-items: center;
  gap: 6px;
  background: #fee2e2;
  color: #dc2626;
  padding: 8px 12px;
  border-radius: 6px;
  font-size: 12px;
  margin-top: 4px;
}

.chat-message__error-retry {
  background: none;
  border: none;
  color: #dc2626;
  text-decoration: underline;
  cursor: pointer;
  font-size: 12px;
}

.chat-message__streaming {
  display: flex;
  align-items: center;
  gap: 8px;
  color: #6b7280;
  font-size: 12px;
  margin-top: 4px;
}

.chat-message__streaming-dots {
  display: flex;
  gap: 3px;
}

.chat-message__streaming-dots span {
  width: 4px;
  height: 4px;
  background: #6b7280;
  border-radius: 50%;
  animation: streaming 1.4s infinite ease-in-out;
}

.chat-message__streaming-dots span:nth-child(1) { animation-delay: -0.32s; }
.chat-message__streaming-dots span:nth-child(2) { animation-delay: -0.16s; }

@keyframes streaming {
  0%, 80%, 100% { transform: scale(0.8); opacity: 0.5; }
  40% { transform: scale(1); opacity: 1; }
}

/* Responsive design */
@media (max-width: 640px) {
  .chat-message__content {
    max-width: 90%;
  }
  
  .chat-message__bubble {
    padding: 10px 12px;
  }
  
  .chat-message__avatar-image {
    width: 28px;
    height: 28px;
    font-size: 12px;
  }
  
  .chat-message__code-content {
    font-size: 12px;
  }
}

/* High contrast mode */
@media (prefers-contrast: high) {
  .chat-message__bubble {
    border-width: 2px;
  }
  
  .chat-message__code-block {
    border-width: 2px;
  }
}

/* Reduced motion */
@media (prefers-reduced-motion: reduce) {
  .chat-message__streaming-dots span {
    animation: none;
  }
  
  .chat-message__actions {
    transition: none;
  }
  
  .chat-message__action-btn,
  .chat-message__code-copy {
    transition: none;
  }
}
</style>