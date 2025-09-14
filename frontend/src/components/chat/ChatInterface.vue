<template>
  <div class="chat-interface" data-testid="chat-interface">
    <!-- Header -->
    <div class="chat-interface__header">
      <div class="chat-interface__agent-info">
        <div class="chat-interface__agent-avatar" :style="{ backgroundColor: agent.color }">
          {{ agent.template.icon }}
        </div>
        <div class="chat-interface__agent-details">
          <h3 class="chat-interface__agent-name">{{ agent.name }}</h3>
          <div class="chat-interface__session-title">
            {{ session?.title || `Chat with ${agent.name}` }}
          </div>
        </div>
      </div>
      
      <div class="chat-interface__header-actions">
        <button
          v-if="artifact"
          class="chat-interface__action-btn"
          :aria-label="`View artifact ${artifact.title}`"
          @click="handleViewArtifact"
        >
          📄
        </button>
        <button
          class="chat-interface__action-btn"
          :aria-label="'Chat settings'"
          @click="showSettings = !showSettings"
        >
          ⚙️
        </button>
        <button
          class="chat-interface__action-btn"
          :aria-label="'Close chat'"
          @click="handleClose"
        >
          ✕
        </button>
      </div>
    </div>

    <!-- Settings panel (collapsible) -->
    <div v-if="showSettings" class="chat-interface__settings" data-testid="settings-panel">
      <div class="chat-interface__setting">
        <label>
          <input
            v-model="autoScroll"
            type="checkbox"
            class="chat-interface__checkbox"
          />
          Auto-scroll to new messages
        </label>
      </div>
      <div class="chat-interface__setting">
        <label>
          <input
            v-model="showTimestamps"
            type="checkbox"
            class="chat-interface__checkbox"
          />
          Show message timestamps
        </label>
      </div>
      <div class="chat-interface__setting">
        <label>
          <input
            v-model="enableSuggestions"
            type="checkbox"
            class="chat-interface__checkbox"
          />
          Enable message suggestions
        </label>
      </div>
    </div>

    <!-- Messages area -->
    <div
      ref="messagesContainer"
      class="chat-interface__messages"
      data-testid="messages-container"
      :class="{ 'chat-interface__messages--loading': loading }"
    >
      <!-- Loading state -->
      <div v-if="loading && !session" class="chat-interface__loading">
        <span class="chat-interface__loading-spinner"></span>
        Loading chat...
      </div>

      <!-- Empty state -->
      <div v-else-if="!session || messages.length === 0" class="chat-interface__empty">
        <div class="chat-interface__empty-icon">💬</div>
        <div class="chat-interface__empty-title">Start a conversation</div>
        <div class="chat-interface__empty-description">
          Ask {{ agent.name }} anything or request help with your work.
        </div>
        <div v-if="enableSuggestions" class="chat-interface__suggestions">
          <button
            v-for="suggestion in messageSuggestions"
            :key="suggestion"
            class="chat-interface__suggestion"
            @click="handleSuggestionClick(suggestion)"
          >
            {{ suggestion }}
          </button>
        </div>
      </div>

      <!-- Message list -->
      <div v-else class="chat-interface__message-list">
        <ChatMessage
          v-for="message in messages"
          :key="message.id"
          :message="message"
          :agent="agent"
          :show-timestamp="showTimestamps"
          :current-user-id="currentUserId"
          @retry="handleRetryMessage"
          @copy="handleCopyMessage"
          @artifact:view="handleViewArtifact"
          @artifact:apply="handleApplyArtifactChanges"
        />

        <!-- Typing indicator -->
        <div
          v-if="isAgentTyping"
          class="chat-interface__typing"
          data-testid="typing-indicator"
        >
          <div class="chat-interface__typing-dots">
            <span></span>
            <span></span>
            <span></span>
          </div>
          <span class="chat-interface__typing-text">{{ agent.name }} is typing...</span>
        </div>
      </div>
    </div>

    <!-- Message input -->
    <div class="chat-interface__input-area">
      <!-- Artifact context (when discussing an artifact) -->
      <div v-if="artifact" class="chat-interface__context">
        <div class="chat-interface__context-icon">📄</div>
        <div class="chat-interface__context-info">
          <div class="chat-interface__context-title">{{ artifact.title }}</div>
          <div class="chat-interface__context-subtitle">
            {{ artifact.template.name }} • Last updated {{ formatLastUpdate(artifact.lastModified) }}
          </div>
        </div>
        <button
          class="chat-interface__context-remove"
          :aria-label="'Remove artifact context'"
          @click="handleRemoveArtifactContext"
        >
          ✕
        </button>
      </div>

      <!-- Message composition -->
      <div class="chat-interface__input-container">
        <div class="chat-interface__input-wrapper">
          <textarea
            ref="messageInput"
            v-model="messageContent"
            class="chat-interface__input"
            :class="{ 'chat-interface__input--error': inputError }"
            placeholder="Type your message..."
            rows="1"
            maxlength="10000"
            data-testid="message-input"
            :aria-describedby="inputError ? 'input-error' : undefined"
            :disabled="loading || isAgentTyping"
            @keydown="handleKeyDown"
            @input="handleInput"
            @paste="handlePaste"
          ></textarea>
          
          <div class="chat-interface__input-actions">
            <button
              class="chat-interface__action-btn chat-interface__action-btn--small"
              :aria-label="'Attach file'"
              :disabled="loading || isAgentTyping"
              @click="handleAttachFile"
            >
              📎
            </button>
            <button
              class="chat-interface__send-btn"
              :class="{ 'chat-interface__send-btn--active': canSend }"
              :aria-label="'Send message'"
              :disabled="!canSend || loading || isAgentTyping"
              data-testid="send-button"
              @click="handleSendMessage"
            >
              <span v-if="loading" class="chat-interface__send-spinner"></span>
              <span v-else>↑</span>
            </button>
          </div>
        </div>

        <!-- Input error -->
        <div v-if="inputError" id="input-error" class="chat-interface__input-error">
          {{ inputError }}
        </div>

        <!-- Character count -->
        <div class="chat-interface__character-count">
          {{ messageContent.length }}/10000
        </div>
      </div>
    </div>

    <!-- File upload modal (when active) -->
    <div v-if="showFileUpload" class="chat-interface__upload-modal" @click="handleCloseFileUpload">
      <div class="chat-interface__upload-content" @click.stop>
        <h4>Attach File</h4>
        <p>Select a file to share with {{ agent.name }}</p>
        <input
          ref="fileInput"
          type="file"
          class="chat-interface__file-input"
          accept="image/*,.pdf,.txt,.md,.json,.csv"
          @change="handleFileSelected"
        />
        <div class="chat-interface__upload-actions">
          <button @click="handleCloseFileUpload">Cancel</button>
          <button @click="handleUploadFile" :disabled="!selectedFile">Upload</button>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref, computed, watch, nextTick, onMounted, onUnmounted } from 'vue'
