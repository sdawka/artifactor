/**
 * Nanostores Contracts - Artifactor UI System
 * 
 * Defines the expected store interfaces, actions, and computed store behaviors.
 * These contracts ensure consistent state management patterns across the application.
 * 
 * Generated: 2025-09-10
 */

import { MapStore, Atom, ReadableAtom } from 'nanostores'

// Store Type Definitions

export interface AgentStoreContract extends MapStore<Record<string, UIAgent>> {
  // Store methods
  get(): Record<string, UIAgent>
  set(agents: Record<string, UIAgent>): void
  setKey(id: string, agent: UIAgent): void
  subscribe(callback: (agents: Record<string, UIAgent>) => void): () => void
}

export interface ArtifactStoreContract extends MapStore<Record<string, UIArtifact>> {
  get(): Record<string, UIArtifact>
  set(artifacts: Record<string, UIArtifact>): void
  setKey(id: string, artifact: UIArtifact): void
  subscribe(callback: (artifacts: Record<string, UIArtifact>) => void): () => void
}

export interface TemplateStoreContract extends MapStore<Record<string, UITemplate>> {
  get(): Record<string, UITemplate>
  set(templates: Record<string, UITemplate>): void
  setKey(id: string, template: UITemplate): void
  subscribe(callback: (templates: Record<string, UITemplate>) => void): () => void
}

export interface ChatStoreContract extends MapStore<Record<string, ChatSession>> {
  get(): Record<string, ChatSession>
  set(sessions: Record<string, ChatSession>): void
  setKey(id: string, session: ChatSession): void
  subscribe(callback: (sessions: Record<string, ChatSession>) => void): () => void
}

export interface AtomStoreContract<T> extends Atom<T> {
  get(): T
  set(value: T): void
  subscribe(callback: (value: T) => void): () => void
}

export interface ComputedStoreContract<T> extends ReadableAtom<T> {
  get(): T
  subscribe(callback: (value: T) => void): () => void
}

// Action Contracts

export interface AgentActionsContract {
  // Agent CRUD operations
  createAgent(template: UITemplate, name: string, instructions?: string): Promise<string>
  updateAgent(id: string, changes: Partial<UIAgent>): Promise<void>
  deleteAgent(id: string): Promise<void>
  getAgent(id: string): UIAgent | null
  
  // Agent relationships
  addRelationship(sourceId: string, targetId: string, type: AgentRelationship['type']): Promise<void>
  removeRelationship(relationshipId: string): Promise<void>
  updateRelationship(relationshipId: string, changes: Partial<AgentRelationship>): Promise<void>
  
  // Agent status
  setAgentStatus(id: string, status: UIAgent['status']): Promise<void>
  updateAgentPosition(id: string, position: { x: number, y: number }): Promise<void>
  
  // Agent selection
  selectAgent(id: string | null): void
  getSelectedAgent(): UIAgent | null
}

export interface ArtifactActionsContract {
  // Artifact CRUD operations
  createArtifact(name: string, type: UIArtifact['type'], content?: string): Promise<string>
  updateArtifact(id: string, changes: Partial<UIArtifact>): Promise<void>
  deleteArtifact(id: string): Promise<void>
  getArtifact(id: string): UIArtifact | null
  
  // Content management
  updateContent(id: string, content: string, source: 'user' | string): Promise<void>
  saveArtifact(id: string): Promise<void>
  revertArtifact(id: string): Promise<void>
  
  // Change management
  addPendingChange(artifactId: string, change: PendingChange): Promise<void>
  applyPendingChange(artifactId: string, changeId: string): Promise<void>
  rejectPendingChange(artifactId: string, changeId: string): Promise<void>
  clearPendingChanges(artifactId: string): Promise<void>
  
  // Artifact selection
  selectArtifact(id: string | null): void
  getSelectedArtifact(): UIArtifact | null
}

export interface TemplateActionsContract {
  // Template CRUD operations
  createTemplate(name: string, schema: any, instructions: string): Promise<string>
  updateTemplate(id: string, changes: Partial<UITemplate>): Promise<void>
  deleteTemplate(id: string): Promise<void>
  getTemplate(id: string): UITemplate | null
  
  // Template validation
  validateTemplate(template: Partial<UITemplate>): Promise<string[]>
  validateSchema(schema: any): Promise<boolean>
  
  // Built-in templates
  loadBuiltInTemplates(): Promise<void>
  getBuiltInTemplates(): UITemplate[]
}

export interface ChatActionsContract {
  // Chat session management
  startChat(agentId: string, artifactId?: string): Promise<string>
  endChat(sessionId: string): Promise<void>
  getActiveChats(): ChatSession[]
  getChatHistory(agentId: string): ChatSession[]
  
  // Message management
  sendMessage(sessionId: string, content: string): Promise<void>
  addMessage(sessionId: string, message: Omit<ChatMessage, 'id' | 'sessionId'>): Promise<void>
  markMessageAsRead(messageId: string): Promise<void>
  
  // Chat state
  setActiveChat(sessionId: string | null): void
  getActiveChat(): ChatSession | null
}

export interface WorkspaceActionsContract {
  // Workspace management
  createWorkspace(name: string, description?: string): Promise<Workspace>
  loadWorkspace(): Promise<Workspace | null>
  saveWorkspace(): Promise<void>
  exportWorkspace(): Promise<string>
  importWorkspace(data: string): Promise<void>
  
  // Auto-save
  enableAutoSave(interval?: number): void
  disableAutoSave(): void
  
  // Backup and restore
  createBackup(): Promise<void>
  restoreBackup(backupId: string): Promise<void>
  listBackups(): Promise<Array<{ id: string, timestamp: Date, size: number }>>
}

// Computed Store Contracts

