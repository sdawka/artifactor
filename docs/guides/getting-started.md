# Getting Started with Artifactor

Welcome to Artifactor! This guide will take you from installation to your first working AI-powered document in under 15 minutes.

## What You'll Learn

By the end of this guide, you'll know how to:
- Install and configure Artifactor with your preferred LLM
- Create your first template and agent
- Generate structured documents from natural language
- Use events and subscriptions for workflow automation

## Prerequisites

- **Node.js 16+** or modern browser environment
- **TypeScript knowledge** (helpful but not required)
- **LLM API access** (OpenAI, Anthropic, or compatible service)

## Installation

```bash
npm install artifactor
```

Or with yarn:
```bash
yarn add artifactor
```

## Quick Setup Verification

Let's verify everything works with a minimal example:

```typescript
import { Artifactor } from 'artifactor';

// Test with mock LLM (no API key needed)
const mockLLM = {
  chat: {
    completions: {
      create: async () => ({
        choices: [{ message: { content: '{"name": "Test User"}' } }]
      })
    }
  }
};

const artifactor = new Artifactor({ llm: mockLLM });
console.log('Artifactor initialized successfully!');
```

If this runs without errors, you're ready to continue!

## Step 1: Choose Your LLM Provider

Artifactor works with any OpenAI-compatible client. Here are the most common setups:

### OpenAI

```bash
npm install openai
```

```typescript
import { OpenAI } from 'openai';
import { Artifactor } from 'artifactor';

const openai = new OpenAI({
  apiKey: process.env.OPENAI_API_KEY
});

const artifactor = new Artifactor({
  llm: openai,
  model: 'gpt-4',
  temperature: 0.7
});
```

### Anthropic Claude

```bash
npm install @anthropic-ai/sdk
```

```typescript
import { Anthropic } from '@anthropic-ai/sdk';
import { Artifactor } from 'artifactor';

const anthropic = new Anthropic({
  apiKey: process.env.ANTHROPIC_API_KEY
});

const artifactor = new Artifactor({
  llm: anthropic,
  model: 'claude-3-sonnet-20240229'
});
```

### Local or Custom Models

```typescript
// Example: Ollama local setup
const localLLM = {
  chat: {
    completions: {
      create: async (params) => {
        const response = await fetch('http://localhost:11434/v1/chat/completions', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(params)
        });
        return response.json();
      }
    }
  }
};

const artifactor = new Artifactor({ llm: localLLM });
```

## Step 2: Create Your First Template

Templates define the structure and AI behavior for your documents. Let's create a simple contact information template:

```typescript
const contactTemplate = {
  schema: {
    type: 'object',
    properties: {
      name: { 
        type: 'string', 
        required: true 
      },
      email: { 
        type: 'string', 
        required: true 
      },
      phone: { 
        type: 'string' 
      },
      company: { 
        type: 'string' 
      },
      role: { 
        type: 'string' 
      }
    }
  },
  
  instructions: {
    role: "Professional contact information extractor",
    guidelines: [
      "Extract complete names, not just first names",
      "Format phone numbers consistently",
      "Identify job titles and company names accurately",
      "Ensure email addresses are valid"
    ]
  },
  
  completion: {
    evaluate: (instance) => {
      const data = instance.data;
      const missing = [];
      
      if (!data.name) missing.push('name');
      if (!data.email) missing.push('email');
      
      return {
        complete: missing.length === 0,
        percentage: Math.round(((5 - missing.length) / 5) * 100),
        missing,
        suggestions: missing.map(field => `Add ${field} information`)
      };
    }
  }
};
```

## Step 3: Create an Agent

Agents embody the template's expertise and create artifacts:

```typescript
const contactAgent = artifactor.createAgent(contactTemplate);

// Optional: Listen to agent events
contactAgent.on('artifact:created', (event) => {
  console.log(`📇 New contact created: ${event.artifactId}`);
});

contactAgent.on('artifact:completed', (event) => {
  console.log('✅ Contact information is complete!');
});
```

## Step 4: Create Your First Artifact

Now let's create and populate a contact record:

```typescript
// Create empty contact
const contact = await contactAgent.create();

console.log('Initial status:', contact.getStatus());
// { complete: false, percentage: 0, missing: ['name', 'email'] }

// Add information using natural language
await contact.update(`
  This is Sarah Johnson, she's a Senior Software Engineer at Google. 
  Her email is sarah.johnson@google.com and her phone number is 555-0123.
