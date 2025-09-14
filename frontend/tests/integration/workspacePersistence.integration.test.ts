/**
 * T023: Workspace Persistence and Loading Integration Test
 * 
 * Tests the complete workspace persistence workflow as described in quickstart.md Scenario 6.
 * This test validates the full user journey from auto-save functionality to workspace
 * export/import and browser refresh persistence, ensuring complete data integrity.
 * 
 * MUST FAIL: Components and services don't exist yet (TDD methodology).
 */

import { mount } from '@vue/test-utils'
import { beforeEach, describe, expect, it, jest } from '@jest/globals'
import { nextTick } from 'vue'

// These imports will fail until components are implemented
import WorkspaceOverview from '@/components/WorkspaceOverview.vue'
import WorkspaceSettings from '@/components/WorkspaceSettings.vue'
import ImportWorkspaceModal from '@/components/ImportWorkspaceModal.vue'
import ArtifactEditor from '@/components/ArtifactEditor.vue'
import AgentCreatorModal from '@/components/AgentCreatorModal.vue'
import StorageIndicator from '@/components/StorageIndicator.vue'

// Store imports that will fail until implemented
import { workspaceStore } from '@/stores/workspaceStore'
import { agentsStore } from '@/stores/agentsStore'
import { artifactsStore } from '@/stores/artifactsStore'
import { chatSessionsStore } from '@/stores/chatSessionsStore'
import { relationshipsStore } from '@/stores/relationshipsStore'

// Service imports that will fail until implemented
import { persistenceService } from '@/services/persistenceService'
import { storageService } from '@/services/storageService'
import { exportService } from '@/services/exportService'
import { importService } from '@/services/importService'

// Types that will fail until implemented
import type { WorkspaceData, WorkspaceExport } from '@/types/workspace'
import type { Agent } from '@/types/agent'
import type { Artifact } from '@/types/artifact'
import type { ChatSession } from '@/types/chat'
import type { AgentRelationship } from '@/types/relationship'

// Mock browser APIs
const mockLocalStorage = {
  data: new Map(),
  getItem: jest.fn((key: string) => mockLocalStorage.data.get(key) || null),
  setItem: jest.fn((key: string, value: string) => mockLocalStorage.data.set(key, value)),
  removeItem: jest.fn((key: string) => mockLocalStorage.data.delete(key)),
  clear: jest.fn(() => mockLocalStorage.data.clear())
}

const mockFileDownload = jest.fn()
const mockFileReader = {
  readAsText: jest.fn(),
  result: '',
  onload: null as any,
  onerror: null as any
}

