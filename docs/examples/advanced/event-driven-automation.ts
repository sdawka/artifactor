/**
 * Event-Driven Automation Example
 * 
 * Demonstrates sophisticated event handling, workflow automation,
 * quality monitoring, and reactive document processing.
 */

import { Artifactor } from '../../..';

// Mock LLM with workflow-aware responses
const mockLLM = {
  chat: {
    completions: {
      create: async (params: any) => {
        const prompt = JSON.stringify(params.messages);
        
        if (prompt.includes('proposal') || prompt.includes('project')) {
          return {
            choices: [{ 
              message: { 
                content: JSON.stringify({
                  title: "Cloud Migration Project Proposal",
                  overview: "Comprehensive migration of legacy systems to modern cloud infrastructure",
                  scope: [
                    "Assessment of current infrastructure",
                    "Design new cloud architecture", 
                    "Migration planning and execution",
                    "Testing and validation",
                    "Team training and documentation"
                  ],
                  timeline: "6 months",
                  budget: 250000,
                  risks: [
                    "Data migration complexity",
                    "Potential downtime during migration",
                    "Team learning curve"
                  ],
                  status: "draft"
                })
              } 
            }]
          };
        }
        
        if (prompt.includes('review') || prompt.includes('feedback')) {
          return {
            choices: [{ 
              message: { 
                content: JSON.stringify({
                  reviewerId: "tech-lead-001",
                  status: "approved-with-changes",
                  overallScore: 8.5,
                  feedback: [
                    {
                      section: "scope",
                      comment: "Consider adding security audit phase",
                      priority: "medium"
                    },
                    {
                      section: "timeline", 
                      comment: "6 months seems aggressive for this scope",
                      priority: "high"
                    },
                    {
                      section: "budget",
                      comment: "Budget looks reasonable for the proposed scope",
                      priority: "low"
                    }
                  ],
                  approvedAt: new Date().toISOString()
                })
              } 
            }]
          };
        }
        
        if (prompt.includes('notification') || prompt.includes('alert')) {
          return {
            choices: [{ 
              message: { 
                content: JSON.stringify({
                  type: "approval_notification",
                  message: "Your project proposal has been approved with minor changes requested",
                  actionItems: [
                    "Address timeline concerns raised in review",
                    "Add security audit phase to scope", 
                    "Submit revised proposal by Friday"
                  ],
                  sentAt: new Date().toISOString()
                })
              } 
            }]
          };
        }
        
        return {
          choices: [{ 
            message: { 
              content: JSON.stringify({ status: "processed" })
            } 
          }]
        };
      }
    }
  }
};

// Project proposal template
const proposalTemplate = {
  schema: {
    type: 'object',
    properties: {
      title: { type: 'string', required: true },
      overview: { type: 'text', required: true },
      scope: { type: 'array', items: { type: 'string' } },
      timeline: { type: 'string', required: true },
      budget: { type: 'number' },
      risks: { type: 'array', items: { type: 'string' } },
      status: { 
        type: 'string', 
        enum: ['draft', 'review', 'approved', 'rejected'],
        default: 'draft'
      }
    }
  },
  instructions: {
    role: "Project manager and business analyst",
    guidelines: [
      "Create comprehensive project proposals with clear scope",
      "Include realistic timelines and budgets",
      "Identify potential risks and mitigation strategies",
      "Structure content for executive review"
    ]
  },
  completion: {
    evaluate: (instance: any) => {
      const data = instance.data || {};
      const score = (data.title ? 20 : 0) + 
                   (data.overview ? 30 : 0) + 
                   (data.scope?.length ? 25 : 0) + 
                   (data.timeline ? 15 : 0) + 
                   (data.budget ? 10 : 0);
      
      return {
        complete: score === 100,
        percentage: score,
        quality: score / 100,
        missing: [],
        suggestions: score < 100 ? ["Complete all required sections"] : ["Consider adding risk mitigation strategies"]
      };
    }
  }
};

// Review template
const reviewTemplate = {
  schema: {
    type: 'object',
    properties: {
      reviewerId: { type: 'string', required: true },
      status: { 
        type: 'string', 
        enum: ['pending', 'approved', 'rejected', 'approved-with-changes'],
        required: true 
      },
      overallScore: { type: 'number', min: 1, max: 10 },
      feedback: {
        type: 'array',
        items: {
          type: 'object',
          properties: {
            section: { type: 'string', required: true },
            comment: { type: 'string', required: true },
            priority: { type: 'string', enum: ['low', 'medium', 'high'] }
          }
        }
      },
      approvedAt: { type: 'string' }
    }
  },
  instructions: {
    role: "Senior technical reviewer and decision maker",
    guidelines: [
      "Provide constructive feedback on all proposal sections",
      "Assign priority levels to feedback items",
      "Give overall scores based on feasibility and completeness",
      "Approve proposals that meet organizational standards"
    ]
  },
  completion: {
    evaluate: (instance: any) => {
      const data = instance.data || {};
      return {
        complete: !!(data.reviewerId && data.status && data.feedback?.length),
        percentage: 90,
        quality: 0.9,
        missing: [],
        suggestions: []
      };
    }
  }
};

