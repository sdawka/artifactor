/**
 * Implementation Reference for Artifactor NPM Package
 * Created: 2025-09-10
 * Purpose: Complete implementation examples for core classes
 */

import { EventEmitter } from 'events';

// Core Artifactor Class
class Artifactor {
  constructor(config) {
    this.llm = config.llm;
    this.model = config.model || 'gpt-4-turbo-preview';
    this.temperature = config.temperature || 0.7;
    this.maxTokens = config.maxTokens || 2000;
    this.cache = config.cache?.enabled ? new Cache(config.cache) : null;
    this.rateLimiter = new RateLimiter(config.rateLimit);
  }
  
  async createAgent(agentConfig) {
    return new ArtifactAgent(this, agentConfig);
  }
  
  async complete(prompt, options = {}) {
    // Check cache
    if (this.cache) {
      const cached = await this.cache.get(prompt, options);
      if (cached) return cached;
    }
    
    // Apply rate limiting
    await this.rateLimiter.acquire();
    
    try {
      // Call LLM
      const response = await this.llm.chat.completions.create({
        model: options.model || this.model,
        messages: [{ role: 'user', content: prompt }],
        temperature: options.temperature || this.temperature,
        max_tokens: options.maxTokens || this.maxTokens
      });
      
      const result = {
        content: response.choices[0].message.content,
        usage: response.usage
      };
      
      // Cache result
      if (this.cache) {
        await this.cache.set(prompt, options, result);
      }
      
      return result;
    } catch (error) {
      console.error('LLM call failed:', error);
      throw error;
    }
  }
  
  async classify(text, options) {
    const prompt = `
      Classify the following text into one of these categories: ${options.categories.join(', ')}
      
      Examples:
      ${options.examples?.map(e => `"${e.text}" -> ${e.category}`).join('\n')}
      
      Text: "${text}"
      
      Category:
    `;
    
    const response = await this.complete(prompt, { temperature: 0.3 });
    return response.content.trim().toLowerCase();
  }
}

class ArtifactAgent {
  constructor(artifactor, config) {
    this.artifactor = artifactor;
    this.template = config.template;
    this.expertise = config.expertise;
    this.config = config.config || {};
  }
  
  async create(initialData = {}) {
    return new ArtifactInstance(this, initialData);
  }
  
  async processInput(instance, input) {
    const isStructured = typeof input === 'object';
    
    const prompt = this.buildProcessingPrompt(instance, input, isStructured);
    const response = await this.artifactor.complete(prompt);
    
    try {
      const updates = JSON.parse(response.content);
      return updates;
    } catch (error) {
      console.error('Failed to parse AI response:', error);
      return {};
    }
  }
  
  buildProcessingPrompt(instance, input, isStructured) {
    const currentState = instance.toJSON();
    
    return `
      You are: ${this.expertise}
      
      Template Instructions:
      ${JSON.stringify(this.template.instructions)}
      
      Current artifact state:
      ${JSON.stringify(currentState, null, 2)}
      
      Template schema:
      ${JSON.stringify(this.template.schema, null, 2)}
      
      ${isStructured ? 'Structured input' : 'Unstructured input'}:
      ${typeof input === 'string' ? input : JSON.stringify(input, null, 2)}
      
      Task: Extract relevant information from the input and provide updates to the artifact.
      Return ONLY a JSON object with the updates to apply.
      Ensure all updates maintain coherence with existing content.
      Follow the template guidelines and maintain the specified tone and style.
    `;
  }
  
  async generateQuestions(instance) {
    const status = instance.getStatus();
    if (status.complete) return [];
    
    const prompt = `
      You are: ${this.expertise}
      
      Current artifact state:
      ${JSON.stringify(instance.toJSON(), null, 2)}
      
      Missing fields: ${status.missing.join(', ')}
      
      Generate ${this.config.maxQuestions || 5} natural questions to gather the missing information.
      Be conversational and specific.
      Return as a JSON array of strings.
    `;
    
    const response = await this.artifactor.complete(prompt, { temperature: 0.8 });
    
    try {
      return JSON.parse(response.content);
    } catch {
      return status.suggestions;
    }
  }
  
