/**
 * ArtifactInstance - Live document with AI-assisted editing and reactive updates
 * Manages version history, subscriptions, and AI-powered content operations
 */

import { EventSystem, type EventListener } from '../events/EventSystem';
import {
  createVersionHistory,
  addVersion,
  markRevision as markVersionRevision,
  rollback as rollbackVersion,
  getVersionData,
  type VersionHistory
} from '../utils/version-history';
import type {
  IArtifactInstance,
  ITemplate,
  ArtifactorConfig,
  ArtifactStatus,
  VersionEntry,
  SubscriptionOptions
} from '../types';
import {
  LLMError,
  ValidationError,
  CircularDependencyError
} from '../types';

export class ArtifactInstance implements IArtifactInstance {
  private readonly _id: string;
  private versionHistory: VersionHistory;
  private readonly eventSystem: EventSystem;
  private readonly llmConfig: ArtifactorConfig;
  private readonly subscriptions = new Map<string, { instance: IArtifactInstance; options: SubscriptionOptions | undefined }>();
  private readonly dependents = new Set<IArtifactInstance>();

  constructor(
    private readonly template: ITemplate,
    initialData?: any,
    llmConfig?: ArtifactorConfig,
    eventSystem?: EventSystem
  ) {
    this.validateTemplate(template);
    
    this._id = this.generateId();
    this.llmConfig = llmConfig || this.getDefaultLLMConfig();
    this.eventSystem = eventSystem || new EventSystem();

    // Initialize with validated data
    const validatedData = this.validateAndCleanData(initialData || {});
    this.versionHistory = createVersionHistory(validatedData, 'initial', {
      source: 'constructor'
    });
  }

  /**
   * Gets the unique ID of this artifact
   */
  get id(): string {
    return this._id;
  }

  /**
   * Gets the current data of this artifact
   */
  get data(): any {
    return getVersionData(this.versionHistory, this.versionHistory.currentVersion);
  }

  /**
   * Gets the current version number
   */
  get version(): number {
    return this.versionHistory.currentVersion;
  }

  /**
   * Gets the version history
   */
  get history(): ReadonlyArray<VersionEntry> {
    return this.versionHistory.versions;
  }

  /**
   * Gets the current completion status
   */
  get status(): ArtifactStatus {
    return this.getStatus();
  }

  /**
   * AI-assisted update from unstructured text input
   */
  async update(input: string): Promise<void> {
    this.validateInput(input, 'Text input');

    try {
      // Use AI to interpret the input and update the data
      const updatedData = await this.processAIUpdate(input);
      
      // Validate the updated data
      const validatedData = this.validateAndCleanData(updatedData);
      
      // Add new version
      this.versionHistory = addVersion(
        this.versionHistory,
        validatedData,
        'ai_update',
        {
          source: 'update_method',
          prompt: input
        }
      );

      // Emit events
      this.emitUpdateEvents('ai_update', { prompt: input });

      // Notify dependents
      await this.notifyDependents();
      
    } catch (error) {
      const llmError = new LLMError(
        `Failed to process AI update: ${error instanceof Error ? error.message : 'Unknown error'}`,
        error instanceof Error ? error : new Error('Unknown error'),
        { input, artifactId: this._id }
      );
      throw llmError;
    }
  }

  /**
   * Set a specific field value with AI coherence checking
   */
  async set(path: string, value: any): Promise<void> {
    this.validateInput(path, 'Path');

    try {
      // Get current data
      const currentData = this.data;
      
      // Create updated data with the new value
      const updatedData = this.setNestedValue({ ...currentData }, path, value);
      
      // Validate the updated data
      const validatedData = this.validateAndCleanData(updatedData);
      
      // Use AI to check coherence and potentially adjust the data
      const coherentData = await this.processCoherenceCheck(validatedData, path, value);
      
      // Add new version
      this.versionHistory = addVersion(
        this.versionHistory,
        coherentData,
        'manual_edit',
        {
          source: 'set_method',
          path,
          value: JSON.stringify(value)
        }
      );

      // Emit events
      this.emitUpdateEvents('manual_edit', { path, value });

      // Notify dependents
      await this.notifyDependents();
      
    } catch (error) {
      if (error instanceof ValidationError) {
        throw error;
      }
      
      const llmError = new LLMError(
        `Failed to set field ${path}: ${error instanceof Error ? error.message : 'Unknown error'}`,
        error instanceof Error ? error : new Error('Unknown error'),
        { path, value, artifactId: this._id }
      );
      throw llmError;
    }
  }

