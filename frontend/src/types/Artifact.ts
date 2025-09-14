/**
 * TypeScript interfaces for UI Artifact entities and change tracking
 * Based on data-model.md specification for Artifactor UI System
 */

/**
 * Supported artifact content types
 */
export type ArtifactType = 'markdown' | 'json' | 'text'

/**
 * Who modified the artifact
 */
export type ArtifactModifier = 'user' | string // 'user' or agent ID

/**
 * Change operation types
 */
export type ChangeType = 'insert' | 'delete' | 'replace'

/**
 * Position within artifact content
 */
export interface ChangePosition {
  line: number
  column: number
}

/**
 * Specific change operation
 */
export interface Change {
  type: ChangeType
  position: ChangePosition
  content: string
  oldContent?: string // for replace operations
}

/**
 * Pending change from an agent awaiting approval
 */
export interface PendingChange {
  /** Unique change identifier */
  id: string
  
  /** Agent that suggested the change */
  agentId: string
  
  /** Artifact being changed */
  artifactId: string
  
  /** The actual change operation */
  change: Change
  
  /** Explanation for the change */
  reason: string
  
  /** Agent confidence in the change (0-1) */
  confidence: number
  
  /** Formatted diff preview for UI */
  preview: string
  
  /** When the change was suggested */
  createdAt: Date
}

/**
 * UI Artifact interface extending Artifactor.ArtifactInstance with UI-specific properties
 */
export interface UIArtifact {
  /** Unique identifier within workspace */
  id: string
  
  /** Display name (must be unique within workspace) */
  name: string
  
  /** Content type for validation and editor mode */
  type: ArtifactType
  
  /** Current content */
  content: string
  
  /** Additional metadata */
  metadata: Record<string, any>
  
  /** Version number (increments on every save) */
  version: number
  
  /** Last modification timestamp */
  lastModified: Date
  
  /** Who made the last modification */
  modifiedBy: ArtifactModifier
  
  /** Whether artifact is currently open in editor */
  isOpen: boolean
  
  /** Whether there are unsaved changes */
  isDirty: boolean
  
  /** Pending changes from agents awaiting approval */
  pendingChanges?: PendingChange[]
  
  /** Reference to underlying Artifactor library instance */
  artifactorInstance: any // Will be typed when Artifactor library is available
}

/**
 * Artifact creation parameters
 */
export interface CreateArtifactParams {
  name: string
  type: ArtifactType
  content: string
  metadata?: Record<string, any>
}

/**
 * Artifact update parameters
 */
export interface UpdateArtifactParams {
  name?: string
  content?: string
  metadata?: Record<string, any>
  modifiedBy?: ArtifactModifier
}

/**
 * Change event for artifact editing
 */
export interface ChangeEvent {
  /** Unique event identifier */
  id: string
  
  /** Artifact being changed */
  artifactId: string
  
  /** Source of the change ('user' or agent ID) */
  sourceId: string
  
  /** Type of change event */
  type: 'edit' | 'suggestion' | 'approval' | 'rejection'
  
  /** Change details with line-based diff */
  changes: {
    old: string
    new: string
    startLine: number
    endLine: number
  }
  
  /** When the change occurred */
  timestamp: Date
  
  /** Current status of the change */
  status: 'pending' | 'applied' | 'rejected'
  
  /** Optional metadata */
  metadata?: {
    reason?: string // for rejections
    confidence?: number // agent confidence 0-1
  }
}

/**
 * Validation utilities for artifact data
 */
export class ArtifactValidator {
  /**
   * Validates artifact name
   */
  static validateName(name: string): boolean {
    return name.length > 0 && name.length <= 255
  }
  
  /**
   * Validates content based on artifact type
   */
  static validateContent(content: string, type: ArtifactType): boolean {
    switch (type) {
      case 'json':
        try {
          JSON.parse(content)
          return true
        } catch {
          return false
        }
      case 'markdown':
      case 'text':
        return true
      default:
        return false
    }
  }
  
  /**
   * Validates change position
   */
  static validatePosition(position: ChangePosition, content: string): boolean {
    const lines = content.split('\n')
    
    if (position.line < 0 || position.line >= lines.length) {
      return false
    }
    
    const line = lines[position.line]
    return position.column >= 0 && position.column <= line.length
  }
  
  /**
   * Validates complete artifact object
   */
  static validateArtifact(artifact: Partial<UIArtifact>): string[] {
    const errors: string[] = []
    
    if (!artifact.id) {
      errors.push('Artifact ID is required')
    }
    
    if (!artifact.name || !this.validateName(artifact.name)) {
      errors.push('Artifact name must be 1-255 characters')
    }
    
    if (!artifact.type) {
      errors.push('Artifact type is required')
    }
    
    if (artifact.content !== undefined && artifact.type) {
      if (!this.validateContent(artifact.content, artifact.type)) {
        errors.push(`Content is not valid ${artifact.type}`)
      }
    }
    
    if (artifact.version !== undefined && artifact.version < 1) {
      errors.push('Version must be >= 1')
    }
    
    return errors
  }
  
