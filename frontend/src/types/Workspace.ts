/**
 * TypeScript interfaces for ChangeEvent and workspace types
 * Based on data-model.md specification for Artifactor UI System
 */

import type { UIAgent, AgentRelationship } from './Agent'
import type { UIArtifact } from './Artifact'
import type { UITemplate } from './Template'
import type { ChatSession } from './Chat'

/**
 * Workspace view types
 */
export type WorkspaceView = 'agents' | 'artifacts' | 'graph' | 'chat'

/**
 * Main workspace container holding all entities
 */
export interface Workspace {
  /** Unique workspace identifier */
  id: string
  
  /** Workspace display name */
  name: string
  
  /** Optional workspace description */
  description?: string
  
  /** All agents in the workspace */
  agents: Record<string, UIAgent>
  
  /** All artifacts in the workspace */
  artifacts: Record<string, UIArtifact>
  
  /** All templates available in workspace */
  templates: Record<string, UITemplate>
  
  /** Agent relationships */
  relationships: AgentRelationship[]
  
  /** Active chat sessions */
  chatSessions: Record<string, ChatSession>
  
  /** Current UI view */
  currentView: WorkspaceView
  
  /** Currently selected agent */
  selectedAgentId?: string
  
  /** Currently selected artifact */
  selectedArtifactId?: string
  
  /** Workspace version for change tracking */
  version: number
  
  /** Last save timestamp */
  lastSaved: Date
  
  /** Auto-save enabled */
  autoSave: boolean
  
  /** Workspace metadata */
  metadata?: {
    /** Creation timestamp */
    createdAt: Date
    
    /** Last modified timestamp */
    lastModified: Date
    
    /** Workspace tags */
    tags?: string[]
    
    /** Workspace color theme */
    theme?: string
    
    /** Custom workspace settings */
    settings?: Record<string, any>
  }
}

/**
 * Workspace creation parameters
 */
export interface CreateWorkspaceParams {
  name: string
  description?: string
  autoSave?: boolean
  theme?: string
  tags?: string[]
}

/**
 * Workspace update parameters
 */
export interface UpdateWorkspaceParams {
  name?: string
  description?: string
  currentView?: WorkspaceView
  selectedAgentId?: string
  selectedArtifactId?: string
  autoSave?: boolean
  metadata?: Partial<Workspace['metadata']>
}

/**
 * Change event types for artifact editing
 */
export type ChangeEventType = 'edit' | 'suggestion' | 'approval' | 'rejection'

/**
 * Change event status
 */
export type ChangeEventStatus = 'pending' | 'applied' | 'rejected'

/**
 * Line-based change details
 */
export interface ChangeDetails {
  /** Original content */
  old: string
  
  /** New content */
  new: string
  
  /** Starting line number (0-based) */
  startLine: number
  
  /** Ending line number (0-based) */
  endLine: number
}

/**
 * Change event metadata
 */
export interface ChangeEventMetadata {
  /** Reason for rejection */
  reason?: string
  
  /** Agent confidence (0-1) */
  confidence?: number
  
  /** Change category */
  category?: 'content' | 'structure' | 'style' | 'format'
  
  /** Related artifact version */
  artifactVersion?: number
  
  /** Change priority */
  priority?: 'low' | 'medium' | 'high'
}

/**
 * Change event for artifact editing and collaboration
 */
export interface ChangeEvent {
  /** Unique event identifier */
  id: string
  
  /** Artifact being changed */
  artifactId: string
  
  /** Source of change ('user' or agent ID) */
  sourceId: string
  
  /** Type of change event */
  type: ChangeEventType
  
  /** Detailed change information */
  changes: ChangeDetails
  
  /** When the change occurred */
  timestamp: Date
  
  /** Current status of the change */
  status: ChangeEventStatus
  
  /** Optional metadata */
  metadata?: ChangeEventMetadata
}

/**
 * Graph viewport state for visualization
 */
export interface GraphViewport {
  /** X-axis offset */
  x: number
  
  /** Y-axis offset */
  y: number
  
  /** Zoom scale factor */
  scale: number
  
  /** Whether viewport is locked */
  locked?: boolean
}

/**
 * UI state management
 */
export interface UIState {
  /** Current workspace view */
  currentView: WorkspaceView
  
  /** Sidebar collapsed state */
  sidebarCollapsed: boolean
  
  /** Graph viewport state */
  graphViewport: GraphViewport
  
  /** Currently processing agents */
  processingAgents: Set<string>
  
