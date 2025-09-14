/**
 * Custom Template Example
 * 
 * Demonstrates advanced template creation with:
 * - Complex schema validation with custom rules
 * - Multi-layered quality metrics
 * - Sophisticated completion criteria
 * - Custom validation functions
 * - Nested object structures and arrays
 * - Business logic integration
 */

import { 
  Artifactor, 
  LLMClient, 
  TemplateConfig, 
  Schema,
  QualityMetric,
  CompletionCriteria,
  SchemaField,
  ArtifactorConfig
} from 'artifactor';

// Enhanced Mock LLM for complex scenarios
class CustomTemplateLLMClient implements LLMClient {
  chat = {
    completions: {
      create: async (params: any) => {
        const messages = params.messages;
        const lastMessage = messages[messages.length - 1];
        const content = lastMessage.content.toLowerCase();
        
        // Context-aware responses for project management artifacts
        if (content.includes('project') || content.includes('milestone') || content.includes('task')) {
          if (content.includes('budget') || content.includes('cost')) {
            return {
              choices: [{
                message: {
                  content: JSON.stringify({
                    budget: {
                      total: 150000,
                      allocated: 120000,
                      remaining: 30000,
                      breakdown: [
                        { category: "Development", amount: 80000, percentage: 53.3 },
                        { category: "Design", amount: 25000, percentage: 16.7 },
                        { category: "Testing", amount: 15000, percentage: 10.0 },
                        { category: "Infrastructure", amount: 30000, percentage: 20.0 }
                      ]
                    }
                  })
                }
              }]
            };
          } else if (content.includes('milestone') || content.includes('timeline')) {
            return {
              choices: [{
                message: {
                  content: JSON.stringify({
                    milestones: [
                      {
                        id: "M1",
                        name: "Requirements Analysis Complete",
                        dueDate: "2024-02-15",
                        status: "completed",
                        deliverables: ["Requirements Document", "User Stories", "Acceptance Criteria"]
                      },
                      {
                        id: "M2", 
                        name: "System Design Approved",
                        dueDate: "2024-03-01",
                        status: "in_progress",
                        deliverables: ["Architecture Document", "API Specifications", "Database Schema"]
                      }
                    ]
                  })
                }
              }]
            };
          } else if (content.includes('risk') || content.includes('issue')) {
            return {
              choices: [{
                message: {
                  content: JSON.stringify({
                    risks: [
                      {
                        id: "R1",
                        category: "Technical",
                        description: "Third-party API reliability concerns",
                        impact: "High",
                        probability: "Medium",
                        mitigation: "Implement circuit breaker pattern and fallback mechanisms",
                        owner: "Tech Lead"
                      },
                      {
                        id: "R2",
                        category: "Schedule",
                        description: "Key developer unavailability during critical phase",
                        impact: "Medium",
                        probability: "Low",
                        mitigation: "Cross-train team members and maintain detailed documentation",
                        owner: "Project Manager"
                      }
                    ]
                  })
                }
              }]
            };
          } else if (content.includes('team') || content.includes('resource')) {
            return {
              choices: [{
                message: {
                  content: JSON.stringify({
                    team: [
                      {
                        name: "Alex Chen",
                        role: "Tech Lead",
                        allocation: 100,
                        skills: ["Node.js", "React", "AWS", "Team Leadership"],
                        currentTasks: ["Architecture review", "Code reviews"]
                      },
                      {
                        name: "Maria Garcia",
                        role: "Frontend Developer",
                        allocation: 80,
                        skills: ["React", "TypeScript", "CSS", "Testing"],
                        currentTasks: ["User interface implementation", "Component testing"]
                      }
                    ]
                  })
                }
              }]
            };
          }
        } else if (content.includes('questions')) {
          return {
            choices: [{
              message: {
                content: JSON.stringify([
                  "What is the target go-live date for this project?",
                  "Are there any regulatory or compliance requirements?",
                  "What is the expected user load and scalability requirements?",
                  "Are there any technology constraints or preferences?",
                  "What is the disaster recovery and backup strategy?"
                ])
              }
            }]
          };
        }
        
        // Default project update response
        return {
          choices: [{
            message: {
              content: JSON.stringify({
                status: "updated",
                timestamp: new Date().toISOString(),
                message: "Project information has been successfully updated"
              })
            }
          }]
        };
      }
    }
  };
}