import type { UIAgent } from '../../types/Agent'
import type { ChatSession, ChatMessage, CreateMessageParams } from '../../types/Chat'
import type { UIArtifact } from '../../types/Artifact'
import { ChatUtils } from '../../types/Chat'
import ChatMessage from './ChatMessage.vue'

// Props
interface ChatInterfaceProps {
  agent: UIAgent
  session?: ChatSession | null
  artifact?: UIArtifact | null
  loading?: boolean
  currentUserId?: string
}

const props = withDefaults(defineProps<ChatInterfaceProps>(), {
  session: null,
  artifact: null,
  loading: false,
  currentUserId: 'user'
})

// Events
interface ChatInterfaceEvents {
  'message:send': [params: CreateMessageParams]
  'message:retry': [messageId: string]
  'artifact:view': [artifactId: string]
  'artifact:apply': [artifactId: string, changes: string]
  'artifact:remove-context': []
  'session:close': []
}

const emit = defineEmits<ChatInterfaceEvents>()

// Reactive state
const messagesContainer = ref<HTMLDivElement>()
const messageInput = ref<HTMLTextAreaElement>()
const fileInput = ref<HTMLInputElement>()
const messageContent = ref('')
const inputError = ref('')
const showSettings = ref(false)
const showFileUpload = ref(false)
const selectedFile = ref<File | null>(null)

// Settings
const autoScroll = ref(true)
const showTimestamps = ref(false)
const enableSuggestions = ref(true)

// Computed properties
const messages = computed(() => props.session?.messages || [])

const isAgentTyping = computed(() => {
  if (!props.session) return false
  return ChatUtils.isAgentTyping(props.session)
})

const canSend = computed(() => {
  return messageContent.value.trim().length > 0 && 
         messageContent.value.length <= 10000 &&
         !inputError.value
})

