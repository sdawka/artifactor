/**
 * Mock LLM Demo
 * 
 * Comprehensive demonstration of realistic mock LLM clients:
 * - Context-aware response generation
 * - Conversation memory and state tracking
 * - Realistic response timing and variability
 * - Error simulation and recovery
 * - Multiple response strategies
 * - Token usage simulation
 */

import { 
  Artifactor, 
  LLMClient, 
  TemplateConfig, 
  Schema,
  ArtifactorConfig
} from 'artifactor';

// Realistic Mock LLM with conversation context
class RealisticMockLLM implements LLMClient {
  private conversationHistory: Array<{
    role: 'system' | 'user' | 'assistant';
    content: string;
    timestamp: number;
  }> = [];
  
  private responseDelay: number = 800; // Simulate API latency
  private errorRate: number = 0; // 0 = no errors, 0.1 = 10% error rate
  private tokenUsage = { prompt: 0, completion: 0 };
  
  constructor(options: {
    responseDelay?: number;
    errorRate?: number;
  } = {}) {
    this.responseDelay = options.responseDelay || 800;
    this.errorRate = options.errorRate || 0;
  }

  chat = {
    completions: {
      create: async (params: any): Promise<any> => {
        // Simulate network delay
        await this.delay(this.responseDelay + Math.random() * 200);
        
        // Simulate occasional errors
        if (Math.random() < this.errorRate) {
          throw new Error("Rate limit exceeded. Please try again later.");
        }
        
        const messages = params.messages;
        const lastMessage = messages[messages.length - 1];
        
        // Update conversation history
        this.conversationHistory.push({
          role: lastMessage.role,
          content: lastMessage.content,
          timestamp: Date.now()
        });
        
        // Generate contextual response
        const response = await this.generateContextualResponse(messages, params);
        
        // Track token usage
        const promptTokens = this.estimateTokens(messages.map((m: any) => m.content).join(' '));
        const completionTokens = this.estimateTokens(response);
        
        this.tokenUsage.prompt += promptTokens;
        this.tokenUsage.completion += completionTokens;
        
        // Add response to history
        this.conversationHistory.push({
          role: 'assistant',
          content: response,
          timestamp: Date.now()
        });
        
        return {
          id: `chatcmpl-${Date.now()}`,
          object: "chat.completion",
          created: Math.floor(Date.now() / 1000),
          model: params.model || "gpt-3.5-turbo",
          choices: [{
            index: 0,
            message: {
              role: "assistant",
              content: response
            },
            finish_reason: "stop"
          }],
          usage: {
            prompt_tokens: promptTokens,
            completion_tokens: completionTokens,
            total_tokens: promptTokens + completionTokens
          }
        };
      }
    }
  };

  private async delay(ms: number): Promise<void> {
    return new Promise(resolve => setTimeout(resolve, ms));
  }

  private estimateTokens(text: string): number {
    // Rough estimation: 1 token ≈ 4 characters for English
    return Math.ceil(text.length / 4);
  }

  private async generateContextualResponse(messages: any[], params: any): Promise<string> {
    const lastMessage = messages[messages.length - 1];
    const content = lastMessage.content.toLowerCase();
    const systemMessage = messages.find((m: any) => m.role === 'system')?.content || '';
    
    // Analyze context for intelligent responses
    const context = this.analyzeContext(content, systemMessage);
    
    // Generate response based on context
    if (context.intent === 'update_request') {
      return JSON.stringify(this.generateUpdateResponse(context));
    } else if (context.intent === 'question_request') {
      return JSON.stringify(this.generateQuestions(context));
    } else if (context.intent === 'coherence_check') {
      return JSON.stringify(this.generateCoherenceCheck(context));
    } else if (context.intent === 'content_generation') {
      return JSON.stringify(this.generateContent(context));
    } else {
      return JSON.stringify(this.generateGenericResponse(context));
    }
  }

