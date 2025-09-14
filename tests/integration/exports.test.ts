import * as Artifactor from '../../src/index';

describe('Package Exports', () => {
  it('should export all core classes and types', () => {
    // Check that main classes are exported
    expect(Artifactor.SchemaValidator).toBeDefined();
    expect(Artifactor.EventSystem).toBeDefined();
    
    // Check that error classes are exported
    expect(Artifactor.ArtifactorError).toBeDefined();
    expect(Artifactor.ValidationError).toBeDefined();
    expect(Artifactor.LLMError).toBeDefined();
    expect(Artifactor.CircularDependencyError).toBeDefined();
    
    // Check version
    expect(Artifactor.VERSION).toBe('1.0.0');
  });

  it('should allow creating instances of exported classes', () => {
    // Test SchemaValidator
    const schema = {
      type: 'object' as const,
      properties: {
        name: { type: 'string' as const, required: true }
      }
    };
    const validator = new Artifactor.SchemaValidator(schema);
    expect(validator).toBeInstanceOf(Artifactor.SchemaValidator);

    // Test EventSystem
    const eventSystem = new Artifactor.EventSystem();
    expect(eventSystem).toBeInstanceOf(Artifactor.EventSystem);

    // Test Error classes
    const artifactorError = new Artifactor.ArtifactorError('test', 'TEST_CODE');
    expect(artifactorError).toBeInstanceOf(Artifactor.ArtifactorError);
    expect(artifactorError).toBeInstanceOf(Error);

    const validationError = new Artifactor.ValidationError('test', ['error1']);
    expect(validationError).toBeInstanceOf(Artifactor.ValidationError);
    expect(validationError).toBeInstanceOf(Artifactor.ArtifactorError);

    const llmError = new Artifactor.LLMError('test', new Error('original'));
    expect(llmError).toBeInstanceOf(Artifactor.LLMError);
    expect(llmError).toBeInstanceOf(Artifactor.ArtifactorError);

    const circularError = new Artifactor.CircularDependencyError('test', ['a', 'b']);
    expect(circularError).toBeInstanceOf(Artifactor.CircularDependencyError);
    expect(circularError).toBeInstanceOf(Artifactor.ArtifactorError);
  });

  it('should work together in a basic workflow', () => {
    // Create a schema
    const schema = {
      type: 'object' as const,
      properties: {
        name: { type: 'string' as const, required: true },
        age: { type: 'number' as const }
      }
    };

    // Create validator
    const validator = new Artifactor.SchemaValidator(schema);

    // Create event system
    const events = new Artifactor.EventSystem();

    // Test validation
    const validData = { name: 'John', age: 30 };
    const result = validator.validate(validData);
    expect(result.valid).toBe(true);

    // Test events
    let eventReceived = false;
    events.on('test', () => { eventReceived = true; });
    events.emit('test', { data: validData });
    expect(eventReceived).toBe(true);
  });
});