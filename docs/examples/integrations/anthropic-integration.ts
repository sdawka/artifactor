/**
 * Anthropic Claude Integration Example
 * 
 * Demonstrates integration with Anthropic's Claude API including
 * proper configuration, streaming responses, and Claude-specific optimizations.
 */

// Note: Install with: npm install @anthropic-ai/sdk
// import Anthropic from '@anthropic-ai/sdk';
import { Artifactor } from '../../..';

// Mock Anthropic client for demonstration
class MockAnthropicClient {
  private apiKey: string;
  
  constructor(config: { apiKey: string }) {
    this.apiKey = config.apiKey;
  }
  
  // Simulate Anthropic's chat completions API
  chat = {
    completions: {
      create: async (params: any) => {
        // Simulate Claude's response structure
        return {
          id: `msg_${Math.random().toString(36).substr(2, 9)}`,
          type: 'message',
          role: 'assistant',
          model: params.model,
          choices: [{
            message: {
              role: 'assistant',
              content: JSON.stringify({
                title: "Advanced Machine Learning Infrastructure Design",
                executive_summary: "This comprehensive technical specification outlines the design and implementation of a scalable machine learning infrastructure capable of supporting real-time inference, model training, and continuous deployment across multiple environments. The proposed architecture leverages cloud-native technologies to ensure reliability, performance, and cost-effectiveness.",
                sections: [
                  {
                    title: "Architecture Overview",
                    content: "The ML infrastructure follows a microservices architecture pattern with clear separation between training, inference, and management components. The system is designed for horizontal scalability and fault tolerance, utilizing container orchestration and service mesh technologies.",
                    technical_details: {
                      components: ["Training Pipeline", "Inference Engine", "Model Registry", "Monitoring System"],
                      technologies: ["Kubernetes", "Kubeflow", "MLflow", "TensorFlow Serving", "Prometheus"],
                      scalability: "Auto-scaling based on CPU/GPU utilization and queue depth"
                    }
                  },
                  {
                    title: "Model Training Pipeline",
                    content: "The training pipeline implements a complete MLOps workflow from data ingestion to model deployment. It supports both batch and streaming data sources, automated feature engineering, and distributed training across multiple GPUs and nodes.",
                    technical_details: {
                      components: ["Data Pipeline", "Feature Store", "Training Orchestrator", "Experiment Tracker"],
                      technologies: ["Apache Airflow", "Apache Kafka", "Ray", "Weights & Biases"],
                      performance: "Supports training of models up to 100B parameters with distributed training"
                    }
                  },
                  {
                    title: "Real-time Inference System",
                    content: "The inference system provides low-latency model serving with automatic load balancing and A/B testing capabilities. It supports multiple model formats and provides REST and gRPC APIs for integration.",
                    technical_details: {
                      components: ["Model Server", "Load Balancer", "Cache Layer", "API Gateway"],
                      technologies: ["TensorFlow Serving", "TorchServe", "Redis", "Envoy Proxy"],
                      performance: "Sub-100ms p95 latency with 99.9% availability"
                    }
                  }
                ],
                implementation_plan: {
                  phases: [
                    {
                      name: "Foundation Setup",
                      duration: "4 weeks",
                      deliverables: ["Infrastructure provisioning", "Basic pipeline setup", "Monitoring foundation"]
                    },
                    {
                      name: "Training Pipeline",
                      duration: "6 weeks", 
                      deliverables: ["Complete training workflow", "Experiment tracking", "Model versioning"]
                    },
                    {
                      name: "Inference System",
                      duration: "4 weeks",
                      deliverables: ["Production serving", "API implementation", "Load testing"]
                    },
                    {
                      name: "Advanced Features",
                      duration: "6 weeks",
                      deliverables: ["A/B testing", "Auto-scaling", "Advanced monitoring"]
                    }
                  ],
                  total_duration: "20 weeks",
                  team_size: "8-10 engineers"
                },
                risk_assessment: [
                  {
                    risk: "Model performance degradation in production",
                    impact: "High",
                    mitigation: "Comprehensive testing framework and gradual rollout strategy"
                  },
                  {
                    risk: "Infrastructure cost overruns",
                    impact: "Medium",
                    mitigation: "Cost monitoring and automated resource optimization"
                  }
                ],
                success_metrics: {
                  performance: ["Training time < 24 hours for standard models", "Inference latency < 100ms p95"],
                  reliability: ["99.9% uptime", "< 0.1% model serving errors"],
                  efficiency: ["30% cost reduction vs current solution", "50% faster model deployment"]
                }
              })
            }
          }],
          usage: {
            input_tokens: 200,
            output_tokens: 800,
            total_tokens: 1000
          }
        };
      }
    }
  };
  
