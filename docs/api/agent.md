# Agent Class

AI-powered entity that embodies template expertise for creating and managing artifacts.

## Overview

Agents are created by the Artifactor class and bound to a specific template. They act as intelligent intermediaries between raw user input and structured artifacts, using AI to understand intent and generate appropriate content.

## Creation

Agents are created through the Artifactor factory:

```typescript
const artifactor = new Artifactor({ llm: openaiClient });
const agent = artifactor.createAgent(templateConfig);
```

## Properties

### `readonly template: Template`

The template this agent is bound to, containing schema, instructions, and completion criteria.

**Example:**
```typescript
console.log(agent.template.schema);      // Document structure
console.log(agent.template.instructions); // AI guidance
```

## Methods

### `create(initialData?: any): Promise<ArtifactInstance>`

Creates a new artifact instance, optionally with initial data.

**Parameters:**
- `initialData?` - Optional starting data for the artifact

**Returns:** Promise that resolves to a new `ArtifactInstance`

**Example:**
```typescript
// Create empty artifact
const resume = await agent.create();

// Create with initial data
const resume = await agent.create({
  header: {
    name: "John Doe",
    email: "john@example.com"
  }
});

console.log(resume.id);      // Unique artifact ID
console.log(resume.data);    // Current artifact data
console.log(resume.getStatus()); // Completion status
```

### `on<T>(event: string, listener: EventListener<T>): void`

Registers an event listener for this agent's artifacts.

**Parameters:**
- `event` - Event name to listen for
- `listener` - Function to call when event is emitted

**Agent-Specific Events:**
- `artifact:created` - When this agent creates a new artifact
- `artifact:updated` - When any of this agent's artifacts is modified
- `artifact:completed` - When any of this agent's artifacts reaches completion

**Example:**
```typescript
agent.on('artifact:created', (event) => {
  console.log(`Agent created artifact: ${event.artifactId}`);
});

agent.on('artifact:completed', (event) => {
  console.log('Artifact completed!', event.payload.status);
});
```

### `off<T>(event: string, listener: EventListener<T>): void`

Removes an event listener from this agent.

**Parameters:**
- `event` - Event name to stop listening for  
- `listener` - Previously registered listener function

**Example:**
```typescript
const handler = (event) => console.log(event);
agent.on('artifact:updated', handler);
// Later...
agent.off('artifact:updated', handler);
```

## AI Processing

### How Agents Work

Agents use the template's instructions to guide AI processing:

1. **Context Building** - Combines template instructions with current artifact state
2. **AI Processing** - Sends context to LLM for content generation/modification
3. **Schema Validation** - Ensures AI output matches template schema
4. **Quality Assessment** - Evaluates content against quality metrics
5. **Event Emission** - Notifies listeners of changes

### Template Expertise

The agent embodies the expertise defined in its template:

```typescript
const resumeTemplate = {
  instructions: {
    role: "Expert resume writer with 15+ years of experience",
    guidelines: [
      "Focus on quantifiable achievements over job duties",
      "Use strong action verbs and active voice",
      "Tailor content to highlight relevant skills",
      "Ensure consistent formatting throughout"
    ],
    examples: [
      {
        input: "I worked at Google for 3 years",
        output: {
          company: "Google",
          position: "Software Engineer",
          duration: "2020-2023",
          achievements: [
            "Developed scalable microservices serving 1M+ daily users",
            "Reduced API response time by 40% through optimization"
          ]
        }
      }
    ]
  }
};

const resumeAgent = artifactor.createAgent(resumeTemplate);
```

## Usage Patterns

### Basic Artifact Creation

```typescript
// Resume generation agent
const resumeAgent = artifactor.createAgent(resumeTemplate);

// Create and populate resume
const resume = await resumeAgent.create();
await resume.update(`
  I'm Sarah Johnson, a software engineer with 8 years experience.
  I started at Microsoft, worked up to senior dev, then joined Google as Staff Engineer.
  I've built systems serving millions of users and led several teams.
