/**
 * Schema validation system for Artifactor
 * Provides JSON Schema-inspired validation with TypeScript types
 */

export interface SchemaField {
  type: 'string' | 'text' | 'number' | 'boolean' | 'object' | 'array';
  required?: boolean;
  properties?: Record<string, SchemaField>;
  items?: SchemaField;
  validation?: (value: any) => boolean | string;
}

export interface Schema {
  type: 'object';
  properties: Record<string, SchemaField>;
}

export interface ValidationResult {
  valid: boolean;
  errors: string[];
}

export class SchemaValidator {
  constructor(public readonly schema: Schema) {
    if (schema.type !== 'object') {
      throw new Error('Schema must be of type "object"');
    }
  }

  validate(data: any): ValidationResult {
    const errors: string[] = [];

    // Check if data is an object
    if (data === null || data === undefined || typeof data !== 'object' || Array.isArray(data)) {
      errors.push('Data must be an object');
      return { valid: false, errors };
    }

    // Validate each property in the schema
    for (const [key, field] of Object.entries(this.schema.properties)) {
      this.validateField(data, key, field, errors);
    }

    return {
      valid: errors.length === 0,
      errors
    };
  }

  private validateField(data: any, key: string, field: SchemaField, errors: string[], path: string = ''): void {
    const fieldPath = path ? `${path}.${key}` : key;
    const value = data[key];

    // Check required fields
    if (field.required && (value === null || value === undefined)) {
      errors.push(`${fieldPath} is required`);
      return;
    }

    // Skip validation for optional fields that are not present
    if (value === null || value === undefined) {
      return;
    }

    // Type validation
    if (!this.validateType(value, field.type)) {
      const typeLabel = field.type === 'text' ? 'string' : field.type;
      const article = ['array', 'object'].includes(typeLabel) ? 'an' : 'a';
      errors.push(`${fieldPath} must be ${article} ${typeLabel}`);
      return;
    }

    // Validate array items
    if (field.type === 'array' && field.items) {
      if (Array.isArray(value)) {
        value.forEach((item, index) => {
          if (!this.validateType(item, field.items!.type)) {
            const itemTypeLabel = field.items!.type === 'text' ? 'string' : field.items!.type;
            const article = ['array', 'object'].includes(itemTypeLabel) ? 'an' : 'a';
            errors.push(`${fieldPath}[${index}] must be ${article} ${itemTypeLabel}`);
          }
        });
      }
    }

    // Validate nested object properties
    if (field.type === 'object' && field.properties && typeof value === 'object' && !Array.isArray(value)) {
      for (const [nestedKey, nestedField] of Object.entries(field.properties)) {
        this.validateField(value, nestedKey, nestedField, errors, fieldPath);
      }
    }

    // Custom validation
    if (field.validation) {
      const validationResult = field.validation(value);
      if (validationResult === false) {
        errors.push(`${fieldPath} failed custom validation`);
      } else if (typeof validationResult === 'string') {
        errors.push(validationResult);
      }
    }
  }

  private validateType(value: any, type: SchemaField['type']): boolean {
    switch (type) {
      case 'string':
      case 'text':
        return typeof value === 'string';
      case 'number':
        return typeof value === 'number' && !isNaN(value);
      case 'boolean':
        return typeof value === 'boolean';
      case 'array':
        return Array.isArray(value);
      case 'object':
        return typeof value === 'object' && value !== null && !Array.isArray(value);
      default:
        return false;
    }
  }
}