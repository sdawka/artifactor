/**
 * OpenAI Integration Example
 * 
 * Demonstrates complete integration with OpenAI's API including
 * configuration, error handling, and production-ready patterns.
 */

// Note: Install with: npm install openai
// import { OpenAI } from 'openai';
import { Artifactor } from '../../..';

// Mock OpenAI client for demonstration
// In production, replace with actual OpenAI client
class MockOpenAIClient {
  private apiKey: string;
  private organization?: string;
  
  constructor(config: { apiKey: string; organization?: string }) {
    this.apiKey = config.apiKey;
    this.organization = config.organization;
  }
  
  chat = {
    completions: {
      create: async (params: any) => {
        // Simulate OpenAI API response structure
        return {
          id: `chatcmpl-${Math.random().toString(36).substr(2, 9)}`,
          object: 'chat.completion',
          created: Math.floor(Date.now() / 1000),
          model: params.model,
          choices: [{
            index: 0,
            message: {
              role: 'assistant',
              content: JSON.stringify({
                summary: "Professional software engineer with expertise in full-stack development and cloud architecture",
                experience: [
                  {
                    company: "Google",
                    position: "Senior Software Engineer",
                    duration: "2020-Present",
                    achievements: [
                      "Led development of distributed systems serving 100M+ users",
                      "Improved system reliability by 99.9% through comprehensive testing",
                      "Mentored 8 junior engineers and established best practices"
                    ],
                    technologies: ["Go", "Kubernetes", "GCP", "Microservices"]
                  },
                  {
                    company: "Microsoft",
                    position: "Software Engineer II",
                    duration: "2018-2020",
                    achievements: [
                      "Developed Azure cloud services with 99.95% uptime",
                      "Reduced deployment time by 70% through CI/CD automation",
                      "Collaborated on cross-platform development initiatives"
                    ],
                    technologies: ["C#", "Azure", ".NET Core", "Docker"]
                  }
                ],
                skills: {
                  languages: ["JavaScript", "TypeScript", "Go", "C#", "Python"],
                  frameworks: ["React", "Node.js", "Express", ".NET Core"],
                  cloud: ["AWS", "Azure", "GCP"],
                  tools: ["Docker", "Kubernetes", "Terraform", "Jenkins"]
                },
                education: {
                  degree: "Master of Science in Computer Science",
                  school: "Carnegie Mellon University",
                  year: "2018",
                  gpa: "3.8/4.0"
                }
              })
            },
            finish_reason: 'stop'
          }],
          usage: {
            prompt_tokens: 150,
            completion_tokens: 300,
            total_tokens: 450
          }
        };
      }
    }
  };
}

// Production OpenAI configuration
function createOpenAIClient() {
  // In production, use actual OpenAI client:
  /*
  return new OpenAI({
    apiKey: process.env.OPENAI_API_KEY,
    organization: process.env.OPENAI_ORG_ID, // Optional
    maxRetries: 3,
    timeout: 30000, // 30 seconds
  });
  */
  
  // For demo purposes, use mock client
  return new MockOpenAIClient({
    apiKey: process.env.OPENAI_API_KEY || 'demo-key',
    organization: process.env.OPENAI_ORG_ID
  });
}

