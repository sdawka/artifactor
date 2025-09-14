/**
 * Basic Resume Generation Example
 * 
 * Demonstrates core Artifactor functionality:
 * - Creating a template with schema validation
 * - Using a mock LLM client for demonstration
 * - Creating an AI agent and artifact instance
 * - AI-assisted updates and status tracking
 * - Error handling and validation
 */

import { 
  Artifactor, 
  LLMClient, 
  TemplateConfig, 
  Schema,
  ArtifactorConfig
} from 'artifactor';

// Mock LLM Client - simulates OpenAI-compatible API responses
class MockLLMClient implements LLMClient {
  chat = {
    completions: {
      create: async (params: any) => {
        const messages = params.messages;
        const lastMessage = messages[messages.length - 1];
        
        // Simulate AI responses based on the input
        let response = '';
        
        if (lastMessage.content.includes('update') || lastMessage.content.includes('add')) {
          // Simulate updating resume data
          if (lastMessage.content.toLowerCase().includes('experience')) {
            response = JSON.stringify({
              experience: [{
                company: "Tech Corp",
                position: "Senior Developer",
                duration: "2020-present",
                responsibilities: ["Led development team", "Implemented CI/CD"]
              }]
            });
          } else if (lastMessage.content.toLowerCase().includes('education')) {
            response = JSON.stringify({
              education: [{
                institution: "University of Technology",
                degree: "Bachelor of Computer Science",
                year: "2020"
              }]
            });
          } else {
            response = JSON.stringify({
              name: "Jane Doe",
              email: "jane.doe@email.com",
              phone: "+1-555-0123",
              summary: "Experienced software developer with 5+ years in web technologies"
            });
          }
        } else if (lastMessage.content.includes('questions')) {
          // Generate realistic questions about missing resume data
          response = JSON.stringify([
            "What specific technologies have you worked with?",
            "Can you provide more details about your recent projects?",
            "What certifications or achievements would you like to highlight?"
          ]);
        } else if (lastMessage.content.includes('coherence')) {
          // Simulate coherence checking
          response = JSON.stringify({
            coherent: true,
            suggestions: ["Consider adding more specific metrics to your achievements"]
          });
        } else {
          // Default response
          response = JSON.stringify({
            name: "John Smith",
            email: "john.smith@email.com",
            phone: "+1-555-0100"
          });
        }
        
        return {
          choices: [{
            message: {
              content: response
            }
          }]
        };
      }
    }
  };
}

// Resume schema definition
const resumeSchema: Schema = {
  type: 'object',
  properties: {
    personalInfo: {
      type: 'object',
      required: true,
      properties: {
        name: { type: 'string', required: true },
        email: { type: 'string', required: true },
        phone: { type: 'string' },
        location: { type: 'string' }
      }
    },
    summary: { type: 'text', required: true },
    experience: {
      type: 'array',
      items: {
        type: 'object',
        properties: {
          company: { type: 'string', required: true },
          position: { type: 'string', required: true },
          duration: { type: 'string', required: true },
          responsibilities: {
            type: 'array',
            items: { type: 'string' }
          }
        }
      }
    },
    education: {
      type: 'array',
      items: {
        type: 'object',
        properties: {
          institution: { type: 'string', required: true },
          degree: { type: 'string', required: true },
          year: { type: 'string' }
        }
      }
    },
    skills: {
      type: 'array',
      items: { type: 'string' }
    }
  }
};

