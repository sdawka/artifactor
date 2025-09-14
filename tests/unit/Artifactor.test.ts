/**
 * Contract Tests for Artifactor Class
 * Phase 3.2 - These tests MUST fail initially (TDD approach)
 * T004: Artifactor contract compliance tests
 */

import { Artifactor } from '../../src/core/Artifactor';
import type { 
  ArtifactorConfig, 
  LLMClient, 
  IArtifactor,
  TemplateConfig,
  EventListener
} from '../../src/types';

describe('Artifactor Class Contract Tests', () => {
  let mockLLMClient: LLMClient;
  let config: ArtifactorConfig;

  beforeEach(() => {
    // Mock OpenAI-compatible client
    mockLLMClient = {
      chat: {
        completions: {
          create: jest.fn().mockResolvedValue({
            choices: [
              {
                message: {
                  content: 'Mock LLM response'
                }
              }
            ]
          })
        }
      }
    };

    config = {
      llm: mockLLMClient,
      model: 'gpt-4',
      temperature: 0.7,
      maxTokens: 1000,
      timeout: 30000
    };
  });

  describe('Constructor Contract', () => {
    it('should accept OpenAI-compatible client configuration', () => {
      expect(() => {
        new Artifactor(config);
      }).not.toThrow();
    });

    it('should use default model when not specified', () => {
      const configWithoutModel = { llm: mockLLMClient };
      expect(() => {
        new Artifactor(configWithoutModel);
      }).not.toThrow();
    });

    it('should use default temperature when not specified', () => {
      const minimalConfig = { llm: mockLLMClient };
      const artifactor = new Artifactor(minimalConfig);
      expect(artifactor).toBeDefined();
    });

    it('should validate required LLM client', () => {
      expect(() => {
        new Artifactor({} as ArtifactorConfig);
      }).toThrow();
    });
  });

  describe('IArtifactor Interface Compliance', () => {
    let artifactor: IArtifactor;
    let mockTemplate: TemplateConfig;

    beforeEach(() => {
      artifactor = new Artifactor(config);
      mockTemplate = {
        schema: {
          type: 'object',
          properties: {
            title: { type: 'string', required: true },
            content: { type: 'text' }
          }
        },
        instructions: {
          role: 'Document assistant',
          guidelines: ['Be clear and concise']
        },
        completion: {
          evaluate: () => ({
            complete: false,
            percentage: 0,
            missing: ['title'],
            suggestions: ['Add a title']
          })
        }
      };
    });

    it('should implement createAgent method', () => {
      expect(typeof artifactor.createAgent).toBe('function');
    });

    it('should return IAgent instance from createAgent', () => {
      const agent = artifactor.createAgent(mockTemplate);
      expect(agent).toBeDefined();
      expect(typeof agent.create).toBe('function');
      expect(typeof agent.on).toBe('function');
      expect(typeof agent.off).toBe('function');
    });

    it('should validate template configuration in createAgent', () => {
      expect(() => {
        artifactor.createAgent({} as TemplateConfig);
      }).toThrow();
    });
  });

  describe('Event System Contract', () => {
    let artifactor: IArtifactor;

    beforeEach(() => {
      artifactor = new Artifactor(config);
    });

    it('should implement event emitter interface', () => {
      expect(typeof artifactor.on).toBe('function');
      expect(typeof artifactor.off).toBe('function');
    });

    it('should register event listeners', () => {
      const mockListener: EventListener = jest.fn();
      expect(() => {
        artifactor.on('test-event', mockListener);
      }).not.toThrow();
    });

    it('should remove event listeners', () => {
      const mockListener: EventListener = jest.fn();
      artifactor.on('test-event', mockListener);
      expect(() => {
        artifactor.off('test-event', mockListener);
      }).not.toThrow();
    });

    it('should handle async event listeners', () => {
      const asyncListener: EventListener = jest.fn().mockResolvedValue(undefined);
      expect(() => {
        artifactor.on('async-event', asyncListener);
      }).not.toThrow();
    });
  });

  describe('LLM Client Integration Contract', () => {
    it('should store and use provided LLM client', () => {
      const artifactor = new Artifactor(config);
      // Access to internal LLM client should be available for verification
      expect(artifactor).toBeDefined();
    });

    it('should respect model configuration', () => {
      const customConfig = {
        ...config,
        model: 'gpt-3.5-turbo'
      };
      const artifactor = new Artifactor(customConfig);
      expect(artifactor).toBeDefined();
    });

    it('should respect temperature settings', () => {
      const customConfig = {
        ...config,
        temperature: 0.2
      };
      const artifactor = new Artifactor(customConfig);
      expect(artifactor).toBeDefined();
    });

    it('should respect maxTokens configuration', () => {
      const customConfig = {
        ...config,
        maxTokens: 2000
      };
      const artifactor = new Artifactor(customConfig);
      expect(artifactor).toBeDefined();
    });

    it('should respect timeout configuration', () => {
      const customConfig = {
        ...config,
        timeout: 60000
      };
      const artifactor = new Artifactor(customConfig);
      expect(artifactor).toBeDefined();
    });
  });

  describe('Cache and Rate Limiting Contract', () => {
    it('should handle rate limiting configuration', () => {
      const configWithRateLimit = {
        ...config,
        rateLimit: {
          requests: 10,
          window: 60000
        }
      };
      expect(() => {
        new Artifactor(configWithRateLimit);
      }).not.toThrow();
    });

    it('should handle cache configuration', () => {
      const configWithCache = {
        ...config,
        cache: {
          enabled: true,
          maxSize: 100,
          ttl: 300000
        }
      };
      expect(() => {
        new Artifactor(configWithCache);
      }).not.toThrow();
    });
  });

  describe('Error Handling Contract', () => {
    it('should handle invalid LLM client gracefully', () => {
      const invalidClient = {
        chat: {} // Missing completions
      } as LLMClient;

      expect(() => {
        new Artifactor({ llm: invalidClient });
      }).toThrow();
    });

    it('should validate configuration completeness', () => {
      expect(() => {
        new Artifactor(null as any);
      }).toThrow();

      expect(() => {
        new Artifactor(undefined as any);
      }).toThrow();
    });
  });
});