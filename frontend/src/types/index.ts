/**
 * Centralized export for all TypeScript interfaces and types
 * Artifactor UI System - Frontend Types
 */

// Agent types
export type {
  UIAgent,
  AgentStatus,
  AgentPosition,
  AgentRelationship,
  AgentRelationshipType,
  AgentRelationshipMetadata,
  CreateAgentParams,
  UpdateAgentParams,
  AgentStoreOperations,
  AgentEvent
} from './Agent'

export { AgentValidator, AgentRelationshipValidator } from './Agent'

// Artifact types
export type {
  UIArtifact,
  ArtifactType,
  ArtifactModifier,
  ChangeType,
  ChangePosition,
  Change,
  PendingChange,
  CreateArtifactParams,
  UpdateArtifactParams,
  ChangeEvent,
  ArtifactStoreOperations,
  ArtifactEvent
} from './Artifact'

export { ArtifactValidator, ArtifactUtils } from './Artifact'

// Template types
export type {
  UITemplate,
  JSONSchema,
  TemplateCategory,
  CreateTemplateParams,
  UpdateTemplateParams,
  BuiltinTemplate,
  TemplateStoreOperations,
  TemplateEvent
} from './Template'

export { TemplateValidator, TemplateUtils, BUILTIN_TEMPLATES } from './Template'

// Chat types
export type {
  ChatSession,
  ChatMessage,
  MessageSender,
  MessageType,
  MessageMetadata,
  CreateChatSessionParams,
  CreateMessageParams,
  UpdateChatSessionParams,
  TypingIndicator,
  ChatSessionFilters,
  ChatStoreOperations,
  ChatEvent
} from './Chat'

export { ChatValidator, ChatUtils } from './Chat'

// Workspace types
export type {
  Workspace,
  WorkspaceView,
  CreateWorkspaceParams,
  UpdateWorkspaceParams,
  ChangeEventType,
  ChangeEventStatus,
  ChangeDetails,
  ChangeEventMetadata,
  GraphViewport,
  UIState,
  StoredWorkspace,
  StorageSettings,
  StorageMigration,
  WorkspaceStoreOperations,
  WorkspaceEvent
} from './Workspace'

export { WorkspaceValidator, WorkspaceUtils } from './Workspace'

// Re-export ChangeEvent from Workspace (as it was also defined in Artifact)
export type { ChangeEvent } from './Workspace'