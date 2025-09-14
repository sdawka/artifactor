/**
 * Local LLM Integration Example
 * 
 * Demonstrates integration with local LLM providers like Ollama, 
 * LM Studio, and custom OpenAI-compatible endpoints.
 */

import { Artifactor } from '../../..';

// Mock local LLM client simulating Ollama or similar local providers
class MockLocalLLMClient {
  private baseURL: string;
  private model: string;
  
  constructor(config: { baseURL: string; model: string }) {
    this.baseURL = config.baseURL;
    this.model = config.model;
  }
  
  chat = {
    completions: {
      create: async (params: any) => {
        // Simulate local LLM response with realistic timing
        await new Promise(resolve => setTimeout(resolve, 2000)); // 2 second delay
        
        return {
          id: `local-${Math.random().toString(36).substr(2, 9)}`,
          object: 'chat.completion',
          created: Math.floor(Date.now() / 1000),
          model: this.model,
          choices: [{
            index: 0,
            message: {
              role: 'assistant',
              content: JSON.stringify({
                title: "Local Development Environment Setup Guide",
                introduction: "Setting up a robust local development environment is crucial for efficient software development. This guide covers the essential tools, configurations, and best practices for creating a productive development workspace.",
                sections: [
                  {
                    category: "Core Development Tools",
                    items: [
                      {
                        tool: "Visual Studio Code",
                        description: "Lightweight but powerful code editor with extensive extension ecosystem",
                        installation: "Download from official website or use package manager",
                        key_extensions: ["Python", "ESLint", "GitLens", "Docker", "Remote Development"]
                      },
                      {
                        tool: "Git",
                        description: "Distributed version control system for tracking code changes",
                        installation: "Install via package manager or Git website",
                        configuration: ["git config --global user.name", "git config --global user.email", "SSH key setup"]
                      },
                      {
                        tool: "Node.js & npm",
                        description: "JavaScript runtime and package manager for web development",
                        installation: "Download LTS version from nodejs.org or use nvm",
                        best_practices: ["Use .nvmrc files", "Global vs local packages", "Package-lock.json management"]
                      }
                    ]
                  },
                  {
                    category: "Development Environment",
                    items: [
                      {
                        tool: "Docker",
                        description: "Containerization platform for consistent development environments",
                        installation: "Docker Desktop for local development",
                        use_cases: ["Database containers", "Service dependencies", "Environment isolation"]
                      },
                      {
                        tool: "Terminal/Shell",
                        description: "Command-line interface for development tasks",
                        recommendations: ["Oh My Zsh", "PowerShell Core", "Windows Terminal"],
                        customization: ["Aliases", "Custom functions", "Productivity plugins"]
                      }
                    ]
                  },
                  {
                    category: "Programming Languages",
                    items: [
                      {
                        tool: "Python",
                        description: "Versatile programming language for various applications",
                        installation: "Python 3.9+ via official installer or pyenv",
                        tools: ["pip", "virtualenv", "Poetry", "pytest"]
                      },
                      {
                        tool: "JavaScript/TypeScript",
                        description: "Modern web development languages",
                        setup: ["Node.js", "TypeScript compiler", "Linting tools"],
                        frameworks: ["React", "Vue", "Express", "Next.js"]
                      }
                    ]
                  }
                ],
                troubleshooting: [
                  {
                    issue: "Path environment variable issues",
                    symptoms: "Command not found errors",
                    solutions: ["Check system PATH", "Restart terminal", "Verify installation"]
                  },
                  {
                    issue: "Permission denied errors",
                    symptoms: "Cannot install global packages or run scripts",
                    solutions: ["Fix npm permissions", "Use sudo carefully", "Consider nvm/node version managers"]
                  }
                ],
                best_practices: [
                  "Keep development tools updated regularly",
                  "Use virtual environments for projects",
                  "Document project setup in README files",
                  "Automate repetitive tasks with scripts",
                  "Backup important configurations and dotfiles"
                ]
              })
            },
            finish_reason: 'stop'
          }],
          usage: {
            prompt_tokens: 120,
            completion_tokens: 450,
            total_tokens: 570
          }
        };
      }
    }
  };
}

