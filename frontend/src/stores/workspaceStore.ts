/**
 * Workspace Store - Relationship Management and Top-Level State
 * Artifactor UI System - T032
 * 
 * Provides reactive state management for workspace with:
 * - Workspace lifecycle management (create/load/save/export)
 * - Auto-save functionality with configurable intervals
 * - Backup and restore capabilities
 * - Global UI state management
 * - Integration with all other stores
 */

import { atom, computed } from 'nanostores'
import type {
  Workspace,
  WorkspaceView,
  CreateWorkspaceParams,
  UpdateWorkspaceParams,
  GraphViewport,
  UIState,
  StoredWorkspace,
  StorageSettings
} from '../types'
import type {
  WorkspaceActionsContract,
  AtomStoreContract,
  ComputedStoreContract
} from '../../specs/004-a-ui-for/contracts/nanostores-contracts'
import { persistenceStore } from './persistenceStore'
import { agentStore, selectedAgentId } from './agentsStore'
import { artifactStore, selectedArtifactId } from './artifactsStore'
import { chatStore, activeChatId } from './chatSessionsStore'

// Core stores
export const workspaceStore = atom<Workspace | null>(null) as AtomStoreContract<Workspace | null>
export const currentView = atom<WorkspaceView>('agents') as AtomStoreContract<WorkspaceView>
export const sidebarCollapsed = atom<boolean>(false) as AtomStoreContract<boolean>
export const graphViewport = atom<GraphViewport>({ x: 0, y: 0, scale: 1 }) as AtomStoreContract<GraphViewport>

// Auto-save state
export const autoSaveEnabled = atom<boolean>(true) as AtomStoreContract<boolean>
export const autoSaveInterval = atom<number>(30000) as AtomStoreContract<number> // 30 seconds
export const lastSaved = atom<Date | null>(null) as AtomStoreContract<Date | null>
export const isDirty = atom<boolean>(false) as AtomStoreContract<boolean>

// Storage keys
const WORKSPACE_STORAGE_KEY = 'workspace'
const SETTINGS_STORAGE_KEY = 'settings'
const BACKUP_PREFIX = 'backup_'

// Auto-save timer
let autoSaveTimer: NodeJS.Timeout | null = null

/**
 * Generate unique workspace ID
 */
function generateWorkspaceId(): string {
  return `workspace_${Date.now()}_${Math.random().toString(36).substring(2, 9)}`
}

/**
 * Generate backup ID
 */
function generateBackupId(): string {
  return `${Date.now()}_${Math.random().toString(36).substring(2, 6)}`
}

/**
 * Validate workspace data
 */
function validateWorkspace(workspace: Partial<Workspace>): string[] {
  const errors: string[] = []
  
  if (!workspace.name || workspace.name.trim().length === 0) {
    errors.push('Workspace name is required')
  }
  
  if (workspace.name && workspace.name.length > 100) {
    errors.push('Workspace name must be 100 characters or less')
  }
  
  if (!workspace.currentView || !['agents', 'artifacts', 'graph', 'chat'].includes(workspace.currentView)) {
    errors.push('Valid current view is required')
  }
  
  return errors
}

/**
 * Create workspace from current store states
 */
function createWorkspaceFromStores(id: string, name: string, description?: string): Workspace {
  const now = new Date()
  
  return {
    id,
    name: name.trim(),
    description: description?.trim(),
    agents: agentStore.get(),
    artifacts: artifactStore.get(),
    templates: {}, // Templates would be loaded from template store
    relationships: [], // Would be computed from agent relationships
    chatSessions: chatStore.get(),
    currentView: currentView.get(),
    selectedAgentId: selectedAgentId.get(),
    selectedArtifactId: selectedArtifactId.get(),
    version: 1,
    lastSaved: now,
    autoSave: autoSaveEnabled.get()
  }
}

/**
 * Load workspace data into stores
 */
async function loadWorkspaceIntoStores(workspace: Workspace): Promise<void> {
  try {
    // Update all stores with workspace data
    agentStore.set(workspace.agents)
    artifactStore.set(workspace.artifacts)
    chatStore.set(workspace.chatSessions)
    
    // Update selection states
    selectedAgentId.set(workspace.selectedAgentId || null)
    selectedArtifactId.set(workspace.selectedArtifactId || null)
    activeChatId.set(null) // Don't restore active chat session
    
    // Update UI state
    currentView.set(workspace.currentView)
    autoSaveEnabled.set(workspace.autoSave)
    
    // Update workspace store
    workspaceStore.set(workspace)
    lastSaved.set(workspace.lastSaved)
    isDirty.set(false)
  } catch (error) {
    throw new Error(`Failed to load workspace into stores: ${error}`)
  }
}

