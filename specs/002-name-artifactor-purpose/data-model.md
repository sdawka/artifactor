# Data Model: Artifactor NPM Package

**Date**: 2025-09-10  
**Phase**: 1 - Design & Contracts

## Core Entities

### 1. Artifactor
**Purpose**: Main factory class for creating agents with LLM configuration

**Fields**:
- `llmClient`: OpenAI-compatible API client
- `defaultConfig`: Default model configuration (model, temperature, etc.)
- `globalEvents`: Event emitter for cross-agent communication

**Relationships**:
- Creates multiple `Agent` instances
- Manages global event subscriptions

**State Transitions**: Immutable after instantiation

**Validation Rules**:
- `llmClient` must implement OpenAI chat completion interface
- `defaultConfig.model` must be non-empty string

### 2. Template
**Purpose**: Schema and AI instruction definition for artifact structure

**Fields**:
- `schema`: Nested object structure definition
- `instructions`: AI behavior configuration
  - `role`: AI persona and expertise
  - `guidelines`: Array of behavior rules
  - `examples`: Input/output examples for AI training
- `completion`: Evaluation criteria definition
- `quality`: Desirable/undesirable characteristics with weights

**Relationships**:
- Used by `Agent` to create `ArtifactInstance`
- Immutable reference in multiple agents

**State Transitions**: Immutable after creation

**Validation Rules**:
- `schema` must define at least one field
- `instructions.role` required non-empty string
- `completion.evaluate` must be function returning completion status
- `quality` metrics must have numeric weights 0-1

### 3. Agent
**Purpose**: AI-powered entity that embodies template expertise

**Fields**:
- `template`: Reference to Template definition
- `artifactor`: Reference to parent Artifactor
- `config`: Agent-specific LLM configuration overrides
- `events`: Agent-scoped event emitter

**Relationships**:
- Created by `Artifactor` from `Template`
- Creates multiple `ArtifactInstance` objects
- Inherits LLM client from parent Artifactor

**State Transitions**: 
- `idle` → `processing` (during AI operations)
- `processing` → `idle` (after completion/error)

**Validation Rules**:
- Must have valid `template` and `artifactor` references
- `config` overrides must be compatible with LLM client

### 4. ArtifactInstance
**Purpose**: Live document being created/edited with AI assistance

**Fields**:
- `id`: Unique identifier
- `data`: Current artifact content (matches template schema)
- `version`: Current version number
- `history`: Array of previous versions
- `subscriptions`: Array of other artifacts this instance listens to
- `status`: Completion and quality metrics
- `events`: Instance-scoped event emitter

**Relationships**:
- Created by `Agent`
- Can subscribe to other `ArtifactInstance` objects
- Maintains bidirectional subscription references

**State Transitions**:
```
draft → partial → complete
   ↓       ↓        ↓
 editing ← editing ← editing
   ↓       ↓        ↓
revision_marked
```

**Validation Rules**:
- `data` must conform to template schema structure
- `subscriptions` cannot create circular dependencies
- `history` maintains immutable snapshots
- `version` auto-increments on changes

### 5. SchemaDefinition
**Purpose**: Structure definition for artifact fields

**Fields**:
- `type`: Field type ('string', 'text', 'number', 'object', 'array')
- `properties`: For object types, nested field definitions
- `items`: For array types, item schema definition
- `required`: Boolean indicating if field is mandatory
- `validation`: Custom validation function

**Relationships**:
- Used within `Template.schema`
- Supports recursive nesting for complex structures

**Validation Rules**:
- `type` must be valid schema type
- `properties` required for 'object' type
- `items` required for 'array' type

### 6. EventDefinition
**Purpose**: Type-safe event system for artifact lifecycle

**Event Types**:
- `artifact:created` - New artifact instance created
- `artifact:updated` - Artifact data changed
- `artifact:completed` - Artifact marked as complete
- `ai:processing` - AI operation in progress
- `ai:response` - AI operation completed
- `ai:error` - AI operation failed
- `subscription:added` - New subscription created
- `subscription:triggered` - Subscription update propagated

**Payload Structure**:
- Event type-specific payload with TypeScript generics
- Includes artifact ID, timestamp, change details
- Error context for failure events

### 7. VersionHistory
**Purpose**: Immutable snapshot management for artifact changes

**Fields**:
- `version`: Sequential version number
- `timestamp`: Creation timestamp
- `data`: Immutable snapshot of artifact data
- `changeType`: Type of change ('manual_edit', 'ai_update', 'subscription')
- `metadata`: Additional context (user ID, AI prompt, source artifact)

**Relationships**:
- Owned by `ArtifactInstance`
- Forms chronological chain of changes

**Validation Rules**:
- Versions must be sequential
- `data` must be deeply immutable
- `timestamp` must be monotonically increasing

## Data Flow Patterns

### Artifact Creation Flow
1. Developer creates `Template` with schema + AI instructions
2. Developer creates `Artifactor` with LLM client
3. `Artifactor.createAgent(template)` → `Agent` instance
4. `Agent.create()` → empty `ArtifactInstance` with schema structure

### AI Processing Flow
1. `ArtifactInstance.update(text)` receives unstructured input
2. Agent sends prompt to LLM with template context + current data
3. LLM response parsed and validated against schema
4. Valid changes applied, version history updated
5. Events emitted for interested subscribers

### Subscription Flow
1. `artifactA.subscribe(artifactB, options)` creates dependency
2. Changes to `artifactB` trigger evaluation function
3. If relevant fields changed, `artifactA` receives update notification
4. `artifactA` agent processes update with context from `artifactB`
5. Circular dependency detection prevents infinite loops

## Schema Examples

### Resume Template Schema
```typescript
{
  type: 'object',
  properties: {
    header: {
      type: 'object',
      properties: {
        name: { type: 'string', required: true },
        email: { type: 'string', required: true },
        phone: { type: 'string' }
      }
    },
    sections: {
      type: 'array',
      items: {
        type: 'object',
        properties: {
          title: { type: 'string', required: true },
          content: { type: 'text' }
        }
      }
    }
  }
}
```

### Bug Report Template Schema
```typescript
{
  type: 'object',
  properties: {
    title: { type: 'string', required: true },
    severity: { 
      type: 'string', 
      validation: (v) => ['low', 'medium', 'high', 'critical'].includes(v)
    },
    description: { type: 'text', required: true },
    stepsToReproduce: {
      type: 'array',
      items: { type: 'string' }
    },
    environment: {
      type: 'object',
      properties: {
        os: { type: 'string' },
        browser: { type: 'string' },
        version: { type: 'string' }
      }
    }
  }
}
```

---

**Status**: ✅ Complete - All entities defined with relationships and validation