  /** Active modal/dialog */
  activeModal?: string
  
  /** Loading states */
  loading: {
    workspace: boolean
    agents: boolean
    artifacts: boolean
    templates: boolean
  }
  
  /** Error states */
  errors: {
    workspace?: string
    agents?: Record<string, string>
    artifacts?: Record<string, string>
    network?: string
  }
}

/**
 * Local storage schema
 */
export interface StoredWorkspace {
  /** Schema version for migrations */
  version: number
  
  /** Workspace data */
  data: Workspace
  
  /** Storage timestamp */
  timestamp: Date
}

/**
 * Storage settings
 */
export interface StorageSettings {
  /** UI theme */
  theme: 'light' | 'dark'
  
  /** Auto-save enabled */
  autoSave: boolean
  
  /** Auto-save interval in milliseconds */
  autoSaveInterval: number
  
  /** Graph animation enabled */
  graphAnimation: boolean
  
  /** Chat notifications enabled */
  chatNotifications: boolean
  
  /** Recent workspaces */
  recentWorkspaces: string[]
  
  /** User preferences */
  preferences: {
    /** Default view on startup */
    defaultView: WorkspaceView
    
    /** Maximum recent items */
    maxRecentItems: number
    
    /** Keyboard shortcuts enabled */
    keyboardShortcuts: boolean
  }
}

/**
 * Storage migration interface
 */
export interface StorageMigration {
  /** Source version */
  fromVersion: number
  
  /** Target version */
  toVersion: number
  
  /** Migration function */
  migrate: (data: any) => any
  
  /** Migration description */
  description: string
}

/**
 * Validation utilities for workspace data
 */
export class WorkspaceValidator {
  /**
   * Validates workspace name
   */
  static validateName(name: string): boolean {
    return name.length > 0 && name.length <= 100
  }
  
  /**
   * Validates workspace description
   */
  static validateDescription(description: string): boolean {
    return description.length <= 500
  }
  
  /**
   * Validates graph viewport
   */
  static validateViewport(viewport: GraphViewport): boolean {
    return typeof viewport.x === 'number' &&
           typeof viewport.y === 'number' &&
           typeof viewport.scale === 'number' &&
           viewport.scale > 0 &&
           !isNaN(viewport.x) &&
           !isNaN(viewport.y) &&
           !isNaN(viewport.scale)
  }
  
  /**
   * Validates change event
   */
  static validateChangeEvent(event: Partial<ChangeEvent>): string[] {
    const errors: string[] = []
    
    if (!event.id) {
      errors.push('Change event ID is required')
    }
    
    if (!event.artifactId) {
      errors.push('Artifact ID is required')
    }
    
    if (!event.sourceId) {
      errors.push('Source ID is required')
    }
    
    if (!event.type) {
      errors.push('Change event type is required')
    }
    
    if (!event.changes) {
      errors.push('Change details are required')
    } else {
      if (event.changes.startLine < 0) {
        errors.push('Start line must be >= 0')
      }
      if (event.changes.endLine < event.changes.startLine) {
        errors.push('End line must be >= start line')
      }
    }
    
    if (event.metadata?.confidence !== undefined) {
      const confidence = event.metadata.confidence
      if (confidence < 0 || confidence > 1) {
        errors.push('Confidence must be between 0 and 1')
      }
    }
    
    return errors
  }
  
  /**
   * Validates complete workspace
   */
  static validateWorkspace(workspace: Partial<Workspace>): string[] {
    const errors: string[] = []
    
    if (!workspace.id) {
      errors.push('Workspace ID is required')
    }
    
    if (!workspace.name || !this.validateName(workspace.name)) {
      errors.push('Workspace name must be 1-100 characters')
    }
    
    if (workspace.description && !this.validateDescription(workspace.description)) {
      errors.push('Workspace description must be <= 500 characters')
    }
    
    if (workspace.version !== undefined && workspace.version < 1) {
      errors.push('Workspace version must be >= 1')
    }
    
    // Validate entity ID uniqueness
    if (workspace.agents && workspace.artifacts) {
      const agentIds = Object.keys(workspace.agents)
      const artifactIds = Object.keys(workspace.artifacts)
      const duplicates = agentIds.filter(id => artifactIds.includes(id))
      
      if (duplicates.length > 0) {
        errors.push(`Duplicate IDs between agents and artifacts: ${duplicates.join(', ')}`)
      }
    }
    
    return errors
  }
}

/**
 * Workspace utility functions
 */
