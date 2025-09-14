/**
 * Contract Tests for artifactsStore - Artifactor UI System
 * 
 * These tests validate the nanostores contract for artifact state management.
 * Tests MUST FAIL before implementation following TDD methodology.
 * 
 * Generated: 2025-09-10
 */

import { describe, it, expect, beforeEach, afterEach, jest } from '@jest/globals'
import { MapStore, Atom } from 'nanostores'
import type { 
  ArtifactStoreContract, 
  ArtifactActionsContract, 
  ComputedStoresContract,
  AtomStoreContract,
  ComputedStoreContract,
  PersistenceContract,
  StoreEventContract,
  UIArtifact,
  PendingChange
} from '../../../../specs/004-a-ui-for/contracts/nanostores-contracts'

// Import the stores that don't exist yet - these imports will FAIL
import { 
  artifactsStore,
  activeArtifactId,
  artifactActions,
  computedStores,
  persistenceLayer,
  storeEvents
} from '../../src/stores/artifactsStore'

describe('artifactsStore Contract Tests', () => {
  let mockArtifact: UIArtifact
  let mockPendingChange: PendingChange

  beforeEach(() => {
    // Reset all stores before each test
    artifactsStore.set({})
    activeArtifactId.set(null)
    
    // Create mock data
    mockArtifact = {
      id: 'artifact-1',
      name: 'Test Artifact',
      type: 'markdown',
      content: '# Test Content\n\nThis is test content.',
      metadata: { tags: ['test'], author: 'test-user' },
      version: 1,
      lastModified: new Date(),
      modifiedBy: 'user',
      isOpen: false,
      isDirty: false,
      pendingChanges: [],
      artifactorInstance: {} as any
    }

    mockPendingChange = {
      id: 'change-1',
      agentId: 'agent-1',
      artifactId: 'artifact-1',
      change: {
        type: 'replace',
        position: { line: 1, column: 0 },
        content: '# Updated Test Content',
        oldContent: '# Test Content'
      },
      reason: 'Improved heading format',
      confidence: 0.9,
      preview: '- # Test Content\n+ # Updated Test Content',
      createdAt: new Date()
    }
  })

  afterEach(() => {
    jest.clearAllMocks()
  })

  describe('ArtifactStoreContract - MapStore Interface', () => {
    it('should implement MapStore<Record<string, UIArtifact>> interface', () => {
      // Test store type conformance
      expect(artifactsStore).toBeInstanceOf(MapStore)
      
      // Test get method returns Record<string, UIArtifact>
      const artifacts = artifactsStore.get()
      expect(typeof artifacts).toBe('object')
      expect(artifacts).not.toBeNull()
      expect(Array.isArray(artifacts)).toBe(false)
    })

    it('should have set method that accepts Record<string, UIArtifact>', () => {
      const testArtifacts = { [mockArtifact.id]: mockArtifact }
      
      expect(() => {
        artifactsStore.set(testArtifacts)
      }).not.toThrow()
      
      expect(artifactsStore.get()).toEqual(testArtifacts)
    })

    it('should have setKey method for individual artifact updates', () => {
      expect(() => {
        artifactsStore.setKey(mockArtifact.id, mockArtifact)
      }).not.toThrow()
      
      const artifacts = artifactsStore.get()
      expect(artifacts[mockArtifact.id]).toEqual(mockArtifact)
    })

    it('should support reactive subscriptions', () => {
      const callback = jest.fn()
      const unsubscribe = artifactsStore.subscribe(callback)
      
      artifactsStore.setKey(mockArtifact.id, mockArtifact)
      
      expect(callback).toHaveBeenCalledWith(
        expect.objectContaining({ [mockArtifact.id]: mockArtifact })
      )
      
      unsubscribe()
    })
  })

  describe('ArtifactActionsContract - CRUD Operations', () => {
    it('should create artifact and return artifact ID', async () => {
      const artifactId = await artifactActions.createArtifact(
        'New Artifact',
        'json',
        '{"test": true}'
      )
      
      expect(typeof artifactId).toBe('string')
      expect(artifactId).toBeTruthy()
      
      const artifacts = artifactsStore.get()
      expect(artifacts[artifactId]).toBeDefined()
      expect(artifacts[artifactId].name).toBe('New Artifact')
      expect(artifacts[artifactId].type).toBe('json')
      expect(artifacts[artifactId].content).toBe('{"test": true}')
    })

    it('should update existing artifact', async () => {
      artifactsStore.setKey(mockArtifact.id, mockArtifact)
      
      const changes = { 
        name: 'Updated Artifact',
        content: '# Updated Content',
        metadata: { tags: ['updated'] }
      }
      
      await artifactActions.updateArtifact(mockArtifact.id, changes)
      
      const artifacts = artifactsStore.get()
      expect(artifacts[mockArtifact.id].name).toBe('Updated Artifact')
      expect(artifacts[mockArtifact.id].content).toBe('# Updated Content')
      expect(artifacts[mockArtifact.id].metadata.tags).toEqual(['updated'])
      expect(artifacts[mockArtifact.id].version).toBe(2) // Version should increment
      expect(artifacts[mockArtifact.id].isDirty).toBe(true)
    })

    it('should delete artifact by ID', async () => {
      artifactsStore.setKey(mockArtifact.id, mockArtifact)
      
      await artifactActions.deleteArtifact(mockArtifact.id)
      
      const artifacts = artifactsStore.get()
      expect(artifacts[mockArtifact.id]).toBeUndefined()
    })

    it('should get artifact by ID', () => {
      artifactsStore.setKey(mockArtifact.id, mockArtifact)
      
      const artifact = artifactActions.getArtifact(mockArtifact.id)
      expect(artifact).toEqual(mockArtifact)
      
      const nonExistentArtifact = artifactActions.getArtifact('non-existent')
      expect(nonExistentArtifact).toBeNull()
    })
  })

  describe('ArtifactActionsContract - Content Management', () => {
    beforeEach(() => {
      artifactsStore.setKey(mockArtifact.id, mockArtifact)
    })

    it('should update artifact content and track source', async () => {
      const newContent = '# New Content\n\nUpdated by user'
      
      await artifactActions.updateContent(mockArtifact.id, newContent, 'user')
      
      const artifacts = artifactsStore.get()
      const artifact = artifacts[mockArtifact.id]
      expect(artifact.content).toBe(newContent)
      expect(artifact.modifiedBy).toBe('user')
      expect(artifact.isDirty).toBe(true)
      expect(artifact.lastModified).toBeInstanceOf(Date)
    })

    it('should save artifact and clear dirty flag', async () => {
      // First make artifact dirty
      const dirtyArtifact = { ...mockArtifact, isDirty: true }
      artifactsStore.setKey(mockArtifact.id, dirtyArtifact)
      
      await artifactActions.saveArtifact(mockArtifact.id)
      
      const artifacts = artifactsStore.get()
      expect(artifacts[mockArtifact.id].isDirty).toBe(false)
      expect(artifacts[mockArtifact.id].version).toBeGreaterThan(mockArtifact.version)
    })

    it('should revert artifact to last saved state', async () => {
      // First modify and save
      const originalContent = mockArtifact.content
      await artifactActions.updateContent(mockArtifact.id, 'Modified content', 'user')
      await artifactActions.saveArtifact(mockArtifact.id)
      
      // Then modify again without saving
      await artifactActions.updateContent(mockArtifact.id, 'Unsaved changes', 'user')
      
      // Revert should restore to last saved state
      await artifactActions.revertArtifact(mockArtifact.id)
      
      const artifacts = artifactsStore.get()
      expect(artifacts[mockArtifact.id].content).toBe('Modified content')
      expect(artifacts[mockArtifact.id].isDirty).toBe(false)
    })
  })

  describe('ArtifactActionsContract - Change Management', () => {
    beforeEach(() => {
      artifactsStore.setKey(mockArtifact.id, mockArtifact)
    })

    it('should add pending change to artifact', async () => {
      await artifactActions.addPendingChange(mockArtifact.id, mockPendingChange)
      
      const artifacts = artifactsStore.get()
      const artifact = artifacts[mockArtifact.id]
      expect(artifact.pendingChanges).toHaveLength(1)
      expect(artifact.pendingChanges![0]).toEqual(mockPendingChange)
    })

    it('should apply pending change', async () => {
      // First add the pending change
      await artifactActions.addPendingChange(mockArtifact.id, mockPendingChange)
      
      await artifactActions.applyPendingChange(mockArtifact.id, mockPendingChange.id)
      
      const artifacts = artifactsStore.get()
      const artifact = artifacts[mockArtifact.id]
      
      // Change should be applied to content
      expect(artifact.content).toContain('# Updated Test Content')
      expect(artifact.modifiedBy).toBe(mockPendingChange.agentId)
      expect(artifact.isDirty).toBe(true)
      
      // Pending change should be removed
      expect(artifact.pendingChanges).toHaveLength(0)
    })

    it('should reject pending change', async () => {
      // First add the pending change
      await artifactActions.addPendingChange(mockArtifact.id, mockPendingChange)
      
      await artifactActions.rejectPendingChange(mockArtifact.id, mockPendingChange.id)
      
      const artifacts = artifactsStore.get()
      const artifact = artifacts[mockArtifact.id]
      
      // Content should remain unchanged
      expect(artifact.content).toBe(mockArtifact.content)
      
      // Pending change should be removed
      expect(artifact.pendingChanges).toHaveLength(0)
    })

    it('should clear all pending changes', async () => {
      const change2: PendingChange = {
        ...mockPendingChange,
        id: 'change-2',
        reason: 'Second change'
      }
      
      await artifactActions.addPendingChange(mockArtifact.id, mockPendingChange)
      await artifactActions.addPendingChange(mockArtifact.id, change2)
      
      await artifactActions.clearPendingChanges(mockArtifact.id)
      
      const artifacts = artifactsStore.get()
      expect(artifacts[mockArtifact.id].pendingChanges).toHaveLength(0)
    })
  })

  describe('ArtifactActionsContract - Artifact Selection', () => {
    beforeEach(() => {
      artifactsStore.setKey(mockArtifact.id, mockArtifact)
    })

    it('should select artifact by ID', () => {
      artifactActions.selectArtifact(mockArtifact.id)
      
      expect(activeArtifactId.get()).toBe(mockArtifact.id)
    })

    it('should clear artifact selection', () => {
      activeArtifactId.set(mockArtifact.id)
      
      artifactActions.selectArtifact(null)
      
      expect(activeArtifactId.get()).toBeNull()
    })

    it('should get currently selected artifact', () => {
      activeArtifactId.set(mockArtifact.id)
      
      const selectedArtifact = artifactActions.getSelectedArtifact()
      expect(selectedArtifact).toEqual(mockArtifact)
      
      activeArtifactId.set(null)
      expect(artifactActions.getSelectedArtifact()).toBeNull()
    })
  })

  describe('ComputedStoresContract - Artifact Computations', () => {
    beforeEach(() => {
      const dirtyArtifact: UIArtifact = {
        ...mockArtifact,
        id: 'artifact-2',
        name: 'Dirty Artifact',
        isDirty: true,
        type: 'json'
      }
      
      artifactsStore.set({
        [mockArtifact.id]: mockArtifact,
        ['artifact-2']: dirtyArtifact
      })
    })

    it('should compute activeArtifact from selection', () => {
      activeArtifactId.set(mockArtifact.id)
      
      const activeArtifact = computedStores.activeArtifact.get()
      expect(activeArtifact).toEqual(mockArtifact)
      
      activeArtifactId.set(null)
      expect(computedStores.activeArtifact.get()).toBeNull()
    })

    it('should compute artifactList as array', () => {
      const artifactList = computedStores.artifactList.get()
      
      expect(Array.isArray(artifactList)).toBe(true)
      expect(artifactList).toHaveLength(2)
      expect(artifactList.map(a => a.id)).toContain(mockArtifact.id)
      expect(artifactList.map(a => a.id)).toContain('artifact-2')
    })

    it('should compute dirtyArtifacts filter', () => {
      const dirtyArtifacts = computedStores.dirtyArtifacts.get()
      
      expect(Array.isArray(dirtyArtifacts)).toBe(true)
      expect(dirtyArtifacts).toHaveLength(1)
      expect(dirtyArtifacts[0].id).toBe('artifact-2')
      expect(dirtyArtifacts[0].isDirty).toBe(true)
    })

    it('should compute artifactsByType grouping', () => {
      const artifactsByType = computedStores.artifactsByType.get()
      
      expect(artifactsByType.markdown).toHaveLength(1)
      expect(artifactsByType.json).toHaveLength(1)
      expect(artifactsByType.markdown[0].id).toBe(mockArtifact.id)
      expect(artifactsByType.json[0].id).toBe('artifact-2')
    })
  })

  describe('Pending Changes Computed Stores', () => {
    beforeEach(() => {
      const artifactWithChanges: UIArtifact = {
        ...mockArtifact,
        pendingChanges: [
          mockPendingChange,
          {
            ...mockPendingChange,
            id: 'change-2',
            confidence: 0.95,
            reason: 'High confidence change'
          }
        ]
      }
      
      const artifact2: UIArtifact = {
        ...mockArtifact,
        id: 'artifact-2',
        pendingChanges: [
          {
            ...mockPendingChange,
            id: 'change-3',
            artifactId: 'artifact-2',
            confidence: 0.7
          }
        ]
      }
      
      artifactsStore.set({
        [mockArtifact.id]: artifactWithChanges,
        ['artifact-2']: artifact2
      })
    })

    it('should compute allPendingChanges across artifacts', () => {
      const allChanges = computedStores.allPendingChanges.get()
      
      expect(Array.isArray(allChanges)).toBe(true)
      expect(allChanges).toHaveLength(3)
      expect(allChanges.map(c => c.id)).toContain('change-1')
      expect(allChanges.map(c => c.id)).toContain('change-2')
      expect(allChanges.map(c => c.id)).toContain('change-3')
    })

    it('should compute pendingChangesByArtifact grouping', () => {
      const changesByArtifact = computedStores.pendingChangesByArtifact.get()
      
      expect(changesByArtifact[mockArtifact.id]).toHaveLength(2)
      expect(changesByArtifact['artifact-2']).toHaveLength(1)
      expect(changesByArtifact[mockArtifact.id].map(c => c.id)).toContain('change-1')
      expect(changesByArtifact[mockArtifact.id].map(c => c.id)).toContain('change-2')
    })

    it('should compute highConfidenceChanges filter', () => {
      const highConfidenceChanges = computedStores.highConfidenceChanges.get()
      
      expect(Array.isArray(highConfidenceChanges)).toBe(true)
      expect(highConfidenceChanges).toHaveLength(2) // confidence >= 0.9
      expect(highConfidenceChanges.map(c => c.id)).toContain('change-1')
      expect(highConfidenceChanges.map(c => c.id)).toContain('change-2')
      expect(highConfidenceChanges.every(c => c.confidence >= 0.9)).toBe(true)
    })
  })

  describe('PersistenceContract - Local Storage Integration', () => {
    it('should save artifacts to persistence layer', async () => {
      const testArtifacts = { [mockArtifact.id]: mockArtifact }
      
      await persistenceLayer.save('artifacts', testArtifacts)
      
      expect(persistenceLayer.save).toHaveBeenCalledWith('artifacts', testArtifacts)
    })

    it('should load artifacts from persistence layer', async () => {
      const testArtifacts = { [mockArtifact.id]: mockArtifact }
      persistenceLayer.load = jest.fn().mockResolvedValue(testArtifacts)
      
      const loadedArtifacts = await persistenceLayer.load('artifacts')
      
      expect(loadedArtifacts).toEqual(testArtifacts)
    })

    it('should handle batch operations for artifacts and selection', async () => {
      const batchData = {
        'artifacts': { [mockArtifact.id]: mockArtifact },
        'activeArtifact': mockArtifact.id
      }
      
      await persistenceLayer.saveBatch(batchData)
      
      expect(persistenceLayer.saveBatch).toHaveBeenCalledWith(batchData)
    })

    it('should monitor storage changes', () => {
      const changeCallback = jest.fn()
      const unsubscribe = persistenceLayer.onStorageChange(changeCallback)
      
      // Simulate storage change
      persistenceLayer.onStorageChange('artifacts', { old: 'data' }, { new: 'data' })
      
      expect(changeCallback).toHaveBeenCalledWith(
        'artifacts',
        { old: 'data' },
        { new: 'data' }
      )
      
      unsubscribe()
    })
  })

  describe('StoreEventContract - Event System', () => {
    it('should emit artifact:created event', () => {
      const eventHandler = jest.fn()
      storeEvents.on('store:artifact:created', eventHandler)
      
      artifactsStore.setKey(mockArtifact.id, mockArtifact)
      
      expect(eventHandler).toHaveBeenCalledWith(mockArtifact)
    })

    it('should emit artifact:updated event', () => {
      const eventHandler = jest.fn()
      storeEvents.on('store:artifact:updated', eventHandler)
      
      artifactsStore.setKey(mockArtifact.id, mockArtifact)
      
      const changes = { name: 'Updated Name', content: 'New content' }
      artifactsStore.setKey(mockArtifact.id, { ...mockArtifact, ...changes })
      
      expect(eventHandler).toHaveBeenCalledWith(mockArtifact.id, changes)
    })

    it('should emit artifact:deleted event', () => {
      const eventHandler = jest.fn()
      storeEvents.on('store:artifact:deleted', eventHandler)
      
      artifactsStore.setKey(mockArtifact.id, mockArtifact)
      
      const artifacts = artifactsStore.get()
      delete artifacts[mockArtifact.id]
      artifactsStore.set(artifacts)
      
      expect(eventHandler).toHaveBeenCalledWith(mockArtifact.id)
    })

    it('should emit artifact:content_changed event', () => {
      const eventHandler = jest.fn()
      storeEvents.on('store:artifact:content_changed', eventHandler)
      
      const newContent = 'Updated content'
      const source = 'agent-1'
      
      // Simulate content change
      storeEvents.emit('store:artifact:content_changed', mockArtifact.id, newContent, source)
      
      expect(eventHandler).toHaveBeenCalledWith(mockArtifact.id, newContent, source)
    })

    it('should emit selection:artifact:changed event', () => {
      const eventHandler = jest.fn()
      storeEvents.on('selection:artifact:changed', eventHandler)
      
      const previousId = 'previous-artifact'
      activeArtifactId.set(previousId)
      activeArtifactId.set(mockArtifact.id)
      
      expect(eventHandler).toHaveBeenCalledWith(mockArtifact.id, previousId)
    })

    it('should emit changes:suggested event', () => {
      const eventHandler = jest.fn()
      storeEvents.on('changes:suggested', eventHandler)
      
      storeEvents.emit('changes:suggested', mockArtifact.id, mockPendingChange)
      
      expect(eventHandler).toHaveBeenCalledWith(mockArtifact.id, mockPendingChange)
    })

    it('should emit changes:applied event', () => {
      const eventHandler = jest.fn()
      storeEvents.on('changes:applied', eventHandler)
      
      storeEvents.emit('changes:applied', mockArtifact.id, mockPendingChange.id)
      
      expect(eventHandler).toHaveBeenCalledWith(mockArtifact.id, mockPendingChange.id)
    })

    it('should emit changes:rejected event', () => {
      const eventHandler = jest.fn()
      storeEvents.on('changes:rejected', eventHandler)
      
      storeEvents.emit('changes:rejected', mockArtifact.id, mockPendingChange.id)
      
      expect(eventHandler).toHaveBeenCalledWith(mockArtifact.id, mockPendingChange.id)
    })
  })

  describe('Reactive Updates and Subscriptions', () => {
    it('should trigger computed updates when store changes', () => {
      const computedCallback = jest.fn()
      computedStores.artifactList.subscribe(computedCallback)
      
      artifactsStore.setKey(mockArtifact.id, mockArtifact)
      
      expect(computedCallback).toHaveBeenCalled()
      const artifactList = computedCallback.mock.calls[0][0]
      expect(artifactList).toContain(
        expect.objectContaining({ id: mockArtifact.id })
      )
    })

    it('should update active artifact when selection changes', () => {
      artifactsStore.setKey(mockArtifact.id, mockArtifact)
      
      const activeArtifactCallback = jest.fn()
      computedStores.activeArtifact.subscribe(activeArtifactCallback)
      
      activeArtifactId.set(mockArtifact.id)
      
      expect(activeArtifactCallback).toHaveBeenCalledWith(mockArtifact)
    })

    it('should update pending changes when artifacts change', () => {
      const changesCallback = jest.fn()
      computedStores.allPendingChanges.subscribe(changesCallback)
      
      const artifactWithChanges = {
        ...mockArtifact,
        pendingChanges: [mockPendingChange]
      }
      
      artifactsStore.setKey(mockArtifact.id, artifactWithChanges)
      
      expect(changesCallback).toHaveBeenCalled()
    })
  })

  describe('Error Handling and Edge Cases', () => {
    it('should handle operations on non-existent artifacts gracefully', async () => {
      await expect(
        artifactActions.updateArtifact('non-existent', { name: 'Updated' })
      ).rejects.toThrow()
      
      expect(artifactActions.getArtifact('non-existent')).toBeNull()
    })

    it('should validate artifact content based on type', async () => {
      // JSON type should validate JSON content
      await expect(
        artifactActions.createArtifact('Invalid JSON', 'json', 'invalid json content')
      ).rejects.toThrow(/invalid json/i)
    })

    it('should handle concurrent modifications', async () => {
      artifactsStore.setKey(mockArtifact.id, mockArtifact)
      
      // Simulate concurrent modifications
      const promise1 = artifactActions.updateContent(mockArtifact.id, 'Update 1', 'user')
      const promise2 = artifactActions.updateContent(mockArtifact.id, 'Update 2', 'agent-1')
      
      await Promise.all([promise1, promise2])
      
      // Last update should win or conflict resolution should occur
      const artifacts = artifactsStore.get()
      expect(artifacts[mockArtifact.id].content).toMatch(/Update [12]/)
    })

    it('should prevent duplicate pending changes', async () => {
      await artifactActions.addPendingChange(mockArtifact.id, mockPendingChange)
      
      // Adding same change again should not create duplicate
      await artifactActions.addPendingChange(mockArtifact.id, mockPendingChange)
      
      const artifacts = artifactsStore.get()
      expect(artifacts[mockArtifact.id].pendingChanges).toHaveLength(1)
    })

    it('should handle storage failures gracefully', async () => {
      persistenceLayer.save = jest.fn().mockRejectedValue(new Error('Storage full'))
      
      await expect(
        artifactActions.saveArtifact(mockArtifact.id)
      ).rejects.toThrow('Storage full')
      
      // Artifact should remain dirty if save fails
      const artifacts = artifactsStore.get()
      expect(artifacts[mockArtifact.id].isDirty).toBe(true)
    })

    it('should validate pending change conflicts', async () => {
      const conflictingChange: PendingChange = {
        ...mockPendingChange,
        id: 'conflict-change',
        change: {
          type: 'replace',
          position: { line: 1, column: 0 }, // Same position as mockPendingChange
          content: 'Different content',
          oldContent: '# Test Content'
        }
      }
      
      await artifactActions.addPendingChange(mockArtifact.id, mockPendingChange)
      
      // Adding conflicting change should warn or merge
      await expect(
        artifactActions.addPendingChange(mockArtifact.id, conflictingChange)
      ).resolves.not.toThrow()
      
      const artifacts = artifactsStore.get()
      expect(artifacts[mockArtifact.id].pendingChanges!.length).toBeGreaterThanOrEqual(1)
    })
  })
})