  private analyzeContext(content: string, systemMessage: string): any {
    const context = {
      intent: 'generic',
      domain: 'general',
      entities: [] as string[],
      tone: 'professional',
      complexity: 'medium'
    };
    
    // Intent detection
    if (content.includes('update') || content.includes('add') || content.includes('modify')) {
      context.intent = 'update_request';
    } else if (content.includes('questions') || content.includes('what') || content.includes('how')) {
      context.intent = 'question_request';
    } else if (content.includes('coherence') || content.includes('consistent') || content.includes('check')) {
      context.intent = 'coherence_check';
    } else if (content.includes('create') || content.includes('generate') || content.includes('write')) {
      context.intent = 'content_generation';
    }
    
    // Domain detection
    if (systemMessage.includes('resume') || content.includes('resume') || content.includes('experience')) {
      context.domain = 'resume';
    } else if (systemMessage.includes('project') || content.includes('project') || content.includes('milestone')) {
      context.domain = 'project_management';
    } else if (systemMessage.includes('blog') || content.includes('article') || content.includes('content')) {
      context.domain = 'content_writing';
    }
    
    // Entity extraction (simple keyword detection)
    const entities = [];
    if (content.includes('experience')) entities.push('experience');
    if (content.includes('education')) entities.push('education');
    if (content.includes('skills')) entities.push('skills');
    if (content.includes('budget')) entities.push('budget');
    if (content.includes('timeline')) entities.push('timeline');
    if (content.includes('team')) entities.push('team');
    context.entities = entities;
    
    return context;
  }

  private generateUpdateResponse(context: any): any {
    const responses = {
      resume: {
        experience: {
          company: "TechCorp Inc.",
          position: "Senior Software Engineer",
          duration: "2020-2023",
          responsibilities: [
            "Led development of microservices architecture serving 1M+ users",
            "Mentored team of 5 junior developers",
            "Reduced system latency by 40% through optimization",
            "Implemented CI/CD pipelines reducing deployment time by 60%"
          ],
          technologies: ["React", "Node.js", "AWS", "Docker", "Kubernetes"]
        },
        education: {
          institution: "Stanford University",
          degree: "Master of Science in Computer Science",
          year: "2018",
          gpa: "3.8/4.0",
          relevant_courses: ["Machine Learning", "Distributed Systems", "Software Engineering"]
        },
        skills: [
          "JavaScript/TypeScript", "Python", "React", "Node.js", 
          "AWS", "Docker", "Kubernetes", "GraphQL", "MongoDB"
        ]
      },
      project_management: {
        budget: {
          total: 250000,
          allocated: 180000,
          remaining: 70000,
          breakdown: [
            { category: "Development", amount: 120000, percentage: 48 },
            { category: "Design & UX", amount: 40000, percentage: 16 },
            { category: "Testing & QA", amount: 30000, percentage: 12 },
            { category: "Infrastructure", amount: 35000, percentage: 14 },
            { category: "Marketing", amount: 25000, percentage: 10 }
          ]
        },
        timeline: [
          {
            phase: "Planning & Analysis",
            duration: "4 weeks",
            start: "2024-01-15",
            end: "2024-02-12",
            deliverables: ["Requirements Document", "Technical Specifications", "Project Charter"]
          },
          {
            phase: "Development Phase 1",
            duration: "8 weeks", 
            start: "2024-02-13",
            end: "2024-04-08",
            deliverables: ["Core API", "Database Schema", "Authentication System"]
          }
        ],
        team: [
          {
            name: "Sarah Johnson",
            role: "Project Manager",
            allocation: 100,
            skills: ["Agile", "Risk Management", "Stakeholder Management"]
          },
          {
            name: "Mike Chen",
            role: "Technical Lead",
            allocation: 90,
            skills: ["Node.js", "React", "System Architecture", "Team Leadership"]
          }
        ]
      },
      content_writing: {
        title: "The Future of AI-Driven Development",
        content: `The landscape of software development is rapidly evolving with the integration of artificial intelligence. 
        
        As we move into 2024, AI-assisted development tools are becoming indispensable for modern development teams. These tools don't just automate repetitive tasks—they fundamentally change how we approach problem-solving in software engineering.
        
        Key trends include:
        - Intelligent code completion and generation
        - Automated testing and bug detection  
        - Natural language to code translation
        - Predictive project management insights
        
        The most successful teams will be those who learn to collaborate effectively with AI while maintaining their creativity and critical thinking skills.`,
        metadata: {
          tags: ["AI", "Development", "Future", "Technology", "Innovation"],
          category: "Technology",
          wordCount: 120,
          readTime: 1,
          seoScore: 85
        }
      }
    };
    
    const domainResponse = responses[context.domain as keyof typeof responses] || {};
    
    if (context.entities.length > 0) {
      // Return specific entity data if requested
      const entity = context.entities[0];
      return domainResponse[entity as keyof typeof domainResponse] || domainResponse;
    }
    
    return domainResponse;
  }

