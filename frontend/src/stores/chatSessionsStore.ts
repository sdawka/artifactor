/**
 * Chat Sessions Store - Message Handling and Session Management
 * Artifactor UI System - T031
 * 
 * Provides reactive state management for chat sessions with:
 * - Chat session lifecycle management (start/end/active)
 * - Real-time message handling and persistence
 * - Typing indicators and read receipts
 * - Chat history and filtering
 * - Integration with agent system
 */

import { map, atom, computed } from 'nanostores'
import type {
  ChatSession,
  ChatMessage,
  CreateChatSessionParams,
  CreateMessageParams,
  UpdateChatSessionParams,
  MessageType,
  TypingIndicator
} from '../types'
import type {
  ChatStoreContract,
  ChatActionsContract,
  AtomStoreContract,
  ComputedStoreContract
} from '../../specs/004-a-ui-for/contracts/nanostores-contracts'
import { persistenceStore } from './persistenceStore'

// Core stores
export const chatStore = map<Record<string, ChatSession>>({}) as ChatStoreContract
export const activeChatId = atom<string | null>(null) as AtomStoreContract<string | null>
export const typingIndicators = map<Record<string, TypingIndicator>>({})
export const unreadMessageCounts = map<Record<string, number>>({})

// Storage keys
const CHAT_SESSIONS_STORAGE_KEY = 'chatSessions'
const ACTIVE_CHAT_STORAGE_KEY = 'activeChat'
const UNREAD_COUNTS_STORAGE_KEY = 'unreadCounts'

/**
 * Generate unique ID for chat sessions
 */
function generateChatSessionId(): string {
  return `chat_${Date.now()}_${Math.random().toString(36).substring(2, 9)}`
}

/**
 * Generate unique ID for messages
 */
function generateMessageId(): string {
  return `msg_${Date.now()}_${Math.random().toString(36).substring(2, 9)}`
}

/**
 * Validate chat session data
 */
function validateChatSession(session: Partial<ChatSession>): string[] {
  const errors: string[] = []
  
  if (!session.agentId || session.agentId.trim().length === 0) {
    errors.push('Agent ID is required')
  }
  
  if (session.messages && !Array.isArray(session.messages)) {
    errors.push('Messages must be an array')
  }
  
  if (session.messages) {
    session.messages.forEach((message, index) => {
      const messageErrors = validateMessage(message)
      if (messageErrors.length > 0) {
        errors.push(`Message ${index}: ${messageErrors.join(', ')}`)
      }
    })
  }
  
  return errors
}

/**
 * Validate message data
 */
function validateMessage(message: Partial<ChatMessage>): string[] {
  const errors: string[] = []
  
  if (!message.sessionId || message.sessionId.trim().length === 0) {
    errors.push('Session ID is required')
  }
  
  if (!message.sender || !['user', 'agent'].includes(message.sender)) {
    errors.push('Valid sender is required (user or agent)')
  }
  
  if (!message.content || message.content.trim().length === 0) {
    errors.push('Message content is required')
  }
  
  if (!message.type || !['text', 'artifact_change', 'system'].includes(message.type)) {
    errors.push('Valid message type is required')
  }
  
  if (message.type === 'artifact_change' && (!message.metadata?.artifactId)) {
    errors.push('Artifact ID is required for artifact_change messages')
  }
  
  return errors
}

/**
 * Save chat sessions to persistent storage
 */
async function saveChatSessionsToStorage(): Promise<void> {
  try {
    await persistenceStore.saveBatch({
      [CHAT_SESSIONS_STORAGE_KEY]: chatStore.get(),
      [UNREAD_COUNTS_STORAGE_KEY]: unreadMessageCounts.get()
    })
  } catch (error) {
    console.error('Failed to save chat sessions to storage:', error)
  }
}

/**
 * Load chat sessions from persistent storage
 */
