/**
 * Quality Assessment and Improvement Example
 * 
 * Demonstrates advanced quality monitoring, automated improvement
 * suggestions, quality gates, and continuous refinement patterns.
 */

import { Artifactor } from '../../..';

// Enhanced mock LLM with quality-aware responses
const mockLLM = {
  chat: {
    completions: {
      create: async (params: any) => {
        const prompt = JSON.stringify(params.messages);
        
        if (prompt.includes('improve') || prompt.includes('enhance')) {
          return {
            choices: [{ 
              message: { 
                content: JSON.stringify({
                  title: "Advanced TypeScript Patterns for Enterprise Applications",
                  introduction: "TypeScript has evolved into a sophisticated language that enables developers to build robust, maintainable enterprise applications. This comprehensive guide explores advanced patterns, best practices, and architectural considerations that distinguish professional TypeScript development from basic usage.",
                  sections: [
                    {
                      title: "Generic Type Constraints and Conditional Types",
                      content: "Advanced TypeScript leverages generic constraints to create flexible yet type-safe APIs. Conditional types enable sophisticated type transformations that adapt based on input types, providing both flexibility and compile-time safety.",
                      examples: [
                        "type NonNullable<T> = T extends null | undefined ? never : T;",
                        "interface Repository<T extends { id: string }> { find(id: string): Promise<T>; }",
                        "type ApiResponse<T> = T extends object ? { data: T; status: 200 } : { error: string; status: 400 };"
                      ],
                      codeQuality: 9.2,
                      technicalDepth: 8.8
                    },
                    {
                      title: "Architectural Patterns with Dependency Injection",
                      content: "Enterprise applications benefit from proper dependency injection patterns that promote testability, modularity, and inversion of control. TypeScript's type system provides excellent support for implementing these patterns with full type safety.",
                      examples: [
                        "@injectable() class UserService { constructor(@inject('UserRepository') private repo: IUserRepository) {} }",
                        "const container = new Container(); container.bind<IUserService>('UserService').to(UserService);",
                        "interface ServiceFactory<T> { create(): T; configure(options: Partial<T>): ServiceFactory<T>; }"
                      ],
                      codeQuality: 9.0,
                      technicalDepth: 9.1
                    },
                    {
                      title: "Advanced Error Handling and Result Types",
                      content: "Moving beyond traditional try-catch patterns, modern TypeScript applications implement Result types and Either monads to handle errors functionally. This approach makes error states explicit in the type system and promotes more reliable error handling.",
                      examples: [
                        "type Result<T, E = Error> = Success<T> | Failure<E>;",
                        "class Success<T> { constructor(public readonly value: T) {} }",
                        "const result = await userService.findUser(id); result.fold(handleError, handleSuccess);"
                      ],
                      codeQuality: 8.7,
                      technicalDepth: 9.3
                    }
                  ],
                  conclusion: "Mastering advanced TypeScript patterns requires understanding both the language's type system capabilities and architectural design principles. These patterns enable the creation of robust, scalable enterprise applications that maintain type safety while providing flexibility and maintainability. The investment in learning these advanced concepts pays dividends in code quality, developer productivity, and application reliability.",
                  metadata: {
                    wordCount: 425,
                    technicalComplexity: 8.9,
                    codeExamples: 9,
                    readabilityScore: 7.8,
                    comprehensivenessScore: 9.1
                  },
                  qualityMetrics: {
                    overall: 8.9,
                    technical: 9.1,
                    clarity: 8.2,
                    completeness: 9.0,
                    examples: 9.2
                  }
                })
              } 
            }]
          };
        }
        
        if (prompt.includes('technical') || prompt.includes('documentation')) {
          return {
            choices: [{ 
              message: { 
                content: JSON.stringify({
                  title: "API Documentation Best Practices",
                  sections: [
                    {
                      title: "Authentication",
                      content: "All API endpoints require valid authentication tokens.",
                      qualityScore: 6.2
                    },
                    {
                      title: "Error Handling", 
                      content: "Standard HTTP error codes are returned for various error conditions.",
                      qualityScore: 5.8
                    }
                  ],
                  metadata: {
                    completeness: 0.4,
                    clarity: 0.6,
                    examples: 0.2
                  }
                })
              } 
            }]
          };
        }
        
        // Default response with moderate quality
        return {
          choices: [{ 
            message: { 
              content: JSON.stringify({
                title: "Basic Content",
                content: "This is basic content that meets minimum requirements but lacks depth and sophistication.",
                metadata: {
                  quality: 0.5,
                  completeness: 0.6
                }
              })
            } 
          }]
        };
      }
    }
  }
};