  private generateQuestions(context: any): string[] {
    const questionSets = {
      resume: [
        "What specific technologies have you worked with in your recent roles?",
        "Can you quantify your achievements with metrics (e.g., performance improvements, team size)?",
        "What certifications or professional development activities would you like to highlight?",
        "Are there any volunteer work or side projects that demonstrate relevant skills?",
        "What type of companies or roles are you targeting with this resume?"
      ],
      project_management: [
        "What are the key business objectives this project aims to achieve?",
        "Are there any regulatory or compliance requirements to consider?",
        "What are the potential risks that could impact the project timeline or budget?",
        "Who are the key stakeholders and what are their expectations?",
        "What technology constraints or preferences should guide the technical decisions?"
      ],
      content_writing: [
        "Who is your target audience for this content?",
        "What action do you want readers to take after reading this?",
        "Are there specific keywords or topics you want to emphasize for SEO?",
        "What tone and style best fits your brand voice?",
        "Do you have any examples or case studies that would strengthen the content?"
      ]
    };
    
    const fallbackQuestions = [
      "What additional context or background information would be helpful?",
      "Are there specific requirements or constraints we should consider?",
      "What is the primary goal or objective you're trying to achieve?",
      "Who is the intended audience or stakeholder for this work?",
      "What success criteria will you use to evaluate the final result?"
    ];
    
    return questionSets[context.domain as keyof typeof questionSets] || fallbackQuestions;
  }

  private generateCoherenceCheck(context: any): any {
    const coherenceResults = [
      {
        coherent: true,
        score: 0.92,
        suggestions: [
          "Consider adding more specific metrics to quantify achievements",
          "Ensure consistent formatting across all sections",
          "Add transition sentences between major sections for better flow"
        ],
        issues: []
      },
      {
        coherent: true,
        score: 0.87,
        suggestions: [
          "Some technical terms could benefit from brief explanations",
          "Consider reordering sections for better logical flow",
          "Timeline dates should be consistent in format"
        ],
        issues: [
          "Minor inconsistency in date formatting detected"
        ]
      },
      {
        coherent: false,
        score: 0.65,
        suggestions: [
          "Resolve contradictory information about project timeline",
          "Clarify roles and responsibilities to avoid overlap",
          "Ensure all referenced documents and resources are properly linked"
        ],
        issues: [
          "Timeline conflict between milestone dates and project phases",
          "Budget allocation exceeds total budget by 5%"
        ]
      }
    ];
    
    // Return random coherence result to simulate variability
    return coherenceResults[Math.floor(Math.random() * coherenceResults.length)];
  }

  private generateContent(context: any): any {
    const contentTemplates = {
      resume: {
        professional_summary: "Results-driven software engineer with 5+ years of experience building scalable web applications. Proven track record of leading cross-functional teams and delivering high-impact solutions that drive business growth. Expertise in full-stack development, cloud architecture, and agile methodologies.",
        experience: {
          company: "Innovation Labs",
          position: "Senior Full-Stack Developer",
          duration: "2021-Present",
          achievements: [
            "Architected and launched microservices platform handling 10M+ daily requests",
            "Led migration from monolithic to serverless architecture, reducing costs by 35%",
            "Built real-time analytics dashboard increasing user engagement by 28%"
          ]
        }
      },
      project_management: {
        project_overview: "Digital transformation initiative to modernize legacy systems and improve operational efficiency. The project will implement cloud-native solutions, automate manual processes, and establish data-driven decision-making capabilities across the organization.",
        success_metrics: [
          "50% reduction in manual processing time",
          "99.9% system uptime and reliability",
          "30% improvement in customer satisfaction scores",
          "ROI of 200% within 18 months"
        ]
      },
      content_writing: {
        introduction: "In today's rapidly evolving digital landscape, businesses face unprecedented challenges and opportunities. The convergence of artificial intelligence, cloud computing, and data analytics is reshaping how organizations operate and compete.",
        key_points: [
          "Technology adoption accelerating across all industries",
          "Remote work driving demand for digital collaboration tools",
          "AI and automation transforming traditional business processes",
          "Data privacy and security becoming paramount concerns"
        ]
      }
    };
    
    return contentTemplates[context.domain as keyof typeof contentTemplates] || {
      message: "Content generated successfully based on your requirements",
      content: "This is placeholder content that would be tailored to your specific needs and context."
    };
  }