// Resume template optimized for OpenAI
const resumeTemplate = {
  schema: {
    type: 'object',
    properties: {
      summary: { 
        type: 'text', 
        required: true,
        description: 'Professional summary highlighting key strengths and experience'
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
              items: { type: 'string' },
              description: 'Quantified achievements and impact'
            },
            technologies: {
              type: 'array',
              items: { type: 'string' },
              description: 'Technologies and tools used'
            }
          }
        }
      },
      skills: {
        type: 'object',
        properties: {
          languages: { type: 'array', items: { type: 'string' } },
          frameworks: { type: 'array', items: { type: 'string' } },
          cloud: { type: 'array', items: { type: 'string' } },
          tools: { type: 'array', items: { type: 'string' } }
        }
      },
      education: {
        type: 'object',
        properties: {
          degree: { type: 'string', required: true },
          school: { type: 'string', required: true },
          year: { type: 'string' },
          gpa: { type: 'string' }
        }
      }
    }
  },
  
  instructions: {
    role: "Expert resume writer and career consultant with 20+ years of experience",
    guidelines: [
      "Write compelling professional summaries that highlight unique value propositions",
      "Quantify achievements with specific metrics, percentages, and numbers",
      "Use strong action verbs and industry-specific terminology",
      "Structure experience chronologically with most recent positions first",
      "Group skills logically by category for easy scanning",
      "Ensure all content is accurate, professional, and ATS-friendly"
    ],
    style: {
      tone: "Professional yet engaging",
      voice: "Active voice throughout",
      format: "Clear structure with consistent formatting"
    },
    examples: [
      {
        input: "I worked at Google doing software development",
        output: {
          company: "Google",
          position: "Software Engineer",
          duration: "2020-2023",
          achievements: [
            "Developed scalable microservices architecture serving 50M+ daily users",
            "Improved system performance by 45% through optimization and caching strategies",
            "Led cross-functional team of 6 engineers to deliver critical product features"
          ],
          technologies: ["Go", "Kubernetes", "GCP", "Microservices", "gRPC"]
        }
      }
    ]
  },
  
  completion: {
    evaluate: (instance: any) => {
      const data = instance.data || {};
      let score = 0;
      const missing = [];
      
      if (data.summary) score += 25;
      else missing.push('professional summary');
      
      if (data.experience?.length >= 2) score += 35;
      else if (data.experience?.length) score += 20;
      else missing.push('work experience');
      
      if (data.skills && Object.keys(data.skills).length > 0) score += 25;
      else missing.push('technical skills');
      
      if (data.education?.degree && data.education?.school) score += 15;
      else missing.push('education details');
      
      // Quality bonus for quantified achievements
      const hasMetrics = data.experience?.some((exp: any) => 
        exp.achievements?.some((achievement: string) => 
          /\d+/.test(achievement) // Contains numbers
        )
      );
      if (hasMetrics) score += 10;
      
      return {
        complete: score >= 90,
        percentage: Math.min(score, 100),
        quality: score / 100,
        missing,
        suggestions: missing.length > 0 
          ? missing.map(item => `Add ${item} to strengthen your resume`)
          : [
            "Consider adding certifications or awards",
            "Include relevant side projects or publications",
            "Add volunteer experience if relevant"
          ]
      };
    }
  }
};