  async verifyCoherence(instance, field, value) {
    const prompt = `
      You are: ${this.expertise}
      
      Current artifact:
      ${JSON.stringify(instance.toJSON(), null, 2)}
      
      User is trying to set field "${field}" to:
      ${JSON.stringify(value)}
      
      Task:
      1. Check if this change maintains coherence with the rest of the artifact
      2. If needed, provide an improved version that better fits the context
      3. Return JSON: { coherent: boolean, improved?: any, reason?: string }
    `;
    
    const response = await this.artifactor.complete(prompt, { temperature: 0.5 });
    
    try {
      return JSON.parse(response.content);
    } catch {
      return { coherent: true };
    }
  }
  
  async enhance(instance) {
    const quality = this.evaluateQuality(instance);
    if (quality.score > 0.9) return [];
    
    const prompt = `
      You are: ${this.expertise}
      
      Current artifact:
      ${JSON.stringify(instance.toJSON(), null, 2)}
      
      Quality criteria:
      Desirable: ${JSON.stringify(this.template.quality?.desirable)}
      Undesirable: ${JSON.stringify(this.template.quality?.undesirable)}
      
      Current quality issues:
      ${JSON.stringify(quality.issues)}
      
      Task: Suggest specific improvements to increase quality.
      Return JSON array of { field: string, improvement: any, reason: string }
    `;
    
    const response = await this.artifactor.complete(prompt, { temperature: 0.6 });
    
    try {
      return JSON.parse(response.content);
    } catch {
      return [];
    }
  }
  
  evaluateQuality(instance) {
    const data = instance.toJSON();
    let totalScore = 0;
    let totalWeight = 0;
    const issues = [];
    const details = { desirable: [], undesirable: [] };
    
    // Check desirable characteristics
    if (this.template.quality?.desirable) {
      for (const characteristic of this.template.quality.desirable) {
        const score = characteristic.check(data);
        const normalizedScore = typeof score === 'boolean' ? (score ? 1 : 0) : score;
        
        totalScore += normalizedScore * characteristic.weight;
        totalWeight += characteristic.weight;
        
        details.desirable.push({
          name: characteristic.name,
          score: normalizedScore
        });
        
        if (normalizedScore < 0.5) {
          issues.push(`Low score for ${characteristic.name}`);
        }
      }
    }
    
    // Check undesirable characteristics
    if (this.template.quality?.undesirable) {
      for (const characteristic of this.template.quality.undesirable) {
        const detected = characteristic.check(data);
        const isDetected = typeof detected === 'boolean' ? detected : detected > 0.5;
        
        if (isDetected) {
          totalScore -= characteristic.weight;
          totalWeight += characteristic.weight;
          issues.push(`Detected: ${characteristic.name}`);
        }
        
        details.undesirable.push({
          name: characteristic.name,
          detected: isDetected
        });
      }
    }
    
    const finalScore = totalWeight > 0 ? Math.max(0, totalScore / totalWeight) : 0.5;
    
    return {
      score: finalScore,
      issues,
      details
    };
  }
}

class ArtifactInstance extends EventEmitter {
  constructor(agent, initialData = {}) {
    super();
    this.agent = agent;
    this.data = { ...initialData };
    this.subscriptions = new Map();
    this.version = 1;
    this.history = [{ version: 1, data: { ...initialData }, timestamp: Date.now() }];
    this.contributions = [];
  }
  
  async update(input) {
    this.emit('update:before', { input, type: typeof input === 'object' ? 'structured' : 'unstructured' });
    
    const previousData = { ...this.data };
    const updates = await this.agent.processInput(this, input);
    
    // Apply updates
    this.applyUpdates(updates);
    
    // Emit change events
    const changes = this.getChanges(previousData, this.data);
    if (Object.keys(changes).length > 0) {
      this.emit('update:after', { changes, previous: previousData });
      
      for (const [field, value] of Object.entries(changes)) {
        this.emit('field:change', { 
          field, 
          oldValue: previousData[field], 
          newValue: value,
          aiRefined: true 
        });
      }
    }
    
    // Check completion
    const status = this.getStatus();
    if (status.complete) {
      this.emit('complete', { status });
    }
    
    // Auto-improve if configured
    if (this.agent.config.autoImprove) {
      await this.enhance();
    }
    
    // Generate questions if in interview mode
    if (this.agent.config.interviewMode && !status.complete) {
      const questions = await this.getQuestions();
      if (questions.length > 0) {
        this.emit('questions:generated', { questions, context: 'update' });
      }
    }
    
    // Save version
    this.saveVersion();
    
    return this;
  }
  