describe('Workspace Persistence and Loading Integration', () => {
  let workspaceWrapper: any
  let mockWorkspaceData: WorkspaceData
  let originalLocalStorage: Storage
  let originalURL: typeof URL

  beforeEach(() => {
    // Mock localStorage
    originalLocalStorage = window.localStorage
    Object.defineProperty(window, 'localStorage', {
      value: mockLocalStorage,
      writable: true
    })
    
    // Mock URL.createObjectURL for file downloads
    originalURL = window.URL
    Object.defineProperty(window, 'URL', {
      value: {
        ...originalURL,
        createObjectURL: jest.fn(() => 'blob:mock-url'),
        revokeObjectURL: jest.fn()
      },
      writable: true
    })
    
    // Mock file download
    jest.spyOn(document, 'createElement').mockImplementation((tagName: string) => {
      if (tagName === 'a') {
        const element = {
          click: mockFileDownload,
          setAttribute: jest.fn(),
          style: {},
          href: '',
          download: ''
        }
        return element as any
      }
      return document.createElement(tagName)
    })
    
    // Reset all stores
    workspaceStore.reset()
    agentsStore.agents.set([])
    artifactsStore.artifacts.set([])
    chatSessionsStore.sessions.set([])
    relationshipsStore.relationships.set([])
    
    // Mock workspace data
    mockWorkspaceData = {
      version: '1.0.0',
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
      agents: [
        {
          id: 'agent-1',
          name: 'Test Writer',
          template: { id: 'writer', name: 'Writer' },
          status: 'idle',
          color: '#4F46E5',
          capabilities: ['writing'],
          instructions: 'Test instructions',
          createdAt: new Date().toISOString(),
          updatedAt: new Date().toISOString()
        }
      ],
      artifacts: [
        {
          id: 'artifact-1',
          name: 'Test Document',
          type: 'markdown',
          content: '# Test Content',
          version: 1,
          createdAt: new Date().toISOString(),
          updatedAt: new Date().toISOString(),
          versionHistory: [
            {
              version: 1,
              content: '# Test Content',
              timestamp: new Date().toISOString(),
              author: 'user'
            }
          ]
        }
      ],
      relationships: [],
      chatSessions: [
        {
          id: 'chat-1',
          agentId: 'agent-1',
          messages: [
            {
              id: 'msg-1',
              content: 'Hello',
              sender: 'user',
              timestamp: new Date().toISOString(),
              type: 'text'
            }
          ],
          createdAt: new Date().toISOString(),
          updatedAt: new Date().toISOString()
        }
      ],
      settings: {
        autoSaveInterval: 5000,
        theme: 'light',
        debugMode: false
      }
    }
    
    // Mock persistence service
    jest.spyOn(persistenceService, 'saveWorkspace').mockResolvedValue(undefined)
    jest.spyOn(persistenceService, 'loadWorkspace').mockResolvedValue(mockWorkspaceData)
    jest.spyOn(storageService, 'getStorageInfo').mockReturnValue({
      used: 1024 * 1024, // 1MB
      available: 5 * 1024 * 1024, // 5MB
      total: 10 * 1024 * 1024, // 10MB
      percentage: 10
    })
    
    // Mount workspace
    workspaceWrapper = mount(WorkspaceOverview, {
      global: {
        mocks: {
          $router: {
            push: jest.fn(),
            currentRoute: { value: { name: 'agents' } }
          }
        }
      }
    })
  })

  afterEach(() => {
    // Restore original implementations
    window.localStorage = originalLocalStorage
    window.URL = originalURL
    jest.restoreAllMocks()
    mockLocalStorage.data.clear()
  })

  it('should handle auto-save functionality correctly', async () => {
    // Step 1: Verify Auto-Save Functionality
    // Create an artifact to edit
    await this.createTestArtifact()
    
    const artifactEditor = workspaceWrapper.findComponent(ArtifactEditor)
    expect(artifactEditor.exists()).toBe(true)
    
    // Verify auto-save is enabled by default
    expect(artifactEditor.vm.autoSaveEnabled).toBe(true)
    expect(artifactEditor.vm.autoSaveInterval).toBe(5000) // 5 seconds
    
    // Make edit without manual save
    const newContent = '# Test Content\n\nEdited content for auto-save test'
    await artifactEditor.vm.updateContent(newContent)
    await nextTick()
    
    // Verify unsaved changes indicator
    const unsavedIndicator = artifactEditor.find('[data-testid="unsaved-changes-indicator"]')
    expect(unsavedIndicator.isVisible()).toBe(true)
    
    // Wait for auto-save interval (mocked to trigger faster)
    jest.advanceTimersByTime(5000)
    await nextTick()
    
    // Verify auto-save indicator shows "Saving..."
    const autoSaveIndicator = artifactEditor.find('[data-testid="auto-save-indicator"]')
    expect(autoSaveIndicator.exists()).toBe(true)
    expect(autoSaveIndicator.text()).toContain('Saving...')
    
    // Wait for save completion
    await new Promise(resolve => setTimeout(resolve, 100))
    await nextTick()
    
    // Verify auto-save completion
    expect(autoSaveIndicator.text()).toContain('Saved')
    expect(unsavedIndicator.isVisible()).toBe(false)
    
    // Check browser localStorage to confirm data persisted
    expect(mockLocalStorage.setItem).toHaveBeenCalledWith(
      'artifactor:workspace',
      expect.stringContaining(newContent)
    )
    
    // Verify persistence service was called
    expect(persistenceService.saveWorkspace).toHaveBeenCalled()
  })

  it('should handle workspace export functionality', async () => {
    // Step 2: Test Workspace Export
    // Set up workspace with test data
    agentsStore.agents.set(mockWorkspaceData.agents)
    artifactsStore.artifacts.set(mockWorkspaceData.artifacts)
    chatSessionsStore.sessions.set(mockWorkspaceData.chatSessions)
    relationshipsStore.relationships.set(mockWorkspaceData.relationships)
    
    // Click workspace settings menu
    const settingsButton = workspaceWrapper.find('[data-testid="workspace-settings-button"]')
    expect(settingsButton.exists()).toBe(true)
    
    await settingsButton.trigger('click')
    await nextTick()
    
    // Verify settings dropdown appears
    const settingsDropdown = workspaceWrapper.find('[data-testid="workspace-settings-dropdown"]')
    expect(settingsDropdown.exists()).toBe(true)
    expect(settingsDropdown.isVisible()).toBe(true)
    
    // Select "Export Workspace"
    const exportButton = settingsDropdown.find('[data-testid="export-workspace-button"]')
    expect(exportButton.exists()).toBe(true)
    expect(exportButton.text()).toBe('Export Workspace')
    
    await exportButton.trigger('click')
    await nextTick()
    
    // Verify JSON file downloads with current date
    expect(mockFileDownload).toHaveBeenCalled()
    
    // Verify download filename includes current date
    const downloadElement = document.createElement.mock.results[0].value
    expect(downloadElement.download).toMatch(/artifactor-workspace-\d{4}-\d{2}-\d{2}\.json/)
    
    // Parse the exported data to verify content
    const exportedData = JSON.parse(downloadElement.href.replace('data:application/json;charset=utf-8,', ''))
    
    // Verify all data is included in export
    expect(exportedData.agents).toHaveLength(mockWorkspaceData.agents.length)
    expect(exportedData.artifacts).toHaveLength(mockWorkspaceData.artifacts.length)
    expect(exportedData.chatSessions).toHaveLength(mockWorkspaceData.chatSessions.length)
    expect(exportedData.relationships).toHaveLength(mockWorkspaceData.relationships.length)
    
    // Verify agent data integrity
    expect(exportedData.agents[0].name).toBe('Test Writer')
    expect(exportedData.agents[0].template.name).toBe('Writer')
    expect(exportedData.agents[0].capabilities).toContain('writing')
    
    // Verify artifact data with version history
    expect(exportedData.artifacts[0].name).toBe('Test Document')
    expect(exportedData.artifacts[0].content).toBe('# Test Content')
    expect(exportedData.artifacts[0].versionHistory).toHaveLength(1)
    expect(exportedData.artifacts[0].versionHistory[0].version).toBe(1)
    
    // Verify chat session history
    expect(exportedData.chatSessions[0].agentId).toBe('agent-1')
    expect(exportedData.chatSessions[0].messages).toHaveLength(1)
    expect(exportedData.chatSessions[0].messages[0].content).toBe('Hello')
    
    // Verify metadata
    expect(exportedData.version).toBeDefined()
    expect(exportedData.createdAt).toBeDefined()
    expect(exportedData.updatedAt).toBeDefined()
  })

  it('should handle browser refresh and data persistence', async () => {
    // Step 3: Simulate Browser Refresh
    // Set up workspace data
    agentsStore.agents.set(mockWorkspaceData.agents)
    artifactsStore.artifacts.set(mockWorkspaceData.artifacts)
    chatSessionsStore.sessions.set(mockWorkspaceData.chatSessions)
    relationshipsStore.relationships.set(mockWorkspaceData.relationships)
    
    // Save to localStorage
    await persistenceService.saveWorkspace(mockWorkspaceData)
    
    // Simulate browser refresh by remounting component
    workspaceWrapper.unmount()
    
    // Clear stores to simulate fresh page load
    agentsStore.agents.set([])
    artifactsStore.artifacts.set([])
    chatSessionsStore.sessions.set([])
    relationshipsStore.relationships.set([])
    
    // Remount workspace (simulates page refresh)
    workspaceWrapper = mount(WorkspaceOverview, {
      global: {
        mocks: {
          $router: {
            push: jest.fn(),
            currentRoute: { value: { name: 'agents' } }
          }
        }
      }
    })
    
    // Wait for data loading
    await nextTick()
    await new Promise(resolve => setTimeout(resolve, 100))
    
    // Verify all data loads correctly
    const loadedAgents = agentsStore.agents.get()
    expect(loadedAgents.length).toBe(1)
    expect(loadedAgents[0].name).toBe('Test Writer')
    expect(loadedAgents[0].template.name).toBe('Writer')
    
    const loadedArtifacts = artifactsStore.artifacts.get()
    expect(loadedArtifacts.length).toBe(1)
    expect(loadedArtifacts[0].name).toBe('Test Document')
    expect(loadedArtifacts[0].content).toBe('# Test Content')
    
    const loadedSessions = chatSessionsStore.sessions.get()
    expect(loadedSessions.length).toBe(1)
    expect(loadedSessions[0].agentId).toBe('agent-1')
    expect(loadedSessions[0].messages[0].content).toBe('Hello')
    
    // Verify UI reflects loaded data
    // Check agent list
    const agentItems = workspaceWrapper.findAll('[data-testid="agent-item"]')
    expect(agentItems.length).toBe(1)
    expect(agentItems[0].text()).toContain('Test Writer')
    
    // Check artifact list
    workspaceWrapper.vm.currentView = 'artifacts'
    await nextTick()
    
    const artifactItems = workspaceWrapper.findAll('[data-testid="artifact-item"]')
    expect(artifactItems.length).toBe(1)
    expect(artifactItems[0].text()).toContain('Test Document')
    
    // Check graph view (should show relationships)
    workspaceWrapper.vm.currentView = 'graph'
    await nextTick()
    
    const graphNodes = workspaceWrapper.findAll('[data-testid="graph-node"]')
    expect(graphNodes.length).toBe(1) // One agent node
  })

  it('should handle workspace import functionality', async () => {
    // Step 4: Test Workspace Import
    // Create new artifact to test import overwrites existing data
    await this.createTestArtifact('Test Import', 'Initial content before import')
    
    // Verify initial state
    expect(agentsStore.agents.get().length).toBe(1)
    expect(artifactsStore.artifacts.get().length).toBe(1)
    
    // Export current workspace to get proper format
    const currentWorkspace = workspaceStore.exportWorkspace()
    const exportedWorkspaceJson = JSON.stringify(currentWorkspace)
    
    // Clear all data to simulate fresh install
    agentsStore.agents.set([])
    artifactsStore.artifacts.set([])
    chatSessionsStore.sessions.set([])
    relationshipsStore.relationships.set([])
    mockLocalStorage.clear()
    
    // Verify cleared state
    expect(agentsStore.agents.get().length).toBe(0)
    expect(artifactsStore.artifacts.get().length).toBe(0)
    
    // Open workspace settings
    const settingsButton = workspaceWrapper.find('[data-testid="workspace-settings-button"]')
    await settingsButton.trigger('click')
    await nextTick()
    
    const settingsDropdown = workspaceWrapper.find('[data-testid="workspace-settings-dropdown"]')
    const importButton = settingsDropdown.find('[data-testid="import-workspace-button"]')
    
    expect(importButton.exists()).toBe(true)
    expect(importButton.text()).toBe('Import Workspace')
    
    await importButton.trigger('click')
    await nextTick()
    
    // Verify import modal opens
    const importModal = workspaceWrapper.findComponent(ImportWorkspaceModal)
    expect(importModal.exists()).toBe(true)
    expect(importModal.vm.isVisible).toBe(true)
    
    // Simulate file selection
    const fileInput = importModal.find('[data-testid="workspace-file-input"]')
    expect(fileInput.exists()).toBe(true)
    
    // Mock file upload
    const mockFile = new File([exportedWorkspaceJson], 'workspace.json', {
      type: 'application/json'
    })
    
    // Trigger file selection
    Object.defineProperty(fileInput.element, 'files', {
      value: [mockFile],
      writable: false
    })
    
    await fileInput.trigger('change')
    await nextTick()
    
    // Verify file preview shows
    const filePreview = importModal.find('[data-testid="import-file-preview"]')
    expect(filePreview.exists()).toBe(true)
    expect(filePreview.text()).toContain('workspace.json')
    
    // Mock FileReader for import
    mockFileReader.result = exportedWorkspaceJson
    mockFileReader.onload = null
    
    // Confirm import
    const confirmImportButton = importModal.find('[data-testid="confirm-import-button"]')
    expect(confirmImportButton.exists()).toBe(true)
    
    await confirmImportButton.trigger('click')
    
    // Simulate FileReader completion
    if (mockFileReader.onload) {
      mockFileReader.onload({ target: { result: exportedWorkspaceJson } } as any)
    }
    
    await nextTick()
    await new Promise(resolve => setTimeout(resolve, 100))
    
    // Verify all original data is restored
    const restoredAgents = agentsStore.agents.get()
    expect(restoredAgents.length).toBe(1)
    expect(restoredAgents[0].name).toBe('Test Writer')
    expect(restoredAgents[0].template.name).toBe('Writer')
    expect(restoredAgents[0].capabilities).toContain('writing')
    
    const restoredArtifacts = artifactsStore.artifacts.get()
    expect(restoredArtifacts.length).toBe(1)
    expect(restoredArtifacts[0].name).toBe('Test Document')
    expect(restoredArtifacts[0].content).toBe('# Test Content')
    
    const restoredSessions = chatSessionsStore.sessions.get()
    expect(restoredSessions.length).toBe(1)
    expect(restoredSessions[0].agentId).toBe('agent-1')
    expect(restoredSessions[0].messages[0].content).toBe('Hello')
    
    // Verify import modal closes
    expect(importModal.vm.isVisible).toBe(false)
    
    // Verify success notification
    const successNotification = workspaceWrapper.find('[data-testid="import-success-notification"]')
    expect(successNotification.exists()).toBe(true)
    expect(successNotification.text()).toContain('Workspace imported successfully')
  })

  it('should handle storage quota and management', async () => {
    // Test storage quota monitoring
    const storageIndicator = workspaceWrapper.findComponent(StorageIndicator)
    expect(storageIndicator.exists()).toBe(true)
    
    // Verify initial storage info display
    expect(storageIndicator.vm.storageInfo.percentage).toBe(10)
    expect(storageIndicator.find('[data-testid="storage-percentage"]').text()).toContain('10%')
    
    // Mock high storage usage
    jest.spyOn(storageService, 'getStorageInfo').mockReturnValue({
      used: 9 * 1024 * 1024, // 9MB
      available: 1 * 1024 * 1024, // 1MB
      total: 10 * 1024 * 1024, // 10MB
      percentage: 90
    })
    
    // Trigger storage check
    await storageIndicator.vm.updateStorageInfo()
    await nextTick()
    
    // Verify warning appears for high usage
    const storageWarning = workspaceWrapper.find('[data-testid="storage-warning"]')
    expect(storageWarning.exists()).toBe(true)
    expect(storageWarning.text()).toContain('Storage space low')
    expect(storageWarning.text()).toContain('Consider exporting and clearing old data')
    
    // Mock quota exceeded
    jest.spyOn(storageService, 'getStorageInfo').mockReturnValue({
      used: 10 * 1024 * 1024, // 10MB
      available: 0, // 0MB
      total: 10 * 1024 * 1024, // 10MB
      percentage: 100
    })
    
    await storageIndicator.vm.updateStorageInfo()
    await nextTick()
    
    // Verify quota exceeded handling
    const quotaError = workspaceWrapper.find('[data-testid="storage-quota-error"]')
    expect(quotaError.exists()).toBe(true)
    expect(quotaError.text()).toContain('Storage quota exceeded')
    
    // Verify auto-save is disabled
    const artifactEditor = workspaceWrapper.findComponent(ArtifactEditor)
    if (artifactEditor.exists()) {
      expect(artifactEditor.vm.autoSaveEnabled).toBe(false)
    }
    
    // Verify graceful degradation message
    const degradationMessage = workspaceWrapper.find('[data-testid="graceful-degradation-message"]')
    expect(degradationMessage.exists()).toBe(true)
    expect(degradationMessage.text()).toContain('Auto-save disabled due to storage limitations')
  })

  it('should handle import/export error scenarios', async () => {
    // Test invalid import file
    const settingsButton = workspaceWrapper.find('[data-testid="workspace-settings-button"]')
    await settingsButton.trigger('click')
    await nextTick()
    
    const importButton = workspaceWrapper.find('[data-testid="import-workspace-button"]')
    await importButton.trigger('click')
    await nextTick()
    
    const importModal = workspaceWrapper.findComponent(ImportWorkspaceModal)
    const fileInput = importModal.find('[data-testid="workspace-file-input"]')
    
    // Mock invalid JSON file
    const invalidFile = new File(['invalid json content'], 'invalid.json', {
      type: 'application/json'
    })
    
    Object.defineProperty(fileInput.element, 'files', {
      value: [invalidFile],
      writable: false
    })
    
    await fileInput.trigger('change')
    await nextTick()
    
    // Simulate FileReader with invalid content
    mockFileReader.result = 'invalid json content'
    if (mockFileReader.onload) {
      mockFileReader.onload({ target: { result: 'invalid json content' } } as any)
    }
    
    await nextTick()
    
    // Verify error handling
    const importError = importModal.find('[data-testid="import-error-message"]')
    expect(importError.exists()).toBe(true)
    expect(importError.text()).toContain('Invalid workspace file format')
    
    // Test export failure
    jest.spyOn(exportService, 'exportWorkspace').mockRejectedValue(new Error('Export failed'))
    
    const exportButton = workspaceWrapper.find('[data-testid="export-workspace-button"]')
    await exportButton.trigger('click')
    await nextTick()
    
    // Verify export error notification
    const exportError = workspaceWrapper.find('[data-testid="export-error-notification"]')
    expect(exportError.exists()).toBe(true)
    expect(exportError.text()).toContain('Failed to export workspace')
  })

  it('should handle workspace version compatibility', async () => {
    // Test import of older workspace version
    const oldVersionWorkspace = {
      ...mockWorkspaceData,
      version: '0.9.0' // Older version
    }
    
    // Mock version migration
    jest.spyOn(importService, 'migrateWorkspace').mockResolvedValue(mockWorkspaceData)
    
    const importModal = workspaceWrapper.findComponent(ImportWorkspaceModal)
    
    // Simulate import of old version
    mockFileReader.result = JSON.stringify(oldVersionWorkspace)
    if (mockFileReader.onload) {
      mockFileReader.onload({ target: { result: JSON.stringify(oldVersionWorkspace) } } as any)
    }
    
    await nextTick()
    
    // Verify migration warning
    const migrationWarning = importModal.find('[data-testid="migration-warning"]')
    expect(migrationWarning.exists()).toBe(true)
    expect(migrationWarning.text()).toContain('This workspace will be migrated to the current version')
    
    // Verify migration service was called
    expect(importService.migrateWorkspace).toHaveBeenCalledWith(oldVersionWorkspace)
  })

  // Helper method for creating test artifact
  async createTestArtifact(name = 'Test Document', content = '# Test Content') {
    const createButton = workspaceWrapper.find('[data-testid="create-artifact-button"]')
    await createButton.trigger('click')
    await nextTick()
    
    const creatorModal = workspaceWrapper.findComponent(AgentCreatorModal)
    await creatorModal.find('[data-testid="artifact-name-input"]').setValue(name)
    await creatorModal.find('[data-testid="artifact-content-textarea"]').setValue(content)
    
    const submitButton = creatorModal.find('[data-testid="create-artifact-submit"]')
    await submitButton.trigger('click')
    await nextTick()
  }
})