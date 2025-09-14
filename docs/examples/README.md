# Artifactor Examples

This directory contains comprehensive examples demonstrating various aspects of the Artifactor library. Each example is fully runnable and includes detailed explanations of the concepts being demonstrated.

## 📁 Directory Structure

### Basic Examples (`basic/`)
Foundational examples that demonstrate core Artifactor concepts:

- **[contact-form.ts](basic/contact-form.ts)** - Simple contact information form with field validation
- **[resume-builder.ts](basic/resume-builder.ts)** - Structured resume creation with iterative improvements  
- **[article-writer.ts](basic/article-writer.ts)** - Technical article generation with quality assessment

### Advanced Examples (`advanced/`)
Complex patterns and sophisticated use cases:

- **[multi-document-workflow.ts](advanced/multi-document-workflow.ts)** - Connected documents with automatic synchronization
- **[event-driven-automation.ts](advanced/event-driven-automation.ts)** - Reactive workflows and automation patterns
- **[quality-assessment.ts](advanced/quality-assessment.ts)** - Quality monitoring and improvement systems

### Integration Examples (`integrations/`)
Real-world integrations with different LLM providers:

- **[openai-integration.ts](integrations/openai-integration.ts)** - Complete OpenAI API integration with production patterns
- **[anthropic-integration.ts](integrations/anthropic-integration.ts)** - Anthropic Claude integration with optimization strategies
- **[local-llm-integration.ts](integrations/local-llm-integration.ts)** - Local LLM providers (Ollama, LM Studio) with offline capabilities

## 🚀 Quick Start

To run any example:

```bash
# Install dependencies
npm install

# Run a basic example
npx tsx docs/examples/basic/contact-form.ts

# Run an advanced example
npx tsx docs/examples/advanced/multi-document-workflow.ts

# Run an integration example
npx tsx docs/examples/integrations/openai-integration.ts
```

## 📋 Example Categories

### 1. Basic Concepts

Start here if you're new to Artifactor. These examples cover:

- Creating agents and artifacts
- Basic template design
- Field manipulation (`set`, `get`, `update`)
- Status monitoring and completion tracking
- Version history and rollbacks

**Recommended order:**
1. Contact Form → Resume Builder → Article Writer

### 2. Advanced Patterns

Explore sophisticated usage patterns:

- Multi-artifact workflows and subscriptions
- Event-driven automation and reactive systems
- Quality gates and assessment frameworks
- Performance monitoring and optimization

**Prerequisites:** Familiarity with basic concepts

### 3. Production Integrations

Real-world integration patterns:

- LLM provider configurations and error handling
- Rate limiting and cost optimization
- Offline capabilities and caching strategies
- Health monitoring and fallback mechanisms

**Prerequisites:** Understanding of advanced patterns

## 🛠️ Running Examples

### Prerequisites

```bash
# Core dependencies
npm install artifactor

# Optional: For real LLM integrations
npm install openai @anthropic-ai/sdk
```

### Environment Setup

For real LLM integrations, set environment variables:

```bash
# OpenAI
export OPENAI_API_KEY="your-api-key"

# Anthropic
export ANTHROPIC_API_KEY="your-api-key"

# Local LLMs (if using)
# Make sure Ollama or LM Studio is running
```

### Running Individual Examples

```bash
# Basic examples
npx tsx docs/examples/basic/contact-form.ts
npx tsx docs/examples/basic/resume-builder.ts
npx tsx docs/examples/basic/article-writer.ts

# Advanced examples
npx tsx docs/examples/advanced/multi-document-workflow.ts
npx tsx docs/examples/advanced/event-driven-automation.ts
npx tsx docs/examples/advanced/quality-assessment.ts

# Integration examples
npx tsx docs/examples/integrations/openai-integration.ts
npx tsx docs/examples/integrations/anthropic-integration.ts
npx tsx docs/examples/integrations/local-llm-integration.ts
```

## 📚 Learning Path

### Beginner Path
1. **Contact Form** - Learn basic artifact creation and field manipulation
2. **Resume Builder** - Understand iterative improvement and AI suggestions
3. **Article Writer** - Explore quality assessment and version tracking

### Intermediate Path
4. **Multi-Document Workflow** - Master subscriptions and document relationships
5. **OpenAI Integration** - Learn production LLM integration patterns
6. **Event-Driven Automation** - Build reactive workflows

### Advanced Path  
7. **Quality Assessment** - Implement quality gates and improvement systems
8. **Anthropic Integration** - Optimize for different LLM providers
9. **Local LLM Integration** - Create offline-capable systems

## 🎯 Key Concepts Demonstrated

### Core Concepts
- **Artifacts**: Living documents with AI-assisted editing
- **Agents**: AI-powered entities that embody template expertise
- **Templates**: Schema + AI instructions + completion criteria
- **Subscriptions**: Reactive connections between artifacts

### Advanced Concepts
- **Quality Gates**: Automated quality thresholds and improvements
- **Event Systems**: Reactive workflows and automation
- **Multi-Agent Workflows**: Coordinated document creation
- **Performance Optimization**: Efficient LLM usage patterns

### Production Concepts
- **Error Handling**: Graceful degradation and retry logic
- **Rate Limiting**: API usage optimization
- **Caching Strategies**: Offline capabilities and performance
- **Monitoring**: Health checks and usage analytics

## 💡 Tips for Success

### Template Design
- Start with simple schemas and evolve complexity
- Include specific examples in AI instructions
- Define clear completion criteria
- Use quality metrics for assessment

### Event-Driven Patterns
- Set up listeners before creating artifacts
- Use events for workflow automation
- Implement proper error handling
- Clean up listeners to prevent memory leaks

### Performance Optimization
- Batch related operations
- Monitor API usage and costs
- Use appropriate model sizes for tasks
- Implement caching for repeated operations

### Production Deployment
- Implement comprehensive error handling
- Use environment variables for configuration
- Monitor quality and performance metrics
- Plan for LLM provider failures

## 🔧 Troubleshooting

### Common Issues

**"Cannot find module" errors:**
```bash
npm install typescript tsx --save-dev
```

**LLM API errors:**
- Check API keys are set correctly
- Verify sufficient API credits/quota
- Ensure models are available in your region

**Local LLM connection issues:**
- Verify Ollama/LM Studio is running
- Check correct port numbers (11434 for Ollama, 1234 for LM Studio)
- Ensure models are downloaded locally

**Performance issues:**
- Use appropriate model sizes for your use case
- Implement request batching for bulk operations
- Monitor token usage and optimize prompts

### Getting Help

- Review the [API Documentation](../api/README.md)
- Check [Troubleshooting Guide](../troubleshooting.md)
- Study working examples for patterns
- Join the community discussions

## 🚀 Next Steps

After working through these examples:

1. **Build Your Own Templates** - Create domain-specific templates
2. **Integrate with Your Stack** - Connect to your existing applications
3. **Optimize for Production** - Implement monitoring and error handling
4. **Share Your Patterns** - Contribute examples back to the community

---

**Happy building with Artifactor!** 🎉

For more information, see the [Getting Started Guide](../guides/getting-started.md) and [API Reference](../api/README.md).