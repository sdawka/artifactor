/**
 * T012: Template Validation Integration Test
 * 
 * Tests comprehensive schema validation functionality:
 * - Schema validation with nested objects and arrays
 * - Custom validation functions
 * - Error handling for malformed templates
 * - Runtime validation of artifact data
 * - Schema evolution and versioning
 */

import { Artifactor } from '../../src/core/Artifactor';
import { Template } from '../../src/core/Template';
import { Agent } from '../../src/core/Agent';
import { ArtifactInstance } from '../../src/core/ArtifactInstance';
import { SchemaValidator } from '../../src/schema/SchemaValidator';

describe('T012: Template Validation Integration', () => {
  let mockLLMClient: jest.Mock;
  let artifactor: Artifactor;
  let schemaValidator: SchemaValidator;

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

    schemaValidator = new SchemaValidator();
  });

  it('should validate complex nested schema structures', async () => {
    // Complex resume schema with deep nesting and arrays
    const complexResumeSchema = {
      type: 'object',
      properties: {
        personalInfo: {
          type: 'object',
          properties: {
            name: { 
              type: 'string',
              minLength: 2,
              maxLength: 100
            },
            contact: {
              type: 'object',
              properties: {
                email: {
                  type: 'string',
                  format: 'email'
                },
                phone: {
                  type: 'string',
                  pattern: '^\\+?[1-9]\\d{1,14}$'
                },
                address: {
                  type: 'object',
                  properties: {
                    street: { type: 'string' },
                    city: { type: 'string' },
                    state: { type: 'string', minLength: 2, maxLength: 2 },
                    zipCode: { type: 'string', pattern: '^\\d{5}(-\\d{4})?$' },
                    country: { type: 'string', default: 'US' }
                  },
                  required: ['street', 'city', 'state', 'zipCode']
                }
              },
              required: ['email']
            }
          },
          required: ['name', 'contact']
        },
        experience: {
          type: 'array',
          minItems: 1,
          items: {
            type: 'object',
            properties: {
              company: { type: 'string', minLength: 1 },
              position: { type: 'string', minLength: 1 },
              department: { type: 'string' },
              startDate: {
                type: 'string',
                format: 'date'
              },
              endDate: {
                oneOf: [
                  { type: 'string', format: 'date' },
                  { type: 'string', enum: ['Present', 'Current'] }
                ]
              },
              responsibilities: {
                type: 'array',
                items: { type: 'string', minLength: 10 },
                minItems: 2
              },
              achievements: {
                type: 'array',
                items: {
                  type: 'object',
                  properties: {
                    description: { type: 'string', minLength: 20 },
                    metrics: {
                      type: 'object',
                      properties: {
                        value: { type: 'number' },
                        unit: { type: 'string' },
                        change: { type: 'number' }
                      }
                    }
                  },
                  required: ['description']
                }
              },
              technologies: {
                type: 'array',
                items: { type: 'string' },
                uniqueItems: true
              }
            },
            required: ['company', 'position', 'startDate', 'responsibilities']
          }
        },
        skills: {
          type: 'object',
          properties: {
            technical: {
              type: 'array',
              items: {
                type: 'object',
                properties: {
                  name: { type: 'string' },
                  level: { 
                    type: 'string', 
                    enum: ['Beginner', 'Intermediate', 'Advanced', 'Expert'] 
                  },
                  yearsOfExperience: { type: 'number', minimum: 0, maximum: 50 },
                  category: {
                    type: 'string',
                    enum: ['Programming Languages', 'Frameworks', 'Databases', 'Tools', 'Cloud', 'Other']
                  }
                },
                required: ['name', 'level', 'category']
              }
            },
            soft: {
              type: 'array',
              items: { type: 'string' }
            }
          }
        }
      },
      required: ['personalInfo', 'experience']
    };

    const template = new Template({
      name: 'complex-resume',
      schema: complexResumeSchema,
      aiInstructions: 'Create a comprehensive resume with all required fields.'
    });

    const agent = artifactor.createAgent(template);

    // Valid complex data
    const validComplexData = {
      personalInfo: {
        name: 'John Smith',
        contact: {
          email: 'john.smith@email.com',
          phone: '+1-555-123-4567',
          address: {
            street: '123 Main St',
            city: 'San Francisco',
            state: 'CA',
            zipCode: '94102',
            country: 'US'
          }
        }
      },
      experience: [
        {
          company: 'TechCorp Inc',
          position: 'Senior Software Engineer',
          department: 'Platform Engineering',
          startDate: '2020-01-15',
          endDate: 'Present',
          responsibilities: [
            'Led development of microservices architecture serving 1M+ users daily',
            'Mentored junior developers and conducted technical interviews'
          ],
          achievements: [
            {
              description: 'Reduced system latency by 40% through caching optimization',
              metrics: {
                value: 40,
                unit: 'percent',
                change: -40
              }
            },
            {
              description: 'Successfully migrated legacy system to cloud infrastructure'
            }
          ],
          technologies: ['React', 'Node.js', 'PostgreSQL', 'Redis', 'AWS']
        }
      ],
      skills: {
        technical: [
          {
            name: 'JavaScript',
            level: 'Expert',
            yearsOfExperience: 8,
            category: 'Programming Languages'
          },
          {
            name: 'React',
            level: 'Advanced',
            yearsOfExperience: 5,
            category: 'Frameworks'
          }
        ],
        soft: ['Leadership', 'Communication', 'Problem Solving']
      }
    };

    mockLLMClient().chat.completions.create
      .mockResolvedValueOnce({
        choices: [{
          message: {
            content: JSON.stringify(validComplexData)
          }
        }]
      });

    const artifact = await agent.generateArtifact('Create a comprehensive resume');

    expect(artifact).toBeInstanceOf(ArtifactInstance);
    expect(artifact.data).toEqual(validComplexData);
    expect(artifact.data.personalInfo.contact.address.zipCode).toBe('94102');
    expect(artifact.data.experience[0].achievements).toHaveLength(2);
    expect(artifact.data.skills.technical[0].level).toBe('Expert');
  });

  it('should reject invalid data that violates schema constraints', async () => {
    const strictSchema = {
      type: 'object',
      properties: {
        personalInfo: {
          type: 'object',
          properties: {
            name: { type: 'string', minLength: 2 },
            email: { type: 'string', format: 'email' }
          },
          required: ['name', 'email']
        },
        experience: {
          type: 'array',
          minItems: 1,
          items: {
            type: 'object',
            properties: {
              company: { type: 'string', minLength: 1 },
              startDate: { type: 'string', format: 'date' }
            },
            required: ['company', 'startDate']
          }
        }
      },
      required: ['personalInfo', 'experience']
    };

    const template = new Template({
      name: 'strict-resume',
      schema: strictSchema,
      aiInstructions: 'Create a resume following strict validation rules.'
    });

    const agent = artifactor.createAgent(template);

    // Test various invalid data scenarios
    const invalidDataCases = [
      {
        name: 'missing required field',
        data: {
          personalInfo: {
            name: 'John'
            // Missing required email
          },
          experience: [{
            company: 'TechCorp',
            startDate: '2020-01-01'
          }]
        },
        expectedError: /required.*email/i
      },
      {
        name: 'invalid email format',
        data: {
          personalInfo: {
            name: 'John Smith',
            email: 'not-an-email'
          },
          experience: [{
            company: 'TechCorp',
            startDate: '2020-01-01'
          }]
        },
        expectedError: /format.*email/i
      },
      {
        name: 'string too short',
        data: {
          personalInfo: {
            name: 'J', // Too short (minLength: 2)
            email: 'john@email.com'
          },
          experience: [{
            company: 'TechCorp',
            startDate: '2020-01-01'
          }]
        },
        expectedError: /minLength/i
      },
      {
        name: 'invalid date format',
        data: {
          personalInfo: {
            name: 'John Smith',
            email: 'john@email.com'
          },
          experience: [{
            company: 'TechCorp',
            startDate: 'not-a-date'
          }]
        },
        expectedError: /format.*date/i
      },
      {
        name: 'empty array when minimum required',
        data: {
          personalInfo: {
            name: 'John Smith',
            email: 'john@email.com'
          },
          experience: [] // Empty array, but minItems: 1
        },
        expectedError: /minItems/i
      }
    ];

    for (const testCase of invalidDataCases) {
      mockLLMClient().chat.completions.create
        .mockResolvedValueOnce({
          choices: [{
            message: {
              content: JSON.stringify(testCase.data)
            }
          }]
        });

      await expect(
        agent.generateArtifact(`Test case: ${testCase.name}`)
      ).rejects.toThrow(testCase.expectedError);
    }
  });

  it('should support custom validation functions', async () => {
    // Custom validator function for business logic
    const customBusinessRuleValidator = (data: any): { isValid: boolean; errors: string[] } => {
      const errors: string[] = [];

      // Business rule: Senior positions require at least 5 years experience
      if (data.experience) {
        for (const exp of data.experience) {
          if (exp.position && exp.position.toLowerCase().includes('senior')) {
            const startDate = new Date(exp.startDate);
            const endDate = exp.endDate === 'Present' ? new Date() : new Date(exp.endDate);
            const yearsExperience = (endDate.getTime() - startDate.getTime()) / (1000 * 60 * 60 * 24 * 365);
            
            if (yearsExperience < 5) {
              errors.push(`Senior position at ${exp.company} requires at least 5 years experience, but only ${yearsExperience.toFixed(1)} years found`);
            }
          }
        }
      }

      // Business rule: Contact info must be consistent
      if (data.personalInfo && data.personalInfo.contact) {
        const { email, phone } = data.personalInfo.contact;
        if (email && email.includes('+') && (!phone || !phone.includes('+'))) {
          errors.push('If email contains international format, phone should also be international');
        }
      }

      return {
        isValid: errors.length === 0,
        errors
      };
    };

    const templateWithCustomValidation = new Template({
      name: 'business-validated-resume',
      schema: {
        type: 'object',
        properties: {
          personalInfo: {
            type: 'object',
            properties: {
              name: { type: 'string' },
              contact: {
                type: 'object',
                properties: {
                  email: { type: 'string' },
                  phone: { type: 'string' }
                }
              }
            }
          },
          experience: {
            type: 'array',
            items: {
              type: 'object',
              properties: {
                company: { type: 'string' },
                position: { type: 'string' },
                startDate: { type: 'string' },
                endDate: { type: 'string' }
              }
            }
          }
        },
        required: ['personalInfo', 'experience']
      },
      aiInstructions: 'Create resume following business rules.',
      customValidators: [customBusinessRuleValidator]
    });

    const agent = artifactor.createAgent(templateWithCustomValidation);

    // Test data that violates business rules
    const invalidBusinessData = {
      personalInfo: {
        name: 'Jane Doe',
        contact: {
          email: 'jane+intl@email.com',
          phone: '5551234567' // No + prefix despite international email
        }
      },
      experience: [
        {
          company: 'StartupCo',
          position: 'Senior Developer',
          startDate: '2023-01-01',
          endDate: 'Present' // Only 1-2 years, but claims senior role
        }
      ]
    };

    mockLLMClient().chat.completions.create
      .mockResolvedValueOnce({
        choices: [{
          message: {
            content: JSON.stringify(invalidBusinessData)
          }
        }]
      });

    await expect(
      agent.generateArtifact('Create senior resume')
    ).rejects.toThrow(/Senior position.*requires at least 5 years/);

    // Test data that passes business rules
    const validBusinessData = {
      personalInfo: {
        name: 'John Expert',
        contact: {
          email: 'john@email.com',
          phone: '555-123-4567'
        }
      },
      experience: [
        {
          company: 'TechCorp',
          position: 'Senior Software Engineer',
          startDate: '2018-01-01',
          endDate: 'Present' // 6+ years experience
        }
      ]
    };

    mockLLMClient().chat.completions.create
      .mockResolvedValueOnce({
        choices: [{
          message: {
            content: JSON.stringify(validBusinessData)
          }
        }]
      });

    const validArtifact = await agent.generateArtifact('Create valid senior resume');
    expect(validArtifact.data).toEqual(validBusinessData);
  });

  it('should handle schema evolution and versioning', async () => {
    // Original schema v1
    const schemaV1 = {
      version: '1.0.0',
      type: 'object',
      properties: {
        personalInfo: {
          type: 'object',
          properties: {
            name: { type: 'string' },
            email: { type: 'string' }
          },
          required: ['name', 'email']
        },
        skills: {
          type: 'array',
          items: { type: 'string' }
        }
      },
      required: ['personalInfo']
    };

    // Updated schema v2 with new fields and backward compatibility
    const schemaV2 = {
      version: '2.0.0',
      type: 'object',
      properties: {
        personalInfo: {
          type: 'object',
          properties: {
            name: { type: 'string' },
            email: { type: 'string' },
            phone: { type: 'string' }, // New optional field
            linkedin: { type: 'string' } // New optional field
          },
          required: ['name', 'email']
        },
        skills: {
          type: 'object', // Changed from array to object
          properties: {
            technical: { type: 'array', items: { type: 'string' } },
            soft: { type: 'array', items: { type: 'string' } }
          },
          // Migration rule: if old format (array), convert to new format
          oneOf: [
            {
              type: 'array',
              items: { type: 'string' }
            },
            {
              type: 'object',
              properties: {
                technical: { type: 'array', items: { type: 'string' } },
                soft: { type: 'array', items: { type: 'string' } }
              }
            }
          ]
        },
        certifications: { // Completely new section
          type: 'array',
          items: {
            type: 'object',
            properties: {
              name: { type: 'string' },
              issuer: { type: 'string' },
              date: { type: 'string' }
            },
            required: ['name', 'issuer']
          }
        }
      },
      required: ['personalInfo']
    };

    const templateV1 = new Template({
      name: 'resume-v1',
      schema: schemaV1,
      aiInstructions: 'Create resume using v1 schema.'
    });

    const templateV2 = new Template({
      name: 'resume-v2',
      schema: schemaV2,
      aiInstructions: 'Create resume using v2 schema.',
      migrationRules: {
        '1.0.0': {
          // Rule to migrate from v1 to v2
          transform: (oldData: any) => {
            const newData = { ...oldData };
            
            // Migrate skills from array to object format
            if (Array.isArray(oldData.skills)) {
              newData.skills = {
                technical: oldData.skills,
                soft: []
              };
            }
            
            return newData;
          }
        }
      }
    });

    // Test v1 data
    const dataV1 = {
      personalInfo: {
        name: 'Alice Johnson',
        email: 'alice@email.com'
      },
      skills: ['JavaScript', 'React', 'Node.js']
    };

    mockLLMClient().chat.completions.create
      .mockResolvedValueOnce({
        choices: [{
          message: {
            content: JSON.stringify(dataV1)
          }
        }]
      });

    const agentV1 = artifactor.createAgent(templateV1);
    const artifactV1 = await agentV1.generateArtifact('Create v1 resume');

    expect(artifactV1.data).toEqual(dataV1);
    expect(Array.isArray(artifactV1.data.skills)).toBe(true);

    // Test v2 data with new fields
    const dataV2 = {
      personalInfo: {
        name: 'Bob Wilson',
        email: 'bob@email.com',
        phone: '555-987-6543',
        linkedin: 'linkedin.com/in/bobwilson'
      },
      skills: {
        technical: ['Python', 'Django', 'PostgreSQL'],
        soft: ['Leadership', 'Communication']
      },
      certifications: [
        {
          name: 'AWS Solutions Architect',
          issuer: 'Amazon',
          date: '2023-06-15'
        }
      ]
    };

    mockLLMClient().chat.completions.create
      .mockResolvedValueOnce({
        choices: [{
          message: {
            content: JSON.stringify(dataV2)
          }
        }]
      });

    const agentV2 = artifactor.createAgent(templateV2);
    const artifactV2 = await agentV2.generateArtifact('Create v2 resume');

    expect(artifactV2.data).toEqual(dataV2);
    expect(artifactV2.data.personalInfo.phone).toBe('555-987-6543');
    expect(artifactV2.data.skills.technical).toContain('Python');
    expect(artifactV2.data.certifications).toHaveLength(1);

    // Test migration from v1 to v2
    const migratedData = templateV2.migrationRules?.['1.0.0']?.transform(dataV1);
    expect(migratedData.skills).toEqual({
      technical: ['JavaScript', 'React', 'Node.js'],
      soft: []
    });
  });

  it('should provide detailed validation error messages', async () => {
    const detailedSchema = {
      type: 'object',
      properties: {
        personalInfo: {
          type: 'object',
          properties: {
            name: { type: 'string', minLength: 2, maxLength: 50 },
            age: { type: 'integer', minimum: 16, maximum: 100 },
            email: { type: 'string', format: 'email' }
          },
          required: ['name', 'email']
        },
        experience: {
          type: 'array',
          minItems: 1,
          maxItems: 10,
          items: {
            type: 'object',
            properties: {
              yearsOfExperience: { type: 'number', minimum: 0, maximum: 50 }
            }
          }
        }
      },
      required: ['personalInfo', 'experience']
    };

    const template = new Template({
      name: 'detailed-validation',
      schema: detailedSchema,
      aiInstructions: 'Create resume with detailed validation.'
    });

    const agent = artifactor.createAgent(template);

    // Test multiple validation errors
    const invalidData = {
      personalInfo: {
        name: 'J', // Too short
        age: 150, // Too high
        email: 'invalid-email' // Wrong format
      },
      experience: [
        {
          yearsOfExperience: -5 // Negative number
        },
        {
          yearsOfExperience: 100 // Too high
        }
      ]
    };

    mockLLMClient().chat.completions.create
      .mockResolvedValueOnce({
        choices: [{
          message: {
            content: JSON.stringify(invalidData)
          }
        }]
      });

    let validationError: Error | undefined;
    try {
      await agent.generateArtifact('Create invalid resume');
    } catch (error) {
      validationError = error as Error;
    }

    expect(validationError).toBeDefined();
    expect(validationError?.message).toContain('validation');
    
    // Should contain details about all validation failures
    const errorMessage = validationError?.message || '';
    expect(errorMessage).toMatch(/personalInfo\.name.*minLength/);
    expect(errorMessage).toMatch(/personalInfo\.age.*maximum/);
    expect(errorMessage).toMatch(/personalInfo\.email.*format/);
    expect(errorMessage).toMatch(/experience\[0\]\.yearsOfExperience.*minimum/);
    expect(errorMessage).toMatch(/experience\[1\]\.yearsOfExperience.*maximum/);
  });

  it('should validate and handle conditional schemas', async () => {
    // Schema with conditional requirements based on employment status
    const conditionalSchema = {
      type: 'object',
      properties: {
        personalInfo: {
          type: 'object',
          properties: {
            name: { type: 'string' },
            employmentStatus: { 
              type: 'string', 
              enum: ['employed', 'unemployed', 'student', 'freelance'] 
            }
          },
          required: ['name', 'employmentStatus']
        },
        currentPosition: {
          type: 'object',
          properties: {
            company: { type: 'string' },
            title: { type: 'string' },
            salary: { type: 'number' }
          }
        },
        education: {
          type: 'object',
          properties: {
            currentSchool: { type: 'string' },
            expectedGraduation: { type: 'string' }
          }
        }
      },
      required: ['personalInfo'],
      // Conditional requirements based on employment status
      if: {
        properties: {
          personalInfo: {
            properties: {
              employmentStatus: { const: 'employed' }
            }
          }
        }
      },
      then: {
        required: ['currentPosition'],
        properties: {
          currentPosition: {
            required: ['company', 'title']
          }
        }
      },
      else: {
        if: {
          properties: {
            personalInfo: {
              properties: {
                employmentStatus: { const: 'student' }
              }
            }
          }
        },
        then: {
          required: ['education'],
          properties: {
            education: {
              required: ['currentSchool']
            }
          }
        }
      }
    };

    const template = new Template({
      name: 'conditional-resume',
      schema: conditionalSchema,
      aiInstructions: 'Create resume with conditional requirements.'
    });

    const agent = artifactor.createAgent(template);

    // Test employed person - should require currentPosition
    const employedData = {
      personalInfo: {
        name: 'John Worker',
        employmentStatus: 'employed'
      },
      currentPosition: {
        company: 'TechCorp',
        title: 'Developer',
        salary: 75000
      }
    };

    mockLLMClient().chat.completions.create
      .mockResolvedValueOnce({
        choices: [{
          message: {
            content: JSON.stringify(employedData)
          }
        }]
      });

    const employedArtifact = await agent.generateArtifact('Create employed person resume');
    expect(employedArtifact.data).toEqual(employedData);

    // Test student - should require education
    const studentData = {
      personalInfo: {
        name: 'Jane Student',
        employmentStatus: 'student'
      },
      education: {
        currentSchool: 'University of Technology',
        expectedGraduation: '2025-05-15'
      }
    };

    mockLLMClient().chat.completions.create
      .mockResolvedValueOnce({
        choices: [{
          message: {
            content: JSON.stringify(studentData)
          }
        }]
      });

    const studentArtifact = await agent.generateArtifact('Create student resume');
    expect(studentArtifact.data).toEqual(studentData);

    // Test employed person without required currentPosition - should fail
    const invalidEmployedData = {
      personalInfo: {
        name: 'Bob Employed',
        employmentStatus: 'employed'
      }
      // Missing required currentPosition
    };

    mockLLMClient().chat.completions.create
      .mockResolvedValueOnce({
        choices: [{
          message: {
            content: JSON.stringify(invalidEmployedData)
          }
        }]
      });

    await expect(
      agent.generateArtifact('Create invalid employed resume')
    ).rejects.toThrow(/required.*currentPosition|currentPosition.*required/);
  });
});