// Ollama client configuration
function createOllamaClient(model: string = 'llama2') {
  return new MockLocalLLMClient({
    baseURL: 'http://localhost:11434',
    model: model
  });
  
  // In production with actual Ollama:
  /*
  return {
    chat: {
      completions: {
        create: async (params: any) => {
          const response = await fetch('http://localhost:11434/v1/chat/completions', {
            method: 'POST',
            headers: {
              'Content-Type': 'application/json',
            },
            body: JSON.stringify({
              model: model,
              messages: params.messages,
              temperature: params.temperature || 0.7,
              max_tokens: params.max_tokens || 1000,
              stream: false
            })
          });
          
          if (!response.ok) {
            throw new Error(`Ollama API error: ${response.statusText}`);
          }
          
          return await response.json();
        }
      }
    }
  };
  */
}

// LM Studio client configuration
function createLMStudioClient() {
  return new MockLocalLLMClient({
    baseURL: 'http://localhost:1234',
    model: 'local-model'
  });
  
  // In production with actual LM Studio:
  /*
  return {
    chat: {
      completions: {
        create: async (params: any) => {
          const response = await fetch('http://localhost:1234/v1/chat/completions', {
            method: 'POST',
            headers: {
              'Content-Type': 'application/json',
            },
            body: JSON.stringify({
              messages: params.messages,
              temperature: params.temperature || 0.7,
              max_tokens: params.max_tokens || 1000,
              stream: false
            })
          });
          
          return await response.json();
        }
      }
    }
  };
  */
}

// Documentation template optimized for local LLMs
const documentationTemplate = {
  schema: {
    type: 'object',
    properties: {
      title: { 
        type: 'string', 
        required: true,
        description: 'Clear, descriptive title of the documentation'
      },
      introduction: { 
        type: 'text', 
        required: true,
        description: 'Overview and purpose of the documentation'
      },
      sections: {
        type: 'array',
        items: {
          type: 'object',
          properties: {
            category: { type: 'string', required: true },
            items: {
              type: 'array',
              items: {
                type: 'object',
                properties: {
                  tool: { type: 'string', required: true },
                  description: { type: 'text', required: true },
                  installation: { type: 'string' },
                  configuration: { type: 'array', items: { type: 'string' } },
                  best_practices: { type: 'array', items: { type: 'string' } },
                  key_extensions: { type: 'array', items: { type: 'string' } },
                  use_cases: { type: 'array', items: { type: 'string' } },
                  recommendations: { type: 'array', items: { type: 'string' } },
                  customization: { type: 'array', items: { type: 'string' } },
                  setup: { type: 'array', items: { type: 'string' } },
                  frameworks: { type: 'array', items: { type: 'string' } },
                  tools: { type: 'array', items: { type: 'string' } }
                }
              }
            }
          }
        }
      },
      troubleshooting: {
        type: 'array',
        items: {
          type: 'object',
          properties: {
            issue: { type: 'string', required: true },
            symptoms: { type: 'string' },
            solutions: { type: 'array', items: { type: 'string' } }
          }
        }
      },
      best_practices: {
        type: 'array',
        items: { type: 'string' }
      }
    }
  },
  
  instructions: {
    role: "Technical documentation specialist and developer advocate",
    guidelines: [
      "Create comprehensive, practical documentation that developers can follow",
      "Include specific installation instructions and configuration details",
      "Provide troubleshooting guidance for common issues",
      "Structure content logically from basic setup to advanced topics",
      "Include best practices and real-world tips",
      "Use clear, concise language suitable for developers of all levels"
    ],
    style: {
      tone: "Helpful and instructional",
      format: "Well-structured with clear headings and bullet points",
      approach: "Practical and actionable"
    }
  },
  
  completion: {
    evaluate: (instance: any) => {
      const data = instance.data || {};
      let score = 0;
      const missing = [];
      
      if (data.title) score += 20;
      else missing.push('title');
      
      if (data.introduction) score += 20;
      else missing.push('introduction');
      
      if (data.sections?.length >= 2) score += 30;
      else if (data.sections?.length) score += 15;
      else missing.push('main sections');
      
      if (data.troubleshooting?.length) score += 15;
      else missing.push('troubleshooting guide');
      
      if (data.best_practices?.length) score += 15;
      else missing.push('best practices');
      
      // Quality bonuses
      const hasDetailedInstructions = data.sections?.some((section: any) => 
        section.items?.some((item: any) => item.installation || item.configuration)
      );
      if (hasDetailedInstructions) score += 10;
      
      return {
        complete: score >= 85,
        percentage: Math.min(score, 100),
        quality: score / 100,
        missing,
        suggestions: missing.length > 0 
          ? missing.map(item => `Add ${item} section`)
          : [
            "Consider adding examples or code snippets",
            "Include links to official documentation",
            "Add platform-specific instructions"
          ]
      };
    }
  }
};

