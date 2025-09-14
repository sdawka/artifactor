/**
 * Advanced Multi-Artifact Workflow Example
 * 
 * Demonstrates sophisticated Artifactor features:
 * - Multiple interconnected artifacts (Resume -> Cover Letter)
 * - Cross-artifact subscriptions with automatic updates
 * - Complex data synchronization and filtering
 * - Workflow orchestration and dependency management
 * - Event-driven updates between artifacts
 */

import { 
  Artifactor, 
  LLMClient, 
  TemplateConfig, 
  Schema,
  ArtifactorConfig,
  IArtifactInstance,
  SubscriptionOptions
} from 'artifactor';

// Enhanced Mock LLM Client with context awareness
class WorkflowMockLLMClient implements LLMClient {
  chat = {
    completions: {
      create: async (params: any) => {
        const messages = params.messages;
        const lastMessage = messages[messages.length - 1];
        const content = lastMessage.content.toLowerCase();
        
        // Context-aware responses based on artifact type and operation
        if (content.includes('cover letter')) {
          if (content.includes('update') || content.includes('sync')) {
            // Cover letter updates based on resume data
            return {
              choices: [{
                message: {
                  content: JSON.stringify({
                    opening: "Dear Hiring Manager, I am excited to apply for the [position] at [company].",
                    body: "With my experience as a Senior Developer at Tech Corp, I have developed strong leadership and technical skills that align perfectly with your requirements.",
                    closing: "I look forward to discussing how my background in software development can contribute to your team's success.",
                    customization: {
                      targetPosition: "[position]",
                      targetCompany: "[company]",
                      relevantExperience: "Senior Developer experience"
                    }
                  })
                }
              }]
            };
          } else if (content.includes('questions')) {
            return {
              choices: [{
                message: {
                  content: JSON.stringify([
                    "What specific position are you applying for?",
                    "What company are you targeting?",
                    "What aspects of your experience are most relevant to this role?",
                    "Do you have any connections or referrals at the company?"
                  ])
                }
              }]
            };
          }
        } else if (content.includes('resume')) {
          if (content.includes('update') && content.includes('position')) {
            return {
              choices: [{
                message: {
                  content: JSON.stringify({
                    experience: [{
                      company: "Tech Corp",
                      position: "Senior Developer",
                      duration: "2020-present",
                      responsibilities: [
                        "Led a team of 5 developers",
                        "Implemented microservices architecture",
                        "Reduced deployment time by 60%"
                      ]
                    }]
                  })
                }
              }]
            };
          }
        } else if (content.includes('coherence') || content.includes('consistency')) {
          return {
            choices: [{
              message: {
                content: JSON.stringify({
                  coherent: true,
                  suggestions: [
                    "Ensure position titles match between resume and cover letter",
                    "Align the timeline mentioned in both documents"
                  ]
                })
              }
            }]
          };
        }
        
        // Default response
        return {
          choices: [{
            message: {
              content: JSON.stringify({
                status: "updated",
                message: "Content has been updated successfully"
              })
            }
          }]
        };
      }
    }
  };
}

// Resume Schema (reused from basic example)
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

// Cover Letter Schema
const coverLetterSchema: Schema = {
  type: 'object',
  properties: {
    header: {
      type: 'object',
      required: true,
      properties: {
        applicantInfo: {
          type: 'object',
          properties: {
            name: { type: 'string', required: true },
            email: { type: 'string', required: true },
            phone: { type: 'string' },
            address: { type: 'string' }
          }
        },
        companyInfo: {
          type: 'object',
          properties: {
            company: { type: 'string' },
            position: { type: 'string' },
            hiringManager: { type: 'string' },
            address: { type: 'string' }
          }
        },
        date: { type: 'string' }
      }
    },
    opening: { type: 'text', required: true },
    body: { type: 'text', required: true },
    closing: { type: 'text', required: true },
    signature: { type: 'string' },
    customization: {
      type: 'object',
      properties: {
        targetPosition: { type: 'string' },
        targetCompany: { type: 'string' },
        relevantExperience: { type: 'string' },
        keySkills: {
          type: 'array',
          items: { type: 'string' }
        }
      }
    }
  }
};

