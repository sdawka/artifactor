/**
 * TypeScript interfaces for Template and relationship entities
 * Based on data-model.md specification for Artifactor UI System
 */

/**
 * JSON Schema type (simplified for TypeScript)
 */
export interface JSONSchema {
  type?: string
  properties?: Record<string, JSONSchema>
  required?: string[]
  items?: JSONSchema
  additionalProperties?: boolean | JSONSchema
  [key: string]: any
}

/**
 * Template categories for UI organization
 */
export type TemplateCategory = 
  | 'document' 
  | 'code' 
  | 'data' 
  | 'communication' 
  | 'analysis' 
  | 'creative' 
  | 'custom'

/**
 * UI Template interface extending Artifactor.Template with UI-specific properties
 */
export interface UITemplate {
  /** Unique template identifier */
  id: string
  
  /** Display name */
  name: string
  
  /** Template description */
  description: string
  
  /** JSON Schema for artifact validation */
  schema: JSONSchema
  
  /** AI instructions for agent behavior */
  instructions: string
  
  /** Quality criteria for AI evaluation */
  qualityCriteria: string[]
  
  /** Category for UI organization */
  category: TemplateCategory
  
  /** Icon identifier for UI display */
  icon: string
  
  /** Whether this is a custom user-created template */
  isCustom: boolean
  
  /** Reference to underlying Artifactor library template */
  artifactorTemplate: any // Will be typed when Artifactor library is available
}

/**
 * Template creation parameters
 */
export interface CreateTemplateParams {
  name: string
  description: string
  schema: JSONSchema
  instructions: string
  qualityCriteria?: string[]
  category?: TemplateCategory
  icon?: string
}

/**
 * Template update parameters
 */
export interface UpdateTemplateParams {
  name?: string
  description?: string
  schema?: JSONSchema
  instructions?: string
  qualityCriteria?: string[]
  category?: TemplateCategory
  icon?: string
}

/**
 * Built-in template definitions
 */
export interface BuiltinTemplate {
  id: string
  name: string
  description: string
  category: TemplateCategory
  icon: string
  schema: JSONSchema
  instructions: string
  qualityCriteria: string[]
}

/**
 * Validation utilities for template data
 */
export class TemplateValidator {
  /**
   * Validates template name
   */
  static validateName(name: string): boolean {
    return name.length > 0 && name.length <= 100
  }
  
  /**
   * Validates template description
   */
  static validateDescription(description: string): boolean {
    return description.length > 0 && description.length <= 500
  }
  
  /**
   * Validates JSON Schema (basic validation)
   */
  static validateSchema(schema: JSONSchema): boolean {
    try {
      // Basic schema validation - check required properties
      if (typeof schema !== 'object' || schema === null) {
        return false
      }
      
      // Must have either type or properties
      return schema.type !== undefined || schema.properties !== undefined
    } catch {
      return false
    }
  }
  
  /**
   * Validates template instructions
   */
  static validateInstructions(instructions: string): boolean {
    return instructions.length > 0 && instructions.length <= 2000
  }
  
  /**
   * Validates complete template object
   */
  static validateTemplate(template: Partial<UITemplate>): string[] {
    const errors: string[] = []
    
    if (!template.id) {
      errors.push('Template ID is required')
    }
    
    if (!template.name || !this.validateName(template.name)) {
      errors.push('Template name must be 1-100 characters')
    }
    
    if (!template.description || !this.validateDescription(template.description)) {
      errors.push('Template description must be 1-500 characters')
    }
    
    if (!template.schema || !this.validateSchema(template.schema)) {
      errors.push('Template schema must be valid JSON Schema')
    }
    
    if (!template.instructions || !this.validateInstructions(template.instructions)) {
      errors.push('Template instructions must be 1-2000 characters')
    }
    
    if (template.category && !this.isValidCategory(template.category)) {
      errors.push('Template category is invalid')
    }
    
    return errors
  }
  
  /**
   * Checks if category is valid
   */
  static isValidCategory(category: string): category is TemplateCategory {
    const validCategories: TemplateCategory[] = [
      'document', 'code', 'data', 'communication', 'analysis', 'creative', 'custom'
    ]
    return validCategories.includes(category as TemplateCategory)
  }
}

/**
 * Template utility functions
 */
export class TemplateUtils {
  /**
   * Generates default icon based on category
   */
  static getDefaultIcon(category: TemplateCategory): string {
    const iconMap: Record<TemplateCategory, string> = {
      document: '📄',
      code: '💻',
      data: '📊',
      communication: '💬',
      analysis: '🔍',
      creative: '🎨',
      custom: '⚙️'
    }
    return iconMap[category] || '📄'
  }
  
  /**
   * Creates a basic JSON schema for text content
   */
  static createBasicTextSchema(): JSONSchema {
    return {
      type: 'object',
      properties: {
        content: {
          type: 'string',
          description: 'The main content of the artifact'
        },
        metadata: {
          type: 'object',
          additionalProperties: true,
          description: 'Additional metadata for the artifact'
        }
      },
      required: ['content']
    }
  }
  
