/**
 * Artifactor Integration Contracts - Artifactor UI System
 * 
 * Defines the expected interfaces for integrating with the Artifactor TypeScript library.
 * These contracts specify how the UI layer communicates with AI agents and manages artifacts.
 * 
 * Generated: 2025-09-10
 */

import { EventEmitter } from 'events'

// Artifactor Library Integration Interfaces

export interface ArtifactorClientContract {
  // Factory methods
  createAgent(template: UITemplate): Promise<ArtifactorAgent>
  createArtifact(type: string, content: string, metadata?: Record<string, any>): Promise<ArtifactorArtifact>
  
  // Configuration
  configure(options: ArtifactorOptions): void
  getConfiguration(): ArtifactorOptions
  
  // Event system
  on(event: string, listener: Function): void
  off(event: string, listener: Function): void
  emit(event: string, ...args: any[]): void
  
  // Lifecycle
  initialize(): Promise<void>
  destroy(): Promise<void>
}

export interface ArtifactorOptions {
  llmClient?: any // OpenAI-compatible client
  eventSystem?: EventEmitter
  versionHistory?: boolean
  maxVersions?: number
}

export interface ArtifactorAgent {
  // Identity
  id: string
  template: ArtifactorTemplate
  
  // Configuration
  setInstructions(instructions: string): void
  getInstructions(): string
  setCapabilities(capabilities: string[]): void
  getCapabilities(): string[]
  
  // Communication
  chat(message: string, context?: ChatContext): Promise<ChatResponse>
  processArtifact(artifact: ArtifactorArtifact, instruction: string): Promise<ProcessingResult>
  
  // Collaboration
  addCollaborator(agent: ArtifactorAgent, relationship: CollaborationRelationship): void
  removeCollaborator(agentId: string): void
  getCollaborators(): ArtifactorAgent[]
  
  // Events
  on(event: AgentEvent, listener: Function): void
  off(event: AgentEvent, listener: Function): void
  
  // State
  getStatus(): 'idle' | 'processing' | 'error'
  getLastActivity(): Date
}

export interface ArtifactorTemplate {
  // Identity
  id: string
  name: string
  version: string
  
  // Schema
  getSchema(): JSONSchema
  validateContent(content: any): ValidationResult
  
  // Instructions
  getInstructions(): string
  getQualityCriteria(): string[]
  
  // Metadata
  getMetadata(): Record<string, any>
  setMetadata(metadata: Record<string, any>): void
}

export interface ArtifactorArtifact {
  // Identity
  id: string
  type: string
  
  // Content
  getContent(): string
  setContent(content: string, source: 'user' | string): Promise<void>
  
  // Metadata
  getMetadata(): Record<string, any>
  setMetadata(metadata: Record<string, any>): void
  
  // Version history
  getVersion(): number
  getVersionHistory(): ArtifactVersion[]
  revertToVersion(version: number): Promise<void>
  
  // Subscriptions
  subscribe(callback: (change: ArtifactChange) => void): () => void
  
  // Validation
  validate(): Promise<ValidationResult>
  
  // Events
  on(event: ArtifactEvent, listener: Function): void
  off(event: ArtifactEvent, listener: Function): void
}

// Event Definitions

export type AgentEvent = 
  | 'processing:start'
  | 'processing:complete'  
  | 'processing:error'
  | 'chat:message'
  | 'collaboration:request'
  | 'status:change'

export type ArtifactEvent =
  | 'content:change'
  | 'version:create'
  | 'validation:complete'
  | 'subscription:update'

// Data Structures

export interface ChatContext {
  artifactId?: string
  previousMessages?: ChatMessage[]
  metadata?: Record<string, any>
}

export interface ChatResponse {
  content: string
  type: 'text' | 'artifact_suggestion' | 'clarification'
  confidence: number
  suggestions?: ArtifactSuggestion[]
  metadata?: Record<string, any>
}

export interface ProcessingResult {
  status: 'success' | 'error' | 'partial'
  changes?: ArtifactSuggestion[]
  errors?: ProcessingError[]
  metadata?: Record<string, any>
}

export interface ArtifactSuggestion {
  id: string
  type: 'insert' | 'delete' | 'replace'
  position: { line: number, column: number }
  content: string
  oldContent?: string
  reason: string
  confidence: number
}

export interface ProcessingError {
  code: string
  message: string
  context?: Record<string, any>
}

export interface CollaborationRelationship {
  type: 'peer' | 'reviewer' | 'dependent'
  permissions: CollaborationPermission[]
  metadata?: Record<string, any>
}

export type CollaborationPermission = 
  | 'read'
  | 'suggest'  
  | 'approve'
  | 'edit'

export interface ArtifactVersion {
  version: number
  content: string
  timestamp: Date
  author: string
  changes?: ArtifactChange[]
  metadata?: Record<string, any>
}

export interface ArtifactChange {
  type: 'content' | 'metadata' | 'schema'
  path: string
  oldValue: any
  newValue: any
  timestamp: Date
  source: string
}

export interface ValidationResult {
  valid: boolean
  errors: ValidationError[]
  warnings: ValidationWarning[]
}

export interface ValidationError {
  code: string
  message: string
  path?: string
  context?: Record<string, any>
}

export interface ValidationWarning {
  code: string
  message: string
  path?: string
  context?: Record<string, any>
}

// Integration Service Contracts

export interface ArtifactorIntegrationService {
  // Initialization
  initialize(options: ArtifactorOptions): Promise<void>
  isInitialized(): boolean
  