// Complex validation functions
const validateEmail = (email: string): boolean => {
  const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  return emailRegex.test(email);
};

const validateBudgetAllocation = (budget: any): boolean => {
  if (!budget || typeof budget.total !== 'number') return false;
  
  const total = budget.breakdown?.reduce((sum: number, item: any) => 
    sum + (typeof item.amount === 'number' ? item.amount : 0), 0) || 0;
  
  // Allow 5% variance in total calculation
  return Math.abs(total - budget.total) <= budget.total * 0.05;
};

const validateMilestoneDates = (milestones: any[]): boolean => {
  if (!Array.isArray(milestones)) return false;
  
  // Check that milestone dates are in chronological order
  for (let i = 1; i < milestones.length; i++) {
    const current = new Date(milestones[i].dueDate);
    const previous = new Date(milestones[i-1].dueDate);
    if (current <= previous) return false;
  }
  return true;
};

const validateTeamAllocation = (team: any[]): boolean => {
  if (!Array.isArray(team)) return false;
  
  // Check that all team members have valid allocation percentages
  return team.every(member => 
    typeof member.allocation === 'number' && 
    member.allocation >= 0 && 
    member.allocation <= 100
  );
};

// Complex project management schema with custom validation
const projectSchema: Schema = {
  type: 'object',
  properties: {
    projectInfo: {
      type: 'object',
      required: true,
      properties: {
        name: { 
          type: 'string', 
          required: true,
          validation: (value: string) => 
            value.length >= 3 ? true : "Project name must be at least 3 characters"
        },
        description: { type: 'text', required: true },
        startDate: { 
          type: 'string', 
          required: true,
          validation: (value: string) => {
            const date = new Date(value);
            return !isNaN(date.getTime()) ? true : "Invalid date format";
          }
        },
        endDate: { 
          type: 'string', 
          validation: (value: string) => {
            const date = new Date(value);
            return !isNaN(date.getTime()) ? true : "Invalid date format";
          }
        },
        status: {
          type: 'string',
          validation: (value: string) => 
            ['planning', 'in_progress', 'on_hold', 'completed', 'cancelled'].includes(value) ?
            true : "Status must be one of: planning, in_progress, on_hold, completed, cancelled"
        },
        priority: {
          type: 'string',
          validation: (value: string) =>
            ['low', 'medium', 'high', 'critical'].includes(value) ?
            true : "Priority must be one of: low, medium, high, critical"
        }
      }
    },
    stakeholders: {
      type: 'object',
      properties: {
        projectManager: {
          type: 'object',
          properties: {
            name: { type: 'string', required: true },
            email: { 
              type: 'string', 
              required: true,
              validation: (value: string) => 
                validateEmail(value) ? true : "Invalid email format"
            },
            phone: { type: 'string' }
          }
        },
        sponsor: {
          type: 'object',
          properties: {
            name: { type: 'string', required: true },
            department: { type: 'string' },
            email: { 
              type: 'string',
              validation: (value: string) => 
                validateEmail(value) ? true : "Invalid email format"
            }
          }
        },
        keyUsers: {
          type: 'array',
          items: {
            type: 'object',
            properties: {
              name: { type: 'string', required: true },
              role: { type: 'string', required: true },
              department: { type: 'string' }
            }
          }
        }
      }
    },
    budget: {
      type: 'object',
      properties: {
        total: { type: 'number', required: true },
        allocated: { type: 'number' },
        remaining: { type: 'number' },
        breakdown: {
          type: 'array',
          items: {
            type: 'object',
            properties: {
              category: { type: 'string', required: true },
              amount: { type: 'number', required: true },
              percentage: { type: 'number' }
            }
          }
        }
      },
      validation: (value: any) => 
        validateBudgetAllocation(value) ? true : "Budget breakdown must equal total amount"
    },
    milestones: {
      type: 'array',
      items: {
        type: 'object',
        properties: {
          id: { type: 'string', required: true },
          name: { type: 'string', required: true },
          dueDate: { type: 'string', required: true },
          status: {
            type: 'string',
            validation: (value: string) =>
              ['pending', 'in_progress', 'completed', 'overdue'].includes(value) ?
              true : "Invalid milestone status"
          },
          deliverables: {
            type: 'array',
            items: { type: 'string' }
          },
          dependencies: {
            type: 'array',
            items: { type: 'string' }
          }
        }
      },
      validation: (value: any[]) =>
        validateMilestoneDates(value) ? true : "Milestone dates must be in chronological order"
    },
    team: {
      type: 'array',
      items: {
        type: 'object',
        properties: {
          name: { type: 'string', required: true },
          role: { type: 'string', required: true },
          allocation: { 
            type: 'number', 
            required: true,
            validation: (value: number) =>
              (value >= 0 && value <= 100) ? true : "Allocation must be between 0 and 100 percent"
          },
          skills: {
            type: 'array',
            items: { type: 'string' }
          },
          currentTasks: {
            type: 'array',
            items: { type: 'string' }
          }
        }
      },
      validation: (value: any[]) =>
        validateTeamAllocation(value) ? true : "All team members must have valid allocation percentages"
    },
    risks: {
      type: 'array',
      items: {
        type: 'object',
        properties: {
          id: { type: 'string', required: true },
          category: {
            type: 'string',
            validation: (value: string) =>
              ['Technical', 'Schedule', 'Budget', 'Resource', 'External'].includes(value) ?
              true : "Risk category must be one of: Technical, Schedule, Budget, Resource, External"
          },
          description: { type: 'text', required: true },
          impact: {
            type: 'string',
            validation: (value: string) =>
              ['Low', 'Medium', 'High', 'Critical'].includes(value) ?
              true : "Impact must be one of: Low, Medium, High, Critical"
          },
          probability: {
            type: 'string',
            validation: (value: string) =>
              ['Low', 'Medium', 'High'].includes(value) ?
              true : "Probability must be one of: Low, Medium, High"
          },
          mitigation: { type: 'text', required: true },
          owner: { type: 'string', required: true }
        }
      }
    }
  }
};

