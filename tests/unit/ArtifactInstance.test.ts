/**
 * Contract Tests for ArtifactInstance Class
 * Phase 3.2 - These tests MUST fail initially (TDD approach)
 * T007: ArtifactInstance contract compliance tests
 */

import { ArtifactInstance } from '../../src/core/ArtifactInstance';
import type {
  IArtifactInstance,
  ITemplate,
  EventListener,
  SubscriptionOptions
} from '../../src/types';

describe('ArtifactInstance Class Contract Tests', () => {
  let mockTemplate: ITemplate;
  let initialData: any;

  beforeEach(() => {
    mockTemplate = {
      schema: {
        type: 'object',
        properties: {
          title: { type: 'string', required: true },
          content: { type: 'text' },
          metadata: {
            type: 'object',
            properties: {
              author: { type: 'string' },
              tags: { type: 'array', items: { type: 'string' } }
            }
          }
        }
      },
      instructions: {
        role: 'Document editor',
        guidelines: ['Maintain coherent content', 'Follow schema requirements']
      },
      completion: {
        evaluate: (instance: any) => ({
          complete: !!instance.title && !!instance.content,
          percentage: instance.title && instance.content ? 100 : 50,
          missing: [
            ...(instance.title ? [] : ['title']),
            ...(instance.content ? [] : ['content'])
          ],
          suggestions: [
            ...(instance.title ? [] : ['Add title']),
            ...(instance.content ? [] : ['Add content'])
          ]
        })
      },
      validate: jest.fn().mockReturnValue({ valid: true, errors: [] })
    };

    initialData = {
      title: 'Sample Document',
      content: 'This is sample content for testing',
      metadata: {
        author: 'Test Author',
        tags: ['test', 'sample']
      }
    };
  });

  describe('Constructor Contract', () => {
    it('should create instance with template and data', () => {
      expect(() => {
        new ArtifactInstance(mockTemplate, initialData);
      }).not.toThrow();
    });

    it('should create instance with template only', () => {
      expect(() => {
        new ArtifactInstance(mockTemplate);
      }).not.toThrow();
    });

    it('should require valid template', () => {
      expect(() => {
        new ArtifactInstance(null as any, initialData);
      }).toThrow();

      expect(() => {
        new ArtifactInstance(undefined as any, initialData);
      }).toThrow();
    });

    it('should validate initial data against template schema', () => {
      const invalidData = {
        title: 123, // Should be string
        content: 'Valid content'
      };

      expect(() => {
        new ArtifactInstance(mockTemplate, invalidData);
      }).toThrow();
    });
  });

  describe('IArtifactInstance Interface Compliance', () => {
    let instance: IArtifactInstance;

    beforeEach(() => {
      instance = new ArtifactInstance(mockTemplate, initialData);
    });

    it('should expose readonly id property', () => {
      expect(typeof instance.id).toBe('string');
      expect(instance.id).toBeTruthy();
      
      // Verify readonly nature
      expect(() => {
        (instance as any).id = 'new-id';
      }).toThrow();
    });

    it('should expose readonly data property', () => {
      expect(instance.data).toBeDefined();
      expect(instance.data.title).toBe('Sample Document');
      
      // Verify readonly nature
      expect(() => {
        (instance as any).data = {};
      }).toThrow();
    });

    it('should expose readonly version property', () => {
      expect(typeof instance.version).toBe('number');
      expect(instance.version).toBeGreaterThanOrEqual(1);
      
      // Verify readonly nature
      expect(() => {
        (instance as any).version = 999;
      }).toThrow();
    });

    it('should expose readonly history property', () => {
      expect(Array.isArray(instance.history)).toBe(true);
      expect(instance.history.length).toBeGreaterThanOrEqual(1);
      
      // Verify readonly nature
      expect(() => {
        (instance as any).history = [];
      }).toThrow();
    });

    it('should expose readonly status property', () => {
      expect(instance.status).toBeDefined();
      expect(typeof instance.status.complete).toBe('boolean');
      expect(typeof instance.status.percentage).toBe('number');
      expect(Array.isArray(instance.status.missing)).toBe(true);
      expect(Array.isArray(instance.status.suggestions)).toBe(true);
      
      // Verify readonly nature
      expect(() => {
        (instance as any).status = {};
      }).toThrow();
    });
  });

  describe('Core Methods Contract', () => {
    let instance: IArtifactInstance;

    beforeEach(() => {
      instance = new ArtifactInstance(mockTemplate, initialData);
    });

    describe('update method', () => {
      it('should implement update method', () => {
        expect(typeof instance.update).toBe('function');
      });

      it('should process unstructured text input', async () => {
        const textInput = 'Update the title to "New Title" and add more content about testing.';
        
        await expect(instance.update(textInput)).resolves.not.toThrow();
      });

      it('should increment version after update', async () => {
        const originalVersion = instance.version;
        await instance.update('Make some changes');
        
        expect(instance.version).toBeGreaterThan(originalVersion);
      });

      it('should add version entry to history', async () => {
        const originalHistoryLength = instance.history.length;
        await instance.update('Update content');
        
        expect(instance.history.length).toBe(originalHistoryLength + 1);
        
        const latestEntry = instance.history[instance.history.length - 1];
        expect(latestEntry).toBeDefined();
        expect(latestEntry!.changeType).toBe('ai_update');
        expect(latestEntry!.metadata?.prompt).toBeDefined();
      });

      it('should handle empty or invalid input gracefully', async () => {
        await expect(instance.update('')).rejects.toThrow();
        await expect(instance.update(null as any)).rejects.toThrow();
        await expect(instance.update(undefined as any)).rejects.toThrow();
      });
    });

    describe('set method', () => {
      it('should implement set method', () => {
        expect(typeof instance.set).toBe('function');
      });

      it('should set field values by path', async () => {
        await instance.set('title', 'New Title');
        expect(instance.get('title')).toBe('New Title');
      });

      it('should set nested field values', async () => {
        await instance.set('metadata.author', 'New Author');
        expect(instance.get('metadata.author')).toBe('New Author');
      });

      it('should perform AI coherence checking', async () => {
        // Setting conflicting information should trigger coherence check
        await instance.set('title', 'Technical Documentation');
        await instance.set('content', 'This is a recipe for chocolate cake');
        
        // AI should detect and potentially resolve the coherence issue
        expect(instance.get('title')).toBeDefined();
        expect(instance.get('content')).toBeDefined();
      });

      it('should validate new values against schema', async () => {
        await expect(instance.set('title', 123)).rejects.toThrow();
        await expect(instance.set('metadata.tags', 'not-an-array')).rejects.toThrow();
      });

      it('should increment version after set operation', async () => {
        const originalVersion = instance.version;
        await instance.set('title', 'Updated Title');
        
        expect(instance.version).toBeGreaterThan(originalVersion);
      });
    });

    describe('get method', () => {
      it('should implement get method', () => {
        expect(typeof instance.get).toBe('function');
      });

      it('should return entire data when no path provided', () => {
        const data = instance.get();
        expect(data.title).toBe('Sample Document');
        expect(data.content).toBe('This is sample content for testing');
      });

      it('should return field value by path', () => {
        expect(instance.get('title')).toBe('Sample Document');
        expect(instance.get('content')).toBe('This is sample content for testing');
      });

      it('should return nested field values', () => {
        expect(instance.get('metadata.author')).toBe('Test Author');
        expect(instance.get('metadata.tags')).toEqual(['test', 'sample']);
      });

      it('should handle non-existent paths gracefully', () => {
        expect(instance.get('nonexistent')).toBeUndefined();
        expect(instance.get('metadata.nonexistent')).toBeUndefined();
      });

      it('should handle invalid path formats', () => {
        expect(instance.get('')).toBe(instance.data);
        expect(instance.get(null as any)).toBe(instance.data);
      });
    });

    describe('getQuestions method', () => {
      it('should implement getQuestions method', () => {
        expect(typeof instance.getQuestions).toBe('function');
      });

      it('should generate AI questions about missing or unclear content', async () => {
        const questions = await instance.getQuestions();
        
        expect(Array.isArray(questions)).toBe(true);
        expect(questions.every(q => typeof q === 'string')).toBe(true);
      });

      it('should provide relevant questions for incomplete data', async () => {
        const incompleteInstance = new ArtifactInstance(mockTemplate, { title: 'Title Only' });
        const questions = await incompleteInstance.getQuestions();
        
        expect(questions.length).toBeGreaterThan(0);
        expect(questions.some(q => q.toLowerCase().includes('content'))).toBe(true);
      });

      it('should handle complete data appropriately', async () => {
        const questions = await instance.getQuestions();
        
        // May return empty array for complete data or suggest improvements
        expect(Array.isArray(questions)).toBe(true);
      });
    });

    describe('getStatus method', () => {
      it('should implement getStatus method', () => {
        expect(typeof instance.getStatus).toBe('function');
      });

      it('should return current completion status', () => {
        const status = instance.getStatus();
        
        expect(typeof status.complete).toBe('boolean');
        expect(typeof status.percentage).toBe('number');
        expect(typeof status.quality).toBe('number');
        expect(Array.isArray(status.missing)).toBe(true);
        expect(Array.isArray(status.suggestions)).toBe(true);
      });

      it('should reflect completion criteria from template', () => {
        const status = instance.getStatus();
        
        // Based on our mock template completion criteria
        expect(status.complete).toBe(true); // Has both title and content
        expect(status.percentage).toBe(100);
        expect(status.missing).toEqual([]);
      });

      it('should update status after changes', async () => {
        await instance.set('content', '');
        const status = instance.getStatus();
        
        expect(status.complete).toBe(false);
        expect(status.missing).toContain('content');
      });
    });
  });

  describe('Subscription Methods Contract', () => {
    let instance1: IArtifactInstance;
    let instance2: IArtifactInstance;

    beforeEach(() => {
      instance1 = new ArtifactInstance(mockTemplate, initialData);
      instance2 = new ArtifactInstance(mockTemplate, { title: 'Target Document' });
    });

    describe('subscribe method', () => {
      it('should implement subscribe method', () => {
        expect(typeof instance1.subscribe).toBe('function');
      });

      it('should establish subscription to target instance', () => {
        expect(() => {
          instance1.subscribe(instance2);
        }).not.toThrow();
      });

      it('should accept subscription options', () => {
        const options: SubscriptionOptions = {
          fields: ['title', 'content'],
          autoUpdate: true,
          filter: (source, target) => source.title !== target.title
        };

        expect(() => {
          instance1.subscribe(instance2, options);
        }).not.toThrow();
      });

      it('should handle field-specific subscriptions', () => {
        const options: SubscriptionOptions = {
          fields: ['title']
        };

        instance1.subscribe(instance2, options);
        
        // Should only react to title changes in target
        expect(() => {
          instance2.set('title', 'New Title');
        }).not.toThrow();
      });

      it('should support custom filter functions', () => {
        const customFilter = jest.fn().mockReturnValue(true);
        const options: SubscriptionOptions = {
          filter: customFilter
        };

        instance1.subscribe(instance2, options);
        expect(customFilter).toBeDefined();
      });
    });

    describe('unsubscribe method', () => {
      it('should implement unsubscribe method', () => {
        expect(typeof instance1.unsubscribe).toBe('function');
      });

      it('should remove subscription to target instance', () => {
        instance1.subscribe(instance2);
        
        expect(() => {
          instance1.unsubscribe(instance2);
        }).not.toThrow();
      });

      it('should handle unsubscribing non-existent subscriptions', () => {
        expect(() => {
          instance1.unsubscribe(instance2);
        }).not.toThrow();
      });

      it('should stop reactive updates after unsubscribe', async () => {
        instance1.subscribe(instance2);
        instance1.unsubscribe(instance2);
        
        const originalData = instance1.get();
        await instance2.set('title', 'Changed Title');
        
        // instance1 should not have been affected
        expect(instance1.get()).toEqual(originalData);
      });
    });
  });

  describe('Version Management Contract', () => {
    let instance: IArtifactInstance;

    beforeEach(() => {
      instance = new ArtifactInstance(mockTemplate, initialData);
    });

    describe('markRevision method', () => {
      it('should implement markRevision method', () => {
        expect(typeof instance.markRevision).toBe('function');
      });

      it('should create revision marker without label', () => {
        const originalVersion = instance.version;
        instance.markRevision();
        
        expect(instance.version).toBeGreaterThan(originalVersion);
      });

      it('should create revision marker with label', () => {
        instance.markRevision('Important milestone');
        
        const latestEntry = instance.history[instance.history.length - 1];
        expect(latestEntry).toBeDefined();
        expect(latestEntry!.metadata?.label).toBe('Important milestone');
      });

      it('should add revision entry to history', () => {
        const originalHistoryLength = instance.history.length;
        instance.markRevision('Test revision');
        
        expect(instance.history.length).toBe(originalHistoryLength + 1);
      });
    });

    describe('rollback method', () => {
      it('should implement rollback method', () => {
        expect(typeof instance.rollback).toBe('function');
      });

      it('should rollback to specific version', async () => {
        const originalData = instance.get();
        await instance.set('title', 'Modified Title');
        
        const modifiedVersion = instance.version;
        instance.rollback(1); // Rollback to initial version
        
        expect(instance.get('title')).toBe(originalData.title);
        expect(instance.version).toBeGreaterThan(modifiedVersion); // Rollback creates new version
      });

      it('should handle invalid version numbers', () => {
        expect(() => {
          instance.rollback(-1);
        }).toThrow();

        expect(() => {
          instance.rollback(999);
        }).toThrow();
      });

      it('should add rollback entry to history', () => {
        const originalHistoryLength = instance.history.length;
        instance.rollback(1);
        
        expect(instance.history.length).toBe(originalHistoryLength + 1);
        
        const latestEntry = instance.history[instance.history.length - 1];
        expect(latestEntry).toBeDefined();
        expect(latestEntry!.changeType).toBe('rollback');
      });
    });

    describe('getHistory method', () => {
      it('should implement getHistory method', () => {
        expect(typeof instance.getHistory).toBe('function');
      });

      it('should return complete version history', () => {
        const history = instance.getHistory();
        
        expect(Array.isArray(history)).toBe(true);
        expect(history.length).toBeGreaterThanOrEqual(1);
        
        // Verify structure of history entries
        history.forEach(entry => {
          expect(typeof entry.version).toBe('number');
          expect(typeof entry.timestamp).toBe('number');
          expect(entry.data).toBeDefined();
          expect(['manual_edit', 'ai_update', 'subscription_update', 'initial'].includes(entry.changeType)).toBe(true);
        });
      });

      it('should return history in chronological order', async () => {
        await instance.set('title', 'Update 1');
        await instance.set('title', 'Update 2');
        
        const history = instance.getHistory();
        
        for (let i = 1; i < history.length; i++) {
          expect(history[i]).toBeDefined();
          expect(history[i - 1]).toBeDefined();
          expect(history[i]!.timestamp).toBeGreaterThanOrEqual(history[i - 1]!.timestamp);
          expect(history[i]!.version).toBeGreaterThan(history[i - 1]!.version);
        }
      });

      it('should include metadata for different change types', async () => {
        await instance.update('AI update with prompt');
        instance.markRevision('Manual revision');
        
        const history = instance.getHistory();
        
        const aiUpdate = history.find(e => e.changeType === 'ai_update');
        const manualRevision = history.find(e => e.changeType === 'manual_edit');
        
        expect(aiUpdate?.metadata?.prompt).toBeDefined();
        expect(manualRevision?.metadata?.label).toBe('Manual revision');
      });
    });
  });

  describe('Event System Contract', () => {
    let instance: IArtifactInstance;
    let mockListener: EventListener;

    beforeEach(() => {
      instance = new ArtifactInstance(mockTemplate, initialData);
      mockListener = jest.fn();
    });

    it('should implement event system methods', () => {
      expect(typeof instance.on).toBe('function');
      expect(typeof instance.off).toBe('function');
    });

    it('should register event listeners', () => {
      expect(() => {
        instance.on('data-changed', mockListener);
      }).not.toThrow();
    });

    it('should remove event listeners', () => {
      instance.on('data-changed', mockListener);
      expect(() => {
        instance.off('data-changed', mockListener);
      }).not.toThrow();
    });

    it('should emit events on data changes', async () => {
      const changeListener: EventListener = jest.fn();
      instance.on('data-changed', changeListener);
      
      await instance.set('title', 'Changed Title');
      
      expect(changeListener).toHaveBeenCalled();
    });

    it('should emit events on updates', async () => {
      const updateListener: EventListener = jest.fn();
      instance.on('updated', updateListener);
      
      await instance.update('Make some changes');
      
      expect(updateListener).toHaveBeenCalled();
    });

    it('should emit events on version changes', () => {
      const versionListener: EventListener = jest.fn();
      instance.on('version-changed', versionListener);
      
      instance.markRevision('Test');
      
      expect(versionListener).toHaveBeenCalled();
    });
  });

  describe('Error Handling Contract', () => {
    let instance: IArtifactInstance;

    beforeEach(() => {
      instance = new ArtifactInstance(mockTemplate, initialData);
    });

    it('should handle schema validation errors', async () => {
      await expect(instance.set('title', 123)).rejects.toThrow();
      await expect(instance.set('metadata.tags', 'not-array')).rejects.toThrow();
    });

    it('should handle circular reference in data', () => {
      const circularData: any = { title: 'Test' };
      circularData.circular = circularData;

      expect(() => {
        new ArtifactInstance(mockTemplate, circularData);
      }).toThrow();
    });

    it('should handle malformed path strings', () => {
      expect(() => instance.get('..invalid..path')).not.toThrow();
      expect(() => instance.get('[')).not.toThrow(); // Should handle gracefully
    });

    it('should handle LLM communication errors', async () => {
      // Mock LLM failure - test that errors are handled properly

      await expect(
        instance.update('This should trigger LLM communication')
      ).rejects.toThrow();
    });
  });

  describe('Circular Dependency Detection Contract', () => {
    let instance1: IArtifactInstance;
    let instance2: IArtifactInstance;
    let instance3: IArtifactInstance;

    beforeEach(() => {
      instance1 = new ArtifactInstance(mockTemplate, { title: 'Instance 1' });
      instance2 = new ArtifactInstance(mockTemplate, { title: 'Instance 2' });
      instance3 = new ArtifactInstance(mockTemplate, { title: 'Instance 3' });
    });

    it('should detect simple circular dependencies', () => {
      instance1.subscribe(instance2);
      
      expect(() => {
        instance2.subscribe(instance1);
      }).toThrow(/circular.*dependency/i);
    });

    it('should detect complex circular dependencies', () => {
      instance1.subscribe(instance2);
      instance2.subscribe(instance3);
      
      expect(() => {
        instance3.subscribe(instance1);
      }).toThrow(/circular.*dependency/i);
    });

    it('should allow valid subscription chains', () => {
      expect(() => {
        instance1.subscribe(instance2);
        instance2.subscribe(instance3);
      }).not.toThrow();
    });

    it('should handle self-subscription attempts', () => {
      expect(() => {
        instance1.subscribe(instance1);
      }).toThrow(/self.*subscription/i);
    });
  });
});