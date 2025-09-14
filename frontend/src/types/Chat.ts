/**
 * TypeScript interfaces for ChatSession and message types
 * Based on data-model.md specification for Artifactor UI System
 */

/**
 * Message sender types
 */
export type MessageSender = 'user' | 'agent'

/**
 * Chat message types
 */
export type MessageType = 'text' | 'artifact_change' | 'system'

/**
 * Message metadata for different message types
 */
export interface MessageMetadata {
  /** Artifact ID for artifact_change messages */
  artifactId?: string
  
  /** Diff preview for artifact changes */
  changePreview?: string
  
  /** System message category */
  systemType?: 'connection' | 'error' | 'info' | 'warning'
  
  /** Processing status for agent responses */
  processingStatus?: 'thinking' | 'generating' | 'complete'
  
  /** Confidence level for agent suggestions (0-1) */
  confidence?: number
  
  /** Related message ID for threading */
  replyTo?: string
}

/**
 * Individual chat message
 */
export interface ChatMessage {
  /** Unique message identifier */
  id: string
  
  /** Session this message belongs to */
  sessionId: string
  
  /** Who sent the message */
  sender: MessageSender
  
  /** Message content */
  content: string
  
  /** When the message was sent */
  timestamp: Date
  
  /** Type of message */
  type: MessageType
  
  /** Optional metadata based on message type */
  metadata?: MessageMetadata
}

/**
 * Chat session between user and agent
 */
export interface ChatSession {
  /** Unique session identifier */
  id: string
  
  /** Agent participating in this chat */
  agentId: string
  
  /** All messages in chronological order */
  messages: ChatMessage[]
  
  /** Artifact being discussed (optional) */
  artifactId?: string
  
  /** Whether chat is currently active */
  isActive: boolean
  
  /** When the session started */
  startedAt: Date
  
  /** Timestamp of most recent message */
  lastMessageAt: Date
  
  /** Session title (auto-generated or user-set) */
  title?: string
  
  /** Session metadata */
  metadata?: {
    /** Session purpose or context */
    context?: string
    
    /** Whether session is pinned */
    isPinned?: boolean
    
    /** Session tags for organization */
    tags?: string[]
  }
}

/**
 * Chat session creation parameters
 */
export interface CreateChatSessionParams {
  agentId: string
  artifactId?: string
  initialMessage?: string
  context?: string
}

/**
 * Message creation parameters
 */
export interface CreateMessageParams {
  sessionId: string
  sender: MessageSender
  content: string
  type?: MessageType
  metadata?: MessageMetadata
}

/**
 * Chat session update parameters
 */
export interface UpdateChatSessionParams {
  title?: string
  isActive?: boolean
  artifactId?: string
  metadata?: ChatSession['metadata']
}

/**
 * Chat typing indicator
 */
export interface TypingIndicator {
  sessionId: string
  agentId: string
  isTyping: boolean
  startedAt: Date
}

/**
 * Chat session filters for organizing chats
 */
export interface ChatSessionFilters {
  agentId?: string
  artifactId?: string
  isActive?: boolean
  isPinned?: boolean
  tags?: string[]
  startDate?: Date
  endDate?: Date
}

/**
 * Validation utilities for chat data
 */
export class ChatValidator {
  /**
   * Validates message content
   */
  static validateMessageContent(content: string): boolean {
    return content.length > 0 && content.length <= 10000
  }
  
  /**
   * Validates session title
   */
  static validateSessionTitle(title: string): boolean {
    return title.length > 0 && title.length <= 200
  }
  
  /**
   * Validates message metadata based on type
   */
  static validateMessageMetadata(type: MessageType, metadata?: MessageMetadata): string[] {
    const errors: string[] = []
    
    if (type === 'artifact_change') {
      if (!metadata?.artifactId) {
        errors.push('Artifact change messages require artifactId in metadata')
      }
    }
    
    if (type === 'system') {
      if (!metadata?.systemType) {
        errors.push('System messages require systemType in metadata')
      }
    }
    
    if (metadata?.confidence !== undefined) {
      if (metadata.confidence < 0 || metadata.confidence > 1) {
        errors.push('Confidence must be between 0 and 1')
      }
    }
    
    return errors
  }
  
  /**
   * Validates complete chat message
   */
  static validateMessage(message: Partial<ChatMessage>): string[] {
    const errors: string[] = []
    
    if (!message.id) {
      errors.push('Message ID is required')
    }
    
    if (!message.sessionId) {
      errors.push('Session ID is required')
    }
    
    if (!message.sender) {
      errors.push('Message sender is required')
    }
    
    if (!message.content || !this.validateMessageContent(message.content)) {
      errors.push('Message content must be 1-10000 characters')
    }
    
    if (!message.type) {
      errors.push('Message type is required')
    }
    
    if (message.type && message.metadata) {
      errors.push(...this.validateMessageMetadata(message.type, message.metadata))
    }
    
    return errors
  }
  
