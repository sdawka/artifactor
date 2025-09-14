/**
 * Artifacts Store - Version History and Pending Changes Management
 * Artifactor UI System - T030
 * 
 * Provides reactive state management for artifacts with:
 * - CRUD operations for artifact lifecycle management
 * - Version history tracking and change management
 * - Pending changes from AI agents with approval workflow
 * - Content editing and real-time updates
 * - Local storage persistence integration
 */

import { map, atom, computed } from 'nanostores'
import type {
  UIArtifact,
  ArtifactType,
  PendingChange,
  CreateArtifactParams,
  UpdateArtifactParams,
  ChangeEvent
} from '../types'
import type {
  ArtifactStoreContract,
  ArtifactActionsContract,
  AtomStoreContract,
  ComputedStoreContract
} from '../../specs/004-a-ui-for/contracts/nanostores-contracts'
import { persistenceStore } from './persistenceStore'

// Core stores
export const artifactStore = map<Record<string, UIArtifact>>({}) as ArtifactStoreContract
export const selectedArtifactId = atom<string | null>(null) as AtomStoreContract<string | null>
export const pendingChanges = map<Record<string, PendingChange[]>>({})

// Storage keys
const ARTIFACTS_STORAGE_KEY = 'artifacts'
const SELECTED_ARTIFACT_STORAGE_KEY = 'selectedArtifact'
const PENDING_CHANGES_STORAGE_KEY = 'pendingChanges'

/**
 * Generate unique ID for artifacts
 */
function generateArtifactId(): string {
  return `artifact_${Date.now()}_${Math.random().toString(36).substring(2, 9)}`
}

/**
 * Generate unique ID for changes
 */
function generateChangeId(): string {
  return `change_${Date.now()}_${Math.random().toString(36).substring(2, 9)}`
}

/**
 * Validate artifact data
 */
function validateArtifact(artifact: Partial<UIArtifact>): string[] {
  const errors: string[] = []
  
  if (!artifact.name || artifact.name.trim().length === 0) {
    errors.push('Artifact name is required')
  }
  
  if (!artifact.type) {
    errors.push('Artifact type is required')
  }
  
  if (artifact.type && !['markdown', 'json', 'text'].includes(artifact.type)) {
    errors.push('Invalid artifact type')
  }
  
  // Validate content based on type
  if (artifact.type === 'json' && artifact.content) {
    try {
      JSON.parse(artifact.content)
    } catch {
      errors.push('Invalid JSON content')
    }
  }
  
  return errors
}

/**
 * Validate pending change
 */
function validatePendingChange(change: Partial<PendingChange>): string[] {
  const errors: string[] = []
  
  if (!change.agentId) {
    errors.push('Agent ID is required')
  }
  
  if (!change.artifactId) {
    errors.push('Artifact ID is required')
  }
  
  if (!change.change) {
    errors.push('Change details are required')
  } else {
    if (!change.change.type || !['insert', 'delete', 'replace'].includes(change.change.type)) {
      errors.push('Invalid change type')
    }
    
    if (!change.change.position || typeof change.change.position.line !== 'number') {
      errors.push('Valid change position is required')
    }
    
    if (change.change.type !== 'delete' && !change.change.content) {
      errors.push('Change content is required for insert/replace operations')
    }
  }
  
  if (!change.reason || change.reason.trim().length === 0) {
    errors.push('Change reason is required')
  }
  
  if (typeof change.confidence !== 'number' || change.confidence < 0 || change.confidence > 1) {
    errors.push('Confidence must be a number between 0 and 1')
  }
  
  return errors
}

/**
 * Generate diff preview for a change
 */
function generateDiffPreview(artifact: UIArtifact, change: PendingChange['change']): string {
  const lines = artifact.content.split('\n')
  const { line, column } = change.position
  
  try {
    switch (change.type) {
      case 'insert':
        return `+ ${change.content} (at line ${line + 1})`
      
      case 'delete':
        if (lines[line]) {
          return `- ${lines[line]}`
        }
        return `- (delete line ${line + 1})`
      
      case 'replace':
        const oldContent = change.oldContent || (lines[line] || '')
        return `- ${oldContent}\n+ ${change.content}`
      
      default:
        return 'Unknown change type'
    }
  } catch {
    return 'Unable to generate preview'
  }
}

