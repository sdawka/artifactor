/**
 * Agents Store - CRUD Operations and Relationships Management
 * Artifactor UI System - T029
 * 
 * Provides reactive state management for agents with:
 * - CRUD operations for agent lifecycle management
 * - Agent relationship management and validation
 * - Status tracking and position updates
 * - Selection state management
 * - Local storage persistence integration
 */

import { map, atom, computed } from 'nanostores'
import type {
  UIAgent,
  UITemplate,
  AgentRelationship,
  CreateAgentParams,
  UpdateAgentParams
} from '../types'
import type {
  AgentStoreContract,
  AgentActionsContract,
  AtomStoreContract,
  ComputedStoreContract
} from '../../specs/004-a-ui-for/contracts/nanostores-contracts'
import { persistenceStore } from './persistenceStore'

// Core stores
export const agentStore = map<Record<string, UIAgent>>({}) as AgentStoreContract
export const selectedAgentId = atom<string | null>(null) as AtomStoreContract<string | null>
export const processingAgents = atom<Set<string>>(new Set()) as AtomStoreContract<Set<string>>

// Storage keys
const AGENTS_STORAGE_KEY = 'agents'
const SELECTED_AGENT_STORAGE_KEY = 'selectedAgent'

/**
 * Generate unique ID for agents
 */
function generateAgentId(): string {
  return `agent_${Date.now()}_${Math.random().toString(36).substring(2, 9)}`
}

/**
 * Generate unique ID for relationships
 */
function generateRelationshipId(): string {
  return `rel_${Date.now()}_${Math.random().toString(36).substring(2, 9)}`
}

/**
 * Validate agent data
 */
function validateAgent(agent: Partial<UIAgent>): string[] {
  const errors: string[] = []
  
  if (!agent.name || agent.name.trim().length === 0) {
    errors.push('Agent name is required')
  }
  
  if (agent.name && agent.name.length > 100) {
    errors.push('Agent name must be 100 characters or less')
  }
  
  if (!agent.template) {
    errors.push('Agent template is required')
  }
  
  if (!agent.instructions || agent.instructions.trim().length === 0) {
    errors.push('Agent instructions are required')
  }
  
  return errors
}

/**
 * Validate agent relationship
 */
function validateRelationship(relationship: Partial<AgentRelationship>): string[] {
  const errors: string[] = []
  const agents = agentStore.get()
  
  if (!relationship.sourceAgentId) {
    errors.push('Source agent ID is required')
  } else if (!agents[relationship.sourceAgentId]) {
    errors.push('Source agent does not exist')
  }
  
  if (!relationship.targetAgentId) {
    errors.push('Target agent ID is required')
  } else if (!agents[relationship.targetAgentId]) {
    errors.push('Target agent does not exist')
  }
  
  if (relationship.sourceAgentId === relationship.targetAgentId) {
    errors.push('Agent cannot have relationship with itself')
  }
  
  if (!relationship.type) {
    errors.push('Relationship type is required')
  }
  
  // Check for duplicate relationships
  if (relationship.sourceAgentId && relationship.targetAgentId && relationship.type) {
    const sourceAgent = agents[relationship.sourceAgentId]
    if (sourceAgent?.relationships.some(rel => 
      rel.sourceAgentId === relationship.sourceAgentId &&
      rel.targetAgentId === relationship.targetAgentId &&
      rel.type === relationship.type
    )) {
      errors.push('Relationship already exists')
    }
  }
  
  return errors
}

/**
 * Check for circular dependencies in relationships
 */
function checkCircularDependencies(relationships: AgentRelationship[]): string[] {
  const errors: string[] = []
  const dependencyGraph = new Map<string, Set<string>>()
  
  // Build dependency graph for 'depends_on' relationships
  relationships
    .filter(rel => rel.type === 'depends_on')
    .forEach(rel => {
      if (!dependencyGraph.has(rel.sourceAgentId)) {
        dependencyGraph.set(rel.sourceAgentId, new Set())
      }
      dependencyGraph.get(rel.sourceAgentId)!.add(rel.targetAgentId)
    })
  
  // Check for cycles using DFS
  const visited = new Set<string>()
  const recursionStack = new Set<string>()
  
  function hasCycle(node: string): boolean {
    if (recursionStack.has(node)) {
      return true
    }
    
    if (visited.has(node)) {
      return false
    }
    
    visited.add(node)
    recursionStack.add(node)
    
    const dependencies = dependencyGraph.get(node) || new Set()
    for (const dependency of dependencies) {
      if (hasCycle(dependency)) {
        return true
      }
    }
    
    recursionStack.delete(node)
    return false
  }
  
  for (const agentId of dependencyGraph.keys()) {
    if (hasCycle(agentId)) {
      errors.push(`Circular dependency detected involving agent ${agentId}`)
      break // One error is enough to indicate the problem
    }
  }
  
  return errors
}