  // Simulate message-based API (Claude's native interface)
  messages = {
    create: async (params: any) => {
      return {
        id: `msg_${Math.random().toString(36).substr(2, 9)}`,
        type: 'message',
        role: 'assistant',
        content: [{
          type: 'text',
          text: JSON.stringify({
            analysis: "Comprehensive technical analysis completed",
            recommendations: [
              "Implement microservices architecture for better scalability",
              "Use containerization for consistent deployment environments",
              "Establish monitoring and alerting for proactive issue detection"
            ],
            next_steps: [
              "Define detailed technical requirements",
              "Create proof-of-concept implementation",
              "Establish testing and validation procedures"
            ]
          })
        }],
        model: params.model,
        usage: {
          input_tokens: 180,
          output_tokens: 220,
          total_tokens: 400
        }
      };
    }
  };
}

// Production Anthropic configuration
function createAnthropicClient() {
  // In production, use actual Anthropic client:
  /*
  return new Anthropic({
    apiKey: process.env.ANTHROPIC_API_KEY,
    maxRetries: 3,
    timeout: 60000, // 60 seconds for complex tasks
  });
  */
  
  // For demo purposes, use mock client
  return new MockAnthropicClient({
    apiKey: process.env.ANTHROPIC_API_KEY || 'demo-key'
  });
}

