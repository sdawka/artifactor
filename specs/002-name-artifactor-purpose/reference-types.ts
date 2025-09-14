/**
 * Complete Interface Types for Artifactor NPM Package
 * Created: 2025-09-10
 * Purpose: Comprehensive type definitions for future implementation reference
 */

// Core Types
export interface ArtifactorConfig {
  llm: OpenAI | AnthropicClient | CustomLLMProvider;
  model?: string;
  temperature?: number;
  maxTokens?: number;
  cache?: {
    enabled: boolean;
    ttl?: number;
  };
  rateLimit?: {
    maxRequestsPerMinute: number;
  };
}

export interface TemplateSchema {
  [fieldName: string]: FieldDefinition;
}

export interface FieldDefinition {
  type: 'string' | 'text' | 'number' | 'boolean' | 'date' | 'array' | 'object' | 'enum';
  required?: boolean;
  properties?: TemplateSchema;  // for objects
  items?: FieldDefinition | TemplateSchema;  // for arrays
  values?: string[];  // for enums
  description?: string;
  examples?: any[];
}

export interface TemplateInstructions {
  role: string;
  context?: string;
  guidelines: string[];
  examples?: Array<{
    input: string;
    output: any;
  }>;
  style?: {
    tone?: string;
    voice?: string;
    perspective?: string;
  };
}

export interface CompletionCriteria {
  evaluate: (instance: any) => {
    complete: boolean;
    percentage: number;
    missing: string[];
    suggestions: string[];
  };
}

export interface QualityCharacteristic {
  name: string;
  description?: string;
  weight: number;  // 0-1
  check: (content: any) => boolean | number;  // returns boolean or score 0-1
}

export interface TemplateConfig {
  id: string;
  name: string;
  description?: string;
  schema: TemplateSchema;
  instructions: TemplateInstructions;
  completion: CompletionCriteria;
  quality?: {
    desirable?: QualityCharacteristic[];
    undesirable?: QualityCharacteristic[];
  };
}

export interface AgentConfig {
  template: Template;
  expertise: string;
  config?: {
    autoImprove?: boolean;
    interviewMode?: boolean;
    maxQuestions?: number;
    coherenceStrength?: 'low' | 'medium' | 'high';
  };
}

export interface SubscriptionOptions {
  fields?: string[];
  transformer?: (data: any) => any;
  autoUpdate?: boolean;
  debounce?: number;
}

export interface ArtifactStatus {
  complete: boolean;
  percentage: number;
  missing: string[];
  suggestions: string[];
  quality: number;  // 0-1
  qualityDetails?: {
    desirable: Array<{ name: string; score: number }>;
    undesirable: Array<{ name: string; detected: boolean }>;
  };
}

// Event Types
export type ArtifactEvent = 
  | 'create'
  | 'update:before'
  | 'update:after'
  | 'field:change'
  | 'complete'
  | 'quality:improved'
  | 'questions:generated'
  | 'validation:failed'
  | 'subscription:triggered'
  | 'ai:processing'
  | 'ai:response'
  | 'error';

export interface EventPayload {
  'update:before': { input: any; type: 'structured' | 'unstructured' };
  'update:after': { changes: Record<string, any>; previous: any };
  'field:change': { field: string; oldValue: any; newValue: any; aiRefined: boolean };
  'complete': { status: ArtifactStatus };
  'quality:improved': { improvements: Array<{ field: string; change: string }> };
  'questions:generated': { questions: string[]; context: string };
  'subscription:triggered': { source: string; changes: any };
  'ai:processing': { prompt: string; model: string; purpose: string };
  'ai:response': { response: any; tokens: number; purpose: string };
  'error': { error: Error; context: string };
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
  };
}

// Main Class Interfaces
export interface IArtifactor {
  createAgent(template: TemplateConfig): IAgent;
  on<T = any>(event: string, listener: EventListener<T>): void;
  off<T = any>(event: string, listener: EventListener<T>): void;
}

export interface ITemplate {
  readonly schema: TemplateSchema;
  readonly instructions: TemplateInstructions;
  readonly completion: CompletionCriteria;
  readonly quality?: {
    desirable: QualityCharacteristic[];
    undesirable: QualityCharacteristic[];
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
  readonly history: VersionEntry[];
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
  getHistory(): VersionEntry[];

  // Event Methods
  on<T = any>(event: string, listener: EventListener<T>): void;
  off<T = any>(event: string, listener: EventListener<T>): void;
}

export interface EventListener<T = any> {
  (event: T): void | Promise<void>;
}

export interface EventEmitter {
  on<T = any>(event: string, listener: EventListener<T>): void;
  off<T = any>(event: string, listener: EventListener<T>): void;
  emit<T = any>(event: string, payload: T): void;
  once<T = any>(event: string, listener: EventListener<T>): Promise<T>;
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