  /**
   * Validates complete chat session
   */
  static validateSession(session: Partial<ChatSession>): string[] {
    const errors: string[] = []
    
    if (!session.id) {
      errors.push('Session ID is required')
    }
    
    if (!session.agentId) {
      errors.push('Agent ID is required')
    }
    
    if (session.title && !this.validateSessionTitle(session.title)) {
      errors.push('Session title must be 1-200 characters')
    }
    
    if (session.messages) {
      session.messages.forEach((message, index) => {
        const messageErrors = this.validateMessage(message)
        if (messageErrors.length > 0) {
          errors.push(`Message ${index}: ${messageErrors.join(', ')}`)
        }
      })
    }
    
    return errors
  }
}

/**
 * Chat utility functions
 */
export class ChatUtils {
  /**
   * Generates a session title based on context
   */
  static generateSessionTitle(agentName: string, artifactName?: string): string {
    if (artifactName) {
      return `Chat with ${agentName} about ${artifactName}`
    }
    return `Chat with ${agentName}`
  }
  
  /**
   * Formats message timestamp for display
   */
  static formatMessageTime(timestamp: Date): string {
    const now = new Date()
    const diff = now.getTime() - timestamp.getTime()
    const minutes = Math.floor(diff / (1000 * 60))
    const hours = Math.floor(diff / (1000 * 60 * 60))
    const days = Math.floor(diff / (1000 * 60 * 60 * 24))
    
    if (minutes < 1) return 'now'
    if (minutes < 60) return `${minutes}m ago`
    if (hours < 24) return `${hours}h ago`
    if (days < 7) return `${days}d ago`
    
    return timestamp.toLocaleDateString()
  }
  
  /**
   * Creates a system message
   */
  static createSystemMessage(
    sessionId: string,
    content: string,
    systemType: MessageMetadata['systemType'] = 'info'
  ): ChatMessage {
    return {
      id: this.generateMessageId(),
      sessionId,
      sender: 'agent',
      content,
      timestamp: new Date(),
      type: 'system',
      metadata: { systemType }
    }
  }
  
  /**
   * Creates an artifact change message
   */
  static createArtifactChangeMessage(
    sessionId: string,
    artifactId: string,
    changePreview: string,
    agentId: string
  ): ChatMessage {
    return {
      id: this.generateMessageId(),
      sessionId,
      sender: 'agent',
      content: `Suggested changes to artifact`,
      timestamp: new Date(),
      type: 'artifact_change',
      metadata: { artifactId, changePreview }
    }
  }
  
  /**
   * Filters messages by type
   */
  static filterMessagesByType(messages: ChatMessage[], type: MessageType): ChatMessage[] {
    return messages.filter(message => message.type === type)
  }
  
  /**
   * Gets last user message in session
   */
  static getLastUserMessage(messages: ChatMessage[]): ChatMessage | null {
    const userMessages = messages.filter(m => m.sender === 'user')
    return userMessages.length > 0 ? userMessages[userMessages.length - 1] : null
  }
  
  /**
   * Checks if agent is currently typing
   */
  static isAgentTyping(session: ChatSession): boolean {
    const lastMessage = session.messages[session.messages.length - 1]
    return lastMessage?.sender === 'user' && 
           lastMessage?.metadata?.processingStatus === 'thinking'
  }
  
  /**
   * Generates unique message ID
   */
  static generateMessageId(): string {
    return `msg_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`
  }
  
  /**
   * Generates unique session ID
   */
  static generateSessionId(): string {
    return `session_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`
  }
}

/**
 * Utility type for chat store operations
 */
export type ChatStoreOperations = {
  createSession: (params: CreateChatSessionParams) => ChatSession
  updateSession: (id: string, params: UpdateChatSessionParams) => ChatSession | null
  deleteSession: (id: string) => boolean
  addMessage: (params: CreateMessageParams) => ChatMessage
  getActiveSession: (agentId: string) => ChatSession | null
  getSessionsByAgent: (agentId: string) => ChatSession[]
  getSessionsByArtifact: (artifactId: string) => ChatSession[]
  filterSessions: (filters: ChatSessionFilters) => ChatSession[]
  setTyping: (sessionId: string, isTyping: boolean) => void
}

/**
 * Type for chat events
 */
export type ChatEvent = 
  | { type: 'session:created'; session: ChatSession }
  | { type: 'session:updated'; session: ChatSession }
  | { type: 'session:deleted'; sessionId: string }
  | { type: 'session:activated'; sessionId: string }
  | { type: 'session:deactivated'; sessionId: string }
  | { type: 'message:sent'; message: ChatMessage }
  | { type: 'message:received'; message: ChatMessage }
  | { type: 'agent:typing'; sessionId: string; agentId: string; isTyping: boolean }
  | { type: 'agent:processing'; sessionId: string; agentId: string; status: MessageMetadata['processingStatus'] }