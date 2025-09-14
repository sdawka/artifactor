# Template Creation Guide

Learn how to design effective templates that produce high-quality, structured documents with AI assistance.

## Table of Contents

- [Template Fundamentals](#template-fundamentals)
- [Schema Design](#schema-design)
- [AI Instructions](#ai-instructions)
- [Completion Criteria](#completion-criteria)
- [Quality Metrics](#quality-metrics)
- [Advanced Patterns](#advanced-patterns)
- [Testing Templates](#testing-templates)
- [Best Practices](#best-practices)

## Template Fundamentals

A template consists of four main components:

```typescript
const template = {
  schema: {        // Document structure and validation
    // Field definitions
  },
  instructions: {  // AI guidance and expertise
    // Role, guidelines, examples
  },
  completion: {    // When is the document "done"?
    // Evaluation function
  },
  quality: {       // Optional: Content quality assessment
    // Quality metrics
  }
};
```

### Template Philosophy

Great templates balance three concerns:
1. **Structure** - Clear, logical document organization
2. **Flexibility** - AI can adapt to different inputs and contexts
3. **Quality** - Consistent, professional output

## Schema Design

### Basic Field Types

```typescript
const schema = {
  type: 'object',
  properties: {
    // Short text (names, titles, labels)
    title: { type: 'string', required: true },
    
    // Long text content (paragraphs, descriptions)
    description: { type: 'text', required: true },
    
    // Numbers
    price: { type: 'number' },
    quantity: { type: 'number', required: true },
    
    // Boolean flags
    featured: { type: 'boolean' },
    published: { type: 'boolean' },
    
    // Arrays of simple values
    tags: { type: 'array', items: { type: 'string' } },
    ratings: { type: 'array', items: { type: 'number' } }
  }
};
```

### Complex Nested Structures

```typescript
const resumeSchema = {
  type: 'object',
  properties: {
    // Nested objects
    header: {
      type: 'object',
      properties: {
        name: { type: 'string', required: true },
        email: { type: 'string', required: true },
        phone: { type: 'string' },
        location: { type: 'string' },
        summary: { type: 'text' }
      }
    },
    
    // Arrays of objects
    experience: {
      type: 'array',
      items: {
        type: 'object',
        properties: {
          company: { type: 'string', required: true },
          position: { type: 'string', required: true },
          duration: { type: 'string', required: true },
          location: { type: 'string' },
          achievements: {
            type: 'array',
            items: { type: 'string' }
          }
        }
      }
    },
    
    // Mixed structures
    education: {
      type: 'array',
      items: {
        type: 'object',
        properties: {
          institution: { type: 'string', required: true },
          degree: { type: 'string', required: true },
          field: { type: 'string' },
          graduationYear: { type: 'number' },
          gpa: { type: 'number' },
          honors: { type: 'array', items: { type: 'string' } }
        }
      }
    }
  }
};
```

### Custom Validation

Add business logic validation to fields:

```typescript
const productSchema = {
  type: 'object',
  properties: {
    name: { 
      type: 'string', 
      required: true,
      validation: (value) => {
        if (value.length < 3) return 'Product name must be at least 3 characters';
        if (value.length > 100) return 'Product name must be less than 100 characters';
        return true;
      }
    },
    
    price: { 
      type: 'number', 
      required: true,
      validation: (value) => {
        if (value <= 0) return 'Price must be positive';
        if (value > 10000) return 'Price cannot exceed $10,000';
        return true;
      }
    },
    
    category: { 
      type: 'string', 
      required: true,
      validation: (value) => {
        const validCategories = ['electronics', 'clothing', 'books', 'home', 'sports'];
        return validCategories.includes(value.toLowerCase()) || 
               `Category must be one of: ${validCategories.join(', ')}`;
      }
    },
    
    email: { 
      type: 'string',
      validation: (value) => {
        if (!value) return true; // Optional field
        const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
        return emailRegex.test(value) || 'Invalid email format';
      }
    }
  }
};
```

### Conditional Requirements

Make fields required based on other field values:

```typescript
const applicationSchema = {
  type: 'object',
  properties: {
    applicationType: { type: 'string', required: true },
    
    companyName: {
      type: 'string',
      validation: (value, instance) => {
        // Required for business applications
        if (instance.data.applicationType === 'business' && !value) {
          return 'Company name is required for business applications';
        }
        return true;
      }
    },
    
    taxId: {
      type: 'string',
      validation: (value, instance) => {
        const isBusiness = instance.data.applicationType === 'business';
        const isLargePersonal = instance.data.requestedAmount > 50000;
        
        if ((isBusiness || isLargePersonal) && !value) {
          return 'Tax ID is required for business applications or personal applications over $50,000';
        }
        return true;
      }
    },
    
    requestedAmount: { type: 'number', required: true }
  }
};
```

## AI Instructions

### Role Definition

Define the AI's expertise and persona:

```typescript
const instructions = {
  // Be specific about expertise level and domain
  role: "Senior technical writer with 15+ years of experience in developer documentation, specializing in API references and developer onboarding materials",
  
  // Alternative examples:
  // role: "Professional resume writer with expertise in tech industry career transitions"
  // role: "Business proposal specialist focusing on B2B software sales"
  // role: "Academic research paper editor with expertise in computer science publications"
}
```

### Guidelines

Provide specific, actionable guidance:

```typescript
const instructions = {
  role: "Expert marketing copywriter",
  guidelines: [
    // Specific formatting rules
    "Use sentence case for headlines, not title case",
    "Keep paragraphs to 3-4 sentences maximum for web readability",
    "Include a clear call-to-action in every section",
    
    // Content strategy
    "Focus on benefits rather than features",
    "Use social proof (testimonials, statistics) to build credibility",
    "Address potential objections proactively",
    
    // Style preferences
    "Write in active voice, avoid passive constructions",
    "Use 'you' and 'your' to speak directly to the reader",
    "Maintain a confident but approachable tone",
    
    // Technical requirements
    "Include relevant keywords naturally for SEO",
    "Ensure all claims are specific and quantifiable when possible",
    "Structure content with clear headings and bullet points"
  ]
};
```

### Examples

Provide input/output examples to guide AI behavior:

```typescript
const instructions = {
  role: "Professional resume writer",
  guidelines: [...],
  examples: [
    {
      input: "I worked at Google for 3 years doing software engineering",
      output: {
        company: "Google",
        position: "Software Engineer",
        duration: "2020-2023",
        achievements: [
          "Developed and maintained microservices architecture serving 50M+ daily active users",
          "Led cross-functional team of 6 engineers to deliver mobile API platform",
          "Reduced system latency by 35% through performance optimization and caching strategies",
          "Mentored 4 junior developers, with 100% promotion rate to mid-level positions"
        ]
      }
    },
    {
      input: "I managed a team and increased sales",
      output: {
        company: "[Company Name]",
        position: "Sales Manager",
        duration: "[Duration]",
        achievements: [
          "Led sales team of [X] representatives across [regions/territories]",
          "Increased quarterly sales revenue by [X]% from $[amount] to $[amount]",
          "Implemented new sales process that reduced customer acquisition cost by [X]%",
          "Exceeded annual sales targets by [X]% for [consecutive years/quarters]"
        ]
      }
    }
  ]
};
```

### Style Specifications

Define tone, voice, and perspective:

```typescript
const instructions = {
  role: "Content strategist for B2B SaaS companies",
  guidelines: [...],
  style: {
    tone: "Professional but conversational, confident without being arrogant",
    voice: "Active voice preferred, use strong action verbs",
    perspective: "Second person (you/your) for user-facing content, third person for case studies",
    formality: "Business casual - professional but approachable",
    technical_level: "Assume familiarity with basic business concepts, explain technical terms"
  }
};
```

## Completion Criteria

Define when a document is considered "complete":

### Basic Completion Logic

```typescript
const completion = {
  evaluate: (instance) => {
    const data = instance.data;
    const missing = [];
    
    // Check required fields
    if (!data.title) missing.push('title');
    if (!data.content) missing.push('content');
    if (!data.author) missing.push('author');
    
    // Calculate percentage
    const totalRequiredFields = 3;
    const completedFields = totalRequiredFields - missing.length;
    const percentage = Math.round((completedFields / totalRequiredFields) * 100);
    
    return {
      complete: missing.length === 0,
      percentage,
      missing,
      suggestions: missing.map(field => `Add ${field} to complete the document`)
    };
  }
};
```

### Weighted Completion

Weight different sections by importance:

```typescript
const completion = {
  evaluate: (instance) => {
    const data = instance.data;
    let score = 0;
    const missing = [];
    const suggestions = [];
    
    // Critical fields (50% of completion)
    if (data.header?.name && data.header?.email) {
      score += 50;
    } else {
      missing.push('contact information');
      suggestions.push('Add complete contact information (name and email)');
    }
    
    // Important fields (30% of completion)
    if (data.experience && data.experience.length >= 2) {
      score += 30;
    } else {
      missing.push('work experience');
      suggestions.push('Add at least 2 work experiences');
    }
    
    // Nice-to-have fields (20% of completion)
    if (data.skills && data.skills.length >= 5) {
      score += 20;
    } else {
      suggestions.push('Add more skills to strengthen your profile');
    }
    
    return {
      complete: score >= 80, // 80% threshold for "complete"
      percentage: score,
      missing,
      suggestions
    };
  }
};
```

### Content Quality Requirements

Include content quality in completion assessment:

```typescript
const completion = {
  evaluate: (instance) => {
    const data = instance.data;
    const missing = [];
    const suggestions = [];
    let score = 0;
    
    // Structure completeness (60%)
    if (data.title) score += 20;
    else missing.push('title');
    
    if (data.content && data.content.length >= 100) score += 20;
    else suggestions.push('Content should be at least 100 characters');
    
    if (data.sections && data.sections.length >= 3) score += 20;
    else suggestions.push('Add at least 3 main sections');
    
    // Content quality (40%)
    if (data.content) {
      const wordCount = data.content.split(/\s+/).length;
      if (wordCount >= 300) score += 20;
      else suggestions.push(`Add ${300 - wordCount} more words for comprehensive coverage`);
      
      // Check for specific quality indicators
      const hasExamples = /example|instance|such as|for example/i.test(data.content);
      if (hasExamples) score += 20;
      else suggestions.push('Include concrete examples to illustrate points');
    }
    
    return {
      complete: score >= 80 && missing.length === 0,
      percentage: score,
      missing,
      suggestions
    };
  }
};
```

## Quality Metrics

Define measurable content quality indicators:

### Basic Quality Metrics

```typescript
const quality = {
  desirable: [
    {
      name: 'Specific Metrics',
      description: 'Contains quantifiable achievements and data',
      weight: 0.4,
      check: (content) => {
        const text = JSON.stringify(content);
        const metricPatterns = [
          /\d+[%]/g,                          // Percentages
          /\$[\d,]+/g,                        // Dollar amounts
          /\d+\s*(users?|customers?|clients?)/gi, // User counts
          /\d+\s*(years?|months?)/gi,         // Time periods
          /\d+[xX]/g,                         // Multipliers (2x, 3x)
          /increased?.*?by.*?\d+/gi,          // Improvement metrics
          /reduced?.*?by.*?\d+/gi             // Efficiency metrics
        ];
        
        const matches = metricPatterns.reduce((count, pattern) => {
          return count + (text.match(pattern) || []).length;
        }, 0);
        
        return matches >= 3; // Need at least 3 quantifiable metrics
      }
    },
    
    {
      name: 'Action-Oriented Language',
      description: 'Uses strong action verbs and active voice',
      weight: 0.3,
      check: (content) => {
        const text = JSON.stringify(content);
        const actionVerbs = [
          'achieved', 'built', 'created', 'developed', 'designed',
          'implemented', 'led', 'managed', 'optimized', 'launched',
          'established', 'improved', 'increased', 'reduced', 'delivered'
        ];
        
        const verbCount = actionVerbs.reduce((count, verb) => {
          const regex = new RegExp(`\\b${verb}\\b`, 'gi');
          return count + (text.match(regex) || []).length;
        }, 0);
        
        return verbCount >= 5;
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
        const genericPhrases = [
          'responsible for', 'worked on', 'helped with',
          'involved in', 'participated in', 'contributed to',
          'familiar with', 'knowledge of', 'experience with'
        ];
        
        return genericPhrases.some(phrase => text.includes(phrase));
      }
    },
    
    {
      name: 'Passive Voice',
      description: 'Excessive use of passive voice constructions',
      weight: 0.3,
      check: (content) => {
        const text = JSON.stringify(content);
        const passivePatterns = [
          /was\s+\w+ed\b/gi,
          /were\s+\w+ed\b/gi,
          /been\s+\w+ed\b/gi,
          /being\s+\w+ed\b/gi
        ];
        
        const passiveCount = passivePatterns.reduce((count, pattern) => {
          return count + (text.match(pattern) || []).length;
        }, 0);
        
        // Flag if more than 2 passive constructions
        return passiveCount > 2;
      }
    }
  ]
};
```

### Advanced Quality Assessment

```typescript
const quality = {
  desirable: [
    {
      name: 'Technical Depth',
      weight: 0.4,
      check: (content) => {
        const text = JSON.stringify(content);
        
        // Count technical terms and concepts
        const technicalIndicators = [
          /\b(API|SDK|framework|library|database|server|cloud|microservice)\b/gi,
          /\b(algorithm|optimization|performance|scalability|architecture)\b/gi,
          /\b(testing|deployment|CI\/CD|DevOps|monitoring)\b/gi,
          /\b(React|Angular|Vue|Node|Python|Java|TypeScript|JavaScript)\b/gi
        ];
        
        const techCount = technicalIndicators.reduce((count, pattern) => {
          return count + (text.match(pattern) || []).length;
        }, 0);
        
        return techCount >= 8;
      }
    },
    
    {
      name: 'Business Impact',
      weight: 0.3,
      check: (content) => {
        const text = JSON.stringify(content);
        const impactKeywords = [
          'revenue', 'profit', 'cost', 'efficiency', 'productivity',
          'customer satisfaction', 'user engagement', 'retention',
          'growth', 'market share', 'ROI', 'conversion'
        ];
        
        const impactCount = impactKeywords.reduce((count, keyword) => {
          const regex = new RegExp(`\\b${keyword}\\b`, 'gi');
          return count + (text.match(regex) || []).length;
        }, 0);
        
        return impactCount >= 3;
      }
    },
    
    {
      name: 'Readability',
      weight: 0.2,
      check: (content) => {
        const text = JSON.stringify(content);
        
        // Simple readability checks
        const sentences = text.split(/[.!?]+/).filter(s => s.trim().length > 0);
        const words = text.split(/\s+/);
        
        if (sentences.length === 0) return false;
        
        const avgWordsPerSentence = words.length / sentences.length;
        
        // Good readability: 15-20 words per sentence on average
        return avgWordsPerSentence >= 12 && avgWordsPerSentence <= 25;
      }
    },
    
    {
      name: 'Completeness Score',
      weight: 0.1,
      check: (content, instance) => {
        // Dynamic quality based on completion
        const status = instance.getStatus();
        return status.percentage >= 90;
      }
    }
  ],
  
  undesirable: [
    {
      name: 'Redundancy',
      weight: 0.4,
      check: (content) => {
        const text = JSON.stringify(content).toLowerCase();
        const words = text.split(/\s+/);
        const wordCounts = {};
        
        // Count word frequency
        words.forEach(word => {
          if (word.length > 4) { // Only count substantial words
            wordCounts[word] = (wordCounts[word] || 0) + 1;
          }
        });
        
        // Check for excessive repetition
        const repeatedWords = Object.values(wordCounts).filter(count => count > 3);
        return repeatedWords.length > 2;
      }
    },
    
    {
      name: 'Filler Content',
      weight: 0.3,
      check: (content) => {
        const text = JSON.stringify(content).toLowerCase();
        const fillerPhrases = [
          'in order to', 'due to the fact that', 'it should be noted that',
          'it is important to note', 'needless to say', 'at this point in time',
          'for the purpose of', 'in the event that', 'prior to'
        ];
        
        const fillerCount = fillerPhrases.reduce((count, phrase) => {
          return count + (text.split(phrase).length - 1);
        }, 0);
        
        return fillerCount > 2;
      }
    }
  ]
};
```

## Advanced Patterns

### Conditional Schema Structure

Adapt schema based on content type:

```typescript
const dynamicSchema = {
  type: 'object',
  properties: {
    documentType: { type: 'string', required: true },
    
    // Common fields
    title: { type: 'string', required: true },
    author: { type: 'string', required: true },
    
    // Conditional content structure
    content: {
      type: 'object',
      validation: (value, instance) => {
        const docType = instance.data.documentType;
        
        switch (docType) {
          case 'article':
            // Articles need introduction, body, conclusion
            const requiredSections = ['introduction', 'body', 'conclusion'];
            const missingSections = requiredSections.filter(section => !value[section]);
            if (missingSections.length > 0) {
              return `Article missing sections: ${missingSections.join(', ')}`;
            }
            break;
            
          case 'report':
            // Reports need executive summary, findings, recommendations
            const reportSections = ['executive_summary', 'findings', 'recommendations'];
            const missingReportSections = reportSections.filter(section => !value[section]);
            if (missingReportSections.length > 0) {
              return `Report missing sections: ${missingReportSections.join(', ')}`;
            }
            break;
            
          case 'proposal':
            // Proposals need problem, solution, pricing, timeline
            const proposalSections = ['problem', 'solution', 'pricing', 'timeline'];
            const missingProposalSections = proposalSections.filter(section => !value[section]);
            if (missingProposalSections.length > 0) {
              return `Proposal missing sections: ${missingProposalSections.join(', ')}`;
            }
            break;
        }
        
        return true;
      }
    }
  }
};
```

### Multi-Language Templates

Support multiple languages with shared structure:

```typescript
const multiLangTemplate = {
  schema: {
    type: 'object',
    properties: {
      language: { type: 'string', required: true },
      content: {
        type: 'object',
        properties: {
          // Content structure is the same across languages
          heading: { type: 'string', required: true },
          introduction: { type: 'text', required: true },
          mainPoints: { type: 'array', items: { type: 'text' } },
          conclusion: { type: 'text', required: true }
        }
      }
    }
  },
  
  instructions: {
    role: "Multilingual content writer",
    guidelines: [
      "Write naturally in the specified language",
      "Adapt cultural references appropriately",
      "Use proper grammar and spelling for the target language",
      "Consider cultural context and communication styles"
    ],
    
    // Language-specific examples
    examples: [
      {
        input: "Create introduction for software tutorial (language: en)",
        output: {
          heading: "Getting Started with Our Software",
          introduction: "Welcome to our comprehensive tutorial. In this guide, you'll learn the fundamentals of our software and build your first project."
        }
      },
      {
        input: "Create introduction for software tutorial (language: es)",
        output: {
          heading: "Comenzando con Nuestro Software",
          introduction: "Bienvenido a nuestro tutorial completo. En esta guía, aprenderás los fundamentos de nuestro software y construirás tu primer proyecto."
        }
      }
    ]
  },
  
  completion: {
    evaluate: (instance) => {
      const data = instance.data;
      const content = data.content || {};
      
      // Same completion logic regardless of language
      const requiredFields = ['heading', 'introduction', 'conclusion'];
      const missing = requiredFields.filter(field => !content[field]);
      
      return {
        complete: missing.length === 0,
        percentage: Math.round(((requiredFields.length - missing.length) / requiredFields.length) * 100),
        missing,
        suggestions: missing.map(field => `Add ${field} in ${data.language || 'the specified language'}`)
      };
    }
  }
};
```

## Testing Templates

### Unit Testing Schema Validation

```typescript
describe('Product Template Schema', () => {
  const template = new Template(productTemplate);
  
  test('validates required fields', () => {
    const invalidData = { description: 'Test product' }; // missing name
    const result = template.validate(invalidData);
    
    expect(result.valid).toBe(false);
    expect(result.errors).toContain('Required field "name" is missing');
  });
  
  test('validates custom validation rules', () => {
    const invalidPrice = { name: 'Test Product', price: -10 };
    const result = template.validate(invalidPrice);
    
    expect(result.valid).toBe(false);
    expect(result.errors).toContain('Price must be positive');
  });
  
  test('accepts valid data', () => {
    const validData = { 
      name: 'Test Product', 
      price: 29.99, 
      category: 'electronics' 
    };
    const result = template.validate(validData);
    
    expect(result.valid).toBe(true);
    expect(result.errors).toHaveLength(0);
  });
});
```

### Integration Testing with AI

```typescript
describe('Resume Template AI Integration', () => {
  const mockLLM = {
    chat: {
      completions: {
        create: jest.fn().mockResolvedValue({
          choices: [{
            message: {
              content: JSON.stringify({
                header: { name: 'John Doe', email: 'john@example.com' },
                experience: [{
                  company: 'Test Corp',
                  position: 'Developer',
                  achievements: ['Built great things']
                }]
              })
            }
          }]
        })
      }
    }
  };
  
  const artifactor = new Artifactor({ llm: mockLLM });
  const agent = artifactor.createAgent(resumeTemplate);
  
  test('creates structured output from natural language', async () => {
    const resume = await agent.create();
    await resume.update('John Doe, developer at Test Corp, john@example.com');
    
    expect(resume.get('header.name')).toBe('John Doe');
    expect(resume.get('header.email')).toBe('john@example.com');
    expect(resume.get('experience')).toHaveLength(1);
  });
  
  test('completion criteria work correctly', async () => {
    const resume = await agent.create();
    
    // Initially incomplete
    expect(resume.getStatus().complete).toBe(false);
    
    // Complete after adding required info
    await resume.update('Complete resume with all sections');
    expect(resume.getStatus().complete).toBe(true);
  });
});
```

### Quality Metrics Testing

```typescript
describe('Content Quality Assessment', () => {
  test('detects high-quality quantified content', () => {
    const highQualityContent = {
      achievements: [
        'Increased sales by 150% over 6 months',
        'Led team of 12 developers to deliver $2M project',
        'Reduced processing time from 5 hours to 30 minutes'
      ]
    };
    
    const qualityCheck = resumeTemplate.quality.desirable
      .find(metric => metric.name === 'Specific Metrics');
    
    expect(qualityCheck.check(highQualityContent)).toBe(true);
  });
  
  test('flags generic language', () => {
    const genericContent = {
      achievements: [
        'Responsible for managing team projects',
        'Worked on various development tasks',
        'Helped with system improvements'
      ]
    };
    
    const qualityCheck = resumeTemplate.quality.undesirable
      .find(metric => metric.name === 'Generic Language');
    
    expect(qualityCheck.check(genericContent)).toBe(true); // Flags as undesirable
  });
});
```

## Best Practices

### Schema Design
- **Start simple** - Begin with basic required fields, add complexity gradually
- **Use semantic field names** - `firstName` not `f1`, `achievements` not `items`
- **Validate at the right level** - Use custom validation for business rules
- **Consider array bounds** - Set reasonable limits on array sizes

### AI Instructions
- **Be specific about expertise** - "Marketing copywriter" not "writer"
- **Include concrete examples** - Show desired input/output patterns
- **Address edge cases** - Handle incomplete or ambiguous input
- **Specify style preferences** - Tone, voice, formatting preferences

### Completion Criteria
- **Weight by importance** - Critical fields worth more than optional ones
- **Provide actionable feedback** - Specific suggestions for improvement
- **Consider partial completion** - 80% complete might be "done enough"
- **Include quality thresholds** - Not just field presence but content quality

### Quality Metrics
- **Focus on measurable characteristics** - Avoid subjective assessments
- **Balance positive and negative indicators** - Both what to include and avoid
- **Test with real content** - Verify metrics work with actual examples
- **Keep metrics lightweight** - Avoid expensive computations in quality checks

### Template Evolution
- **Version your templates** - Track changes over time
- **A/B test different approaches** - Compare template effectiveness
- **Gather user feedback** - How well do templates work in practice?
- **Iterate based on AI behavior** - Refine based on actual AI outputs

## Common Patterns

### Progressive Enhancement
Start with basic template, add sophistication:

```typescript
// Version 1: Basic structure
const basicTemplate = {
  schema: {
    type: 'object',
    properties: {
      title: { type: 'string', required: true },
      content: { type: 'text', required: true }
    }
  }
};

// Version 2: Add metadata
const enhancedTemplate = {
  ...basicTemplate,
  schema: {
    ...basicTemplate.schema,
    properties: {
      ...basicTemplate.schema.properties,
      author: { type: 'string' },
      tags: { type: 'array', items: { type: 'string' } },
      publishDate: { type: 'string' }
    }
  }
};

// Version 3: Add quality assessment
const advancedTemplate = {
  ...enhancedTemplate,
  quality: {
    desirable: [/* quality metrics */],
    undesirable: [/* anti-patterns */]
  }
};
```

### Template Composition
Build complex templates from simpler ones:

```typescript
const contactInfoSchema = {
  type: 'object',
  properties: {
    name: { type: 'string', required: true },
    email: { type: 'string', required: true },
    phone: { type: 'string' }
  }
};

const addressSchema = {
  type: 'object',
  properties: {
    street: { type: 'string' },
    city: { type: 'string' },
    state: { type: 'string' },
    zip: { type: 'string' }
  }
};

const fullProfileSchema = {
  type: 'object',
  properties: {
    contact: contactInfoSchema,
    address: addressSchema,
    // Additional fields...
  }
};
```

## Troubleshooting

### Common Schema Issues

**"Field not showing up in AI output"**
- Check field is defined in schema properties
- Ensure field name is clear and semantic
- Add field to AI instruction examples

**"Validation errors on valid data"**
- Check custom validation logic
- Verify data types match schema
- Test validation functions in isolation

**"AI ignoring schema structure"**
- Add concrete examples to instructions
- Strengthen role definition
- Consider breaking complex schemas into simpler ones

### Template Performance

**"AI processing is slow"**
- Simplify schema structure
- Reduce example complexity
- Check instruction length

**"Inconsistent AI output quality"**
- Add more specific guidelines
- Include negative examples (what not to do)
- Strengthen quality metrics

---

**Next**: [Event System Guide](./events.md) - Build reactive workflows with artifact events