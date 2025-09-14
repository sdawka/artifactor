#!/usr/bin/env npx tsx
/**
 * Simple demo script to test Artifactor package functionality
 * Run with: npx tsx demo.ts
 */

import { Artifactor, Template, TemplateConfig } from '../src/index';

// Mock LLM client that simulates OpenAI API
const mockLLM = {
  chat: {
    completions: {
      create: async (params: any) => {
        console.log('🤖 LLM called with:', params.messages[params.messages.length - 1].content.substring(0, 100) + '...');
        
        // Simulate realistic AI response based on context
        const content = params.messages[params.messages.length - 1].content.toLowerCase();
        
        if (content.includes('sarah') && content.includes('microsoft')) {
          return {
            choices: [{
              message: {
                content: JSON.stringify({
                  header: {
                    name: "Sarah Johnson",
                    email: "sarah.j@email.com",
                    phone: "555-123-4567",
                    summary: "Senior Software Engineer with 8 years of experience in scalable systems"
                  },
                  experience: [
                    {
                      company: "Microsoft",
                      position: "Senior Software Developer",
                      duration: "2016-2020",
                      achievements: [
                        "Built web applications serving 500K+ users",
                        "Led team of 4 developers on performance optimization project",
                        "Reduced application load times by 60%"
                      ]
                    },
                    {
                      company: "Google",
                      position: "Staff Engineer",
                      duration: "2020-Present",
                      achievements: [
                        "Designed infrastructure handling 2M+ requests per second",
                        "Created mentorship program training 15+ junior engineers",
                        "Expertise in distributed systems and team leadership"
                      ]
                    }
                  ],
                  skills: ["JavaScript", "Python", "Distributed Systems", "Team Leadership"]
                })
              }
            }]
          };
        }
        
        // Default response for other inputs
        return {
          choices: [{
            message: {
              content: JSON.stringify({ message: "Please provide more specific information to help structure this content." })
            }
          }]
        };
      }
    }
  }
};

async function demoBasicUsage() {
  console.log('🚀 Starting Artifactor Demo\n');

  // 1. Create Artifactor instance
  console.log('1️⃣ Creating Artifactor instance...');
  const artifactor = new Artifactor({
    llm: mockLLM,
    model: 'gpt-4',
    temperature: 0.7
  });
  console.log('✅ Artifactor created\n');

  // 2. Define resume template
  console.log('2️⃣ Defining resume template...');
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
      role: "Expert resume writer with 10+ years of experience",
      guidelines: [
        "Focus on quantifiable achievements over job duties",
        "Use active voice and strong action verbs",
        "Tailor content to highlight relevant skills"
      ]
    },
    completion: {
      evaluate: (instance: any) => {
        const data = instance.data || {};
        const missing = [];
        
        if (!data.header?.name) missing.push('name');
        if (!data.header?.email) missing.push('email');
        if (!data.experience?.length) missing.push('work experience');
        
        const percentage = Math.max(0, (1 - missing.length / 3) * 100);
        
        return {
          complete: missing.length === 0 && data.experience?.length >= 2,
          percentage,
          missing,
          suggestions: missing.map((field: string) => `Add ${field} to complete resume`)
        };
      }
    }
  };
  console.log('✅ Resume template defined\n');

  // 3. Create agent and artifact
  console.log('3️⃣ Creating agent and resume artifact...');
  const resumeAgent = artifactor.createAgent(resumeTemplate);
  const resume = await resumeAgent.create();
  
  console.log('📄 Resume ID:', resume.id);
  console.log('📊 Initial status:', resume.getStatus());
  console.log('');

  // 4. Process unstructured input
  console.log('4️⃣ Processing career conversation...');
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

  await resume.update(careerConversation);
  
  console.log('✅ Resume updated with AI processing');
  console.log('📊 New status:', resume.getStatus());
  console.log('📋 Resume data:', JSON.stringify(resume.get(), null, 2));
  console.log('');

  // 5. Direct field editing
  console.log('5️⃣ Testing direct field editing...');
  await resume.set('header.summary', 'Senior Software Engineer specializing in scalable distributed systems and technical leadership');
  
  console.log('✅ Summary updated');
  console.log('👤 Header:', resume.get('header'));
  console.log('');

  // 6. Version history
  console.log('6️⃣ Checking version history...');
  const history = resume.getHistory();
  console.log(`📚 Resume has ${history.length} versions:`);
  history.forEach((version, i) => {
    console.log(`  v${version.version}: ${version.changeType} at ${new Date(version.timestamp).toLocaleTimeString()}`);
  });
  console.log('');

  // 7. Event handling
  console.log('7️⃣ Testing event system...');
  resume.on('field:change', (event: any) => {
    console.log(`🔔 Field changed: ${event.field} = ${JSON.stringify(event.newValue).substring(0, 50)}...`);
  });

  await resume.set('skills', [...resume.get('skills'), 'Machine Learning', 'Cloud Architecture']);
  console.log('');

  console.log('🎉 Demo completed successfully! All core functionality working.');
}

// Run the demo
if (require.main === module) {
  demoBasicUsage().catch((error) => {
    console.error('❌ Demo failed:', error);
    process.exit(1);
  });
}

export { demoBasicUsage };