// Advanced quality metrics
const projectQualityMetrics: QualityMetric[] = [
  {
    name: "completeness_score",
    weight: 0.25,
    check: (content: any) => {
      const sections = [
        content.projectInfo,
        content.stakeholders,
        content.budget,
        content.milestones,
        content.team,
        content.risks
      ];
      const completeSections = sections.filter(section => 
        section && Object.keys(section).length > 0).length;
      return completeSections / sections.length;
    }
  },
  {
    name: "stakeholder_coverage",
    weight: 0.15,
    check: (content: any) => {
      const stakeholders = content.stakeholders || {};
      let score = 0;
      if (stakeholders.projectManager?.name) score += 0.4;
      if (stakeholders.sponsor?.name) score += 0.3;
      if (stakeholders.keyUsers?.length > 0) score += 0.3;
      return score;
    }
  },
  {
    name: "budget_detail_quality",
    weight: 0.20,
    check: (content: any) => {
      const budget = content.budget;
      if (!budget) return 0;
      
      let score = 0;
      if (budget.total > 0) score += 0.3;
      if (budget.breakdown?.length > 0) score += 0.4;
      if (budget.allocated !== undefined) score += 0.3;
      return score;
    }
  },
  {
    name: "milestone_planning_quality",
    weight: 0.20,
    check: (content: any) => {
      const milestones = content.milestones || [];
      if (milestones.length === 0) return 0;
      
      let qualityScore = 0;
      const milestonesWithDeliverables = milestones.filter((m: any) => 
        m.deliverables && m.deliverables.length > 0).length;
      const milestonesWithDependencies = milestones.filter((m: any) => 
        m.dependencies && m.dependencies.length > 0).length;
      
      qualityScore += (milestonesWithDeliverables / milestones.length) * 0.6;
      qualityScore += (milestonesWithDependencies / milestones.length) * 0.4;
      
      return qualityScore;
    }
  },
  {
    name: "risk_management_maturity",
    weight: 0.20,
    check: (content: any) => {
      const risks = content.risks || [];
      if (risks.length === 0) return 0;
      
      const risksWithMitigation = risks.filter((r: any) => 
        r.mitigation && r.mitigation.length > 10).length;
      const risksWithOwners = risks.filter((r: any) => 
        r.owner && r.owner.length > 0).length;
      const risksCategorized = risks.filter((r: any) => 
        r.category && r.impact && r.probability).length;
      
      return Math.min(1, (risksWithMitigation + risksWithOwners + risksCategorized) / (risks.length * 3));
    }
  }
];