// Notification template
const notificationTemplate = {
  schema: {
    type: 'object',
    properties: {
      type: { type: 'string', required: true },
      message: { type: 'string', required: true },
      actionItems: { type: 'array', items: { type: 'string' } },
      sentAt: { type: 'string', required: true }
    }
  },
  instructions: {
    role: "Communication specialist",
    guidelines: [
      "Create clear, actionable notifications",
      "Include specific next steps when applicable",
      "Use professional but friendly tone"
    ]
  },
  completion: {
    evaluate: () => ({ complete: true, percentage: 100, quality: 1.0, missing: [], suggestions: [] })
  }
};

async function eventDrivenAutomationExample() {
  console.log('🚀 Event-Driven Automation Example\n');
  
  // Initialize Artifactor
  const artifactor = new Artifactor({
    llm: mockLLM,
    model: 'gpt-4', 
    temperature: 0.7
  });
  
  // Create agents
  const proposalAgent = artifactor.createAgent(proposalTemplate);
  const reviewAgent = artifactor.createAgent(reviewTemplate);
  const notificationAgent = artifactor.createAgent(notificationTemplate);
  
  // Workflow state tracking
  let workflowMetrics = {
    proposalsCreated: 0,
    reviewsCompleted: 0,
    notificationsSent: 0,
    averageQuality: 0,
    processingTimes: []
  };
  
  console.log('⚙️  Setting up automation workflows...\n');
  
  // 1. Proposal Creation Workflow
  proposalAgent.on('artifact:created', (event) => {
    workflowMetrics.proposalsCreated++;
    console.log(`📝 Proposal created: ${event.artifactId}`);
    console.log(`   Total proposals: ${workflowMetrics.proposalsCreated}`);
  });
  
  // 2. Quality Monitoring Workflow
  proposalAgent.on('artifact:updated', (event) => {
    const status = event.payload.status;
    
    if (status.quality < 0.7) {
      console.log(`⚠️  Quality alert: Proposal ${event.artifactId} quality is ${Math.round(status.quality * 100)}%`);
      // Could trigger automatic improvement suggestions
    }
    
    // Update running quality average
    workflowMetrics.averageQuality = (workflowMetrics.averageQuality + status.quality) / 2;
  });
  
  // 3. Automatic Review Workflow
  proposalAgent.on('artifact:completed', async (event) => {
    const startTime = Date.now();
    console.log(`✅ Proposal completed: ${event.artifactId}`);
    console.log('🔄 Triggering automatic review process...');
    
    // Automatically create review
    const review = await reviewAgent.create();
    
    // Link review to proposal
    review.subscribe(event.payload.artifact, {
      fields: ['scope', 'timeline', 'budget'],
      autoUpdate: false // Manual review process
    });
    
    // Populate review based on proposal
    await review.update(`
      Review the project proposal: ${event.payload.artifactData.title}.
      Evaluate scope, timeline, and budget for feasibility.
      Provide constructive feedback and assign priority levels.
    `);
    
    const processingTime = Date.now() - startTime;
    workflowMetrics.processingTimes.push(processingTime);
    workflowMetrics.reviewsCompleted++;
    
    console.log(`   Review completed in ${processingTime}ms`);
    console.log(`   Total reviews: ${workflowMetrics.reviewsCompleted}`);
  });
  
  // 4. Approval Notification Workflow
  reviewAgent.on('artifact:completed', async (event) => {
    const reviewData = event.payload.artifactData;
    console.log(`📋 Review completed with status: ${reviewData.status}`);
    
    if (reviewData.status === 'approved' || reviewData.status === 'approved-with-changes') {
      console.log('📤 Sending approval notification...');
      
      const notification = await notificationAgent.create();
      await notification.update(`
        Create an approval notification for the reviewed proposal.
        Include action items based on the review feedback.
        Status: ${reviewData.status}
        Score: ${reviewData.overallScore}/10
      `);
      
      workflowMetrics.notificationsSent++;
      console.log(`   Notification sent. Total: ${workflowMetrics.notificationsSent}`);
    } else {
      console.log('❌ Proposal needs revision - no notification sent');
    }
  });
  
  // 5. Error Handling and Recovery
  artifactor.on('error', (event) => {
    console.error('🚨 Workflow error detected:', event.payload.error.message);
    console.log('🔧 Triggering error recovery procedures...');
    
    // Could implement retry logic, fallback processes, or manual review flags
  });
  
  // 6. Performance Monitoring
  setInterval(() => {
    if (workflowMetrics.proposalsCreated > 0) {
      const avgProcessingTime = workflowMetrics.processingTimes.reduce((a, b) => a + b, 0) / workflowMetrics.processingTimes.length;
      console.log('\n📊 Workflow Metrics:');
      console.log(`   Proposals: ${workflowMetrics.proposalsCreated}`);
      console.log(`   Reviews: ${workflowMetrics.reviewsCompleted}`);
      console.log(`   Notifications: ${workflowMetrics.notificationsSent}`);
      console.log(`   Avg Quality: ${Math.round(workflowMetrics.averageQuality * 100)}%`);
      console.log(`   Avg Processing: ${Math.round(avgProcessingTime)}ms\n`);
    }
  }, 10000); // Every 10 seconds
  
  console.log('🎯 Starting workflow demonstration...\n');
  
  // Demo: Create and process proposal
  console.log('📝 Creating project proposal...');
  const proposal = await proposalAgent.create();
  
  // Monitor proposal changes in real-time
  proposal.on('field:change', (event) => {
    console.log(`   🔄 Field updated: ${event.field}`);
  });
  
  proposal.on('quality:improved', (event) => {
    console.log(`   ⬆️  Quality improved: ${event.improvements.length} enhancements`);
  });
  
  // Populate proposal step by step
  await proposal.update(`
    Create a comprehensive cloud migration project proposal.
    Title: "Enterprise Cloud Migration Initiative"
    Include full scope, 6-month timeline, $250k budget.
    Add risk assessment and mitigation strategies.
  `);
  
  console.log('✅ Proposal creation completed');
  console.log('⏳ Waiting for automated workflows to process...\n');
  
  // Allow workflows to complete
  await new Promise(resolve => setTimeout(resolve, 1000));
  
  // Demonstrate event-driven field updates
  console.log('🔄 Testing reactive updates...');
  await proposal.set('status', 'review');
  await proposal.set('budget', 275000);
  
  console.log('⚡ Demonstrating cascade effects...');
  
  // Show final workflow state
  console.log('\n🎉 Workflow demonstration completed!');
  console.log('📊 Final metrics:', workflowMetrics);
  
  return {
    proposal,
    metrics: workflowMetrics
  };
}