/**
 * Apply change to artifact content
 */
function applyChangeToContent(content: string, change: PendingChange['change']): string {
  const lines = content.split('\n')
  const { line, column } = change.position
  
  try {
    switch (change.type) {
      case 'insert':
        if (line >= lines.length) {
          lines.push(change.content)
        } else {
          const targetLine = lines[line] || ''
          const before = targetLine.substring(0, column)
          const after = targetLine.substring(column)
          lines[line] = before + change.content + after
        }
        break
      
      case 'delete':
        if (line < lines.length) {
          lines.splice(line, 1)
        }
        break
      
      case 'replace':
        if (line < lines.length) {
          lines[line] = change.content
        } else {
          lines.push(change.content)
        }
        break
    }
    
    return lines.join('\n')
  } catch (error) {
    throw new Error(`Failed to apply change: ${error}`)
  }
}

/**
 * Save artifacts to persistent storage
 */
async function saveArtifactsToStorage(): Promise<void> {
  try {
    await persistenceStore.saveBatch({
      [ARTIFACTS_STORAGE_KEY]: artifactStore.get(),
      [PENDING_CHANGES_STORAGE_KEY]: pendingChanges.get()
    })
  } catch (error) {
    console.error('Failed to save artifacts to storage:', error)
  }
}

/**
 * Load artifacts from persistent storage
 */
async function loadArtifactsFromStorage(): Promise<void> {
  try {
    const data = await persistenceStore.loadBatch([
      ARTIFACTS_STORAGE_KEY,
      SELECTED_ARTIFACT_STORAGE_KEY,
      PENDING_CHANGES_STORAGE_KEY
    ])
    
    if (data[ARTIFACTS_STORAGE_KEY]) {
      artifactStore.set(data[ARTIFACTS_STORAGE_KEY])
    }
    
    if (data[SELECTED_ARTIFACT_STORAGE_KEY]) {
      const storedSelectedId = data[SELECTED_ARTIFACT_STORAGE_KEY]
      const artifacts = artifactStore.get()
      if (artifacts[storedSelectedId]) {
        selectedArtifactId.set(storedSelectedId)
      }
    }
    
    if (data[PENDING_CHANGES_STORAGE_KEY]) {
      pendingChanges.set(data[PENDING_CHANGES_STORAGE_KEY])
    }
  } catch (error) {
    console.error('Failed to load artifacts from storage:', error)
  }
}

/**
 * Artifact actions implementation
 */