// Advanced completion criteria
const projectCompletionCriteria: CompletionCriteria = {
  evaluate: (instance: any) => {
    const data = instance.data || {};
    const missing: string[] = [];
    const suggestions: string[] = [];
    
    // Critical requirements
    if (!data.projectInfo?.name) missing.push("project name");
    if (!data.projectInfo?.description) missing.push("project description");
    if (!data.projectInfo?.startDate) missing.push("start date");
    if (!data.stakeholders?.projectManager?.name) missing.push("project manager");
    if (!data.budget?.total) missing.push("budget information");
    
    // Important but not critical
    if (!data.milestones || data.milestones.length === 0) {
      missing.push("project milestones");
      suggestions.push("Add at least 3-5 key milestones with deliverables");
    }
    
    if (!data.team || data.team.length === 0) {
      missing.push("team information");
      suggestions.push("Define core team members and their roles");
    }
    
    if (!data.risks || data.risks.length === 0) {
      suggestions.push("Identify and document potential project risks");
    }
    
    // Quality checks
    if (data.budget?.breakdown?.length === 0) {
      suggestions.push("Break down budget into categories for better tracking");
    }
    
    if (data.milestones?.some((m: any) => !m.deliverables || m.deliverables.length === 0)) {
      suggestions.push("Add specific deliverables to each milestone");
    }
    
    if (data.team?.some((t: any) => !t.skills || t.skills.length === 0)) {
      suggestions.push("Document key skills for each team member");
    }
    
    // Calculate completion percentage
    const criticalRequirements = 5; // name, description, start date, PM, budget
    const criticalMet = criticalRequirements - missing.filter(item => 
      ['project name', 'project description', 'start date', 'project manager', 'budget information'].includes(item)
    ).length;
    
    const additionalSections = [
      data.milestones?.length > 0,
      data.team?.length > 0,
      data.risks?.length > 0,
      data.stakeholders?.sponsor?.name,
      data.projectInfo?.endDate
    ].filter(Boolean).length;
    
    const totalPossible = criticalRequirements + 5; // 5 additional sections
    const totalMet = criticalMet + additionalSections;
    const percentage = Math.round((totalMet / totalPossible) * 100);
    
    return {
      complete: percentage >= 80 && missing.length === 0,
      percentage,
      missing,
      suggestions
    };
  }
};

// Project Management Template
const projectTemplate: TemplateConfig = {
  schema: projectSchema,
  instructions: {
    role: "Expert project manager and business analyst",
    guidelines: [
      "Create comprehensive project plans with clear deliverables",
      "Ensure all stakeholders are identified and engaged",
      "Develop realistic timelines with appropriate buffer time",
      "Identify and mitigate potential risks proactively", 
      "Maintain budget accuracy and cost control",
      "Use industry best practices for project management",
      "Ensure clear communication and documentation standards"
    ],
    examples: [{
      input: "Create project plan for e-commerce platform development",
      output: {
        projectInfo: {
          name: "E-Commerce Platform Development",
          description: "Development of a scalable e-commerce platform with modern web technologies",
          startDate: "2024-01-15",
          endDate: "2024-08-30",
          status: "planning",
          priority: "high"
        },
        stakeholders: {
          projectManager: {
            name: "Jane Smith",
            email: "jane.smith@company.com",
            phone: "+1-555-0123"
          },
          sponsor: {
            name: "Robert Johnson",
            department: "Digital Strategy",
            email: "robert.johnson@company.com"
          }
        }
      }
    }]
  },
  completion: projectCompletionCriteria,
  quality: {
    desirable: projectQualityMetrics,
    undesirable: [
      {
        name: "unrealistic_timeline",
        weight: -0.3,
        check: (content: any) => {
          const start = new Date(content.projectInfo?.startDate);
          const end = new Date(content.projectInfo?.endDate);
          if (!start || !end) return 0;
          
          const duration = (end.getTime() - start.getTime()) / (1000 * 60 * 60 * 24);
          const milestones = content.milestones?.length || 0;
          
          // Flag if less than 2 weeks per milestone or total duration less than 1 month
          return (duration < 30) || (milestones > 0 && duration / milestones < 14) ? 1 : 0;
        }
      },
      {
        name: "insufficient_risk_assessment",
        weight: -0.2,
        check: (content: any) => {
          const risks = content.risks || [];
          const budget = content.budget?.total || 0;
          const duration = content.milestones?.length || 0;
          
          // Complex projects should have more risks identified
          const expectedRisks = Math.max(3, Math.floor(budget / 50000) + duration);
          return risks.length < expectedRisks ? 1 : 0;
        }
      }
    ]
  }
};

