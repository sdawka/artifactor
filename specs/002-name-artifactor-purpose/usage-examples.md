# Usage Examples - Artifactor NPM Package

**Created**: 2025-09-10  
**Purpose**: Comprehensive usage examples for all major use cases

## Use Case 1: Individual Artifact Creation - Resume from Conversation

```typescript
import { Artifactor, Template } from 'artifactor';
import OpenAI from 'openai';

// Initialize Artifactor with OpenAI
const openai = new OpenAI({ apiKey: process.env.OPENAI_API_KEY });
const artifactor = new Artifactor({
  llm: openai,
  model: 'gpt-4-turbo-preview',
  temperature: 0.7,
  cache: { enabled: true, ttl: 3600 }
});

// Define comprehensive resume template
const resumeTemplate = new Template({
  id: 'resume-v1',
  name: 'Professional Resume',
  description: 'ATS-optimized professional resume',
  
  schema: {
    header: {
      type: 'object',
      required: true,
      properties: {
        name: { type: 'string', required: true },
        title: { type: 'string', required: true },
        contact: {
          type: 'object',
          properties: {
            email: { type: 'string' },
            phone: { type: 'string' },
            linkedin: { type: 'string' },
            location: { type: 'string' }
          }
        }
      }
    },
    summary: {
      type: 'text',
      required: true,
      description: 'Professional summary in 2-3 sentences'
    },
    experience: {
      type: 'array',
      required: true,
      items: {
        type: 'object',
        properties: {
          company: { type: 'string', required: true },
          position: { type: 'string', required: true },
          duration: { type: 'string' },
          achievements: { type: 'array', items: { type: 'string' } }
        }
      }
    },
    skills: {
      type: 'object',
      properties: {
        technical: { type: 'array', items: { type: 'string' } },
        soft: { type: 'array', items: { type: 'string' } }
      }
    },
    education: {
      type: 'array',
      items: {
        type: 'object',
        properties: {
          institution: { type: 'string' },
          degree: { type: 'string' },
          year: { type: 'number' }
        }
      }
    }
  },
  
  instructions: {
    role: "You are an expert resume writer with 15 years of experience helping professionals craft compelling resumes.",
    context: "You're creating an ATS-optimized resume that highlights quantifiable achievements.",
    guidelines: [
      "Start bullet points with strong action verbs",
      "Include specific numbers and metrics wherever possible",
      "Focus on impact and results, not just responsibilities",
      "Keep descriptions concise but impactful",
      "Use industry-standard terminology"
    ],
    examples: [
      {
        input: "I helped improve the website",
        output: "Optimized website performance, achieving 40% reduction in load time"
      }
    ],
    style: {
      tone: 'professional',
      voice: 'active',
      perspective: 'first-person'
    }
  },
  
  completion: {
    evaluate: (instance) => {
      const requiredFields = ['header.name', 'header.title', 'summary'];
      const missing = [];
      
      if (!instance.header?.name) missing.push('Your full name');
      if (!instance.header?.title) missing.push('Your professional title');
      if (!instance.summary || instance.summary.length < 50) missing.push('Professional summary');
      if (!instance.experience || instance.experience.length === 0) missing.push('Work experience');
      
      const hasContact = instance.header?.contact?.email || instance.header?.contact?.phone;
      if (!hasContact) missing.push('Contact information');
      
      // Calculate percentage
      const totalFields = 10;
      const filledFields = totalFields - missing.length;
      const percentage = Math.round((filledFields / totalFields) * 100);
      
      return {
        complete: missing.length === 0,
        percentage,
        missing,
        suggestions: missing.map(field => `Please provide ${field} to complete your resume`)
      };
    }
  },
  
  quality: {
    desirable: [
      {
        name: 'Quantified Achievements',
        weight: 0.3,
        check: (content) => {
          const achievements = content.experience?.flatMap(e => e.achievements || []) || [];
          const withNumbers = achievements.filter(a => /\d+/.test(a));
          return achievements.length > 0 ? withNumbers.length / achievements.length : 0;
        }
      },
      {
        name: 'Action Verbs',
        weight: 0.2,
        check: (content) => {
          const actionVerbs = ['Led', 'Developed', 'Implemented', 'Achieved', 'Improved'];
          const achievements = content.experience?.flatMap(e => e.achievements || []) || [];
          const withVerbs = achievements.filter(a => 
            actionVerbs.some(v => a.startsWith(v))
          );
          return achievements.length > 0 ? withVerbs.length / achievements.length : 0;
        }
      }
    ],
    undesirable: [
      {
        name: 'Vague Language',
        weight: 0.3,
        check: (content) => {
          const vague = ['various', 'multiple', 'several', 'numerous'];
          const text = JSON.stringify(content).toLowerCase();
          return vague.some(word => text.includes(word));
        }
      }
    ]
  }
});

// Create resume agent
const resumeAgent = artifactor.createAgent({
  template: resumeTemplate,
  expertise: `
    You are an expert resume writer who excels at extracting professional information
    from casual conversations. You understand how to identify transferable skills,
    quantify achievements even when numbers aren't explicitly stated, and present
    experience in the most impactful way. You know what ATS systems look for and
    how to optimize keyword usage naturally.
  `,
  config: {
    autoImprove: true,
    interviewMode: true,
    maxQuestions: 5,
    coherenceStrength: 'high'
  }
});

// Create artifact instance
const resume = await resumeAgent.create();

// Event listeners for monitoring
resume.on('update:before', ({ input, type }) => {
  console.log(`Processing ${type} input...`);
});

resume.on('field:change', ({ field, newValue, aiRefined }) => {
  console.log(`Field '${field}' updated${aiRefined ? ' (AI refined)' : ''}`);
});

resume.on('questions:generated', ({ questions }) => {
  console.log('New questions available:', questions);
});

resume.on('complete', ({ status }) => {
  console.log('Resume complete!', status);
});

// Process unstructured conversation
await resume.update(`
  Hi, I'm Sarah Chen. I've been working as a Senior Software Engineer for about 
  8 years now. Currently at Google since 2020, before that I was at a startup 
  called TechFlow for 3 years where I was basically building everything from scratch.
  
  At Google, I work on the search infrastructure team. My biggest achievement was 
  leading a project that reduced query latency by about 40% - this impacted millions 
  of users. I also mentored 5 junior engineers and led the migration of our legacy 
  system to a modern microservices architecture which saved around $2M annually in 
  operational costs.
  
  At TechFlow, I built their entire payment processing system which now handles 
  over $10M in transactions monthly. Also implemented a microservices architecture 
  that improved system reliability - we went from having major outages weekly to 
  maybe one small issue per quarter.
  
  I mainly work with Python and Go, but I'm also proficient in JavaScript, 
  TypeScript, and Java. I use Kubernetes and Docker daily, and I'm very comfortable 
  with PostgreSQL, Redis, and various AWS services.
  
  Oh, I graduated from MIT in 2015 with a Computer Science degree. My email is 
  sarah.chen@gmail.com and my phone is 555-0123.
