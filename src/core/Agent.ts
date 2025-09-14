/**
 * Agent - AI-powered entity with template expertise
 * Creates and manages ArtifactInstances with AI assistance
 */

import { EventSystem, type EventListener } from '../events/EventSystem';
import { ArtifactInstance } from './ArtifactInstance';
import type {
  IAgent,
  ITemplate,
  IArtifactInstance,
  ArtifactorConfig
} from '../types';

export class Agent implements IAgent {
  private readonly eventSystem: EventSystem;
  private readonly llmConfig: ArtifactorConfig;
  private readonly globalEvents: EventSystem | undefined;

  constructor(
    private readonly _template: ITemplate,
    llmConfig?: ArtifactorConfig,
    globalEventSystem?: EventSystem
  ) {
    this.validateTemplate(_template);
    
    this.llmConfig = llmConfig || this.getDefaultLLMConfig();
    this.eventSystem = new EventSystem();
    this.globalEvents = globalEventSystem;
  }

  /**
   * Gets the template this agent uses
   */
  get template(): ITemplate {
    return this._template;
  }

  /**
   * Creates a new artifact instance with optional initial data
   */
  async create(initialData?: any): Promise<IArtifactInstance> {
    // Validate initial data if provided
    if (initialData !== undefined) {
      const validation = this._template.validate(initialData);
      if (!validation.valid) {
        const error = new Error(
          `Initial data validation failed: ${validation.errors.join(', ')}`
        );
        throw error;
      }
    }

    // Create artifact instance
    const instance = new ArtifactInstance(
      this._template,
      initialData,
      this.llmConfig,
      this.eventSystem
    );

    // Emit events
    const eventPayload = {
      type: 'artifact-created',
      timestamp: Date.now(),
      artifactId: instance.id,
      payload: {
        templateRole: this._template.instructions.role,
        hasInitialData: !!initialData
      }
    };

    this.eventSystem.emit('artifact-created', eventPayload);
    
    // Also emit to global event system if available
    if (this.globalEvents) {
      this.globalEvents.emit('artifact-created', eventPayload);
    }

    return instance;
  }

  /**
   * Register an event listener
   */
  on<T = any>(event: string, listener: EventListener<T>): void {
    this.validateEventName(event);
    this.eventSystem.on(event, listener);
  }

  /**
   * Remove an event listener
   */
  off<T = any>(event: string, listener: EventListener<T>): void {
    this.validateEventName(event);
    this.eventSystem.off(event, listener);
  }

  // Internal methods

  private validateTemplate(template: ITemplate): void {
    if (!template) {
      throw new Error('Template is required');
    }

    if (!template.schema) {
      throw new Error('Template must have a schema');
    }

    if (!template.instructions) {
      throw new Error('Template must have instructions');
    }

    if (!template.completion) {
      throw new Error('Template must have completion criteria');
    }

    if (typeof template.validate !== 'function') {
      throw new Error('Template must have a validate method');
    }
  }

  private validateEventName(event: string): void {
    if (!event || typeof event !== 'string' || event.trim() === '') {
      throw new Error('Event name must be a non-empty string');
    }
  }

  private getDefaultLLMConfig(): ArtifactorConfig {
    return {
      llm: {
        chat: {
          completions: {
            create: async () => ({ choices: [{ message: { content: 'Mock response' } }] })
          }
        }
      } as any,
      model: 'gpt-4',
      temperature: 0.7,
      maxTokens: 1000
    };
  }
}