async function demonstrateCustomTemplate() {
  console.log("🏗️  Custom Template Example - Advanced Project Management\n");
  
  try {
    // Initialize with custom mock client
    const mockClient = new CustomTemplateLLMClient();
    const config: ArtifactorConfig = {
      llm: mockClient,
      model: "gpt-4",
      temperature: 0.3 // Lower temperature for more structured outputs
    };
    
    const artifactor = new Artifactor(config);
    console.log("✅ Artifactor initialized with custom template client");
    
    // Create agent with complex template
    console.log("\n🤖 Creating Project Management Agent");
    const projectAgent = artifactor.createAgent(projectTemplate);
    console.log("✅ Project agent created with advanced validation rules");
    
    // Create project artifact with minimal initial data
    console.log("\n📋 Creating Project Artifact");
    const project = await projectAgent.create({
      projectInfo: {
        name: "Digital Transformation Initiative",
        description: "Modernize legacy systems and implement cloud-native architecture"
      }
    });
    
    console.log(`✅ Project created with ID: ${project.id}`);
    
    // Analyze initial status
    console.log("\n🔍 Initial Analysis");
    const initialStatus = project.getStatus();
    console.log(`Status: ${initialStatus.percentage}% complete`);
    console.log(`Quality: ${initialStatus.quality}/10`);
    console.log(`Missing: ${initialStatus.missing.join(', ')}`);
    console.log(`Suggestions: ${initialStatus.suggestions.join('; ')}`);
    
    // Demonstrate custom validation in action
    console.log("\n⚠️  Testing Custom Validation");
    try {
      await project.set('stakeholders.projectManager.email', 'invalid-email');
    } catch (error) {
      console.log(`✅ Email validation caught: ${error.message}`);
    }
    
    try {
      await project.set('projectInfo.priority', 'invalid-priority');
    } catch (error) {
      console.log(`✅ Priority validation caught: ${error.message}`);
    }
    
    // Build comprehensive project plan
    console.log("\n📝 Building Comprehensive Project Plan");
    
    // Add valid stakeholder information
    await project.update("Add project manager Sarah Wilson with email sarah.wilson@company.com");
    await project.update("Add project sponsor Michael Chen from IT Department");
    
    // Add project dates and status
    await project.set('projectInfo.startDate', '2024-01-15');
    await project.set('projectInfo.endDate', '2024-12-31');
    await project.set('projectInfo.status', 'planning');
    await project.set('projectInfo.priority', 'high');
    
    console.log(`📈 Progress after basic info: ${project.getStatus().percentage}%`);
    
    // Add budget information with complex validation
    console.log("\n💰 Adding Budget Information");
    await project.update("Add project budget with total $150,000, breakdown by development, design, testing, and infrastructure");
    
    console.log(`📈 Progress after budget: ${project.getStatus().percentage}%`);
    
    // Add milestones with dependencies
    console.log("\n🎯 Adding Project Milestones");
    await project.update("Add project milestones with timeline, deliverables, and dependencies");
    
    console.log(`📈 Progress after milestones: ${project.getStatus().percentage}%`);
    
    // Add team information
    console.log("\n👥 Adding Team Information");
    await project.update("Add team members with roles, allocation percentages, and skills");
    
    console.log(`📈 Progress after team: ${project.getStatus().percentage}%`);
    
    // Add risk assessment
    console.log("\n⚠️  Adding Risk Assessment");
    await project.update("Add project risks with categories, impact levels, mitigation strategies, and owners");
    
    console.log(`📈 Progress after risks: ${project.getStatus().percentage}%`);
    
    // Final comprehensive status
    console.log("\n📊 Final Comprehensive Analysis");
    const finalStatus = project.getStatus();
    console.log("Final Project Status:");
    console.log(`- Completion: ${finalStatus.percentage}%`);
    console.log(`- Quality Score: ${finalStatus.quality}/10`);
    console.log(`- Project Ready: ${finalStatus.complete ? 'Yes' : 'No'}`);
    
    if (finalStatus.missing.length > 0) {
      console.log(`- Missing Elements: ${finalStatus.missing.join(', ')}`);
    }
    
    if (finalStatus.suggestions.length > 0) {
      console.log("- Suggestions:");
      finalStatus.suggestions.forEach(suggestion => console.log(`  • ${suggestion}`));
    }
    
    // Demonstrate quality metrics in detail
    console.log("\n⭐ Quality Metrics Breakdown");
    const projectData = project.get();
    
    projectQualityMetrics.forEach(metric => {
      const score = metric.check(projectData);
      const weightedScore = score * metric.weight;
      console.log(`- ${metric.name}: ${Math.round(score * 100)}% (weight: ${metric.weight}, contribution: ${Math.round(weightedScore * 100)}%)`);
    });
    
    // Complex field updates with validation
    console.log("\n🔧 Advanced Field Operations");
    
    // Update nested budget breakdown
    const budgetBreakdown = [
      { category: "Development", amount: 80000, percentage: 53.3 },
      { category: "Design", amount: 25000, percentage: 16.7 },
      { category: "Testing", amount: 20000, percentage: 13.3 },
      { category: "Infrastructure", amount: 25000, percentage: 16.7 }
    ];
    
    await project.set('budget.breakdown', budgetBreakdown);
    await project.set('budget.allocated', 120000);
    await project.set('budget.remaining', 30000);
    
    console.log("✅ Complex budget structure updated");
    
    // Add milestone with dependencies
    const milestone = {
      id: "M3",
      name: "Development Phase Complete", 
      dueDate: "2024-06-30",
      status: "pending",
      deliverables: ["Core API", "Frontend Components", "Database Migration"],
      dependencies: ["M1", "M2"]
    };
    
    const currentMilestones = project.get('milestones') || [];
    await project.set('milestones', [...currentMilestones, milestone]);
    
    console.log("✅ Complex milestone with dependencies added");
    
    // Version management for complex changes
    console.log("\n📚 Version Management");
    project.markRevision("Complete Project Plan v1.0");
    
    const history = project.getHistory();
    console.log(`Project versions: ${history.length}`);
    history.slice(-3).forEach(version => {
      console.log(`  v${version.version}: ${version.changeType} at ${new Date(version.timestamp).toLocaleTimeString()}`);
    });
    
    // Display final project structure
    console.log("\n📋 Final Project Structure");
    const finalProject = project.get();
    
    console.log("Project Overview:");
    console.log(`- Name: ${finalProject.projectInfo?.name}`);
    console.log(`- Duration: ${finalProject.projectInfo?.startDate} to ${finalProject.projectInfo?.endDate}`);
    console.log(`- Status: ${finalProject.projectInfo?.status}`);
    console.log(`- Priority: ${finalProject.projectInfo?.priority}`);
    console.log(`- Budget: $${finalProject.budget?.total?.toLocaleString()}`);
    console.log(`- Milestones: ${finalProject.milestones?.length || 0}`);
    console.log(`- Team Members: ${finalProject.team?.length || 0}`);
    console.log(`- Risks Identified: ${finalProject.risks?.length || 0}`);
    
    console.log("\n🎉 Custom Template Demonstration Complete!");
    console.log("✨ Complex project artifact with advanced validation ready for use");
    
  } catch (error) {
    console.error("❌ Error in custom template demonstration:", error);
    throw error;
  }
}

// Run demonstration
async function main() {
  await demonstrateCustomTemplate();
}

if (import.meta.url === `file://${process.argv[1]}`) {
  main().catch(console.error);
}

export {
  CustomTemplateLLMClient,
  projectTemplate,
  projectSchema,
  projectQualityMetrics,
  projectCompletionCriteria,
  demonstrateCustomTemplate
};