async function localLLMIntegrationExample() {
  console.log('🏠 Local LLM Integration Example\n');
  
  // Test different local LLM providers
  const providers = [
    { name: 'Ollama', client: createOllamaClient('llama2'), port: 11434 },
    { name: 'LM Studio', client: createLMStudioClient(), port: 1234 }
  ];
  
  for (const provider of providers) {
    console.log(`\n🔧 Testing ${provider.name} integration...\n`);
    
    try {
      // Check if service is available (simulation)
      console.log(`📡 Checking ${provider.name} availability on port ${provider.port}...`);
      // In production: await checkServiceHealth(provider.port)
      console.log(`✅ ${provider.name} is available\n`);
      
      // Configure Artifactor with local LLM
      const artifactor = new Artifactor({
        llm: provider.client,
        model: provider.name === 'Ollama' ? 'llama2' : 'local-model',
        temperature: 0.7,
        maxTokens: 2000,
        timeout: 120000 // Longer timeout for local models
      });
      
      // Create documentation agent
      const docAgent = artifactor.createAgent(documentationTemplate);
      
      // Performance tracking for local models
      let localMetrics = {
        requestCount: 0,
        totalResponseTime: 0,
        averageResponseTime: 0,
        tokensPerSecond: 0,
        errors: 0
      };
      
      docAgent.on('artifact:created', (event) => {
        console.log(`📝 Documentation created with ${provider.name}: ${event.artifactId}`);
      });
      
      docAgent.on('artifact:updated', (event) => {
        const status = event.payload.status;
        console.log(`🔄 ${provider.name} processing completed`);
        console.log(`   Quality: ${Math.round(status.quality * 100)}%, Complete: ${status.percentage}%`);
      });
      
      artifactor.on('llm:request', (event) => {
        localMetrics.requestCount++;
        event.startTime = Date.now();
        console.log(`📡 ${provider.name} request #${localMetrics.requestCount}`);
      });
      
      artifactor.on('llm:response', (event) => {
        const responseTime = Date.now() - (event.startTime || Date.now());
        localMetrics.totalResponseTime += responseTime;
        localMetrics.averageResponseTime = localMetrics.totalResponseTime / localMetrics.requestCount;
        
        // Estimate tokens per second (local models are typically slower)
        const estimatedTokens = 450;
        localMetrics.tokensPerSecond = estimatedTokens / (responseTime / 1000);
        
        console.log(`📊 ${provider.name} response: ${responseTime}ms (${localMetrics.tokensPerSecond.toFixed(2)} tokens/sec)`);
      });
      
      artifactor.on('error', (event) => {
        localMetrics.errors++;
        console.error(`❌ ${provider.name} error:`, event.payload.error.message);
      });
      
      // Create documentation
      console.log(`📖 Creating development environment documentation with ${provider.name}...`);
      const documentation = await docAgent.create();
      
      await documentation.update(`
        Create comprehensive documentation for setting up a local development environment.
        
        Cover these key areas:
        1. Essential development tools (IDE, version control, package managers)
        2. Runtime environments (Node.js, Python, Docker)
        3. Development workflow tools (terminal customization, productivity tools)
        4. Common troubleshooting issues and solutions
        5. Best practices for maintaining a productive development environment
        
        Make this practical and actionable for developers of all experience levels.
      `);
      
      const status = documentation.getStatus();
      console.log(`${provider.name} documentation status:`, status);
      
      // Display generated documentation structure
      const doc = documentation.get();
      console.log(`\n📋 Generated Documentation: "${doc.title}"`);
      console.log(`   Sections: ${doc.sections?.length || 0}`);
      console.log(`   Tools covered: ${doc.sections?.reduce((total: number, section: any) => total + (section.items?.length || 0), 0) || 0}`);
      console.log(`   Troubleshooting items: ${doc.troubleshooting?.length || 0}`);
      console.log(`   Best practices: ${doc.best_practices?.length || 0}`);
      
      // Performance summary
      console.log(`\n📊 ${provider.name} Performance Metrics:`);
      console.log(`   Total requests: ${localMetrics.requestCount}`);
      console.log(`   Average response time: ${Math.round(localMetrics.averageResponseTime)}ms`);
      console.log(`   Tokens per second: ${localMetrics.tokensPerSecond.toFixed(2)}`);
      console.log(`   Error rate: ${localMetrics.errors}/${localMetrics.requestCount}`);
      console.log(`   Final quality: ${Math.round(status.quality * 100)}%`);
      
    } catch (error) {
      console.error(`❌ ${provider.name} integration failed:`, error);
      
      if (error instanceof Error) {
        if (error.message.includes('ECONNREFUSED')) {
          console.log(`💡 ${provider.name} solution: Make sure ${provider.name} is running on port ${provider.port}`);
          if (provider.name === 'Ollama') {
            console.log('   Install: curl -fsSL https://ollama.ai/install.sh | sh');
            console.log('   Start: ollama serve');
            console.log('   Pull model: ollama pull llama2');
          } else if (provider.name === 'LM Studio') {
            console.log('   Download and start LM Studio');
            console.log('   Load a model and start the local server');
          }
        } else if (error.message.includes('timeout')) {
          console.log(`💡 Solution: Increase timeout or use a smaller/faster model`);
        }
      }
    }
  }
}