async function loadChatSessionsFromStorage(): Promise<void> {
  try {
    const data = await persistenceStore.loadBatch([
      CHAT_SESSIONS_STORAGE_KEY,
      ACTIVE_CHAT_STORAGE_KEY,
      UNREAD_COUNTS_STORAGE_KEY
    ])
    
    if (data[CHAT_SESSIONS_STORAGE_KEY]) {
      // Convert timestamp strings back to Date objects
      const sessions = data[CHAT_SESSIONS_STORAGE_KEY] as Record<string, any>
      const processedSessions: Record<string, ChatSession> = {}
      
      Object.entries(sessions).forEach(([id, session]) => {
        processedSessions[id] = {
          ...session,
          startedAt: new Date(session.startedAt),
          lastMessageAt: new Date(session.lastMessageAt),
          messages: session.messages.map((msg: any) => ({
            ...msg,
            timestamp: new Date(msg.timestamp)
          }))
        }
      })
      
      chatStore.set(processedSessions)
    }
    
    if (data[ACTIVE_CHAT_STORAGE_KEY]) {
      const storedActiveChatId = data[ACTIVE_CHAT_STORAGE_KEY]
      const sessions = chatStore.get()
      if (sessions[storedActiveChatId]) {
        activeChatId.set(storedActiveChatId)
      }
    }
    
    if (data[UNREAD_COUNTS_STORAGE_KEY]) {
      unreadMessageCounts.set(data[UNREAD_COUNTS_STORAGE_KEY])
    }
  } catch (error) {
    console.error('Failed to load chat sessions from storage:', error)
  }
}

/**
 * Update unread message count for a session
 */
function updateUnreadCount(sessionId: string, increment: number): void {
  const currentCounts = unreadMessageCounts.get()
  const currentCount = currentCounts[sessionId] || 0
  const newCount = Math.max(0, currentCount + increment)
  
  unreadMessageCounts.set({
    ...currentCounts,
    [sessionId]: newCount
  })
}

/**
 * Chat actions implementation
 */
