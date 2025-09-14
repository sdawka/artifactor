/**
 * T009: Complete Resume Generation Workflow Integration Test
 * 
 * Tests the full end-to-end resume generation process including:
 * - Template initialization with schema and AI instructions
 * - Agent creation and conversation management
 * - AI question generation and iterative improvement
 * - Quality scoring and completion assessment
 * - Version history tracking
 */

import { Artifactor } from '../../src/core/Artifactor';
import { Template } from '../../src/core/Template';
import { Agent } from '../../src/core/Agent';
import { ArtifactInstance } from '../../src/core/ArtifactInstance';

describe('T009: Resume Generation Workflow', () => {
  let mockLLMClient: jest.Mock;
  let artifactor: Artifactor;
  let resumeTemplate: Template;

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

    // Resume template schema based on quickstart scenario
    const resumeSchema = {
      type: 'object',
      properties: {
        personalInfo: {
          type: 'object',
          properties: {
            name: { type: 'string' },
            email: { type: 'string' },
            phone: { type: 'string' },
            location: { type: 'string' }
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
              startDate: { type: 'string' },
              endDate: { type: 'string' },
              responsibilities: {
                type: 'array',
                items: { type: 'string' }
              }
            },
            required: ['company', 'position', 'startDate']
          }
        },
        skills: {
          type: 'array',
          items: { type: 'string' }
        },
        education: {
          type: 'array',
          items: {
            type: 'object',
            properties: {
              institution: { type: 'string' },
              degree: { type: 'string' },
              graduationDate: { type: 'string' }
            },
            required: ['institution', 'degree']
          }
        }
      },
      required: ['personalInfo', 'experience']
    };

    resumeTemplate = new Template({
      name: 'professional-resume',
      schema: resumeSchema,
      aiInstructions: `
        You are an expert resume writer. Create a professional resume based on user input.
        Ask clarifying questions to gather complete information.
        Focus on quantifiable achievements and relevant experience.
        Ensure the resume is ATS-friendly and tailored to the user's target role.
      `,
      qualityChecks: [
        'Has complete personal information',
        'Contains quantified achievements',
        'Uses action verbs effectively',
        'Properly formatted for ATS systems',
        'Tailored to target position'
      ]
    });
  });

  it('should complete full resume generation workflow from conversation', async () => {
    // Step 1: Create agent from template
    const agent = artifactor.createAgent(resumeTemplate);
    expect(agent).toBeInstanceOf(Agent);
    
    // Step 2: Start conversation - agent should ask initial questions
    mockLLMClient().chat.completions.create
      .mockResolvedValueOnce({
        choices: [{
          message: {
            content: `I'll help you create a professional resume. To get started, I need some basic information:

1. What's your full name and contact information (email, phone, location)?
2. What type of position are you targeting?
3. Can you tell me about your most recent work experience?
4. What are your key technical skills?
5. What's your educational background?`
          }
        }]
      });

    const initialResponse = await agent.ask('I need help creating a professional resume');
    expect(initialResponse).toContain('What\'s your full name');
    expect(initialResponse).toContain('type of position');

    // Step 3: Provide user responses and iterate
    mockLLMClient().chat.completions.create
      .mockResolvedValueOnce({
        choices: [{
          message: {
            content: `Thank you! I have some follow-up questions:

1. How many years of software engineering experience do you have?
2. Can you provide specific achievements or projects with measurable impact?
3. What technologies are you most proficient in?
4. Do you have any leadership or mentoring experience?`
          }
        }]
      });

    const followUpResponse = await agent.ask(`
      My name is John Smith, email john@example.com, phone 555-0123, located in San Francisco, CA.
      I'm targeting senior software engineer positions.
      Currently working at TechCorp as a Software Engineer for 3 years.
      Skills include JavaScript, TypeScript, React, Node.js.
      BS Computer Science from Stanford, graduated 2019.
    `);
    
    expect(followUpResponse).toContain('How many years');
    expect(followUpResponse).toContain('measurable impact');

    // Step 4: Generate initial artifact
    const mockResumeData = {
      personalInfo: {
        name: 'John Smith',
        email: 'john@example.com',
        phone: '555-0123',
        location: 'San Francisco, CA'
      },
      experience: [
        {
          company: 'TechCorp',
          position: 'Software Engineer',
          startDate: '2021-06',
          endDate: 'Present',
          responsibilities: [
            'Developed scalable web applications using React and Node.js',
            'Improved application performance by 40% through optimization',
            'Mentored 2 junior developers and led code reviews'
          ]
        }
      ],
      skills: ['JavaScript', 'TypeScript', 'React', 'Node.js', 'PostgreSQL'],
      education: [
        {
          institution: 'Stanford University',
          degree: 'BS Computer Science',
          graduationDate: '2019-06'
        }
      ]
    };

    mockLLMClient().chat.completions.create
      .mockResolvedValueOnce({
        choices: [{
          message: {
            content: JSON.stringify(mockResumeData)
          }
        }]
      });

    const artifact = await agent.generateArtifact(`
      I have 5 years total experience, led a team project that reduced load times by 40%,
      expert in full-stack JavaScript development, mentored junior developers.
    `);

    expect(artifact).toBeInstanceOf(ArtifactInstance);
    expect(artifact.data).toEqual(mockResumeData);
    expect(artifact.data.personalInfo.name).toBe('John Smith');
    expect(artifact.data.experience).toHaveLength(1);

    // Step 5: Quality assessment
    mockLLMClient().chat.completions.create
      .mockResolvedValueOnce({
        choices: [{
          message: {
            content: JSON.stringify({
              score: 85,
              feedback: {
                'Has complete personal information': { passed: true, note: 'All required fields present' },
                'Contains quantified achievements': { passed: true, note: '40% performance improvement mentioned' },
                'Uses action verbs effectively': { passed: true, note: 'Strong action verbs used' },
                'Properly formatted for ATS systems': { passed: false, note: 'Could use more keywords' },
                'Tailored to target position': { passed: true, note: 'Well aligned with senior engineer role' }
              },
              suggestions: [
                'Add more industry-specific keywords for ATS optimization',
                'Include specific technologies in job descriptions'
              ]
            })
          }
        }]
      });

    const qualityScore = await artifact.assessQuality();
    expect(qualityScore.score).toBe(85);
    expect(qualityScore.feedback['Contains quantified achievements'].passed).toBe(true);
    expect(qualityScore.suggestions).toContain('Add more industry-specific keywords');

    // Step 6: Iterative improvement
    mockLLMClient().chat.completions.create
      .mockResolvedValueOnce({
        choices: [{
          message: {
            content: JSON.stringify({
              ...mockResumeData,
              experience: [
                {
                  ...mockResumeData.experience[0],
                  responsibilities: [
                    'Architected and developed scalable React/Node.js applications serving 100K+ users',
                    'Optimized database queries and caching strategies, improving response times by 40%',
                    'Led cross-functional team of 5 developers, conducted code reviews, and mentored 2 junior engineers',
                    'Implemented CI/CD pipelines using Docker and AWS, reducing deployment time by 60%'
                  ]
                }
              ],
              skills: [...mockResumeData.skills, 'AWS', 'Docker', 'CI/CD', 'Performance Optimization']
            })
          }
        }]
      });

    await artifact.improve('Please add more specific technical keywords and quantify more achievements');
    
    expect(artifact.data.experience[0].responsibilities).toContain('100K+ users');
    expect(artifact.data.skills).toContain('AWS');
    expect(artifact.getVersionHistory()).toHaveLength(2);

    // Step 7: Final quality check
    mockLLMClient().chat.completions.create
      .mockResolvedValueOnce({
        choices: [{
          message: {
            content: JSON.stringify({
              score: 95,
              feedback: {
                'Has complete personal information': { passed: true, note: 'Complete contact information' },
                'Contains quantified achievements': { passed: true, note: 'Multiple quantified results' },
                'Uses action verbs effectively': { passed: true, note: 'Strong action verbs throughout' },
                'Properly formatted for ATS systems': { passed: true, note: 'Rich in relevant keywords' },
                'Tailored to target position': { passed: true, note: 'Excellent fit for senior role' }
              },
              suggestions: []
            })
          }
        }]
      });

    const finalScore = await artifact.assessQuality();
    expect(finalScore.score).toBeGreaterThanOrEqual(90);
    expect(finalScore.suggestions).toHaveLength(0);
    
    // Verify workflow completion
    expect(artifact.isComplete()).toBe(true);
    expect(artifact.getVersionHistory().length).toBeGreaterThan(1);
  });

  it('should handle conversation context and maintain state', async () => {
    const agent = artifactor.createAgent(resumeTemplate);
    
    // First interaction
    mockLLMClient().chat.completions.create
      .mockResolvedValueOnce({
        choices: [{
          message: {
            content: 'I\'ll help you create a resume. What\'s your name and target role?'
          }
        }]
      });

    await agent.ask('Help me with my resume');

    // Second interaction should maintain context
    mockLLMClient().chat.completions.create
      .mockResolvedValueOnce({
        choices: [{
          message: {
            content: 'Great! Now tell me about your work experience at Google.'
          }
        }]
      });

    const response = await agent.ask('I\'m Sarah Johnson, targeting product manager roles');
    expect(response).toContain('Google');
    
    // Verify conversation history is maintained
    const history = agent.getConversationHistory();
    expect(history).toHaveLength(4); // 2 user messages + 2 AI responses
    expect(history[2].content).toBe('I\'m Sarah Johnson, targeting product manager roles');
  });

  it('should validate generated artifacts against template schema', async () => {
    const agent = artifactor.createAgent(resumeTemplate);
    
    // Mock invalid response missing required fields
    mockLLMClient().chat.completions.create
      .mockResolvedValueOnce({
        choices: [{
          message: {
            content: JSON.stringify({
              personalInfo: {
                name: 'Test User'
                // Missing required email field
              },
              // Missing required experience field
              skills: ['JavaScript']
            })
          }
        }]
      });

    await expect(
      agent.generateArtifact('Generate a resume with incomplete data')
    ).rejects.toThrow('Schema validation failed');
  });
});