  async set(field, value) {
    // Verify coherence with AI
    const verification = await this.agent.verifyCoherence(this, field, value);
    
    const previousValue = this.getFieldValue(field);
    const finalValue = verification.improved || value;
    
    // Set the value
    this.setFieldValue(field, finalValue);
    
    // Emit event
    this.emit('field:change', {
      field,
      oldValue: previousValue,
      newValue: finalValue,
      aiRefined: !!verification.improved
    });
    
    // Check if this triggers subscriptions
    this.notifySubscribers(field);
    
    // Save version
    this.saveVersion();
    
    return this;
  }
  
  get(path) {
    if (!path) return this.data;
    
    return path.split('.').reduce((obj, key) => obj?.[key], this.data);
  }
  
  subscribe(sourceArtifact, options = {}) {
    const subscription = {
      source: sourceArtifact,
      fields: options.fields || [],
      transformer: options.transformer || (data => data),
      autoUpdate: options.autoUpdate !== false,
      debounce: options.debounce || 0
    };
    
    this.subscriptions.set(sourceArtifact, subscription);
    
    // Set up listener on source
    let debounceTimer = null;
    sourceArtifact.on('field:change', ({ field }) => {
      if (!subscription.fields.length || subscription.fields.includes(field)) {
        if (debounceTimer) clearTimeout(debounceTimer);
        
        debounceTimer = setTimeout(async () => {
          if (subscription.autoUpdate) {
            const sourceData = sourceArtifact.toJSON();
            const transformed = subscription.transformer(sourceData);
            
            this.emit('subscription:triggered', { 
              source: sourceArtifact.agent.template.name,
              changes: transformed 
            });
            
            await this.update(transformed);
          }
        }, subscription.debounce);
      }
    });
    
    return this;
  }
  
  async getQuestions() {
    return this.agent.generateQuestions(this);
  }
  
  async enhance() {
    const improvements = await this.agent.enhance(this);
    
    if (improvements.length > 0) {
      for (const improvement of improvements) {
        await this.set(improvement.field, improvement.improvement);
      }
      
      this.emit('quality:improved', { improvements });
    }
    
    return improvements;
  }
  
  async addContribution(contribution) {
    this.contributions.push({
      ...contribution,
      timestamp: Date.now()
    });
    
    // Process the contribution
    await this.update(contribution.input);
    
    return this;
  }
  
  async synthesize() {
    if (this.contributions.length < 2) {
      return { conflicts: [], suggestedResolutions: [] };
    }
    
    const prompt = `
      Analyze these stakeholder contributions and identify any conflicts:
      
      ${JSON.stringify(this.contributions, null, 2)}
      
      Current artifact state:
      ${JSON.stringify(this.data, null, 2)}
      
      Return JSON: {
        conflicts: Array<{
          type: string,
          description: string,
          stakeholders: string[],
          suggestedResolution: string
        }>,
        suggestedResolutions: object (updates to apply)
      }
    `;
    
    const response = await this.agent.artifactor.complete(prompt);
    
    try {
      return JSON.parse(response.content);
    } catch {
      return { conflicts: [], suggestedResolutions: {} };
    }
  }
  
  async resolveConflicts(resolutions) {
    this.applyUpdates(resolutions);
    this.saveVersion();
    return this;
  }
  
  async generateSummary(audience = 'general') {
    const prompt = `
      Generate a ${audience} summary of this artifact:
      
      ${JSON.stringify(this.data, null, 2)}
      
      Target audience: ${audience}
      Keep it concise but comprehensive.
    `;
    
    const response = await this.agent.artifactor.complete(prompt);
    return response.content;
  }
  