// Technical specification template optimized for Claude
const technicalSpecTemplate = {
  schema: {
    type: 'object',
    properties: {
      title: { 
        type: 'string', 
        required: true,
        description: 'Clear, descriptive title of the technical specification'
      },
      executive_summary: { 
        type: 'text', 
        required: true,
        description: 'High-level overview for executives and stakeholders'
      },
      sections: {
        type: 'array',
        items: {
          type: 'object',
          properties: {
            title: { type: 'string', required: true },
            content: { type: 'text', required: true },
            technical_details: {
              type: 'object',
              properties: {
                components: { type: 'array', items: { type: 'string' } },
                technologies: { type: 'array', items: { type: 'string' } },
                performance: { type: 'string' },
                scalability: { type: 'string' }
              }
            }
          }
        }
      },
      implementation_plan: {
        type: 'object',
        properties: {
          phases: {
            type: 'array',
            items: {
              type: 'object',
              properties: {
                name: { type: 'string', required: true },
                duration: { type: 'string', required: true },
                deliverables: { type: 'array', items: { type: 'string' } }
              }
            }
          },
          total_duration: { type: 'string' },
          team_size: { type: 'string' }
        }
      },
      risk_assessment: {
        type: 'array',
        items: {
          type: 'object',
          properties: {
            risk: { type: 'string', required: true },
            impact: { type: 'string', required: true },
            mitigation: { type: 'string', required: true }
          }
        }
      },
      success_metrics: {
        type: 'object',
        properties: {
          performance: { type: 'array', items: { type: 'string' } },
          reliability: { type: 'array', items: { type: 'string' } },
          efficiency: { type: 'array', items: { type: 'string' } }
        }
      }
    }
  },
  
  instructions: {
    role: "Senior Technical Architect and Systems Design Expert",
    guidelines: [
      "Create comprehensive technical specifications with clear architectural guidance",
      "Include detailed implementation plans with realistic timelines and resource estimates",
      "Provide thorough risk assessment with practical mitigation strategies",
      "Define measurable success criteria and performance benchmarks",
      "Use precise technical terminology while maintaining clarity for diverse audiences",
      "Structure content logically from high-level overview to detailed implementation",
      "Include specific technology recommendations with justifications"
    ],
    style: {
      tone: "Professional and authoritative",
      approach: "Systematic and comprehensive", 
      detail_level: "Technical depth with executive accessibility"
    },
    context_awareness: [
      "Consider current industry best practices and emerging technologies",
      "Account for scalability, maintainability, and security requirements",
      "Balance technical sophistication with practical implementation constraints",
      "Align recommendations with organizational capabilities and constraints"
    ]
  },
  
  completion: {
    evaluate: (instance: any) => {
      const data = instance.data || {};
      let score = 0;
      const missing = [];
      let quality = 0;
      
      // Core requirements
      if (data.title) score += 15;
      else missing.push('title');
      
      if (data.executive_summary) score += 20;
      else missing.push('executive summary');
      
      if (data.sections?.length >= 3) score += 25;
      else if (data.sections?.length) score += 15;
      else missing.push('technical sections');
      
      if (data.implementation_plan?.phases?.length) score += 20;
      else missing.push('implementation plan');
      
      if (data.risk_assessment?.length) score += 10;
      else missing.push('risk assessment');
      
      if (data.success_metrics) score += 10;
      else missing.push('success metrics');
      
      // Quality assessment based on technical depth
      const hasTechnicalDetails = data.sections?.some((s: any) => s.technical_details);
      const hasQuantifiableMetrics = data.success_metrics && 
        Object.values(data.success_metrics).some((metrics: any) => 
          Array.isArray(metrics) && metrics.some(m => /\d+/.test(m))
        );
      const hasRealisticTimelines = data.implementation_plan?.total_duration;
      
      quality = (score / 100) + 
        (hasTechnicalDetails ? 0.1 : 0) + 
        (hasQuantifiableMetrics ? 0.1 : 0) +
        (hasRealisticTimelines ? 0.05 : 0);
      
      return {
        complete: score >= 90,
        percentage: Math.min(score, 100),
        quality: Math.min(quality, 1.0),
        missing,
        suggestions: missing.length > 0 
          ? missing.map(item => `Add detailed ${item} section`)
          : [
            "Consider adding security considerations section",
            "Include deployment and operations procedures",
            "Add cost analysis and budget estimates",
            "Consider adding disaster recovery planning"
          ]
      };
    }
  }
};

