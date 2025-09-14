# Artifactor Examples

This directory contains practical examples demonstrating how to use the Artifactor NPM package for AI-powered artifact creation.

## Quick Start

1. Install dependencies:
```bash
npm install tsx  # For running TypeScript directly
```

2. Run the basic demo:
```bash
npx tsx basic-resume-demo.ts
```

## What the Demo Demonstrates

The `basic-resume-demo.ts` shows all the core Artifactor functionality:

### ✅ **Working Features Demonstrated:**

1. **Artifactor Factory Pattern**
   - Creating an Artifactor instance with LLM client configuration
   - Using mock LLM client for testing (no API keys required)

2. **Template-Based Schema Definition**
   - Complex nested object schemas (header, experience, skills)
   - Required field validation
   - Custom completion criteria
   - AI instructions for content generation

3. **AI-Powered Content Processing**
   - Converting unstructured conversation into structured resume data
   - Mock LLM responses that simulate real AI behavior
   - Context-aware content extraction

4. **Direct Field Manipulation**
   - Setting specific fields with `set()` method
   - Getting data with `get()` method
   - Type-safe field access

5. **Version History Management**
   - Automatic version tracking for all changes
   - Different change types (initial, ai_update, manual_edit)
   - Immutable version history

6. **Event-Driven Architecture**
   - Field change events with detailed payload
   - Event listener registration
   - Real-time notifications

7. **Status Tracking**
   - Completion percentage calculation
   - Missing field identification
   - Helpful suggestions for improvement

## Sample Output

When you run the demo, you'll see:

```
🚀 Starting Artifactor Demo

1️⃣ Creating Artifactor instance...
✅ Artifactor created

2️⃣ Defining resume template...
✅ Resume template defined

3️⃣ Creating agent and resume artifact...
📄 Resume ID: artifact_1757488428969_kt3mo95d6
📊 Initial status: {
  complete: false,
  percentage: 0,
  missing: [ 'name', 'email', 'work experience' ]
}

4️⃣ Processing career conversation...
🤖 LLM called with: Current data: {}
✅ Resume updated with AI processing
📋 Resume data: {
  "header": {
    "name": "Sarah Johnson",
    "email": "sarah.j@email.com",
    "phone": "555-123-4567",
    "summary": "Senior Software Engineer with 8 years of experience..."
  },
  "experience": [
    {
      "company": "Microsoft",
      "position": "Senior Software Developer",
      "duration": "2016-2020",
      "achievements": ["Built web applications serving 500K+ users", ...]
    }
  ],
  "skills": ["JavaScript", "Python", "Distributed Systems", "Team Leadership"]
}

🎉 Demo completed successfully! All core functionality working.
```

## Real LLM Integration

To use with a real LLM client (OpenAI, Anthropic, etc.), replace the `mockLLM` with:

```typescript
import { OpenAI } from 'openai';

const openai = new OpenAI({
  apiKey: process.env.OPENAI_API_KEY
});

const artifactor = new Artifactor({
  llm: openai,  // Real LLM client
  model: 'gpt-4',
  temperature: 0.7
});
```

## Key Architecture Patterns

### **Template-Driven Development**
- Define schema structure first
- Add AI instructions for content generation
- Set completion criteria and quality metrics

### **Event-Driven Updates**
- Listen for field changes and lifecycle events
- Build reactive applications with real-time updates
- Handle cross-artifact dependencies

### **Version Management**
- Automatic immutable version history
- Rollback capability for any version
- Metadata tracking for all changes

### **Type Safety**
- Full TypeScript support with strict mode
- Generic types for schema validation
- Compile-time safety for all operations

## Production Considerations

- **API Keys**: Store LLM API keys securely in environment variables
- **Error Handling**: Implement retry logic and fallback strategies
- **Rate Limiting**: Configure appropriate rate limits for LLM APIs
- **Caching**: Enable caching for repeated operations
- **Monitoring**: Use event system for observability and debugging

## Next Steps

- Try modifying the resume template schema
- Create your own templates for different document types
- Experiment with different LLM clients
- Build multi-artifact workflows with subscriptions
- Add custom validation and quality metrics

The Artifactor package is designed to make AI-powered document creation simple, type-safe, and inevitable to use correctly.