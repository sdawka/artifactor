/**
 * TypeScript interfaces for UI Agent entities and validation
 * Based on data-model.md specification for Artifactor UI System
 */

import type { Template } from './Template'

/**
 * Agent status states with clear transitions
 */
export type AgentStatus = 'idle' | 'processing' | 'error'

/**
 * Agent position for graph visualization
 */
export interface AgentPosition {
  x: number
  y: number
}

/**
 * UI Agent interface extending Artifactor.Agent with UI-specific properties
 * 
 * State Transitions:
 * - idle → processing (when user initiates chat or artifact edit)
 * - processing → idle (when AI response complete)
 * - processing → error (when AI operation fails)
 * - error → idle (when user acknowledges error)
 */
export interface UIAgent {
  /** Unique identifier across workspace */
  id: string
  
  /** Display name, max 100 characters */
  name: string
  
  /** Template this agent is based on */
  template: Template
  
  /** AI instructions for agent behavior */
  instructions: string
  
  /** List of agent capabilities */
  capabilities: string[]
  
  /** Relationships to other agents */
  relationships: AgentRelationship[]
  
  /** Current processing status */
  status: AgentStatus
  
  /** Last activity timestamp */
  lastActivity: Date
  
  /** Position for graph visualization (optional for new agents) */
  position?: AgentPosition
  
  /** UI theme color */
  color: string
  
  /** Reference to underlying Artifactor library agent */
  artifactorAgent: any // Will be typed when Artifactor library is available
}

/**
 * Agent relationship types for collaboration patterns
 */
export type AgentRelationshipType = 'collaborates' | 'reviews' | 'depends_on' | 'notifies'

/**
 * Relationship metadata for graph visualization and behavior
 */
export interface AgentRelationshipMetadata {
  /** Description of the relationship */
  description?: string
  
  /** Strength for graph visualization (1-10, defaults to 5) */
  strength?: number
  
  /** Conditions when relationship activates */
  conditions?: string[]
}

/**
 * Relationship between two agents
 */
export interface AgentRelationship {
  /** Unique relationship identifier */
  id: string
  
  /** Source agent ID */
  sourceAgentId: string
  
  /** Target agent ID */
  targetAgentId: string
  
  /** Type of relationship */
  type: AgentRelationshipType
  
  /** Whether relationship works both ways */
  bidirectional: boolean
  
  /** Optional metadata */
  metadata?: AgentRelationshipMetadata
}

/**
 * Agent creation parameters
 */
export interface CreateAgentParams {
  name: string
  template: Template
  instructions?: string
  capabilities?: string[]
  position?: AgentPosition
  color?: string
}

/**
 * Agent update parameters (all optional)
 */
export interface UpdateAgentParams {
  name?: string
  instructions?: string
  capabilities?: string[]
  position?: AgentPosition
  color?: string
  status?: AgentStatus
}

/**
 * Validation utilities for agent data
 */
export class AgentValidator {
  /**
   * Validates agent name
   */
  static validateName(name: string): boolean {
    return name.length > 0 && name.length <= 100
  }
  
  /**
   * Validates agent position
   */
  static validatePosition(position: AgentPosition): boolean {
    return typeof position.x === 'number' && 
           typeof position.y === 'number' &&
           !isNaN(position.x) && 
           !isNaN(position.y)
  }
  
  /**
   * Validates hex color string
   */
  static validateColor(color: string): boolean {
    return /^#([A-Fa-f0-9]{6}|[A-Fa-f0-9]{3})$/.test(color)
  }
  
  /**
   * Generates a default color based on agent name/type
   */
  static generateDefaultColor(name: string): string {
    const hash = name.split('').reduce((a, b) => {
      a = ((a << 5) - a) + b.charCodeAt(0)
      return a & a
    }, 0)
    
    const hue = Math.abs(hash) % 360
    return `hsl(${hue}, 70%, 60%)`
  }
  
  /**
   * Validates complete agent object
   */
  static validateAgent(agent: Partial<UIAgent>): string[] {
    const errors: string[] = []
    
    if (!agent.id) {
      errors.push('Agent ID is required')
    }
    
    if (!agent.name || !this.validateName(agent.name)) {
      errors.push('Agent name must be 1-100 characters')
    }
    
    if (!agent.template) {
      errors.push('Agent template is required')
    }
    
    if (agent.position && !this.validatePosition(agent.position)) {
      errors.push('Agent position must have valid x,y coordinates')
    }
    
    if (agent.color && !this.validateColor(agent.color)) {
      errors.push('Agent color must be valid hex color')
    }
    
    return errors
  }
}

/**
 * Agent relationship validation
 */
export class AgentRelationshipValidator {
  /**
   * Validates agent relationship
   */
  static validateRelationship(
    relationship: Partial<AgentRelationship>,
    existingAgentIds: string[]
  ): string[] {
    const errors: string[] = []
    
    if (!relationship.id) {
      errors.push('Relationship ID is required')
    }
    
    if (!relationship.sourceAgentId) {
      errors.push('Source agent ID is required')
    } else if (!existingAgentIds.includes(relationship.sourceAgentId)) {
      errors.push('Source agent must exist')
    }
    
    if (!relationship.targetAgentId) {
      errors.push('Target agent ID is required')
    } else if (!existingAgentIds.includes(relationship.targetAgentId)) {
      errors.push('Target agent must exist')
    }
    
    if (relationship.sourceAgentId === relationship.targetAgentId) {
      errors.push('Agent cannot have relationship with itself')
    }
    
    if (relationship.metadata?.strength !== undefined) {
      const strength = relationship.metadata.strength
      if (strength < 1 || strength > 10) {
        errors.push('Relationship strength must be between 1 and 10')
      }
    }
    
    return errors
  }
  
  /**
   * Checks for circular dependencies in 'depends_on' relationships
   */
  static detectCircularDependencies(
    relationships: AgentRelationship[],
    startAgentId: string,
    visited: Set<string> = new Set()
  ): boolean {
    if (visited.has(startAgentId)) {
      return true // Circular dependency found
    }
    
    visited.add(startAgentId)
    
    const dependencies = relationships
      .filter(rel => rel.sourceAgentId === startAgentId && rel.type === 'depends_on')
      .map(rel => rel.targetAgentId)
    
    for (const depId of dependencies) {
      if (this.detectCircularDependencies(relationships, depId, new Set(visited))) {
        return true
      }
    }
    
    return false
  }
}

/**
 * Utility type for agent store operations
 */
export type AgentStoreOperations = {
  create: (params: CreateAgentParams) => UIAgent
  update: (id: string, params: UpdateAgentParams) => UIAgent | null
  delete: (id: string) => boolean
  addRelationship: (relationship: Omit<AgentRelationship, 'id'>) => AgentRelationship
  removeRelationship: (relationshipId: string) => boolean
}

/**
 * Type for agent events
 */
export type AgentEvent = 
  | { type: 'agent:created'; agent: UIAgent }
  | { type: 'agent:updated'; agent: UIAgent; changes: UpdateAgentParams }
  | { type: 'agent:deleted'; agentId: string }
  | { type: 'agent:status_changed'; agentId: string; status: AgentStatus }
  | { type: 'relationship:added'; relationship: AgentRelationship }
  | { type: 'relationship:removed'; relationshipId: string }