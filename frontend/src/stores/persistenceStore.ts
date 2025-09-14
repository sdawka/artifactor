/**
 * Persistence Store - Local Storage Integration
 * Artifactor UI System - T033
 * 
 * Provides local storage persistence layer for all nanostores with:
 * - Batch operations for performance
 * - Storage size monitoring and quota management
 * - Change event notifications
 * - Error handling and fallback strategies
 */

import { atom } from 'nanostores'
import type { PersistenceContract } from '../../specs/004-a-ui-for/contracts/nanostores-contracts'

// Storage configuration
const STORAGE_PREFIX = 'artifactor:'
const STORAGE_VERSION = 1

// Storage size tracking
export const storageSize = atom<number>(0)
export const storageQuota = atom<{ used: number; available: number }>({ used: 0, available: 0 })

// Event handlers for storage changes
type StorageChangeHandler = (key: string, oldValue: any, newValue: any) => void
const storageChangeHandlers = new Set<StorageChangeHandler>()

/**
 * Get prefixed storage key
 */
function getStorageKey(key: string): string {
  return `${STORAGE_PREFIX}${key}`
}

/**
 * Parse JSON safely with error handling
 */
function safeJsonParse<T>(value: string | null, fallback: T | null = null): T | null {
  if (!value) return fallback
  
  try {
    return JSON.parse(value) as T
  } catch (error) {
    console.warn(`Failed to parse stored value for key: ${error}`)
    return fallback
  }
}

/**
 * Serialize value to JSON safely
 */
function safeJsonStringify(value: any): string {
  try {
    return JSON.stringify(value)
  } catch (error) {
    console.error(`Failed to serialize value: ${error}`)
    throw new Error('Failed to serialize data for storage')
  }
}

/**
 * Calculate storage size in bytes
 */
function calculateStorageSize(): number {
  let totalSize = 0
  
  try {
    for (let i = 0; i < localStorage.length; i++) {
      const key = localStorage.key(i)
      if (key?.startsWith(STORAGE_PREFIX)) {
        const value = localStorage.getItem(key)
        if (value) {
          totalSize += key.length + value.length
        }
      }
    }
  } catch (error) {
    console.warn('Failed to calculate storage size:', error)
  }
  
  return totalSize
}

/**
 * Update storage size tracking
 */
function updateStorageSize(): void {
  const size = calculateStorageSize()
  storageSize.set(size)
  
  // Estimate quota (5MB typical for localStorage)
  const estimatedQuota = 5 * 1024 * 1024 // 5MB
  storageQuota.set({
    used: size,
    available: Math.max(0, estimatedQuota - size)
  })
}

/**
 * Notify storage change handlers
 */
function notifyStorageChange(key: string, oldValue: any, newValue: any): void {
  storageChangeHandlers.forEach(handler => {
    try {
      handler(key, oldValue, newValue)
    } catch (error) {
      console.error('Storage change handler error:', error)
    }
  })
}

/**
 * Core persistence implementation
 */
