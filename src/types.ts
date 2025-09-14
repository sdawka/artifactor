/**
 * Type definitions for Artifactor NPM Package
 * Based on the contract types from the specs
 */

// Core Configuration Types
export interface LLMClient {
  chat: {
    completions: {
      create(params: {
        model: string;
        messages: Array<{
          role: 'system' | 'user' | 'assistant';
          content: string;
        }>;
        temperature?: number;
        max_tokens?: number;
        [key: string]: any;
      }): Promise<{
        choices: Array<{
          message: {
            content: string;
          };
        }>;
      }>;
    };
  };
}

export interface ArtifactorConfig {
  llm: LLMClient;
  model?: string;
  temperature?: number;
  maxTokens?: number;
  timeout?: number;
}

// Template Configuration Types
export interface QualityMetric {
  name: string;
  weight: number;
  check: (content: any) => boolean | number;
}

export interface CompletionCriteria {
  evaluate: (instance: any) => {
    complete: boolean;
    percentage: number;
    missing: string[];
    suggestions: string[];
  };
}

export interface TemplateInstructions {
  role: string;
  guidelines: string[];
  examples?: Array<{
    input: string;
    output: any;
  }>;
}

export interface TemplateConfig {
  schema: import('./schema/SchemaValidator').Schema;
  instructions: TemplateInstructions;
  completion: CompletionCriteria;
  quality?: {
    desirable: QualityMetric[];
    undesirable: QualityMetric[];
  };
}

// Event System Types
export interface ArtifactEvent {
  type: string;
  timestamp: number;
  artifactId: string;
  payload: any;
}

export type EventListener<T = any> = import('./events/EventSystem').EventListener<T>;

export interface EventEmitter {
  on<T = any>(event: string, listener: EventListener<T>): void;
  off<T = any>(event: string, listener: EventListener<T>): void;
  emit<T = any>(event: string, payload: T): void;
  once<T = any>(event: string, listener: EventListener<T>): Promise<T>;
}

// Version History Types
export interface VersionEntry {
  version: number;
  timestamp: number;
  data: any;
  changeType: 'manual_edit' | 'ai_update' | 'subscription_update' | 'initial';
  metadata?: {
    source?: string;
    prompt?: string;
    userId?: string;
    label?: string;
    [key: string]: any;
  };
}

// Status and Quality Types
export interface ArtifactStatus {
  complete: boolean;
  percentage: number;
  quality: number;
  missing: string[];
  suggestions: string[];
}

// Subscription Types
export interface SubscriptionOptions {
  fields?: string[];
  autoUpdate?: boolean;
  filter?: (sourceData: any, targetData: any) => boolean;
}

// Main Class Interfaces
export interface IArtifactor {
  createAgent(template: TemplateConfig): IAgent;
  on<T = any>(event: string, listener: EventListener<T>): void;
  off<T = any>(event: string, listener: EventListener<T>): void;
}

export interface ITemplate {
  readonly schema: import('./schema/SchemaValidator').Schema;
  readonly instructions: TemplateInstructions;
  readonly completion: CompletionCriteria;
  readonly quality?: {
    desirable: QualityMetric[];
    undesirable: QualityMetric[];
  };
  validate(data: any): { valid: boolean; errors: string[] };
}

export interface IAgent {
  readonly template: ITemplate;
  create(initialData?: any): Promise<IArtifactInstance>;
  on<T = any>(event: string, listener: EventListener<T>): void;
  off<T = any>(event: string, listener: EventListener<T>): void;
}

export interface IArtifactInstance {
  readonly id: string;
  readonly data: any;
  readonly version: number;
  readonly history: ReadonlyArray<VersionEntry>;
  readonly status: ArtifactStatus;

  // Core Methods
  update(input: string): Promise<void>;
  set(path: string, value: any): Promise<void>;
  get(path?: string): any;
  getQuestions(): Promise<string[]>;
  getStatus(): ArtifactStatus;

  // Subscription Methods
  subscribe(target: IArtifactInstance, options?: SubscriptionOptions): void;
  unsubscribe(target: IArtifactInstance): void;

  // Version Management
  markRevision(label?: string): void;
  rollback(version: number): void;
  getHistory(): ReadonlyArray<VersionEntry>;

  // Event Methods
  on<T = any>(event: string, listener: EventListener<T>): void;
  off<T = any>(event: string, listener: EventListener<T>): void;
}

// Error Types
export class ArtifactorError extends Error {
  constructor(message: string, public code: string, public context?: any) {
    super(message);
    this.name = 'ArtifactorError';
  }
}

export class ValidationError extends ArtifactorError {
  constructor(message: string, public violations: string[], context?: any) {
    super(message, 'VALIDATION_ERROR', context);
    this.name = 'ValidationError';
  }
}

export class LLMError extends ArtifactorError {
  constructor(message: string, public originalError: Error, context?: any) {
    super(message, 'LLM_ERROR', context);
    this.name = 'LLMError';
  }
}

export class CircularDependencyError extends ArtifactorError {
  constructor(message: string, public cycle: string[], context?: any) {
    super(message, 'CIRCULAR_DEPENDENCY', context);
    this.name = 'CircularDependencyError';
  }
}