// Template configuration
const resumeTemplate: TemplateConfig = {
  schema: resumeSchema,
  instructions: {
    role: "Professional resume writer and career advisor",
    guidelines: [
      "Create compelling, professional resume content",
      "Use action verbs and quantifiable achievements",
      "Maintain consistent formatting and tone",
      "Highlight relevant skills and experience",
      "Keep content concise but comprehensive"
    ],
    examples: [{
      input: "Add my experience at Google as a software engineer",
      output: {
        experience: [{
          company: "Google",
          position: "Software Engineer",
          duration: "2019-2022",
          responsibilities: [
            "Developed scalable web applications serving millions of users",
            "Collaborated with cross-functional teams on product features",
            "Mentored junior developers and conducted code reviews"
          ]
        }]
      }
    }]
  },
  completion: {
    evaluate: (instance: any) => {
      const data = instance.data || {};
      const missing: string[] = [];
      let total = 0;
      let completed = 0;
      
      // Check required fields
      if (!data.personalInfo?.name) missing.push("personal name");
      if (!data.personalInfo?.email) missing.push("email address");
      if (!data.summary) missing.push("professional summary");
      
      total = 3; // Base requirements
      completed = total - missing.length;
      
      // Check optional but important sections
      if (!data.experience || data.experience.length === 0) {
        missing.push("work experience");
        total++;
      } else {
        completed++;
        total++;
      }
      
      if (!data.education || data.education.length === 0) {
        missing.push("education background");
        total++;
      } else {
        completed++;
        total++;
      }
      
      const percentage = total > 0 ? (completed / total) * 100 : 0;
      const isComplete = percentage >= 80; // 80% completion threshold
      
      const suggestions: string[] = [];
      if (missing.length > 0) {
        suggestions.push(`Add missing information: ${missing.join(', ')}`);
      }
      if (percentage < 100) {
        suggestions.push("Consider adding skills, certifications, or achievements");
      }
      
      return {
        complete: isComplete,
        percentage: Math.round(percentage),
        missing,
        suggestions
      };
    }
  },
  quality: {
    desirable: [
      {
        name: "has_quantifiable_achievements",
        weight: 0.3,
        check: (content: any) => {
          const text = JSON.stringify(content).toLowerCase();
          return /\d+%|\d+\+|increased|improved|reduced|saved/.test(text);
        }
      },
      {
        name: "uses_action_verbs",
        weight: 0.2,
        check: (content: any) => {
          const text = JSON.stringify(content).toLowerCase();
          return /led|managed|developed|implemented|created|designed|optimized/.test(text);
        }
      }
    ],
    undesirable: [
      {
        name: "has_typos_or_errors",
        weight: -0.4,
        check: (content: any) => {
          const text = JSON.stringify(content).toLowerCase();
          // Simple check for common issues
          return /teh|recieve|occured|seperate/.test(text);
        }
      }
    ]
  }
};