export const artifactActions: ArtifactActionsContract = {
  /**
   * Create new artifact
   */
  async createArtifact(name: string, type: UIArtifact['type'], content?: string): Promise<string> {
    const artifactId = generateArtifactId()
    
    const newArtifact: UIArtifact = {
      id: artifactId,
      name: name.trim(),
      type,
      content: content || '',
      metadata: {},
      version: 1,
      lastModified: new Date(),
      modifiedBy: 'user',
      isOpen: false,
      isDirty: false,
      pendingChanges: [],
      // Note: artifactorInstance would be set by integration layer
      artifactorInstance: null as any
    }
    
    const validationErrors = validateArtifact(newArtifact)
    if (validationErrors.length > 0) {
      throw new Error(`Artifact validation failed: ${validationErrors.join(', ')}`)
    }
    
    const currentArtifacts = artifactStore.get()
    
    // Check for name uniqueness
    if (Object.values(currentArtifacts).some(artifact => artifact.name === newArtifact.name)) {
      throw new Error('Artifact name must be unique')
    }
    
    artifactStore.setKey(artifactId, newArtifact)
    await saveArtifactsToStorage()
    
    // Emit creation event
    emitArtifactEvent('store:artifact:created', newArtifact)
    
    return artifactId
  },

  /**
   * Update existing artifact
   */
  async updateArtifact(id: string, changes: Partial<UIArtifact>): Promise<void> {
    const currentArtifacts = artifactStore.get()
    const existingArtifact = currentArtifacts[id]
    
    if (!existingArtifact) {
      throw new Error(`Artifact with ID ${id} not found`)
    }
    
    const updatedArtifact = {
      ...existingArtifact,
      ...changes,
      lastModified: new Date()
    }
    
    // Increment version if content changed
    if (changes.content !== undefined && changes.content !== existingArtifact.content) {
      updatedArtifact.version = existingArtifact.version + 1
      updatedArtifact.isDirty = true
    }
    
    const validationErrors = validateArtifact(updatedArtifact)
    if (validationErrors.length > 0) {
      throw new Error(`Artifact validation failed: ${validationErrors.join(', ')}`)
    }
    
    // Check for name uniqueness if name is being changed
    if (changes.name && changes.name !== existingArtifact.name) {
      if (Object.values(currentArtifacts).some(artifact => 
        artifact.id !== id && artifact.name === changes.name
      )) {
        throw new Error('Artifact name must be unique')
      }
    }
    
    artifactStore.setKey(id, updatedArtifact)
    await saveArtifactsToStorage()
    
    // Emit update event
    emitArtifactEvent('store:artifact:updated', id, changes)
  },

  /**
   * Delete artifact
   */
  async deleteArtifact(id: string): Promise<void> {
    const currentArtifacts = artifactStore.get()
    
    if (!currentArtifacts[id]) {
      throw new Error(`Artifact with ID ${id} not found`)
    }
    
    const updatedArtifacts = { ...currentArtifacts }
    delete updatedArtifacts[id]
    
    artifactStore.set(updatedArtifacts)
    
    // Remove pending changes for this artifact
    const currentPendingChanges = pendingChanges.get()
    if (currentPendingChanges[id]) {
      const updatedPendingChanges = { ...currentPendingChanges }
      delete updatedPendingChanges[id]
      pendingChanges.set(updatedPendingChanges)
    }
    
    await saveArtifactsToStorage()
    
    // Clear selection if deleted artifact was selected
    if (selectedArtifactId.get() === id) {
      selectedArtifactId.set(null)
      await persistenceStore.save(SELECTED_ARTIFACT_STORAGE_KEY, null)
    }
    
    // Emit deletion event
    emitArtifactEvent('store:artifact:deleted', id)
  },

  /**
   * Get artifact by ID
   */
  getArtifact(id: string): UIArtifact | null {
    return artifactStore.get()[id] || null
  },

  /**
   * Update artifact content
   */
  async updateContent(id: string, content: string, source: 'user' | string): Promise<void> {
    await this.updateArtifact(id, {
      content,
      modifiedBy: source,
      isDirty: true
    })
    
    // Emit content change event
    emitArtifactEvent('store:artifact:content_changed', id, content, source)
  },

  /**
   * Save artifact (mark as not dirty)
   */
  async saveArtifact(id: string): Promise<void> {
    await this.updateArtifact(id, { isDirty: false })
  },

  /**
   * Revert artifact to last saved state
   */
  async revertArtifact(id: string): Promise<void> {
    // In a real implementation, this would revert to the last saved version
    // For now, we'll just mark as not dirty
    await this.updateArtifact(id, { isDirty: false })
  },

  /**
   * Add pending change from agent
   */
  async addPendingChange(artifactId: string, change: PendingChange): Promise<void> {
    const artifact = this.getArtifact(artifactId)
    if (!artifact) {
      throw new Error(`Artifact with ID ${artifactId} not found`)
    }
    
    const pendingChange: PendingChange = {
      ...change,
      id: change.id || generateChangeId(),
      artifactId,
      preview: change.preview || generateDiffPreview(artifact, change.change),
      createdAt: change.createdAt || new Date()
    }
    
    const validationErrors = validatePendingChange(pendingChange)
    if (validationErrors.length > 0) {
      throw new Error(`Pending change validation failed: ${validationErrors.join(', ')}`)
    }
    
    const currentPendingChanges = pendingChanges.get()
    const artifactChanges = currentPendingChanges[artifactId] || []
    
    pendingChanges.set({
      ...currentPendingChanges,
      [artifactId]: [...artifactChanges, pendingChange]
    })
    
    // Update artifact with pending changes
    await this.updateArtifact(artifactId, {
      pendingChanges: [...artifactChanges, pendingChange]
    })
    
    await saveArtifactsToStorage()
    
    // Emit change suggestion event
    emitArtifactEvent('changes:suggested', artifactId, pendingChange)
  },

  /**
   * Apply pending change
   */
  async applyPendingChange(artifactId: string, changeId: string): Promise<void> {
    const artifact = this.getArtifact(artifactId)
    if (!artifact) {
      throw new Error(`Artifact with ID ${artifactId} not found`)
    }
    
    const currentPendingChanges = pendingChanges.get()
    const artifactChanges = currentPendingChanges[artifactId] || []
    const changeIndex = artifactChanges.findIndex(change => change.id === changeId)
    
    if (changeIndex === -1) {
      throw new Error(`Pending change with ID ${changeId} not found`)
    }
    
    const change = artifactChanges[changeIndex]
    
    try {
      // Apply the change to content
      const newContent = applyChangeToContent(artifact.content, change.change)
      
      // Update artifact content
      await this.updateContent(artifactId, newContent, change.agentId)
      
      // Remove the pending change
      const updatedArtifactChanges = [...artifactChanges]
      updatedArtifactChanges.splice(changeIndex, 1)
      
      pendingChanges.set({
        ...currentPendingChanges,
        [artifactId]: updatedArtifactChanges
      })
      
      // Update artifact pending changes
      await this.updateArtifact(artifactId, {
        pendingChanges: updatedArtifactChanges
      })
      
      await saveArtifactsToStorage()
      
      // Emit change applied event
      emitArtifactEvent('changes:applied', artifactId, changeId)
    } catch (error) {
      throw new Error(`Failed to apply change: ${error}`)
    }
  },

  /**
   * Reject pending change
   */
  async rejectPendingChange(artifactId: string, changeId: string): Promise<void> {
    const currentPendingChanges = pendingChanges.get()
    const artifactChanges = currentPendingChanges[artifactId] || []
    const changeIndex = artifactChanges.findIndex(change => change.id === changeId)
    
    if (changeIndex === -1) {
      throw new Error(`Pending change with ID ${changeId} not found`)
    }
    
    // Remove the pending change
    const updatedArtifactChanges = [...artifactChanges]
    updatedArtifactChanges.splice(changeIndex, 1)
    
    pendingChanges.set({
      ...currentPendingChanges,
      [artifactId]: updatedArtifactChanges
    })
    
    // Update artifact pending changes
    await this.updateArtifact(artifactId, {
      pendingChanges: updatedArtifactChanges
    })
    
    await saveArtifactsToStorage()
    
    // Emit change rejected event
    emitArtifactEvent('changes:rejected', artifactId, changeId)
  },

  /**
   * Clear all pending changes for an artifact
   */
  async clearPendingChanges(artifactId: string): Promise<void> {
    const currentPendingChanges = pendingChanges.get()
    
    if (currentPendingChanges[artifactId]) {
      const updatedPendingChanges = { ...currentPendingChanges }
      delete updatedPendingChanges[artifactId]
      
      pendingChanges.set(updatedPendingChanges)
      
      // Update artifact pending changes
      await this.updateArtifact(artifactId, {
        pendingChanges: []
      })
      
      await saveArtifactsToStorage()
    }
  },

  /**
   * Select artifact
   */
  selectArtifact(id: string | null): void {
    const previousId = selectedArtifactId.get()
    selectedArtifactId.set(id)
    
    // Save to storage
    persistenceStore.save(SELECTED_ARTIFACT_STORAGE_KEY, id).catch(error => {
      console.error('Failed to save selected artifact to storage:', error)
    })
    
    // Emit selection change event
    emitArtifactEvent('selection:artifact:changed', id, previousId)
  },

  /**
   * Get selected artifact
   */
  getSelectedArtifact(): UIArtifact | null {
    const id = selectedArtifactId.get()
    return id ? this.getArtifact(id) : null
  }
}

