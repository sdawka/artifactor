# Phase 1: Data Model - Artifactor UI System

**Generated**: 2025-09-10  
**Purpose**: Define TypeScript interfaces and data structures for the Vue.js UI that integrate with the existing Artifactor library.

## Core Entities

### Agent (extends Artifactor.Agent)
```typescript
interface UIAgent {
  id: string
  name: string
  template: Template
  instructions: string
  capabilities: string[]
  relationships: AgentRelationship[]
  status: 'idle' | 'processing' | 'error'
  lastActivity: Date
  position?: { x: number, y: number } // for graph visualization
  color: string // UI theme color
  
  // Artifactor library integration
  artifactorAgent: Artifactor.Agent
}
```

**Validation Rules**:
- `id` must be unique across workspace
- `name` must be non-empty string, max 100 characters
- `template` must reference existing template
- `status` updates automatically based on Artifactor events
- `position` is optional for new agents, required for graph display
- `color` defaults to generated color based on agent type

**State Transitions**:
- `idle` → `processing` (when user initiates chat or artifact edit)
- `processing` → `idle` (when AI response complete)
- `processing` → `error` (when AI operation fails)
- `error` → `idle` (when user acknowledges error)

### Artifact (extends Artifactor.ArtifactInstance)
```typescript
interface UIArtifact {
  id: string
  name: string
  type: 'markdown' | 'json' | 'text'
  content: string
  metadata: Record<string, any>
  version: number
  lastModified: Date
  modifiedBy: 'user' | string // 'user' or agent ID
  
  // UI-specific properties
  isOpen: boolean
  isDirty: boolean // unsaved changes
  pendingChanges?: PendingChange[]
  
  // Artifactor library integration
  artifactorInstance: Artifactor.ArtifactInstance
}
```

**Validation Rules**:
- `content` must be valid for `type` (JSON parsing for json type)
- `version` increments on every save
- `name` must be unique within workspace
- `pendingChanges` array for agent suggestions awaiting approval

### Template (from Artifactor.Template)
```typescript
interface UITemplate {
  id: string
  name: string
  description: string
  schema: JSONSchema
  instructions: string
  qualityCriteria: string[]
  
  // UI-specific properties
  category: string
  icon: string
  isCustom: boolean
  
  // Artifactor library integration  
  artifactorTemplate: Artifactor.Template
}
```

**Validation Rules**:
- `schema` must be valid JSON Schema
- `instructions` required for AI agent behavior
- `category` for UI organization (built-in templates vs custom)

### AgentRelationship
```typescript
interface AgentRelationship {
  id: string
  sourceAgentId: string
  targetAgentId: string
  type: 'collaborates' | 'reviews' | 'depends_on' | 'notifies'
  bidirectional: boolean
  metadata?: {
    description?: string
    strength?: number // 1-10 for graph visualization
    conditions?: string[] // when relationship activates
  }
}
```

**Validation Rules**:
- `sourceAgentId` and `targetAgentId` must reference existing agents
- No duplicate relationships (same source, target, type)
- `strength` defaults to 5, affects graph layout force
- Circular dependency detection for 'depends_on' relationships

### ChatSession
```typescript
interface ChatSession {
  id: string
  agentId: string
  messages: ChatMessage[]
  artifactId?: string // if chat is about specific artifact
  isActive: boolean
  startedAt: Date
  lastMessageAt: Date
}

interface ChatMessage {
  id: string
  sessionId: string
  sender: 'user' | 'agent'
  content: string
  timestamp: Date
  type: 'text' | 'artifact_change' | 'system'
  metadata?: {
    artifactId?: string // for artifact_change messages
    changePreview?: string // diff preview
  }
}
```

**Validation Rules**:
- Messages ordered by timestamp
- Only one active chat per agent
- `artifact_change` messages include diff metadata
- System messages for connection status, errors

### ChangeEvent (for artifact editing)
```typescript
interface ChangeEvent {
  id: string
  artifactId: string
  sourceId: string // 'user' or agent ID
  type: 'edit' | 'suggestion' | 'approval' | 'rejection'
  changes: {
    old: string
    new: string
    startLine: number
    endLine: number
  }
  timestamp: Date
  status: 'pending' | 'applied' | 'rejected'
  metadata?: {
    reason?: string // for rejections
    confidence?: number // agent confidence 0-1
  }
}
```

**Validation Rules**:
- User edits auto-applied (`status: 'applied'`)
- Agent suggestions start as `pending`
- `startLine`/`endLine` for precise diff location
- Conflict resolution for overlapping changes

### PendingChange (agent suggestions)
```typescript
interface PendingChange {
  id: string
  agentId: string
  artifactId: string
  change: {
    type: 'insert' | 'delete' | 'replace'
    position: { line: number, column: number }
    content: string
    oldContent?: string // for replace operations
  }
  reason: string
  confidence: number // 0-1
  preview: string // formatted diff
  createdAt: Date
}
```

### Workspace (top-level container)
```typescript
interface Workspace {
  id: string
  name: string
  description?: string
  agents: Record<string, UIAgent>
  artifacts: Record<string, UIArtifact>
  templates: Record<string, UITemplate>
  relationships: AgentRelationship[]
  chatSessions: Record<string, ChatSession>
  
  // UI state
  currentView: 'agents' | 'artifacts' | 'graph' | 'chat'
  selectedAgentId?: string
  selectedArtifactId?: string
  
  // Persistence
  version: number
  lastSaved: Date
  autoSave: boolean
}
```

**Validation Rules**:
- All entity IDs must be unique within their type
- References between entities must be valid
- `version` increments on workspace changes
- `autoSave` triggers periodic localStorage persistence

