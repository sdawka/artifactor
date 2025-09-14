/**
 * T019: Agent Creation Workflow Integration Test
 * 
 * Tests the complete agent creation workflow as described in quickstart.md Scenario 1.
 * This test validates the full user journey from accessing agent creation to seeing
 * the agent in the list with proper template integration.
 * 
 * MUST FAIL: Components and services don't exist yet (TDD methodology).
 */

import { mount } from '@vue/test-utils'
import { beforeEach, describe, expect, it, jest } from '@jest/globals'
import { nextTick } from 'vue'

// These imports will fail until components are implemented
import WorkspaceOverview from '@/components/WorkspaceOverview.vue'
import AgentCreatorModal from '@/components/AgentCreatorModal.vue'
import AgentList from '@/components/AgentList.vue'
import AgentCard from '@/components/AgentCard.vue'

// Store imports that will fail until implemented
import { agentsStore } from '@/stores/agentsStore'
import { templatesStore } from '@/stores/templatesStore'
import { workspaceStore } from '@/stores/workspaceStore'

// Types that will fail until implemented
import type { Agent, AgentTemplate, AgentCapability } from '@/types/agent'

describe('Agent Creation Workflow Integration', () => {
  let workspaceWrapper: any
  let mockTemplates: AgentTemplate[]

  beforeEach(() => {
    // Reset all stores before each test
    agentsStore.agents.set([])
    templatesStore.templates.set([])
    workspaceStore.currentView.set('agents')
    
    // Mock template data - this will fail until template types exist
    mockTemplates = [
      {
        id: 'document-writer',
        name: 'Document Writer',
        description: 'Creates and maintains structured documents',
        schema: {
          version: '1.0',
          capabilities: ['writing', 'editing', 'formatting'],
          inputTypes: ['text', 'markdown'],
          outputTypes: ['text', 'markdown', 'html']
        },
        instructions: 'You are a professional document writer focused on clear, structured content.',
        qualityCriteria: ['clarity', 'structure', 'formatting', 'grammar'],
        defaultCapabilities: ['writing', 'editing']
      }
    ]
    
    templatesStore.templates.set(mockTemplates)
    
    // Mount the main workspace component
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

  it('should complete the full agent creation workflow', async () => {
    // Step 1: Access Agent Creation
    // Verify we're in the Agents view (should be default)
    expect(workspaceWrapper.vm.currentView).toBe('agents')
    
    // Find and click the "Create New Agent" button
    const createAgentButton = workspaceWrapper.find('[data-testid="create-agent-button"]')
    expect(createAgentButton.exists()).toBe(true)
    expect(createAgentButton.text()).toBe('Create New Agent')
    
    await createAgentButton.trigger('click')
    await nextTick()
    
    // Verify the agent creator modal opens
    const agentCreatorModal = workspaceWrapper.findComponent(AgentCreatorModal)
    expect(agentCreatorModal.exists()).toBe(true)
    expect(agentCreatorModal.vm.isVisible).toBe(true)

    // Step 2: Configure Agent Template
    // Select "Document Writer" template from dropdown
    const templateDropdown = agentCreatorModal.find('[data-testid="template-dropdown"]')
    expect(templateDropdown.exists()).toBe(true)
    
    await templateDropdown.setValue('document-writer')
    await nextTick()
    
    // Verify template description appears
    const templateDescription = agentCreatorModal.find('[data-testid="template-description"]')
    expect(templateDescription.exists()).toBe(true)
    expect(templateDescription.text()).toContain('Creates and maintains structured documents')
    
    // Verify template schema loads in preview panel
    const schemaPreview = agentCreatorModal.find('[data-testid="schema-preview"]')
    expect(schemaPreview.exists()).toBe(true)
    expect(schemaPreview.text()).toContain('capabilities')
    expect(schemaPreview.text()).toContain('writing')

    // Step 3: Set Agent Properties
    // Enter agent name
    const nameInput = agentCreatorModal.find('[data-testid="agent-name-input"]')
    expect(nameInput.exists()).toBe(true)
    await nameInput.setValue('My First Writer')
    
    // Add instructions
    const instructionsTextarea = agentCreatorModal.find('[data-testid="agent-instructions"]')
    expect(instructionsTextarea.exists()).toBe(true)
    await instructionsTextarea.setValue('Focus on clear, professional writing with proper formatting')
    
    // Select capabilities
    const capabilityCheckboxes = agentCreatorModal.findAll('[data-testid^="capability-"]')
    expect(capabilityCheckboxes.length).toBeGreaterThan(0)
    
    // Check writing, editing, formatting capabilities
    const writingCapability = agentCreatorModal.find('[data-testid="capability-writing"]')
    const editingCapability = agentCreatorModal.find('[data-testid="capability-editing"]')
    const formattingCapability = agentCreatorModal.find('[data-testid="capability-formatting"]')
    
    await writingCapability.setChecked(true)
    await editingCapability.setChecked(true)
    await formattingCapability.setChecked(true)
    
    // Choose color
    const colorPicker = agentCreatorModal.find('[data-testid="agent-color-picker"]')
    expect(colorPicker.exists()).toBe(true)
    await colorPicker.setValue('#4F46E5') // Blue

    // Step 4: Create and Verify Agent
    // Click "Create Agent" button
    const createButton = agentCreatorModal.find('[data-testid="create-agent-submit"]')
    expect(createButton.exists()).toBe(true)
    expect(createButton.element.disabled).toBe(false) // Should be enabled with valid data
    
    await createButton.trigger('click')
    await nextTick()
    
    // Verify modal closes
    expect(agentCreatorModal.vm.isVisible).toBe(false)
    
    // Verify agent appears in agent list
    const agentList = workspaceWrapper.findComponent(AgentList)
    expect(agentList.exists()).toBe(true)
    
    const agentCards = agentList.findAllComponents(AgentCard)
    expect(agentCards.length).toBe(1)
    
    const createdAgentCard = agentCards[0]
    
    // Verify agent card shows correct properties
    expect(createdAgentCard.vm.agent.name).toBe('My First Writer')
    expect(createdAgentCard.vm.agent.template.name).toBe('Document Writer')
    expect(createdAgentCard.vm.agent.status).toBe('idle')
    expect(createdAgentCard.vm.agent.color).toBe('#4F46E5')
    expect(createdAgentCard.vm.agent.capabilities).toContain('writing')
    expect(createdAgentCard.vm.agent.capabilities).toContain('editing')
    expect(createdAgentCard.vm.agent.capabilities).toContain('formatting')
    
    // Verify agent card displays correctly
    const agentNameDisplay = createdAgentCard.find('[data-testid="agent-name"]')
    expect(agentNameDisplay.text()).toBe('My First Writer')
    
    const agentTemplateDisplay = createdAgentCard.find('[data-testid="agent-template"]')
    expect(agentTemplateDisplay.text()).toContain('Document Writer')
    
    const agentStatusDisplay = createdAgentCard.find('[data-testid="agent-status"]')
    expect(agentStatusDisplay.text()).toBe('idle')
    
    // Verify agent is automatically selected (highlighted)
    expect(createdAgentCard.vm.isSelected).toBe(true)
    expect(createdAgentCard.classes()).toContain('selected')
    
    // Verify agent was added to the store
    const storeAgents = agentsStore.agents.get()
    expect(storeAgents.length).toBe(1)
    expect(storeAgents[0].name).toBe('My First Writer')
    expect(storeAgents[0].template.id).toBe('document-writer')
    expect(storeAgents[0].instructions).toBe('Focus on clear, professional writing with proper formatting')
  })

  it('should validate required fields before allowing agent creation', async () => {
    // Open agent creator modal
    const createAgentButton = workspaceWrapper.find('[data-testid="create-agent-button"]')
    await createAgentButton.trigger('click')
    await nextTick()
    
    const agentCreatorModal = workspaceWrapper.findComponent(AgentCreatorModal)
    
    // Try to create agent without required fields
    const createButton = agentCreatorModal.find('[data-testid="create-agent-submit"]')
    expect(createButton.element.disabled).toBe(true) // Should be disabled
    
    // Add name only
    const nameInput = agentCreatorModal.find('[data-testid="agent-name-input"]')
    await nameInput.setValue('Test Agent')
    await nextTick()
    
    // Still should be disabled (no template selected)
    expect(createButton.element.disabled).toBe(true)
    
    // Select template
    const templateDropdown = agentCreatorModal.find('[data-testid="template-dropdown"]')
    await templateDropdown.setValue('document-writer')
    await nextTick()
    
    // Now should be enabled
    expect(createButton.element.disabled).toBe(false)
  })

  it('should handle template selection and preview updates', async () => {
    // Open agent creator modal
    const createAgentButton = workspaceWrapper.find('[data-testid="create-agent-button"]')
    await createAgentButton.trigger('click')
    await nextTick()
    
    const agentCreatorModal = workspaceWrapper.findComponent(AgentCreatorModal)
    
    // Initially no template selected
    const templateDescription = agentCreatorModal.find('[data-testid="template-description"]')
    expect(templateDescription.text()).toBe('')
    
    // Select template
    const templateDropdown = agentCreatorModal.find('[data-testid="template-dropdown"]')
    await templateDropdown.setValue('document-writer')
    await nextTick()
    
    // Verify template-specific content loads
    expect(templateDescription.text()).toContain('Creates and maintains structured documents')
    
    // Verify capabilities are pre-populated based on template defaults
    const writingCapability = agentCreatorModal.find('[data-testid="capability-writing"]')
    const editingCapability = agentCreatorModal.find('[data-testid="capability-editing"]')
    
    expect(writingCapability.element.checked).toBe(true) // Default capability
    expect(editingCapability.element.checked).toBe(true) // Default capability
  })

  it('should persist agent data to workspace store', async () => {
    // Create an agent through the workflow
    const createAgentButton = workspaceWrapper.find('[data-testid="create-agent-button"]')
    await createAgentButton.trigger('click')
    await nextTick()
    
    const agentCreatorModal = workspaceWrapper.findComponent(AgentCreatorModal)
    
    // Fill form
    await agentCreatorModal.find('[data-testid="agent-name-input"]').setValue('Test Agent')
    await agentCreatorModal.find('[data-testid="template-dropdown"]').setValue('document-writer')
    await agentCreatorModal.find('[data-testid="agent-instructions"]').setValue('Test instructions')
    await agentCreatorModal.find('[data-testid="agent-color-picker"]').setValue('#10B981')
    
    // Create agent
    await agentCreatorModal.find('[data-testid="create-agent-submit"]').trigger('click')
    await nextTick()
    
    // Verify workspace store contains the agent
    const workspaceData = workspaceStore.exportWorkspace()
    expect(workspaceData.agents.length).toBe(1)
    expect(workspaceData.agents[0].name).toBe('Test Agent')
    expect(workspaceData.agents[0].color).toBe('#10B981')
    
    // Verify agent has proper ID and timestamps
    const agent = workspaceData.agents[0]
    expect(agent.id).toBeDefined()
    expect(agent.createdAt).toBeDefined()
    expect(agent.updatedAt).toBeDefined()
    expect(typeof agent.createdAt).toBe('string')
    expect(new Date(agent.createdAt).getTime()).toBeGreaterThan(0)
  })

  it('should handle modal cancellation without creating agent', async () => {
    // Open modal
    const createAgentButton = workspaceWrapper.find('[data-testid="create-agent-button"]')
    await createAgentButton.trigger('click')
    await nextTick()
    
    const agentCreatorModal = workspaceWrapper.findComponent(AgentCreatorModal)
    expect(agentCreatorModal.vm.isVisible).toBe(true)
    
    // Fill some data
    await agentCreatorModal.find('[data-testid="agent-name-input"]').setValue('Test Agent')
    
    // Cancel instead of create
    const cancelButton = agentCreatorModal.find('[data-testid="cancel-agent-creation"]')
    await cancelButton.trigger('click')
    await nextTick()
    
    // Verify modal closes and no agent was created
    expect(agentCreatorModal.vm.isVisible).toBe(false)
    expect(agentsStore.agents.get().length).toBe(0)
    
    // Verify no agents in UI
    const agentList = workspaceWrapper.findComponent(AgentList)
    const agentCards = agentList.findAllComponents(AgentCard)
    expect(agentCards.length).toBe(0)
  })
})