/**
 * Save workspace to storage
 */
async function saveWorkspaceToStorage(workspace: Workspace): Promise<void> {
  try {
    const storedWorkspace: StoredWorkspace = {
      version: 1,
      data: workspace,
      timestamp: new Date()
    }
    
    await persistenceStore.save(WORKSPACE_STORAGE_KEY, storedWorkspace)
    lastSaved.set(new Date())
    isDirty.set(false)
  } catch (error) {
    throw new Error(`Failed to save workspace: ${error}`)
  }
}

/**
 * Load workspace from storage
 */
async function loadWorkspaceFromStorage(): Promise<Workspace | null> {
  try {
    const storedWorkspace = await persistenceStore.load<StoredWorkspace>(WORKSPACE_STORAGE_KEY)
    
    if (!storedWorkspace) {
      return null
    }
    
    // Convert timestamp strings back to Date objects
    const workspace = {
      ...storedWorkspace.data,
      lastSaved: new Date(storedWorkspace.data.lastSaved)
    }
    
    return workspace
  } catch (error) {
    console.error('Failed to load workspace from storage:', error)
    return null
  }
}

/**
 * Setup auto-save functionality
 */
function setupAutoSave(): void {
  if (autoSaveTimer) {
    clearInterval(autoSaveTimer)
  }
  
  if (autoSaveEnabled.get()) {
    autoSaveTimer = setInterval(async () => {
      if (isDirty.get() && workspaceStore.get()) {
        try {
          await workspaceActions.saveWorkspace()
        } catch (error) {
          console.error('Auto-save failed:', error)
        }
      }
    }, autoSaveInterval.get())
  }
}

/**
 * Mark workspace as dirty
 */
function markDirty(): void {
  isDirty.set(true)
}

/**
 * Workspace actions implementation
 */