async function openaiIntegrationExample() {
  console.log('🤖 OpenAI Integration Example\n');
  
  try {
    // Initialize OpenAI client
    console.log('🔑 Initializing OpenAI client...');
    const openaiClient = createOpenAIClient();
    
    // Configure Artifactor with OpenAI
    const artifactor = new Artifactor({
      llm: openaiClient,
      model: 'gpt-4', // or 'gpt-3.5-turbo' for faster/cheaper option
      temperature: 0.7,
      maxTokens: 2000,
      timeout: 30000 // 30 second timeout
    });
    
    console.log('✅ OpenAI client configured successfully\n');
    
    // Create resume agent
    const resumeAgent = artifactor.createAgent(resumeTemplate);
    
    // Set up OpenAI-specific event monitoring
    resumeAgent.on('artifact:created', (event) => {
      console.log(`📝 Resume created with OpenAI: ${event.artifactId}`);
    });
    
    resumeAgent.on('artifact:updated', (event) => {
      console.log(`🔄 OpenAI processing completed for ${event.artifactId}`);
      const status = event.payload.status;
      console.log(`   Quality: ${Math.round(status.quality * 100)}%, Complete: ${status.percentage}%`);
    });
    
    // Monitor API usage (in production, implement proper tracking)
    let apiCallCount = 0;
    let totalTokens = 0;
    
    artifactor.on('llm:request', (event) => {
      apiCallCount++;
      console.log(`📡 OpenAI API call #${apiCallCount}`);
    });
    
    artifactor.on('llm:response', (event) => {
      // In production, extract actual token usage from OpenAI response
      const estimatedTokens = 450; // Mock value
      totalTokens += estimatedTokens;
      console.log(`📊 Estimated tokens used: ${estimatedTokens} (total: ${totalTokens})`);
    });
    
    // Create and populate resume
    console.log('📄 Creating professional resume with OpenAI...');
    const resume = await resumeAgent.create();
    
    // Step 1: Basic information
    console.log('\n📝 Step 1: Adding professional background...');
    await resume.update(`
      Create a resume for Alex Johnson, a senior software engineer with 7 years of experience.
      
      Background:
      - Currently at Google as Senior Software Engineer (2020-present)
      - Previously at Microsoft as Software Engineer II (2018-2020)
      - Started career at a startup doing full-stack development (2017-2018)
      - Master's degree in Computer Science from Carnegie Mellon (2018)
      - Expertise in cloud architecture, distributed systems, and team leadership
      - Led multiple high-impact projects with measurable results
      - Mentored junior developers and established engineering best practices
    `);
    
    console.log('Status after basic info:', resume.getStatus());
    
    // Step 2: Enhanced details
    console.log('\n⚡ Step 2: Adding specific achievements and technologies...');
    await resume.update(`
      Enhance the resume with specific achievements and metrics:
      
      At Google:
      - Led development of distributed systems serving over 100 million users
      - Improved system reliability to 99.9% uptime through comprehensive testing
      - Reduced latency by 40% through architectural optimizations
      - Mentored 8 junior engineers and established code review processes
      - Used Go, Kubernetes, GCP, and microservices architecture
      
      At Microsoft:
      - Developed Azure cloud services with 99.95% uptime SLA
      - Reduced deployment time by 70% through CI/CD pipeline automation  
      - Led cross-platform development initiatives
      - Technologies: C#, Azure, .NET Core, Docker, Jenkins
      
      Skills: JavaScript, TypeScript, Go, C#, Python, React, Node.js, AWS, Azure, GCP
    `);
    
    console.log('Status after enhancements:', resume.getStatus());
    
    // Step 3: Professional polish
    console.log('\n✨ Step 3: Professional polish and optimization...');
    await resume.update(`
      Polish the resume for maximum impact:
      - Write a compelling professional summary that highlights unique value
      - Ensure all achievements are quantified with specific metrics
      - Optimize language for ATS (Applicant Tracking Systems)
      - Structure content for executive and technical audience appeal
      - Add relevant technical certifications or achievements
    `);
    
    const finalStatus = resume.getStatus();
    console.log('Final status:', finalStatus);
    
    // Display final resume
    console.log('\n📄 Generated Resume:');
    const finalResume = resume.get();
    
    console.log('\n📋 Professional Summary:');
    console.log(finalResume.summary);
    
    console.log('\n💼 Experience:');
    finalResume.experience?.forEach((exp: any, i: number) => {
      console.log(`\n${i + 1}. ${exp.position} at ${exp.company} (${exp.duration})`);
      exp.achievements?.forEach((achievement: string) => {
        console.log(`   • ${achievement}`);
      });
      if (exp.technologies?.length) {
        console.log(`   Technologies: ${exp.technologies.join(', ')}`);
      }
    });
    
    console.log('\n🛠️  Technical Skills:');
    Object.entries(finalResume.skills || {}).forEach(([category, skills]) => {
      console.log(`   ${category}: ${(skills as string[]).join(', ')}`);
    });
    
    console.log('\n🎓 Education:');
    if (finalResume.education) {
      const edu = finalResume.education;
      console.log(`   ${edu.degree} - ${edu.school} (${edu.year})`);
      if (edu.gpa) console.log(`   GPA: ${edu.gpa}`);
    }
    
    // AI suggestions for improvement
    console.log('\n💡 OpenAI improvement suggestions:');
    const suggestions = await resume.getQuestions();
    suggestions.forEach((suggestion: string, i: number) => {
      console.log(`   ${i + 1}. ${suggestion}`);
    });
    
    // Usage analytics
    console.log('\n📊 OpenAI Integration Analytics:');
    console.log(`   Total API calls: ${apiCallCount}`);
    console.log(`   Estimated tokens: ${totalTokens}`);
    console.log(`   Final quality score: ${Math.round(finalStatus.quality * 100)}%`);
    console.log(`   Completion percentage: ${finalStatus.percentage}%`);
    
    return {
      resume,
      analytics: {
        apiCalls: apiCallCount,
        totalTokens,
        finalQuality: finalStatus.quality,
        completionPercentage: finalStatus.percentage
      }
    };
    
  } catch (error) {
    console.error('❌ OpenAI integration error:', error);
    
    // Error handling patterns
    if (error instanceof Error) {
      if (error.message.includes('API key')) {
        console.log('💡 Solution: Set OPENAI_API_KEY environment variable');
      } else if (error.message.includes('quota')) {
        console.log('💡 Solution: Check OpenAI usage limits and billing');
      } else if (error.message.includes('timeout')) {
        console.log('💡 Solution: Increase timeout or retry the request');
      }
    }
    
    throw error;
  }
}

