/**
 * T011: Events Lifecycle Integration Test
 * 
 * Tests the complete event system for artifact lifecycle:
 * - Artifact lifecycle events (create, update, complete)
 * - AI processing events (processing, response, error)
 * - Event listener registration and cleanup
 * - Event propagation through subscription chains
 */

import { Artifactor } from '../../src/core/Artifactor';
import { Template } from '../../src/core/Template';
import { Agent } from '../../src/core/Agent';
import { ArtifactInstance } from '../../src/core/ArtifactInstance';
import { EventSystem } from '../../src/events/EventSystem';

// Event type definitions expected in the system
interface ArtifactEvents {
  'artifact:created': {
    artifactId: string;
    templateName: string;
    timestamp: Date;
    data: any;
  };
  'artifact:updated': {
    artifactId: string;
    version: number;
    changes: any;
    timestamp: Date;
    previousData: any;
    newData: any;
  };
  'artifact:completed': {
    artifactId: string;
    qualityScore: number;
    timestamp: Date;
  };
  'ai:processing:start': {
    artifactId: string;
    operation: 'generate' | 'improve' | 'assess';
    prompt: string;
    timestamp: Date;
  };
  'ai:processing:complete': {
    artifactId: string;
    operation: 'generate' | 'improve' | 'assess';
    response: any;
    processingTimeMs: number;
    timestamp: Date;
  };
  'ai:processing:error': {
    artifactId: string;
    operation: 'generate' | 'improve' | 'assess';
    error: Error;
    timestamp: Date;
  };
  'subscription:triggered': {
    sourceArtifactId: string;
    targetArtifactId: string;
    transformerName?: string;
    timestamp: Date;
  };
}

