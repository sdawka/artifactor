/**
 * Stores Index - Centralized Export for Nanostores System
 * Artifactor UI System
 * 
 * Provides unified access to all reactive state management stores:
 * - Agent management with relationships
 * - Artifact editing with version history
 * - Chat sessions and messaging
 * - Workspace coordination
 * - Local storage persistence
 */

// Core stores exports
export {
  // Persistence store
  persistenceStore,
  storageSize,
  storageQuota,
  StorageUtils
} from './persistenceStore'

export {
  // Agent stores
  agentStore,
  selectedAgentId,
  processingAgents,
  currentAgent,
  agentList,
  agentsByStatus,
  processingAgentsList,
  agentRelationships,
  relationshipsByAgent,
  
  // Agent actions
  agentActions,
  
  // Agent events
  onAgentEvent,
  
  // Agent initialization
  initializeAgentStore,
  
  // Agent utilities
  AgentStoreUtils
} from './agentsStore'

export {
  // Artifact stores
  artifactStore,
  selectedArtifactId,
  pendingChanges,
  activeArtifact,
  artifactList,
  dirtyArtifacts,
  artifactsByType,
  allPendingChanges,
  pendingChangesByArtifact,
  highConfidenceChanges,
  
  // Artifact actions
  artifactActions,
  
  // Artifact events
  onArtifactEvent,
  
  // Artifact initialization
  initializeArtifactStore,
  
  // Artifact utilities
  ArtifactStoreUtils
} from './artifactsStore'

export {
  // Chat stores
  chatStore,
  activeChatId,
  typingIndicators,
  unreadMessageCounts,
  activeChat,
  activeChats,
  unreadMessages,
  chatsByAgent,
  recentMessages,
  
  // Chat actions
  chatActions,
  chatUtils,
  
  // Chat events
  onChatEvent,
  
  // Chat initialization
  initializeChatStore,
  
  // Chat utilities
  ChatStoreUtils
} from './chatSessionsStore'

export {
  // Workspace stores
  workspaceStore,
  currentView,
  sidebarCollapsed,
  graphViewport,
  autoSaveEnabled,
  autoSaveInterval,
  lastSaved,
  isDirty,
  workspaceLoaded,
  workspaceName,
  totalAgents,
  totalArtifacts,
  totalChatSessions,
  hasUnsavedChanges,
  
  // Workspace actions
  workspaceActions,
  uiActions,
  settingsActions,
  
  // Workspace events
  onWorkspaceEvent,
  
  // Workspace initialization
  initializeWorkspaceStore,
  
  // Workspace utilities
  WorkspaceStoreUtils
} from './workspaceStore'

// Re-export types from contracts for convenience
export type {
  AgentStoreContract,
  ArtifactStoreContract,
  TemplateStoreContract,
  ChatStoreContract,
  AtomStoreContract,
  ComputedStoreContract,
  AgentActionsContract,
  ArtifactActionsContract,
  TemplateActionsContract,
  ChatActionsContract,
  WorkspaceActionsContract,
  ComputedStoresContract,
  StoreEventContract,
  PersistenceContract,
  StoreValidationContract,
  StoreTestContract,
  StoreMigrationContract
} from '../../specs/004-a-ui-for/contracts/nanostores-contracts'

// Re-export core types
export type {
  UIAgent,
  UIArtifact,
  UITemplate,
  AgentRelationship,
  ChatSession,
  ChatMessage,
  PendingChange,
  Workspace,
  WorkspaceView,
  GraphViewport,
  StorageSettings
} from '../types'

/**
 * Initialize all stores in the correct order
 */
export async function initializeAllStores(): Promise<void> {
  try {
    // Initialize stores that don't depend on others first
    await initializeAgentStore()
    await initializeArtifactStore()
    await initializeChatStore()
    
    // Initialize workspace store last as it coordinates all others
    await initializeWorkspaceStore()
    
    console.log('All stores initialized successfully')
  } catch (error) {
    console.error('Failed to initialize stores:', error)
    throw error
  }
}

/**
 * Store registry for easy access and debugging
 */
export const storeRegistry = {
  // Core data stores
  agents: agentStore,
  artifacts: artifactStore,
  chats: chatStore,
  workspace: workspaceStore,
  
  // Selection stores
  selectedAgent: selectedAgentId,
  selectedArtifact: selectedArtifactId,
  activeChat: activeChatId,
  
  // UI state stores
  currentView,
  sidebarCollapsed,
  graphViewport,
  
  // Derived/computed stores
  currentAgent,
  activeArtifact,
  activeChat,
  agentList,
  artifactList,
  activeChats,
  
  // Status stores
  processingAgents,
  pendingChanges,
  typingIndicators,
  unreadMessageCounts,
  
  // Auto-save stores
  autoSaveEnabled,
  autoSaveInterval,
  lastSaved,
  isDirty,
  
  // Storage monitoring
  storageSize,
  storageQuota
}

/**
 * Actions registry for easy access
 */
export const actionsRegistry = {
  agents: agentActions,
  artifacts: artifactActions,
  chats: chatActions,
  workspace: workspaceActions,
  ui: uiActions,
  settings: settingsActions,
  chatUtils
}

/**
 * Development utilities for debugging stores
 */