  /**
   * Validates pending change
   */
  static validatePendingChange(change: Partial<PendingChange>): string[] {
    const errors: string[] = []
    
    if (!change.id) {
      errors.push('Change ID is required')
    }
    
    if (!change.agentId) {
      errors.push('Agent ID is required')
    }
    
    if (!change.artifactId) {
      errors.push('Artifact ID is required')
    }
    
    if (!change.reason) {
      errors.push('Change reason is required')
    }
    
    if (change.confidence !== undefined) {
      if (change.confidence < 0 || change.confidence > 1) {
        errors.push('Confidence must be between 0 and 1')
      }
    }
    
    return errors
  }
}

/**
 * Utility functions for artifact operations
 */
export class ArtifactUtils {
  /**
   * Generates default artifact name
   */
  static generateDefaultName(type: ArtifactType): string {
    const timestamp = new Date().toISOString().slice(0, 16).replace('T', '_')
    return `untitled_${type}_${timestamp}`
  }
  
  /**
   * Creates a diff preview for pending changes
   */
  static generateDiffPreview(change: Change, content: string): string {
    const lines = content.split('\n')
    const { position, type, content: newContent, oldContent } = change
    
    switch (type) {
      case 'insert':
        return `+ ${newContent}`
      case 'delete':
        return `- ${lines[position.line]?.substring(position.column) || ''}`
      case 'replace':
        return `- ${oldContent}\n+ ${newContent}`
      default:
        return ''
    }
  }
  
  /**
   * Applies a change to artifact content
   */
  static applyChange(content: string, change: Change): string {
    const lines = content.split('\n')
    const { position, type, content: newContent } = change
    
    switch (type) {
      case 'insert': {
        const line = lines[position.line] || ''
        const before = line.substring(0, position.column)
        const after = line.substring(position.column)
        lines[position.line] = before + newContent + after
        break
      }
      case 'delete': {
        const line = lines[position.line] || ''
        const before = line.substring(0, position.column)
        const after = line.substring(position.column + newContent.length)
        lines[position.line] = before + after
        break
      }
      case 'replace': {
        const line = lines[position.line] || ''
        const before = line.substring(0, position.column)
        const after = line.substring(position.column + (change.oldContent?.length || 0))
        lines[position.line] = before + newContent + after
        break
      }
    }
    
    return lines.join('\n')
  }
  
  /**
   * Detects conflicts between overlapping changes
   */
  static detectConflicts(changes: PendingChange[]): PendingChange[][] {
    const conflicts: PendingChange[][] = []
    
    for (let i = 0; i < changes.length; i++) {
      for (let j = i + 1; j < changes.length; j++) {
        const change1 = changes[i]
        const change2 = changes[j]
        
        // Check if changes overlap in the same line
        if (change1.change.position.line === change2.change.position.line) {
          const pos1 = change1.change.position.column
          const pos2 = change2.change.position.column
          const len1 = change1.change.oldContent?.length || 0
          const len2 = change2.change.oldContent?.length || 0
          
          // Check for overlap
          if ((pos1 <= pos2 && pos1 + len1 > pos2) ||
              (pos2 <= pos1 && pos2 + len2 > pos1)) {
            conflicts.push([change1, change2])
          }
        }
      }
    }
    
    return conflicts
  }
}

/**
 * Utility type for artifact store operations
 */
export type ArtifactStoreOperations = {
  create: (params: CreateArtifactParams) => UIArtifact
  update: (id: string, params: UpdateArtifactParams) => UIArtifact | null
  delete: (id: string) => boolean
  addPendingChange: (artifactId: string, change: Omit<PendingChange, 'id' | 'createdAt'>) => PendingChange
  applyPendingChange: (artifactId: string, changeId: string) => boolean
  rejectPendingChange: (artifactId: string, changeId: string, reason?: string) => boolean
  setDirty: (id: string, dirty: boolean) => void
  setOpen: (id: string, open: boolean) => void
}

/**
 * Type for artifact events
 */
export type ArtifactEvent = 
  | { type: 'artifact:created'; artifact: UIArtifact }
  | { type: 'artifact:updated'; artifact: UIArtifact; changes: UpdateArtifactParams }
  | { type: 'artifact:deleted'; artifactId: string }
  | { type: 'artifact:opened'; artifactId: string }
  | { type: 'artifact:closed'; artifactId: string }
  | { type: 'artifact:dirty_changed'; artifactId: string; isDirty: boolean }
  | { type: 'change:suggested'; change: PendingChange }
  | { type: 'change:applied'; artifactId: string; changeId: string }
  | { type: 'change:rejected'; artifactId: string; changeId: string; reason?: string }