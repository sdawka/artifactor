/**
 * Artifactor - Main factory class for creating AI-powered agents
 * Manages LLM client configuration and provides global event system
 */

import { EventSystem } from '../events/EventSystem';
import { Agent } from './Agent';
import { Template } from './Template';
import type {
  ArtifactorConfig,
  IArtifactor,
  IAgent,
  TemplateConfig,
  LLMClient,
  EventListener
} from '../types';

export class Artifactor implements IArtifactor {
  private readonly config: ArtifactorConfig;
  private readonly eventSystem: EventSystem;
  private readonly agents: Map<string, IAgent> = new Map();

  constructor(config: ArtifactorConfig) {
    this.validateConfig(config);
    
    // Set defaults for optional configuration
    this.config = {
      model: 'gpt-4',
      temperature: 0.7,
      maxTokens: 1000,
      timeout: 30000,
      ...config
    };
    
    this.eventSystem = new EventSystem();
  }

  /**
   * Creates an AI agent with template expertise
   */
  createAgent(templateConfig: TemplateConfig): IAgent {
    if (!templateConfig) {
      throw new Error('Template configuration is required');
    }

    // Create template instance from configuration
    const template = new Template(templateConfig);
    
    // Create agent with template and LLM configuration
    const agent = new Agent(template, this.config, this.eventSystem);
    
    // Store agent reference for potential cleanup
    const agentId = this.generateAgentId();
    this.agents.set(agentId, agent);
    
    // Emit global event
    this.eventSystem.emit('agent-created', {
      type: 'agent-created',
      timestamp: Date.now(),
      agentId,
      payload: { template: template.schema }
    });

    return agent;
  }

  /**
   * Register a global event listener
   */
  on<T = any>(event: string, listener: EventListener<T>): void {
    this.validateEventName(event);
    this.eventSystem.on(event, listener);
  }

  /**
   * Remove a global event listener
   */
  off<T = any>(event: string, listener: EventListener<T>): void {
    this.validateEventName(event);
    this.eventSystem.off(event, listener);
  }

  // Internal methods

  private validateConfig(config: ArtifactorConfig): void {
    if (!config) {
      throw new Error('Artifactor configuration is required');
    }

    if (!config.llm) {
      throw new Error('LLM client is required in configuration');
    }

    this.validateLLMClient(config.llm);

    // Validate optional numeric configurations
    if (config.temperature !== undefined && (config.temperature < 0 || config.temperature > 2)) {
      throw new Error('Temperature must be between 0 and 2');
    }

    if (config.maxTokens !== undefined && config.maxTokens <= 0) {
      throw new Error('maxTokens must be a positive number');
    }

    if (config.timeout !== undefined && config.timeout <= 0) {
      throw new Error('timeout must be a positive number');
    }
  }

  private validateLLMClient(llm: LLMClient): void {
    if (!llm.chat) {
      throw new Error('LLM client must have a chat property');
    }

    if (!llm.chat.completions) {
      throw new Error('LLM client must have chat.completions');
    }

    if (typeof llm.chat.completions.create !== 'function') {
      throw new Error('LLM client must have chat.completions.create method');
    }
  }

  private validateEventName(event: string): void {
    if (!event || typeof event !== 'string' || event.trim() === '') {
      throw new Error('Event name must be a non-empty string');
    }
  }

  private generateAgentId(): string {
    return `agent_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
  }
}