// Advanced local LLM patterns
async function advancedLocalLLMPatternsExample() {
  console.log('\n🔧 Advanced Local LLM Patterns\n');
  
  // Model switching based on task complexity
  class AdaptiveLocalLLMClient {
    private fastModel: any;
    private slowModel: any;
    private complexityThreshold: number;
    
    constructor() {
      this.fastModel = createOllamaClient('llama2:7b'); // Faster, smaller model
      this.slowModel = createOllamaClient('llama2:13b'); // Slower, larger model
      this.complexityThreshold = 500; // Token threshold
    }
    
    async selectModel(prompt: string) {
      const tokenCount = prompt.length / 4; // Rough estimation
      return tokenCount > this.complexityThreshold ? this.slowModel : this.fastModel;
    }
    
    chat = {
      completions: {
        create: async (params: any) => {
          const prompt = JSON.stringify(params.messages);
          const selectedModel = await this.selectModel(prompt);
          const modelName = prompt.length > 2000 ? 'llama2:13b' : 'llama2:7b';
          
          console.log(`🎯 Selected ${modelName} for this task (complexity: ${prompt.length} chars)`);
          return selectedModel.chat.completions.create(params);
        }
      }
    };
  }
  
  // Local model health monitoring
  class LocalLLMHealthMonitor {
    private metrics = new Map<string, any>();
    
    track(provider: string, responseTime: number, success: boolean) {
      if (!this.metrics.has(provider)) {
        this.metrics.set(provider, {
          totalRequests: 0,
          successfulRequests: 0,
          totalResponseTime: 0,
          averageResponseTime: 0,
          availability: 1.0
        });
      }
      
      const metric = this.metrics.get(provider);
      metric.totalRequests++;
      metric.totalResponseTime += responseTime;
      metric.averageResponseTime = metric.totalResponseTime / metric.totalRequests;
      
      if (success) {
        metric.successfulRequests++;
      }
      
      metric.availability = metric.successfulRequests / metric.totalRequests;
      
      // Health alerts
      if (metric.availability < 0.8) {
        console.log(`⚠️  ${provider} availability dropped to ${(metric.availability * 100).toFixed(1)}%`);
      }
      
      if (metric.averageResponseTime > 10000) {
        console.log(`🐌 ${provider} response time is slow: ${Math.round(metric.averageResponseTime)}ms`);
      }
    }
    
    getHealthReport() {
      const report: any = {};
      this.metrics.forEach((metric, provider) => {
        report[provider] = {
          availability: `${(metric.availability * 100).toFixed(1)}%`,
          averageResponseTime: `${Math.round(metric.averageResponseTime)}ms`,
          totalRequests: metric.totalRequests
        };
      });
      return report;
    }
  }
  
  const adaptiveClient = new AdaptiveLocalLLMClient();
  const healthMonitor = new LocalLLMHealthMonitor();
  
  // Test adaptive model selection
  const artifactor = new Artifactor({
    llm: adaptiveClient,
    temperature: 0.7
  });
  
  console.log('✅ Advanced local LLM patterns configured');
  
  // Simulate health monitoring
  healthMonitor.track('Ollama', 2000, true);
  healthMonitor.track('Ollama', 1800, true);
  healthMonitor.track('LM Studio', 3000, false);
  healthMonitor.track('LM Studio', 2500, true);
  
  console.log('📊 Health Report:', healthMonitor.getHealthReport());
  
  return { adaptiveClient, healthMonitor };
}

