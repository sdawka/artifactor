/**
 * Resume Builder Example
 * 
 * Demonstrates creating a structured resume from natural language input
 * with iterative improvements and AI suggestions.
 */

import { Artifactor } from '../../..';

// Mock LLM for resume generation
const mockLLM = {
  chat: {
    completions: {
      create: async (params: any) => ({
        choices: [{ 
          message: { 
            content: JSON.stringify({
              header: {
                name: "Alex Johnson",
                email: "alex.johnson@example.com",
                phone: "(555) 123-4567",
                location: "San Francisco, CA",
                summary: "Experienced software engineer with expertise in full-stack development and team leadership"
              },
              experience: [
                {
                  company: "Google",
                  position: "Senior Software Engineer",
                  duration: "2020-Present",
                  achievements: [
                    "Led development of microservices architecture serving 10M+ users",
                    "Improved system performance by 40% through optimization initiatives",
                    "Mentored 5 junior developers and established code review processes"
                  ]
                },
                {
                  company: "Microsoft",
                  position: "Software Engineer",
                  duration: "2017-2020", 
                  achievements: [
                    "Developed cloud-based solutions using Azure services",
                    "Collaborated on cross-functional teams to deliver enterprise features",
                    "Implemented automated testing frameworks reducing bugs by 30%"
                  ]
                }
              ],
              skills: [
                "JavaScript/TypeScript", "React", "Node.js", "Python",
                "AWS/Azure", "Docker", "Kubernetes", "PostgreSQL"
              ],
              education: [
                {
                  degree: "Bachelor of Science in Computer Science",
                  school: "Stanford University",
                  year: "2017"
                }
              ]
            })
          } 
        }]
      })
    }
  }
};

// Resume template with rich schema
const resumeTemplate = {
  schema: {
    type: 'object',
    properties: {
      header: {
        type: 'object',
        required: true,
        properties: {
          name: { type: 'string', required: true },
          email: { type: 'string', required: true },
          phone: { type: 'string' },
          location: { type: 'string' },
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
      },
      education: {
        type: 'array',
        items: {
          type: 'object',
          properties: {
            degree: { type: 'string', required: true },
            school: { type: 'string', required: true },
            year: { type: 'string' }
          }
        }
      }
    }
  },
  
  instructions: {
    role: "Expert resume writer with 15+ years of experience",
    guidelines: [
      "Focus on quantifiable achievements over job duties",
      "Use strong action verbs and active voice",
      "Tailor content to highlight relevant skills",
      "Ensure consistent formatting throughout",
      "Include specific metrics and impact where possible"
    ],
    examples: [
      {
        input: "I worked at Google for 3 years as a software engineer",
        output: {
          company: "Google",
          position: "Software Engineer",
          duration: "2020-2023",
          achievements: [
            "Developed scalable microservices serving 1M+ daily users",
            "Reduced API response time by 40% through caching optimization"
          ]
        }
      }
    ]
  },
  
  completion: {
    evaluate: (instance: any) => {
      const data = instance.data || {};
      const missing = [];
      let score = 0;
      
      if (!data.header?.name) missing.push('name');
      if (!data.header?.email) missing.push('email');
      if (!data.experience?.length) missing.push('work experience');
      
      // Calculate completion percentage
      score += data.header?.name ? 25 : 0;
      score += data.header?.email ? 25 : 0;
      score += data.experience?.length ? 30 : 0;
      score += data.skills?.length ? 10 : 0;
      score += data.education?.length ? 10 : 0;
      
      return {
        complete: missing.length === 0,
        percentage: score,
        missing,
        suggestions: missing.map(field => `Add ${field} to complete your resume`)
      };
    }
  }
};

async function resumeBuilderExample() {
  console.log('📄 Resume Builder Example\n');
  
  // Initialize Artifactor
  const artifactor = new Artifactor({
    llm: mockLLM,
    model: 'gpt-4',
    temperature: 0.7
  });
  
  // Create resume agent
  const resumeAgent = artifactor.createAgent(resumeTemplate);
  
  // Set up event listeners
  resumeAgent.on('artifact:created', (event) => {
    console.log(`📝 Resume created: ${event.artifactId}`);
  });
  
  resumeAgent.on('artifact:completed', (event) => {
    console.log('🎉 Resume completed!');
  });
  
  // Create resume
  const resume = await resumeAgent.create();
  
  console.log('📊 Initial status:', resume.getStatus());
  
  // Step 1: Add basic information
  console.log('\n📝 Step 1: Adding basic information...');
  await resume.update(`
    I'm Alex Johnson, a software engineer with 8 years of experience.
    My email is alex.johnson@example.com and I live in San Francisco.
    I started at Microsoft in 2017 as a Software Engineer, worked on cloud solutions.
    In 2020 I joined Google as Senior Software Engineer, working on large-scale systems.
  `);
  
  console.log('After basic info:', resume.getStatus());
  
  // Step 2: Add skills and education
  console.log('\n🛠️  Step 2: Adding skills and education...');
  await resume.update(`
    My main skills include JavaScript, TypeScript, React, Node.js, Python.
    I also work with AWS, Docker, Kubernetes, and PostgreSQL.
    I graduated from Stanford University in 2017 with a Computer Science degree.
  `);
  
  console.log('After skills/education:', resume.getStatus());
  
  // Step 3: Enhance with specific achievements
  console.log('\n🏆 Step 3: Enhancing with achievements...');
  await resume.update(`
    At Google, I led the development of microservices serving over 10 million users,
    improved performance by 40%, and mentored 5 junior developers.
    At Microsoft, I built cloud solutions, worked on enterprise features,
    and reduced bugs by 30% through automated testing.
  `);
  
  console.log('After achievements:', resume.getStatus());
  
  // Display final resume
  console.log('\n📄 Final Resume:');
  console.log(JSON.stringify(resume.get(), null, 2));
  
  // Get improvement suggestions
  const suggestions = await resume.getQuestions();
  console.log('\n💡 AI suggestions for improvement:');
  suggestions.forEach((suggestion, i) => {
    console.log(`  ${i + 1}. ${suggestion}`);
  });
  
  // Version history
  console.log('\n📚 Version history:');
  const history = resume.getHistory();
  history.forEach((entry, i) => {
    console.log(`  v${entry.version}: ${entry.changeType} at ${new Date(entry.timestamp).toLocaleTimeString()}`);
  });
  
  return resume;
}

// Run example if called directly
if (require.main === module) {
  resumeBuilderExample().catch(console.error);
}

export { resumeBuilderExample, resumeTemplate };