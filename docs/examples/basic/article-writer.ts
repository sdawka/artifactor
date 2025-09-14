/**
 * Article Writer Example
 * 
 * Demonstrates creating structured articles with sections,
 * iterative refinement, and quality assessment.
 */

import { Artifactor } from '../../..';

// Mock LLM for article generation
const mockLLM = {
  chat: {
    completions: {
      create: async (params: any) => ({
        choices: [{ 
          message: { 
            content: JSON.stringify({
              title: "The Benefits of TypeScript for Large-Scale Applications",
              introduction: "TypeScript has revolutionized how developers build and maintain large-scale JavaScript applications. By adding static typing to JavaScript, TypeScript provides numerous benefits that enhance code quality, developer productivity, and application maintainability.",
              sections: [
                {
                  title: "Type Safety and Error Prevention",
                  content: "One of TypeScript's primary advantages is its ability to catch errors at compile time rather than runtime. This static type checking helps prevent common JavaScript pitfalls such as undefined property access, type coercion issues, and null reference errors.",
                  examples: [
                    "interface User { id: number; name: string; }",
                    "function getUser(id: number): User | null { /* ... */ }"
                  ]
                },
                {
                  title: "Enhanced Developer Experience",
                  content: "TypeScript significantly improves the development experience through better IDE support, intelligent autocomplete, and refactoring capabilities. Developers can navigate codebases more easily and make changes with confidence.",
                  examples: [
                    "Intelligent autocomplete for object properties",
                    "Automatic refactoring across multiple files",
                    "Real-time error highlighting in IDEs"
                  ]
                },
                {
                  title: "Better Code Documentation",
                  content: "TypeScript interfaces and type definitions serve as living documentation. They clearly communicate the expected structure of data and function signatures, making code more self-documenting and easier to understand.",
                  examples: [
                    "interface ApiResponse<T> { data: T; status: number; message?: string; }",
                    "type UserRole = 'admin' | 'user' | 'moderator';"
                  ]
                }
              ],
              conclusion: "TypeScript offers compelling benefits for large-scale application development. Its type safety, enhanced tooling, and self-documenting nature make it an excellent choice for teams looking to improve code quality and maintainability. While there is a learning curve, the long-term benefits far outweigh the initial investment.",
              metadata: {
                wordCount: 285,
                readingTime: "2 minutes",
                tags: ["typescript", "javascript", "development", "programming"]
              }
            })
          } 
        }]
      })
    }
  }
};

// Article template
const articleTemplate = {
  schema: {
    type: 'object',
    properties: {
      title: { 
        type: 'string', 
        required: true,
        description: 'Article title'
      },
      introduction: { 
        type: 'text', 
        required: true,
        description: 'Opening paragraph that hooks the reader'
      },
      sections: {
        type: 'array',
        items: {
          type: 'object',
          properties: {
            title: { type: 'string', required: true },
            content: { type: 'text', required: true },
            examples: { 
              type: 'array', 
              items: { type: 'string' } 
            }
          }
        }
      },
      conclusion: { 
        type: 'text', 
        required: true,
        description: 'Concluding paragraph that summarizes key points'
      },
      metadata: {
        type: 'object',
        properties: {
          wordCount: { type: 'number' },
          readingTime: { type: 'string' },
          tags: { 
            type: 'array', 
            items: { type: 'string' } 
          }
        }
      }
    }
  },
  
  instructions: {
    role: "Professional technical writer and content strategist",
    guidelines: [
      "Create engaging, informative content for technical audiences",
      "Structure articles with clear sections and logical flow",
      "Include practical examples and code snippets where relevant",
      "Write clear, concise prose that explains complex concepts simply",
      "Add metadata for SEO and content management"
    ],
    examples: [
      {
        input: "Write about the benefits of TypeScript",
        output: {
          title: "Why TypeScript is Essential for Modern Development",
          introduction: "TypeScript transforms JavaScript development...",
          sections: [
            {
              title: "Type Safety Benefits",
              content: "Static typing catches errors early...",
              examples: ["interface User { name: string; }"]
            }
          ]
        }
      }
    ]
  },
  
  completion: {
    evaluate: (instance: any) => {
      const data = instance.data || {};
      const missing = [];
      let quality = 0;
      
      if (!data.title) missing.push('title');
      if (!data.introduction) missing.push('introduction');
      if (!data.sections?.length) missing.push('main sections');
      if (!data.conclusion) missing.push('conclusion');
      
      // Quality assessment
      if (data.title) quality += 0.2;
      if (data.introduction?.length > 100) quality += 0.3;
      if (data.sections?.length >= 3) quality += 0.3;
      if (data.conclusion?.length > 100) quality += 0.2;
      
      const percentage = Math.round(((4 - missing.length) / 4) * 100);
      
      return {
        complete: missing.length === 0,
        percentage,
        quality,
        missing,
        suggestions: missing.length > 0 
          ? missing.map(field => `Add ${field} to complete the article`)
          : ["Consider adding more examples", "Expand on key concepts", "Include relevant statistics"]
      };
    }
  }
};