// Resume Template
const resumeTemplate: TemplateConfig = {
  schema: resumeSchema,
  instructions: {
    role: "Professional resume writer",
    guidelines: [
      "Create compelling, ATS-friendly resume content",
      "Use quantifiable achievements and action verbs",
      "Maintain professional tone and formatting",
      "Optimize for keyword relevance"
    ]
  },
  completion: {
    evaluate: (instance: any) => {
      const data = instance.data || {};
      const missing: string[] = [];
      let score = 0;
      const maxScore = 5;
      
      if (data.personalInfo?.name) score++;
      else missing.push("name");
      
      if (data.personalInfo?.email) score++;
      else missing.push("email");
      
      if (data.summary) score++;
      else missing.push("summary");
      
      if (data.experience?.length > 0) score++;
      else missing.push("experience");
      
      if (data.skills?.length > 0) score++;
      else missing.push("skills");
      
      return {
        complete: score >= 4,
        percentage: Math.round((score / maxScore) * 100),
        missing,
        suggestions: missing.length > 0 ? [`Add: ${missing.join(', ')}`] : ["Resume looks complete!"]
      };
    }
  }
};

// Cover Letter Template
const coverLetterTemplate: TemplateConfig = {
  schema: coverLetterSchema,
  instructions: {
    role: "Professional cover letter writer",
    guidelines: [
      "Write personalized, engaging cover letters",
      "Connect applicant's experience to job requirements",
      "Use professional business letter format",
      "Show enthusiasm and cultural fit",
      "Keep concise but comprehensive"
    ]
  },
  completion: {
    evaluate: (instance: any) => {
      const data = instance.data || {};
      const missing: string[] = [];
      let score = 0;
      const maxScore = 4;
      
      if (data.header?.applicantInfo?.name) score++;
      else missing.push("applicant name");
      
      if (data.opening) score++;
      else missing.push("opening paragraph");
      
      if (data.body) score++;
      else missing.push("body content");
      
      if (data.closing) score++;
      else missing.push("closing paragraph");
      
      return {
        complete: score >= 3,
        percentage: Math.round((score / maxScore) * 100),
        missing,
        suggestions: missing.length > 0 ? [`Add: ${missing.join(', ')}`] : ["Cover letter looks great!"]
      };
    }
  }
};

// Workflow orchestrator class
class JobApplicationWorkflow {
  private artifactor: Artifactor;
  private resume: IArtifactInstance | null = null;
  private coverLetter: IArtifactInstance | null = null;
  private subscriptionActive = false;

  constructor(artifactor: Artifactor) {
    this.artifactor = artifactor;
  }

  async createResume(initialData?: any): Promise<IArtifactInstance> {
    console.log("📄 Creating resume artifact...");
    const resumeAgent = this.artifactor.createAgent(resumeTemplate);
    this.resume = await resumeAgent.create(initialData);
    
    // Set up resume event listeners
    this.resume.on('status:changed', (status: any) => {
      console.log(`📊 Resume status: ${status.percentage}% complete`);
    });
    
    this.resume.on('data:changed', () => {
      console.log("🔄 Resume data changed, checking for dependent updates...");
    });
    
    console.log(`✅ Resume created with ID: ${this.resume.id}`);
    return this.resume;
  }

  async createCoverLetter(initialData?: any): Promise<IArtifactInstance> {
    console.log("💌 Creating cover letter artifact...");
    const coverLetterAgent = this.artifactor.createAgent(coverLetterTemplate);
    this.coverLetter = await coverLetterAgent.create(initialData);
    
    // Set up cover letter event listeners
    this.coverLetter.on('status:changed', (status: any) => {
      console.log(`📊 Cover letter status: ${status.percentage}% complete`);
    });
    
    this.coverLetter.on('subscription:updated', (event: any) => {
      console.log(`🔗 Cover letter updated via subscription from ${event.sourceId}`);
    });
    
    console.log(`✅ Cover letter created with ID: ${this.coverLetter.id}`);
    return this.coverLetter;
  }

  async setupSubscription(): Promise<void> {
    if (!this.resume || !this.coverLetter) {
      throw new Error("Both resume and cover letter must be created before setting up subscription");
    }

    console.log("🔗 Setting up cross-artifact subscription...");
    
    // Define subscription options with filtering
    const subscriptionOptions: SubscriptionOptions = {
      // Only sync specific fields that are relevant to cover letter
      fields: ['personalInfo', 'experience', 'skills'],
      autoUpdate: true,
      // Custom filter to determine when updates should trigger
      filter: (sourceData: any, targetData: any) => {
        // Only update if there are meaningful changes to personal info or recent experience
        const hasPersonalChanges = !targetData.header?.applicantInfo || 
          sourceData.personalInfo?.name !== targetData.header?.applicantInfo?.name ||
          sourceData.personalInfo?.email !== targetData.header?.applicantInfo?.email;
          
        const hasExperienceChanges = sourceData.experience?.length > 0 && (
          !targetData.customization?.relevantExperience ||
          sourceData.experience[0]?.position !== targetData.customization?.lastKnownPosition
        );
        
        return hasPersonalChanges || hasExperienceChanges;
      }
    };

    // Set up the subscription
    this.coverLetter.subscribe(this.resume, subscriptionOptions);
    this.subscriptionActive = true;
    
    console.log("✅ Subscription established: Resume → Cover Letter");
    console.log("   - Auto-sync: Personal info, experience, and skills");
    console.log("   - Filtered updates for relevant changes only");
  }

