# Artifactor Class

The main factory class that manages LLM client configuration and creates AI agents.

## Constructor

### `new Artifactor(config: ArtifactorConfig)`

Creates a new Artifactor instance with LLM client configuration.

**Parameters:**
- `config.llm` - Any OpenAI-compatible LLM client
- `config.model?` - Model name (optional, default: 'gpt-4')
- `config.temperature?` - Sampling temperature 0-1 (optional, default: 0.7)
- `config.maxTokens?` - Maximum tokens per request (optional)
- `config.timeout?` - Request timeout in milliseconds (optional)

**Example:**
```typescript
import { Artifactor } from 'artifactor';
import { OpenAI } from 'openai';

const artifactor = new Artifactor({
  llm: new OpenAI({ apiKey: process.env.OPENAI_API_KEY }),
  model: 'gpt-4',
  temperature: 0.7,
  maxTokens: 2000,
  timeout: 30000
});
```

## Methods

### `createAgent(template: TemplateConfig): Agent`

Creates an AI agent that embodies the expertise defined in the template.

**Parameters:**
- `template` - Template configuration with schema, instructions, and completion criteria

**Returns:** `Agent` instance bound to the template

**Example:**
```typescript
const resumeTemplate = {
  schema: {
    type: 'object',
    properties: {
      header: {
        type: 'object',
        properties: {
          name: { type: 'string', required: true },
          email: { type: 'string', required: true }
        }
      }
    }
  },
  instructions: {
    role: "Expert resume writer",
    guidelines: ["Focus on achievements", "Use active voice"]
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

const agent = artifactor.createAgent(resumeTemplate);
```

### `on<T>(event: string, listener: EventListener<T>): void`

Registers a global event listener for all agents and artifacts created by this Artifactor.

**Parameters:**
- `event` - Event name to listen for
- `listener` - Function to call when event is emitted

**Example:**
```typescript
artifactor.on('artifact:created', (event) => {
  console.log(`New artifact created: ${event.artifactId}`);
});

artifactor.on('artifact:completed', (event) => {
  console.log('Artifact reached completion!');
});
```

### `off<T>(event: string, listener: EventListener<T>): void`

Removes a global event listener.

**Parameters:**
- `event` - Event name to stop listening for
- `listener` - Previously registered listener function

**Example:**
```typescript
const handler = (event) => console.log(event);
artifactor.on('artifact:updated', handler);
// Later...
artifactor.off('artifact:updated', handler);
```

## Configuration Options

### LLM Client Compatibility

Artifactor works with any client that implements the OpenAI chat completion interface:

```typescript
interface LLMClient {
  chat: {
    completions: {
      create(params: {
        model: string;
        messages: Array<{ role: string; content: string }>;
        temperature?: number;
        max_tokens?: number;
      }): Promise<{
        choices: Array<{
          message: { content: string };
        }>;
      }>;
    };
  };
}
```

### Supported Providers

**OpenAI:**
```typescript
import { OpenAI } from 'openai';
const artifactor = new Artifactor({
  llm: new OpenAI({ apiKey: 'your-key' })
});
```

**Anthropic:**
```typescript
import { Anthropic } from '@anthropic-ai/sdk';
const artifactor = new Artifactor({
  llm: new Anthropic({ apiKey: 'your-key' })
});
```

**Custom/Local Models:**
```typescript
const customClient = {
  chat: {
    completions: {
      create: async (params) => {
        // Your custom implementation
        return { choices: [{ message: { content: 'response' } }] };
      }
    }
  }
};

const artifactor = new Artifactor({ llm: customClient });
```

## Event System

The Artifactor instance acts as a global event bus for all agents and artifacts it creates.

### Global Events

- `artifact:created` - When any agent creates a new artifact
- `artifact:updated` - When any artifact is modified
- `artifact:completed` - When any artifact reaches completion
- `agent:created` - When a new agent is instantiated
- `llm:processing` - When any LLM request starts
- `llm:response` - When any LLM request completes
- `error` - When any error occurs in the system

### Event Payload Structure

```typescript
interface ArtifactEvent {
  type: string;
  timestamp: number;
  artifactId: string;
  payload: any;
}
```

**Example of comprehensive event handling:**
```typescript
// Monitor all system activity
artifactor.on('artifact:created', (event) => {
  console.log(`📄 New artifact: ${event.artifactId}`);
});

artifactor.on('llm:processing', (event) => {
  console.log(`🤖 AI processing: ${event.payload.purpose}`);
});

artifactor.on('error', (event) => {
  console.error(`❌ Error in ${event.artifactId}:`, event.payload.error);
});
```

## Error Handling

### Common Errors

**LLMError** - Issues with LLM client communication:
```typescript
try {
  const agent = artifactor.createAgent(template);
} catch (error) {
  if (error instanceof LLMError) {
    console.log('LLM communication failed:', error.originalError);
  }
}
```

**ValidationError** - Template configuration issues:
```typescript
try {
  const agent = artifactor.createAgent(invalidTemplate);
} catch (error) {
  if (error instanceof ValidationError) {
    console.log('Template validation failed:', error.violations);
  }
}
```

### Error Recovery

```typescript
const artifactor = new Artifactor({
  llm: primaryLLM,
  // Configure retry and fallback behavior
  timeout: 30000,
  retries: 3
});

// Handle errors gracefully
artifactor.on('error', async (event) => {
  if (event.payload.error instanceof LLMError) {
    // Could switch to fallback provider
    console.log('Switching to fallback LLM...');
  }
});
```

## Best Practices

### Configuration
- Always set appropriate timeouts for your use case
- Use environment variables for API keys
- Configure temperature based on desired creativity (0.1 for factual, 0.7-0.9 for creative)

### Performance
- Reuse Artifactor instances across your application
- Set reasonable maxTokens limits to control costs
- Use event listeners for monitoring and debugging

### Error Handling
- Always wrap agent creation in try-catch blocks
- Implement retry logic for transient LLM failures
- Monitor global error events for system health

## Related Documentation

- **[Template Class](./template.md)** - Schema and instruction configuration
- **[Agent Class](./agent.md)** - AI-powered artifact creation
- **[ArtifactInstance Class](./instance.md)** - Document manipulation and updates
- **[Getting Started Guide](../guides/getting-started.md)** - Complete setup tutorial