export const workspaceActions: WorkspaceActionsContract = {
  /**
   * Create new workspace
   */
  async createWorkspace(name: string, description?: string): Promise<Workspace> {
    const workspaceId = generateWorkspaceId()
    const newWorkspace = createWorkspaceFromStores(workspaceId, name, description)
    
    const validationErrors = validateWorkspace(newWorkspace)
    if (validationErrors.length > 0) {
      throw new Error(`Workspace validation failed: ${validationErrors.join(', ')}`)
    }
    
    await loadWorkspaceIntoStores(newWorkspace)
    await saveWorkspaceToStorage(newWorkspace)
    
    // Emit workspace created event
    emitWorkspaceEvent('store:workspace:saved', newWorkspace)
    
    return newWorkspace
  },

  /**
   * Load workspace from storage
   */
  async loadWorkspace(): Promise<Workspace | null> {
    const workspace = await loadWorkspaceFromStorage()
    
    if (workspace) {
      await loadWorkspaceIntoStores(workspace)
      
      // Emit workspace loaded event
      emitWorkspaceEvent('store:workspace:loaded', workspace)
    }
    
    return workspace
  },

  /**
   * Save current workspace
   */
  async saveWorkspace(): Promise<void> {
    const currentWorkspace = workspaceStore.get()
    
    if (!currentWorkspace) {
      throw new Error('No workspace to save')
    }
    
    // Update workspace with current store states
    const updatedWorkspace: Workspace = {
      ...currentWorkspace,
      agents: agentStore.get(),
      artifacts: artifactStore.get(),
      chatSessions: chatStore.get(),
      currentView: currentView.get(),
      selectedAgentId: selectedAgentId.get(),
      selectedArtifactId: selectedArtifactId.get(),
      version: currentWorkspace.version + 1,
      lastSaved: new Date()
    }
    
    await saveWorkspaceToStorage(updatedWorkspace)
    workspaceStore.set(updatedWorkspace)
    
    // Emit workspace saved event
    emitWorkspaceEvent('store:workspace:saved', updatedWorkspace)
  },

  /**
   * Export workspace as JSON string
   */
  async exportWorkspace(): Promise<string> {
    const currentWorkspace = workspaceStore.get()
    
    if (!currentWorkspace) {
      throw new Error('No workspace to export')
    }
    
    // Create export data with current state
    const exportData = {
      ...currentWorkspace,
      agents: agentStore.get(),
      artifacts: artifactStore.get(),
      chatSessions: chatStore.get(),
      exportedAt: new Date().toISOString(),
      exportVersion: 1
    }
    
    return JSON.stringify(exportData, null, 2)
  },

  /**
   * Import workspace from JSON string
   */
  async importWorkspace(data: string): Promise<void> {
    try {
      const importedData = JSON.parse(data)
      
      // Validate imported data
      if (!importedData.name || !importedData.agents || !importedData.artifacts) {
        throw new Error('Invalid workspace data format')
      }
      
      // Convert timestamp strings back to Date objects
      const workspace: Workspace = {
        ...importedData,
        id: generateWorkspaceId(), // Generate new ID for imported workspace
        lastSaved: new Date(),
        version: 1 // Reset version for new workspace
      }
      
      const validationErrors = validateWorkspace(workspace)
      if (validationErrors.length > 0) {
        throw new Error(`Imported workspace validation failed: ${validationErrors.join(', ')}`)
      }
      
      await loadWorkspaceIntoStores(workspace)
      await saveWorkspaceToStorage(workspace)
      
      // Emit workspace loaded event
      emitWorkspaceEvent('store:workspace:loaded', workspace)
    } catch (error) {
      throw new Error(`Failed to import workspace: ${error}`)
    }
  },

  /**
   * Enable auto-save
   */
  enableAutoSave(interval?: number): void {
    if (interval) {
      autoSaveInterval.set(interval)
    }
    
    autoSaveEnabled.set(true)
    setupAutoSave()
  },

  /**
   * Disable auto-save
   */
  disableAutoSave(): void {
    autoSaveEnabled.set(false)
    
    if (autoSaveTimer) {
      clearInterval(autoSaveTimer)
      autoSaveTimer = null
    }
  },

  /**
   * Create backup of current workspace
   */
  async createBackup(): Promise<void> {
    const currentWorkspace = workspaceStore.get()
    
    if (!currentWorkspace) {
      throw new Error('No workspace to backup')
    }
    
    const backupId = generateBackupId()
    const backupKey = `${BACKUP_PREFIX}${backupId}`
    
    // Create backup data with current state
    const backupData: StoredWorkspace = {
      version: 1,
      data: {
        ...currentWorkspace,
        agents: agentStore.get(),
        artifacts: artifactStore.get(),
        chatSessions: chatStore.get()
      },
      timestamp: new Date()
    }
    
    await persistenceStore.save(backupKey, backupData)
  },

  /**
   * Restore workspace from backup
   */
  async restoreBackup(backupId: string): Promise<void> {
    const backupKey = `${BACKUP_PREFIX}${backupId}`
    const backupData = await persistenceStore.load<StoredWorkspace>(backupKey)
    
    if (!backupData) {
      throw new Error(`Backup with ID ${backupId} not found`)
    }
    
    // Convert timestamp strings back to Date objects
    const workspace = {
      ...backupData.data,
      lastSaved: new Date(backupData.data.lastSaved)
    }
    
    await loadWorkspaceIntoStores(workspace)
    await saveWorkspaceToStorage(workspace)
    
    // Emit workspace loaded event
    emitWorkspaceEvent('store:workspace:loaded', workspace)
  },

  /**
   * List available backups
   */
  async listBackups(): Promise<Array<{ id: string; timestamp: Date; size: number }>> {
    try {
      const allKeys = await persistenceStore.load<string[]>('__all_keys__') || []
      const backupKeys = allKeys.filter(key => key.startsWith(BACKUP_PREFIX))
      
      const backups: Array<{ id: string; timestamp: Date; size: number }> = []
      
      for (const key of backupKeys) {
        try {
          const backupData = await persistenceStore.load<StoredWorkspace>(key)
          if (backupData) {
            const id = key.substring(BACKUP_PREFIX.length)
            const size = JSON.stringify(backupData).length
            
            backups.push({
              id,
              timestamp: new Date(backupData.timestamp),
              size
            })
          }
        } catch (error) {
          console.warn(`Failed to load backup ${key}:`, error)
        }
      }
      
      return backups.sort((a, b) => b.timestamp.getTime() - a.timestamp.getTime())
    } catch (error) {
      console.error('Failed to list backups:', error)
      return []
    }
  }
}

// UI state management
export const uiActions = {
  /**
   * Set current view
   */
  setCurrentView(view: WorkspaceView): void {
    currentView.set(view)
    markDirty()
  },

  /**
   * Toggle sidebar
   */
  toggleSidebar(): void {
    sidebarCollapsed.set(!sidebarCollapsed.get())
  },

  /**
   * Set sidebar collapsed state
   */
  setSidebarCollapsed(collapsed: boolean): void {
    sidebarCollapsed.set(collapsed)
  },

  /**
   * Update graph viewport
   */
  setGraphViewport(viewport: GraphViewport): void {
    graphViewport.set(viewport)
  },

  /**
   * Reset graph viewport
   */
  resetGraphViewport(): void {
    graphViewport.set({ x: 0, y: 0, scale: 1 })
  }
}