  // Agent management
  createUIAgent(template: UITemplate, config: AgentConfig): Promise<UIAgent>
  getArtifactorAgent(uiAgentId: string): ArtifactorAgent | null
  syncAgentChanges(uiAgent: UIAgent): Promise<void>
  
  // Artifact management
  createUIArtifact(type: string, content: string): Promise<UIArtifact>
  getArtifactorArtifact(uiArtifactId: string): ArtifactorArtifact | null
  syncArtifactContent(uiArtifact: UIArtifact): Promise<void>
  
  // Chat integration
  sendChatMessage(sessionId: string, message: string): Promise<ChatResponse>
  startAgentProcessing(agentId: string, artifactId: string, instruction: string): Promise<ProcessingResult>
  
  // Event bridging
  setupEventBridge(): void
  teardownEventBridge(): void
  
  // Error handling
  handleArtifactorError(error: Error, context: string): void
  getLastError(): Error | null
}

export interface AgentConfig {
  name: string
  instructions?: string
  capabilities?: string[]
  collaborators?: string[]
  metadata?: Record<string, any>
}

// Event Bridge Contracts

export interface EventBridgeContract {
  // Artifactor → UI events
  onAgentProcessingStart(agentId: string): void
  onAgentProcessingComplete(agentId: string, result: ProcessingResult): void
  onAgentProcessingError(agentId: string, error: ProcessingError): void
  onArtifactSuggestion(suggestion: ArtifactSuggestion): void
  onArtifactChange(change: ArtifactChange): void
  onChatMessage(message: ChatResponse): void
  
  // UI → Artifactor events
  emitUserEdit(artifactId: string, content: string): void
  emitAgentInstruction(agentId: string, instruction: string): void
  emitCollaborationRequest(sourceId: string, targetId: string, type: string): void
  
  // Event subscription management
  subscribeToArtifactorEvents(): void
  unsubscribeFromArtifactorEvents(): void
  subscribeToUIEvents(): void  
  unsubscribeFromUIEvents(): void
}

// Configuration Contracts

export interface UIArtifactorConfig {
  // LLM configuration
  llmProvider: 'openai' | 'anthropic' | 'custom'
  llmApiKey?: string
  llmBaseUrl?: string
  llmModel?: string
  
  // Processing options
  maxConcurrentAgents: number
  processingTimeout: number
  autoSaveInterval: number
  
  // Feature flags
  enableRealTimeCollaboration: boolean
  enableVersionHistory: boolean
  enableArtifactValidation: boolean
  
  // UI preferences
  defaultAgentColor: string
  graphAnimationSpeed: number
  chatWindowPosition: 'floating' | 'sidebar'
}

// Testing Contracts

export interface ArtifactorTestContract {
  // Mock services
  createMockArtifactorClient(): ArtifactorClientContract
  createMockAgent(template: UITemplate): ArtifactorAgent
  createMockArtifact(type: string, content: string): ArtifactorArtifact
  
  // Test data
  generateTestAgent(): UIAgent
  generateTestArtifact(): UIArtifact
  generateTestTemplate(): UITemplate
  generateTestChatSession(): ChatSession
  
  // Event simulation
  simulateAgentProcessing(agentId: string, duration?: number): Promise<ProcessingResult>
  simulateArtifactSuggestion(artifactId: string, suggestion: Partial<ArtifactSuggestion>): void
  simulateChatMessage(sessionId: string, message: Partial<ChatMessage>): void
  simulateProcessingError(agentId: string, error: Partial<ProcessingError>): void
  
  // State verification
  verifyAgentState(agentId: string, expectedState: Partial<UIAgent>): boolean
  verifyArtifactState(artifactId: string, expectedState: Partial<UIArtifact>): boolean
  verifyIntegrationConsistency(): Promise<string[]>
  
  // Performance testing
  measureProcessingLatency(operation: string): Promise<number>
  measureMemoryUsage(): Promise<{ heap: number, external: number }>
  stressTestConcurrentAgents(count: number): Promise<PerformanceResult[]>
}

export interface PerformanceResult {
  operation: string
  duration: number
  memory: number
  success: boolean
  error?: string
}

// Error Handling Contracts

export interface ArtifactorErrorContract {
  // Error types
  ConnectionError: new (message: string, context?: any) => Error
  ValidationError: new (message: string, errors: ValidationError[]) => Error
  ProcessingError: new (message: string, agentId: string, context?: any) => Error
  ConfigurationError: new (message: string, config: any) => Error
  
  // Error handling
  handleError(error: Error): void
  isRetryableError(error: Error): boolean
  getErrorContext(error: Error): Record<string, any>
  
  // Error recovery
  recoverFromConnectionError(): Promise<boolean>
  recoverFromProcessingError(agentId: string): Promise<boolean>
  resetErrorState(): void
  
  // Error reporting
  reportError(error: Error, context: string): Promise<void>
  getErrorMetrics(): ErrorMetrics
}

export interface ErrorMetrics {
  totalErrors: number
  errorsByType: Record<string, number>
  averageRecoveryTime: number
  lastError?: {
    message: string
    timestamp: Date
    context: Record<string, any>
  }
}

// Type imports from UI data model
export type {
  UIAgent,
  UIArtifact,
  UITemplate,
  ChatSession,
  ChatMessage,
  PendingChange
} from '../data-model.md'

// JSON Schema type definition
export interface JSONSchema {
  type: string
  properties?: Record<string, any>
  required?: string[]
  additionalProperties?: boolean
  [key: string]: any
}