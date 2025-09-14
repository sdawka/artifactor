# Artifactor

> AI-powered TypeScript library for creating structured documents from unstructured input

Transform conversations, notes, and raw text into structured artifacts using intelligent agents and customizable templates. Perfect for generating resumes, forms, reports, and any structured content with AI assistance.

[![npm version](https://badge.fury.io/js/artifactor.svg)](https://www.npmjs.com/package/artifactor)
[![TypeScript](https://img.shields.io/badge/TypeScript-5.0+-blue.svg)](https://www.typescriptlang.org/)
[![Node.js](https://img.shields.io/badge/Node.js-16+-green.svg)](https://nodejs.org/)
[![License: MIT](https://img.shields.io/badge/License-MIT-yellow.svg)](https://opensource.org/licenses/MIT)

## Features

- 🤖 **AI-Powered Content Generation** - Transform unstructured text into structured documents
- 📋 **Template-Based Schema System** - Define document structure with validation rules
- 🔄 **Event-Driven Architecture** - Real-time updates and reactive workflows
- 🌐 **LLM-Agnostic Design** - Works with OpenAI, Anthropic, local models, and custom providers
- 📚 **Version History** - Complete audit trail with rollback capability
- 🔗 **Multi-Artifact Workflows** - Link documents with automatic cross-updates
- ⚡ **Cross-Platform** - Node.js and browser compatibility
- 🎯 **Type-Safe** - Full TypeScript support with strict validation

## Quick Start

### Installation

```bash
npm install artifactor
```

### Basic Usage

```typescript
import { Artifactor } from 'artifactor';

// Use with any OpenAI-compatible LLM client
const artifactor = new Artifactor({
  llm: openaiClient, // or anthropicClient, localModel, etc.
  model: 'gpt-4',
  temperature: 0.7
});

// Define a template for resumes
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
    role: "Expert resume writer with 10+ years of experience",
    guidelines: [
      "Focus on quantifiable achievements",
      "Use active voice and strong action verbs",
      "Tailor content to highlight relevant skills"
    ]
  },
  completion: {
    evaluate: (instance) => ({
      complete: !!(instance.data.header?.name && instance.data.header?.email),
      percentage: Object.keys(instance.data).length * 25,
      missing: [],
      suggestions: []
    })
  }
};

// Create an AI agent with the template
const resumeAgent = artifactor.createAgent(resumeTemplate);

// Generate a resume from conversation
const resume = await resumeAgent.create();
await resume.update(`
  Hi, I'm Sarah Johnson. I've been a software engineer for 8 years, 
  starting at Microsoft and now at Google as a Staff Engineer. 
  I've built systems serving millions of users and led several teams.
`);

console.log(resume.get()); // Structured resume data
console.log(resume.getStatus()); // Completion status and suggestions
```

## Documentation

- 📖 **[API Reference](docs/api/)** - Complete API documentation with examples
- 🚀 **[Getting Started Guide](docs/guides/getting-started.md)** - Detailed onboarding tutorial
- 📋 **[Template Creation](docs/guides/templates.md)** - Schema design and best practices
- ⚡ **[Event System](docs/guides/events.md)** - Reactive updates and subscriptions
- 💡 **[Examples](examples/)** - Real-world usage patterns and integrations
- 🔧 **[Troubleshooting](docs/troubleshooting.md)** - Common issues and solutions

## Core Concepts

### Templates & Schemas
Define document structure with JSON Schema-like syntax plus AI instructions:

```typescript
const template = {
  schema: { /* Document structure */ },
  instructions: { /* AI guidance */ },
  completion: { /* Validation rules */ },
  quality: { /* Quality metrics */ }
};
```

### AI Agents
Embody template expertise for creating and managing artifacts:

```typescript
const agent = artifactor.createAgent(template);
const artifact = await agent.create(initialData);
```

### Artifact Instances
Live documents with AI-assisted editing:

```typescript
await artifact.update("Make this more professional");
await artifact.set("skills", ["JavaScript", "TypeScript", "AI"]);
const data = artifact.get("experience");
```

### Multi-Artifact Workflows
Connect documents with reactive subscriptions:

```typescript
// Cover letter updates when resume changes
coverLetter.subscribe(resume, {
  fields: ['experience', 'skills'],
  autoUpdate: true
});
```

## Examples

### Resume Generation
```typescript
// Transform casual conversation into professional resume
const resume = await resumeAgent.create();
await resume.update("I worked at Google for 3 years doing ML...");
```

### Form Completion
```typescript
// Fill out application forms from documents
const application = await formAgent.create();
await application.update(resumeData);
```

### Content Structuring
```typescript
// Organize research notes into structured reports
const report = await reportAgent.create();
await report.update(rawResearchNotes);
```

## LLM Provider Examples

### OpenAI
```typescript
import { OpenAI } from 'openai';

const artifactor = new Artifactor({
  llm: new OpenAI({ apiKey: process.env.OPENAI_API_KEY }),
  model: 'gpt-4'
});
```

### Anthropic Claude
```typescript
import { Anthropic } from '@anthropic-ai/sdk';

const artifactor = new Artifactor({
  llm: new Anthropic({ apiKey: process.env.ANTHROPIC_API_KEY }),
  model: 'claude-3-sonnet-20240229'
});
```

### Custom/Local Models
```typescript
// Any OpenAI-compatible client
const artifactor = new Artifactor({
  llm: customLLMClient,
  model: 'local-model'
});
```

## Advanced Features

- **Version History**: Complete change tracking with rollback capability
- **Event System**: React to document changes in real-time
- **Subscriptions**: Automatic cross-document updates
- **Quality Metrics**: Built-in content quality assessment
- **Error Handling**: Graceful failure recovery and retry logic
- **Performance**: Optimized for large documents and complex workflows

## Requirements

- **Node.js**: 16.0.0 or higher
- **TypeScript**: 5.0.0 or higher (for TypeScript projects)
- **LLM Provider**: Any OpenAI-compatible API client

## Browser Support

Artifactor works in modern browsers with bundlers like Webpack, Vite, or Parcel:

```typescript
import { Artifactor } from 'artifactor';
// Full functionality available in browser environments
```

## Contributing

We welcome contributions! Please see our [Contributing Guide](CONTRIBUTING.md) for details on:

- Development setup and workflow
- Code standards and best practices  
- Testing and documentation requirements
- Pull request and review process

## License

MIT License - see [LICENSE](LICENSE) file for details.

## Support

- 📖 **Documentation**: [Complete API Reference](docs/)
- 💬 **Discussions**: [GitHub Discussions](https://github.com/artifactor/artifactor/discussions)
- 🐛 **Issues**: [GitHub Issues](https://github.com/artifactor/artifactor/issues)
- 📧 **Email**: support@artifactor.dev

## Changelog

See [CHANGELOG.md](CHANGELOG.md) for version history and migration guides.

---

**Built with ❤️ for developers who want to harness AI for structured content creation.**