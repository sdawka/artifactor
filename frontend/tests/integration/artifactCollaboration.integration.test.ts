/**
 * T021: Artifact Editing and Agent Collaboration Integration Test
 * 
 * Tests the complete artifact collaboration workflow as described in quickstart.md 
 * Scenarios 2 and 5. This test validates the full user journey from artifact creation
 * and editing to real-time agent collaboration with live feedback and suggestions.
 * 
 * MUST FAIL: Components and services don't exist yet (TDD methodology).
 */

import { mount } from '@vue/test-utils'
import { beforeEach, describe, expect, it, jest } from '@jest/globals'
import { nextTick } from 'vue'

// These imports will fail until components are implemented
import WorkspaceOverview from '@/components/WorkspaceOverview.vue'
import ArtifactEditor from '@/components/ArtifactEditor.vue'
import ArtifactList from '@/components/ArtifactList.vue'
import ArtifactCreatorModal from '@/components/ArtifactCreatorModal.vue'
import VersionHistory from '@/components/VersionHistory.vue'
import PendingChanges from '@/components/PendingChanges.vue'
import ChangeHistory from '@/components/ChangeHistory.vue'
import AgentSidebar from '@/components/AgentSidebar.vue'

// Store imports that will fail until implemented
import { artifactsStore } from '@/stores/artifactsStore'
import { agentsStore } from '@/stores/agentsStore'
import { collaborationStore } from '@/stores/collaborationStore'
import { workspaceStore } from '@/stores/workspaceStore'

// Service imports that will fail until implemented
import { artifactorService } from '@/services/artifactorService'
import { collaborationService } from '@/services/collaborationService'

// Types that will fail until implemented
import type { Artifact, ArtifactType, ArtifactVersion } from '@/types/artifact'
import type { Agent } from '@/types/agent'
import type { AgentSuggestion, ChangeType, ConfidenceLevel } from '@/types/collaboration'

