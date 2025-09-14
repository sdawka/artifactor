/**
 * Artifactor - TypeScript NPM package for AI-powered artifact creation
 * 
 * A type-safe, event-driven system for creating and managing AI-assisted documents
 * with schema validation, version history, and cross-platform compatibility.
 */

// Core classes
export { Artifactor } from './core/Artifactor';
export { Agent } from './core/Agent';
export { ArtifactInstance } from './core/ArtifactInstance';
export { Template } from './core/Template';

// Core schema validation system
export { SchemaValidator } from './schema/SchemaValidator';
export type { Schema, SchemaField, ValidationResult } from './schema/SchemaValidator';

// Event system for real-time updates and notifications
export { EventSystem } from './events/EventSystem';
export type { EventListener } from './events/EventSystem';

// Version history utilities
export * from './utils/version-history';

// Re-export contract types for external use
export type {
  // Core Configuration Types
  LLMClient,
  ArtifactorConfig,

  // Template Configuration Types
  QualityMetric,
  CompletionCriteria,
  TemplateInstructions,
  TemplateConfig,

  // Event System Types
  ArtifactEvent,
  EventEmitter,

  // Version History Types
  VersionEntry,

  // Status and Quality Types
  ArtifactStatus,

  // Subscription Types
  SubscriptionOptions,

  // Main Class Interfaces
  IArtifactor,
  ITemplate,
  IAgent,
  IArtifactInstance
} from './types';

// Error classes (exported as values, not just types)
export {
  ArtifactorError,
  ValidationError,
  LLMError,
  CircularDependencyError
} from './types';

// Version information
export const VERSION = '1.0.0';