## Nanostores Integration

### Store Definitions
```typescript
// Core entity stores
export const agentStore = map<Record<string, UIAgent>>({})
export const artifactStore = map<Record<string, UIArtifact>>({})
export const templateStore = map<Record<string, UITemplate>>({})
export const chatStore = map<Record<string, ChatSession>>({})

// Selection state
export const currentAgentId = atom<string | null>(null)
export const activeArtifactId = atom<string | null>(null)
export const activeChatId = atom<string | null>(null)

// UI state
export const currentView = atom<'agents' | 'artifacts' | 'graph' | 'chat'>('agents')
export const sidebarCollapsed = atom<boolean>(false)
export const graphViewport = atom<{ x: number, y: number, scale: number }>({
  x: 0, y: 0, scale: 1
})

// Processing state  
export const processingAgents = atom<Set<string>>(new Set())
export const pendingChanges = map<Record<string, PendingChange[]>>({})

// Workspace container
export const workspaceStore = atom<Workspace | null>(null)
```

### Computed Stores
```typescript
// Derived state
export const currentAgent = computed([agentStore, currentAgentId], (agents, id) => 
  id ? agents[id] : null
)

export const activeArtifact = computed([artifactStore, activeArtifactId], (artifacts, id) =>
  id ? artifacts[id] : null  
)

export const agentRelationships = computed([agentStore], (agents) => {
  const relationships: AgentRelationship[] = []
  Object.values(agents).forEach(agent => {
    relationships.push(...agent.relationships)
  })
  return relationships
})

export const graphNodes = computed([agentStore], (agents) => 
  Object.values(agents).map(agent => ({
    id: agent.id,
    name: agent.name,
    x: agent.position?.x ?? 0,
    y: agent.position?.y ?? 0,
    color: agent.color,
    status: agent.status
  }))
)

export const graphLinks = computed([agentRelationships], (relationships) =>
  relationships.map(rel => ({
    source: rel.sourceAgentId,
    target: rel.targetAgentId,
    type: rel.type,
    strength: rel.metadata?.strength ?? 5
  }))
)
```

## Local Storage Schema

### Storage Keys
- `artifactor:workspace` - Current workspace data
- `artifactor:version` - Schema version for migrations
- `artifactor:settings` - UI preferences
- `artifactor:backup` - Last backup timestamp

### Storage Format
```typescript
interface StoredWorkspace {
  version: number
  data: Workspace
  timestamp: Date
}

interface StorageSettings {
  theme: 'light' | 'dark'
  autoSave: boolean
  autoSaveInterval: number // milliseconds
  graphAnimation: boolean
  chatNotifications: boolean
}
```

### Migration Strategy
```typescript
interface StorageMigration {
  fromVersion: number
  toVersion: number
  migrate: (data: any) => any
}

const migrations: StorageMigration[] = [
  // v1 to v2: Add agent positions for graph
  { 
    fromVersion: 1, 
    toVersion: 2,
    migrate: (data) => ({
      ...data,
      agents: Object.fromEntries(
        Object.entries(data.agents).map(([id, agent]: [string, any]) => [
          id, 
          { ...agent, position: { x: Math.random() * 800, y: Math.random() * 600 } }
        ])
      )
    })
  }
]
```

## State Management Patterns

### Action Patterns
```typescript
// Agent actions
export function createAgent(template: UITemplate, name: string): void
export function updateAgent(id: string, changes: Partial<UIAgent>): void  
export function deleteAgent(id: string): void
export function addAgentRelationship(sourceId: string, targetId: string, type: string): void

// Artifact actions
export function createArtifact(name: string, type: string, content: string): void
export function updateArtifactContent(id: string, content: string): void
export function applyPendingChange(artifactId: string, changeId: string): void
export function rejectPendingChange(artifactId: string, changeId: string): void

// Chat actions
export function startChat(agentId: string, artifactId?: string): void
export function sendMessage(sessionId: string, content: string): void
export function endChat(sessionId: string): void

// Workspace actions
export function saveWorkspace(): void
export function loadWorkspace(): void
export function exportWorkspace(): string
export function importWorkspace(data: string): void
```

### Event Integration
```typescript
// Artifactor library event handlers
export function setupArtifactorEvents() {
  // Agent processing events
  Artifactor.events.on('agent:processing', (agentId: string) => {
    processingAgents.set(new Set(processingAgents.get()).add(agentId))
  })
  
  Artifactor.events.on('agent:complete', (agentId: string) => {
    const processing = new Set(processingAgents.get())
    processing.delete(agentId)
    processingAgents.set(processing)
  })
  
  // Artifact change events
  Artifactor.events.on('artifact:suggestion', (suggestion: ArtifactSuggestion) => {
    const change: PendingChange = {
      id: generateId(),
      agentId: suggestion.agentId,
      artifactId: suggestion.artifactId,
      change: suggestion.change,
      reason: suggestion.reason,
      confidence: suggestion.confidence,
      preview: generateDiffPreview(suggestion),
      createdAt: new Date()
    }
    
    const current = pendingChanges.get()
    const artifactChanges = current[suggestion.artifactId] ?? []
    pendingChanges.set({
      ...current,
      [suggestion.artifactId]: [...artifactChanges, change]
    })
  })
}
```

## Summary

The data model provides:
- Clean separation between UI state and Artifactor library integration
- Reactive state management with nanostores for Vue.js integration  
- Local storage persistence with versioned schema migrations
- Real-time updates through event-driven architecture
- Type safety throughout with TypeScript interfaces
- Scalable patterns for complex agent and artifact relationships

All entities map directly to functional requirements and support the user scenarios defined in the feature specification.