export const persistenceStore: PersistenceContract = {
  /**
   * Save value to local storage
   */
  async save<T>(key: string, value: T): Promise<void> {
    const storageKey = getStorageKey(key)
    const oldValue = safeJsonParse(localStorage.getItem(storageKey))
    
    try {
      const serializedValue = safeJsonStringify(value)
      localStorage.setItem(storageKey, serializedValue)
      
      updateStorageSize()
      notifyStorageChange(key, oldValue, value)
    } catch (error) {
      if (error instanceof Error && error.name === 'QuotaExceededError') {
        throw new Error('Storage quota exceeded. Please clear some data.')
      }
      throw new Error(`Failed to save data: ${error}`)
    }
  },

  /**
   * Load value from local storage
   */
  async load<T>(key: string): Promise<T | null> {
    try {
      const storageKey = getStorageKey(key)
      const value = localStorage.getItem(storageKey)
      return safeJsonParse<T>(value)
    } catch (error) {
      console.warn(`Failed to load key ${key}:`, error)
      return null
    }
  },

  /**
   * Remove value from local storage
   */
  async remove(key: string): Promise<void> {
    try {
      const storageKey = getStorageKey(key)
      const oldValue = safeJsonParse(localStorage.getItem(storageKey))
      
      localStorage.removeItem(storageKey)
      
      updateStorageSize()
      notifyStorageChange(key, oldValue, null)
    } catch (error) {
      console.warn(`Failed to remove key ${key}:`, error)
    }
  },

  /**
   * Clear all artifactor data from storage
   */
  async clear(): Promise<void> {
    try {
      const keysToRemove: string[] = []
      
      for (let i = 0; i < localStorage.length; i++) {
        const key = localStorage.key(i)
        if (key?.startsWith(STORAGE_PREFIX)) {
          keysToRemove.push(key)
        }
      }
      
      keysToRemove.forEach(key => {
        localStorage.removeItem(key)
      })
      
      updateStorageSize()
      notifyStorageChange('*', null, null) // Signal full clear
    } catch (error) {
      console.error('Failed to clear storage:', error)
      throw new Error('Failed to clear storage')
    }
  },

  /**
   * Save multiple items in batch
   */
  async saveBatch(items: Record<string, any>): Promise<void> {
    const errors: string[] = []
    
    for (const [key, value] of Object.entries(items)) {
      try {
        await this.save(key, value)
      } catch (error) {
        errors.push(`${key}: ${error}`)
      }
    }
    
    if (errors.length > 0) {
      throw new Error(`Batch save failed for: ${errors.join(', ')}`)
    }
  },

  /**
   * Load multiple items in batch
   */
  async loadBatch(keys: string[]): Promise<Record<string, any>> {
    const result: Record<string, any> = {}
    
    for (const key of keys) {
      try {
        const value = await this.load(key)
        if (value !== null) {
          result[key] = value
        }
      } catch (error) {
        console.warn(`Failed to load key ${key} in batch:`, error)
      }
    }
    
    return result
  },

  /**
   * Register storage change event handler
   */
  onStorageChange(callback: StorageChangeHandler): () => void {
    storageChangeHandlers.add(callback)
    
    // Return unsubscribe function
    return () => {
      storageChangeHandlers.delete(callback)
    }
  },

  /**
   * Get current storage size in bytes
   */
  async getStorageSize(): Promise<number> {
    updateStorageSize()
    return storageSize.get()
  },

  /**
   * Get storage quota information
   */
  async getStorageQuota(): Promise<{ used: number; available: number }> {
    updateStorageSize()
    return storageQuota.get()
  }
}

/**
 * Initialize storage monitoring
 */
function initializeStorageMonitoring(): void {
  // Update storage size on load
  updateStorageSize()
  
  // Listen for storage events from other tabs
  window.addEventListener('storage', (event) => {
    if (event.key?.startsWith(STORAGE_PREFIX)) {
      updateStorageSize()
      
      // Extract our key (remove prefix)
      const key = event.key.substring(STORAGE_PREFIX.length)
      const oldValue = safeJsonParse(event.oldValue)
      const newValue = safeJsonParse(event.newValue)
      
      notifyStorageChange(key, oldValue, newValue)
    }
  })
}

// Initialize on module load
initializeStorageMonitoring()

/**
 * Storage utilities for common operations
 */
export const StorageUtils = {
  /**
   * Check if storage is available
   */
  isAvailable(): boolean {
    try {
      const testKey = '__artifactor_test__'
      localStorage.setItem(testKey, 'test')
      localStorage.removeItem(testKey)
      return true
    } catch {
      return false
    }
  },

  /**
   * Get all artifactor keys
   */
  getAllKeys(): string[] {
    const keys: string[] = []
    
    try {
      for (let i = 0; i < localStorage.length; i++) {
        const key = localStorage.key(i)
        if (key?.startsWith(STORAGE_PREFIX)) {
          keys.push(key.substring(STORAGE_PREFIX.length))
        }
      }
    } catch (error) {
      console.warn('Failed to get storage keys:', error)
    }
    
    return keys
  },

  /**
   * Create backup of all data
   */
  async createBackup(): Promise<string> {
    try {
      const keys = this.getAllKeys()
      const data = await persistenceStore.loadBatch(keys)
      
      const backup = {
        version: STORAGE_VERSION,
        timestamp: new Date().toISOString(),
        data
      }
      
      return JSON.stringify(backup, null, 2)
    } catch (error) {
      throw new Error(`Failed to create backup: ${error}`)
    }
  },

  /**
   * Restore from backup
   */
  async restoreBackup(backupData: string): Promise<void> {
    try {
      const backup = JSON.parse(backupData)
      
      if (backup.version !== STORAGE_VERSION) {
        throw new Error(`Backup version ${backup.version} not supported`)
      }
      
      // Clear existing data
      await persistenceStore.clear()
      
      // Restore backup data
      await persistenceStore.saveBatch(backup.data)
    } catch (error) {
      throw new Error(`Failed to restore backup: ${error}`)
    }
  }
}

// Export for external access
export { STORAGE_PREFIX, STORAGE_VERSION }