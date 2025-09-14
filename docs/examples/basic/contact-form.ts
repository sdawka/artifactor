/**
 * Basic Contact Information Form
 * 
 * Demonstrates basic artifact creation and field manipulation
 * with a simple contact information template.
 */

import { Artifactor } from '../../..';

// Mock LLM for demonstration
const mockLLM = {
  chat: {
    completions: {
      create: async (params: any) => ({
        choices: [{ 
          message: { 
            content: JSON.stringify({
              name: "John Doe",
              email: "john.doe@example.com",
              phone: "555-0123",
              company: "Example Corp",
              role: "Software Engineer"
            })
          } 
        }]
      })
    }
  }
};

// Define contact template
const contactTemplate = {
  schema: {
    type: 'object',
    properties: {
      name: { 
        type: 'string', 
        required: true,
        description: 'Full name of the contact'
      },
      email: { 
        type: 'string', 
        required: true,
        description: 'Email address'
      },
      phone: { 
        type: 'string',
        description: 'Phone number'
      },
      company: { 
        type: 'string',
        description: 'Company name'
      },
      role: { 
        type: 'string',
        description: 'Job title or role'
      }
    }
  },
  
  instructions: {
    role: "Professional contact information extractor",
    guidelines: [
      "Extract complete names, not just first names",
      "Format phone numbers consistently",
      "Identify job titles and company names accurately",
      "Ensure email addresses are valid"
    ]
  },
  
  completion: {
    evaluate: (instance: any) => {
      const data = instance.data || {};
      const missing = [];
      
      if (!data.name) missing.push('name');
      if (!data.email) missing.push('email');
      
      return {
        complete: missing.length === 0,
        percentage: Math.round(((5 - missing.length) / 5) * 100),
        missing,
        suggestions: missing.map(field => `Add ${field} information`)
      };
    }
  }
};

async function basicContactExample() {
  console.log('🚀 Basic Contact Form Example\n');
  
  // Initialize Artifactor
  const artifactor = new Artifactor({
    llm: mockLLM,
    model: 'gpt-4',
    temperature: 0.7
  });
  
  // Create contact agent
  const contactAgent = artifactor.createAgent(contactTemplate);
  
  // Listen for completion events
  contactAgent.on('artifact:created', (event) => {
    console.log(`📇 Contact created: ${event.artifactId}`);
  });
  
  contactAgent.on('artifact:completed', (event) => {
    console.log('✅ Contact information is complete!');
  });
  
  // Create empty contact
  const contact = await contactAgent.create();
  
  console.log('Initial status:', contact.getStatus());
  
  // Add information using natural language
  await contact.update(`
    This is Sarah Johnson, she's a Senior Software Engineer at Google. 
    Her email is sarah.johnson@google.com and her phone number is 555-0123.
  `);
  
  console.log('\n📋 Updated contact data:');
  console.log(JSON.stringify(contact.get(), null, 2));
  
  console.log('\n📊 Final status:', contact.getStatus());
  
  // Direct field manipulation
  console.log('\n🔧 Direct field updates:');
  await contact.set('phone', '+1-555-0123');
  await contact.set('name', 'Sarah M. Johnson');
  
  console.log(`Contact: ${contact.get('name')} (${contact.get('email')})`);
  
  // Get AI suggestions
  const suggestions = await contact.getQuestions();
  console.log('\n💡 AI suggestions:', suggestions);
  
  return contact;
}

// Run example if called directly
if (require.main === module) {
  basicContactExample().catch(console.error);
}

export { basicContactExample, contactTemplate };