// Article template with sophisticated quality assessment
const advancedArticleTemplate = {
  schema: {
    type: 'object',
    properties: {
      title: { type: 'string', required: true },
      introduction: { type: 'text', required: true },
      sections: {
        type: 'array',
        items: {
          type: 'object',
          properties: {
            title: { type: 'string', required: true },
            content: { type: 'text', required: true },
            examples: { type: 'array', items: { type: 'string' } },
            codeQuality: { type: 'number', min: 0, max: 10 },
            technicalDepth: { type: 'number', min: 0, max: 10 }
          }
        }
      },
      conclusion: { type: 'text', required: true },
      metadata: {
        type: 'object',
        properties: {
          wordCount: { type: 'number' },
          technicalComplexity: { type: 'number', min: 0, max: 10 },
          codeExamples: { type: 'number' },
          readabilityScore: { type: 'number', min: 0, max: 10 },
          comprehensivenessScore: { type: 'number', min: 0, max: 10 }
        }
      },
      qualityMetrics: {
        type: 'object',
        properties: {
          overall: { type: 'number', min: 0, max: 10 },
          technical: { type: 'number', min: 0, max: 10 },
          clarity: { type: 'number', min: 0, max: 10 },
          completeness: { type: 'number', min: 0, max: 10 },
          examples: { type: 'number', min: 0, max: 10 }
        }
      }
    }
  },
  
  instructions: {
    role: "Senior technical writer and software architect",
    guidelines: [
      "Create comprehensive, technically accurate content",
      "Include practical, well-commented code examples", 
      "Explain complex concepts clearly and progressively",
      "Provide real-world context and use cases",
      "Structure content logically with clear transitions",
      "Include quality metrics and self-assessment"
    ],
    qualityCriteria: {
      technical: "Accuracy, depth, and practical relevance of technical content",
      clarity: "Readability, structure, and progressive explanation of concepts", 
      completeness: "Coverage of topic, inclusion of examples, and thorough treatment",
      examples: "Quality, relevance, and educational value of code examples"
    }
  },
  
  completion: {
    evaluate: (instance: any) => {
      const data = instance.data || {};
      let qualityScore = 0;
      let completionScore = 0;
      const issues = [];
      const suggestions = [];
      
      // Basic completion checks
      if (data.title) completionScore += 20;
      else issues.push('title');
      
      if (data.introduction) completionScore += 20;
      else issues.push('introduction');
      
      if (data.sections?.length >= 3) completionScore += 30;
      else if (data.sections?.length) completionScore += 15;
      else issues.push('main sections');
      
      if (data.conclusion) completionScore += 20;
      else issues.push('conclusion');
      
      if (data.metadata) completionScore += 10;
      
      // Quality assessment
      if (data.qualityMetrics) {
        const metrics = data.qualityMetrics;
        qualityScore = (
          (metrics.overall || 5) +
          (metrics.technical || 5) + 
          (metrics.clarity || 5) +
          (metrics.completeness || 5) +
          (metrics.examples || 5)
        ) / 50; // Convert to 0-1 scale
      } else {
        // Fallback quality estimation
        qualityScore = 0.5;
        
        if (data.sections?.some((s: any) => s.examples?.length > 0)) qualityScore += 0.2;
        if (data.metadata?.technicalComplexity > 7) qualityScore += 0.1;
        if (data.metadata?.wordCount > 300) qualityScore += 0.1;
      }
      
      // Generate contextual suggestions
      if (qualityScore < 0.7) {
        suggestions.push("Enhance technical depth and include more practical examples");
      }
      if (data.metadata?.codeExamples < 3) {
        suggestions.push("Add more code examples to illustrate concepts");
      }
      if (data.metadata?.readabilityScore < 7) {
        suggestions.push("Improve readability with clearer explanations and better structure");
      }
      if (!data.sections?.some((s: any) => s.codeQuality > 8)) {
        suggestions.push("Include higher-quality, production-ready code examples");
      }
      
      return {
        complete: issues.length === 0,
        percentage: completionScore,
        quality: Math.min(qualityScore, 1.0),
        missing: issues,
        suggestions: suggestions.length > 0 ? suggestions : [
          "Consider adding advanced examples",
          "Include performance considerations", 
          "Add troubleshooting section"
        ],
        qualityBreakdown: data.qualityMetrics ? {
          technical: data.qualityMetrics.technical / 10,
          clarity: data.qualityMetrics.clarity / 10,
          completeness: data.qualityMetrics.completeness / 10,
          examples: data.qualityMetrics.examples / 10
        } : undefined
      };
    }
  }
};

// Quality gate definitions
const qualityGates = {
  bronze: { quality: 0.6, completeness: 70 },
  silver: { quality: 0.75, completeness: 85 },
  gold: { quality: 0.9, completeness: 95 },
  platinum: { quality: 0.95, completeness: 100 }
};