describe('T011: Event System Integration', () => {
  let mockLLMClient: jest.Mock;
  let artifactor: Artifactor;
  let template: Template;
  let eventSystem: EventSystem<ArtifactEvents>;
  let eventListeners: jest.Mock[];

  beforeEach(() => {
    // Mock OpenAI-compatible client
    mockLLMClient = jest.fn().mockImplementation(() => ({
      chat: {
        completions: {
          create: jest.fn()
        }
      }
    }));

    artifactor = new Artifactor({
      client: mockLLMClient(),
      model: 'gpt-4'
    });

    // Create a simple template for testing
    template = new Template({
      name: 'test-document',
      schema: {
        type: 'object',
        properties: {
          title: { type: 'string' },
          content: { type: 'string' },
          metadata: {
            type: 'object',
            properties: {
              author: { type: 'string' },
              createdAt: { type: 'string' }
            }
          }
        },
        required: ['title', 'content']
      },
      aiInstructions: 'Create a test document based on user input.'
    });

    eventSystem = new EventSystem<ArtifactEvents>();
    eventListeners = [];
  });

  afterEach(() => {
    // Clean up event listeners
    eventListeners.forEach(listener => eventSystem.removeAllListeners());
    eventListeners = [];
  });

  it('should emit artifact lifecycle events during creation', async () => {
    const createdEvents: ArtifactEvents['artifact:created'][] = [];
    const processingStartEvents: ArtifactEvents['ai:processing:start'][] = [];
    const processingCompleteEvents: ArtifactEvents['ai:processing:complete'][] = [];

    // Register event listeners
    const createdListener = jest.fn((event) => createdEvents.push(event));
    const processingStartListener = jest.fn((event) => processingStartEvents.push(event));
    const processingCompleteListener = jest.fn((event) => processingCompleteEvents.push(event));

    eventSystem.on('artifact:created', createdListener);
    eventSystem.on('ai:processing:start', processingStartListener);
    eventSystem.on('ai:processing:complete', processingCompleteListener);

    eventListeners.push(createdListener, processingStartListener, processingCompleteListener);

    // Set up LLM mock response
    const mockResponse = {
      title: 'Test Document',
      content: 'This is a test document created by AI.',
      metadata: {
        author: 'AI Assistant',
        createdAt: '2024-01-01T00:00:00Z'
      }
    };

    mockLLMClient().chat.completions.create
      .mockResolvedValueOnce({
        choices: [{
          message: {
            content: JSON.stringify(mockResponse)
          }
        }]
      });

    // Create artifact - should trigger events
    const agent = artifactor.createAgent(template);
    const artifact = await agent.generateArtifact('Create a test document about AI');

    // Verify artifact:created event was emitted
    expect(createdListener).toHaveBeenCalledTimes(1);
    expect(createdEvents[0]).toMatchObject({
      artifactId: expect.any(String),
      templateName: 'test-document',
      timestamp: expect.any(Date),
      data: mockResponse
    });

    // Verify AI processing events were emitted
    expect(processingStartListener).toHaveBeenCalledTimes(1);
    expect(processingStartEvents[0]).toMatchObject({
      artifactId: expect.any(String),
      operation: 'generate',
      prompt: 'Create a test document about AI',
      timestamp: expect.any(Date)
    });

    expect(processingCompleteListener).toHaveBeenCalledTimes(1);
    expect(processingCompleteEvents[0]).toMatchObject({
      artifactId: expect.any(String),
      operation: 'generate',
      response: mockResponse,
      processingTimeMs: expect.any(Number),
      timestamp: expect.any(Date)
    });

    // Verify processing time is reasonable
    expect(processingCompleteEvents[0].processingTimeMs).toBeGreaterThan(0);
    expect(processingCompleteEvents[0].processingTimeMs).toBeLessThan(10000);
  });

  it('should emit update events when artifacts are modified', async () => {
    const updatedEvents: ArtifactEvents['artifact:updated'][] = [];
    const processingEvents: ArtifactEvents['ai:processing:complete'][] = [];

    const updatedListener = jest.fn((event) => updatedEvents.push(event));
    const processingListener = jest.fn((event) => processingEvents.push(event));

    eventSystem.on('artifact:updated', updatedListener);
    eventSystem.on('ai:processing:complete', processingListener);

    eventListeners.push(updatedListener, processingListener);

    // Create initial artifact
    const initialData = {
      title: 'Original Title',
      content: 'Original content',
      metadata: { author: 'AI', createdAt: '2024-01-01T00:00:00Z' }
    };

    mockLLMClient().chat.completions.create
      .mockResolvedValueOnce({
        choices: [{
          message: {
            content: JSON.stringify(initialData)
          }
        }]
      });

    const agent = artifactor.createAgent(template);
    const artifact = await agent.generateArtifact('Create initial document');

    // Clear previous calls
    updatedListener.mockClear();
    processingListener.mockClear();

    // Update the artifact
    const updatedData = {
      ...initialData,
      title: 'Updated Title',
      content: 'Updated content with more details',
      metadata: { ...initialData.metadata, updatedAt: '2024-01-02T00:00:00Z' }
    };

    mockLLMClient().chat.completions.create
      .mockResolvedValueOnce({
        choices: [{
          message: {
            content: JSON.stringify(updatedData)
          }
        }]
      });

    await artifact.improve('Please update the title and add more content');

    // Verify artifact:updated event
    expect(updatedListener).toHaveBeenCalledTimes(1);
    expect(updatedEvents[0]).toMatchObject({
      artifactId: expect.any(String),
      version: 2,
      timestamp: expect.any(Date),
      previousData: initialData,
      newData: updatedData
    });

    expect(updatedEvents[0].changes).toBeDefined();
    expect(updatedEvents[0].changes.title).toEqual({
      from: 'Original Title',
      to: 'Updated Title'
    });

    // Verify processing event for the update
    expect(processingListener).toHaveBeenCalledTimes(1);
    expect(processingEvents[0]).toMatchObject({
      operation: 'improve',
      response: updatedData
    });
  });

  it('should emit completion events when quality thresholds are met', async () => {
    const completedEvents: ArtifactEvents['artifact:completed'][] = [];
    const completedListener = jest.fn((event) => completedEvents.push(event));

    eventSystem.on('artifact:completed', completedListener);
    eventListeners.push(completedListener);

    // Create template with quality checks
    const qualityTemplate = new Template({
      name: 'quality-document',
      schema: template.schema,
      aiInstructions: template.aiInstructions,
      qualityChecks: [
        'Has meaningful title',
        'Content is substantial',
        'Includes metadata'
      ],
      completionThreshold: 90
    });

    const agent = artifactor.createAgent(qualityTemplate);

    // Mock artifact generation
    const documentData = {
      title: 'High Quality Document',
      content: 'This is a substantial document with meaningful content that demonstrates quality.',
      metadata: {
        author: 'Expert Writer',
        createdAt: '2024-01-01T00:00:00Z'
      }
    };

    mockLLMClient().chat.completions.create
      .mockResolvedValueOnce({
        choices: [{
          message: {
            content: JSON.stringify(documentData)
          }
        }]
      });

    const artifact = await agent.generateArtifact('Create a high-quality document');

    // Mock quality assessment that meets threshold
    mockLLMClient().chat.completions.create
      .mockResolvedValueOnce({
        choices: [{
          message: {
            content: JSON.stringify({
              score: 95,
              feedback: {
                'Has meaningful title': { passed: true, note: 'Clear and descriptive' },
                'Content is substantial': { passed: true, note: 'Rich and detailed content' },
                'Includes metadata': { passed: true, note: 'Complete metadata provided' }
              },
              suggestions: []
            })
          }
        }]
      });

    const qualityResult = await artifact.assessQuality();

    // Verify completion event was emitted
    expect(completedListener).toHaveBeenCalledTimes(1);
    expect(completedEvents[0]).toMatchObject({
      artifactId: expect.any(String),
      qualityScore: 95,
      timestamp: expect.any(Date)
    });

    expect(qualityResult.score).toBe(95);
  });

  it('should handle AI processing errors gracefully', async () => {
    const errorEvents: ArtifactEvents['ai:processing:error'][] = [];
    const errorListener = jest.fn((event) => errorEvents.push(event));

    eventSystem.on('ai:processing:error', errorListener);
    eventListeners.push(errorListener);

    const agent = artifactor.createAgent(template);

    // Mock LLM error
    const llmError = new Error('API rate limit exceeded');
    mockLLMClient().chat.completions.create
      .mockRejectedValueOnce(llmError);

    // Attempt to create artifact - should trigger error event
    await expect(
      agent.generateArtifact('Create a document')
    ).rejects.toThrow('API rate limit exceeded');

    // Verify error event was emitted
    expect(errorListener).toHaveBeenCalledTimes(1);
    expect(errorEvents[0]).toMatchObject({
      artifactId: expect.any(String),
      operation: 'generate',
      error: llmError,
      timestamp: expect.any(Date)
    });
  });

  it('should emit subscription events in multi-artifact workflows', async () => {
    const subscriptionEvents: ArtifactEvents['subscription:triggered'][] = [];
    const subscriptionListener = jest.fn((event) => subscriptionEvents.push(event));

    eventSystem.on('subscription:triggered', subscriptionListener);
    eventListeners.push(subscriptionListener);

    // Create source and target artifacts
    const agent1 = artifactor.createAgent(template);
    const agent2 = artifactor.createAgent(template);

    // Create source artifact
    const sourceData = {
      title: 'Source Document',
      content: 'Original source content',
      metadata: { author: 'Source Author', createdAt: '2024-01-01T00:00:00Z' }
    };

    mockLLMClient().chat.completions.create
      .mockResolvedValueOnce({
        choices: [{
          message: {
            content: JSON.stringify(sourceData)
          }
        }]
      });

    const sourceArtifact = await agent1.generateArtifact('Create source document');

    // Create target artifact
    const targetData = {
      title: 'Target Document',
      content: 'Target content based on source',
      metadata: { author: 'Target Author', createdAt: '2024-01-01T00:00:00Z' }
    };

    mockLLMClient().chat.completions.create
      .mockResolvedValueOnce({
        choices: [{
          message: {
            content: JSON.stringify(targetData)
          }
        }]
      });

    const targetArtifact = await agent2.generateArtifact('Create target document');

    // Set up subscription
    const transformer = (sourceData: any) => ({
      title: `Derived: ${sourceData.title}`,
      content: `Based on: ${sourceData.content}`
    });

    targetArtifact.subscribeTo(sourceArtifact, {
      transformer,
      name: 'source-to-target-transformer'
    });

    // Clear previous subscription events from setup
    subscriptionListener.mockClear();

    // Update source - should trigger subscription event
    const updatedSourceData = {
      ...sourceData,
      title: 'Updated Source Document',
      content: 'Updated source content with changes'
    };

    mockLLMClient().chat.completions.create
      .mockResolvedValueOnce({
        choices: [{
          message: {
            content: JSON.stringify(updatedSourceData)
          }
        }]
      })
      .mockResolvedValueOnce({
        choices: [{
          message: {
            content: JSON.stringify({
              ...targetData,
              title: 'Derived: Updated Source Document',
              content: 'Based on: Updated source content with changes'
            })
          }
        }]
      });

    await sourceArtifact.improve('Update the document');

    // Verify subscription event was emitted
    expect(subscriptionListener).toHaveBeenCalledTimes(1);
    expect(subscriptionEvents[0]).toMatchObject({
      sourceArtifactId: expect.any(String),
      targetArtifactId: expect.any(String),
      transformerName: 'source-to-target-transformer',
      timestamp: expect.any(Date)
    });
  });

  it('should support event listener cleanup and memory management', async () => {
    const testListener1 = jest.fn();
    const testListener2 = jest.fn();
    const testListener3 = jest.fn();

    // Register multiple listeners
    eventSystem.on('artifact:created', testListener1);
    eventSystem.on('artifact:created', testListener2);
    eventSystem.on('artifact:updated', testListener3);

    // Verify listeners are registered
    expect(eventSystem.getListenerCount('artifact:created')).toBe(2);
    expect(eventSystem.getListenerCount('artifact:updated')).toBe(1);

    // Remove specific listener
    eventSystem.off('artifact:created', testListener1);
    expect(eventSystem.getListenerCount('artifact:created')).toBe(1);

    // Remove all listeners for specific event
    eventSystem.removeAllListeners('artifact:created');
    expect(eventSystem.getListenerCount('artifact:created')).toBe(0);
    expect(eventSystem.getListenerCount('artifact:updated')).toBe(1);

    // Remove all listeners
    eventSystem.removeAllListeners();
    expect(eventSystem.getListenerCount('artifact:updated')).toBe(0);
  });

  it('should handle event propagation in complex subscription chains', async () => {
    const allEvents: any[] = [];
    const eventLogger = jest.fn((eventName, event) => {
      allEvents.push({ eventName, ...event });
    });

    // Register logger for all event types
    eventSystem.on('artifact:created', (event) => eventLogger('artifact:created', event));
    eventSystem.on('artifact:updated', (event) => eventLogger('artifact:updated', event));
    eventSystem.on('subscription:triggered', (event) => eventLogger('subscription:triggered', event));

    // Create chain: A → B → C
    const agentA = artifactor.createAgent(template);
    const agentB = artifactor.createAgent(template);
    const agentC = artifactor.createAgent(template);

    // Mock responses for all three artifacts
    mockLLMClient().chat.completions.create
      .mockResolvedValueOnce({
        choices: [{ message: { content: JSON.stringify({ title: 'A', content: 'Content A' }) }}]
      })
      .mockResolvedValueOnce({
        choices: [{ message: { content: JSON.stringify({ title: 'B', content: 'Content B' }) }}]
      })
      .mockResolvedValueOnce({
        choices: [{ message: { content: JSON.stringify({ title: 'C', content: 'Content C' }) }}]
      });

    const artifactA = await agentA.generateArtifact('Create A');
    const artifactB = await agentB.generateArtifact('Create B');
    const artifactC = await agentC.generateArtifact('Create C');

    // Set up subscription chain
    artifactB.subscribeTo(artifactA, {
      transformer: (data: any) => ({ title: `B-${data.title}`, content: data.content })
    });
    artifactC.subscribeTo(artifactB, {
      transformer: (data: any) => ({ title: `C-${data.title}`, content: data.content })
    });

    // Clear events from setup
    allEvents.length = 0;
    eventLogger.mockClear();

    // Update A - should trigger cascading updates
    mockLLMClient().chat.completions.create
      .mockResolvedValueOnce({
        choices: [{ message: { content: JSON.stringify({ title: 'A-Updated', content: 'Updated A' }) }}]
      })
      .mockResolvedValueOnce({
        choices: [{ message: { content: JSON.stringify({ title: 'B-A-Updated', content: 'Updated A' }) }}]
      })
      .mockResolvedValueOnce({
        choices: [{ message: { content: JSON.stringify({ title: 'C-B-A-Updated', content: 'Updated A' }) }}]
      });

    await artifactA.improve('Update A');

    // Verify event cascade: A update → B subscription → B update → C subscription → C update
    const eventTypes = allEvents.map(e => e.eventName);
    expect(eventTypes).toContain('artifact:updated'); // A updated
    expect(eventTypes).toContain('subscription:triggered'); // A → B
    expect(eventTypes).toContain('subscription:triggered'); // B → C

    // Verify we have both subscription events
    const subscriptionEvents = allEvents.filter(e => e.eventName === 'subscription:triggered');
    expect(subscriptionEvents).toHaveLength(2);
  });
});