  async updateForJobApplication(jobDetails: {
    company: string;
    position: string;
    requirements: string[];
  }): Promise<void> {
    console.log(`\n🎯 Updating artifacts for ${jobDetails.position} at ${jobDetails.company}`);
    
    if (!this.resume || !this.coverLetter) {
      throw new Error("Artifacts not created yet");
    }

    // Update resume to emphasize relevant experience
    const resumeUpdate = `Update the resume to highlight experience relevant to ${jobDetails.position} at ${jobDetails.company}. Emphasize skills: ${jobDetails.requirements.join(', ')}`;
    await this.resume.update(resumeUpdate);
    
    // Add job-specific customization to cover letter
    await this.coverLetter.set('customization.targetCompany', jobDetails.company);
    await this.coverLetter.set('customization.targetPosition', jobDetails.position);
    await this.coverLetter.set('customization.keySkills', jobDetails.requirements);
    
    // Update cover letter content
    const coverLetterUpdate = `Customize this cover letter for the ${jobDetails.position} position at ${jobDetails.company}. Highlight relevant experience and skills: ${jobDetails.requirements.join(', ')}`;
    await this.coverLetter.update(coverLetterUpdate);
    
    console.log("✅ Both artifacts updated for job application");
  }

  async getApplicationStatus(): Promise<{
    resume: any;
    coverLetter: any;
    overallReadiness: number;
  }> {
    if (!this.resume || !this.coverLetter) {
      throw new Error("Artifacts not created yet");
    }

    const resumeStatus = this.resume.getStatus();
    const coverLetterStatus = this.coverLetter.getStatus();
    
    // Calculate overall readiness
    const overallReadiness = Math.round((resumeStatus.percentage + coverLetterStatus.percentage) / 2);
    
    return {
      resume: resumeStatus,
      coverLetter: coverLetterStatus,
      overallReadiness
    };
  }

  async generateApplicationPackage(): Promise<{
    resume: any;
    coverLetter: any;
    metadata: any;
  }> {
    if (!this.resume || !this.coverLetter) {
      throw new Error("Artifacts not created yet");
    }

    console.log("📦 Generating complete application package...");
    
    const status = await this.getApplicationStatus();
    
    return {
      resume: this.resume.data,
      coverLetter: this.coverLetter.data,
      metadata: {
        generated: new Date().toISOString(),
        resumeVersion: this.resume.version,
        coverLetterVersion: this.coverLetter.version,
        overallReadiness: status.overallReadiness,
        subscriptionActive: this.subscriptionActive
      }
    };
  }

  teardown(): void {
    if (this.resume && this.coverLetter && this.subscriptionActive) {
      this.coverLetter.unsubscribe(this.resume);
      this.subscriptionActive = false;
      console.log("🔄 Subscription removed");
    }
  }
}

