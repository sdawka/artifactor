/**
 * T010: Multi-Artifact Subscription Pipeline Integration Test
 * 
 * Tests the subscription system for automatic artifact updates:
 * - Resume → Cover Letter dependency pipeline
 * - Automatic updates when source artifact changes
 * - Subscription transformer functions
 * - Cross-artifact data synchronization
 */

import { Artifactor } from '../../src/core/Artifactor';
import { Template } from '../../src/core/Template';
import { Agent } from '../../src/core/Agent';
import { ArtifactInstance } from '../../src/core/ArtifactInstance';

describe('T010: Multi-Artifact Subscription Pipeline', () => {
  let mockLLMClient: jest.Mock;
  let artifactor: Artifactor;
  let resumeTemplate: Template;
  let coverLetterTemplate: Template;
  let resumeArtifact: ArtifactInstance;
  let coverLetterArtifact: ArtifactInstance;

  beforeEach(() => {
    // Mock OpenAI-compatible client
    mockLLMClient = jest.fn().mockImplementation(() => ({
      chat: {
        completions: {
          create: jest.fn()
        }
      }
    }));

    artifactor = new Artifactor({
      client: mockLLMClient(),
      model: 'gpt-4'
    });

    // Resume template
    resumeTemplate = new Template({
      name: 'professional-resume',
      schema: {
        type: 'object',
        properties: {
          personalInfo: {
            type: 'object',
            properties: {
              name: { type: 'string' },
              email: { type: 'string' },
              phone: { type: 'string' }
            },
            required: ['name', 'email']
          },
          experience: {
            type: 'array',
            items: {
              type: 'object',
              properties: {
                company: { type: 'string' },
                position: { type: 'string' },
                achievements: { type: 'array', items: { type: 'string' } }
              },
              required: ['company', 'position']
            }
          },
          skills: { type: 'array', items: { type: 'string' } }
        },
        required: ['personalInfo', 'experience']
      },
      aiInstructions: 'Create a professional resume based on user input.'
    });

    // Cover letter template
    coverLetterTemplate = new Template({
      name: 'cover-letter',
      schema: {
        type: 'object',
        properties: {
          applicantInfo: {
            type: 'object',
            properties: {
              name: { type: 'string' },
              email: { type: 'string' },
              phone: { type: 'string' }
            },
            required: ['name']
          },
          jobInfo: {
            type: 'object',
            properties: {
              company: { type: 'string' },
              position: { type: 'string' },
              jobDescription: { type: 'string' }
            },
            required: ['company', 'position']
          },
          content: {
            type: 'object',
            properties: {
              opening: { type: 'string' },
              body: { type: 'string' },
              closing: { type: 'string' }
            },
            required: ['opening', 'body', 'closing']
          },
          relevantExperience: {
            type: 'array',
            items: { type: 'string' }
          },
          keySkills: {
            type: 'array',
            items: { type: 'string' }
          }
        },
        required: ['applicantInfo', 'jobInfo', 'content']
      },
      aiInstructions: `
        Create a compelling cover letter that highlights relevant experience and skills.
        Tailor the content to the specific job and company.
        Draw from the applicant's resume to showcase the most relevant qualifications.
      `
    });
  });

  it('should create subscription pipeline from resume to cover letter', async () => {
    // Step 1: Create initial resume artifact
    const resumeAgent = artifactor.createAgent(resumeTemplate);
    
    const resumeData = {
      personalInfo: {
        name: 'Jane Doe',
        email: 'jane.doe@email.com',
        phone: '555-0123'
      },
      experience: [
        {
          company: 'TechStart Inc',
          position: 'Senior Frontend Developer',
          achievements: [
            'Built responsive web applications serving 50K+ users',
            'Led migration to React resulting in 30% performance improvement',
            'Mentored team of 3 junior developers'
          ]
        },
        {
          company: 'Digital Agency',
          position: 'Frontend Developer',
          achievements: [
            'Developed custom CMS using Vue.js',
            'Improved site speed by 40% through optimization'
          ]
        }
      ],
      skills: ['React', 'TypeScript', 'Vue.js', 'Node.js', 'CSS/Sass']
    };

    mockLLMClient().chat.completions.create
      .mockResolvedValueOnce({
        choices: [{
          message: {
            content: JSON.stringify(resumeData)
          }
        }]
      });

    resumeArtifact = await resumeAgent.generateArtifact('Create my resume');
    expect(resumeArtifact.data).toEqual(resumeData);

    // Step 2: Create cover letter agent and establish subscription
    const coverLetterAgent = artifactor.createAgent(coverLetterTemplate);
    
    // Define transformer function that extracts relevant data from resume
    const resumeToCoverLetterTransformer = (resumeData: any, jobInfo: any) => {
      return {
        applicantInfo: {
          name: resumeData.personalInfo.name,
          email: resumeData.personalInfo.email,
          phone: resumeData.personalInfo.phone
        },
        jobInfo,
        relevantExperience: resumeData.experience
          .filter((exp: any) => exp.position.toLowerCase().includes('frontend'))
          .flatMap((exp: any) => exp.achievements),
        keySkills: resumeData.skills.slice(0, 5) // Top 5 skills
      };
    };

    // Step 3: Create cover letter with subscription to resume
    const jobInfo = {
      company: 'Innovative Tech Co',
      position: 'Senior React Developer',
      jobDescription: 'Looking for an experienced React developer to lead our frontend team'
    };

    const initialCoverLetterData = {
      applicantInfo: {
        name: 'Jane Doe',
        email: 'jane.doe@email.com',
        phone: '555-0123'
      },
      jobInfo,
      content: {
        opening: 'Dear Hiring Manager,',
        body: 'I am excited to apply for the Senior React Developer position at Innovative Tech Co. With over 5 years of frontend development experience and proven leadership in React projects, I am confident I would be a valuable addition to your team.',
        closing: 'Thank you for your consideration. I look forward to discussing how my experience can contribute to your team\'s success.'
      },
      relevantExperience: [
        'Built responsive web applications serving 50K+ users',
        'Led migration to React resulting in 30% performance improvement',
        'Mentored team of 3 junior developers'
      ],
      keySkills: ['React', 'TypeScript', 'Vue.js', 'Node.js', 'CSS/Sass']
    };

    mockLLMClient().chat.completions.create
      .mockResolvedValueOnce({
        choices: [{
          message: {
            content: JSON.stringify(initialCoverLetterData)
          }
        }]
      });

    coverLetterArtifact = await coverLetterAgent.generateArtifact(
      `Create a cover letter for ${jobInfo.position} at ${jobInfo.company}`
    );

    // Step 4: Subscribe cover letter to resume changes
    coverLetterArtifact.subscribeTo(resumeArtifact, {
      transformer: resumeToCoverLetterTransformer,
      transformerParams: { jobInfo },
      autoUpdate: true
    });

    expect(coverLetterArtifact.getSubscriptions()).toHaveLength(1);
    expect(coverLetterArtifact.data.applicantInfo.name).toBe('Jane Doe');
    expect(coverLetterArtifact.data.keySkills).toContain('React');
  });

  it('should automatically update cover letter when resume changes', async () => {
    // Set up initial artifacts with subscription (reusing setup from previous test)
    const resumeAgent = artifactor.createAgent(resumeTemplate);
    const coverLetterAgent = artifactor.createAgent(coverLetterTemplate);

    // Create initial resume
    const initialResumeData = {
      personalInfo: {
        name: 'John Smith',
        email: 'john@email.com',
        phone: '555-9999'
      },
      experience: [
        {
          company: 'StartupCo',
          position: 'Frontend Developer',
          achievements: ['Built basic React components']
        }
      ],
      skills: ['React', 'JavaScript']
    };

    mockLLMClient().chat.completions.create
      .mockResolvedValueOnce({
        choices: [{
          message: {
            content: JSON.stringify(initialResumeData)
          }
        }]
      });

    resumeArtifact = await resumeAgent.generateArtifact('Create basic resume');

    // Create cover letter with subscription
    const jobInfo = {
      company: 'BigTech Corp',
      position: 'Senior Developer',
      jobDescription: 'Lead frontend development'
    };

    const initialCoverLetterData = {
      applicantInfo: {
        name: 'John Smith',
        email: 'john@email.com',
        phone: '555-9999'
      },
      jobInfo,
      content: {
        opening: 'Dear Hiring Team,',
        body: 'I am applying for the Senior Developer role at BigTech Corp.',
        closing: 'Best regards, John Smith'
      },
      relevantExperience: ['Built basic React components'],
      keySkills: ['React', 'JavaScript']
    };

    mockLLMClient().chat.completions.create
      .mockResolvedValueOnce({
        choices: [{
          message: {
            content: JSON.stringify(initialCoverLetterData)
          }
        }]
      });

    coverLetterArtifact = await coverLetterAgent.generateArtifact(
      `Cover letter for ${jobInfo.position} at ${jobInfo.company}`
    );

    // Subscribe cover letter to resume
    const transformer = (resumeData: any, jobInfo: any) => ({
      applicantInfo: resumeData.personalInfo,
      jobInfo,
      relevantExperience: resumeData.experience.flatMap((exp: any) => exp.achievements),
      keySkills: resumeData.skills
    });

    coverLetterArtifact.subscribeTo(resumeArtifact, {
      transformer,
      transformerParams: { jobInfo }
    });

    // Step 1: Update resume with new experience
    const updatedResumeData = {
      ...initialResumeData,
      experience: [
        ...initialResumeData.experience,
        {
          company: 'TechGiant',
          position: 'Senior React Developer',
          achievements: [
            'Architected scalable React applications',
            'Led team of 5 developers',
            'Improved performance by 50%'
          ]
        }
      ],
      skills: [...initialResumeData.skills, 'TypeScript', 'Node.js', 'AWS']
    };

    mockLLMClient().chat.completions.create
      .mockResolvedValueOnce({
        choices: [{
          message: {
            content: JSON.stringify(updatedResumeData)
          }
        }]
      });

    // Step 2: Mock the automatic cover letter update triggered by resume change
    const updatedCoverLetterData = {
      ...initialCoverLetterData,
      content: {
        opening: 'Dear BigTech Corp Hiring Team,',
        body: 'I am thrilled to apply for the Senior Developer position. With my recent experience architecting scalable React applications and leading development teams, I bring exactly the expertise you\'re seeking.',
        closing: 'I look forward to contributing to BigTech Corp\'s innovative projects. Best regards, John Smith'
      },
      relevantExperience: [
        'Built basic React components',
        'Architected scalable React applications',
        'Led team of 5 developers',
        'Improved performance by 50%'
      ],
      keySkills: ['React', 'JavaScript', 'TypeScript', 'Node.js', 'AWS']
    };

    mockLLMClient().chat.completions.create
      .mockResolvedValueOnce({
        choices: [{
          message: {
            content: JSON.stringify(updatedCoverLetterData)
          }
        }]
      });

    // Update resume - this should trigger cover letter update
    await resumeArtifact.improve('Add my new senior role at TechGiant');

    // Verify cover letter was automatically updated
    expect(coverLetterArtifact.data.relevantExperience).toContain('Architected scalable React applications');
    expect(coverLetterArtifact.data.keySkills).toContain('TypeScript');
    expect(coverLetterArtifact.data.content.body).toContain('architecting scalable React applications');
    
    // Verify version history shows the update
    expect(coverLetterArtifact.getVersionHistory()).toHaveLength(2);
    expect(resumeArtifact.getVersionHistory()).toHaveLength(2);
  });

  it('should handle multiple subscriptions and dependency chains', async () => {
    // Create three templates: Resume → Cover Letter → Interview Prep
    const interviewPrepTemplate = new Template({
      name: 'interview-prep',
      schema: {
        type: 'object',
        properties: {
          candidateProfile: {
            type: 'object',
            properties: {
              name: { type: 'string' },
              targetRole: { type: 'string' }
            }
          },
          keyTalkingPoints: { type: 'array', items: { type: 'string' } },
          questionsToAsk: { type: 'array', items: { type: 'string' } },
          weaknessStrategy: { type: 'string' }
        },
        required: ['candidateProfile', 'keyTalkingPoints']
      },
      aiInstructions: 'Create interview preparation materials based on resume and cover letter.'
    });

    // Set up resume and cover letter (simplified)
    const resumeAgent = artifactor.createAgent(resumeTemplate);
    const coverLetterAgent = artifactor.createAgent(coverLetterTemplate);
    const interviewAgent = artifactor.createAgent(interviewPrepTemplate);

    // Create resume
    mockLLMClient().chat.completions.create
      .mockResolvedValueOnce({
        choices: [{
          message: {
            content: JSON.stringify({
              personalInfo: { name: 'Alex Chen', email: 'alex@email.com' },
              experience: [{ company: 'TechCorp', position: 'Developer', achievements: ['Built APIs'] }],
              skills: ['Python', 'Django']
            })
          }
        }]
      });

    resumeArtifact = await resumeAgent.generateArtifact('Create resume');

    // Create cover letter subscribed to resume
    mockLLMClient().chat.completions.create
      .mockResolvedValueOnce({
        choices: [{
          message: {
            content: JSON.stringify({
              applicantInfo: { name: 'Alex Chen', email: 'alex@email.com' },
              jobInfo: { company: 'NewTech', position: 'Senior Developer' },
              content: { opening: 'Dear Team,', body: 'I am interested...', closing: 'Best regards' },
              keySkills: ['Python', 'Django']
            })
          }
        }]
      });

    coverLetterArtifact = await coverLetterAgent.generateArtifact('Create cover letter for NewTech');

    // Create interview prep subscribed to both resume and cover letter
    mockLLMClient().chat.completions.create
      .mockResolvedValueOnce({
        choices: [{
          message: {
            content: JSON.stringify({
              candidateProfile: {
                name: 'Alex Chen',
                targetRole: 'Senior Developer at NewTech'
              },
              keyTalkingPoints: [
                'Experience building APIs at TechCorp',
                'Proficiency in Python and Django',
                'Interest in NewTech\'s mission'
              ],
              questionsToAsk: [
                'What are the biggest technical challenges for this role?',
                'How does the team approach code reviews?'
              ],
              weaknessStrategy: 'Discuss continuous learning and how I address knowledge gaps'
            })
          }
        }]
      });

    const interviewArtifact = await interviewAgent.generateArtifact('Create interview prep');

    // Set up subscription chain
    coverLetterArtifact.subscribeTo(resumeArtifact, {
      transformer: (resumeData: any) => ({
        applicantInfo: resumeData.personalInfo,
        keySkills: resumeData.skills
      })
    });

    interviewArtifact.subscribeTo(resumeArtifact, {
      transformer: (resumeData: any) => ({
        candidateProfile: { name: resumeData.personalInfo.name },
        keyTalkingPoints: resumeData.experience.flatMap((exp: any) => exp.achievements)
      })
    });

    interviewArtifact.subscribeTo(coverLetterArtifact, {
      transformer: (coverLetterData: any) => ({
        candidateProfile: {
          targetRole: `${coverLetterData.jobInfo.position} at ${coverLetterData.jobInfo.company}`
        }
      })
    });

    // Verify subscription chains
    expect(coverLetterArtifact.getSubscriptions()).toHaveLength(1);
    expect(interviewArtifact.getSubscriptions()).toHaveLength(2);
    expect(resumeArtifact.getSubscribers()).toHaveLength(2); // Both cover letter and interview prep
  });

  it('should handle subscription errors gracefully', async () => {
    const resumeAgent = artifactor.createAgent(resumeTemplate);
    const coverLetterAgent = artifactor.createAgent(coverLetterTemplate);

    // Create resume
    mockLLMClient().chat.completions.create
      .mockResolvedValueOnce({
        choices: [{
          message: {
            content: JSON.stringify({
              personalInfo: { name: 'Test User', email: 'test@email.com' },
              experience: [],
              skills: []
            })
          }
        }]
      });

    resumeArtifact = await resumeAgent.generateArtifact('Create basic resume');

    // Create cover letter
    mockLLMClient().chat.completions.create
      .mockResolvedValueOnce({
        choices: [{
          message: {
            content: JSON.stringify({
              applicantInfo: { name: 'Test User' },
              jobInfo: { company: 'TestCorp', position: 'Developer' },
              content: { opening: 'Hi', body: 'Test', closing: 'Bye' }
            })
          }
        }]
      });

    coverLetterArtifact = await coverLetterAgent.generateArtifact('Create cover letter');

    // Set up subscription with faulty transformer
    const faultyTransformer = () => {
      throw new Error('Transformer failed');
    };

    // Subscription should be created but marked as having an error
    coverLetterArtifact.subscribeTo(resumeArtifact, {
      transformer: faultyTransformer
    });

    // Mock LLM error response
    mockLLMClient().chat.completions.create
      .mockRejectedValueOnce(new Error('LLM service unavailable'));

    // Update should fail gracefully without breaking the subscription
    await expect(
      resumeArtifact.improve('Add new skill')
    ).rejects.toThrow('LLM service unavailable');

    // Subscription should still exist but may be marked as failed
    expect(coverLetterArtifact.getSubscriptions()).toHaveLength(1);
  });

  it('should support conditional subscriptions and filters', async () => {
    const resumeAgent = artifactor.createAgent(resumeTemplate);
    const coverLetterAgent = artifactor.createAgent(coverLetterTemplate);

    // Create resume with multiple experiences
    const resumeData = {
      personalInfo: { name: 'Sarah Wilson', email: 'sarah@email.com' },
      experience: [
        {
          company: 'Frontend Inc',
          position: 'React Developer',
          achievements: ['Built React dashboards']
        },
        {
          company: 'Backend Corp',
          position: 'Python Developer',
          achievements: ['Created REST APIs']
        },
        {
          company: 'FullStack LLC',
          position: 'Full Stack Developer',
          achievements: ['End-to-end development']
        }
      ],
      skills: ['React', 'Python', 'JavaScript', 'Django']
    };

    mockLLMClient().chat.completions.create
      .mockResolvedValueOnce({
        choices: [{
          message: {
            content: JSON.stringify(resumeData)
          }
        }]
      });

    resumeArtifact = await resumeAgent.generateArtifact('Create full resume');

    // Create cover letter for frontend role with conditional transformer
    mockLLMClient().chat.completions.create
      .mockResolvedValueOnce({
        choices: [{
          message: {
            content: JSON.stringify({
              applicantInfo: { name: 'Sarah Wilson', email: 'sarah@email.com' },
              jobInfo: { company: 'ReactCorp', position: 'Senior React Developer' },
              content: { opening: 'Dear Team,', body: 'React experience...', closing: 'Thanks' },
              relevantExperience: ['Built React dashboards'],
              keySkills: ['React', 'JavaScript']
            })
          }
        }]
      });

    coverLetterArtifact = await coverLetterAgent.generateArtifact('Cover letter for React role');

    // Subscription with filter for frontend-relevant experience only
    const frontendFilter = (resumeData: any) => {
      const frontendExperience = resumeData.experience.filter(
        (exp: any) => exp.position.toLowerCase().includes('react') || 
                     exp.position.toLowerCase().includes('frontend')
      );
      const frontendSkills = resumeData.skills.filter(
        (skill: string) => ['React', 'JavaScript', 'CSS', 'HTML'].includes(skill)
      );
      
      return {
        relevantExperience: frontendExperience.flatMap((exp: any) => exp.achievements),
        keySkills: frontendSkills
      };
    };

    coverLetterArtifact.subscribeTo(resumeArtifact, {
      transformer: frontendFilter,
      condition: (resumeData: any) => 
        resumeData.experience.some((exp: any) => 
          exp.position.toLowerCase().includes('react') || 
          exp.position.toLowerCase().includes('frontend')
        )
    });

    expect(coverLetterArtifact.data.relevantExperience).toEqual(['Built React dashboards']);
    expect(coverLetterArtifact.data.keySkills).toEqual(['React', 'JavaScript']);
  });
});