// Production best practices
class ProductionOpenAIIntegration {
  private openai: any;
  private rateLimiter: Map<string, number> = new Map();
  private retryCount = 3;
  private baseDelay = 1000;
  
  constructor(apiKey: string, options: any = {}) {
    this.openai = createOpenAIClient();
    
    // In production:
    /*
    this.openai = new OpenAI({
      apiKey,
      organization: options.organization,
      maxRetries: this.retryCount,
      timeout: options.timeout || 30000,
    });
    */
  }
  
  // Rate limiting
  private async checkRateLimit(key: string): Promise<void> {
    const now = Date.now();
    const lastCall = this.rateLimiter.get(key) || 0;
    const minInterval = 1000; // 1 second between calls
    
    if (now - lastCall < minInterval) {
      await new Promise(resolve => setTimeout(resolve, minInterval - (now - lastCall)));
    }
    
    this.rateLimiter.set(key, Date.now());
  }
  
  // Exponential backoff retry
  private async retryWithBackoff<T>(
    operation: () => Promise<T>,
    attempt: number = 1
  ): Promise<T> {
    try {
      return await operation();
    } catch (error) {
      if (attempt >= this.retryCount) {
        throw error;
      }
      
      const delay = this.baseDelay * Math.pow(2, attempt - 1);
      console.log(`🔄 Retry attempt ${attempt} after ${delay}ms`);
      await new Promise(resolve => setTimeout(resolve, delay));
      
      return this.retryWithBackoff(operation, attempt + 1);
    }
  }
  
  // Cost monitoring
  private async estimateCost(prompt: string, maxTokens: number): Promise<number> {
    // GPT-4 pricing (as of 2024): $0.03/1K input tokens, $0.06/1K output tokens
    const inputTokens = prompt.length / 4; // Rough estimation
    const outputTokens = maxTokens;
    
    const inputCost = (inputTokens / 1000) * 0.03;
    const outputCost = (outputTokens / 1000) * 0.06;
    
    return inputCost + outputCost;
  }
  
  async createCompletion(params: any): Promise<any> {
    await this.checkRateLimit('completion');
    
    const estimatedCost = await this.estimateCost(
      JSON.stringify(params.messages), 
      params.max_tokens || 1000
    );
    
    console.log(`💰 Estimated cost: $${estimatedCost.toFixed(4)}`);
    
    return this.retryWithBackoff(() => 
      this.openai.chat.completions.create(params)
    );
  }
}

// Example usage with production patterns
async function productionOpenAIExample() {
  console.log('\n🏭 Production OpenAI Integration Patterns\n');
  
  const integration = new ProductionOpenAIIntegration(
    process.env.OPENAI_API_KEY || 'demo-key'
  );
  
  // Configure Artifactor with production OpenAI client
  const artifactor = new Artifactor({
    llm: integration as any,
    model: 'gpt-4',
    temperature: 0.7,
    maxTokens: 1500
  });
  
  console.log('✅ Production OpenAI integration configured');
  return integration;
}

// Run example if called directly
if (require.main === module) {
  openaiIntegrationExample()
    .then(() => productionOpenAIExample())
    .catch(console.error);
}

export { 
  openaiIntegrationExample,
  productionOpenAIExample,
  ProductionOpenAIIntegration,
  resumeTemplate
};