// Settings management
export const settingsActions = {
  /**
   * Load settings from storage
   */
  async loadSettings(): Promise<StorageSettings | null> {
    try {
      return await persistenceStore.load<StorageSettings>(SETTINGS_STORAGE_KEY)
    } catch (error) {
      console.error('Failed to load settings:', error)
      return null
    }
  },

  /**
   * Save settings to storage
   */
  async saveSettings(settings: StorageSettings): Promise<void> {
    try {
      await persistenceStore.save(SETTINGS_STORAGE_KEY, settings)
      
      // Apply relevant settings
      if (settings.autoSave !== autoSaveEnabled.get()) {
        if (settings.autoSave) {
          workspaceActions.enableAutoSave(settings.autoSaveInterval)
        } else {
          workspaceActions.disableAutoSave()
        }
      }
    } catch (error) {
      console.error('Failed to save settings:', error)
      throw error
    }
  }
}

// Computed stores
export const workspaceLoaded: ComputedStoreContract<boolean> = computed(
  [workspaceStore],
  (workspace) => workspace !== null
)

export const workspaceName: ComputedStoreContract<string> = computed(
  [workspaceStore],
  (workspace) => workspace?.name || 'Untitled Workspace'
)

export const totalAgents: ComputedStoreContract<number> = computed(
  [agentStore],
  (agents) => Object.keys(agents).length
)

export const totalArtifacts: ComputedStoreContract<number> = computed(
  [artifactStore],
  (artifacts) => Object.keys(artifacts).length
)

export const totalChatSessions: ComputedStoreContract<number> = computed(
  [chatStore],
  (sessions) => Object.keys(sessions).length
)

export const hasUnsavedChanges: ComputedStoreContract<boolean> = computed(
  [isDirty],
  (dirty) => dirty
)

// Event system
type WorkspaceEventMap = {
  'store:workspace:saved': (workspace: Workspace) => void
  'store:workspace:loaded': (workspace: Workspace) => void
}

const workspaceEventHandlers = new Map<keyof WorkspaceEventMap, Set<Function>>()

export function onWorkspaceEvent<K extends keyof WorkspaceEventMap>(
  event: K,
  handler: WorkspaceEventMap[K]
): () => void {
  if (!workspaceEventHandlers.has(event)) {
    workspaceEventHandlers.set(event, new Set())
  }
  
  workspaceEventHandlers.get(event)!.add(handler)
  
  return () => {
    workspaceEventHandlers.get(event)?.delete(handler)
  }
}

function emitWorkspaceEvent<K extends keyof WorkspaceEventMap>(
  event: K,
  ...args: Parameters<WorkspaceEventMap[K]>
): void {
  const handlers = workspaceEventHandlers.get(event)
  if (handlers) {
    handlers.forEach(handler => {
      try {
        (handler as any)(...args)
      } catch (error) {
        console.error(`Error in workspace event handler for ${event}:`, error)
      }
    })
  }
}

// Initialize workspace store
export async function initializeWorkspaceStore(): Promise<void> {
  try {
    // Load settings first
    const settings = await settingsActions.loadSettings()
    if (settings) {
      autoSaveEnabled.set(settings.autoSave)
      autoSaveInterval.set(settings.autoSaveInterval)
    }
    
    // Try to load existing workspace
    const workspace = await workspaceActions.loadWorkspace()
    
    if (!workspace) {
      // Create default workspace if none exists
      await workspaceActions.createWorkspace('My Workspace', 'Default workspace')
    }
    
    // Setup auto-save
    setupAutoSave()
  } catch (error) {
    console.error('Failed to initialize workspace store:', error)
    
    // Create fallback workspace
    try {
      await workspaceActions.createWorkspace('My Workspace', 'Default workspace')
    } catch (fallbackError) {
      console.error('Failed to create fallback workspace:', fallbackError)
    }
  }
}

// Monitor store changes to mark workspace as dirty
agentStore.subscribe(markDirty)
artifactStore.subscribe(markDirty)
chatStore.subscribe(markDirty)
currentView.subscribe(markDirty)
selectedAgentId.subscribe(markDirty)
selectedArtifactId.subscribe(markDirty)

// Auto-save interval changes
autoSaveInterval.subscribe(() => {
  if (autoSaveEnabled.get()) {
    setupAutoSave()
  }
})

// Auto-save enabled changes
autoSaveEnabled.subscribe(() => {
  setupAutoSave()
})

// Clean up on module unload
if (typeof window !== 'undefined') {
  window.addEventListener('beforeunload', () => {
    if (autoSaveTimer) {
      clearInterval(autoSaveTimer)
    }
  })
}

// Export for testing
export const WorkspaceStoreUtils = {
  validateWorkspace,
  createWorkspaceFromStores,
  generateWorkspaceId,
  generateBackupId
}