/**
 * Save agents to persistent storage
 */
async function saveAgentsToStorage(): Promise<void> {
  try {
    await persistenceStore.save(AGENTS_STORAGE_KEY, agentStore.get())
  } catch (error) {
    console.error('Failed to save agents to storage:', error)
  }
}

/**
 * Load agents from persistent storage
 */
async function loadAgentsFromStorage(): Promise<void> {
  try {
    const storedAgents = await persistenceStore.load<Record<string, UIAgent>>(AGENTS_STORAGE_KEY)
    if (storedAgents) {
      agentStore.set(storedAgents)
    }
    
    const storedSelectedId = await persistenceStore.load<string>(SELECTED_AGENT_STORAGE_KEY)
    if (storedSelectedId && storedAgents?.[storedSelectedId]) {
      selectedAgentId.set(storedSelectedId)
    }
  } catch (error) {
    console.error('Failed to load agents from storage:', error)
  }
}

/**
 * Agent actions implementation
 */
export const agentActions: AgentActionsContract = {
  /**
   * Create new agent
   */
  async createAgent(template: UITemplate, name: string, instructions?: string): Promise<string> {
    const agentId = generateAgentId()
    
    const newAgent: UIAgent = {
      id: agentId,
      name: name.trim(),
      template,
      instructions: instructions?.trim() || template.instructions,
      capabilities: template.qualityCriteria || [],
      relationships: [],
      status: 'idle',
      lastActivity: new Date(),
      position: { x: Math.random() * 800, y: Math.random() * 600 },
      color: `hsl(${Math.random() * 360}, 70%, 60%)`,
      // Note: artifactorAgent would be set by integration layer
      artifactorAgent: null as any
    }
    
    const validationErrors = validateAgent(newAgent)
    if (validationErrors.length > 0) {
      throw new Error(`Agent validation failed: ${validationErrors.join(', ')}`)
    }
    
    const currentAgents = agentStore.get()
    
    // Check for name uniqueness
    if (Object.values(currentAgents).some(agent => agent.name === newAgent.name)) {
      throw new Error('Agent name must be unique')
    }
    
    agentStore.setKey(agentId, newAgent)
    await saveAgentsToStorage()
    
    // Emit creation event
    emitAgentEvent('store:agent:created', newAgent)
    
    return agentId
  },

  /**
   * Update existing agent
   */
  async updateAgent(id: string, changes: Partial<UIAgent>): Promise<void> {
    const currentAgents = agentStore.get()
    const existingAgent = currentAgents[id]
    
    if (!existingAgent) {
      throw new Error(`Agent with ID ${id} not found`)
    }
    
    const updatedAgent = { ...existingAgent, ...changes, lastActivity: new Date() }
    
    const validationErrors = validateAgent(updatedAgent)
    if (validationErrors.length > 0) {
      throw new Error(`Agent validation failed: ${validationErrors.join(', ')}`)
    }
    
    // Check for name uniqueness if name is being changed
    if (changes.name && changes.name !== existingAgent.name) {
      if (Object.values(currentAgents).some(agent => 
        agent.id !== id && agent.name === changes.name
      )) {
        throw new Error('Agent name must be unique')
      }
    }
    
    agentStore.setKey(id, updatedAgent)
    await saveAgentsToStorage()
    
    // Emit update event
    emitAgentEvent('store:agent:updated', id, changes)
  },

  /**
   * Delete agent
   */
  async deleteAgent(id: string): Promise<void> {
    const currentAgents = agentStore.get()
    
    if (!currentAgents[id]) {
      throw new Error(`Agent with ID ${id} not found`)
    }
    
    // Remove agent from all relationships
    const updatedAgents = { ...currentAgents }
    Object.values(updatedAgents).forEach(agent => {
      agent.relationships = agent.relationships.filter(rel => 
        rel.sourceAgentId !== id && rel.targetAgentId !== id
      )
    })
    
    // Remove the agent itself
    delete updatedAgents[id]
    
    agentStore.set(updatedAgents)
    await saveAgentsToStorage()
    
    // Clear selection if deleted agent was selected
    if (selectedAgentId.get() === id) {
      selectedAgentId.set(null)
      await persistenceStore.save(SELECTED_AGENT_STORAGE_KEY, null)
    }
    
    // Emit deletion event
    emitAgentEvent('store:agent:deleted', id)
  },

  /**
   * Get agent by ID
   */
  getAgent(id: string): UIAgent | null {
    return agentStore.get()[id] || null
  },

  /**
   * Add relationship between agents
   */
  async addRelationship(sourceId: string, targetId: string, type: AgentRelationship['type']): Promise<void> {
    const newRelationship: AgentRelationship = {
      id: generateRelationshipId(),
      sourceAgentId: sourceId,
      targetAgentId: targetId,
      type,
      bidirectional: type === 'collaborates',
      metadata: {
        strength: 5,
        conditions: []
      }
    }
    
    const validationErrors = validateRelationship(newRelationship)
    if (validationErrors.length > 0) {
      throw new Error(`Relationship validation failed: ${validationErrors.join(', ')}`)
    }
    
    const currentAgents = agentStore.get()
    const sourceAgent = currentAgents[sourceId]
    
    if (!sourceAgent) {
      throw new Error(`Source agent with ID ${sourceId} not found`)
    }
    
    // Add relationship to source agent
    const updatedSourceAgent = {
      ...sourceAgent,
      relationships: [...sourceAgent.relationships, newRelationship]
    }
    
    agentStore.setKey(sourceId, updatedSourceAgent)
    
    // For bidirectional relationships, add reverse relationship
    if (newRelationship.bidirectional) {
      const targetAgent = currentAgents[targetId]
      if (targetAgent) {
        const reverseRelationship: AgentRelationship = {
          ...newRelationship,
          id: generateRelationshipId(),
          sourceAgentId: targetId,
          targetAgentId: sourceId
        }
        
        const updatedTargetAgent = {
          ...targetAgent,
          relationships: [...targetAgent.relationships, reverseRelationship]
        }
        
        agentStore.setKey(targetId, updatedTargetAgent)
      }
    }
    
    // Check for circular dependencies
    const allRelationships = Object.values(agentStore.get())
      .flatMap(agent => agent.relationships)
    
    const circularErrors = checkCircularDependencies(allRelationships)
    if (circularErrors.length > 0) {
      // Rollback the changes
      agentStore.setKey(sourceId, sourceAgent)
      if (newRelationship.bidirectional) {
        agentStore.setKey(targetId, currentAgents[targetId])
      }
      throw new Error(`Circular dependency detected: ${circularErrors.join(', ')}`)
    }
    
    await saveAgentsToStorage()
  },

  /**
   * Remove relationship
   */
  async removeRelationship(relationshipId: string): Promise<void> {
    const currentAgents = agentStore.get()
    let relationshipFound = false
    
    Object.entries(currentAgents).forEach(([agentId, agent]) => {
      const relationshipIndex = agent.relationships.findIndex(rel => rel.id === relationshipId)
      
      if (relationshipIndex >= 0) {
        const relationship = agent.relationships[relationshipIndex]
        const updatedRelationships = [...agent.relationships]
        updatedRelationships.splice(relationshipIndex, 1)
        
        agentStore.setKey(agentId, {
          ...agent,
          relationships: updatedRelationships
        })
        
        // If bidirectional, also remove reverse relationship
        if (relationship.bidirectional) {
          const targetAgent = currentAgents[relationship.targetAgentId]
          if (targetAgent) {
            const reverseRelationships = targetAgent.relationships.filter(rel =>
              !(rel.sourceAgentId === relationship.targetAgentId && 
                rel.targetAgentId === relationship.sourceAgentId &&
                rel.type === relationship.type)
            )
            
            agentStore.setKey(relationship.targetAgentId, {
              ...targetAgent,
              relationships: reverseRelationships
            })
          }
        }
        
        relationshipFound = true
      }
    })
    
    if (!relationshipFound) {
      throw new Error(`Relationship with ID ${relationshipId} not found`)
    }
    
    await saveAgentsToStorage()
  },

  /**
   * Update relationship
   */
  async updateRelationship(relationshipId: string, changes: Partial<AgentRelationship>): Promise<void> {
    const currentAgents = agentStore.get()
    let relationshipFound = false
    
    Object.entries(currentAgents).forEach(([agentId, agent]) => {
      const relationshipIndex = agent.relationships.findIndex(rel => rel.id === relationshipId)
      
      if (relationshipIndex >= 0) {
        const existingRelationship = agent.relationships[relationshipIndex]
        const updatedRelationship = { ...existingRelationship, ...changes }
        
        const validationErrors = validateRelationship(updatedRelationship)
        if (validationErrors.length > 0) {
          throw new Error(`Relationship validation failed: ${validationErrors.join(', ')}`)
        }
        
        const updatedRelationships = [...agent.relationships]
        updatedRelationships[relationshipIndex] = updatedRelationship
        
        agentStore.setKey(agentId, {
          ...agent,
          relationships: updatedRelationships
        })
        
        relationshipFound = true
      }
    })
    
    if (!relationshipFound) {
      throw new Error(`Relationship with ID ${relationshipId} not found`)
    }
    
    await saveAgentsToStorage()
  },

  /**
   * Set agent status
   */
  async setAgentStatus(id: string, status: UIAgent['status']): Promise<void> {
    await this.updateAgent(id, { status })
    
    // Update processing agents set
    const processing = new Set(processingAgents.get())
    
    if (status === 'processing') {
      processing.add(id)
    } else {
      processing.delete(id)
    }
    
    processingAgents.set(processing)
  },

  /**
   * Update agent position
   */
  async updateAgentPosition(id: string, position: { x: number; y: number }): Promise<void> {
    await this.updateAgent(id, { position })
  },

  /**
   * Select agent
   */
  selectAgent(id: string | null): void {
    const previousId = selectedAgentId.get()
    selectedAgentId.set(id)
    
    // Save to storage
    persistenceStore.save(SELECTED_AGENT_STORAGE_KEY, id).catch(error => {
      console.error('Failed to save selected agent to storage:', error)
    })
    
    // Emit selection change event
    emitAgentEvent('selection:agent:changed', id, previousId)
  },

  /**
   * Get selected agent
   */
  getSelectedAgent(): UIAgent | null {
    const id = selectedAgentId.get()
    return id ? this.getAgent(id) : null
  }
}