`);

// Check status
let status = resume.getStatus();
console.log(`Resume ${status.percentage}% complete`);
console.log('Quality score:', status.quality);

// Get AI-generated follow-up questions
const questions = await resume.getQuestions();
console.log('Follow-up questions:', questions);
```

## Use Case 2: Multi-Stage Workflow - Resume to Cover Letter Pipeline

```typescript
// Cover letter template that adapts to resume
const coverLetterTemplate = new Template({
  id: 'cover-letter-v1',
  name: 'Tailored Cover Letter',
  
  schema: {
    recipient: {
      type: 'object',
      required: true,
      properties: {
        company: { type: 'string', required: true },
        position: { type: 'string', required: true },
        hiringManager: { type: 'string' }
      }
    },
    opening: {
      type: 'text',
      required: true,
      description: 'Engaging opening paragraph'
    },
    body: {
      type: 'array',
      required: true,
      items: {
        type: 'text',
        description: 'Body paragraph focusing on specific qualifications'
      }
    },
    closing: {
      type: 'text',
      required: true,
      description: 'Call to action and closing'
    }
  },
  
  instructions: {
    role: "You are an expert cover letter writer who creates compelling, personalized letters.",
    guidelines: [
      "Connect specific experiences to job requirements",
      "Show enthusiasm for the company and role",
      "Keep it concise - under 400 words",
      "Use specific examples from the resume",
      "Mirror language from the job description"
    ]
  },
  
  completion: {
    evaluate: (instance) => {
      const missing = [];
      if (!instance.recipient?.company) missing.push('Company name');
      if (!instance.recipient?.position) missing.push('Position title');
      if (!instance.opening) missing.push('Opening paragraph');
      if (!instance.body || instance.body.length < 2) missing.push('Body paragraphs');
      if (!instance.closing) missing.push('Closing paragraph');
      
      const percentage = ((5 - missing.length) / 5) * 100;
      
      return {
        complete: missing.length === 0,
        percentage,
        missing,
        suggestions: missing.map(m => `Add ${m} to complete the cover letter`)
      };
    }
  }
});

// Create cover letter agent
const coverLetterAgent = artifactor.createAgent({
  template: coverLetterTemplate,
  expertise: `
    You create compelling cover letters that connect candidate experience directly
    to job requirements. You understand how to tell a cohesive story that makes
    the candidate stand out while remaining professional and concise.
  `
});

// Create cover letter that subscribes to resume
const coverLetter = await coverLetterAgent.create();

// Subscribe to resume changes
coverLetter.subscribe(resume, {
  fields: ['header', 'experience', 'skills'],
  transformer: (resumeData) => ({
    candidateName: resumeData.header?.name,
    candidateTitle: resumeData.header?.title,
    topExperiences: resumeData.experience?.slice(0, 2),
    relevantSkills: resumeData.skills
  }),
  autoUpdate: true,
  debounce: 1000  // Wait 1 second after resume changes
});

// Listen for subscription updates
coverLetter.on('subscription:triggered', ({ source, changes }) => {
  console.log(`Cover letter updating based on resume changes:`, Object.keys(changes));
});

// Provide job-specific information
await coverLetter.update({
  recipient: {
    company: 'Amazon',
    position: 'Staff Software Engineer - AWS',
    hiringManager: 'John Smith'
  },
  jobDescription: `
    We're looking for a Staff Engineer to join our AWS infrastructure team.
    Required: 8+ years experience, expertise in distributed systems, Python/Go,
    experience with large-scale systems, leadership experience.
    Nice to have: Experience with search infrastructure, cost optimization.
  `
});

// When resume updates, cover letter automatically adjusts
await resume.update("I also have experience with AWS Lambda and serverless architectures");
// Cover letter automatically updates to highlight AWS experience
```

