# ArtifactInstance Class

Live document with AI-assisted editing, version history, and subscription capabilities.

## Overview

ArtifactInstance represents a mutable document that can be updated using AI assistance. Each instance maintains complete version history, emits events during changes, and can be connected to other artifacts through subscriptions.

## Properties

### `readonly id: string`

Unique identifier for this artifact instance.

**Example:**
```typescript
const artifact = await agent.create();
console.log(artifact.id); // "artifact_1757488428969_kt3mo95d6"
```

### `readonly data: any`

Current structured data of the artifact, validated against the template schema.

**Example:**
```typescript
console.log(artifact.data);
// {
//   header: { name: "John Doe", email: "john@example.com" },
//   experience: [...],
//   skills: [...]
// }
```

### `readonly version: number`

Current version number (increments with each change).

**Example:**
```typescript
console.log(artifact.version); // 3
```

### `readonly history: VersionEntry[]`

Complete version history with metadata for each change.

**Example:**
```typescript
artifact.history.forEach(entry => {
  console.log(`v${entry.version}: ${entry.changeType} at ${new Date(entry.timestamp)}`);
});
// v1: initial at Mon Sep 10 2025 02:00:00
// v2: ai_update at Mon Sep 10 2025 02:01:30
// v3: manual_edit at Mon Sep 10 2025 02:03:15
```

### `readonly status: ArtifactStatus`

Current completion status, quality score, and suggestions.

**Example:**
```typescript
console.log(artifact.status);
// {
//   complete: false,
//   percentage: 75,
//   quality: 0.8,
//   missing: ["skills"],
//   suggestions: ["Add technical skills to complete profile"]
// }
```

## Core Methods

### `update(input: string): Promise<void>`

AI-powered update using natural language input.

**Parameters:**
- `input` - Natural language description of desired changes

**Example:**
```typescript
// Transform conversation into structured data
await artifact.update(`
  I'm a senior software engineer with 8 years of experience.
  I worked at Microsoft from 2016-2020, then Google from 2020-present.
  My main skills are JavaScript, Python, and distributed systems.
`);

// Make targeted improvements
await artifact.update("Make the experience section more professional and quantify achievements");

// Add new information
await artifact.update("Add a section about my leadership experience managing 5 developers");
```

### `set(path: string, value: any): Promise<void>`

Direct field assignment with AI coherence checking.

**Parameters:**
- `path` - Dot notation path to field (supports array indices)
- `value` - New value for the field

**Example:**
```typescript
// Set simple fields
await artifact.set('header.name', 'Jane Smith');
await artifact.set('header.email', 'jane@example.com');

// Set complex objects
await artifact.set('header', {
  name: 'Jane Smith',
  email: 'jane@example.com',
  phone: '555-0123'
});

// Work with arrays
await artifact.set('skills', ['JavaScript', 'TypeScript', 'React']);
await artifact.set('skills[1]', 'Node.js'); // Replace TypeScript with Node.js

// Set nested array items
await artifact.set('experience[0].achievements', [
  'Led development of microservices architecture',
  'Reduced system latency by 45%',
  'Mentored 3 junior developers'
]);
```

### `get(path?: string): any`

Retrieve data from the artifact.

**Parameters:**
- `path?` - Optional dot notation path to specific field

**Returns:** Requested data or entire artifact if no path specified

**Example:**
```typescript
// Get entire artifact
const allData = artifact.get();

// Get specific fields
const name = artifact.get('header.name');
const firstJob = artifact.get('experience[0]');
const skills = artifact.get('skills');

// Check if field exists
if (artifact.get('header.photo')) {
  console.log('Profile photo is set');
}
```

### `getQuestions(): Promise<string[]>`

AI-generated suggestions for improving or completing the artifact.

**Returns:** Array of contextual questions and suggestions

**Example:**
```typescript
const questions = await artifact.getQuestions();
console.log(questions);
// [
//   "Would you like to add specific technologies you used at Google?",
//   "Can you quantify the impact of your work with metrics?",
//   "Should we include any relevant certifications or education?",
//   "Would you like to add a professional summary section?"
// ]

// Use suggestions to guide further updates
for (const question of questions) {
  console.log(`Suggestion: ${question}`);
  // Could prompt user or automatically implement improvements
}
```

### `getStatus(): ArtifactStatus`

Get current completion status and quality assessment.

**Returns:** Status object with completion info and quality metrics

**Example:**
```typescript
const status = artifact.getStatus();

console.log(`Completion: ${status.percentage}%`);
console.log(`Quality Score: ${status.quality}`);

if (!status.complete) {
  console.log('Missing:', status.missing.join(', '));
  console.log('Suggestions:', status.suggestions);
}

if (status.qualityDetails) {
  console.log('Quality breakdown:');
  status.qualityDetails.desirable.forEach(metric => {
    console.log(`  ${metric.name}: ${metric.score}`);
  });
}
```

## Subscription Methods

### `subscribe(target: ArtifactInstance, options?: SubscriptionOptions): void`

Create a reactive subscription to another artifact's changes.

**Parameters:**
- `target` - Artifact to subscribe to
- `options?` - Optional subscription configuration