async function qualityAssessmentExample() {
  console.log('⭐ Quality Assessment and Improvement Example\n');
  
  // Initialize Artifactor
  const artifactor = new Artifactor({
    llm: mockLLM,
    model: 'gpt-4',
    temperature: 0.7
  });
  
  // Create advanced article agent
  const articleAgent = artifactor.createAgent(advancedArticleTemplate);
  
  // Quality tracking
  let qualityHistory: Array<{timestamp: number, quality: number, gate: string}> = [];
  
  // Set up quality monitoring
  console.log('📊 Setting up quality monitoring system...\n');
  
  articleAgent.on('artifact:created', (event) => {
    console.log(`📝 Article created: ${event.artifactId}`);
  });
  
  articleAgent.on('artifact:updated', (event) => {
    const status = event.payload.status;
    const timestamp = Date.now();
    
    // Determine quality gate
    let gate = 'none';
    Object.entries(qualityGates).forEach(([name, threshold]) => {
      if (status.quality >= threshold.quality && status.percentage >= threshold.completeness) {
        gate = name;
      }
    });
    
    qualityHistory.push({ timestamp, quality: status.quality, gate });
    
    console.log(`📈 Quality update: ${Math.round(status.quality * 100)}% (${gate} gate)`);
    
    // Quality-based actions
    if (status.quality < 0.5) {
      console.log('🔴 Quality below threshold - flagging for improvement');
    } else if (status.quality > 0.9) {
      console.log('🟢 Excellent quality achieved - ready for publication');
    }
  });
  
  // Quality improvement suggestions
  async function suggestImprovements(article: any) {
    console.log('\n💡 AI-Generated Improvement Suggestions:');
    const suggestions = await article.getQuestions();
    suggestions.forEach((suggestion: string, i: number) => {
      console.log(`  ${i + 1}. ${suggestion}`);
    });
    return suggestions;
  }
  
  // Quality gate checker
  function checkQualityGate(status: any) {
    console.log('\n🚪 Quality Gate Assessment:');
    
    Object.entries(qualityGates).forEach(([name, threshold]) => {
      const qualityMet = status.quality >= threshold.quality;
      const completenessMet = status.percentage >= threshold.completeness;
      const passed = qualityMet && completenessMet;
      
      const emoji = passed ? '✅' : '❌';
      console.log(`  ${emoji} ${name.toUpperCase()}: Quality ${Math.round(status.quality * 100)}%/${Math.round(threshold.quality * 100)}%, Complete ${status.percentage}%/${threshold.completeness}%`);
    });
  }
  
  // Iterative quality improvement workflow
  console.log('🔄 Starting iterative quality improvement workflow...\n');
  
  // Step 1: Create basic article with low quality
  console.log('📝 Step 1: Creating basic article...');
  const article = await articleAgent.create();
  
  await article.update(`
    Write a technical article about TypeScript patterns.
    Keep it simple and basic for now.
  `);
  
  let status = article.getStatus();
  console.log(`Initial quality: ${Math.round(status.quality * 100)}%`);
  checkQualityGate(status);
  
  // Step 2: First improvement iteration
  console.log('\n🔧 Step 2: First improvement iteration...');
  await suggestImprovements(article);
  
  await article.update(`
    Significantly enhance the article with:
    - More detailed technical explanations
    - Practical code examples with comments
    - Real-world use cases and scenarios
    - Advanced patterns and best practices
  `);
  
  status = article.getStatus();
  console.log(`After first improvement: ${Math.round(status.quality * 100)}%`);
  checkQualityGate(status);
  
  // Step 3: Second improvement iteration
  console.log('\n⚡ Step 3: Second improvement iteration...');
  await suggestImprovements(article);
  
  await article.update(`
    Further enhance the article to reach professional publication quality:
    - Add sophisticated architectural examples
    - Include performance considerations
    - Add troubleshooting and common pitfalls
    - Improve code quality with enterprise-level examples
    - Enhance readability and structure
  `);
  
  status = article.getStatus();
  console.log(`After second improvement: ${Math.round(status.quality * 100)}%`);
  checkQualityGate(status);
  
  // Step 4: Quality breakdown analysis
  console.log('\n📊 Step 4: Detailed quality analysis...');
  const finalArticle = article.get();
  
  if (status.qualityBreakdown) {
    console.log('Quality Breakdown:');
    Object.entries(status.qualityBreakdown).forEach(([metric, score]) => {
      const percentage = Math.round((score as number) * 100);
      const bar = '█'.repeat(Math.floor(percentage / 10));
      console.log(`  ${metric.padEnd(12)}: ${percentage}% ${bar}`);
    });
  }
  
  if (finalArticle.qualityMetrics) {
    console.log('\nDetailed Metrics:');
    Object.entries(finalArticle.qualityMetrics).forEach(([metric, score]) => {
      console.log(`  ${metric.padEnd(12)}: ${score}/10`);
    });
  }
  
  // Step 5: Quality trend analysis
  console.log('\n📈 Step 5: Quality improvement trend:');
  qualityHistory.forEach((entry, i) => {
    const time = new Date(entry.timestamp).toLocaleTimeString();
    console.log(`  ${i + 1}. ${time}: ${Math.round(entry.quality * 100)}% (${entry.gate} gate)`);
  });
  
  const qualityImprovement = qualityHistory.length > 1 
    ? qualityHistory[qualityHistory.length - 1].quality - qualityHistory[0].quality
    : 0;
  
  console.log(`\n🚀 Overall quality improvement: ${Math.round(qualityImprovement * 100)} percentage points`);
  
  return {
    article,
    qualityHistory,
    finalQuality: status.quality,
    improvementAmount: qualityImprovement
  };
}

