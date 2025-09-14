# Event System Guide

Learn how to build reactive workflows and automation using Artifactor's comprehensive event system.

## Table of Contents

- [Event System Overview](#event-system-overview)
- [Event Types](#event-types)
- [Basic Event Handling](#basic-event-handling)
- [Artifact Events](#artifact-events)
- [Agent Events](#agent-events)
- [Global Events](#global-events)
- [Subscription Events](#subscription-events)
- [Advanced Patterns](#advanced-patterns)
- [Performance Considerations](#performance-considerations)
- [Best Practices](#best-practices)

## Event System Overview

Artifactor uses a type-safe event system to notify your application about changes, completions, and processing states across all artifacts and agents.

### Event Architecture

```typescript
// Three levels of event handling:
artifactor.on('global:event', handler);  // System-wide events
agent.on('agent:event', handler);        // Agent-specific events  
artifact.on('artifact:event', handler);  // Individual artifact events

// Events bubble up the hierarchy
// artifact → agent → artifactor (global)
```

### Event Flow

```mermaid
graph TD
    A[User Action] --> B[Artifact Change]
    B --> C[Artifact Events]
    C --> D[Agent Events]
    D --> E[Global Events]
    C --> F[Subscription Updates]
    F --> G[Other Artifacts]
    G --> H[Cascade Events]
```

## Event Types

### Core Event Categories

```typescript
// Lifecycle events
'artifact:created'     // New artifact instance created
'artifact:updated'     // Artifact data changed
'artifact:completed'   // Artifact reached completion criteria
'artifact:destroyed'   // Artifact cleanup

// Content events  
'field:change'         // Specific field modified
'update:before'        // Before AI processing starts
'update:after'         // After AI processing completes
'quality:improved'     // Content quality score increased
'quality:degraded'     // Content quality score decreased

// AI processing events
'ai:processing'        // AI request started
'ai:response'          // AI response received
'ai:error'            // AI processing failed

// Workflow events
'subscription:triggered'  // Subscription update occurred
'questions:generated'     // AI questions created
'validation:failed'       // Schema validation failed

// System events
'error'               // General error occurred
```

## Basic Event Handling

### Registering Event Listeners

```typescript
import { Artifactor } from 'artifactor';

const artifactor = new Artifactor({ llm: openaiClient });
const agent = artifactor.createAgent(template);
const artifact = await agent.create();

// Basic event registration
artifact.on('field:change', (event) => {
  console.log(`Field ${event.field} changed to:`, event.newValue);
});

// Multiple events with same handler
['field:change', 'update:after', 'complete'].forEach(eventName => {
  artifact.on(eventName, (event) => {
    console.log(`Event ${eventName}:`, event);
  });
});

// Type-safe event handling
artifact.on<FieldChangeEvent>('field:change', (event) => {
  // event is properly typed
  console.log(event.field, event.oldValue, event.newValue);
});
```

### Removing Event Listeners

```typescript
// Store reference to handler
const changeHandler = (event) => {
  console.log('Field changed:', event.field);
};

artifact.on('field:change', changeHandler);

// Remove specific handler
artifact.off('field:change', changeHandler);

// Remove all handlers for event type
artifact.off('field:change');
```

### One-Time Event Listeners

```typescript
// Listen for single occurrence
const completionPromise = artifact.once('complete');
await completionPromise; // Resolves when artifact completes

// Use in async workflows
async function waitForCompletion(artifact) {
  const event = await artifact.once('complete');
  console.log('Artifact completed:', event.status);
  return event.status;
}
```

## Artifact Events

### Field Change Events

Monitor specific field modifications:

```typescript
artifact.on('field:change', (event) => {
  console.log(`Field: ${event.field}`);
  console.log(`Old: ${JSON.stringify(event.oldValue)}`);
  console.log(`New: ${JSON.stringify(event.newValue)}`);
  console.log(`AI-refined: ${event.aiRefined}`);
  console.log(`Timestamp: ${new Date(event.timestamp)}`);
});

// Example output when updating a resume:
// Field: experience[0].achievements
// Old: ["Built software"]
// New: ["Developed scalable microservices architecture serving 1M+ users"]
// AI-refined: true
```

### Update Lifecycle Events

Track AI processing lifecycle:

```typescript
// Before AI processing starts
artifact.on('update:before', (event) => {
  console.log('Starting AI processing...');
  console.log('Input:', event.input);
  console.log('Type:', event.type); // 'structured' or 'unstructured'
  
  // Show loading indicator
  showLoadingIndicator();
});

// After AI processing completes
artifact.on('update:after', (event) => {
  console.log('AI processing completed');
  console.log('Changes made:', Object.keys(event.changes));
  console.log('Previous data:', event.previous);
  
  // Hide loading indicator
  hideLoadingIndicator();
  
  // Highlight changed fields in UI
  highlightChangedFields(event.changes);
});
```

### Completion Events

React to completion status changes:

```typescript
artifact.on('complete', (event) => {
  console.log('🎉 Artifact completed!');
  console.log('Final status:', event.status);
  
  // Trigger completion workflows
  sendCompletionNotification(event.status);
  saveToDatabase(artifact.get());
  generateSummaryReport(artifact);
});

// Monitor completion progress
artifact.on('field:change', (event) => {
  const status = artifact.getStatus();
  if (status.percentage > 75 && !status.complete) {
    console.log('Almost complete! Missing:', status.missing);
    
    // Proactively suggest next steps
    artifact.getQuestions().then(questions => {
      suggestNextSteps(questions);
    });
  }
});
```

### Quality Events

Monitor content quality changes:

```typescript
artifact.on('quality:improved', (event) => {
  console.log('✨ Quality improved!');
  event.improvements.forEach(improvement => {
    console.log(`${improvement.field}: ${improvement.change}`);
  });
  
  // Update quality indicators in UI
  updateQualityBadge(event.newQuality);
});

artifact.on('quality:degraded', (event) => {
  console.warn('⚠️ Quality decreased');
  console.log('Previous quality:', event.previousQuality);
  console.log('New quality:', event.newQuality);
  console.log('Issues:', event.issues);
  
  // Suggest quality improvements
  suggestQualityImprovements(event.issues);
});
```

## Agent Events

### Agent-Level Monitoring

Track all artifacts created by an agent:

```typescript
const resumeAgent = artifactor.createAgent(resumeTemplate);

// Monitor all resumes created by this agent
resumeAgent.on('artifact:created', (event) => {
  console.log(`📄 New resume created: ${event.artifactId}`);
  
  // Set up standard event handlers for this resume
  const artifact = event.artifact;
  artifact.on('complete', () => {
    console.log('Resume completed! Suggesting next steps...');
    suggestCoverLetterCreation(artifact);
  });
});

// Track agent performance
let completedArtifacts = 0;
let totalArtifacts = 0;

resumeAgent.on('artifact:created', () => {
  totalArtifacts++;
  updateAgentStats();
});

resumeAgent.on('artifact:completed', () => {
  completedArtifacts++;
  updateAgentStats();
});

function updateAgentStats() {
  const completionRate = (completedArtifacts / totalArtifacts) * 100;
  console.log(`Resume agent completion rate: ${completionRate.toFixed(1)}%`);
}
```

### Agent Workflow Automation

```typescript
// Automated workflow: Resume → Cover Letter → Thank You Note
const resumeAgent = artifactor.createAgent(resumeTemplate);
const coverLetterAgent = artifactor.createAgent(coverLetterTemplate);
const thankYouAgent = artifactor.createAgent(thankYouNoteTemplate);

resumeAgent.on('artifact:completed', async (event) => {
  console.log('Resume completed, creating cover letter...');
  
  const resume = event.artifact;
  const coverLetter = await coverLetterAgent.create();
  
  // Link cover letter to resume
  coverLetter.subscribe(resume, {
    fields: ['header', 'experience', 'skills'],
    autoUpdate: true
  });
  
  // Initialize cover letter from resume data
  const resumeData = resume.get();
  await coverLetter.update(`Create a cover letter for ${resumeData.header.name}`);
});

coverLetterAgent.on('artifact:completed', async (event) => {
  console.log('Cover letter completed, creating thank you note template...');
  
  const thankYouNote = await thankYouAgent.create({
    applicantName: event.artifact.get('applicantName'),
    interviewType: 'general' // Will be customized later
  });
  
  console.log('Complete application package ready!');
});
```

## Global Events

### System-Wide Monitoring

```typescript
// Monitor all activity across the entire Artifactor instance
artifactor.on('artifact:created', (event) => {
  console.log(`📊 System stats: ${event.totalArtifacts} total artifacts`);
  updateDashboard();
});

// Track AI usage and costs
artifactor.on('ai:processing', (event) => {
  console.log(`🤖 AI Request: ${event.model} - ${event.purpose}`);
  logAPIUsage(event.model, event.estimatedTokens);
});

artifactor.on('ai:response', (event) => {
  console.log(`✅ AI Response: ${event.tokensUsed} tokens, ${event.latency}ms`);
  updateCostTracking(event.tokensUsed, event.model);
});

// Global error handling
artifactor.on('error', (event) => {
  console.error(`❌ Error in ${event.artifactId}:`, event.error);
  
  // Centralized error reporting
  reportError({
    artifactId: event.artifactId,
    error: event.error,
    context: event.context,
    timestamp: event.timestamp
  });
  
  // Attempt recovery for certain error types
  if (event.error instanceof LLMError) {
    attemptLLMRecovery(event.artifactId, event.context);
  }
});
```

### Performance Monitoring

```typescript
// Track system performance
const performanceMetrics = {
  averageProcessingTime: 0,
  totalRequests: 0,
  errorRate: 0,
  completionRate: 0
};

artifactor.on('ai:processing', (event) => {
  event.startTime = Date.now();
});

artifactor.on('ai:response', (event) => {
  const processingTime = Date.now() - event.startTime;
  
  // Update rolling average
  performanceMetrics.totalRequests++;
  performanceMetrics.averageProcessingTime = 
    (performanceMetrics.averageProcessingTime * (performanceMetrics.totalRequests - 1) + processingTime) 
    / performanceMetrics.totalRequests;
  
  if (processingTime > 10000) { // >10 seconds
    console.warn(`⚠️ Slow AI response: ${processingTime}ms`);
  }
});

// Periodic performance reporting
setInterval(() => {
  console.log('📈 Performance Metrics:', performanceMetrics);
}, 60000); // Every minute
```

## Subscription Events

### Monitoring Cross-Artifact Updates

```typescript
const resume = await resumeAgent.create();
const coverLetter = await coverLetterAgent.create();

// Set up subscription
coverLetter.subscribe(resume, {
  fields: ['header', 'experience'],
  autoUpdate: true
});

// Monitor subscription triggers
coverLetter.on('subscription:triggered', (event) => {
  console.log('🔄 Cover letter updated from resume changes');
  console.log('Source artifact:', event.sourceId);
  console.log('Changed fields:', event.changes);
  console.log('Auto-updated:', event.autoUpdated);
  
  if (event.autoUpdated) {
    notifyUser('Cover letter automatically updated to match resume changes');
  } else {
    askUserToReview('Resume changed, review cover letter for consistency');
  }
});

// Monitor subscription health
resume.on('field:change', (event) => {
  // Check if change should trigger subscriptions
  const subscriptions = getArtifactSubscriptions(resume.id);
  if (subscriptions.length > 0) {
    console.log(`📡 Change to ${event.field} will notify ${subscriptions.length} subscribed artifacts`);
  }
});
```

### Subscription Workflow Management

```typescript
// Complex workflow: Project Plan → Multiple Documents
const projectPlan = await planAgent.create();
const techSpec = await techSpecAgent.create();
const timeline = await timelineAgent.create();
const budget = await budgetAgent.create();

// Set up subscription network
techSpec.subscribe(projectPlan, { fields: ['requirements', 'technology'] });
timeline.subscribe(projectPlan, { fields: ['milestones', 'deadlines'] });
budget.subscribe(projectPlan, { fields: ['scope', 'resources'] });

// Workflow orchestration
projectPlan.on('field:change', async (event) => {
  console.log(`Project plan ${event.field} changed, cascading updates...`);
  
  // Track cascade completion
  const cascadePromises = [];
  
  if (event.field.startsWith('requirements') || event.field.startsWith('technology')) {
    cascadePromises.push(waitForUpdate(techSpec));
  }
  
  if (event.field.startsWith('milestones') || event.field.startsWith('deadlines')) {
    cascadePromises.push(waitForUpdate(timeline));
  }
  
  if (event.field.startsWith('scope') || event.field.startsWith('resources')) {
    cascadePromises.push(waitForUpdate(budget));
  }
  
  // Wait for all cascades to complete
  await Promise.all(cascadePromises);
  console.log('✅ All dependent documents updated');
  
  notifyProjectTeam('Project documents updated and synchronized');
});

async function waitForUpdate(artifact) {
  return artifact.once('update:after');
}
```

## Advanced Patterns

### Event Middleware

Process events through middleware pipeline:

```typescript
class EventMiddleware {
  constructor() {
    this.middlewares = [];
  }
  
  use(middleware) {
    this.middlewares.push(middleware);
  }
  
  async process(event, context) {
    let result = event;
    
    for (const middleware of this.middlewares) {
      result = await middleware(result, context);
      if (!result) break; // Middleware can cancel event
    }
    
    return result;
  }
}

// Set up middleware pipeline
const eventPipeline = new EventMiddleware();

// Logging middleware
eventPipeline.use(async (event, context) => {
  console.log(`[${new Date().toISOString()}] ${event.type}:`, event);
  return event;
});

// Filtering middleware
eventPipeline.use(async (event, context) => {
  // Skip internal events during batch operations
  if (context.batchMode && event.type.startsWith('field:')) {
    return null; // Cancel event
  }
  return event;
});

// Enrichment middleware
eventPipeline.use(async (event, context) => {
  // Add user context
  event.userId = context.currentUser?.id;
  event.sessionId = context.sessionId;
  return event;
});

// Apply middleware to artifacts
function setupEventMiddleware(artifact, context) {
  const originalEmit = artifact.emit.bind(artifact);
  
  artifact.emit = async function(eventType, payload) {
    const processedEvent = await eventPipeline.process(
      { type: eventType, ...payload },
      context
    );
    
    if (processedEvent) {
      originalEmit(eventType, processedEvent);
    }
  };
}
```

### Event Aggregation

Combine multiple events into summary events:

```typescript
class EventAggregator {
  constructor(timeWindow = 1000) { // 1 second window
    this.timeWindow = timeWindow;
    this.pendingEvents = new Map();
    this.timers = new Map();
  }
  
  aggregate(artifactId, event) {
    if (!this.pendingEvents.has(artifactId)) {
      this.pendingEvents.set(artifactId, []);
    }
    
    this.pendingEvents.get(artifactId).push(event);
    
    // Reset timer
    if (this.timers.has(artifactId)) {
      clearTimeout(this.timers.get(artifactId));
    }
    
    this.timers.set(artifactId, setTimeout(() => {
      this.flush(artifactId);
    }, this.timeWindow));
  }
  
  flush(artifactId) {
    const events = this.pendingEvents.get(artifactId) || [];
    if (events.length === 0) return;
    
    const aggregatedEvent = {
      type: 'batch:update',
      artifactId,
      eventCount: events.length,
      fieldChanges: this.summarizeFieldChanges(events),
      timeRange: {
        start: Math.min(...events.map(e => e.timestamp)),
        end: Math.max(...events.map(e => e.timestamp))
      }
    };
    
    this.emit('aggregated:event', aggregatedEvent);
    
    // Clean up
    this.pendingEvents.delete(artifactId);
    this.timers.delete(artifactId);
  }
  
  summarizeFieldChanges(events) {
    const changes = {};
    events.forEach(event => {
      if (event.type === 'field:change') {
        changes[event.field] = {
          initialValue: changes[event.field]?.initialValue ?? event.oldValue,
          finalValue: event.newValue,
          changeCount: (changes[event.field]?.changeCount ?? 0) + 1
        };
      }
    });
    return changes;
  }
}

// Usage
const aggregator = new EventAggregator(2000); // 2 second window

artifact.on('field:change', (event) => {
  aggregator.aggregate(artifact.id, event);
});

aggregator.on('aggregated:event', (summary) => {
  console.log(`📊 Batch update completed for ${summary.artifactId}:`);
  console.log(`  - ${summary.eventCount} events in ${summary.timeRange.end - summary.timeRange.start}ms`);
  Object.entries(summary.fieldChanges).forEach(([field, change]) => {
    console.log(`  - ${field}: ${change.changeCount} changes`);
  });
});
```

### State Machine Integration

Use events to drive state machines:

```typescript
class DocumentStateMachine {
  constructor(artifact) {
    this.artifact = artifact;
    this.state = 'draft';
    this.transitions = {
      draft: ['in_review', 'published'],
      in_review: ['draft', 'approved', 'rejected'],
      approved: ['published'],
      rejected: ['draft'],
      published: ['archived'],
      archived: []
    };
    
    this.setupEventHandlers();
  }
  
  setupEventHandlers() {
    this.artifact.on('complete', () => {
      if (this.state === 'draft') {
        this.transition('in_review');
      }
    });
    
    this.artifact.on('quality:improved', (event) => {
      if (this.state === 'rejected' && event.newQuality > 0.8) {
        this.transition('in_review');
      }
    });
  }
  
  transition(newState) {
    if (!this.canTransition(newState)) {
      throw new Error(`Invalid transition: ${this.state} → ${newState}`);
    }
    
    const oldState = this.state;
    this.state = newState;
    
    this.artifact.emit('state:changed', {
      from: oldState,
      to: newState,
      timestamp: Date.now()
    });
    
    this.onStateChange(oldState, newState);
  }
  
  canTransition(newState) {
    return this.transitions[this.state].includes(newState);
  }
  
  onStateChange(from, to) {
    switch (to) {
      case 'in_review':
        this.notifyReviewers();
        break;
      case 'published':
        this.publishDocument();
        break;
      case 'archived':
        this.archiveDocument();
        break;
    }
  }
}

// Usage
const stateMachine = new DocumentStateMachine(artifact);

artifact.on('state:changed', (event) => {
  console.log(`📋 Document state: ${event.from} → ${event.to}`);
  updateDocumentStatus(event.to);
});
```

## Performance Considerations

### Event Handler Performance

```typescript
// Efficient event handlers
artifact.on('field:change', (event) => {
  // ✅ Good: Quick synchronous operations
  updateFieldInUI(event.field, event.newValue);
  logChange(event);
});

// Avoid blocking operations
artifact.on('field:change', async (event) => {
  // ❌ Bad: Blocks other event handlers
  await heavyDatabaseOperation(event);
  
  // ✅ Better: Non-blocking
  setImmediate(async () => {
    await heavyDatabaseOperation(event);
  });
});

// ✅ Best: Use dedicated worker for heavy operations
artifact.on('field:change', (event) => {
  eventQueue.push(event); // Queue for background processing
});
```

### Memory Management

```typescript
class ArtifactManager {
  constructor() {
    this.artifacts = new Map();
    this.eventHandlers = new WeakMap(); // Automatic cleanup
  }
  
  createArtifact(template) {
    const artifact = agent.create();
    
    // Store cleanup functions
    const cleanup = this.setupEventHandlers(artifact);
    this.eventHandlers.set(artifact, cleanup);
    
    return artifact;
  }
  
  destroyArtifact(artifact) {
    // Clean up event handlers
    const cleanup = this.eventHandlers.get(artifact);
    if (cleanup) {
      cleanup();
      this.eventHandlers.delete(artifact);
    }
    
    this.artifacts.delete(artifact.id);
  }
  
  setupEventHandlers(artifact) {
    const handlers = [];
    
    const changeHandler = (event) => this.handleChange(artifact, event);
    artifact.on('field:change', changeHandler);
    handlers.push(['field:change', changeHandler]);
    
    // Return cleanup function
    return () => {
      handlers.forEach(([event, handler]) => {
        artifact.off(event, handler);
      });
    };
  }
}
```

### Event Batching

```typescript
class EventBatcher {
  constructor() {
    this.batches = new Map();
    this.batchDelay = 100; // 100ms
  }
  
  batchEvent(artifactId, event) {
    if (!this.batches.has(artifactId)) {
      this.batches.set(artifactId, {
        events: [],
        timer: null
      });
    }
    
    const batch = this.batches.get(artifactId);
    batch.events.push(event);
    
    if (batch.timer) {
      clearTimeout(batch.timer);
    }
    
    batch.timer = setTimeout(() => {
      this.processBatch(artifactId);
    }, this.batchDelay);
  }
  
  processBatch(artifactId) {
    const batch = this.batches.get(artifactId);
    if (!batch || batch.events.length === 0) return;
    
    // Process all events in batch
    this.handleBatchedEvents(artifactId, batch.events);
    
    // Clean up
    this.batches.delete(artifactId);
  }
}
```

## Best Practices

### Event Handler Design
- **Keep handlers fast** - Avoid blocking operations in event handlers
- **Use async carefully** - Async handlers don't block other handlers but can cause race conditions
- **Clean up listeners** - Always remove event listeners when artifacts are destroyed
- **Handle errors gracefully** - Don't let one handler's error break others

### Event Naming
- **Use consistent naming** - Follow established patterns like `noun:verb`
- **Be specific** - `field:change` is better than `change`
- **Include context** - Include artifact or agent context in event names when needed
- **Document custom events** - Make event payloads clear and predictable

### Performance Optimization
- **Batch related events** - Don't emit for every tiny change
- **Use event aggregation** - Combine multiple field changes into summary events
- **Implement backpressure** - Handle high-frequency events gracefully
- **Monitor event volume** - Track event rates and handler performance

### Error Handling
- **Global error handlers** - Catch and handle events system-wide
- **Event handler isolation** - One failing handler shouldn't break others
- **Retry logic** - Implement retry for transient failures
- **Graceful degradation** - Continue operation when non-critical handlers fail

### Testing Events
- **Mock event emitters** - Test event handling without real artifacts
- **Verify event ordering** - Ensure events fire in expected sequence
- **Test error scenarios** - Handler errors, network failures, etc.
- **Performance testing** - Verify system handles high event volumes

## Common Patterns Summary

### Workflow Automation
```typescript
// Sequential workflow
artifact1.on('complete', () => startArtifact2());
artifact2.on('complete', () => startArtifact3());

// Parallel workflow  
artifact1.on('complete', () => Promise.all([startArtifact2(), startArtifact3()]));

// Conditional workflow
artifact1.on('complete', (event) => {
  if (event.status.quality > 0.8) {
    publishArtifact(artifact1);
  } else {
    requestRevision(artifact1);
  }
});
```

### Real-Time Updates
```typescript
// UI synchronization
artifact.on('field:change', (event) => {
  updateFormField(event.field, event.newValue);
});

// Live collaboration
artifact.on('field:change', (event) => {
  broadcastChange(event, connectedUsers);
});

// Progress tracking
artifact.on('update:after', (event) => {
  updateProgressBar(artifact.getStatus().percentage);
});
```

### Quality Assurance
```typescript
// Quality monitoring
artifact.on('quality:degraded', (event) => {
  flagForReview(artifact, event.issues);
});

// Automatic improvement
artifact.on('complete', async (artifact) => {
  const questions = await artifact.getQuestions();
  if (questions.length > 0) {
    suggestImprovements(artifact, questions);
  }
});
```

---

**Next**: [Advanced Examples](../examples/advanced/) - See complex event-driven workflows in action