**Options:**
```typescript
interface SubscriptionOptions {
  fields?: string[];          // Only listen to specific fields
  autoUpdate?: boolean;       // Automatically apply relevant changes
  filter?: (sourceData: any, targetData: any) => boolean; // Custom change filter
}
```

**Example:**
```typescript
const resume = await resumeAgent.create();
const coverLetter = await coverLetterAgent.create();

// Basic subscription - cover letter updates when resume changes
coverLetter.subscribe(resume);

// Field-specific subscription
coverLetter.subscribe(resume, {
  fields: ['header', 'experience', 'skills']
});

// Auto-update subscription
coverLetter.subscribe(resume, {
  fields: ['header.name', 'header.email'],
  autoUpdate: true  // Automatically sync contact info
});

// Conditional subscription
coverLetter.subscribe(resume, {
  autoUpdate: true,
  filter: (resumeData, coverLetterData) => {
    // Only update if resume is complete
    return resume.getStatus().complete;
  }
});
```

### `unsubscribe(target: ArtifactInstance): void`

Remove subscription to another artifact.

**Parameters:**
- `target` - Artifact to stop subscribing to

**Example:**
```typescript
coverLetter.subscribe(resume);
// Later...
coverLetter.unsubscribe(resume);
```

## Version Management

### `markRevision(label?: string): void`

Mark the current version as an important revision.

**Parameters:**
- `label?` - Optional label for this revision

**Example:**
```typescript
// Mark important milestones
artifact.markRevision('Initial Draft');
await artifact.update('...');
artifact.markRevision('Client Review Version');
await artifact.update('...');
artifact.markRevision('Final Version');
```

### `rollback(version: number): void`

Rollback to a previous version.

**Parameters:**
- `version` - Version number to rollback to

**Example:**
```typescript
console.log(`Current version: ${artifact.version}`); // 5

// Rollback to earlier version
artifact.rollback(3);

console.log(`Rolled back to version: ${artifact.version}`); // 3
console.log(artifact.data); // Data from version 3
```

### `getHistory(): VersionEntry[]`

Get complete version history.

**Returns:** Array of version entries with metadata

**Example:**
```typescript
const history = artifact.getHistory();

history.forEach(entry => {
  console.log(`Version ${entry.version}:`);
  console.log(`  Type: ${entry.changeType}`);
  console.log(`  Time: ${new Date(entry.timestamp).toLocaleString()}`);
  
  if (entry.metadata?.prompt) {
    console.log(`  Prompt: ${entry.metadata.prompt}`);
  }
  
  if (entry.metadata?.userId) {
    console.log(`  User: ${entry.metadata.userId}`);
  }
});
```

## Event Methods

### `on<T>(event: string, listener: EventListener<T>): void`

Register an event listener for this artifact.

**Artifact Events:**
- `field:change` - When any field changes
- `update:before` - Before AI processing starts
- `update:after` - After AI processing completes
- `complete` - When artifact reaches completion
- `quality:improved` - When quality score increases
- `subscription:triggered` - When subscription updates this artifact

**Example:**
```typescript
// Monitor field changes
artifact.on('field:change', (event) => {
  console.log(`Field ${event.field} changed:`);
  console.log(`  From: ${JSON.stringify(event.oldValue)}`);
  console.log(`  To: ${JSON.stringify(event.newValue)}`);
  console.log(`  AI Refined: ${event.aiRefined}`);
});

// Track AI processing
artifact.on('update:before', (event) => {
  console.log('AI processing started...');
});

artifact.on('update:after', (event) => {
  console.log('AI processing completed');
  console.log('Changes:', Object.keys(event.changes));
});

// Celebrate completion
artifact.on('complete', (event) => {
  console.log('🎉 Artifact completed!');
  console.log('Final status:', event.status);
});
```

### `off<T>(event: string, listener: EventListener<T>): void`

Remove an event listener.

**Example:**
```typescript
const handler = (event) => console.log(event);
artifact.on('field:change', handler);
// Later...
artifact.off('field:change', handler);
```

## Advanced Usage Patterns

### Iterative Refinement

```typescript
const article = await agent.create();

// Step 1: Create basic structure
await article.update("Write an article about TypeScript benefits");

// Step 2: Add depth
await article.update("Expand the performance section with specific benchmarks");

// Step 3: Polish
await article.update("Make the tone more conversational and add practical examples");

// Step 4: Final review
const questions = await article.getQuestions();
// Address remaining suggestions...
```

### Batch Operations

```typescript
// Multiple updates in sequence
await artifact.set('header.name', 'John Smith');
await artifact.set('header.title', 'Senior Developer');
await artifact.set('header.location', 'San Francisco, CA');

// Or use update for related changes
await artifact.update(`
  Update the header with:
  - Name: John Smith  
  - Title: Senior Developer
  - Location: San Francisco, CA
`);
```

### Conditional Logic