  /**
   * Creates a basic JSON schema for structured data
   */
  static createBasicDataSchema(): JSONSchema {
    return {
      type: 'object',
      additionalProperties: true,
      description: 'Structured data artifact'
    }
  }
  
  /**
   * Merges template quality criteria with defaults
   */
  static mergeQualityCriteria(
    custom: string[], 
    defaults: string[] = [
      'Clear and accurate content',
      'Follows specified format',
      'Contains all required elements',
      'Uses appropriate language and tone'
    ]
  ): string[] {
    const combined = [...defaults, ...custom]
    return Array.from(new Set(combined)) // Remove duplicates
  }
}

/**
 * Built-in template definitions
 */
export const BUILTIN_TEMPLATES: BuiltinTemplate[] = [
  {
    id: 'markdown-document',
    name: 'Markdown Document',
    description: 'General purpose markdown document with structured content',
    category: 'document',
    icon: '📝',
    schema: {
      type: 'object',
      properties: {
        content: {
          type: 'string',
          description: 'Markdown formatted content'
        },
        title: {
          type: 'string',
          description: 'Document title'
        },
        tags: {
          type: 'array',
          items: { type: 'string' },
          description: 'Document tags'
        }
      },
      required: ['content']
    },
    instructions: 'Create well-structured markdown content with clear headings, proper formatting, and logical flow. Use appropriate markdown syntax for emphasis, lists, and code blocks.',
    qualityCriteria: [
      'Uses proper markdown syntax',
      'Has clear hierarchical structure',
      'Content is well-organized and readable',
      'Includes appropriate headings and formatting'
    ]
  },
  
  {
    id: 'json-data',
    name: 'JSON Data Structure',
    description: 'Structured JSON data with validation',
    category: 'data',
    icon: '📊',
    schema: {
      type: 'object',
      additionalProperties: true,
      description: 'Structured JSON data'
    },
    instructions: 'Create valid, well-structured JSON data. Ensure proper nesting, consistent naming conventions, and logical data organization.',
    qualityCriteria: [
      'Valid JSON syntax',
      'Consistent property naming',
      'Logical data structure',
      'Appropriate data types'
    ]
  },
  
  {
    id: 'meeting-notes',
    name: 'Meeting Notes',
    description: 'Structured meeting notes with action items',
    category: 'communication',
    icon: '📋',
    schema: {
      type: 'object',
      properties: {
        content: { type: 'string' },
        attendees: {
          type: 'array',
          items: { type: 'string' }
        },
        actionItems: {
          type: 'array',
          items: {
            type: 'object',
            properties: {
              task: { type: 'string' },
              assignee: { type: 'string' },
              dueDate: { type: 'string' }
            }
          }
        },
        decisions: {
          type: 'array',
          items: { type: 'string' }
        }
      },
      required: ['content']
    },
    instructions: 'Create comprehensive meeting notes with clear sections for agenda items, discussions, decisions, and action items. Include attendee information and follow-up tasks.',
    qualityCriteria: [
      'Captures all key discussion points',
      'Lists clear action items with owners',
      'Documents important decisions',
      'Easy to scan and reference'
    ]
  },
  
  {
    id: 'code-documentation',
    name: 'Code Documentation',
    description: 'Technical documentation for code projects',
    category: 'code',
    icon: '📚',
    schema: {
      type: 'object',
      properties: {
        content: { type: 'string' },
        language: { type: 'string' },
        examples: {
          type: 'array',
          items: {
            type: 'object',
            properties: {
              title: { type: 'string' },
              code: { type: 'string' },
              explanation: { type: 'string' }
            }
          }
        }
      },
      required: ['content']
    },
    instructions: 'Create clear, comprehensive technical documentation. Include code examples, API references, usage instructions, and troubleshooting information.',
    qualityCriteria: [
      'Accurate technical information',
      'Clear code examples',
      'Comprehensive API coverage',
      'Helpful for developers'
    ]
  }
]

/**
 * Utility type for template store operations
 */
export type TemplateStoreOperations = {
  create: (params: CreateTemplateParams) => UITemplate
  update: (id: string, params: UpdateTemplateParams) => UITemplate | null
  delete: (id: string) => boolean
  getByCategory: (category: TemplateCategory) => UITemplate[]
  getBuiltinTemplates: () => UITemplate[]
  getCustomTemplates: () => UITemplate[]
}

/**
 * Type for template events
 */
export type TemplateEvent = 
  | { type: 'template:created'; template: UITemplate }
  | { type: 'template:updated'; template: UITemplate; changes: UpdateTemplateParams }
  | { type: 'template:deleted'; templateId: string }
  | { type: 'templates:loaded'; templates: UITemplate[] }