`);

console.log('Updated contact:', contact.get());
// {
//   name: "Sarah Johnson",
//   email: "sarah.johnson@google.com", 
//   phone: "555-0123",
//   company: "Google",
//   role: "Senior Software Engineer"
// }

console.log('Final status:', contact.getStatus());
// { complete: true, percentage: 100, missing: [] }
```

## Step 5: Direct Field Manipulation

You can also set fields directly:

```typescript
// Set individual fields
await contact.set('phone', '+1-555-0123');
await contact.set('name', 'Sarah M. Johnson');

// Get specific fields
const email = contact.get('email');
const fullData = contact.get();

console.log(`Contact: ${contact.get('name')} (${email})`);
```

## Step 6: AI-Powered Suggestions

Get contextual suggestions for improvement:

```typescript
const suggestions = await contact.getQuestions();
console.log('AI suggestions:', suggestions);
// [
//   "Would you like to add a LinkedIn profile URL?",
//   "Should we include a mailing address?", 
//   "Would you like to add additional contact methods?"
// ]

// Apply suggestions
await contact.update("Add LinkedIn profile: linkedin.com/in/sarahjohnson");
```

## Step 7: Version History

Track all changes automatically:

```typescript
// View version history
const history = contact.getHistory();
history.forEach(entry => {
  console.log(`v${entry.version}: ${entry.changeType} at ${new Date(entry.timestamp).toLocaleString()}`);
});

// Mark important versions
contact.markRevision('Completed Contact Info');

// Rollback if needed
const currentVersion = contact.version;
contact.rollback(1); // Go back to initial version
console.log('Rolled back data:', contact.get());

// Restore
contact.rollback(currentVersion);
```

## Step 8: Multi-Document Workflows

Create connected documents that update automatically:

```typescript
// Create a second template for business cards
const businessCardTemplate = {
  schema: {
    type: 'object',
    properties: {
      fullName: { type: 'string', required: true },
      title: { type: 'string', required: true },
      companyName: { type: 'string', required: true },
      email: { type: 'string', required: true },
      phone: { type: 'string' },
      website: { type: 'string' }
    }
  },
  instructions: {
    role: "Business card designer",
    guidelines: [
      "Create professional, concise business card content",
      "Use formal job titles",
      "Include essential contact information only"
    ]
  },
  completion: {
    evaluate: (instance) => ({
      complete: !!(instance.data.fullName && instance.data.title && instance.data.companyName),
      percentage: Object.keys(instance.data).length * 20,
      missing: [],
      suggestions: []
    })
  }
};

// Create business card agent
const cardAgent = artifactor.createAgent(businessCardTemplate);
const businessCard = await cardAgent.create();

// Link business card to contact - auto-updates when contact changes
businessCard.subscribe(contact, {
  autoUpdate: true,
  fields: ['name', 'email', 'phone', 'company', 'role']
});

// Update contact - business card updates automatically
await contact.set('company', 'Google Inc.');
console.log('Business card data:', businessCard.get());
// Business card now reflects the company name change
```

## Step 9: Event-Driven Automation

Set up workflows that respond to document changes:

```typescript
// Global monitoring
artifactor.on('artifact:completed', async (event) => {
  console.log('🎉 An artifact was completed!');
  
  // Could trigger notifications, save to database, etc.
  if (event.artifactId.includes('contact')) {
    console.log('Contact completed - could send welcome email');
  }
});

// Specific artifact monitoring
contact.on('field:change', (event) => {
  console.log(`Field ${event.field} changed from "${event.oldValue}" to "${event.newValue}"`);
  
  // Custom business logic
  if (event.field === 'email') {
    console.log('Email changed - updating all linked documents...');
  }
});

// Quality monitoring
contact.on('quality:improved', (event) => {
  console.log(`Quality improved to ${event.improvements.length} enhancements`);
});
```

## Complete Working Example

Here's everything together in a single, runnable script:

