import { SchemaValidator } from '../../../src/schema/SchemaValidator';
import type { Schema } from '../../../src/schema/SchemaValidator';

describe('SchemaValidator', () => {
  describe('constructor', () => {
    it('should create validator with valid schema', () => {
      const schema: Schema = {
        type: 'object',
        properties: {
          name: { type: 'string', required: true },
          age: { type: 'number' }
        }
      };

      const validator = new SchemaValidator(schema);
      expect(validator.schema).toEqual(schema);
    });

    it('should throw error for invalid schema type', () => {
      const invalidSchema = {
        type: 'invalid',
        properties: {}
      } as any;

      expect(() => new SchemaValidator(invalidSchema)).toThrow('Schema must be of type "object"');
    });
  });

  describe('validate', () => {
    let validator: SchemaValidator;

    beforeEach(() => {
      const schema: Schema = {
        type: 'object',
        properties: {
          name: { type: 'string', required: true },
          age: { type: 'number' },
          email: { type: 'string' },
          active: { type: 'boolean' },
          bio: { type: 'text' },
          tags: { type: 'array', items: { type: 'string' } },
          profile: {
            type: 'object',
            properties: {
              website: { type: 'string' },
              social: { type: 'object', properties: {} }
            }
          }
        }
      };
      validator = new SchemaValidator(schema);
    });

    describe('required field validation', () => {
      it('should pass validation when all required fields are present', () => {
        const data = { name: 'John Doe', age: 30 };
        const result = validator.validate(data);

        expect(result.valid).toBe(true);
        expect(result.errors).toEqual([]);
      });

      it('should fail validation when required fields are missing', () => {
        const data = { age: 30 };
        const result = validator.validate(data);

        expect(result.valid).toBe(false);
        expect(result.errors).toContain('name is required');
      });

      it('should fail validation when required field is null or undefined', () => {
        const data = { name: null, age: 30 };
        const result = validator.validate(data);

        expect(result.valid).toBe(false);
        expect(result.errors).toContain('name is required');
      });
    });

    describe('type validation', () => {
      it('should validate string fields correctly', () => {
        const validData = { name: 'John', email: 'john@example.com' };
        expect(validator.validate(validData).valid).toBe(true);

        const invalidData = { name: 123 };
        const result = validator.validate(invalidData);
        expect(result.valid).toBe(false);
        expect(result.errors).toContain('name must be a string');
      });

      it('should validate number fields correctly', () => {
        const validData = { name: 'John', age: 30 };
        expect(validator.validate(validData).valid).toBe(true);

        const invalidData = { name: 'John', age: '30' };
        const result = validator.validate(invalidData);
        expect(result.valid).toBe(false);
        expect(result.errors).toContain('age must be a number');
      });

      it('should validate boolean fields correctly', () => {
        const validData = { name: 'John', active: true };
        expect(validator.validate(validData).valid).toBe(true);

        const invalidData = { name: 'John', active: 'true' };
        const result = validator.validate(invalidData);
        expect(result.valid).toBe(false);
        expect(result.errors).toContain('active must be a boolean');
      });

      it('should validate text fields as strings', () => {
        const validData = { name: 'John', bio: 'A long biography text...' };
        expect(validator.validate(validData).valid).toBe(true);

        const invalidData = { name: 'John', bio: 123 };
        const result = validator.validate(invalidData);
        expect(result.valid).toBe(false);
        expect(result.errors).toContain('bio must be a string');
      });

      it('should validate array fields correctly', () => {
        const validData = { name: 'John', tags: ['developer', 'typescript'] };
        expect(validator.validate(validData).valid).toBe(true);

        const invalidData = { name: 'John', tags: 'not-an-array' };
        const result = validator.validate(invalidData);
        expect(result.valid).toBe(false);
        expect(result.errors).toContain('tags must be an array');
      });

      it('should validate array item types', () => {
        const validData = { name: 'John', tags: ['developer', 'typescript'] };
        expect(validator.validate(validData).valid).toBe(true);

        const invalidData = { name: 'John', tags: ['developer', 123] };
        const result = validator.validate(invalidData);
        expect(result.valid).toBe(false);
        expect(result.errors).toContain('tags[1] must be a string');
      });

      it('should validate object fields correctly', () => {
        const validData = { 
          name: 'John', 
          profile: { website: 'https://example.com' } 
        };
        expect(validator.validate(validData).valid).toBe(true);

        const invalidData = { name: 'John', profile: 'not-an-object' };
        const result = validator.validate(invalidData);
        expect(result.valid).toBe(false);
        expect(result.errors).toContain('profile must be an object');
      });
    });

    describe('nested object validation', () => {
      it('should validate nested object properties', () => {
        const validData = { 
          name: 'John', 
          profile: { 
            website: 'https://example.com',
            social: {}
          } 
        };
        expect(validator.validate(validData).valid).toBe(true);

        const invalidData = { 
          name: 'John', 
          profile: { website: 123 } 
        };
        const result = validator.validate(invalidData);
        expect(result.valid).toBe(false);
        expect(result.errors).toContain('profile.website must be a string');
      });
    });

    describe('custom validation functions', () => {
      it('should run custom validation when provided', () => {
        const schemaWithValidation: Schema = {
          type: 'object',
          properties: {
            email: { 
              type: 'string', 
              required: true,
              validation: (value: string) => value.includes('@') || 'Email must contain @ symbol'
            }
          }
        };

        const validator = new SchemaValidator(schemaWithValidation);

        const validData = { email: 'test@example.com' };
        expect(validator.validate(validData).valid).toBe(true);

        const invalidData = { email: 'invalid-email' };
        const result = validator.validate(invalidData);
        expect(result.valid).toBe(false);
        expect(result.errors).toContain('Email must contain @ symbol');
      });

      it('should handle custom validation returning boolean', () => {
        const schemaWithValidation: Schema = {
          type: 'object',
          properties: {
            age: { 
              type: 'number', 
              validation: (value: number) => value >= 0
            }
          }
        };

        const validator = new SchemaValidator(schemaWithValidation);

        const validData = { age: 25 };
        expect(validator.validate(validData).valid).toBe(true);

        const invalidData = { age: -5 };
        const result = validator.validate(invalidData);
        expect(result.valid).toBe(false);
        expect(result.errors).toContain('age failed custom validation');
      });
    });

    describe('edge cases', () => {
      it('should handle null data gracefully', () => {
        const result = validator.validate(null);
        expect(result.valid).toBe(false);
        expect(result.errors).toContain('Data must be an object');
      });

      it('should handle undefined data gracefully', () => {
        const result = validator.validate(undefined);
        expect(result.valid).toBe(false);
        expect(result.errors).toContain('Data must be an object');
      });

      it('should handle empty object', () => {
        const result = validator.validate({});
        expect(result.valid).toBe(false);
        expect(result.errors).toContain('name is required');
      });

      it('should allow optional fields to be missing', () => {
        const data = { name: 'John' };
        const result = validator.validate(data);
        expect(result.valid).toBe(true);
        expect(result.errors).toEqual([]);
      });
    });
  });
});