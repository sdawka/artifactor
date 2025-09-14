# Artifactor Development Guidelines

Auto-generated from feature plan 003-add-comprehensive-documentation. Last updated: 2025-09-10

## Active Technologies
- TypeScript 5.0+ with Node.js 16+, browser compatibility
- Jest for unit/integration testing
- Minimal dependencies approach
- OpenAI-compatible LLM client integration

## Project Structure
```
src/
├── core/
│   ├── Artifactor.ts
│   ├── Template.ts
│   ├── Agent.ts
│   └── ArtifactInstance.ts
├── events/
│   └── EventSystem.ts
├── schema/
│   └── SchemaValidator.ts
├── utils/
│   └── version-history.ts
└── index.ts

tests/
├── unit/
├── integration/
└── fixtures/
```

## NPM Package Architecture
- Cross-platform npm package (Node.js and browser)
- TypeScript with dual publishing (ESM + CommonJS)
- LLM-agnostic design accepting any OpenAI-compatible client
- Event-driven architecture with type-safe events
- Immutable version history with structural sharing

## Key Classes
- **Artifactor**: Main factory class managing LLM client configuration
- **Template**: Schema definition with AI instructions and quality criteria
- **Agent**: AI-powered entity embodying template expertise
- **ArtifactInstance**: Live document with AI-assisted editing and subscriptions

## Code Style
- Strict TypeScript configuration with generics for type safety
- TSDoc comments for all public APIs
- Async operations with graceful error handling
- Event system for lifecycle hooks and AI processing

## Testing Approach
- TDD methodology: tests written first, must fail before implementation
- Jest with TypeScript support for all testing
- Real LLM integration tests (not mocked)
- Contract tests for API compatibility

## Recent Changes
- 003-add-comprehensive-documentation: Added comprehensive documentation strategy and validation approach
- 002-name-artifactor-purpose: Added TypeScript NPM package for AI-powered artifact creation

<!-- MANUAL ADDITIONS START -->
<!-- MANUAL ADDITIONS END -->