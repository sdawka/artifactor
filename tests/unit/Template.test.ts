/**
 * Contract Tests for Template Class
 * Phase 3.2 - These tests MUST fail initially (TDD approach)
 * T005: Template contract compliance tests
 */

import { Template } from '../../src/core/Template';
import type {
  TemplateConfig,
  ITemplate,
  Schema,
  SchemaField,
  TemplateInstructions,
  CompletionCriteria,
  QualityMetric
} from '../../specs/002-name-artifactor-purpose/contracts/artifactor-api';

describe('Template Class Contract Tests', () => {
  let basicSchema: Schema;
  let basicInstructions: TemplateInstructions;
  let basicCompletion: CompletionCriteria;
  let templateConfig: TemplateConfig;

  beforeEach(() => {
    basicSchema = {
      type: 'object',
      properties: {
        title: {
          type: 'string',
          required: true
        },
        content: {
          type: 'text'
        },
        tags: {
          type: 'array',
          items: {
            type: 'string'
          }
        },
        metadata: {
          type: 'object',
          properties: {
            author: { type: 'string' },
            created: { type: 'string' }
          }
        }
      }
    };

    basicInstructions = {
      role: 'Document assistant',
      guidelines: [
        'Write clear and concise content',
        'Use proper formatting',
        'Include relevant tags'
      ],
      examples: [
        {
          input: 'Create a blog post about TypeScript',
          output: {
            title: 'Getting Started with TypeScript',
            content: 'TypeScript is a strongly typed programming language...',
            tags: ['typescript', 'programming', 'javascript']
          }
        }
      ]
    };

    basicCompletion = {
      evaluate: (instance: any) => ({
        complete: !!instance.title && !!instance.content,
        percentage: instance.title && instance.content ? 100 : 50,
        missing: [
          ...(instance.title ? [] : ['title']),
          ...(instance.content ? [] : ['content'])
        ],
        suggestions: [
          ...(instance.title ? [] : ['Add a descriptive title']),
          ...(instance.content ? [] : ['Add main content'])
        ]
      })
    };

    templateConfig = {
      schema: basicSchema,
      instructions: basicInstructions,
      completion: basicCompletion
    };
  });

  describe('Constructor Contract', () => {
    it('should accept valid template configuration', () => {
      expect(() => {
        new Template(templateConfig);
      }).not.toThrow();
    });

    it('should require schema in configuration', () => {
      const configWithoutSchema = {
        instructions: basicInstructions,
        completion: basicCompletion
      } as TemplateConfig;

      expect(() => {
        new Template(configWithoutSchema);
      }).toThrow();
    });

    it('should require instructions in configuration', () => {
      const configWithoutInstructions = {
        schema: basicSchema,
        completion: basicCompletion
      } as TemplateConfig;

      expect(() => {
        new Template(configWithoutInstructions);
      }).toThrow();
    });

    it('should require completion criteria in configuration', () => {
      const configWithoutCompletion = {
        schema: basicSchema,
        instructions: basicInstructions
      } as TemplateConfig;

      expect(() => {
        new Template(configWithoutCompletion);
      }).toThrow();
    });
  });

  describe('ITemplate Interface Compliance', () => {
    let template: ITemplate;

    beforeEach(() => {
      template = new Template(templateConfig);
    });

    it('should expose readonly schema property', () => {
      expect(template.schema).toBeDefined();
      expect(template.schema.type).toBe('object');
      expect(template.schema.properties).toBeDefined();
      
      // Verify readonly nature
      expect(() => {
        (template as any).schema = {};
      }).toThrow();
    });

    it('should expose readonly instructions property', () => {
      expect(template.instructions).toBeDefined();
      expect(template.instructions.role).toBe('Document assistant');
      expect(Array.isArray(template.instructions.guidelines)).toBe(true);
      
      // Verify readonly nature
      expect(() => {
        (template as any).instructions = {};
      }).toThrow();
    });

    it('should expose readonly completion property', () => {
      expect(template.completion).toBeDefined();
      expect(typeof template.completion.evaluate).toBe('function');
      
      // Verify readonly nature
      expect(() => {
        (template as any).completion = {};
      }).toThrow();
    });

    it('should expose optional readonly quality property', () => {
      const configWithQuality = {
        ...templateConfig,
        quality: {
          desirable: [],
          undesirable: []
        }
      };
      const templateWithQuality = new Template(configWithQuality);
      
      expect(templateWithQuality.quality).toBeDefined();
      expect(Array.isArray(templateWithQuality.quality!.desirable)).toBe(true);
      expect(Array.isArray(templateWithQuality.quality!.undesirable)).toBe(true);
    });

    it('should implement validate method', () => {
      expect(typeof template.validate).toBe('function');
    });
  });

  describe('Schema Validation Contract', () => {
    let template: ITemplate;

    beforeEach(() => {
      template = new Template(templateConfig);
    });

    it('should validate valid data successfully', () => {
      const validData = {
        title: 'Test Document',
        content: 'This is test content',
        tags: ['test', 'document']
      };

      const result = template.validate(validData);
      expect(result.valid).toBe(true);
      expect(result.errors).toEqual([]);
    });

    it('should detect missing required fields', () => {
      const invalidData = {
        content: 'Content without title',
        tags: ['test']
      };

      const result = template.validate(invalidData);
      expect(result.valid).toBe(false);
      expect(result.errors.some(error => /title.*required/i.test(error))).toBe(true);
    });

    it('should validate field types', () => {
      const invalidData = {
        title: 123, // Should be string
        content: 'Valid content'
      };

      const result = template.validate(invalidData);
      expect(result.valid).toBe(false);
      expect(result.errors.some(error => /title.*string/i.test(error))).toBe(true);
    });

    it('should validate array fields', () => {
      const invalidData = {
        title: 'Test',
        content: 'Content',
        tags: 'should-be-array' // Should be array
      };

      const result = template.validate(invalidData);
      expect(result.valid).toBe(false);
      expect(result.errors.some(error => /tags.*array/i.test(error))).toBe(true);
    });

    it('should validate nested object structures', () => {
      const invalidData = {
        title: 'Test',
        content: 'Content',
        metadata: {
          author: 123, // Should be string
          created: 'valid-string'
        }
      };

      const result = template.validate(invalidData);
      expect(result.valid).toBe(false);
      expect(result.errors.some(error => /metadata.*author.*string/i.test(error))).toBe(true);
    });

    it('should handle null and undefined values', () => {
      const nullData = null;
      const undefinedData = undefined;

      expect(template.validate(nullData).valid).toBe(false);
      expect(template.validate(undefinedData).valid).toBe(false);
    });
  });

  describe('Schema Field Definitions Contract', () => {
    it('should support all basic field types', () => {
      const complexSchema: Schema = {
        type: 'object',
        properties: {
          stringField: { type: 'string' },
          textField: { type: 'text' },
          numberField: { type: 'number' },
          booleanField: { type: 'boolean' },
          objectField: { type: 'object', properties: {} },
          arrayField: { type: 'array', items: { type: 'string' } }
        }
      };

      const config = {
        ...templateConfig,
        schema: complexSchema
      };

      expect(() => {
        new Template(config);
      }).not.toThrow();
    });

    it('should support custom validation functions', () => {
      const customValidation: SchemaField = {
        type: 'string',
        validation: (value: any) => {
          if (typeof value !== 'string') return 'Must be string';
          if (value.length < 3) return 'Must be at least 3 characters';
          return true;
        }
      };

      const schemaWithCustomValidation: Schema = {
        type: 'object',
        properties: {
          customField: customValidation
        }
      };

      const config = {
        ...templateConfig,
        schema: schemaWithCustomValidation
      };

      expect(() => {
        new Template(config);
      }).not.toThrow();
    });

    it('should support required field specification', () => {
      const schemaWithRequired: Schema = {
        type: 'object',
        properties: {
          requiredField: { type: 'string', required: true },
          optionalField: { type: 'string', required: false }
        }
      };

      const config = {
        ...templateConfig,
        schema: schemaWithRequired
      };

      const template = new Template(config);
      
      const dataWithoutRequired = { optionalField: 'value' };
      const result = template.validate(dataWithoutRequired);
      expect(result.valid).toBe(false);
    });
  });

  describe('Quality Metrics Contract', () => {
    let qualityMetrics: QualityMetric[];
    let templateWithQuality: ITemplate;

    beforeEach(() => {
      qualityMetrics = [
        {
          name: 'Length Check',
          weight: 0.3,
          check: (content: any) => content.title && content.title.length > 5
        },
        {
          name: 'Tag Count',
          weight: 0.2,
          check: (content: any) => content.tags && content.tags.length >= 2
        }
      ];

      const configWithQuality = {
        ...templateConfig,
        quality: {
          desirable: qualityMetrics,
          undesirable: [
            {
              name: 'Too Short',
              weight: 0.5,
              check: (content: any) => content.content && content.content.length < 10
            }
          ]
        }
      };

      templateWithQuality = new Template(configWithQuality);
    });

    it('should store quality metrics correctly', () => {
      expect(templateWithQuality.quality).toBeDefined();
      expect(templateWithQuality.quality!.desirable).toHaveLength(2);
      expect(templateWithQuality.quality!.undesirable).toHaveLength(1);
    });

    it('should support numeric quality checks', () => {
      const numericMetric: QualityMetric = {
        name: 'Word Count',
        weight: 0.4,
        check: (content: any) => {
          if (!content.content) return 0;
          return content.content.split(' ').length;
        }
      };

      expect(typeof numericMetric.check).toBe('function');
      expect(typeof numericMetric.check({ content: 'one two three' })).toBe('number');
    });

    it('should support boolean quality checks', () => {
      const booleanMetric: QualityMetric = {
        name: 'Has Title',
        weight: 1.0,
        check: (content: any) => !!content.title
      };

      expect(typeof booleanMetric.check).toBe('function');
      expect(typeof booleanMetric.check({ title: 'test' })).toBe('boolean');
    });
  });

  describe('Completion Criteria Contract', () => {
    let template: ITemplate;

    beforeEach(() => {
      template = new Template(templateConfig);
    });

    it('should evaluate completion status', () => {
      const completeData = {
        title: 'Complete Document',
        content: 'This document has all required fields'
      };

      const result = template.completion.evaluate(completeData);
      expect(result.complete).toBe(true);
      expect(result.percentage).toBe(100);
      expect(result.missing).toEqual([]);
      expect(result.suggestions).toEqual([]);
    });

    it('should identify missing fields', () => {
      const incompleteData = {
        title: 'Incomplete Document'
        // Missing content
      };

      const result = template.completion.evaluate(incompleteData);
      expect(result.complete).toBe(false);
      expect(result.percentage).toBe(50);
      expect(result.missing).toContain('content');
      expect(result.suggestions).toContain('Add main content');
    });

    it('should provide helpful suggestions', () => {
      const emptyData = {};

      const result = template.completion.evaluate(emptyData);
      expect(result.complete).toBe(false);
      expect(result.percentage).toBe(50);
      expect(result.missing).toEqual(['title', 'content']);
      expect(result.suggestions).toEqual(['Add a descriptive title', 'Add main content']);
    });
  });

  describe('Error Handling Contract', () => {
    it('should handle malformed schema gracefully', () => {
      const malformedConfig = {
        ...templateConfig,
        schema: {
          type: 'invalid-type'
        } as any
      };

      expect(() => {
        new Template(malformedConfig);
      }).toThrow();
    });

    it('should handle invalid instructions gracefully', () => {
      const invalidConfig = {
        ...templateConfig,
        instructions: {
          role: '',
          guidelines: null
        } as any
      };

      expect(() => {
        new Template(invalidConfig);
      }).toThrow();
    });

    it('should handle missing completion evaluator', () => {
      const invalidConfig = {
        ...templateConfig,
        completion: {} as any
      };

      expect(() => {
        new Template(invalidConfig);
      }).toThrow();
    });
  });
});