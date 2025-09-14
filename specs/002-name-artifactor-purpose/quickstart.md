# Quickstart: Artifactor NPM Package

**Date**: 2025-09-10  
**Phase**: 1 - Design & Contracts

This quickstart guide demonstrates the core functionality of Artifactor through a resume generation example. Each step corresponds to acceptance scenarios from the feature specification.

## Installation

```bash
npm install artifactor
```

## Basic Usage Example

### Step 1: Setup Artifactor with LLM Client

```typescript
import { Artifactor } from 'artifactor';
import { OpenAI } from 'openai';

// Initialize with any OpenAI-compatible client
const openai = new OpenAI({
  apiKey: process.env.OPENAI_API_KEY
});

const artifactor = new Artifactor({
  llm: openai,
  model: 'gpt-4',
  temperature: 0.7
});
```

**Acceptance Scenario**: ✓ Developer installs package and creates Artifactor instance

### Step 2: Define Template with Schema and AI Instructions

```typescript
import { TemplateConfig } from 'artifactor';

const resumeTemplate: TemplateConfig = {
  schema: {
    type: 'object',
    properties: {
      header: {
        type: 'object',
        properties: {
          name: { type: 'string', required: true },
          email: { type: 'string', required: true },
          phone: { type: 'string' },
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
            duration: { type: 'string', required: true },
            achievements: {
              type: 'array',
              items: { type: 'string' }
            }
          }
        }
      },
      skills: {
        type: 'array',
        items: { type: 'string' }
      }
    }
  },
  
  instructions: {
    role: "Expert resume writer with 10+ years of experience helping professionals create compelling resumes",
    guidelines: [
      "Focus on quantifiable achievements over job duties",
      "Use active voice and strong action verbs",
      "Tailor content to highlight relevant skills",
      "Keep bullet points concise but impactful",
      "Ensure consistent formatting throughout"
    ],
    examples: [
      {
        input: "I worked at Google for 3 years doing software engineering",
        output: {
          company: "Google",
          position: "Software Engineer",
          duration: "2020-2023",
          achievements: [
            "Developed scalable microservices serving 1M+ daily users",
            "Reduced API response time by 40% through optimization",
            "Mentored 3 junior engineers in best practices"
          ]
        }
      }
    ]
  },
  
  completion: {
    evaluate: (instance) => {
      const data = instance.data;
      const missing = [];
      
      if (!data.header?.name) missing.push('name');
      if (!data.header?.email) missing.push('email');
      if (!data.experience?.length) missing.push('work experience');
      
      const percentage = Math.max(0, (1 - missing.length / 3) * 100);
      
      return {
        complete: missing.length === 0 && data.experience?.length >= 2,
        percentage,
        missing,
        suggestions: missing.map(field => `Add ${field} to complete resume`)
      };
    }
  },
  
  quality: {
    desirable: [
      {
        name: 'Quantified Achievements',
        weight: 0.4,
        check: (content) => {
          const text = JSON.stringify(content);
          const metrics = /\d+[%\w\s]*(increase|decrease|improve|reduce|users|revenue|time|cost)/gi;
          return (text.match(metrics) || []).length >= 3;
        }
      }
    ],
    undesirable: [
      {
        name: 'Generic Language',
        weight: 0.3,
        check: (content) => {
          const text = JSON.stringify(content).toLowerCase();
          const genericPhrases = ['responsible for', 'worked on', 'helped with', 'involved in'];
          return genericPhrases.some(phrase => text.includes(phrase));
        }
      }
    ]
  }
};
```

**Acceptance Scenario**: ✓ Developer creates Template with schema and AI instructions

### Step 3: Create Agent and Artifact Instance

```typescript
// Create agent that embodies template expertise
const resumeAgent = artifactor.createAgent(resumeTemplate);

// Create new resume artifact instance
const resume = await resumeAgent.create();

console.log('Resume ID:', resume.id);
console.log('Initial status:', resume.getStatus());
// Output: { complete: false, percentage: 0, missing: ['name', 'email', 'work experience'] }
```

**Acceptance Scenario**: ✓ Agent instantiated from template, embodies expertise

### Step 4: Process Unstructured Input

```typescript
// Simulate casual career conversation
const careerConversation = `
Hi, I'm Sarah Johnson, you can reach me at sarah.j@email.com or 555-123-4567.
I've been working in tech for about 8 years now. 

I started at Microsoft as a junior developer in 2016, worked my way up to senior dev by 2019. 
Built several web applications there, one that served over 500k users. I also led a team of 4 developers 
on a project that reduced load times by 60%.

In 2020, I joined Google as a Staff Engineer. Been there for 4 years now. 
I work on infrastructure - designed a system that handles 2 million requests per second. 
Also started a mentorship program that trained 15 junior engineers.