// Advanced quality patterns
async function advancedQualityPatternsExample() {
  console.log('\n🎯 Advanced Quality Patterns\n');
  
  const artifactor = new Artifactor({ llm: mockLLM });
  
  // Quality-aware agent with custom thresholds
  class QualityAwareAgent {
    private agent: any;
    private qualityThreshold: number;
    private improvementAttempts: Map<string, number> = new Map();
    
    constructor(agent: any, threshold: number = 0.8) {
      this.agent = agent;
      this.qualityThreshold = threshold;
      this.setupQualityMonitoring();
    }
    
    private setupQualityMonitoring() {
      this.agent.on('artifact:updated', (event: any) => {
        const artifactId = event.artifactId;
        const status = event.payload.status;
        
        if (status.quality < this.qualityThreshold) {
          const attempts = this.improvementAttempts.get(artifactId) || 0;
          
          if (attempts < 3) {
            console.log(`🔄 Auto-improving artifact ${artifactId} (attempt ${attempts + 1})`);
            this.autoImprove(event.payload.artifact);
            this.improvementAttempts.set(artifactId, attempts + 1);
          } else {
            console.log(`⚠️  Artifact ${artifactId} needs manual review after 3 improvement attempts`);
          }
        } else {
          console.log(`✅ Artifact ${artifactId} meets quality threshold`);
          this.improvementAttempts.delete(artifactId);
        }
      });
    }
    
    private async autoImprove(artifact: any) {
      const suggestions = await artifact.getQuestions();
      if (suggestions.length > 0) {
        await artifact.update(`Address these improvement suggestions: ${suggestions.join('; ')}`);
      }
    }
    
    async create(initialData?: any) {
      return await this.agent.create(initialData);
    }
  }
  
  // Create quality-aware agent
  const agent = artifactor.createAgent(advancedArticleTemplate);
  const qualityAgent = new QualityAwareAgent(agent, 0.75);
  
  // Batch quality assessment
  class BatchQualityAssessor {
    private artifacts: any[] = [];
    
    add(artifact: any) {
      this.artifacts.push(artifact);
    }
    
    async assessAll() {
      console.log('📊 Batch quality assessment:');
      const results = await Promise.all(
        this.artifacts.map(async (artifact) => ({
          id: artifact.id,
          status: artifact.getStatus()
        }))
      );
      
      const totalQuality = results.reduce((sum, r) => sum + r.status.quality, 0);
      const avgQuality = totalQuality / results.length;
      
      console.log(`Average quality across ${results.length} artifacts: ${Math.round(avgQuality * 100)}%`);
      
      const belowThreshold = results.filter(r => r.status.quality < 0.7);
      if (belowThreshold.length > 0) {
        console.log(`${belowThreshold.length} artifacts need quality improvement`);
      }
      
      return { results, avgQuality, belowThreshold };
    }
  }
  
  const batchAssessor = new BatchQualityAssessor();
  
  // Create test artifacts
  const artifact1 = await qualityAgent.create();
  await artifact1.update("Basic technical documentation about APIs");
  batchAssessor.add(artifact1);
  
  const artifact2 = await qualityAgent.create(); 
  await artifact2.update("Comprehensive guide to advanced TypeScript patterns with examples");
  batchAssessor.add(artifact2);
  
  // Run batch assessment
  await batchAssessor.assessAll();
  
  console.log('✅ Advanced quality patterns demonstrated');
}

// Run example if called directly
if (require.main === module) {
  qualityAssessmentExample()
    .then(() => advancedQualityPatternsExample())
    .catch(console.error);
}

export { 
  qualityAssessmentExample,
  advancedQualityPatternsExample,
  advancedArticleTemplate,
  qualityGates
};