  private generateGenericResponse(context: any): any {
    return {
      status: "completed",
      message: "Your request has been processed successfully",
      timestamp: new Date().toISOString(),
      confidence: 0.85 + Math.random() * 0.14, // Random confidence between 0.85-0.99
      context: {
        intent_detected: context.intent,
        domain: context.domain,
        entities_found: context.entities
      }
    };
  }

  // Utility methods for monitoring and debugging
  getConversationHistory(): any[] {
    return [...this.conversationHistory];
  }

  getTokenUsage(): { prompt: number; completion: number; total: number } {
    return {
      prompt: this.tokenUsage.prompt,
      completion: this.tokenUsage.completion,
      total: this.tokenUsage.prompt + this.tokenUsage.completion
    };
  }

  setResponseDelay(ms: number): void {
    this.responseDelay = ms;
  }

  setErrorRate(rate: number): void {
    this.errorRate = Math.max(0, Math.min(1, rate));
  }

  reset(): void {
    this.conversationHistory = [];
    this.tokenUsage = { prompt: 0, completion: 0 };
  }
}

// Demo scenarios
async function demonstrateResumeScenario(artifactor: Artifactor): Promise<void> {
  console.log("📄 Resume Generation Scenario");
  console.log("=============================\n");
  
  const resumeTemplate: TemplateConfig = {
    schema: {
      type: 'object',
      properties: {
        name: { type: 'string', required: true },
        email: { type: 'string', required: true },
        summary: { type: 'text' },
        experience: { type: 'array', items: { type: 'object', properties: {} } },
        education: { type: 'array', items: { type: 'object', properties: {} } },
        skills: { type: 'array', items: { type: 'string' } }
      }
    },
    instructions: {
      role: "Professional resume writer",
      guidelines: ["Create compelling resume content", "Use action verbs and metrics"]
    },
    completion: {
      evaluate: () => ({ complete: true, percentage: 100, missing: [], suggestions: [] })
    }
  };
  
  const agent = artifactor.createAgent(resumeTemplate);
  const resume = await agent.create({
    name: "Alex Thompson",
    email: "alex.thompson@example.com"
  });
  
  console.log("🔄 Adding professional experience...");
  await resume.update("Add my experience as a Senior Software Engineer at TechCorp from 2020-2023");
  
  console.log("🎓 Adding education...");
  await resume.update("Add my Master's degree in Computer Science from Stanford");
  
  console.log("💼 Adding technical skills...");
  await resume.update("Add my technical skills in React, Node.js, AWS, and Python");
  
  console.log("❓ Getting AI questions...");
  const questions = await resume.getQuestions();
  
  console.log("📊 Final resume data:");
  console.log(JSON.stringify(resume.data, null, 2));
  
  console.log("\n🤔 AI-generated questions:");
  questions.forEach((q, i) => console.log(`  ${i + 1}. ${q}`));
}

async function demonstrateProjectManagementScenario(artifactor: Artifactor): Promise<void> {
  console.log("\n🏗️  Project Management Scenario");
  console.log("===============================\n");
  
  const projectTemplate: TemplateConfig = {
    schema: {
      type: 'object',
      properties: {
        name: { type: 'string', required: true },
        description: { type: 'text', required: true },
        budget: { type: 'object', properties: {} },
        timeline: { type: 'array', items: { type: 'object', properties: {} } },
        team: { type: 'array', items: { type: 'object', properties: {} } }
      }
    },
    instructions: {
      role: "Expert project manager",
      guidelines: ["Create comprehensive project plans", "Include realistic timelines and budgets"]
    },
    completion: {
      evaluate: () => ({ complete: true, percentage: 100, missing: [], suggestions: [] })
    }
  };
  
  const agent = artifactor.createAgent(projectTemplate);
  const project = await agent.create({
    name: "Digital Platform Modernization",
    description: "Modernize legacy systems to cloud-native architecture"
  });
  
  console.log("💰 Adding budget information...");
  await project.update("Add project budget of $250,000 with breakdown by category");
  
  console.log("📅 Adding project timeline...");
  await project.update("Add project timeline with planning, development, and deployment phases");
  
  console.log("👥 Adding team members...");
  await project.update("Add core team including project manager, tech lead, and developers");
  
  console.log("📊 Final project plan:");
  console.log(JSON.stringify(project.data, null, 2));
}

