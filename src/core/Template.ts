/**
 * Template class implementation
 * Wraps template configuration with schema validation capabilities
 */

import { SchemaValidator, type Schema } from '../schema/SchemaValidator';
import type {
  TemplateConfig,
  ITemplate,
  TemplateInstructions,
  CompletionCriteria,
  QualityMetric
} from '../types';

export class Template implements ITemplate {
  private readonly _schema: Schema;
  private readonly _instructions: TemplateInstructions;
  private readonly _completion: CompletionCriteria;
  private readonly validator: SchemaValidator;

  // Use a conditional property to match the interface exactly
  readonly quality?: {
    desirable: QualityMetric[];
    undesirable: QualityMetric[];
  };

  constructor(config: TemplateConfig) {
    // Validate required configuration
    if (!config.schema) {
      throw new Error('Template configuration must include a schema');
    }
    if (!config.instructions) {
      throw new Error('Template configuration must include instructions');
    }
    if (!config.completion) {
      throw new Error('Template configuration must include completion criteria');
    }

    // Validate instructions structure
    if (!config.instructions.role || typeof config.instructions.role !== 'string' || config.instructions.role.trim() === '') {
      throw new Error('Template instructions must have a non-empty role');
    }
    if (!Array.isArray(config.instructions.guidelines) || config.instructions.guidelines === null) {
      throw new Error('Template instructions must have guidelines as an array');
    }

    // Validate completion criteria
    if (!config.completion.evaluate || typeof config.completion.evaluate !== 'function') {
      throw new Error('Template completion criteria must have an evaluate function');
    }

    // Store configuration with readonly protection
    this._schema = Object.freeze({ ...config.schema });
    
    // Handle optional examples property correctly
    const instructions: TemplateInstructions = {
      role: config.instructions.role,
      guidelines: [...config.instructions.guidelines]
    };
    
    if (config.instructions.examples) {
      instructions.examples = [...config.instructions.examples];
    }
    
    this._instructions = instructions;
    this._completion = { ...config.completion };
    
    if (config.quality) {
      // Use Object.defineProperty to set the optional property correctly
      Object.defineProperty(this, 'quality', {
        value: Object.freeze({
          desirable: Object.freeze([...config.quality.desirable]),
          undesirable: Object.freeze([...config.quality.undesirable])
        }),
        writable: false,
        enumerable: true,
        configurable: false
      });
    }

    // Initialize schema validator
    this.validator = new SchemaValidator(this._schema);
  }

  get schema(): Schema {
    return this._schema;
  }

  get instructions(): TemplateInstructions {
    return this._instructions;
  }

  get completion(): CompletionCriteria {
    return this._completion;
  }

  validate(data: any): { valid: boolean; errors: string[] } {
    return this.validator.validate(data);
  }
}