My main skills are JavaScript, Python, distributed systems, and team leadership.
`;

// AI processes unstructured input into structured resume
await resume.update(careerConversation);

console.log('Updated resume:', resume.get());
console.log('New status:', resume.getStatus());
// Output: { complete: true, percentage: 100, missing: [], quality: 0.85 }
```

**Acceptance Scenario**: ✓ Unstructured input processed into structured fields with AI suggestions

### Step 5: Direct Field Editing with AI Coherence

```typescript
// Direct editing maintains template coherence
await resume.set('header.summary', 'Senior Software Engineer with expertise in scalable systems');

// AI ensures coherence with existing content
await resume.set('experience[0].achievements[0]', 'Led development of web platform serving 500k+ daily active users');

console.log('After edits:', resume.get('header'));
console.log('Quality check:', resume.getStatus().quality);
```

**Acceptance Scenario**: ✓ Direct field modification with AI maintaining coherence

### Step 6: AI-Generated Follow-up Questions

```typescript
// Get contextual questions for improvement
const questions = await resume.getQuestions();
console.log('AI suggestions:', questions);
// Output: [
//   "What specific technologies did you use at Microsoft?",
//   "Can you quantify the impact of the mentorship program at Google?",
//   "What leadership methodologies do you prefer?"
// ]
```

**Acceptance Scenario**: ✓ AI generates contextual follow-up questions

### Step 7: Multi-Artifact Workflow with Subscriptions

```typescript
// Create cover letter template
const coverLetterTemplate: TemplateConfig = {
  schema: {
    type: 'object',
    properties: {
      company: { type: 'string', required: true },
      position: { type: 'string', required: true },
      introduction: { type: 'text', required: true },
      bodyParagraphs: {
        type: 'array',
        items: { type: 'text' }
      },
      closing: { type: 'text', required: true }
    }
  },
  instructions: {
    role: "Professional cover letter writer specializing in tech roles",
    guidelines: [
      "Reference specific achievements from resume",
      "Tailor content to company and position",
      "Show enthusiasm and cultural fit",
      "Keep to one page, professional tone"
    ]
  },
  completion: {
    evaluate: (instance) => ({
      complete: Object.keys(instance.data).length >= 4,
      percentage: (Object.keys(instance.data).length / 4) * 100,
      missing: [],
      suggestions: []
    })
  }
};

const coverLetterAgent = artifactor.createAgent(coverLetterTemplate);
const coverLetter = await coverLetterAgent.create();

// Cover letter subscribes to resume changes
coverLetter.subscribe(resume, {
  fields: ['experience', 'skills'],
  autoUpdate: true
});

// Changes to resume automatically update cover letter
await resume.set('skills', [...resume.get('skills'), 'Machine Learning', 'AI/LLM Integration']);

// Cover letter receives update notification and adapts content
console.log('Cover letter updated automatically:', coverLetter.get('bodyParagraphs'));
```

**Acceptance Scenario**: ✓ Multi-artifact workflow with automatic subscription updates

### Step 8: Version History and Revision Management

```typescript
// View version history
const history = resume.getHistory();
console.log(`Resume has ${history.length} versions`);

history.forEach(version => {
  console.log(`v${version.version}: ${version.changeType} at ${new Date(version.timestamp)}`);
});

// Mark important revision
resume.markRevision('Final Draft - Ready for Applications');

// Rollback if needed
resume.rollback(2); // Go back to version 2
```

**Acceptance Scenario**: ✓ Version history maintained with explicit revision marking

### Step 9: Event-Driven Integration

```typescript
// Listen to artifact lifecycle events
resume.on('updated', (event) => {
  console.log(`Resume updated: ${event.changedFields.join(', ')}`);
});

resume.on('completed', (event) => {
  console.log('Resume is now complete!');
  // Trigger next workflow step
});

resume.on('ai:processing', (event) => {
  console.log('AI is processing your input...');
});

// Global event handling
artifactor.on('artifact:created', (event) => {
  console.log(`New artifact created: ${event.artifactId}`);
});
```

## Testing Your Implementation

This quickstart serves as integration test scenarios. To validate implementation:

1. ✅ Each code block should execute without errors
2. ✅ Resume data should match expected structure after processing
3. ✅ Status should progress from incomplete to complete
4. ✅ Subscription should trigger automatic updates
5. ✅ Version history should track all changes
6. ✅ Events should fire at appropriate times

## Next Steps

- Explore advanced template configurations
- Implement custom quality metrics
- Build complex multi-artifact workflows
- Integrate with your application's UI framework
- Add custom event handlers for workflow automation

---

**Status**: ✅ Complete - Comprehensive example covering all acceptance scenarios