async function demonstrateMultiArtifactWorkflow() {
  console.log("🔄 Advanced Multi-Artifact Workflow Demonstration\n");
  
  try {
    // Initialize system
    const mockClient = new WorkflowMockLLMClient();
    const config: ArtifactorConfig = {
      llm: mockClient,
      model: "gpt-4",
      temperature: 0.7
    };
    
    const artifactor = new Artifactor(config);
    console.log("✅ Artifactor initialized");
    
    // Create workflow orchestrator
    const workflow = new JobApplicationWorkflow(artifactor);
    console.log("✅ Workflow orchestrator created\n");
    
    // Step 1: Create initial artifacts
    console.log("📋 Step 1: Create Base Artifacts");
    
    const resume = await workflow.createResume({
      personalInfo: {
        name: "Sarah Johnson",
        email: "sarah.johnson@email.com",
        phone: "+1-555-0199",
        location: "San Francisco, CA"
      }
    });
    
    const coverLetter = await workflow.createCoverLetter({
      header: {
        applicantInfo: {
          name: "Sarah Johnson",
          email: "sarah.johnson@email.com"
        },
        date: new Date().toDateString()
      }
    });
    
    // Step 2: Set up cross-artifact subscription
    console.log("\n🔗 Step 2: Establish Artifact Relationships");
    await workflow.setupSubscription();
    
    // Step 3: Build out the resume
    console.log("\n📝 Step 3: Develop Resume Content");
    await resume.update("Add professional summary: Senior full-stack developer with 8 years experience in React, Node.js, and cloud technologies");
    await resume.update("Add experience: Lead Developer at TechStart (2020-present), managed team of 6, built scalable microservices architecture");
    await resume.set('skills', ['React', 'Node.js', 'TypeScript', 'AWS', 'Docker', 'GraphQL']);
    
    console.log("📊 Resume development complete");
    
    // Step 4: Apply for specific job (triggers cross-artifact updates)
    console.log("\n🎯 Step 4: Apply for Specific Position");
    await workflow.updateForJobApplication({
      company: "InnovateTech",
      position: "Senior Full-Stack Engineer",
      requirements: ['React', 'Node.js', 'AWS', 'Team Leadership']
    });
    
    // Step 5: Monitor status across artifacts
    console.log("\n📈 Step 5: Application Status Analysis");
    const status = await workflow.getApplicationStatus();
    console.log("Status Report:");
    console.log(`- Resume: ${status.resume.percentage}% complete (${status.resume.complete ? 'Ready' : 'In Progress'})`);
    console.log(`- Cover Letter: ${status.coverLetter.percentage}% complete (${status.coverLetter.complete ? 'Ready' : 'In Progress'})`);
    console.log(`- Overall Readiness: ${status.overallReadiness}%`);
    
    if (status.resume.missing.length > 0) {
      console.log(`- Resume Missing: ${status.resume.missing.join(', ')}`);
    }
    if (status.coverLetter.missing.length > 0) {
      console.log(`- Cover Letter Missing: ${status.coverLetter.missing.join(', ')}`);
    }
    
    // Step 6: Demonstrate subscription in action
    console.log("\n🔄 Step 6: Test Cross-Artifact Synchronization");
    console.log("Updating resume contact info...");
    await resume.set('personalInfo.phone', '+1-555-0200');
    await resume.set('personalInfo.location', 'Seattle, WA');
    
    // Give time for subscription to propagate
    await new Promise(resolve => setTimeout(resolve, 100));
    
    console.log("📋 Checking cover letter for synchronized changes...");
    const coverLetterData = coverLetter.get();
    console.log(`Cover letter applicant phone: ${coverLetterData.header?.applicantInfo?.phone || 'Not synced'}`);
    
    // Step 7: Version management across artifacts
    console.log("\n📚 Step 7: Version Management");
    resume.markRevision("InnovateTech Application");
    coverLetter.markRevision("InnovateTech Application");
    
    const resumeHistory = resume.getHistory();
    const coverLetterHistory = coverLetter.getHistory();
    
    console.log(`Resume versions: ${resumeHistory.length}`);
    console.log(`Cover letter versions: ${coverLetterHistory.length}`);
    
    // Step 8: Generate final application package
    console.log("\n📦 Step 8: Generate Application Package");
    const applicationPackage = await workflow.generateApplicationPackage();
    
    console.log("Application Package Generated:");
    console.log(`- Resume Version: v${applicationPackage.metadata.resumeVersion}`);
    console.log(`- Cover Letter Version: v${applicationPackage.metadata.coverLetterVersion}`);
    console.log(`- Overall Readiness: ${applicationPackage.metadata.overallReadiness}%`);
    console.log(`- Generated: ${applicationPackage.metadata.generated}`);
    
    // Step 9: Apply for a different job (demonstrates reusability)
    console.log("\n🎯 Step 9: Apply for Different Position");
    await workflow.updateForJobApplication({
      company: "CloudScale Systems",
      position: "DevOps Engineer",
      requirements: ['AWS', 'Docker', 'Kubernetes', 'CI/CD']
    });
    
    const secondStatus = await workflow.getApplicationStatus();
    console.log(`Updated application readiness: ${secondStatus.overallReadiness}%`);
    
    // Cleanup
    console.log("\n🧹 Cleanup");
    workflow.teardown();
    console.log("✅ Workflow demonstration complete!");
    
  } catch (error) {
    console.error("❌ Error in multi-artifact workflow:", error);
    throw error;
  }
}

// Run demonstration
async function main() {
  await demonstrateMultiArtifactWorkflow();
}

if (import.meta.url === `file://${process.argv[1]}`) {
  main().catch(console.error);
}

export {
  WorkflowMockLLMClient,
  JobApplicationWorkflow,
  resumeTemplate,
  coverLetterTemplate,
  demonstrateMultiArtifactWorkflow
};