async function articleWriterExample() {
  console.log('📰 Article Writer Example\n');
  
  // Initialize Artifactor
  const artifactor = new Artifactor({
    llm: mockLLM,
    model: 'gpt-4',
    temperature: 0.7
  });
  
  // Create article agent
  const articleAgent = artifactor.createAgent(articleTemplate);
  
  // Event monitoring
  articleAgent.on('artifact:created', (event) => {
    console.log(`📝 Article created: ${event.artifactId}`);
  });
  
  articleAgent.on('artifact:completed', (event) => {
    console.log('🎉 Article completed!');
  });
  
  // Create article
  const article = await articleAgent.create();
  
  // Monitor field changes
  article.on('field:change', (event) => {
    console.log(`📝 Updated ${event.field}`);
  });
  
  console.log('📊 Initial status:', article.getStatus());
  
  // Step 1: Create basic structure
  console.log('\n📝 Step 1: Creating basic structure...');
  await article.update(`
    Write a comprehensive article about the benefits of TypeScript for large-scale applications.
    Focus on type safety, developer experience, and maintainability.
    Include practical examples and code snippets.
  `);
  
  console.log('After structure:', article.getStatus());
  
  // Step 2: Enhance with specific sections
  console.log('\n🔧 Step 2: Enhancing content...');
  await article.update(`
    Expand the sections with more detailed examples.
    Add a section about TypeScript's impact on team collaboration.
    Include performance considerations and migration strategies.
  `);
  
  console.log('After enhancement:', article.getStatus());
  
  // Step 3: Add metadata and polish
  console.log('\n✨ Step 3: Adding metadata and final polish...');
  await article.set('metadata.tags', ['typescript', 'javascript', 'development', 'best-practices']);
  
  const content = article.get();
  const wordCount = JSON.stringify(content).length / 5; // Rough estimate
  await article.set('metadata.wordCount', Math.round(wordCount));
  await article.set('metadata.readingTime', `${Math.ceil(wordCount / 200)} minutes`);
  
  console.log('After metadata:', article.getStatus());
  
  // Display article structure
  console.log('\n📰 Article Structure:');
  const finalArticle = article.get();
  console.log(`Title: ${finalArticle.title}`);
  console.log(`Sections: ${finalArticle.sections?.length || 0}`);
  console.log(`Word Count: ${finalArticle.metadata?.wordCount || 'Unknown'}`);
  console.log(`Reading Time: ${finalArticle.metadata?.readingTime || 'Unknown'}`);
  console.log(`Tags: ${finalArticle.metadata?.tags?.join(', ') || 'None'}`);
  
  // Quality assessment
  console.log('\n📊 Quality Assessment:');
  const status = article.getStatus();
  console.log(`Quality Score: ${Math.round(status.quality * 100)}%`);
  console.log(`Completion: ${status.percentage}%`);
  
  // AI suggestions
  const suggestions = await article.getQuestions();
  console.log('\n💡 Suggestions for improvement:');
  suggestions.forEach((suggestion, i) => {
    console.log(`  ${i + 1}. ${suggestion}`);
  });
  
  // Version tracking
  console.log('\n📚 Article evolution:');
  article.markRevision('Final Draft');
  const history = article.getHistory();
  history.forEach((entry) => {
    console.log(`  v${entry.version}: ${entry.changeType} - ${entry.metadata?.label || 'Automatic'}`);
  });
  
  return article;
}

// Run example if called directly
if (require.main === module) {
  articleWriterExample().catch(console.error);
}

export { articleWriterExample, articleTemplate };