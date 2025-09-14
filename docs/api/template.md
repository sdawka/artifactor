# Template Class

Wraps template configuration including schema definition, AI instructions, and quality criteria.

## Constructor

### `new Template(config: TemplateConfig)`

Creates a Template instance from configuration.

**Parameters:**
- `config.schema` - JSON Schema-like structure defining document fields
- `config.instructions` - AI role, guidelines, and examples
- `config.completion` - Function to evaluate completion status
- `config.quality?` - Optional quality metrics for content assessment

**Example:**
```typescript
import { Template } from 'artifactor';

const template = new Template({
  schema: {
    type: 'object',
    properties: {
      title: { type: 'string', required: true },
      content: { type: 'text', required: true },
      tags: { type: 'array', items: { type: 'string' } }
    }
  },
  instructions: {
    role: "Professional content writer",
    guidelines: [
      "Write clear, engaging content",
      "Use proper grammar and formatting",
      "Include relevant keywords naturally"
    ]
  },
  completion: {
    evaluate: (instance) => ({
      complete: !!(instance.data.title && instance.data.content),
      percentage: (instance.data.title ? 50 : 0) + (instance.data.content ? 50 : 0),
      missing: [],
      suggestions: []
    })
  }
});
```

## Properties

### `readonly schema: Schema`

The document schema defining structure and validation rules.

**Schema Field Types:**
- `string` - Short text fields (names, titles)
- `text` - Long text content (descriptions, paragraphs)
- `number` - Numeric values
- `boolean` - True/false values
- `object` - Nested objects with properties
- `array` - Lists of items

**Example Schema:**
```typescript
const schema = {
  type: 'object',
  properties: {
    // Simple fields
    name: { type: 'string', required: true },
    age: { type: 'number' },
    active: { type: 'boolean' },
    
    // Complex fields
    address: {
      type: 'object',
      properties: {
        street: { type: 'string', required: true },
        city: { type: 'string', required: true },
        zip: { type: 'string' }
      }
    },
    
    // Arrays
    skills: {
      type: 'array',
      items: { type: 'string' }
    },
    
    // Array of objects
    experience: {
      type: 'array',
      items: {
        type: 'object',
        properties: {
          company: { type: 'string', required: true },
          role: { type: 'string', required: true },
          duration: { type: 'string' }
        }
      }
    }
  }
};
```

### `readonly instructions: TemplateInstructions`

AI guidance for content generation and editing.

**Structure:**
```typescript
interface TemplateInstructions {
  role: string;           // AI persona (e.g., "Expert resume writer")
  guidelines: string[];   // Specific rules and best practices
  examples?: Array<{      // Optional input/output examples
    input: string;
    output: any;
  }>;
  style?: {               // Optional style guidance
    tone?: string;        // "Professional", "Casual", "Academic"
    voice?: string;       // "Active", "Passive"
    perspective?: string; // "First person", "Third person"
  };
}
```

**Example:**
```typescript
const instructions = {
  role: "Expert technical writer with 10+ years of API documentation experience",
  guidelines: [
    "Use clear, concise language that developers can easily understand",
    "Include practical code examples for every concept",
    "Explain not just what, but why and when to use features",
    "Anticipate common questions and address them proactively"
  ],
  examples: [
    {
      input: "Document the authenticate method",
      output: {
        method: "authenticate",
        description: "Verifies user credentials and returns an access token",
        parameters: ["username", "password"],
        returnType: "Promise<AuthResult>"
      }
    }
  ],
  style: {
    tone: "Professional but approachable",
    voice: "Active voice preferred",
    perspective: "Second person (you/your)"
  }
};
```

### `readonly completion: CompletionCriteria`

Function that evaluates whether an artifact is complete and provides guidance.

**Interface:**
```typescript
interface CompletionCriteria {
  evaluate: (instance: any) => {
    complete: boolean;      // Is the artifact finished?
    percentage: number;     // Completion percentage (0-100)
    missing: string[];      // What's still needed
    suggestions: string[];  // Helpful next steps
  };
}
```

**Example:**
```typescript
const completion = {
  evaluate: (instance) => {
    const data = instance.data;
    const missing = [];
    
    if (!data.title) missing.push('title');
    if (!data.content) missing.push('content');
    if (!data.author) missing.push('author');
    
    const totalFields = 3;
    const completedFields = totalFields - missing.length;
    const percentage = Math.round((completedFields / totalFields) * 100);
    
    return {
      complete: missing.length === 0,
      percentage,
      missing,
      suggestions: missing.map(field => `Add ${field} to complete the document`)
    };
  }
};
```

### `readonly quality?: QualityMetrics`

Optional content quality assessment configuration.

**Structure:**
```typescript
interface QualityMetrics {
  desirable: QualityCharacteristic[];    // Positive quality indicators
  undesirable: QualityCharacteristic[];  // Negative quality indicators
}

interface QualityCharacteristic {
  name: string;           // Human-readable name
  description?: string;   // What this measures
  weight: number;         // Importance (0-1)
  check: (content: any) => boolean | number;  // Assessment function
}
```

