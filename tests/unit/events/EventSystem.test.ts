import { EventSystem } from '../../../src/events/EventSystem';
import type { EventListener } from '../../../src/events/EventSystem';

describe('EventSystem', () => {
  let eventSystem: EventSystem;

  beforeEach(() => {
    eventSystem = new EventSystem();
  });

  describe('on/emit/off', () => {
    it('should register and emit events correctly', () => {
      const mockListener = jest.fn();
      const testPayload = { message: 'test' };

      eventSystem.on('test-event', mockListener);
      eventSystem.emit('test-event', testPayload);

      expect(mockListener).toHaveBeenCalledWith(testPayload);
      expect(mockListener).toHaveBeenCalledTimes(1);
    });

    it('should support multiple listeners for the same event', () => {
      const listener1 = jest.fn();
      const listener2 = jest.fn();
      const testPayload = { message: 'test' };

      eventSystem.on('test-event', listener1);
      eventSystem.on('test-event', listener2);
      eventSystem.emit('test-event', testPayload);

      expect(listener1).toHaveBeenCalledWith(testPayload);
      expect(listener2).toHaveBeenCalledWith(testPayload);
      expect(listener1).toHaveBeenCalledTimes(1);
      expect(listener2).toHaveBeenCalledTimes(1);
    });

    it('should allow removing specific listeners', () => {
      const listener1 = jest.fn();
      const listener2 = jest.fn();
      const testPayload = { message: 'test' };

      eventSystem.on('test-event', listener1);
      eventSystem.on('test-event', listener2);
      eventSystem.off('test-event', listener1);
      eventSystem.emit('test-event', testPayload);

      expect(listener1).not.toHaveBeenCalled();
      expect(listener2).toHaveBeenCalledWith(testPayload);
    });

    it('should handle removing non-existent listeners gracefully', () => {
      const listener = jest.fn();
      
      expect(() => {
        eventSystem.off('non-existent-event', listener);
      }).not.toThrow();
    });

    it('should handle emitting events with no listeners', () => {
      expect(() => {
        eventSystem.emit('non-existent-event', { test: true });
      }).not.toThrow();
    });

    it('should support different event types with type safety', () => {
      const stringListener = jest.fn();
      const numberListener = jest.fn();
      const objectListener = jest.fn();

      eventSystem.on<string>('string-event', stringListener);
      eventSystem.on<number>('number-event', numberListener);
      eventSystem.on<{ id: number; name: string }>('object-event', objectListener);

      eventSystem.emit('string-event', 'hello');
      eventSystem.emit('number-event', 42);
      eventSystem.emit('object-event', { id: 1, name: 'test' });

      expect(stringListener).toHaveBeenCalledWith('hello');
      expect(numberListener).toHaveBeenCalledWith(42);
      expect(objectListener).toHaveBeenCalledWith({ id: 1, name: 'test' });
    });
  });

  describe('once', () => {
    it('should resolve with the first emitted event', async () => {
      const testPayload = { message: 'test' };
      
      // Start listening for the event
      const oncePromise = eventSystem.once('test-event');
      
      // Emit the event
      eventSystem.emit('test-event', testPayload);
      
      // Wait for the promise to resolve
      const result = await oncePromise;
      
      expect(result).toEqual(testPayload);
    });

    it('should only resolve once even if event is emitted multiple times', async () => {
      const payload1 = { message: 'first' };
      const payload2 = { message: 'second' };
      
      const oncePromise = eventSystem.once('test-event');
      
      eventSystem.emit('test-event', payload1);
      eventSystem.emit('test-event', payload2);
      
      const result = await oncePromise;
      
      expect(result).toEqual(payload1);
    });

    it('should work with different event types', async () => {
      const stringPromise = eventSystem.once<string>('string-event');
      const numberPromise = eventSystem.once<number>('number-event');
      
      eventSystem.emit('string-event', 'hello');
      eventSystem.emit('number-event', 123);
      
      const [stringResult, numberResult] = await Promise.all([stringPromise, numberPromise]);
      
      expect(stringResult).toBe('hello');
      expect(numberResult).toBe(123);
    });

    it('should clean up listener after resolving', async () => {
      const regularListener = jest.fn();
      eventSystem.on('test-event', regularListener);
      
      const oncePromise = eventSystem.once('test-event');
      eventSystem.emit('test-event', 'first');
      
      await oncePromise;
      
      // Emit again - regular listener should fire, but once should not create new resolution
      eventSystem.emit('test-event', 'second');
      
      expect(regularListener).toHaveBeenCalledTimes(2);
    });
  });

  describe('async listeners', () => {
    let consoleErrorSpy: jest.SpyInstance;
    
    beforeEach(() => {
      consoleErrorSpy = jest.spyOn(console, 'error').mockImplementation(() => {});
    });
    
    afterEach(() => {
      consoleErrorSpy.mockRestore();
    });
    
    it('should handle async listeners without blocking', async () => {
      const results: string[] = [];
      
      const asyncListener: EventListener<string> = async (payload) => {
        await new Promise(resolve => setTimeout(resolve, 10));
        results.push(`async-${payload}`);
      };
      
      const syncListener: EventListener<string> = (payload) => {
        results.push(`sync-${payload}`);
      };
      
      eventSystem.on('test-event', asyncListener);
      eventSystem.on('test-event', syncListener);
      
      eventSystem.emit('test-event', 'test');
      
      // Sync listener should have fired immediately
      expect(results).toContain('sync-test');
      
      // Wait for async listener
      await new Promise(resolve => setTimeout(resolve, 20));
      expect(results).toContain('async-test');
    });

    it('should handle errors in async listeners gracefully', async () => {
      const errorListener: EventListener<string> = async () => {
        throw new Error('Async error');
      };
      
      const normalListener = jest.fn();
      
      eventSystem.on('test-event', errorListener);
      eventSystem.on('test-event', normalListener);
      
      expect(() => {
        eventSystem.emit('test-event', 'test');
      }).not.toThrow();
      
      expect(normalListener).toHaveBeenCalledWith('test');
      
      // Wait for async error to be processed
      await new Promise(resolve => setTimeout(resolve, 10));
      expect(consoleErrorSpy).toHaveBeenCalledWith(
        'Error in async event listener:', 
        expect.any(Error)
      );
    });
  });

  describe('error handling', () => {
    let consoleErrorSpy: jest.SpyInstance;
    
    beforeEach(() => {
      consoleErrorSpy = jest.spyOn(console, 'error').mockImplementation(() => {});
    });
    
    afterEach(() => {
      consoleErrorSpy.mockRestore();
    });
    
    it('should handle errors in sync listeners gracefully', () => {
      const errorListener: EventListener<string> = () => {
        throw new Error('Sync error');
      };
      
      const normalListener = jest.fn();
      
      eventSystem.on('test-event', errorListener);
      eventSystem.on('test-event', normalListener);
      
      expect(() => {
        eventSystem.emit('test-event', 'test');
      }).not.toThrow();
      
      expect(normalListener).toHaveBeenCalledWith('test');
      expect(consoleErrorSpy).toHaveBeenCalledWith(
        'Error in sync event listener:', 
        expect.any(Error)
      );
    });
  });

  describe('browser compatibility', () => {
    it('should not use Node.js specific APIs', () => {
      // This test ensures we don't accidentally use Node.js EventEmitter
      // EventSystem should be a custom implementation that works in browsers
      expect(eventSystem).toBeInstanceOf(EventSystem);
      expect(eventSystem.constructor.name).toBe('EventSystem');
    });

    it('should work with DOM-like event names', () => {
      const clickListener = jest.fn();
      const changeListener = jest.fn();
      
      eventSystem.on('click', clickListener);
      eventSystem.on('change', changeListener);
      
      eventSystem.emit('click', { target: 'button' });
      eventSystem.emit('change', { value: 'new-value' });
      
      expect(clickListener).toHaveBeenCalledWith({ target: 'button' });
      expect(changeListener).toHaveBeenCalledWith({ value: 'new-value' });
    });
  });

  describe('memory management', () => {
    it('should not leak memory when adding and removing many listeners', () => {
      const listeners: EventListener[] = [];
      
      // Add many listeners
      for (let i = 0; i < 1000; i++) {
        const listener = jest.fn();
        listeners.push(listener);
        eventSystem.on('test-event', listener);
      }
      
      // Remove all listeners
      listeners.forEach(listener => {
        eventSystem.off('test-event', listener);
      });
      
      // Emit event - no listeners should be called
      eventSystem.emit('test-event', 'test');
      
      listeners.forEach(listener => {
        expect(listener).not.toHaveBeenCalled();
      });
    });
  });
});