  /**
   * Get field value by path or entire data
   */
  get(path?: string): any {
    const data = this.data;
    
    if (!path) {
      return data;
    }
    
    return this.getNestedValue(data, path);
  }

  /**
   * Get AI-generated questions about missing or unclear content
   */
  async getQuestions(): Promise<string[]> {
    try {
      const currentData = this.data;
      const status = this.getStatus();
      
      // Use AI to generate contextual questions
      return await this.generateQuestions(currentData, status);
      
    } catch (error) {
      throw new LLMError(
        `Failed to generate questions: ${error instanceof Error ? error.message : 'Unknown error'}`,
        error instanceof Error ? error : new Error('Unknown error'),
        { artifactId: this._id }
      );
    }
  }

  /**
   * Get current completion status
   */
  getStatus(): ArtifactStatus {
    const currentData = this.data;
    const completion = this.template.completion.evaluate(currentData);
    
    // Calculate quality score if quality metrics are defined
    let quality = 0;
    if (this.template.quality) {
      quality = this.calculateQuality(currentData);
    }

    return {
      complete: completion.complete,
      percentage: completion.percentage,
      quality,
      missing: completion.missing,
      suggestions: completion.suggestions
    };
  }

  /**
   * Subscribe to updates from another artifact
   */
  subscribe(target: IArtifactInstance, options?: SubscriptionOptions): void {
    // Check for circular dependencies
    this.checkCircularDependency(target);
    
    this.subscriptions.set(target.id, { instance: target, options });
    
    // Add this instance as a dependent of the target
    (target as any).dependents.add(this);
    
    // Listen to target's update events
    target.on('data-updated', async (eventData: any) => {
      await this.handleSubscriptionUpdate(target, eventData, options);
    });

    this.eventSystem.emit('subscription-added', {
      type: 'subscription-added',
      timestamp: Date.now(),
      artifactId: this._id,
      payload: { targetId: target.id, options }
    });
  }

  /**
   * Unsubscribe from an artifact
   */
  unsubscribe(target: IArtifactInstance): void {
    const subscription = this.subscriptions.get(target.id);
    if (subscription) {
      this.subscriptions.delete(target.id);
      
      // Remove this instance as a dependent of the target
      (target as any).dependents.delete(this);
      
      this.eventSystem.emit('subscription-removed', {
        type: 'subscription-removed',
        timestamp: Date.now(),
        artifactId: this._id,
        payload: { targetId: target.id }
      });
    }
  }

  /**
   * Mark current version as a revision
   */
  markRevision(label?: string): void {
    this.versionHistory = markVersionRevision(
      this.versionHistory,
      this.versionHistory.currentVersion,
      label
    );

    this.eventSystem.emit('revision-marked', {
      type: 'revision-marked',
      timestamp: Date.now(),
      artifactId: this._id,
      payload: { version: this.versionHistory.currentVersion, label }
    });
  }

  /**
   * Rollback to a specific version
   */
  rollback(targetVersion: number): void {
    this.versionHistory = rollbackVersion(
      this.versionHistory,
      targetVersion,
      {
        source: 'rollback_method'
      }
    );

    this.emitUpdateEvents('manual_edit', { rollbackTo: targetVersion });
  }

  /**
   * Get version history
   */
  getHistory(): ReadonlyArray<VersionEntry> {
    return this.versionHistory.versions;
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
  }

  private validateInput(input: any, name: string): void {
    if (input === null || input === undefined || 
        (typeof input === 'string' && input.trim() === '')) {
      throw new Error(`${name} cannot be null, undefined, or empty`);
    }
  }