// Advanced event patterns
async function advancedEventPatternsExample() {
  console.log('\n🎛️  Advanced Event Patterns\n');
  
  const artifactor = new Artifactor({ llm: mockLLM });
  
  // Event aggregation pattern
  class WorkflowAggregator {
    private events: any[] = [];
    private patterns: Map<string, number> = new Map();
    
    track(event: any) {
      this.events.push({...event, timestamp: Date.now()});
      
      // Pattern detection
      const pattern = `${event.type}:${event.payload?.status || 'unknown'}`;
      this.patterns.set(pattern, (this.patterns.get(pattern) || 0) + 1);
      
      // Anomaly detection
      if (this.events.length > 10) {
        const recentEvents = this.events.slice(-5);
        const errorRate = recentEvents.filter(e => e.type === 'error').length / 5;
        
        if (errorRate > 0.4) {
          console.log('🚨 High error rate detected in workflow!');
        }
      }
    }
    
    getInsights() {
      return {
        totalEvents: this.events.length,
        patterns: Object.fromEntries(this.patterns),
        recentActivity: this.events.slice(-5)
      };
    }
  }
  
  const aggregator = new WorkflowAggregator();
  
  // Global event monitoring
  artifactor.on('*', (event) => {
    aggregator.track(event);
  });
  
  // Conditional event handling
  artifactor.on('artifact:updated', (event) => {
    const status = event.payload.status;
    
    // Only process high-quality updates
    if (status.quality > 0.8 && status.complete) {
      console.log('⭐ High-quality artifact detected - promoting to production');
    }
  });
  
  // Event batching
  let eventBatch: any[] = [];
  artifactor.on('artifact:created', (event) => {
    eventBatch.push(event);
    
    // Process batch every 3 events
    if (eventBatch.length >= 3) {
      console.log(`📦 Processing batch of ${eventBatch.length} creation events`);
      eventBatch = [];
    }
  });
  
  console.log('✅ Advanced event patterns configured');
  return aggregator;
}

// Run example if called directly
if (require.main === module) {
  eventDrivenAutomationExample()
    .then(() => advancedEventPatternsExample())
    .catch(console.error);
}

export { 
  eventDrivenAutomationExample,
  advancedEventPatternsExample,
  proposalTemplate,
  reviewTemplate,
  notificationTemplate
};