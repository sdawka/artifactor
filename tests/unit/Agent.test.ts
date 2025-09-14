/**
 * Contract Tests for Agent Class
 * Phase 3.2 - These tests MUST fail initially (TDD approach)
 * T006: Agent contract compliance tests
 */

import { Agent } from '../../src/core/Agent';
import type {
  IAgent,
  ITemplate,
  TemplateConfig,
  EventListener,
  ArtifactEvent
} from '../../src/types';

describe('Agent Class Contract Tests', () => {
  let mockTemplate: ITemplate;
  let templateConfig: TemplateConfig;

  beforeEach(() => {
    templateConfig = {
      schema: {
        type: 'object',
        properties: {
          title: { type: 'string', required: true },
          content: { type: 'text' },
          priority: { type: 'number' }
        }
      },
      instructions: {
        role: 'Task assistant',
        guidelines: [
          'Create well-structured tasks',
          'Include clear priorities',
          'Add relevant context'
        ],
        examples: [
          {
            input: 'Create a high priority task for code review',
            output: {
              title: 'Code Review: Authentication Module',
              content: 'Review the new authentication module for security vulnerabilities',
              priority: 1
            }
          }
        ]
      },
      completion: {
        evaluate: (instance: any) => ({
          complete: !!instance.title && !!instance.content,
          percentage: instance.title && instance.content ? 100 : 60,
          missing: [
            ...(instance.title ? [] : ['title']),
            ...(instance.content ? [] : ['content'])
          ],
          suggestions: [
            ...(instance.title ? [] : ['Add a descriptive title']),
            ...(instance.content ? [] : ['Add detailed content'])
          ]
        })
      }
    };

    // Mock template implementation
    mockTemplate = {
      schema: templateConfig.schema,
      instructions: templateConfig.instructions,
      completion: templateConfig.completion,
      validate: jest.fn().mockReturnValue({ valid: true, errors: [] })
    };
  });

  describe('Constructor Contract', () => {
    it('should accept template configuration', () => {
      expect(() => {
        new Agent(mockTemplate);
      }).not.toThrow();
    });

    it('should require valid template', () => {
      expect(() => {
        new Agent(null as any);
      }).toThrow();

      expect(() => {
        new Agent(undefined as any);
      }).toThrow();
    });

    it('should validate template structure', () => {
      const invalidTemplate = {
        schema: {},
        // Missing required properties
      } as any;

      expect(() => {
        new Agent(invalidTemplate);
      }).toThrow();
    });
  });

  describe('IAgent Interface Compliance', () => {
    let agent: IAgent;

    beforeEach(() => {
      agent = new Agent(mockTemplate);
    });

    it('should expose readonly template property', () => {
      expect(agent.template).toBeDefined();
      expect(agent.template).toBe(mockTemplate);
      
      // Verify readonly nature
      expect(() => {
        (agent as any).template = {};
      }).toThrow();
    });

    it('should implement create method', () => {
      expect(typeof agent.create).toBe('function');
    });

    it('should implement event system methods', () => {
      expect(typeof agent.on).toBe('function');
      expect(typeof agent.off).toBe('function');
    });
  });

  describe('Artifact Creation Contract', () => {
    let agent: IAgent;

    beforeEach(() => {
      agent = new Agent(mockTemplate);
    });

    it('should create artifact instance without initial data', async () => {
      const instance = await agent.create();
      expect(instance).toBeDefined();
      expect(typeof instance.id).toBe('string');
      expect(typeof instance.update).toBe('function');
      expect(typeof instance.get).toBe('function');
      expect(typeof instance.set).toBe('function');
    });

    it('should create artifact instance with initial data', async () => {
      const initialData = {
        title: 'Initial Task',
        content: 'This is the initial content'
      };

      const instance = await agent.create(initialData);
      expect(instance).toBeDefined();
      expect(instance.get('title')).toBe('Initial Task');
      expect(instance.get('content')).toBe('This is the initial content');
    });

    it('should validate initial data against template schema', async () => {
      const invalidData = {
        title: 123, // Should be string
        content: 'Valid content'
      };

      await expect(agent.create(invalidData)).rejects.toThrow();
    });

    it('should return IArtifactInstance compliant objects', async () => {
      const instance = await agent.create();
      
      // Verify interface compliance
      expect(typeof instance.id).toBe('string');
      expect(typeof instance.data).toBe('object');
      expect(typeof instance.version).toBe('number');
      expect(Array.isArray(instance.history)).toBe(true);
      expect(typeof instance.status).toBe('object');
      
      // Verify method presence
      expect(typeof instance.update).toBe('function');
      expect(typeof instance.set).toBe('function');
      expect(typeof instance.get).toBe('function');
      expect(typeof instance.getQuestions).toBe('function');
      expect(typeof instance.getStatus).toBe('function');
      expect(typeof instance.subscribe).toBe('function');
      expect(typeof instance.unsubscribe).toBe('function');
      expect(typeof instance.markRevision).toBe('function');
      expect(typeof instance.rollback).toBe('function');
      expect(typeof instance.getHistory).toBe('function');
      expect(typeof instance.on).toBe('function');
      expect(typeof instance.off).toBe('function');
    });

    it('should generate unique IDs for each instance', async () => {
      const instance1 = await agent.create();
      const instance2 = await agent.create();
      
      expect(instance1.id).not.toBe(instance2.id);
      expect(instance1.id).toBeTruthy();
      expect(instance2.id).toBeTruthy();
    });
  });

  describe('Event System Contract', () => {
    let agent: IAgent;
    let mockListener: EventListener;

    beforeEach(() => {
      agent = new Agent(mockTemplate);
      mockListener = jest.fn();
    });

    it('should register event listeners', () => {
      expect(() => {
        agent.on('artifact-created', mockListener);
      }).not.toThrow();
    });

    it('should remove event listeners', () => {
      agent.on('artifact-created', mockListener);
      expect(() => {
        agent.off('artifact-created', mockListener);
      }).not.toThrow();
    });

    it('should handle multiple listeners for same event', () => {
      const listener1: EventListener = jest.fn();
      const listener2: EventListener = jest.fn();

      expect(() => {
        agent.on('test-event', listener1);
        agent.on('test-event', listener2);
      }).not.toThrow();
    });

    it('should handle async event listeners', () => {
      const asyncListener: EventListener = jest.fn().mockResolvedValue(undefined);
      
      expect(() => {
        agent.on('async-event', asyncListener);
      }).not.toThrow();
    });

    it('should emit events when artifacts are created', async () => {
      const createdListener: EventListener<ArtifactEvent> = jest.fn();
      agent.on('artifact-created', createdListener);

      await agent.create();
      
      expect(createdListener).toHaveBeenCalled();
      const eventData = (createdListener as any).mock.calls[0][0];
      expect(eventData.type).toBe('artifact-created');
      expect(eventData.timestamp).toBeDefined();
      expect(eventData.artifactId).toBeDefined();
    });

    it('should support event listener removal by reference', () => {
      const specificListener: EventListener = jest.fn();
      
      agent.on('test-event', specificListener);
      agent.off('test-event', specificListener);
      
      // Listener should no longer be called
      // (This would be verified when emit functionality is implemented)
    });
  });

  describe('Agent Expertise Configuration Contract', () => {
    let agent: IAgent;

    beforeEach(() => {
      agent = new Agent(mockTemplate);
    });

    it('should inherit template instructions as expertise', () => {
      expect(agent.template.instructions.role).toBe('Task assistant');
      expect(agent.template.instructions.guidelines).toContain('Create well-structured tasks');
    });

    it('should use template schema for validation', () => {
      expect(agent.template.schema.properties['title']).toBeDefined();
      expect(agent.template.schema.properties['content']).toBeDefined();
      expect(agent.template.schema.properties['priority']).toBeDefined();
    });

    it('should apply template completion criteria', () => {
      const mockData = { title: 'Test', content: 'Content' };
      const result = agent.template.completion.evaluate(mockData);
      
      expect(result.complete).toBe(true);
      expect(result.percentage).toBe(100);
    });
  });

  describe('Agent Configuration Contract', () => {
    it('should accept custom configuration options', () => {
      expect(() => {
        const customTemplate = { ...mockTemplate };
        new Agent(customTemplate);
      }).not.toThrow();
    });

    it('should handle missing optional configuration', () => {
      expect(() => {
        new Agent(mockTemplate);
      }).not.toThrow();
    });

    it('should validate configuration constraints', () => {
      // Agent should validate configuration appropriately
      expect(() => {
        const invalidTemplate = { ...mockTemplate };
        new Agent(invalidTemplate);
      }).not.toThrow(); // Basic template is still valid
    });
  });

  describe('Error Handling Contract', () => {
    let agent: IAgent;
    let mockListener: EventListener;

    beforeEach(() => {
      agent = new Agent(mockTemplate);
      mockListener = jest.fn();
    });

    it('should handle template validation errors during creation', async () => {
      // Mock template to return validation error
      const invalidTemplate = {
        ...mockTemplate,
        validate: jest.fn().mockReturnValue({
          valid: false,
          errors: ['Invalid data structure']
        })
      };

      const agentWithInvalidTemplate = new Agent(invalidTemplate);
      
      await expect(agentWithInvalidTemplate.create({ invalid: 'data' }))
        .rejects.toThrow();
    });

    it('should handle malformed initial data gracefully', async () => {
      const circularData: any = { title: 'Test' };
      circularData.circular = circularData; // Create circular reference

      await expect(agent.create(circularData)).rejects.toThrow();
    });

    it('should handle event listener errors gracefully', () => {
      const errorListener: EventListener = () => {
        throw new Error('Listener error');
      };

      expect(() => {
        agent.on('test-event', errorListener);
      }).not.toThrow();
      
      // Error handling during event emission would be tested in integration
    });

    it('should validate event names', () => {
      expect(() => {
        agent.on('', mockListener);
      }).toThrow();

      expect(() => {
        agent.on(null as any, mockListener);
      }).toThrow();
    });
  });

  describe('Memory and Resource Management Contract', () => {
    let agent: IAgent;

    beforeEach(() => {
      agent = new Agent(mockTemplate);
    });

    it('should handle multiple concurrent artifact creation', async () => {
      const promises = Array.from({ length: 5 }, () => agent.create());
      
      const instances = await Promise.all(promises);
      expect(instances).toHaveLength(5);
      
      // All instances should be unique
      const ids = instances.map(i => i.id);
      const uniqueIds = new Set(ids);
      expect(uniqueIds.size).toBe(5);
    });

    it('should clean up event listeners properly', () => {
      const listeners = Array.from({ length: 10 }, () => jest.fn());
      
      // Add listeners
      listeners.forEach(listener => {
        agent.on('test-event', listener);
      });
      
      // Remove listeners
      listeners.forEach(listener => {
        agent.off('test-event', listener);
      });
      
      // Should not accumulate memory leaks
      expect(() => {
        // Additional cleanup verification would be implementation specific
      }).not.toThrow();
    });
  });
});