// Offline capability patterns
async function offlineCapabilityExample() {
  console.log('\n📱 Offline Capability Patterns\n');
  
  class OfflineCapableLLMClient {
    private cache = new Map<string, any>();
    private isOnline = true; // Simulate connectivity
    
    setOnlineStatus(online: boolean) {
      this.isOnline = online;
      console.log(`🌐 Connection status: ${online ? 'online' : 'offline'}`);
    }
    
    chat = {
      completions: {
        create: async (params: any) => {
          const cacheKey = JSON.stringify(params);
          
          // Check cache first
          if (this.cache.has(cacheKey)) {
            console.log('💾 Using cached response (offline mode)');
            return this.cache.get(cacheKey);
          }
          
          if (!this.isOnline) {
            throw new Error('Offline: No cached response available');
          }
          
          // Make request and cache result
          const mockClient = createOllamaClient();
          const response = await mockClient.chat.completions.create(params);
          this.cache.set(cacheKey, response);
          
          console.log('💾 Response cached for offline use');
          return response;
        }
      }
    };
  }
  
  const offlineClient = new OfflineCapableLLMClient();
  
  // Test online mode
  console.log('Testing online mode...');
  const artifactor = new Artifactor({ llm: offlineClient });
  const agent = artifactor.createAgent(documentationTemplate);
  const doc = await agent.create();
  
  // Test offline mode
  console.log('\nTesting offline mode...');
  offlineClient.setOnlineStatus(false);
  
  try {
    await doc.update('Simple update that might be cached');
    console.log('✅ Offline operation successful');
  } catch (error) {
    console.log('❌ Offline operation failed (expected for new requests)');
  }
  
  // Restore online mode
  offlineClient.setOnlineStatus(true);
  console.log('✅ Offline capability patterns demonstrated');
}

// Run example if called directly
if (require.main === module) {
  localLLMIntegrationExample()
    .then(() => advancedLocalLLMPatternsExample())
    .then(() => offlineCapabilityExample())
    .catch(console.error);
}

export { 
  localLLMIntegrationExample,
  advancedLocalLLMPatternsExample,
  offlineCapabilityExample,
  createOllamaClient,
  createLMStudioClient,
  documentationTemplate
};