const messageSuggestions = computed(() => {
  if (!enableSuggestions.value) return []
  
  const suggestions = [
    `What can you help me with?`,
    `Can you review my work?`,
    `I need help with...`
  ]
  
  if (props.artifact) {
    suggestions.push(
      `Can you improve this ${props.artifact.template.name.toLowerCase()}?`,
      `What do you think about this artifact?`,
      `Can you add more details?`
    )
  }
  
  return suggestions.slice(0, 3)
})

// Methods
const handleSendMessage = async () => {
  if (!canSend.value || !props.session) return
  
  const content = messageContent.value.trim()
  if (!content) return
  
  const messageParams: CreateMessageParams = {
    sessionId: props.session.id,
    sender: 'user',
    content,
    type: 'text'
  }
  
  emit('message:send', messageParams)
  messageContent.value = ''
  inputError.value = ''
  
  // Auto-resize textarea
  if (messageInput.value) {
    messageInput.value.style.height = 'auto'
  }
}

const handleKeyDown = (event: KeyboardEvent) => {
  if (event.key === 'Enter' && !event.shiftKey) {
    event.preventDefault()
    handleSendMessage()
  } else if (event.key === 'Escape') {
    messageContent.value = ''
    inputError.value = ''
  }
}

const handleInput = () => {
  inputError.value = ''
  
  // Auto-resize textarea
  if (messageInput.value) {
    messageInput.value.style.height = 'auto'
    messageInput.value.style.height = messageInput.value.scrollHeight + 'px'
  }
  
  // Validate content length
  if (messageContent.value.length > 10000) {
    inputError.value = 'Message is too long (maximum 10,000 characters)'
  }
}

const handlePaste = (event: ClipboardEvent) => {
  // Handle paste events, potentially for files or large text
  const items = event.clipboardData?.items
  if (!items) return
  
  for (const item of Array.from(items)) {
    if (item.type.startsWith('image/')) {
      event.preventDefault()
      const file = item.getAsFile()
      if (file) {
        selectedFile.value = file
        showFileUpload.value = true
      }
      break
    }
  }
}

const handleSuggestionClick = (suggestion: string) => {
  messageContent.value = suggestion
  messageInput.value?.focus()
}

const handleRetryMessage = (messageId: string) => {
  emit('message:retry', messageId)
}

const handleCopyMessage = (message: ChatMessage) => {
  navigator.clipboard?.writeText(message.content)
}

const handleViewArtifact = (artifactId?: string) => {
  const id = artifactId || props.artifact?.id
  if (id) {
    emit('artifact:view', id)
  }
}

const handleApplyArtifactChanges = (artifactId: string, changes: string) => {
  emit('artifact:apply', artifactId, changes)
}

const handleRemoveArtifactContext = () => {
  emit('artifact:remove-context')
}

const handleClose = () => {
  emit('session:close')
}

const handleAttachFile = () => {
  showFileUpload.value = true
}

const handleCloseFileUpload = () => {
  showFileUpload.value = false
  selectedFile.value = null
}

const handleFileSelected = (event: Event) => {
  const target = event.target as HTMLInputElement
  selectedFile.value = target.files?.[0] || null
}

const handleUploadFile = () => {
  if (selectedFile.value) {
    // Implementation would handle file upload
    messageContent.value = `[Attached: ${selectedFile.value.name}]`
    handleCloseFileUpload()
  }
}

const scrollToBottom = () => {
  if (!autoScroll.value || !messagesContainer.value) return
  
  nextTick(() => {
    const container = messagesContainer.value
    if (container) {
      container.scrollTop = container.scrollHeight
    }
  })
}

const formatLastUpdate = (date: Date) => {
  return ChatUtils.formatMessageTime(date)
}

// Watchers
watch(() => messages.value.length, () => {
  scrollToBottom()
})

watch(() => props.session, () => {
  // Reset input when session changes
  messageContent.value = ''
  inputError.value = ''
  scrollToBottom()
})

// Lifecycle
onMounted(() => {
  scrollToBottom()
  messageInput.value?.focus()
})

onUnmounted(() => {
  // Cleanup if needed
})
</script>

<style scoped>
.chat-interface {
  display: flex;
  flex-direction: column;
  height: 100%;
  background: white;
  border-radius: 8px;
  overflow: hidden;
  border: 1px solid #e5e7eb;
}

.chat-interface__header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 16px;
  border-bottom: 1px solid #e5e7eb;
  background: #f8fafc;
}