export interface ComputedStoresContract {
  // Agent computations
  currentAgent: ComputedStoreContract<UIAgent | null>
  agentList: ComputedStoreContract<UIAgent[]>
  agentsByStatus: ComputedStoreContract<Record<UIAgent['status'], UIAgent[]>>
  processingAgents: ComputedStoreContract<UIAgent[]>
  
  // Artifact computations
  activeArtifact: ComputedStoreContract<UIArtifact | null>
  artifactList: ComputedStoreContract<UIArtifact[]>
  dirtyArtifacts: ComputedStoreContract<UIArtifact[]>
  artifactsByType: ComputedStoreContract<Record<UIArtifact['type'], UIArtifact[]>>
  
  // Relationship computations
  agentRelationships: ComputedStoreContract<AgentRelationship[]>
  relationshipsByAgent: ComputedStoreContract<Record<string, AgentRelationship[]>>
  
  // Graph computations
  graphNodes: ComputedStoreContract<GraphNode[]>
  graphLinks: ComputedStoreContract<GraphLink[]>
  
  // Chat computations
  activeChats: ComputedStoreContract<ChatSession[]>
  unreadMessages: ComputedStoreContract<number>
  chatsByAgent: ComputedStoreContract<Record<string, ChatSession[]>>
  
  // Pending changes computations
  allPendingChanges: ComputedStoreContract<PendingChange[]>
  pendingChangesByArtifact: ComputedStoreContract<Record<string, PendingChange[]>>
  highConfidenceChanges: ComputedStoreContract<PendingChange[]>
}

// Event Contracts

export interface StoreEventContract {
  // Store change events
  'store:agent:created': (agent: UIAgent) => void
  'store:agent:updated': (id: string, changes: Partial<UIAgent>) => void
  'store:agent:deleted': (id: string) => void
  
  'store:artifact:created': (artifact: UIArtifact) => void
  'store:artifact:updated': (id: string, changes: Partial<UIArtifact>) => void
  'store:artifact:deleted': (id: string) => void
  'store:artifact:content_changed': (id: string, content: string, source: string) => void
  
  'store:chat:started': (session: ChatSession) => void
  'store:chat:ended': (sessionId: string) => void
  'store:message:sent': (message: ChatMessage) => void
  
  'store:workspace:saved': (workspace: Workspace) => void
  'store:workspace:loaded': (workspace: Workspace) => void
  
  // Selection change events
  'selection:agent:changed': (agentId: string | null, previousId: string | null) => void
  'selection:artifact:changed': (artifactId: string | null, previousId: string | null) => void
  'selection:chat:changed': (sessionId: string | null, previousId: string | null) => void
  
  // Processing events
  'processing:started': (agentId: string, operation: string) => void
  'processing:completed': (agentId: string, operation: string, result: any) => void
  'processing:failed': (agentId: string, operation: string, error: Error) => void
  
  // Pending change events
  'changes:suggested': (artifactId: string, change: PendingChange) => void
  'changes:applied': (artifactId: string, changeId: string) => void
  'changes:rejected': (artifactId: string, changeId: string) => void
}

// Persistence Contracts

export interface PersistenceContract {
  // Local storage operations
  save<T>(key: string, value: T): Promise<void>
  load<T>(key: string): Promise<T | null>
  remove(key: string): Promise<void>
  clear(): Promise<void>
  
  // Batch operations
  saveBatch(items: Record<string, any>): Promise<void>
  loadBatch(keys: string[]): Promise<Record<string, any>>
  
  // Storage events
  onStorageChange(callback: (key: string, oldValue: any, newValue: any) => void): () => void
  
  // Storage info
  getStorageSize(): Promise<number>
  getStorageQuota(): Promise<{ used: number, available: number }>
}

// Validation Contracts

export interface StoreValidationContract {
  // Entity validation
  validateAgent(agent: Partial<UIAgent>): string[]
  validateArtifact(artifact: Partial<UIArtifact>): string[]
  validateTemplate(template: Partial<UITemplate>): string[]
  validateChatSession(session: Partial<ChatSession>): string[]
  
  // Relationship validation
  validateRelationship(relationship: Partial<AgentRelationship>): string[]
  checkCircularDependencies(relationships: AgentRelationship[]): string[]
  
  // State consistency validation
  validateStoreConsistency(): Promise<string[]>
  validateReferences(): Promise<string[]>
}

// Testing Contracts

export interface StoreTestContract {
  // Mock store creation
  createMockAgentStore(initialData?: Record<string, UIAgent>): AgentStoreContract
  createMockArtifactStore(initialData?: Record<string, UIArtifact>): ArtifactStoreContract
  createMockChatStore(initialData?: Record<string, ChatSession>): ChatStoreContract
  
  // Test utilities
  resetAllStores(): void
  populateTestData(): void
  clearTestData(): void
  
  // Store state inspection
  getStoreSnapshot(): Record<string, any>
  restoreStoreSnapshot(snapshot: Record<string, any>): void
  
  // Event tracking
  trackStoreEvents(): () => Array<{ event: string, data: any, timestamp: Date }>
  clearEventHistory(): void
}

// Migration Contracts

export interface StoreMigrationContract {
  // Version management
  getCurrentVersion(): number
  getTargetVersion(): number
  
  // Migration operations
  migrateStore(fromVersion: number, toVersion: number, data: any): Promise<any>
  validateMigration(data: any): Promise<boolean>
  
  // Rollback support
  createMigrationBackup(): Promise<string>
  rollbackMigration(backupId: string): Promise<void>
}

// Export types from data model
export type {
  UIAgent,
  UIArtifact,
  UITemplate,
  AgentRelationship,
  ChatSession,
  ChatMessage,
  PendingChange,
  Workspace,
  GraphNode,
  GraphLink
} from '../data-model.md'