## Use Case 3: Collaborative Artifact Building - Team PRD Creation

```typescript
// Product Requirements Document template
const prdTemplate = new Template({
  id: 'prd-v1',
  name: 'Product Requirements Document',
  
  schema: {
    overview: {
      type: 'object',
      required: true,
      properties: {
        productName: { type: 'string', required: true },
        vision: { type: 'text', required: true },
        problem: { type: 'text', required: true },
        solution: { type: 'text', required: true }
      }
    },
    stakeholders: {
      type: 'array',
      items: {
        type: 'object',
        properties: {
          name: { type: 'string' },
          role: { type: 'string' },
          concerns: { type: 'array', items: { type: 'string' } },
          requirements: { type: 'array', items: { type: 'string' } }
        }
      }
    },
    requirements: {
      type: 'object',
      properties: {
        functional: { type: 'array', items: { type: 'string' } },
        nonFunctional: { type: 'array', items: { type: 'string' } },
        constraints: { type: 'array', items: { type: 'string' } }
      }
    },
    userStories: {
      type: 'array',
      items: {
        type: 'object',
        properties: {
          persona: { type: 'string' },
          need: { type: 'string' },
          benefit: { type: 'string' },
          acceptanceCriteria: { type: 'array', items: { type: 'string' } }
        }
      }
    },
    timeline: {
      type: 'array',
      items: {
        type: 'object',
        properties: {
          phase: { type: 'string' },
          duration: { type: 'string' },
          deliverables: { type: 'array', items: { type: 'string' } }
        }
      }
    },
    risks: {
      type: 'array',
      items: {
        type: 'object',
        properties: {
          risk: { type: 'string' },
          impact: { type: 'enum', values: ['low', 'medium', 'high'] },
          mitigation: { type: 'string' }
        }
      }
    }
  },
  
  instructions: {
    role: "You are a senior product manager creating comprehensive PRDs.",
    guidelines: [
      "Synthesize input from multiple stakeholders",
      "Identify and reconcile conflicting requirements",
      "Ensure all perspectives are represented",
      "Flag gaps and ambiguities",
      "Create clear, actionable requirements"
    ]
  },
  
  completion: {
    evaluate: (instance) => {
      const sections = [
        { name: 'overview', weight: 0.2 },
        { name: 'requirements', weight: 0.3 },
        { name: 'userStories', weight: 0.2 },
        { name: 'timeline', weight: 0.15 },
        { name: 'risks', weight: 0.15 }
      ];
      
      let totalScore = 0;
      const missing = [];
      
      sections.forEach(section => {
        if (section.name === 'overview') {
          const complete = instance.overview?.productName && 
                          instance.overview?.vision && 
                          instance.overview?.problem;
          if (complete) totalScore += section.weight;
          else missing.push('Product overview');
        } else if (section.name === 'requirements') {
          const hasFunctional = instance.requirements?.functional?.length > 0;
          if (hasFunctional) totalScore += section.weight;
          else missing.push('Functional requirements');
        } else if (instance[section.name]?.length > 0) {
          totalScore += section.weight;
        } else {
          missing.push(section.name);
        }
      });
      
      return {
        complete: totalScore >= 0.8,
        percentage: Math.round(totalScore * 100),
        missing,
        suggestions: missing.map(m => `Add ${m} to complete the PRD`)
      };
    }
  }
});

// Create PRD agent with collaboration features
const prdAgent = artifactor.createAgent({
  template: prdTemplate,
  expertise: `
    You are a senior product manager skilled at synthesizing diverse stakeholder input
    into clear, actionable product requirements. You can identify conflicts, find
    compromises, and ensure all perspectives are fairly represented.
  `,
  config: {
    autoImprove: true,
    coherenceStrength: 'high'
  }
});

const prd = await prdAgent.create();

// Add contributions from different team members
await prd.addContribution({
  contributor: 'Alex (Engineering Lead)',
  role: 'engineering',
  input: `
    From an engineering perspective, we need to be careful about the technical debt
    in our legacy system. The API refactor alone will take at least 3 sprints.
    
    Main concerns:
    - Database performance at scale (we're expecting 10x growth)
    - Integration complexity with existing microservices
    - Need proper CI/CD pipeline from day one
  `
});

// Synthesize all contributions and identify conflicts
const synthesis = await prd.synthesize();
console.log('Identified conflicts:', synthesis.conflicts);

// Apply suggested resolutions
await prd.resolveConflicts(synthesis.suggestedResolutions);
```

## Use Case 4: Conditional Document Generation

```typescript
// Document router that classifies input and creates appropriate documents
class DocumentRouter {
  constructor(artifactor, config) {
    this.artifactor = artifactor;
    this.routes = config.routes;
    this.classifier = config.classifier;
  }
  
  async process(input) {
    // Classify the input
    const documentType = await this.classifier(input);
    console.log(`Classified as: ${documentType}`);
    
    // Get the appropriate route
    const route = this.routes[documentType];
    if (!route) {
      throw new Error(`No route defined for document type: ${documentType}`);
    }
    
    // Create agent with specific template
    const agent = this.artifactor.createAgent({
      template: route.template,
      expertise: route.expertise
    });
    
    // Create and populate artifact
    const artifact = await agent.create();
    await artifact.update(input);
    
    // Apply post-processing if defined
    if (route.postProcess) {
      await route.postProcess(artifact);
    }
    
    return artifact;
  }
}

// Configure router with different document types
const router = new DocumentRouter(artifactor, {
  classifier: async (input) => {
    const classification = await artifactor.classify(input, {
      categories: ['bug', 'feature', 'question', 'feedback'],
      examples: [
        { text: 'The app crashes when...', category: 'bug' },
        { text: 'It would be great if...', category: 'feature' }
      ]
    });
    
    return classification === 'bug' ? 'bugReport' : 
           classification === 'feature' ? 'featureRequest' : 
           'general';
  },
  
  routes: {
    bugReport: {
      template: bugReportTemplate,
      expertise: "You are a QA engineer who writes thorough bug reports.",
      postProcess: async (artifact) => {
        // Auto-detect severity based on description
        const description = artifact.get('description');
        if (description?.includes('crash') || description?.includes('data loss')) {
          artifact.set('severity', 'critical');
        }
      }
    },
    featureRequest: {
      template: featureRequestTemplate,
      expertise: "You are a product manager who writes clear feature specifications."
    }
  }
});

// Process different types of input automatically
const bugReport = await router.process(`
  When I try to upload a file larger than 10MB, the entire application crashes
  and I lose all my work. This happens every time in Chrome on Windows 10.
`);

const featureRequest = await router.process(`
  As a project manager, I need a way to export all my team's tasks to Excel
  so I can create reports for stakeholders.
`);
```

## Use Case 5: Validation and Enrichment

```typescript
// Medical report template with validation and enrichment
const medicalAgent = artifactor.createAgent({
  template: medicalReportTemplate,
  expertise: "You are an experienced physician creating medical documentation.",
  config: {
    validators: [
      {
        name: 'HIPAA Compliance',
        validate: (artifact) => {
          const content = JSON.stringify(artifact.toJSON());
          const ssnPattern = /\d{3}-\d{2}-\d{4}/;
          const hasSSN = ssnPattern.test(content);
          
          return {
            valid: !hasSSN,
            warnings: hasSSN ? ['SSN detected - should use MRN instead'] : []
          };
        }
      },
      {
        name: 'Drug Interactions',
        validate: async (artifact) => {
          const medications = artifact.get('medications') || [];
          if (medications.length < 2) return { valid: true };
          
          // Check for interactions
          const interactions = [];
          // ... interaction checking logic
          
          return {
            valid: interactions.length === 0,
            warnings: interactions.map(i => 
              `${i.drugs.join(' + ')}: ${i.description}`
            )
          };
        }
      }
    ],
    
    enrichers: [
      {
        name: 'ICD-10 Codes',
        enrich: async (artifact) => {
          const assessment = artifact.get('consultation.assessment');
          if (!assessment) return;
          
          // Extract and add ICD-10 codes
          const codes = await extractICDCodes(assessment);
          artifact.set('icdCodes', codes);
        }
      },
      {
        name: 'Clinical Guidelines',
        enrich: async (artifact) => {
          const chiefComplaint = artifact.get('consultation.chiefComplaint');
          if (!chiefComplaint) return;
          
          // Add relevant clinical guidelines
          const guidelines = await fetchGuidelines(chiefComplaint);
          artifact.set('relevantGuidelines', guidelines);
        }
      }
    ]
  }
});

// Create medical report with automatic validation and enrichment
const medicalReport = await medicalAgent.create();

await medicalReport.update(`
  Patient John Doe, born January 15, 1970, came in today complaining of 
  chest pain that started 2 hours ago. Assessment: Likely musculoskeletal 
  chest pain. Current medications: Lisinopril 10mg daily for hypertension
`);

// Validate the report
const validation = await medicalReport.validate();
console.log('Validation results:', validation);

// Enrich with ICD codes and guidelines
await medicalReport.enrich();
console.log('Enriched with ICD codes:', medicalReport.get('icdCodes'));
```

---

**Status**: ✅ Complete - Comprehensive usage examples for all major use cases preserved for implementation reference