`);

console.log(resume.get()); // Structured resume data
```

### Form Completion Agent

```typescript
const formTemplate = {
  schema: {
    type: 'object',
    properties: {
      personalInfo: {
        type: 'object',
        properties: {
          fullName: { type: 'string', required: true },
          dateOfBirth: { type: 'string' },
          address: { type: 'string', required: true }
        }
      },
      employment: {
        type: 'object',
        properties: {
          currentEmployer: { type: 'string' },
          position: { type: 'string' },
          annualIncome: { type: 'number' }
        }
      }
    }
  },
  instructions: {
    role: "Form completion specialist",
    guidelines: [
      "Extract information accurately from provided documents",
      "Format dates consistently (YYYY-MM-DD)",
      "Verify required fields are completed"
    ]
  }
};

const formAgent = artifactor.createAgent(formTemplate);
const application = await formAgent.create();

// Fill form from resume data
await application.update(resumeData);
```

### Content Structuring Agent

```typescript
const reportTemplate = {
  schema: {
    type: 'object',
    properties: {
      executive_summary: { type: 'text', required: true },
      findings: {
        type: 'array',
        items: {
          type: 'object',
          properties: {
            category: { type: 'string' },
            description: { type: 'text' },
            impact: { type: 'string' },
            recommendations: { type: 'array', items: { type: 'string' } }
          }
        }
      },
      conclusion: { type: 'text', required: true }
    }
  },
  instructions: {
    role: "Senior business analyst with expertise in report writing",
    guidelines: [
      "Structure findings logically by category",
      "Quantify impact where possible",
      "Provide actionable recommendations",
      "Write executive summary last, covering key points"
    ]
  }
};

const reportAgent = artifactor.createAgent(reportTemplate);
const report = await reportAgent.create();

// Transform raw research into structured report
await report.update(rawResearchNotes);
```

## Advanced Usage

### Multi-Step Artifact Creation

```typescript
// Create artifact with iterative refinement
const article = await agent.create();

// Step 1: Basic structure
await article.update("Write an article about TypeScript benefits");

// Step 2: Add specific examples
await article.set('examples', [
  'Type safety prevents runtime errors',
  'Better IDE support and autocomplete',
  'Easier refactoring of large codebases'
]);

// Step 3: Get AI suggestions for improvement
const questions = await article.getQuestions();
console.log('AI suggestions:', questions);
// e.g., ["Would you like to add performance comparisons?", 
//        "Should we include migration strategies?"]
```

### Agent Specialization

```typescript
// Create specialized agents for different contexts
const technicalResumeAgent = artifactor.createAgent({
  ...baseResumeTemplate,
  instructions: {
    ...baseResumeTemplate.instructions,
    guidelines: [
      ...baseResumeTemplate.instructions.guidelines,
      "Emphasize technical skills and programming languages",
      "Include specific technologies and frameworks used",
      "Quantify system scale and performance improvements"
    ]
  }
});

const executiveResumeAgent = artifactor.createAgent({
  ...baseResumeTemplate,
  instructions: {
    ...baseResumeTemplate.instructions,
    guidelines: [
      ...baseResumeTemplate.instructions.guidelines,
      "Focus on leadership achievements and business impact",
      "Highlight strategic initiatives and team building",
      "Emphasize revenue growth and cost savings"
    ]
  }
});
```

### Event-Driven Workflows

```typescript
// Set up workflow automation
const resumeAgent = artifactor.createAgent(resumeTemplate);
const coverLetterAgent = artifactor.createAgent(coverLetterTemplate);

// When resume is completed, suggest cover letter creation
resumeAgent.on('artifact:completed', async (event) => {
  console.log('Resume completed! Creating matching cover letter...');
  
  const coverLetter = await coverLetterAgent.create();
  
  // Use resume data to populate cover letter
  const resumeData = event.payload.artifactData;
  await coverLetter.update(`Create a cover letter for: ${resumeData.header.name}`);
  
  // Link them for automatic updates
  coverLetter.subscribe(event.payload.artifact, {
    fields: ['header', 'experience', 'skills'],
    autoUpdate: true
  });
});
```