// Computed stores
export const activeArtifact: ComputedStoreContract<UIArtifact | null> = computed(
  [artifactStore, selectedArtifactId],
  (artifacts, id) => id ? artifacts[id] || null : null
)

export const artifactList: ComputedStoreContract<UIArtifact[]> = computed(
  [artifactStore],
  (artifacts) => Object.values(artifacts).sort((a, b) => 
    b.lastModified.getTime() - a.lastModified.getTime()
  )
)

export const dirtyArtifacts: ComputedStoreContract<UIArtifact[]> = computed(
  [artifactStore],
  (artifacts) => Object.values(artifacts).filter(artifact => artifact.isDirty)
)

export const artifactsByType: ComputedStoreContract<Record<UIArtifact['type'], UIArtifact[]>> = computed(
  [artifactStore],
  (artifacts) => {
    const result: Record<UIArtifact['type'], UIArtifact[]> = {
      markdown: [],
      json: [],
      text: []
    }
    
    Object.values(artifacts).forEach(artifact => {
      result[artifact.type].push(artifact)
    })
    
    return result
  }
)

export const allPendingChanges: ComputedStoreContract<PendingChange[]> = computed(
  [pendingChanges],
  (changes) => {
    const allChanges: PendingChange[] = []
    Object.values(changes).forEach(artifactChanges => {
      allChanges.push(...artifactChanges)
    })
    return allChanges.sort((a, b) => b.createdAt.getTime() - a.createdAt.getTime())
  }
)