async function anthropicIntegrationExample() {
  console.log('🤖 Anthropic Claude Integration Example\n');
  
  try {
    // Initialize Anthropic client
    console.log('🔑 Initializing Anthropic Claude client...');
    const anthropicClient = createAnthropicClient();
    
    // Configure Artifactor with Claude
    const artifactor = new Artifactor({
      llm: anthropicClient,
      model: 'claude-3-sonnet-20240229', // or 'claude-3-opus-20240229' for highest quality
      temperature: 0.3, // Lower temperature for technical content
      maxTokens: 4000, // Claude can handle longer outputs
      timeout: 60000 // Longer timeout for complex tasks
    });
    
    console.log('✅ Anthropic Claude client configured successfully\n');
    
    // Create technical specification agent
    const techSpecAgent = artifactor.createAgent(technicalSpecTemplate);
    
    // Claude-specific event monitoring
    techSpecAgent.on('artifact:created', (event) => {
      console.log(`📋 Technical spec created with Claude: ${event.artifactId}`);
    });
    
    techSpecAgent.on('artifact:updated', (event) => {
      console.log(`🔄 Claude processing completed for ${event.artifactId}`);
      const status = event.payload.status;
      console.log(`   Quality: ${Math.round(status.quality * 100)}%, Complete: ${status.percentage}%`);
    });
    
    // Track Claude-specific metrics
    let claudeMetrics = {
      requestCount: 0,
      totalTokens: 0,
      averageResponseTime: 0,
      responseTimes: [] as number[]
    };
    
    artifactor.on('llm:request', (event) => {
      claudeMetrics.requestCount++;
      event.startTime = Date.now();
      console.log(`📡 Claude API call #${claudeMetrics.requestCount}`);
    });
    
    artifactor.on('llm:response', (event) => {
      const responseTime = Date.now() - (event.startTime || Date.now());
      claudeMetrics.responseTimes.push(responseTime);
      claudeMetrics.averageResponseTime = 
        claudeMetrics.responseTimes.reduce((a, b) => a + b, 0) / claudeMetrics.responseTimes.length;
      
      // Mock token usage (in production, extract from actual response)
      const estimatedTokens = 1000;
      claudeMetrics.totalTokens += estimatedTokens;
      console.log(`📊 Response time: ${responseTime}ms, Tokens: ${estimatedTokens}`);
    });
    
    // Create comprehensive technical specification
    console.log('📋 Creating technical specification with Claude...\n');
    const techSpec = await techSpecAgent.create();
    
    // Step 1: High-level architecture design
    console.log('🏗️  Step 1: High-level architecture design...');
    await techSpec.update(`
      Create a comprehensive technical specification for a machine learning infrastructure system.
      
      Requirements:
      - Support real-time model inference with sub-100ms latency
      - Handle training of large language models up to 100B parameters
      - Provide A/B testing capabilities for model deployment
      - Include comprehensive monitoring and alerting
      - Support multiple cloud providers (AWS, GCP, Azure)
      - Implement MLOps best practices with CI/CD integration
      - Ensure high availability (99.9% uptime) and fault tolerance
      - Cost-optimized with auto-scaling capabilities
      
      Please create a detailed technical specification that addresses architecture, implementation, risks, and success metrics.
    `);
    
    console.log('Status after architecture design:', techSpec.getStatus());
    
    // Step 2: Implementation details and optimization
    console.log('\n⚡ Step 2: Detailed implementation and optimization...');
    await techSpec.update(`
      Enhance the technical specification with:
      
      1. Detailed component architecture with specific technology choices
      2. Comprehensive implementation timeline with phases and deliverables
      3. Specific performance benchmarks and SLA requirements
      4. Security considerations and compliance requirements
      5. Cost analysis and resource optimization strategies
      6. Detailed risk assessment with quantified impact and mitigation plans
      7. Testing and validation procedures for each component
      8. Operations and maintenance procedures
      
      Make this specification ready for engineering team implementation.
    `);
    
    console.log('Status after detailed implementation:', techSpec.getStatus());
    
    // Step 3: Final polish and validation
    console.log('\n✨ Step 3: Final polish and validation...');
    await techSpec.update(`
      Perform final optimization of the technical specification:
      
      1. Ensure all sections have quantifiable metrics and benchmarks
      2. Validate that implementation timeline is realistic and achievable
      3. Add specific technology versions and configuration details
      4. Include deployment and rollback procedures
      5. Add monitoring dashboards and alerting thresholds
      6. Ensure the specification addresses scalability from prototype to production
      7. Include disaster recovery and business continuity planning
      
      This should be a production-ready specification that engineering teams can implement immediately.
    `);
    
    const finalStatus = techSpec.getStatus();
    console.log('Final status:', finalStatus);
    
    // Display the comprehensive technical specification
    console.log('\n📋 Generated Technical Specification:\n');
    const finalSpec = techSpec.get();
    
    console.log(`📑 Title: ${finalSpec.title}\n`);
    
    console.log('📊 Executive Summary:');
    console.log(`${finalSpec.executive_summary}\n`);
    
    console.log('🏗️  Technical Sections:');
    finalSpec.sections?.forEach((section: any, i: number) => {
      console.log(`\n${i + 1}. ${section.title}`);
      console.log(`   ${section.content.substring(0, 150)}...`);
      
      if (section.technical_details) {
        if (section.technical_details.technologies) {
          console.log(`   Technologies: ${section.technical_details.technologies.join(', ')}`);
        }
        if (section.technical_details.performance) {
          console.log(`   Performance: ${section.technical_details.performance}`);
        }
      }
    });
    
    console.log('\n📅 Implementation Plan:');
    if (finalSpec.implementation_plan) {
      console.log(`   Duration: ${finalSpec.implementation_plan.total_duration}`);
      console.log(`   Team Size: ${finalSpec.implementation_plan.team_size}`);
      
      finalSpec.implementation_plan.phases?.forEach((phase: any, i: number) => {
        console.log(`   Phase ${i + 1}: ${phase.name} (${phase.duration})`);
      });
    }
    
    console.log('\n⚠️  Risk Assessment:');
    finalSpec.risk_assessment?.forEach((risk: any, i: number) => {
      console.log(`   ${i + 1}. ${risk.risk} (${risk.impact} impact)`);
      console.log(`      Mitigation: ${risk.mitigation}`);
    });
    
    console.log('\n🎯 Success Metrics:');
    if (finalSpec.success_metrics) {
      Object.entries(finalSpec.success_metrics).forEach(([category, metrics]) => {
        console.log(`   ${category}:`);
        (metrics as string[]).forEach(metric => {
          console.log(`     • ${metric}`);
        });
      });
    }
    
    // Claude-specific analysis and suggestions
    console.log('\n💡 Claude analysis and suggestions:');
    const suggestions = await techSpec.getQuestions();
    suggestions.forEach((suggestion: string, i: number) => {
      console.log(`   ${i + 1}. ${suggestion}`);
    });
    
    // Performance analytics
    console.log('\n📊 Claude Integration Analytics:');
    console.log(`   Total requests: ${claudeMetrics.requestCount}`);
    console.log(`   Total tokens: ${claudeMetrics.totalTokens}`);
    console.log(`   Average response time: ${Math.round(claudeMetrics.averageResponseTime)}ms`);
    console.log(`   Final quality score: ${Math.round(finalStatus.quality * 100)}%`);
    console.log(`   Specification completeness: ${finalStatus.percentage}%`);
    
    return {
      techSpec,
      analytics: claudeMetrics,
      finalStatus
    };
    
  } catch (error) {
    console.error('❌ Anthropic integration error:', error);
    
    // Claude-specific error handling
    if (error instanceof Error) {
      if (error.message.includes('API key')) {
        console.log('💡 Solution: Set ANTHROPIC_API_KEY environment variable');
      } else if (error.message.includes('rate limit')) {
        console.log('💡 Solution: Implement exponential backoff or reduce request frequency');
      } else if (error.message.includes('context length')) {
        console.log('💡 Solution: Reduce input size or use Claude-3 Opus for longer context');
      }
    }
    
    throw error;
  }
}

// Claude-specific optimization patterns
class ClaudeOptimizedIntegration {
  private anthropic: any;
  private requestHistory: Array<{timestamp: number, tokens: number, latency: number}> = [];
  
  constructor(apiKey: string) {
    this.anthropic = createAnthropicClient();
    
    // In production:
    /*
    this.anthropic = new Anthropic({
      apiKey,
      maxRetries: 2, // Claude typically doesn't need many retries
      timeout: 90000, // Longer timeout for complex reasoning
    });
    */
  }
  
  // Optimize prompts for Claude's instruction-following capabilities
  optimizePromptForClaude(prompt: string, context?: any): string {
    return `Please analyze this request carefully and provide a comprehensive, well-structured response.