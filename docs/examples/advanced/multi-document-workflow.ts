/**
 * Multi-Document Workflow Example
 * 
 * Demonstrates complex workflows with multiple connected artifacts,
 * subscriptions, and automatic synchronization.
 */

import { Artifactor } from '../../..';

// Mock LLM with different responses for different document types
const mockLLM = {
  chat: {
    completions: {
      create: async (params: any) => {
        // Simple routing based on prompt content
        const prompt = JSON.stringify(params.messages);
        
        if (prompt.includes('resume') || prompt.includes('experience')) {
          return {
            choices: [{ 
              message: { 
                content: JSON.stringify({
                  header: {
                    name: "Sarah Chen",
                    email: "sarah.chen@example.com",
                    phone: "(555) 987-6543",
                    location: "Seattle, WA"
                  },
                  experience: [
                    {
                      company: "Microsoft",
                      position: "Senior Software Engineer",
                      duration: "2019-Present",
                      achievements: [
                        "Led cloud migration project affecting 50M+ users",
                        "Reduced system latency by 60% through architectural improvements",
                        "Mentored team of 8 engineers across 3 time zones"
                      ]
                    }
                  ],
                  skills: ["C#", "Azure", "React", "TypeScript", "Kubernetes"]
                })
              } 
            }]
          };
        }
        
        if (prompt.includes('cover letter') || prompt.includes('application')) {
          return {
            choices: [{ 
              message: { 
                content: JSON.stringify({
                  header: {
                    applicantName: "Sarah Chen",
                    applicantEmail: "sarah.chen@example.com",
                    date: new Date().toISOString().split('T')[0],
                    position: "Principal Software Engineer"
                  },
                  introduction: "I am writing to express my strong interest in the Principal Software Engineer position. With over 5 years of experience in cloud architecture and team leadership, I am excited to contribute to your innovative engineering team.",
                  bodyParagraphs: [
                    "In my current role at Microsoft, I have successfully led large-scale cloud migration projects and architectural improvements that directly impact millions of users. My experience with Azure, Kubernetes, and modern development practices aligns perfectly with your technical requirements.",
                    "I am particularly drawn to your company's commitment to technical excellence and innovation. My background in mentoring engineers and leading cross-functional teams would enable me to make immediate contributions to your growing engineering organization."
                  ],
                  closing: "I would welcome the opportunity to discuss how my experience and passion for scalable systems can contribute to your team's success. Thank you for your consideration."
                })
              } 
            }]
          };
        }
        
        if (prompt.includes('business card') || prompt.includes('contact card')) {
          return {
            choices: [{ 
              message: { 
                content: JSON.stringify({
                  name: "Sarah Chen",
                  title: "Senior Software Engineer",
                  company: "Microsoft",
                  email: "sarah.chen@example.com",
                  phone: "(555) 987-6543",
                  website: "linkedin.com/in/sarah-chen"
                })
              } 
            }]
          };
        }
        
        // Default response
        return {
          choices: [{ 
            message: { 
              content: JSON.stringify({ message: "Generated content" })
            } 
          }]
        };
      }
    }
  }
};

// Resume template
const resumeTemplate = {
  schema: {
    type: 'object',
    properties: {
      header: {
        type: 'object',
        properties: {
          name: { type: 'string', required: true },
          email: { type: 'string', required: true },
          phone: { type: 'string' },
          location: { type: 'string' }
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
            achievements: { type: 'array', items: { type: 'string' } }
          }
        }
      },
      skills: { type: 'array', items: { type: 'string' } }
    }
  },
  instructions: {
    role: "Expert resume writer",
    guidelines: [
      "Focus on quantifiable achievements",
      "Use strong action verbs",
      "Highlight relevant technical skills"
    ]
  },
  completion: {
    evaluate: (instance: any) => {
      const data = instance.data || {};
      return {
        complete: !!(data.header?.name && data.header?.email && data.experience?.length),
        percentage: 75,
        missing: [],
        suggestions: []
      };
    }
  }
};