  getStatus() {
    const evaluation = this.agent.template.completion.evaluate(this.data);
    const quality = this.agent.evaluateQuality(this);
    
    return {
      ...evaluation,
      quality: quality.score,
      qualityDetails: quality.details
    };
  }
  
  async validate() {
    const validators = this.agent.config.validators || [];
    const results = { valid: true, errors: [], warnings: [] };
    
    for (const validator of validators) {
      const result = await validator.validate(this);
      if (result.valid === false) {
        results.valid = false;
        results.errors.push(...(result.errors || []));
      }
      results.warnings.push(...(result.warnings || []));
    }
    
    if (!results.valid) {
      this.emit('validation:failed', results.errors);
    }
    
    return results;
  }
  
  async enrich() {
    const enrichers = this.agent.config.enrichers || [];
    
    for (const enricher of enrichers) {
      await enricher.enrich(this);
    }
    
    return this;
  }
  
  toJSON() {
    return JSON.parse(JSON.stringify(this.data));
  }
  
  // Helper methods
  applyUpdates(updates) {
    for (const [key, value] of Object.entries(updates)) {
      this.setFieldValue(key, value);
    }
  }
  
  setFieldValue(path, value) {
    const keys = path.split('.');
    const lastKey = keys.pop();
    const target = keys.reduce((obj, key) => {
      if (!obj[key]) obj[key] = {};
      return obj[key];
    }, this.data);
    target[lastKey] = value;
  }
  
  getFieldValue(path) {
    return path.split('.').reduce((obj, key) => obj?.[key], this.data);
  }
  
  getChanges(oldData, newData) {
    const changes = {};
    
    const compare = (old, cur, path = '') => {
      for (const key in cur) {
        const currentPath = path ? `${path}.${key}` : key;
        if (JSON.stringify(old[key]) !== JSON.stringify(cur[key])) {
          changes[currentPath] = cur[key];
        }
      }
    };
    
    compare(oldData, newData);
    return changes;
  }
  
  notifySubscribers(field) {
    // This artifact changed, notify artifacts subscribed to us
    this.emit('field:change', { field });
  }
  
  saveVersion() {
    this.version++;
    this.history.push({
      version: this.version,
      data: JSON.parse(JSON.stringify(this.data)),
      timestamp: Date.now()
    });
    
    // Keep only last 50 versions
    if (this.history.length > 50) {
      this.history.shift();
    }
  }
}

class Template {
  constructor(config) {
    this.id = config.id;
    this.name = config.name;
    this.description = config.description;
    this.schema = config.schema;
    this.instructions = config.instructions;
    this.completion = config.completion;
    this.quality = config.quality;
  }
}

// Helper classes
class Cache {
  constructor(config) {
    this.enabled = config.enabled;
    this.ttl = config.ttl || 3600;
    this.storage = new Map();
  }
  
  generateKey(prompt, options) {
    return `${prompt.substring(0, 50)}_${JSON.stringify(options)}`;
  }
  
  async get(prompt, options) {
    const key = this.generateKey(prompt, options);
    const cached = this.storage.get(key);
    
    if (cached && Date.now() - cached.timestamp < this.ttl * 1000) {
      return cached.data;
    }
    
    return null;
  }
  
  async set(prompt, options, data) {
    const key = this.generateKey(prompt, options);
    this.storage.set(key, {
      data,
      timestamp: Date.now()
    });
  }
}

class RateLimiter {
  constructor(config) {
    this.maxRequests = config?.maxRequestsPerMinute || 60;
    this.requests = [];
  }
  
  async acquire() {
    const now = Date.now();
    const windowStart = now - 60000;
    
    // Remove old requests
    this.requests = this.requests.filter(time => time > windowStart);
    
    if (this.requests.length >= this.maxRequests) {
      const oldestRequest = this.requests[0];
      const waitTime = 60000 - (now - oldestRequest);
      await new Promise(resolve => setTimeout(resolve, waitTime));
      return this.acquire();
    }
    
    this.requests.push(now);
  }
}

// Export everything
export {
  Artifactor,
  ArtifactAgent,
  ArtifactInstance,
  Template,
  Cache,
  RateLimiter
};