export const chatActions: ChatActionsContract = {
  /**
   * Start new chat session
   */
  async startChat(agentId: string, artifactId?: string): Promise<string> {
    const sessionId = generateChatSessionId()
    const now = new Date()
    
    const newSession: ChatSession = {
      id: sessionId,
      agentId,
      artifactId,
      messages: [],
      isActive: true,
      startedAt: now,
      lastMessageAt: now
    }
    
    const validationErrors = validateChatSession(newSession)
    if (validationErrors.length > 0) {
      throw new Error(`Chat session validation failed: ${validationErrors.join(', ')}`)
    }
    
    // Deactivate other sessions with the same agent
    const currentSessions = chatStore.get()
    const updatedSessions = { ...currentSessions }
    
    Object.values(updatedSessions).forEach(session => {
      if (session.agentId === agentId && session.isActive) {
        session.isActive = false
      }
    })
    
    // Add new session
    updatedSessions[sessionId] = newSession
    chatStore.set(updatedSessions)
    
    // Set as active chat
    activeChatId.set(sessionId)
    
    // Initialize unread count
    updateUnreadCount(sessionId, 0)
    
    await saveChatSessionsToStorage()
    
    // Emit chat started event
    emitChatEvent('store:chat:started', newSession)
    
    return sessionId
  },

  /**
   * End chat session
   */
  async endChat(sessionId: string): Promise<void> {
    const currentSessions = chatStore.get()
    const session = currentSessions[sessionId]
    
    if (!session) {
      throw new Error(`Chat session with ID ${sessionId} not found`)
    }
    
    const updatedSession = {
      ...session,
      isActive: false
    }
    
    chatStore.setKey(sessionId, updatedSession)
    
    // Clear active chat if this was the active one
    if (activeChatId.get() === sessionId) {
      activeChatId.set(null)
      await persistenceStore.save(ACTIVE_CHAT_STORAGE_KEY, null)
    }
    
    await saveChatSessionsToStorage()
    
    // Emit chat ended event
    emitChatEvent('store:chat:ended', sessionId)
  },

  /**
   * Get active chat sessions
   */
  getActiveChats(): ChatSession[] {
    const sessions = chatStore.get()
    return Object.values(sessions).filter(session => session.isActive)
  },

  /**
   * Get chat history for an agent
   */
  getChatHistory(agentId: string): ChatSession[] {
    const sessions = chatStore.get()
    return Object.values(sessions)
      .filter(session => session.agentId === agentId)
      .sort((a, b) => b.lastMessageAt.getTime() - a.lastMessageAt.getTime())
  },

  /**
   * Send message to chat session
   */
  async sendMessage(sessionId: string, content: string): Promise<void> {
    const session = chatStore.get()[sessionId]
    
    if (!session) {
      throw new Error(`Chat session with ID ${sessionId} not found`)
    }
    
    const message: ChatMessage = {
      id: generateMessageId(),
      sessionId,
      sender: 'user',
      content: content.trim(),
      timestamp: new Date(),
      type: 'text'
    }
    
    await this.addMessage(sessionId, message)
    
    // Clear typing indicator for this session
    const currentTyping = typingIndicators.get()
    if (currentTyping[sessionId]) {
      const updatedTyping = { ...currentTyping }
      delete updatedTyping[sessionId]
      typingIndicators.set(updatedTyping)
    }
  },

  /**
   * Add message to chat session
   */
  async addMessage(sessionId: string, message: Omit<ChatMessage, 'id' | 'sessionId'>): Promise<void> {
    const currentSessions = chatStore.get()
    const session = currentSessions[sessionId]
    
    if (!session) {
      throw new Error(`Chat session with ID ${sessionId} not found`)
    }
    
    const fullMessage: ChatMessage = {
      ...message,
      id: message.id || generateMessageId(),
      sessionId
    }
    
    const validationErrors = validateMessage(fullMessage)
    if (validationErrors.length > 0) {
      throw new Error(`Message validation failed: ${validationErrors.join(', ')}`)
    }
    
    const updatedSession = {
      ...session,
      messages: [...session.messages, fullMessage],
      lastMessageAt: fullMessage.timestamp
    }
    
    chatStore.setKey(sessionId, updatedSession)
    
    // Update unread count if message is from agent and session is not active
    if (fullMessage.sender === 'agent' && activeChatId.get() !== sessionId) {
      updateUnreadCount(sessionId, 1)
    }
    
    await saveChatSessionsToStorage()
    
    // Emit message sent event
    emitChatEvent('store:message:sent', fullMessage)
  },

  /**
   * Mark message as read
   */
  async markMessageAsRead(messageId: string): Promise<void> {
    // Find the session containing this message
    const sessions = chatStore.get()
    let targetSessionId: string | null = null
    
    for (const [sessionId, session] of Object.entries(sessions)) {
      if (session.messages.some(msg => msg.id === messageId)) {
        targetSessionId = sessionId
        break
      }
    }
    
    if (targetSessionId) {
      // Reset unread count for this session
      updateUnreadCount(targetSessionId, -unreadMessageCounts.get()[targetSessionId] || 0)
    }
  },

  /**
   * Set active chat
   */
  setActiveChat(sessionId: string | null): void {
    const previousId = activeChatId.get()
    activeChatId.set(sessionId)
    
    // Reset unread count for newly active chat
    if (sessionId) {
      updateUnreadCount(sessionId, -unreadMessageCounts.get()[sessionId] || 0)
    }
    
    // Save to storage
    persistenceStore.save(ACTIVE_CHAT_STORAGE_KEY, sessionId).catch(error => {
      console.error('Failed to save active chat to storage:', error)
    })
    
    // Emit selection change event
    emitChatEvent('selection:chat:changed', sessionId, previousId)
  },

  /**
   * Get active chat session
   */
  getActiveChat(): ChatSession | null {
    const sessionId = activeChatId.get()
    return sessionId ? chatStore.get()[sessionId] || null : null
  }
}

// Additional chat utilities
export const chatUtils = {
  /**
   * Set typing indicator
   */
  setTypingIndicator(sessionId: string, agentId: string, isTyping: boolean): void {
    const currentTyping = typingIndicators.get()
    
    if (isTyping) {
      typingIndicators.set({
        ...currentTyping,
        [sessionId]: {
          agentId,
          startedAt: new Date()
        }
      })
    } else {
      const updatedTyping = { ...currentTyping }
      delete updatedTyping[sessionId]
      typingIndicators.set(updatedTyping)
    }
  },

  /**
   * Get typing indicator for session
   */
  getTypingIndicator(sessionId: string): TypingIndicator | null {
    return typingIndicators.get()[sessionId] || null
  },

  /**
   * Add system message
   */
  async addSystemMessage(sessionId: string, content: string): Promise<void> {
    await chatActions.addMessage(sessionId, {
      sender: 'agent',
      content,
      timestamp: new Date(),
      type: 'system'
    })
  },

  /**
   * Add artifact change message
   */
  async addArtifactChangeMessage(
    sessionId: string,
    artifactId: string,
    changePreview: string,
    agentId: string
  ): Promise<void> {
    await chatActions.addMessage(sessionId, {
      sender: 'agent',
      content: `Suggested changes to artifact`,
      timestamp: new Date(),
      type: 'artifact_change',
      metadata: {
        artifactId,
        changePreview
      }
    })
  }
}