async function demonstratePerformanceMonitoring(mockLLM: RealisticMockLLM): Promise<void> {
  console.log("\n⚡ Performance Monitoring Demo");
  console.log("===============================\n");
  
  const startTime = Date.now();
  
  // Simulate various response times
  mockLLM.setResponseDelay(100); // Fast responses
  
  console.log("🚀 Testing with fast response times...");
  await mockLLM.chat.completions.create({
    model: "gpt-3.5-turbo",
    messages: [{ role: "user", content: "Generate a quick summary" }]
  });
  
  mockLLM.setResponseDelay(1500); // Slower responses
  console.log("🐌 Testing with slower response times...");
  await mockLLM.chat.completions.create({
    model: "gpt-4",
    messages: [{ role: "user", content: "Generate detailed content" }]
  });
  
  // Error rate testing
  mockLLM.setErrorRate(0.5); // 50% error rate
  console.log("⚠️  Testing error handling...");
  
  let errorCount = 0;
  for (let i = 0; i < 5; i++) {
    try {
      await mockLLM.chat.completions.create({
        model: "gpt-3.5-turbo",
        messages: [{ role: "user", content: `Test message ${i}` }]
      });
    } catch (error) {
      errorCount++;
      const errorMessage = error instanceof Error ? error.message : String(error);
      console.log(`  ❌ Error on attempt ${i + 1}: ${errorMessage}`);
    }
  }
  
  mockLLM.setErrorRate(0); // Reset error rate
  
  const totalTime = Date.now() - startTime;
  const tokenUsage = mockLLM.getTokenUsage();
  
  console.log(`\n📈 Performance Summary:`);
  console.log(`  Total time: ${totalTime}ms`);
  console.log(`  Errors encountered: ${errorCount}/5`);
  console.log(`  Token usage: ${tokenUsage.total} tokens`);
  console.log(`    - Prompt: ${tokenUsage.prompt}`);
  console.log(`    - Completion: ${tokenUsage.completion}`);
}

async function runMockLLMDemo(): Promise<void> {
  console.log("🎭 Realistic Mock LLM Demonstration\n");
  console.log("This demo shows how to create sophisticated mock LLM clients");
  console.log("that provide realistic responses for testing and development.\n");
  
  // Initialize with realistic settings
  const mockLLM = new RealisticMockLLM({
    responseDelay: 800, // 800ms average delay
    errorRate: 0.02     // 2% error rate
  });
  
  const config: ArtifactorConfig = {
    llm: mockLLM,
    model: "gpt-4",
    temperature: 0.7,
    maxTokens: 1000
  };
  
  const artifactor = new Artifactor(config);
  
  try {
    // Run different scenarios
    await demonstrateResumeScenario(artifactor);
    await demonstrateProjectManagementScenario(artifactor);
    await demonstratePerformanceMonitoring(mockLLM);
    
    // Show conversation history
    console.log("\n💬 Conversation History:");
    const history = mockLLM.getConversationHistory();
    history.slice(-5).forEach((entry, i) => {
      const time = new Date(entry.timestamp).toLocaleTimeString();
      console.log(`  ${i + 1}. [${time}] ${entry.role}: ${entry.content.substring(0, 100)}...`);
    });
    
    console.log("\n🎉 Mock LLM Demo Complete!");
    console.log("✨ The RealisticMockLLM provides:");
    console.log("  - Context-aware responses");
    console.log("  - Realistic timing and error simulation");  
    console.log("  - Token usage tracking");
    console.log("  - Conversation history");
    console.log("  - Configurable behavior for different test scenarios");
    
  } catch (error) {
    const errorMessage = error instanceof Error ? error.message : String(error);
    console.error("❌ Demo error:", errorMessage);
    throw error;
  }
}

// Export for use in other examples
export {
  RealisticMockLLM,
  runMockLLMDemo
};

// Run demo if executed directly
if (import.meta.url === `file://${process.argv[1]}`) {
  runMockLLMDemo().catch(console.error);
}