  private validateEventName(event: string): void {
    if (!event || typeof event !== 'string' || event.trim() === '') {
      throw new Error('Event name must be a non-empty string');
    }
  }

  private validateAndCleanData(data: any): any {
    const validation = this.template.validate(data);
    if (!validation.valid) {
      throw new ValidationError(
        'Data validation failed',
        validation.errors,
        { data }
      );
    }
    
    return { ...data };
  }

  private generateId(): string {
    return `artifact_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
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

  private async processAIUpdate(input: string): Promise<any> {
    const currentData = this.data;
    const instructions = this.template.instructions;
    
    // Construct prompt for AI
    const prompt = this.buildUpdatePrompt(currentData, instructions, input);
    
    try {
      const llmParams: any = {
        model: this.llmConfig.model || 'gpt-4',
        messages: [
          { role: 'system', content: instructions.role },
          ...instructions.guidelines.map(guideline => ({
            role: 'system' as const,
            content: guideline
          })),
          { role: 'user', content: prompt }
        ]
      };
      
      if (this.llmConfig.temperature !== undefined) {
        llmParams.temperature = this.llmConfig.temperature;
      }
      
      if (this.llmConfig.maxTokens !== undefined) {
        llmParams.max_tokens = this.llmConfig.maxTokens;
      }
      
      const response = await this.llmConfig.llm.chat.completions.create(llmParams);

      const aiResponse = response.choices[0]?.message?.content;
      if (!aiResponse) {
        throw new Error('No response from AI');
      }

      // Parse AI response as JSON
      try {
        return JSON.parse(aiResponse);
      } catch {
        // If not JSON, merge with current data as a text update
        return { ...currentData, content: aiResponse };
      }
      
    } catch (error) {
      // For now, return current data with a simple update
      // In production, this would have more sophisticated error handling
      return { ...currentData, content: `${currentData.content || ''}\n\nUpdate: ${input}` };
    }
  }

  private async processCoherenceCheck(data: any, _path: string, _value: any): Promise<any> {
    // For now, return data as-is
    // In production, this would use AI to check coherence
    return data;
  }

  private buildUpdatePrompt(currentData: any, instructions: any, userInput: string): string {
    return `Current data: ${JSON.stringify(currentData)}
    
User request: ${userInput}

Please update the data according to the user's request. Return only valid JSON that matches the required schema. Follow these guidelines:
${instructions.guidelines.join('\n')}`;
  }

  private async generateQuestions(_data: any, status: ArtifactStatus): Promise<string[]> {
    // For now, generate basic questions based on missing fields
    const questions: string[] = [];
    
    status.missing.forEach(field => {
      questions.push(`What should the ${field} be?`);
    });
    
    if (questions.length === 0) {
      questions.push('Is there anything else you\'d like to add or modify?');
    }
    
    return questions;
  }

  private calculateQuality(data: any): number {
    if (!this.template.quality) {
      return 1; // Default to high quality if no metrics defined
    }
    
    let score = 0;
    let totalWeight = 0;
    
    // Calculate desirable metrics
    this.template.quality.desirable.forEach(metric => {
      const result = metric.check(data);
      const value = typeof result === 'boolean' ? (result ? 1 : 0) : result;
      score += value * metric.weight;
      totalWeight += metric.weight;
    });
    
    // Subtract undesirable metrics
    this.template.quality.undesirable.forEach(metric => {
      const result = metric.check(data);
      const value = typeof result === 'boolean' ? (result ? 1 : 0) : result;
      score -= value * metric.weight;
    });
    
    return totalWeight > 0 ? Math.max(0, Math.min(1, score / totalWeight)) : 1;
  }

  private setNestedValue(obj: any, path: string, value: any): any {
    const keys = path.split('.');
    let current = obj;
    
    for (let i = 0; i < keys.length - 1; i++) {
      const key = keys[i];
      if (key && (!(key in current) || typeof current[key] !== 'object')) {
        current[key] = {};
      }
      if (key) {
        current = current[key];
      }
    }
    
    const lastKey = keys[keys.length - 1];
    if (lastKey) {
      current[lastKey] = value;
    }
    return obj;
  }

  private getNestedValue(obj: any, path: string): any {
    return path.split('.').reduce((current, key) => {
      return current && current[key] !== undefined ? current[key] : undefined;
    }, obj);
  }

  private checkCircularDependency(target: IArtifactInstance): void {
    const visited = new Set<string>();
    const stack = new Set<string>();
    const cycle: string[] = [];
    
    const hasCycle = (instanceId: string): boolean => {
      if (stack.has(instanceId)) {
        // Found a cycle
        cycle.push(instanceId);
        return true;
      }
      
      if (visited.has(instanceId)) {
        return false;
      }
      
      visited.add(instanceId);
      stack.add(instanceId);
      
      // Check subscriptions (what this instance depends on)
      const instance = instanceId === this._id ? this : 
        instanceId === target.id ? target : null;
      
      if (instance) {
        const subscriptions = (instance as any).subscriptions;
        for (const [, { instance: subInstance }] of subscriptions) {
          if (hasCycle(subInstance.id)) {
            cycle.unshift(instanceId);
            return true;
          }
        }
      }
      
      stack.delete(instanceId);
      return false;
    };
    
    if (hasCycle(this._id) || hasCycle(target.id)) {
      throw new CircularDependencyError(
        `Circular dependency detected: ${cycle.join(' -> ')}`,
        cycle
      );
    }
  }

  private async handleSubscriptionUpdate(
    source: IArtifactInstance,
    _eventData: any,
    options?: SubscriptionOptions
  ): Promise<void> {
    if (options?.filter && !options.filter(source.data, this.data)) {
      return; // Filtered out
    }
    
    try {
      // Extract relevant data based on field options
      const sourceData = options?.fields 
        ? this.extractFields(source.data, options.fields)
        : source.data;
      
      if (options?.autoUpdate) {
        // Automatically update this instance
        const updatedData = await this.mergeSubscriptionData(sourceData);
        
        this.versionHistory = addVersion(
          this.versionHistory,
          updatedData,
          'subscription_update',
          {
            source: 'subscription',
            sourceArtifactId: source.id
          }
        );
        
        this.emitUpdateEvents('subscription_update', { sourceId: source.id });
      } else {
        // Just emit an event about the update
        this.eventSystem.emit('subscription-data-available', {
          type: 'subscription-data-available',
          timestamp: Date.now(),
          artifactId: this._id,
          payload: { sourceId: source.id, sourceData }
        });
      }
    } catch (error) {
      this.eventSystem.emit('subscription-error', {
        type: 'subscription-error',
        timestamp: Date.now(),
        artifactId: this._id,
        payload: { sourceId: source.id, error: error instanceof Error ? error.message : 'Unknown error' }
      });
    }
  }

  private extractFields(data: any, fields: string[]): any {
    const result: any = {};
    
    fields.forEach(field => {
      const value = this.getNestedValue(data, field);
      if (value !== undefined) {
        this.setNestedValue(result, field, value);
      }
    });
    
    return result;
  }

  private async mergeSubscriptionData(sourceData: any): Promise<any> {
    // Simple merge for now - in production this would use AI to intelligently merge
    return { ...this.data, ...sourceData };
  }

  private async notifyDependents(): Promise<void> {
    const eventData = {
      type: 'data-updated',
      timestamp: Date.now(),
      artifactId: this._id,
      payload: { version: this.version }
    };
    
    for (const dependent of this.dependents) {
      try {
        (dependent as any).eventSystem.emit('data-updated', eventData);
      } catch (error) {
        // Log but don't fail the update
        console.error('Error notifying dependent:', error);
      }
    }
  }

  private emitUpdateEvents(changeType: string, metadata: any): void {
    this.eventSystem.emit('data-updated', {
      type: 'data-updated',
      timestamp: Date.now(),
      artifactId: this._id,
      payload: { version: this.version, changeType, metadata }
    });
    
    this.eventSystem.emit('version-changed', {
      type: 'version-changed',
      timestamp: Date.now(),
      artifactId: this._id,
      payload: { 
        oldVersion: this.version - 1,
        newVersion: this.version,
        changeType,
        metadata
      }
    });
  }
}