export const pendingChangesByArtifact: ComputedStoreContract<Record<string, PendingChange[]>> = computed(
  [pendingChanges],
  (changes) => changes
)

export const highConfidenceChanges: ComputedStoreContract<PendingChange[]> = computed(
  [pendingChanges],
  (changes) => {
    const allChanges: PendingChange[] = []
    Object.values(changes).forEach(artifactChanges => {
      allChanges.push(...artifactChanges)
    })
    return allChanges
      .filter(change => change.confidence >= 0.8)
      .sort((a, b) => b.confidence - a.confidence)
  }
)

// Event system
type ArtifactEventMap = {
  'store:artifact:created': (artifact: UIArtifact) => void
  'store:artifact:updated': (id: string, changes: Partial<UIArtifact>) => void
  'store:artifact:deleted': (id: string) => void
  'store:artifact:content_changed': (id: string, content: string, source: string) => void
  'selection:artifact:changed': (artifactId: string | null, previousId: string | null) => void
  'changes:suggested': (artifactId: string, change: PendingChange) => void
  'changes:applied': (artifactId: string, changeId: string) => void
  'changes:rejected': (artifactId: string, changeId: string) => void
}

const artifactEventHandlers = new Map<keyof ArtifactEventMap, Set<Function>>()

export function onArtifactEvent<K extends keyof ArtifactEventMap>(
  event: K,
  handler: ArtifactEventMap[K]
): () => void {
  if (!artifactEventHandlers.has(event)) {
    artifactEventHandlers.set(event, new Set())
  }
  
  artifactEventHandlers.get(event)!.add(handler)
  
  return () => {
    artifactEventHandlers.get(event)?.delete(handler)
  }
}

function emitArtifactEvent<K extends keyof ArtifactEventMap>(
  event: K,
  ...args: Parameters<ArtifactEventMap[K]>
): void {
  const handlers = artifactEventHandlers.get(event)
  if (handlers) {
    handlers.forEach(handler => {
      try {
        (handler as any)(...args)
      } catch (error) {
        console.error(`Error in artifact event handler for ${event}:`, error)
      }
    })
  }
}

// Initialize store
export async function initializeArtifactStore(): Promise<void> {
  await loadArtifactsFromStorage()
}

// Auto-save on changes
artifactStore.subscribe(() => {
  saveArtifactsToStorage().catch(error => {
    console.error('Failed to auto-save artifacts:', error)
  })
})

pendingChanges.subscribe(() => {
  saveArtifactsToStorage().catch(error => {
    console.error('Failed to auto-save pending changes:', error)
  })
})

selectedArtifactId.subscribe(async (id) => {
  try {
    await persistenceStore.save(SELECTED_ARTIFACT_STORAGE_KEY, id)
  } catch (error) {
    console.error('Failed to save selected artifact ID:', error)
  }
})

// Export for testing
export const ArtifactStoreUtils = {
  validateArtifact,
  validatePendingChange,
  generateDiffPreview,
  applyChangeToContent,
  generateArtifactId,
  generateChangeId
}