export class WorkspaceUtils {
  /**
   * Generates unique workspace ID
   */
  static generateWorkspaceId(): string {
    return `workspace_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`
  }
  
  /**
   * Creates empty workspace
   */
  static createEmptyWorkspace(name: string): Workspace {
    const now = new Date()
    
    return {
      id: this.generateWorkspaceId(),
      name,
      agents: {},
      artifacts: {},
      templates: {},
      relationships: [],
      chatSessions: {},
      currentView: 'agents',
      version: 1,
      lastSaved: now,
      autoSave: true,
      metadata: {
        createdAt: now,
        lastModified: now
      }
    }
  }
  
  /**
   * Gets workspace statistics
   */
  static getWorkspaceStats(workspace: Workspace): {
    agentCount: number
    artifactCount: number
    templateCount: number
    relationshipCount: number
    chatSessionCount: number
    activeChats: number
  } {
    return {
      agentCount: Object.keys(workspace.agents).length,
      artifactCount: Object.keys(workspace.artifacts).length,
      templateCount: Object.keys(workspace.templates).length,
      relationshipCount: workspace.relationships.length,
      chatSessionCount: Object.keys(workspace.chatSessions).length,
      activeChats: Object.values(workspace.chatSessions).filter(s => s.isActive).length
    }
  }
  
  /**
   * Validates entity references in workspace
   */
  static validateEntityReferences(workspace: Workspace): string[] {
    const errors: string[] = []
    const agentIds = Object.keys(workspace.agents)
    const artifactIds = Object.keys(workspace.artifacts)
    const templateIds = Object.keys(workspace.templates)
    
    // Check agent template references
    Object.values(workspace.agents).forEach(agent => {
      if (!templateIds.includes(agent.template.id)) {
        errors.push(`Agent ${agent.id} references missing template ${agent.template.id}`)
      }
    })
    
    // Check relationship references
    workspace.relationships.forEach(rel => {
      if (!agentIds.includes(rel.sourceAgentId)) {
        errors.push(`Relationship ${rel.id} references missing source agent ${rel.sourceAgentId}`)
      }
      if (!agentIds.includes(rel.targetAgentId)) {
        errors.push(`Relationship ${rel.id} references missing target agent ${rel.targetAgentId}`)
      }
    })
    
    // Check chat session references
    Object.values(workspace.chatSessions).forEach(session => {
      if (!agentIds.includes(session.agentId)) {
        errors.push(`Chat session ${session.id} references missing agent ${session.agentId}`)
      }
      if (session.artifactId && !artifactIds.includes(session.artifactId)) {
        errors.push(`Chat session ${session.id} references missing artifact ${session.artifactId}`)
      }
    })
    
    return errors
  }
  
  /**
   * Increments workspace version
   */
  static incrementVersion(workspace: Workspace): Workspace {
    return {
      ...workspace,
      version: workspace.version + 1,
      lastSaved: new Date(),
      metadata: {
        ...workspace.metadata,
        lastModified: new Date()
      }
    }
  }
}

/**
 * Utility type for workspace store operations
 */
export type WorkspaceStoreOperations = {
  create: (params: CreateWorkspaceParams) => Workspace
  update: (id: string, params: UpdateWorkspaceParams) => Workspace | null
  delete: (id: string) => boolean
  load: (id: string) => Workspace | null
  save: (workspace: Workspace) => boolean
  addChangeEvent: (event: Omit<ChangeEvent, 'id' | 'timestamp'>) => ChangeEvent
  applyChangeEvent: (eventId: string) => boolean
  rejectChangeEvent: (eventId: string, reason?: string) => boolean
  getStats: () => ReturnType<typeof WorkspaceUtils.getWorkspaceStats>
  validateReferences: () => string[]
}

/**
 * Type for workspace events
 */
export type WorkspaceEvent = 
  | { type: 'workspace:created'; workspace: Workspace }
  | { type: 'workspace:updated'; workspace: Workspace; changes: UpdateWorkspaceParams }
  | { type: 'workspace:deleted'; workspaceId: string }
  | { type: 'workspace:loaded'; workspace: Workspace }
  | { type: 'workspace:saved'; workspace: Workspace }
  | { type: 'workspace:view_changed'; view: WorkspaceView }
  | { type: 'workspace:selection_changed'; agentId?: string; artifactId?: string }
  | { type: 'change:created'; event: ChangeEvent }
  | { type: 'change:applied'; eventId: string }
  | { type: 'change:rejected'; eventId: string; reason?: string }