.chat-interface__agent-info {
  display: flex;
  align-items: center;
  gap: 12px;
  min-width: 0;
}

.chat-interface__agent-avatar {
  width: 40px;
  height: 40px;
  border-radius: 50%;
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: 18px;
  color: white;
  flex-shrink: 0;
}

.chat-interface__agent-details {
  min-width: 0;
}

.chat-interface__agent-name {
  margin: 0;
  font-size: 16px;
  font-weight: 600;
  color: #1f2937;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}

.chat-interface__session-title {
  font-size: 12px;
  color: #6b7280;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}

.chat-interface__header-actions {
  display: flex;
  gap: 4px;
  flex-shrink: 0;
}

.chat-interface__action-btn {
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
  transition: background 0.2s ease;
}

.chat-interface__action-btn:hover {
  background: #e5e7eb;
}

.chat-interface__action-btn--small {
  width: 28px;
  height: 28px;
  font-size: 12px;
}

.chat-interface__settings {
  padding: 12px 16px;
  background: #f1f5f9;
  border-bottom: 1px solid #e5e7eb;
  display: flex;
  gap: 16px;
  flex-wrap: wrap;
}

.chat-interface__setting {
  display: flex;
  align-items: center;
  gap: 6px;
  font-size: 14px;
  color: #4b5563;
}

.chat-interface__checkbox {
  margin: 0;
}

.chat-interface__messages {
  flex: 1;
  overflow-y: auto;
  padding: 16px;
  display: flex;
  flex-direction: column;
}

.chat-interface__messages--loading {
  opacity: 0.7;
}

.chat-interface__loading {
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 8px;
  padding: 40px;
  color: #6b7280;
}

.chat-interface__loading-spinner {
  width: 16px;
  height: 16px;
  border: 2px solid #e5e7eb;
  border-top: 2px solid #6366f1;
  border-radius: 50%;
  animation: spin 1s linear infinite;
}

.chat-interface__empty {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  text-align: center;
  padding: 40px 20px;
  flex: 1;
}

.chat-interface__empty-icon {
  font-size: 48px;
  margin-bottom: 16px;
  opacity: 0.5;
}

.chat-interface__empty-title {
  font-size: 18px;
  font-weight: 600;
  color: #1f2937;
  margin-bottom: 8px;
}

.chat-interface__empty-description {
  font-size: 14px;
  color: #6b7280;
  margin-bottom: 20px;
}

.chat-interface__suggestions {
  display: flex;
  flex-direction: column;
  gap: 8px;
  max-width: 300px;
}

.chat-interface__suggestion {
  padding: 8px 16px;
  background: #f3f4f6;
  border: 1px solid #e5e7eb;
  border-radius: 20px;
  font-size: 14px;
  color: #4b5563;
  cursor: pointer;
  transition: all 0.2s ease;
  text-align: center;
}

.chat-interface__suggestion:hover {
  background: #e5e7eb;
  border-color: #d1d5db;
}

.chat-interface__message-list {
  display: flex;
  flex-direction: column;
  gap: 12px;
}

.chat-interface__typing {
  display: flex;
  align-items: center;
  gap: 8px;
  padding: 12px 16px;
  background: #f8fafc;
  border-radius: 18px;
  align-self: flex-start;
  max-width: 200px;
}

.chat-interface__typing-dots {
  display: flex;
  gap: 3px;
}

.chat-interface__typing-dots span {
  width: 6px;
  height: 6px;
  background: #6b7280;
  border-radius: 50%;
  animation: typing 1.4s infinite ease-in-out;
}

.chat-interface__typing-dots span:nth-child(1) { animation-delay: -0.32s; }
.chat-interface__typing-dots span:nth-child(2) { animation-delay: -0.16s; }

@keyframes typing {
  0%, 80%, 100% { transform: scale(0.8); opacity: 0.5; }
  40% { transform: scale(1); opacity: 1; }
}

.chat-interface__typing-text {
  font-size: 12px;
  color: #6b7280;
  font-style: italic;
}

.chat-interface__input-area {
  border-top: 1px solid #e5e7eb;
  background: white;
}

.chat-interface__context {
  display: flex;
  align-items: center;
  gap: 12px;
  padding: 12px 16px;
  background: #eff6ff;
  border-bottom: 1px solid #dbeafe;
}

.chat-interface__context-icon {
  font-size: 16px;
  flex-shrink: 0;
}

.chat-interface__context-info {
  flex: 1;
  min-width: 0;
}

.chat-interface__context-title {
  font-size: 14px;
  font-weight: 500;
  color: #1e40af;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}

.chat-interface__context-subtitle {
  font-size: 12px;
  color: #3b82f6;
}

.chat-interface__context-remove {
  width: 20px;
  height: 20px;
  border: none;
  background: none;
  cursor: pointer;
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: 12px;
  color: #6b7280;
  border-radius: 4px;
  transition: background 0.2s ease;
}

.chat-interface__context-remove:hover {
  background: rgba(0, 0, 0, 0.1);
}

.chat-interface__input-container {
  padding: 16px;
}

.chat-interface__input-wrapper {
  display: flex;
  gap: 8px;
  align-items: flex-end;
  background: #f8fafc;
  border: 1px solid #e5e7eb;
  border-radius: 20px;
  padding: 8px 12px;
  transition: border-color 0.2s ease;
}

.chat-interface__input-wrapper:focus-within {
  border-color: #6366f1;
  box-shadow: 0 0 0 3px rgba(99, 102, 241, 0.1);
}

.chat-interface__input {
  flex: 1;
  border: none;
  background: none;
  resize: none;
  outline: none;
  font-size: 14px;
  line-height: 1.5;
  max-height: 120px;
  min-height: 20px;
}

.chat-interface__input--error {
  border-color: #ef4444;
}

.chat-interface__input-actions {
  display: flex;
  gap: 4px;
  align-items: center;
}

.chat-interface__send-btn {
  width: 32px;
  height: 32px;
  border: none;
  border-radius: 50%;
  background: #d1d5db;
  color: white;
  cursor: pointer;
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: 16px;
  font-weight: bold;
  transition: all 0.2s ease;
}

.chat-interface__send-btn--active {
  background: #6366f1;
}

.chat-interface__send-btn:hover:not(:disabled) {
  transform: scale(1.05);
}

.chat-interface__send-btn:disabled {
  cursor: not-allowed;
  opacity: 0.5;
}

.chat-interface__send-spinner {
  width: 14px;
  height: 14px;
  border: 2px solid rgba(255, 255, 255, 0.3);
  border-top: 2px solid white;
  border-radius: 50%;
  animation: spin 1s linear infinite;
}

.chat-interface__input-error {
  margin-top: 6px;
  font-size: 12px;
  color: #ef4444;
}

.chat-interface__character-count {
  margin-top: 6px;
  font-size: 11px;
  color: #9ca3af;
  text-align: right;
}

.chat-interface__upload-modal {
  position: fixed;
  top: 0;
  left: 0;
  right: 0;
  bottom: 0;
  background: rgba(0, 0, 0, 0.5);
  display: flex;
  align-items: center;
  justify-content: center;
  z-index: 1000;
}

.chat-interface__upload-content {
  background: white;
  border-radius: 8px;
  padding: 24px;
  max-width: 400px;
  width: 90%;
}

.chat-interface__file-input {
  width: 100%;
  margin: 16px 0;
}

.chat-interface__upload-actions {
  display: flex;
  gap: 8px;
  justify-content: flex-end;
}

.chat-interface__upload-actions button {
  padding: 6px 12px;
  border: 1px solid #d1d5db;
  border-radius: 4px;
  background: white;
  cursor: pointer;
}

.chat-interface__upload-actions button:last-child {
  background: #6366f1;
  color: white;
  border-color: #6366f1;
}

@keyframes spin {
  to { transform: rotate(360deg); }
}

/* Responsive design */
@media (max-width: 640px) {
  .chat-interface__header {
    padding: 12px 16px;
  }
  
  .chat-interface__agent-name {
    font-size: 14px;
  }
  
  .chat-interface__messages {
    padding: 12px;
  }
  
  .chat-interface__input-container {
    padding: 12px;
  }
  
  .chat-interface__suggestions {
    max-width: 100%;
  }
  
  .chat-interface__settings {
    flex-direction: column;
    gap: 8px;
  }
}

/* Reduced motion */
@media (prefers-reduced-motion: reduce) {
  .chat-interface__loading-spinner,
  .chat-interface__send-spinner {
    animation: none;
  }
  
  .chat-interface__typing-dots span {
    animation: none;
  }
  
  .chat-interface__action-btn,
  .chat-interface__send-btn,
  .chat-interface__suggestion {
    transition: none;
  }
}
</style>