describe('Artifact Editing and Collaboration Integration', () => {
  let workspaceWrapper: any
  let mockAgents: Agent[]
  let mockArtifactorService: any

  beforeEach(() => {
    // Reset all stores
    artifactsStore.artifacts.set([])
    agentsStore.agents.set([])
    collaborationStore.pendingSuggestions.set([])
    workspaceStore.currentView.set('artifacts')
    
    // Mock agents
    mockAgents = [
      {
        id: 'agent-writer-1',
        name: 'My First Writer',
        template: { id: 'document-writer', name: 'Document Writer' },
        status: 'idle',
        color: '#4F46E5',
        capabilities: ['writing', 'editing', 'formatting'],
        instructions: 'Focus on clear, professional writing',
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString()
      },
      {
        id: 'agent-reviewer-1',
        name: 'Code Quality Assistant',
        template: { id: 'code-reviewer', name: 'Code Reviewer' },
        status: 'idle',
        color: '#10B981',
        capabilities: ['review', 'security', 'best-practices'],
        instructions: 'Review code for best practices and security',
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString()
      }
    ]
    
    agentsStore.agents.set(mockAgents)
    
    // Mock artifactor service
    mockArtifactorService = {
      processEdit: jest.fn(),
      generateSuggestions: jest.fn(),
      applyChanges: jest.fn()
    }
    
    jest.spyOn(artifactorService, 'processEdit').mockImplementation(mockArtifactorService.processEdit)
    jest.spyOn(collaborationService, 'processAgentSuggestions').mockResolvedValue([])
    
    // Mount workspace
    workspaceWrapper = mount(WorkspaceOverview, {
      global: {
        mocks: {
          $router: {
            push: jest.fn(),
            currentRoute: { value: { name: 'artifacts' } }
          }
        }
      }
    })
  })

  it('should complete the artifact creation and editing workflow', async () => {
    // Step 1: Create New Artifact
    // Navigate to Artifacts view (should be default)
    expect(workspaceWrapper.vm.currentView).toBe('artifacts')
    
    // Click "Create New Artifact" button
    const createArtifactButton = workspaceWrapper.find('[data-testid="create-artifact-button"]')
    expect(createArtifactButton.exists()).toBe(true)
    expect(createArtifactButton.text()).toBe('Create New Artifact')
    
    await createArtifactButton.trigger('click')
    await nextTick()
    
    // Verify artifact creator modal opens
    const artifactCreatorModal = workspaceWrapper.findComponent(ArtifactCreatorModal)
    expect(artifactCreatorModal.exists()).toBe(true)
    expect(artifactCreatorModal.vm.isVisible).toBe(true)
    
    // Set artifact properties
    const typeSelect = artifactCreatorModal.find('[data-testid="artifact-type-select"]')
    await typeSelect.setValue('markdown')
    
    const nameInput = artifactCreatorModal.find('[data-testid="artifact-name-input"]')
    await nameInput.setValue('Project Documentation')
    
    const initialContent = `# Project Overview

This document outlines the key objectives and requirements.

## Goals
- Define project scope
- Establish timeline`

    const contentTextarea = artifactCreatorModal.find('[data-testid="artifact-content-textarea"]')
    await contentTextarea.setValue(initialContent)

    // Step 2: Save and Verify Artifact
    const createButton = artifactCreatorModal.find('[data-testid="create-artifact-submit"]')
    await createButton.trigger('click')
    await nextTick()
    
    // Verify modal closes
    expect(artifactCreatorModal.vm.isVisible).toBe(false)
    
    // Verify artifact appears in artifact list
    const artifactList = workspaceWrapper.findComponent(ArtifactList)
    expect(artifactList.exists()).toBe(true)
    
    const artifactItems = artifactList.findAll('[data-testid="artifact-item"]')
    expect(artifactItems.length).toBe(1)
    
    const artifactItem = artifactItems[0]
    expect(artifactItem.text()).toContain('Project Documentation')
    expect(artifactItem.text()).toContain('markdown')
    
    // Verify artifact is selected and opens in editor
    expect(artifactItem.classes()).toContain('selected')
    
    const artifactEditor = workspaceWrapper.findComponent(ArtifactEditor)
    expect(artifactEditor.exists()).toBe(true)
    expect(artifactEditor.vm.artifact.name).toBe('Project Documentation')
    
    // Verify content is displayed with markdown syntax highlighting
    const editorContent = artifactEditor.find('[data-testid="editor-content"]')
    expect(editorContent.exists()).toBe(true)
    
    const syntaxHighlighting = editorContent.find('.syntax-highlight')
    expect(syntaxHighlighting.exists()).toBe(true)

    // Step 3: Edit Artifact Content
    const newSection = `

## Team Structure
- Project Manager: [TBD]  
- Lead Developer: [TBD]
- QA Engineer: [TBD]`

    // Add new section to editor
    const monacoEditor = artifactEditor.find('[data-testid="monaco-editor"]')
    expect(monacoEditor.exists()).toBe(true)
    
    // Simulate editor content change
    const updatedContent = initialContent + newSection
    await artifactEditor.vm.updateContent(updatedContent)
    await nextTick()
    
    // Verify "unsaved changes" indicator appears
    const unsavedIndicator = artifactEditor.find('[data-testid="unsaved-changes-indicator"]')
    expect(unsavedIndicator.exists()).toBe(true)
    expect(unsavedIndicator.isVisible()).toBe(true)
    expect(unsavedIndicator.text()).toContain('unsaved changes')
    
    // Press Ctrl+S to save
    await artifactEditor.trigger('keydown.ctrl.s')
    await nextTick()
    
    // Verify indicator disappears and version increments
    expect(unsavedIndicator.isVisible()).toBe(false)
    
    const versionDisplay = artifactEditor.find('[data-testid="version-display"]')
    expect(versionDisplay.text()).toContain('v2') // Should increment from v1

    // Step 4: Verify Version History
    // Click version history button
    const versionHistoryButton = artifactEditor.find('[data-testid="version-history-button"]')
    expect(versionHistoryButton.exists()).toBe(true)
    
    await versionHistoryButton.trigger('click')
    await nextTick()
    
    // Verify version history panel opens
    const versionHistory = workspaceWrapper.findComponent(VersionHistory)
    expect(versionHistory.exists()).toBe(true)
    expect(versionHistory.vm.isVisible).toBe(true)
    
    // Verify two versions are shown
    const versionItems = versionHistory.findAll('[data-testid="version-item"]')
    expect(versionItems.length).toBe(2)
    
    const version1 = versionItems[0]
    const version2 = versionItems[1]
    
    expect(version1.text()).toContain('v1')
    expect(version2.text()).toContain('v2')
    
    // Click on first version to view diff
    await version1.trigger('click')
    await nextTick()
    
    // Verify diff view shows changes
    const diffView = versionHistory.find('[data-testid="diff-view"]')
    expect(diffView.exists()).toBe(true)
    
    // Verify added content is highlighted in green
    const addedLines = diffView.findAll('[data-testid="diff-added"]')
    expect(addedLines.length).toBeGreaterThan(0)
    expect(addedLines[0].text()).toContain('Team Structure')
  })

  it('should handle real-time agent collaboration', async () => {
    // First create an artifact
    await this.createTestArtifact()
    
    // Step 1: Open Artifact for Collaborative Editing
    const artifactEditor = workspaceWrapper.findComponent(ArtifactEditor)
    expect(artifactEditor.exists()).toBe(true)
    
    // Verify agents are visible in sidebar
    const agentSidebar = workspaceWrapper.findComponent(AgentSidebar)
    expect(agentSidebar.exists()).toBe(true)
    
    const agentItems = agentSidebar.findAll('[data-testid="sidebar-agent-item"]')
    expect(agentItems.length).toBe(2)
    
    // Verify status indicators show "idle"
    for (const agentItem of agentItems) {
      const statusIndicator = agentItem.find('[data-testid="agent-status-indicator"]')
      expect(statusIndicator.text()).toBe('idle')
    }
    
    // Verify no pending changes initially
    const pendingChanges = workspaceWrapper.findComponent(PendingChanges)
    expect(pendingChanges.vm.suggestions.length).toBe(0)

    // Step 2: Make User Edit
    const newTechSection = `

## Technology Stack
- Frontend: Vue.js 3
- Backend: Node.js
- Database: PostgreSQL`

    // Mock agent processing response
    const mockSuggestions: AgentSuggestion[] = [
      {
        id: 'suggestion-1',
        agentId: 'agent-writer-1',
        agentName: 'My First Writer',
        artifactId: 'artifact-1',
        changeType: 'insert' as ChangeType,
        position: { line: 12, column: 0 },
        content: '\n### Infrastructure\n- Hosting: AWS\n- CI/CD: GitHub Actions',
        reason: 'Adding infrastructure details for completeness',
        confidence: 0.9 as ConfidenceLevel,
        timestamp: new Date().toISOString()
      },
      {
        id: 'suggestion-2',
        agentId: 'agent-reviewer-1',
        agentName: 'Code Quality Assistant',
        artifactId: 'artifact-1',
        changeType: 'replace' as ChangeType,
        position: { line: 9, column: 0 },
        oldContent: '- Backend: Node.js',
        newContent: '- Backend: Node.js with Express.js framework',
        reason: 'More specific technology specification',
        confidence: 0.75 as ConfidenceLevel,
        timestamp: new Date().toISOString()
      }
    ]
    
    jest.spyOn(collaborationService, 'processAgentSuggestions').mockResolvedValue(mockSuggestions)
    
    // Add tech section to editor
    const currentContent = artifactEditor.vm.artifact.content
    await artifactEditor.vm.updateContent(currentContent + newTechSection)
    
    // Save changes
    await artifactEditor.trigger('keydown.ctrl.s')
    await nextTick()
    
    // Verify both agents show "processing" status
    await nextTick() // Allow processing to start
    
    for (const agentItem of agentItems) {
      const statusIndicator = agentItem.find('[data-testid="agent-status-indicator"]')
      expect(statusIndicator.text()).toBe('processing')
      expect(statusIndicator.classes()).toContain('status-processing')
    }

    // Step 3: Review Agent Suggestions
    // Wait for processing to complete
    await new Promise(resolve => setTimeout(resolve, 100))
    await nextTick()
    
    // Verify "Pending Changes" panel appears with suggestions
    expect(pendingChanges.vm.suggestions.length).toBe(2)
    expect(pendingChanges.vm.isVisible).toBe(true)
    
    const suggestionItems = pendingChanges.findAll('[data-testid="suggestion-item"]')
    expect(suggestionItems.length).toBe(2)
    
    // Verify each suggestion shows required information
    const firstSuggestion = suggestionItems[0]
    
    // Agent name and confidence level
    const agentName = firstSuggestion.find('[data-testid="suggestion-agent-name"]')
    expect(agentName.text()).toBe('My First Writer')
    
    const confidenceLevel = firstSuggestion.find('[data-testid="suggestion-confidence"]')
    expect(confidenceLevel.text()).toContain('90%')
    expect(confidenceLevel.classes()).toContain('high-confidence') // >80%
    
    // Change type
    const changeType = firstSuggestion.find('[data-testid="suggestion-change-type"]')
    expect(changeType.text()).toBe('insert')
    
    // Diff preview with old/new content
    const diffPreview = firstSuggestion.find('[data-testid="suggestion-diff-preview"]')
    expect(diffPreview.exists()).toBe(true)
    expect(diffPreview.text()).toContain('Infrastructure')
    
    // Reason for suggested change
    const reason = firstSuggestion.find('[data-testid="suggestion-reason"]')
    expect(reason.text()).toContain('Adding infrastructure details for completeness')

    // Step 4: Apply and Reject Changes
    // Apply the high confidence suggestion (>80%)
    const applyButton = firstSuggestion.find('[data-testid="apply-suggestion-button"]')
    expect(applyButton.exists()).toBe(true)
    
    await applyButton.trigger('click')
    await nextTick()
    
    // Verify applied changes appear in editor
    const updatedContent = artifactEditor.vm.artifact.content
    expect(updatedContent).toContain('Infrastructure')
    expect(updatedContent).toContain('AWS')
    
    // Verify suggestion is removed from pending list
    expect(pendingChanges.vm.suggestions.length).toBe(1)
    
    // Reject the second suggestion
    const secondSuggestion = suggestionItems[1]
    const rejectButton = secondSuggestion.find('[data-testid="reject-suggestion-button"]')
    
    await rejectButton.trigger('click')
    await nextTick()
    
    // Add rejection reason
    const rejectionModal = workspaceWrapper.find('[data-testid="rejection-reason-modal"]')
    const reasonInput = rejectionModal.find('[data-testid="rejection-reason-input"]')
    await reasonInput.setValue('Too specific, keeping general for now')
    
    const confirmRejectButton = rejectionModal.find('[data-testid="confirm-reject-button"]')
    await confirmRejectButton.trigger('click')
    await nextTick()
    
    // Verify rejected suggestion is removed
    expect(pendingChanges.vm.suggestions.length).toBe(0)
    
    // Verify artifact version increments
    const versionDisplay = artifactEditor.find('[data-testid="version-display"]')
    expect(versionDisplay.text()).toContain('v3') // Applied change should increment version

    // Step 5: Verify Change History
    const changeHistoryButton = artifactEditor.find('[data-testid="change-history-button"]')
    await changeHistoryButton.trigger('click')
    await nextTick()
    
    const changeHistory = workspaceWrapper.findComponent(ChangeHistory)
    expect(changeHistory.exists()).toBe(true)
    
    const historyEntries = changeHistory.findAll('[data-testid="history-entry"]')
    expect(historyEntries.length).toBe(3) // user edit, applied suggestion, rejected suggestion
    
    // Verify entries show source and timestamp
    const userEdit = historyEntries[0]
    expect(userEdit.find('[data-testid="change-source"]').text()).toBe('user')
    expect(userEdit.find('[data-testid="change-timestamp"]').exists()).toBe(true)
    
    const appliedSuggestion = historyEntries[1]
    expect(appliedSuggestion.find('[data-testid="change-source"]').text()).toBe('agent-writer-1')
    expect(appliedSuggestion.find('[data-testid="change-action"]').text()).toBe('applied')
    
    const rejectedSuggestion = historyEntries[2]
    expect(rejectedSuggestion.find('[data-testid="change-source"]').text()).toBe('agent-reviewer-1')
    expect(rejectedSuggestion.find('[data-testid="change-action"]').text()).toBe('rejected')
    
    // Click on history item to see diff
    await appliedSuggestion.trigger('click')
    await nextTick()
    
    const historyDiff = changeHistory.find('[data-testid="history-diff-view"]')
    expect(historyDiff.exists()).toBe(true)
    expect(historyDiff.text()).toContain('Infrastructure')
  })

  it('should handle concurrent agent processing', async () => {
    await this.createTestArtifact()
    
    const artifactEditor = workspaceWrapper.findComponent(ArtifactEditor)
    
    // Make rapid changes to trigger concurrent processing
    await artifactEditor.vm.updateContent('# Rapid Change 1')
    await artifactEditor.trigger('keydown.ctrl.s')
    
    await artifactEditor.vm.updateContent('# Rapid Change 2')
    await artifactEditor.trigger('keydown.ctrl.s')
    
    await artifactEditor.vm.updateContent('# Rapid Change 3')
    await artifactEditor.trigger('keydown.ctrl.s')
    
    // Verify all agents show processing
    const agentSidebar = workspaceWrapper.findComponent(AgentSidebar)
    const agentItems = agentSidebar.findAll('[data-testid="sidebar-agent-item"]')
    
    for (const agentItem of agentItems) {
      const statusIndicator = agentItem.find('[data-testid="agent-status-indicator"]')
      expect(['processing', 'queued']).toContain(statusIndicator.text())
    }
    
    // Verify processing queue indicator
    const processingQueue = workspaceWrapper.find('[data-testid="processing-queue-indicator"]')
    expect(processingQueue.exists()).toBe(true)
    expect(processingQueue.text()).toContain('3 pending')
  })

  it('should handle agent processing errors gracefully', async () => {
    await this.createTestArtifact()
    
    // Mock processing error
    jest.spyOn(collaborationService, 'processAgentSuggestions').mockRejectedValue(new Error('Processing failed'))
    
    const artifactEditor = workspaceWrapper.findComponent(ArtifactEditor)
    
    // Make edit that will trigger error
    await artifactEditor.vm.updateContent('# This will cause an error')
    await artifactEditor.trigger('keydown.ctrl.s')
    await nextTick()
    
    // Wait for error handling
    await new Promise(resolve => setTimeout(resolve, 100))
    
    // Verify error indicators
    const agentSidebar = workspaceWrapper.findComponent(AgentSidebar)
    const agentItems = agentSidebar.findAll('[data-testid="sidebar-agent-item"]')
    
    for (const agentItem of agentItems) {
      const statusIndicator = agentItem.find('[data-testid="agent-status-indicator"]')
      expect(statusIndicator.text()).toBe('error')
      expect(statusIndicator.classes()).toContain('status-error')
    }
    
    // Verify error notification
    const errorNotification = workspaceWrapper.find('[data-testid="collaboration-error-notification"]')
    expect(errorNotification.exists()).toBe(true)
    expect(errorNotification.text()).toContain('Agent processing failed')
    
    // Verify retry functionality
    const retryButton = errorNotification.find('[data-testid="retry-processing-button"]')
    expect(retryButton.exists()).toBe(true)
  })

  it('should handle auto-save during collaboration', async () => {
    await this.createTestArtifact()
    
    const artifactEditor = workspaceWrapper.findComponent(ArtifactEditor)
    
    // Enable auto-save
    expect(artifactEditor.vm.autoSaveEnabled).toBe(true)
    
    // Make edit without manual save
    await artifactEditor.vm.updateContent('# Auto-save test content')
    
    // Wait for auto-save interval (5 seconds mocked to 100ms)
    await new Promise(resolve => setTimeout(resolve, 100))
    
    // Verify auto-save indicator shows
    const autoSaveIndicator = artifactEditor.find('[data-testid="auto-save-indicator"]')
    expect(autoSaveIndicator.text()).toContain('Saving...')
    
    await nextTick()
    
    // Verify auto-save completion
    expect(autoSaveIndicator.text()).toContain('Saved')
    
    // Verify version incremented
    const versionDisplay = artifactEditor.find('[data-testid="version-display"]')
    expect(versionDisplay.text()).toContain('v2')
  })

  // Helper method for creating test artifact
  async createTestArtifact() {
    const createArtifactButton = workspaceWrapper.find('[data-testid="create-artifact-button"]')
    await createArtifactButton.trigger('click')
    await nextTick()
    
    const artifactCreatorModal = workspaceWrapper.findComponent(ArtifactCreatorModal)
    
    await artifactCreatorModal.find('[data-testid="artifact-type-select"]').setValue('markdown')
    await artifactCreatorModal.find('[data-testid="artifact-name-input"]').setValue('Test Document')
    await artifactCreatorModal.find('[data-testid="artifact-content-textarea"]').setValue('# Test Content')
    
    const createButton = artifactCreatorModal.find('[data-testid="create-artifact-submit"]')
    await createButton.trigger('click')
    await nextTick()
  }
})