async function demonstrateBasicUsage() {
  console.log("🚀 Artifactor Basic Usage Example - Resume Generation\n");
  
  try {
    // Step 1: Initialize Artifactor with mock LLM
    console.log("📋 Step 1: Initialize Artifactor");
    const mockClient = new MockLLMClient();
    const config: ArtifactorConfig = {
      llm: mockClient,
      model: "gpt-3.5-turbo",
      temperature: 0.7,
      maxTokens: 1000
    };
    
    const artifactor = new Artifactor(config);
    console.log("✅ Artifactor initialized with mock LLM client\n");
    
    // Step 2: Create AI agent with resume template
    console.log("🤖 Step 2: Create AI Agent");
    const resumeAgent = artifactor.createAgent(resumeTemplate);
    console.log("✅ Resume agent created with template and validation rules\n");
    
    // Step 3: Create artifact instance
    console.log("📄 Step 3: Create Resume Artifact");
    const resume = await resumeAgent.create({
      personalInfo: {
        name: "John Smith"
      }
    });
    console.log(`✅ Resume artifact created with ID: ${resume.id}`);
    console.log(`📊 Initial status: ${resume.status.percentage}% complete\n`);
    
    // Step 4: Check initial status and missing information
    console.log("🔍 Step 4: Analyze Current Status");
    const initialStatus = resume.getStatus();
    console.log("Status Analysis:");
    console.log(`- Completion: ${initialStatus.percentage}%`);
    console.log(`- Quality Score: ${initialStatus.quality}/10`);
    console.log(`- Missing: ${initialStatus.missing.join(', ')}`);
    console.log(`- Suggestions: ${initialStatus.suggestions.join('; ')}\n`);
    
    // Step 5: Get AI-generated questions
    console.log("❓ Step 5: Get AI Questions");
    const questions = await resume.getQuestions();
    console.log("AI-Generated Questions:");
    questions.forEach((q, i) => console.log(`  ${i + 1}. ${q}`));
    console.log();
    
    // Step 6: AI-assisted updates
    console.log("✏️  Step 6: AI-Assisted Updates");
    
    // Add contact information
    console.log("Adding contact information...");
    await resume.update("Add email john.smith@email.com and phone +1-555-0100");
    console.log(`📈 Status after contact info: ${resume.getStatus().percentage}% complete`);
    
    // Add professional summary
    console.log("Adding professional summary...");
    await resume.update("Add a professional summary: Experienced software developer with 5+ years in web technologies");
    console.log(`📈 Status after summary: ${resume.getStatus().percentage}% complete`);
    
    // Add work experience
    console.log("Adding work experience...");
    await resume.update("Add experience: Software Engineer at Tech Corp from 2020-present, led development team and implemented CI/CD");
    console.log(`📈 Status after experience: ${resume.getStatus().percentage}% complete`);
    
    // Step 7: Direct field updates
    console.log("\n🎯 Step 7: Direct Field Updates");
    await resume.set('skills', ['JavaScript', 'TypeScript', 'React', 'Node.js', 'Docker']);
    console.log("✅ Skills added directly");
    
    // Step 8: Version history and revision management
    console.log("\n📚 Step 8: Version Management");
    resume.markRevision("Initial Complete Version");
    console.log("✅ Revision marked");
    
    const history = resume.getHistory();
    console.log(`📖 Version history: ${history.length} versions`);
    history.forEach((version, i) => {
      console.log(`  v${version.version}: ${version.changeType} (${new Date(version.timestamp).toLocaleTimeString()})`);
    });
    
    // Step 9: Final status and data display
    console.log("\n🎉 Step 9: Final Result");
    const finalStatus = resume.getStatus();
    console.log("Final Status:");
    console.log(`- Completion: ${finalStatus.percentage}%`);
    console.log(`- Quality Score: ${finalStatus.quality}/10`);
    console.log(`- Complete: ${finalStatus.complete ? 'Yes' : 'No'}`);
    
    if (finalStatus.missing.length > 0) {
      console.log(`- Still Missing: ${finalStatus.missing.join(', ')}`);
    }
    
    console.log("\nFinal Resume Data:");
    console.log(JSON.stringify(resume.data, null, 2));
    
    // Step 10: Error handling demonstration
    console.log("\n⚠️  Step 10: Error Handling Demo");
    try {
      await resume.set('personalInfo.email', 'invalid-email');
    } catch (error) {
      console.log(`✅ Validation error caught: ${error.message}`);
    }
    
    console.log("\n🎯 Basic usage demonstration complete!");
    console.log("✨ The resume artifact is now ready for further customization or export.");
    
  } catch (error) {
    console.error("❌ Error in demonstration:", error);
    
    // Show detailed error information
    if (error.code) {
      console.error(`Error Code: ${error.code}`);
    }
    if (error.context) {
      console.error(`Context:`, error.context);
    }
  }
}

// Event handling demonstration
async function demonstrateEventHandling() {
  console.log("\n🎭 Event Handling Demonstration\n");
  
  const mockClient = new MockLLMClient();
  const artifactor = new Artifactor({ llm: mockClient });
  const agent = artifactor.createAgent(resumeTemplate);
  
  // Set up event listeners
  agent.on('artifact:created', (event: any) => {
    console.log(`🎉 Artifact created: ${event.artifactId}`);
  });
  
  agent.on('artifact:updated', (event: any) => {
    console.log(`📝 Artifact updated: ${event.artifactId} (${event.changeType})`);
  });
  
  const resume = await agent.create();
  
  // Listen to specific artifact events
  resume.on('status:changed', (status: any) => {
    console.log(`📊 Status changed: ${status.percentage}% complete`);
  });
  
  resume.on('quality:improved', (quality: any) => {
    console.log(`⭐ Quality improved to ${quality.score}/10`);
  });
  
  // Trigger some updates to see events
  await resume.update("Add name John Doe and email john@example.com");
  await resume.update("Add summary: Passionate software developer");
  
  console.log("✅ Event handling demonstration complete\n");
}

// Run the demonstrations
async function main() {
  await demonstrateBasicUsage();
  await demonstrateEventHandling();
}

// Execute if run directly
if (import.meta.url === `file://${process.argv[1]}`) {
  main().catch(console.error);
}

export { 
  MockLLMClient, 
  resumeTemplate, 
  resumeSchema, 
  demonstrateBasicUsage,
  demonstrateEventHandling
};