// Computed stores
export const currentAgent: ComputedStoreContract<UIAgent | null> = computed(
  [agentStore, selectedAgentId],
  (agents, id) => id ? agents[id] || null : null
)

export const agentList: ComputedStoreContract<UIAgent[]> = computed(
  [agentStore],
  (agents) => Object.values(agents).sort((a, b) => a.name.localeCompare(b.name))
)

export const agentsByStatus: ComputedStoreContract<Record<UIAgent['status'], UIAgent[]>> = computed(
  [agentStore],
  (agents) => {
    const result: Record<UIAgent['status'], UIAgent[]> = {
      idle: [],
      processing: [],
      error: []
    }
    
    Object.values(agents).forEach(agent => {
      result[agent.status].push(agent)
    })
    
    return result
  }
)

export const processingAgentsList: ComputedStoreContract<UIAgent[]> = computed(
  [agentStore, processingAgents],
  (agents, processingIds) => {
    return Array.from(processingIds)
      .map(id => agents[id])
      .filter(Boolean)
  }
)

export const agentRelationships: ComputedStoreContract<AgentRelationship[]> = computed(
  [agentStore],
  (agents) => {
    const relationships: AgentRelationship[] = []
    Object.values(agents).forEach(agent => {
      relationships.push(...agent.relationships)
    })
    return relationships
  }
)