### Quality Monitoring

```typescript
// Monitor content quality across all artifacts
agent.on('artifact:updated', (event) => {
  const status = event.payload.status;
  
  if (status.quality < 0.7) {
    console.warn(`Low quality content detected (${status.quality})`);
    
    // Could trigger automatic improvement
    // or flag for human review
  }
});

// Track completion rates
let totalArtifacts = 0;
let completedArtifacts = 0;

agent.on('artifact:created', () => totalArtifacts++);
agent.on('artifact:completed', () => {
  completedArtifacts++;
  console.log(`Completion rate: ${completedArtifacts}/${totalArtifacts}`);
});
```

## Error Handling

### Agent Creation Errors

```typescript
try {
  const agent = artifactor.createAgent(template);
} catch (error) {
  if (error instanceof ValidationError) {
    console.error('Template validation failed:', error.violations);
  } else if (error instanceof LLMError) {
    console.error('LLM client issue:', error.originalError);
  }
}
```

### Artifact Creation Errors

```typescript
try {
  const artifact = await agent.create(initialData);
} catch (error) {
  if (error instanceof ValidationError) {
    console.error('Initial data validation failed:', error.violations);
  } else if (error instanceof LLMError) {
    console.error('AI processing failed:', error.originalError);
    // Could retry with different parameters
  }
}
```

### Graceful Degradation

```typescript
// Handle LLM failures gracefully
agent.on('error', async (event) => {
  if (event.payload.error instanceof LLMError) {
    console.log('AI processing failed, using fallback...');
    
    // Could use simpler text processing
    // or queue for later retry
    const artifact = event.payload.artifact;
    await artifact.set('_processingStatus', 'manual_review_needed');
  }
});
```

## Performance Considerations

### Agent Reuse

```typescript
// Good: Reuse agents for multiple artifacts
const agent = artifactor.createAgent(template);
const artifacts = await Promise.all([
  agent.create(data1),
  agent.create(data2),
  agent.create(data3)
]);

// Avoid: Creating new agents unnecessarily
// This is wasteful and loses event listeners
const agent1 = artifactor.createAgent(template);
const agent2 = artifactor.createAgent(template); // Unnecessary
```

### Batch Processing

```typescript
// Process multiple artifacts efficiently
const agent = artifactor.createAgent(template);
const inputData = [data1, data2, data3, data4];

// Create artifacts in parallel
const artifacts = await Promise.all(
  inputData.map(data => agent.create(data))
);

// Update them in parallel too
await Promise.all(
  artifacts.map((artifact, i) => 
    artifact.update(additionalData[i])
  )
);
```

## Best Practices

### Template Design
- Create focused, specialized agents rather than general-purpose ones
- Include rich examples in template instructions
- Define clear completion criteria and quality metrics

### Event Management
- Set up event listeners before creating artifacts
- Clean up listeners when agents are no longer needed
- Use events for workflow automation and monitoring

### Error Recovery
- Always handle LLM errors gracefully
- Implement retry logic for transient failures
- Provide fallback mechanisms for critical workflows

### Performance
- Reuse agents across multiple artifacts
- Process artifacts in parallel when possible
- Monitor AI processing times and adjust parameters

## Related Documentation

- **[Artifactor Class](./artifactor.md)** - Creating and configuring agents
- **[Template Class](./template.md)** - Template design and validation
- **[ArtifactInstance Class](./instance.md)** - Working with created artifacts
- **[Event System Guide](../guides/events.md)** - Advanced event patterns
- **[Multi-Artifact Workflows](../examples/advanced/)** - Complex usage patterns