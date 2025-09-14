/**
 * Type-safe event system for Artifactor
 * Browser-compatible implementation without Node.js dependencies
 */

export interface EventListener<T = any> {
  (event: T): void | Promise<void>;
}

/**
 * Custom event system implementation that works in both Node.js and browser environments
 */
export class EventSystem {
  private listeners: Map<string, Set<EventListener<any>>> = new Map();

  /**
   * Register an event listener for a specific event type
   */
  on<T = any>(event: string, listener: EventListener<T>): void {
    if (!this.listeners.has(event)) {
      this.listeners.set(event, new Set());
    }
    this.listeners.get(event)!.add(listener);
  }

  /**
   * Remove an event listener for a specific event type
   */
  off<T = any>(event: string, listener: EventListener<T>): void {
    const eventListeners = this.listeners.get(event);
    if (eventListeners) {
      eventListeners.delete(listener);
      // Clean up empty event sets
      if (eventListeners.size === 0) {
        this.listeners.delete(event);
      }
    }
  }

  /**
   * Emit an event to all registered listeners
   */
  emit<T = any>(event: string, payload: T): void {
    const eventListeners = this.listeners.get(event);
    if (!eventListeners) {
      return;
    }

    // Convert to array to avoid issues if listeners are modified during iteration
    const listenersArray = Array.from(eventListeners);
    
    for (const listener of listenersArray) {
      try {
        const result = listener(payload);
        
        // Handle async listeners without blocking
        if (result && typeof result.then === 'function') {
          result.catch((error: Error) => {
            // Log async errors but don't throw to avoid unhandled promise rejections
            console.error('Error in async event listener:', error);
          });
        }
      } catch (error) {
        // Log sync errors but continue processing other listeners
        console.error('Error in sync event listener:', error);
      }
    }
  }

  /**
   * Wait for a single event emission and return the payload
   */
  once<T = any>(event: string): Promise<T> {
    return new Promise<T>((resolve) => {
      const listener: EventListener<T> = (payload: T) => {
        this.off(event, listener);
        resolve(payload);
      };
      
      this.on(event, listener);
    });
  }
}