**Example:**
```typescript
const quality = {
  desirable: [
    {
      name: 'Specific Metrics',
      description: 'Contains quantifiable achievements or data points',
      weight: 0.4,
      check: (content) => {
        const text = JSON.stringify(content);
        const metrics = /\d+[%\w\s]*(increase|decrease|users|revenue|time)/gi;
        return (text.match(metrics) || []).length >= 2;
      }
    },
    {
      name: 'Active Voice',
      weight: 0.3,
      check: (content) => {
        const text = JSON.stringify(content);
        const activePatterns = /\b(created|developed|led|managed|improved)\b/gi;
        return (text.match(activePatterns) || []).length >= 3;
      }
    }
  ],
  undesirable: [
    {
      name: 'Generic Language',
      description: 'Overuse of vague or clichéd phrases',
      weight: 0.5,
      check: (content) => {
        const text = JSON.stringify(content).toLowerCase();
        const genericPhrases = ['responsible for', 'worked on', 'helped with'];
        return genericPhrases.some(phrase => text.includes(phrase));
      }
    }
  ]
};
```

## Methods

### `validate(data: any): ValidationResult`

Validates data against the template schema.

**Parameters:**
- `data` - Object to validate against schema

**Returns:**
```typescript
interface ValidationResult {
  valid: boolean;
  errors: string[];
}
```

**Example:**
```typescript
const result = template.validate({
  title: "My Article",
  content: "This is the article content...",
  tags: ["javascript", "typescript"]
});

if (!result.valid) {
  console.log('Validation errors:', result.errors);
  // e.g., ["Required field 'author' is missing"]
}
```

## Schema Field Validation

### Custom Validation Functions

Add custom validation logic to schema fields:

```typescript
const schema = {
  type: 'object',
  properties: {
    email: {
      type: 'string',
      required: true,
      validation: (value) => {
        const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
        return emailRegex.test(value) || 'Invalid email format';
      }
    },
    age: {
      type: 'number',
      validation: (value) => {
        return (value >= 0 && value <= 120) || 'Age must be between 0 and 120';
      }
    },
    password: {
      type: 'string',
      required: true,
      validation: (value) => {
        if (value.length < 8) return 'Password must be at least 8 characters';
        if (!/[A-Z]/.test(value)) return 'Password must contain uppercase letter';
        if (!/[0-9]/.test(value)) return 'Password must contain number';
        return true;
      }
    }
  }
};
```

### Conditional Requirements

Make fields required based on other field values:

```typescript
const schema = {
  type: 'object',
  properties: {
    type: { type: 'string', required: true },
    companyName: {
      type: 'string',
      validation: (value, instance) => {
        // Required if type is 'business'
        if (instance.data.type === 'business' && !value) {
          return 'Company name is required for business accounts';
        }
        return true;
      }
    }
  }
};
```

## Advanced Schema Patterns

### Nested Object Validation

```typescript
const schema = {
  type: 'object',
  properties: {
    user: {
      type: 'object',
      properties: {
        profile: {
          type: 'object',
          properties: {
            name: { type: 'string', required: true },
            bio: { type: 'text' },
            socialLinks: {
              type: 'object',
              properties: {
                twitter: { type: 'string' },
                linkedin: { type: 'string' },
                website: { type: 'string' }
              }
            }
          }
        }
      }
    }
  }
};
```

### Dynamic Array Validation

```typescript
const schema = {
  type: 'object',
  properties: {
    items: {
      type: 'array',
      items: {
        type: 'object',
        properties: {
          id: { type: 'string', required: true },
          type: { type: 'string', required: true },
          // Dynamic properties based on type
          data: {
            type: 'object',
            validation: (value, instance, parent) => {
              const itemType = parent.type;
              if (itemType === 'product' && !value.price) {
                return 'Products must have a price';
              }
              if (itemType === 'service' && !value.duration) {
                return 'Services must have a duration';
              }
              return true;
            }
          }
        }
      }
    }
  }
};
```

## Template Testing

### Validation Testing

```typescript
const template = new Template(config);

// Test valid data
const validData = { title: "Test", content: "Content", author: "John" };
console.log(template.validate(validData)); // { valid: true, errors: [] }

// Test invalid data
const invalidData = { title: "Test" }; // missing required fields
console.log(template.validate(invalidData)); // { valid: false, errors: [...] }
```

### Quality Assessment Testing

```typescript
const highQualityContent = {
  achievements: [
    "Increased sales by 150% over 6 months",
    "Led team of 12 developers",
    "Reduced processing time from 5 hours to 30 minutes"
  ]
};

const lowQualityContent = {
  achievements: [
    "Responsible for sales",
    "Worked on development projects",
    "Helped with process improvements"
  ]
};

// Quality scores will reflect the difference
```

## Best Practices

### Schema Design
- Use `required: true` sparingly - only for truly essential fields
- Provide clear field names that AI can understand contextually
- Use appropriate field types (`text` for long content, `string` for short)
- Include validation functions for business rules

### AI Instructions
- Be specific about the role and expertise level
- Include concrete examples of desired output
- Specify style preferences (tone, voice, perspective)
- Address edge cases and common mistakes in guidelines

### Completion Criteria
- Calculate percentage based on weighted importance, not just field count
- Provide actionable suggestions for incomplete artifacts
- Consider both required and optional fields appropriately

### Quality Metrics
- Focus on measurable characteristics
- Balance positive and negative indicators
- Weight metrics by importance to your use case
- Test quality functions with real content samples

## Related Documentation

- **[Artifactor Class](./artifactor.md)** - Creating templates and agents
- **[Agent Class](./agent.md)** - Using templates to create artifacts
- **[Template Creation Guide](../guides/templates.md)** - Detailed template design patterns
- **[Schema Validation Examples](../examples/advanced/)** - Complex schema patterns