```typescript
const status = artifact.getStatus();

if (status.percentage < 50) {
  await artifact.update("Focus on completing the basic required information");
} else if (status.quality < 0.7) {
  await artifact.update("Improve the quality by adding specific examples and quantifiable achievements");
} else if (!status.complete) {
  // Use AI suggestions to guide completion
  const questions = await artifact.getQuestions();
  await artifact.update(`Address these areas: ${questions.join(', ')}`);
}
```

### Template Field Access

```typescript
// Check what fields are defined in template
const schema = artifact.template.schema;
const requiredFields = Object.entries(schema.properties)
  .filter(([key, field]) => field.required)
  .map(([key]) => key);

console.log('Required fields:', requiredFields);

// Ensure all required fields are set
for (const field of requiredFields) {
  if (!artifact.get(field)) {
    await artifact.update(`Please add information for the ${field} field`);
  }
}
```

## Subscription Workflows

### Master-Detail Pattern

```typescript
// Master document
const projectPlan = await planAgent.create();

// Detail documents that sync with master
const techSpec = await techSpecAgent.create();
const timeline = await timelineAgent.create();
const budget = await budgetAgent.create();

// All documents update when project plan changes
techSpec.subscribe(projectPlan, { autoUpdate: true });
timeline.subscribe(projectPlan, { fields: ['milestones', 'timeline'] });
budget.subscribe(projectPlan, { fields: ['scope', 'resources'] });

// Update master - all details sync automatically
await projectPlan.update("Add machine learning component to the project");
```

### Approval Workflows

```typescript
// Original document
const proposal = await proposalAgent.create();

// Create reviewed version
const reviewedProposal = await proposalAgent.create();
reviewedProposal.subscribe(proposal);

// Track review status
reviewedProposal.on('subscription:triggered', async (event) => {
  await reviewedProposal.update("Apply reviewer feedback and corporate style guidelines");
  reviewedProposal.markRevision('Post-Review Version');
});
```

### Multi-Language Support

```typescript
const englishDoc = await docAgent.create();
const spanishDoc = await spanishDocAgent.create();
const frenchDoc = await frenchDocAgent.create();

// Auto-translate when English version changes
spanishDoc.subscribe(englishDoc, {
  autoUpdate: true,
  filter: (source, target) => {
    // Only translate if English doc is complete
    return englishDoc.getStatus().complete;
  }
});

frenchDoc.subscribe(englishDoc, { autoUpdate: true });
```

## Performance Optimization

### Efficient Field Access

```typescript
// Efficient: Get multiple fields at once
const headerData = artifact.get('header');
const name = headerData.name;
const email = headerData.email;

// Less efficient: Multiple get calls
const name = artifact.get('header.name');
const email = artifact.get('header.email');
```

### Batch Updates

```typescript
// Efficient: Single update with multiple changes
await artifact.update(`
  Update contact information:
  - Name: ${newName}
  - Email: ${newEmail}
  - Phone: ${newPhone}
`);

// Less efficient: Multiple AI calls
await artifact.set('header.name', newName);
await artifact.set('header.email', newEmail);
await artifact.set('header.phone', newPhone);
```

### Memory Management

```typescript
// Clean up event listeners when done
const handlers = [];

const changeHandler = (event) => console.log(event);
artifact.on('field:change', changeHandler);
handlers.push(['field:change', changeHandler]);

// Later, clean up
handlers.forEach(([event, handler]) => {
  artifact.off(event, handler);
});
```

## Error Handling

### Validation Errors

```typescript
try {
  await artifact.set('email', 'invalid-email');
} catch (error) {
  if (error instanceof ValidationError) {
    console.log('Validation failed:', error.violations);
    // Try with corrected data
    await artifact.set('email', 'valid@example.com');
  }
}
```

### AI Processing Errors

```typescript
try {
  await artifact.update("Complex update request...");
} catch (error) {
  if (error instanceof LLMError) {
    console.log('AI processing failed, trying simpler approach...');
    await artifact.update("Make small improvement");
  }
}
```

### Subscription Errors

```typescript
try {
  artifact.subscribe(otherArtifact);
} catch (error) {
  if (error instanceof CircularDependencyError) {
    console.log('Circular dependency detected:', error.cycle);
    // Design subscription graph differently
  }
}
```

## Best Practices

### Update Strategy
- Use `update()` for complex, multi-field changes
- Use `set()` for precise, single-field modifications
- Combine related changes in single update calls
- Leverage AI suggestions from `getQuestions()`

### Version Management
- Mark important revisions before major changes
- Use descriptive labels for revisions
- Consider rollback points in long editing sessions

### Subscription Design
- Avoid circular dependencies between artifacts
- Use field-specific subscriptions to minimize unnecessary updates
- Test subscription logic with `filter` functions
- Clean up subscriptions when no longer needed

### Performance
- Batch related operations when possible
- Monitor AI processing times and adjust complexity
- Use events for asynchronous workflows
- Clean up event listeners to prevent memory leaks

## Related Documentation

- **[Agent Class](./agent.md)** - Creating artifact instances
- **[Template Class](./template.md)** - Schema and validation
- **[Event System Guide](../guides/events.md)** - Advanced event patterns
- **[Multi-Artifact Examples](../examples/advanced/)** - Complex subscription workflows