// Cover letter template
const coverLetterTemplate = {
  schema: {
    type: 'object',
    properties: {
      header: {
        type: 'object',
        properties: {
          applicantName: { type: 'string', required: true },
          applicantEmail: { type: 'string', required: true },
          date: { type: 'string', required: true },
          position: { type: 'string', required: true }
        }
      },
      introduction: { type: 'text', required: true },
      bodyParagraphs: { type: 'array', items: { type: 'text' } },
      closing: { type: 'text', required: true }
    }
  },
  instructions: {
    role: "Professional cover letter writer",
    guidelines: [
      "Create personalized, engaging cover letters",
      "Highlight relevant experience from resume",
      "Match tone to company culture",
      "Include specific achievements"
    ]
  },
  completion: {
    evaluate: (instance: any) => {
      const data = instance.data || {};
      return {
        complete: !!(data.header?.applicantName && data.introduction && data.closing),
        percentage: 80,
        missing: [],
        suggestions: []
      };
    }
  }
};

// Business card template
const businessCardTemplate = {
  schema: {
    type: 'object',
    properties: {
      name: { type: 'string', required: true },
      title: { type: 'string', required: true },
      company: { type: 'string', required: true },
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
    evaluate: (instance: any) => {
      const data = instance.data || {};
      return {
        complete: !!(data.name && data.title && data.company && data.email),
        percentage: 90,
        missing: [],
        suggestions: []
      };
    }
  }
};

async function multiDocumentWorkflowExample() {
  console.log('🔗 Multi-Document Workflow Example\n');
  
  // Initialize Artifactor
  const artifactor = new Artifactor({
    llm: mockLLM,
    model: 'gpt-4',
    temperature: 0.7
  });
  
  // Create agents for different document types
  const resumeAgent = artifactor.createAgent(resumeTemplate);
  const coverLetterAgent = artifactor.createAgent(coverLetterTemplate);
  const businessCardAgent = artifactor.createAgent(businessCardTemplate);
  
  // Set up global event monitoring
  console.log('📡 Setting up workflow automation...\n');
  
  resumeAgent.on('artifact:completed', async (event) => {
    console.log('✅ Resume completed - triggering downstream updates');
  });
  
  coverLetterAgent.on('artifact:created', (event) => {
    console.log('📝 Cover letter created and linked to resume');
  });
  
  businessCardAgent.on('artifact:created', (event) => {
    console.log('💼 Business card created and linked to resume');
  });
  
  // Step 1: Create master resume
  console.log('📄 Step 1: Creating master resume...');
  const resume = await resumeAgent.create();
  
  await resume.update(`
    Create a resume for Sarah Chen, a Senior Software Engineer at Microsoft.
    She has 5+ years of experience in cloud architecture and team leadership.
    Her email is sarah.chen@example.com, phone is (555) 987-6543, located in Seattle, WA.
    She led cloud migration projects, reduced system latency by 60%, and mentors engineers.
    Her skills include C#, Azure, React, TypeScript, and Kubernetes.
  `);
  
  console.log('Resume status:', resume.getStatus());
  
  // Step 2: Create linked cover letter
  console.log('\n📝 Step 2: Creating linked cover letter...');
  const coverLetter = await coverLetterAgent.create();
  
  // Subscribe cover letter to resume changes
  coverLetter.subscribe(resume, {
    fields: ['header', 'experience', 'skills'],
    autoUpdate: true
  });
  
  // Initial cover letter population
  await coverLetter.update(`
    Create a cover letter for Sarah Chen applying for a Principal Software Engineer position.
    Use information from her resume to highlight relevant experience and achievements.
    Make it professional but engaging.
  `);
  
  console.log('Cover letter status:', coverLetter.getStatus());
  
  // Step 3: Create linked business card
  console.log('\n💼 Step 3: Creating linked business card...');
  const businessCard = await businessCardAgent.create();
  
  // Subscribe business card to resume changes
  businessCard.subscribe(resume, {
    fields: ['header.name', 'header.email', 'header.phone', 'experience[0]'],
    autoUpdate: true
  });
  
  await businessCard.update(`
    Create a professional business card for Sarah Chen based on her resume.
    Use her current position and company information.
  `);
  
  console.log('Business card status:', businessCard.getStatus());
  
  // Step 4: Demonstrate cascade updates
  console.log('\n🔄 Step 4: Testing cascade updates...');
  console.log('Updating resume phone number - watch cascade effect:\n');
  
  await resume.set('header.phone', '(555) 123-4567');
  await resume.set('header.location', 'Redmond, WA');
  
  // Allow subscriptions to process
  await new Promise(resolve => setTimeout(resolve, 100));
  
  console.log('📊 Final document states:');
  console.log('\n📄 Resume Header:');
  console.log(JSON.stringify(resume.get('header'), null, 2));
  
  console.log('\n📝 Cover Letter Header:');
  console.log(JSON.stringify(coverLetter.get('header'), null, 2));
  
  console.log('\n💼 Business Card:');
  console.log(JSON.stringify(businessCard.get(), null, 2));
  
  // Step 5: Version tracking across documents
  console.log('\n📚 Step 5: Version history tracking...');
  
  resume.markRevision('Initial Professional Profile');
  coverLetter.markRevision('Application Package v1');
  businessCard.markRevision('Professional Contact Card');
  
  // Display version histories
  console.log('\nDocument versions:');
  console.log('Resume versions:', resume.getHistory().length);
  console.log('Cover letter versions:', coverLetter.getHistory().length);
  console.log('Business card versions:', businessCard.getHistory().length);
  
  // Step 6: Quality monitoring
  console.log('\n📈 Step 6: Quality assessment...');
  
  const resumeStatus = resume.getStatus();
  const coverLetterStatus = coverLetter.getStatus();
  const businessCardStatus = businessCard.getStatus();
  
  console.log(`Resume quality: ${Math.round(resumeStatus.quality * 100)}% (${resumeStatus.percentage}% complete)`);
  console.log(`Cover letter quality: ${Math.round(coverLetterStatus.quality * 100)}% (${coverLetterStatus.percentage}% complete)`);
  console.log(`Business card quality: ${Math.round(businessCardStatus.quality * 100)}% (${businessCardStatus.percentage}% complete)`);
  
  // Step 7: Workflow completion
  console.log('\n🎉 Workflow Summary:');
  console.log('✅ Created interconnected document suite');
  console.log('✅ Established automatic synchronization');
  console.log('✅ Demonstrated cascade updates');
  console.log('✅ Tracked version history');
  console.log('✅ Monitored quality across documents');
  
  return {
    resume,
    coverLetter,
    businessCard
  };
}

// Advanced subscription patterns
async function advancedSubscriptionExample() {
  console.log('\n🔗 Advanced Subscription Patterns\n');
  
  const artifactor = new Artifactor({ llm: mockLLM });
  
  // Create project documents
  const projectPlan = await artifactor.createAgent({
    schema: {
      type: 'object',
      properties: {
        title: { type: 'string', required: true },
        scope: { type: 'array', items: { type: 'string' } },
        timeline: { type: 'string' },
        resources: { type: 'array', items: { type: 'string' } }
      }
    },
    instructions: { role: "Project manager" },
    completion: { evaluate: () => ({ complete: true, percentage: 100, missing: [], suggestions: [] }) }
  }).create();
  
  const techSpec = await artifactor.createAgent({
    schema: {
      type: 'object',
      properties: {
        architecture: { type: 'string' },
        technologies: { type: 'array', items: { type: 'string' } },
        requirements: { type: 'array', items: { type: 'string' } }
      }
    },
    instructions: { role: "Technical architect" },
    completion: { evaluate: () => ({ complete: true, percentage: 100, missing: [], suggestions: [] }) }
  }).create();
  
  // Conditional subscription - only update tech spec when project is complete
  techSpec.subscribe(projectPlan, {
    autoUpdate: true,
    filter: (sourceData, targetData) => {
      return projectPlan.getStatus().complete;
    }
  });
  
  // Field-specific subscription - only sync specific fields
  const budget = await artifactor.createAgent({
    schema: {
      type: 'object',
      properties: {
        totalCost: { type: 'number' },
        breakdown: { type: 'array', items: { type: 'object' } }
      }
    },
    instructions: { role: "Financial planner" },
    completion: { evaluate: () => ({ complete: true, percentage: 100, missing: [], suggestions: [] }) }
  }).create();
  
  budget.subscribe(projectPlan, {
    fields: ['scope', 'resources'],
    autoUpdate: true
  });
  
  console.log('✅ Advanced subscriptions configured');
  return { projectPlan, techSpec, budget };
}

// Run example if called directly
if (require.main === module) {
  multiDocumentWorkflowExample()
    .then(() => advancedSubscriptionExample())
    .catch(console.error);
}

export { 
  multiDocumentWorkflowExample, 
  advancedSubscriptionExample,
  resumeTemplate,
  coverLetterTemplate,
  businessCardTemplate
};