export const relationshipsByAgent: ComputedStoreContract<Record<string, AgentRelationship[]>> = computed(
  [agentStore],
  (agents) => {
    const result: Record<string, AgentRelationship[]> = {}
    
    Object.entries(agents).forEach(([agentId, agent]) => {
      result[agentId] = agent.relationships
    })
    
    return result
  }
)

// Event system
type AgentEventMap = {
  'store:agent:created': (agent: UIAgent) => void
  'store:agent:updated': (id: string, changes: Partial<UIAgent>) => void
  'store:agent:deleted': (id: string) => void
  'selection:agent:changed': (agentId: string | null, previousId: string | null) => void
}

const agentEventHandlers = new Map<keyof AgentEventMap, Set<Function>>()

export function onAgentEvent<K extends keyof AgentEventMap>(
  event: K,
  handler: AgentEventMap[K]
): () => void {
  if (!agentEventHandlers.has(event)) {
    agentEventHandlers.set(event, new Set())
  }
  
  agentEventHandlers.get(event)!.add(handler)
  
  return () => {
    agentEventHandlers.get(event)?.delete(handler)
  }
}

function emitAgentEvent<K extends keyof AgentEventMap>(
  event: K,
  ...args: Parameters<AgentEventMap[K]>
): void {
  const handlers = agentEventHandlers.get(event)
  if (handlers) {
    handlers.forEach(handler => {
      try {
        (handler as any)(...args)
      } catch (error) {
        console.error(`Error in agent event handler for ${event}:`, error)
      }
    })
  }
}

// Initialize store
export async function initializeAgentStore(): Promise<void> {
  await loadAgentsFromStorage()
}

// Auto-save on changes
agentStore.subscribe(() => {
  saveAgentsToStorage().catch(error => {
    console.error('Failed to auto-save agents:', error)
  })
})

selectedAgentId.subscribe(async (id) => {
  try {
    await persistenceStore.save(SELECTED_AGENT_STORAGE_KEY, id)
  } catch (error) {
    console.error('Failed to save selected agent ID:', error)
  }
})

// Export for testing
export const AgentStoreUtils = {
  validateAgent,
  validateRelationship,
  checkCircularDependencies,
  generateAgentId,
  generateRelationshipId
}