export const devUtils = {
  /**
   * Get snapshot of all store states
   */
  getStoreSnapshot(): Record<string, any> {
    return {
      agents: agentStore.get(),
      artifacts: artifactStore.get(),
      chats: chatStore.get(),
      workspace: workspaceStore.get(),
      selectedAgent: selectedAgentId.get(),
      selectedArtifact: selectedArtifactId.get(),
      activeChat: activeChatId.get(),
      currentView: currentView.get(),
      sidebarCollapsed: sidebarCollapsed.get(),
      graphViewport: graphViewport.get(),
      processingAgents: Array.from(processingAgents.get()),
      pendingChanges: pendingChanges.get(),
      unreadCounts: unreadMessageCounts.get(),
      autoSave: {
        enabled: autoSaveEnabled.get(),
        interval: autoSaveInterval.get(),
        lastSaved: lastSaved.get(),
        isDirty: isDirty.get()
      },
      storage: {
        size: storageSize.get(),
        quota: storageQuota.get()
      }
    }
  },

  /**
   * Reset all stores to initial state
   */
  resetAllStores(): void {
    agentStore.set({})
    artifactStore.set({})
    chatStore.set({})
    workspaceStore.set(null)
    selectedAgentId.set(null)
    selectedArtifactId.set(null)
    activeChatId.set(null)
    currentView.set('agents')
    sidebarCollapsed.set(false)
    graphViewport.set({ x: 0, y: 0, scale: 1 })
    processingAgents.set(new Set())
    pendingChanges.set({})
    typingIndicators.set({})
    unreadMessageCounts.set({})
    autoSaveEnabled.set(true)
    autoSaveInterval.set(30000)
    lastSaved.set(null)
    isDirty.set(false)
  },

  /**
   * Log all store states to console
   */
  logStoreStates(): void {
    console.group('🏪 Store States')
    
    Object.entries(storeRegistry).forEach(([name, store]) => {
      try {
        const value = store.get()
        console.log(`${name}:`, value)
      } catch (error) {
        console.error(`Error reading store ${name}:`, error)
      }
    })
    
    console.groupEnd()
  },

  /**
   * Monitor store changes for debugging
   */
  monitorStoreChanges(): () => void {
    const unsubscribers: Array<() => void> = []
    
    Object.entries(storeRegistry).forEach(([name, store]) => {
      try {
        const unsubscribe = store.subscribe((value: any) => {
          console.log(`🔄 Store change: ${name}`, value)
        })
        unsubscribers.push(unsubscribe)
      } catch (error) {
        console.error(`Failed to monitor store ${name}:`, error)
      }
    })
    
    // Return function to stop monitoring
    return () => {
      unsubscribers.forEach(unsub => {
        try {
          unsub()
        } catch (error) {
          console.error('Error unsubscribing store monitor:', error)
        }
      })
    }
  }
}

/**
 * Store health check utilities
 */
export const healthCheck = {
  /**
   * Validate all store states
   */
  async validateStores(): Promise<{ valid: boolean; errors: string[] }> {
    const errors: string[] = []
    
    try {
      // Check agent store
      const agents = agentStore.get()
      Object.values(agents).forEach((agent, index) => {
        const agentErrors = AgentStoreUtils.validateAgent(agent)
        if (agentErrors.length > 0) {
          errors.push(`Agent ${index}: ${agentErrors.join(', ')}`)
        }
      })
      
      // Check artifact store
      const artifacts = artifactStore.get()
      Object.values(artifacts).forEach((artifact, index) => {
        const artifactErrors = ArtifactStoreUtils.validateArtifact(artifact)
        if (artifactErrors.length > 0) {
          errors.push(`Artifact ${index}: ${artifactErrors.join(', ')}`)
        }
      })
      
      // Check chat store
      const chats = chatStore.get()
      Object.values(chats).forEach((chat, index) => {
        const chatErrors = ChatStoreUtils.validateChatSession(chat)
        if (chatErrors.length > 0) {
          errors.push(`Chat ${index}: ${chatErrors.join(', ')}`)
        }
      })
      
      // Check workspace
      const workspace = workspaceStore.get()
      if (workspace) {
        const workspaceErrors = WorkspaceStoreUtils.validateWorkspace(workspace)
        if (workspaceErrors.length > 0) {
          errors.push(`Workspace: ${workspaceErrors.join(', ')}`)
        }
      }
      
      return {
        valid: errors.length === 0,
        errors
      }
    } catch (error) {
      return {
        valid: false,
        errors: [`Store validation failed: ${error}`]
      }
    }
  },

  /**
   * Check storage health
   */
  async checkStorageHealth(): Promise<{ healthy: boolean; issues: string[] }> {
    const issues: string[] = []
    
    try {
      // Check if storage is available
      if (!StorageUtils.isAvailable()) {
        issues.push('Local storage is not available')
      }
      
      // Check storage quota
      const quota = await persistenceStore.getStorageQuota()
      const usagePercent = (quota.used / (quota.used + quota.available)) * 100
      
      if (usagePercent > 90) {
        issues.push(`Storage usage is high: ${usagePercent.toFixed(1)}%`)
      }
      
      if (usagePercent > 95) {
        issues.push('Storage is nearly full, may cause save failures')
      }
      
      return {
        healthy: issues.length === 0,
        issues
      }
    } catch (error) {
      return {
        healthy: false,
        issues: [`Storage health check failed: ${error}`]
      }
    }
  }
}