// Computed stores
export const activeChat: ComputedStoreContract<ChatSession | null> = computed(
  [chatStore, activeChatId],
  (sessions, id) => id ? sessions[id] || null : null
)

export const activeChats: ComputedStoreContract<ChatSession[]> = computed(
  [chatStore],
  (sessions) => Object.values(sessions).filter(session => session.isActive)
)

export const unreadMessages: ComputedStoreContract<number> = computed(
  [unreadMessageCounts],
  (counts) => Object.values(counts).reduce((total, count) => total + count, 0)
)

export const chatsByAgent: ComputedStoreContract<Record<string, ChatSession[]>> = computed(
  [chatStore],
  (sessions) => {
    const result: Record<string, ChatSession[]> = {}
    
    Object.values(sessions).forEach(session => {
      if (!result[session.agentId]) {
        result[session.agentId] = []
      }
      result[session.agentId].push(session)
    })
    
    // Sort each agent's chats by last message time
    Object.keys(result).forEach(agentId => {
      result[agentId].sort((a, b) => b.lastMessageAt.getTime() - a.lastMessageAt.getTime())
    })
    
    return result
  }
)

export const recentMessages: ComputedStoreContract<ChatMessage[]> = computed(
  [chatStore],
  (sessions) => {
    const allMessages: ChatMessage[] = []
    
    Object.values(sessions).forEach(session => {
      allMessages.push(...session.messages)
    })
    
    return allMessages
      .sort((a, b) => b.timestamp.getTime() - a.timestamp.getTime())
      .slice(0, 50) // Most recent 50 messages
  }
)

// Event system
type ChatEventMap = {
  'store:chat:started': (session: ChatSession) => void
  'store:chat:ended': (sessionId: string) => void
  'store:message:sent': (message: ChatMessage) => void
  'selection:chat:changed': (sessionId: string | null, previousId: string | null) => void
}

const chatEventHandlers = new Map<keyof ChatEventMap, Set<Function>>()

export function onChatEvent<K extends keyof ChatEventMap>(
  event: K,
  handler: ChatEventMap[K]
): () => void {
  if (!chatEventHandlers.has(event)) {
    chatEventHandlers.set(event, new Set())
  }
  
  chatEventHandlers.get(event)!.add(handler)
  
  return () => {
    chatEventHandlers.get(event)?.delete(handler)
  }
}

function emitChatEvent<K extends keyof ChatEventMap>(
  event: K,
  ...args: Parameters<ChatEventMap[K]>
): void {
  const handlers = chatEventHandlers.get(event)
  if (handlers) {
    handlers.forEach(handler => {
      try {
        (handler as any)(...args)
      } catch (error) {
        console.error(`Error in chat event handler for ${event}:`, error)
      }
    })
  }
}

// Initialize store
export async function initializeChatStore(): Promise<void> {
  await loadChatSessionsFromStorage()
}

// Auto-save on changes
chatStore.subscribe(() => {
  saveChatSessionsToStorage().catch(error => {
    console.error('Failed to auto-save chat sessions:', error)
  })
})

unreadMessageCounts.subscribe(() => {
  persistenceStore.save(UNREAD_COUNTS_STORAGE_KEY, unreadMessageCounts.get()).catch(error => {
    console.error('Failed to save unread counts:', error)
  })
})

activeChatId.subscribe(async (id) => {
  try {
    await persistenceStore.save(ACTIVE_CHAT_STORAGE_KEY, id)
  } catch (error) {
    console.error('Failed to save active chat ID:', error)
  }
})

// Clean up old typing indicators periodically
setInterval(() => {
  const currentTyping = typingIndicators.get()
  const updatedTyping: Record<string, TypingIndicator> = {}
  const fiveMinutesAgo = new Date(Date.now() - 5 * 60 * 1000)
  
  Object.entries(currentTyping).forEach(([sessionId, indicator]) => {
    if (indicator.startedAt > fiveMinutesAgo) {
      updatedTyping[sessionId] = indicator
    }
  })
  
  if (Object.keys(updatedTyping).length !== Object.keys(currentTyping).length) {
    typingIndicators.set(updatedTyping)
  }
}, 60000) // Check every minute

// Export for testing
export const ChatStoreUtils = {
  validateChatSession,
  validateMessage,
  generateChatSessionId,
  generateMessageId
}