```typescript
import { Artifactor } from 'artifactor';
import { OpenAI } from 'openai'; // or your preferred LLM

async function main() {
  // 1. Setup
  const artifactor = new Artifactor({
    llm: new OpenAI({ apiKey: process.env.OPENAI_API_KEY }),
    model: 'gpt-4',
    temperature: 0.7
  });

  // 2. Define template
  const resumeTemplate = {
    schema: {
      type: 'object',
      properties: {
        header: {
          type: 'object',
          properties: {
            name: { type: 'string', required: true },
            email: { type: 'string', required: true },
            summary: { type: 'text' }
          }
        },
        experience: {
          type: 'array',
          items: {
            type: 'object',
            properties: {
              company: { type: 'string', required: true },
              position: { type: 'string', required: true },
              achievements: { type: 'array', items: { type: 'string' } }
            }
          }
        }
      }
    },
    instructions: {
      role: "Expert resume writer",
      guidelines: [
        "Focus on quantifiable achievements",
        "Use active voice and strong action verbs",
        "Tailor content to highlight relevant skills"
      ]
    },
    completion: {
      evaluate: (instance) => ({
        complete: !!(instance.data.header?.name && instance.data.header?.email),
        percentage: 50,
        missing: [],
        suggestions: []
      })
    }
  };

  // 3. Create agent and artifact
  const resumeAgent = artifactor.createAgent(resumeTemplate);
  const resume = await resumeAgent.create();

  // 4. Populate with natural language
  await resume.update(`
    I'm John Smith, senior software engineer with 5 years experience.
    Email: john@example.com. I worked at Microsoft for 3 years building 
    cloud services, then joined Google where I work on AI systems.
  `);

  // 5. Display results
  console.log('Generated Resume:');
  console.log(JSON.stringify(resume.get(), null, 2));
  console.log('Status:', resume.getStatus());

  // 6. Get AI suggestions
  const suggestions = await resume.getQuestions();
  console.log('Suggestions:', suggestions);
}

main().catch(console.error);
```

## Next Steps

Now that you've mastered the basics, explore these advanced topics:

### Template Design
- **[Template Creation Guide](./templates.md)** - Advanced schema patterns and AI instruction optimization
- **[Schema Validation Examples](../examples/advanced/)** - Complex validation rules and custom functions

### Event Systems
- **[Event System Guide](./events.md)** - Building reactive workflows and subscriptions
- **[Multi-Artifact Patterns](../examples/advanced/)** - Complex document relationships

### Integration Patterns
- **[LLM Provider Examples](../examples/integrations/)** - Provider-specific configurations and patterns
- **[Error Handling Strategies](../troubleshooting.md)** - Robust error recovery and fallback mechanisms

### Production Usage
- **[Performance Optimization](./best-practices.md)** - Scaling patterns and performance tuning
- **[Security Considerations](./best-practices.md)** - API key management and data privacy

## Common Issues

### Setup Problems

**TypeError: Cannot read property 'chat' of undefined**
```typescript
// Make sure your LLM client is properly initialized
const openai = new OpenAI({ 
  apiKey: process.env.OPENAI_API_KEY // Make sure this is set
});
```

**ValidationError: Template schema is invalid**
```typescript
// Ensure schema follows the correct structure
const schema = {
  type: 'object', // Required root type
  properties: {   // Required properties object
    // Your fields here
  }
};
```

### Runtime Issues

**LLMError: Request timeout**
```typescript
// Increase timeout for complex operations
const artifactor = new Artifactor({
  llm: openai,
  timeout: 60000 // 60 seconds
});
```

**CircularDependencyError in subscriptions**
```typescript
// Avoid circular references
// Good: A → B → C
// Bad:  A → B → A
```

## Getting Help

- **[API Reference](../api/)** - Complete method documentation
- **[Troubleshooting Guide](../troubleshooting.md)** - Common issues and solutions
- **[Examples](../examples/)** - Real-world usage patterns
- **[GitHub Issues](https://github.com/artifactor/artifactor/issues)** - Bug reports and feature requests

## Summary

You've learned how to:
- ✅ Install and configure Artifactor with your LLM
- ✅ Create templates with schemas and AI instructions  
- ✅ Generate structured documents from natural language
- ✅ Use direct field manipulation and AI suggestions
- ✅ Track changes with version history
- ✅ Connect documents with subscriptions
- ✅ Build event-driven workflows

You're now ready to build powerful AI-assisted document generation into your applications!

---

**Next**: [Template Creation Guide](./templates.md) - Learn advanced template design patterns