/**
 * T022: Relationship Graph Visualization Integration Test
 * 
 * Tests the complete relationship graph workflow as described in quickstart.md Scenario 4.
 * This test validates the full user journey from creating multiple agents to visualizing
 * their relationships in an interactive graph with drag, zoom, and relationship management.
 * 
 * MUST FAIL: Components and services don't exist yet (TDD methodology).
 */

import { mount } from '@vue/test-utils'
import { beforeEach, describe, expect, it, jest } from '@jest/globals'
import { nextTick } from 'vue'

// These imports will fail until components are implemented
import WorkspaceOverview from '@/components/WorkspaceOverview.vue'
import RelationshipGraph from '@/components/RelationshipGraph.vue'
import GraphNode from '@/components/GraphNode.vue'
import GraphEdge from '@/components/GraphEdge.vue'
import RelationshipCreator from '@/components/RelationshipCreator.vue'
import GraphControls from '@/components/GraphControls.vue'
import AgentCreatorModal from '@/components/AgentCreatorModal.vue'

// Store imports that will fail until implemented
import { agentsStore } from '@/stores/agentsStore'
import { relationshipsStore } from '@/stores/relationshipsStore'
import { graphStore } from '@/stores/graphStore'
import { workspaceStore } from '@/stores/workspaceStore'

// Service imports that will fail until implemented
import { graphLayoutService } from '@/services/graphLayoutService'
import { relationshipService } from '@/services/relationshipService'

// Types that will fail until implemented
import type { Agent } from '@/types/agent'
import type { AgentRelationship, RelationshipType, RelationshipStrength } from '@/types/relationship'
import type { GraphNode as GraphNodeType, GraphPosition, GraphViewport } from '@/types/graph'

// D3 imports that may need mocking
import * as d3 from 'd3'

describe('Relationship Graph Visualization Integration', () => {
  let workspaceWrapper: any
  let mockAgents: Agent[]
  let mockGraphService: any

  beforeEach(() => {
    // Reset all stores
    agentsStore.agents.set([])
    relationshipsStore.relationships.set([])
    graphStore.nodes.set([])
    graphStore.edges.set([])
    graphStore.viewport.set({ x: 0, y: 0, scale: 1 })
    workspaceStore.currentView.set('graph')
    
    // Create mock agents (will create second agent in test)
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
      }
    ]
    
    agentsStore.agents.set(mockAgents)
    
    // Mock graph layout service
    mockGraphService = {
      calculateLayout: jest.fn(),
      updateNodePositions: jest.fn(),
      handleForceSimulation: jest.fn()
    }
    
    jest.spyOn(graphLayoutService, 'calculateLayout').mockImplementation(mockGraphService.calculateLayout)
    jest.spyOn(graphLayoutService, 'updateNodePositions').mockImplementation(mockGraphService.updateNodePositions)
    
    // Mock D3 force simulation
    const mockSimulation = {
      nodes: jest.fn().mockReturnThis(),
      links: jest.fn().mockReturnThis(),
      force: jest.fn().mockReturnThis(),
      on: jest.fn().mockReturnThis(),
      stop: jest.fn().mockReturnThis(),
      restart: jest.fn().mockReturnThis(),
      alpha: jest.fn().mockReturnThis(),
      alphaTarget: jest.fn().mockReturnThis()
    }
    
    jest.spyOn(d3, 'forceSimulation').mockReturnValue(mockSimulation)
    
    // Mount workspace
    workspaceWrapper = mount(WorkspaceOverview, {
      global: {
        mocks: {
          $router: {
            push: jest.fn(),
            currentRoute: { value: { name: 'graph' } }
          }
        }
      }
    })
  })

  it('should complete the full relationship graph workflow', async () => {
    // Step 1: Create Second Agent
    // Switch to agents view to create second agent
    workspaceWrapper.vm.currentView = 'agents'
    await nextTick()
    
    // Click create agent button
    const createAgentButton = workspaceWrapper.find('[data-testid="create-agent-button"]')
    await createAgentButton.trigger('click')
    await nextTick()
    
    const agentCreatorModal = workspaceWrapper.findComponent(AgentCreatorModal)
    
    // Configure second agent
    await agentCreatorModal.find('[data-testid="template-dropdown"]').setValue('code-reviewer')
    await agentCreatorModal.find('[data-testid="agent-name-input"]').setValue('Code Quality Assistant')
    await agentCreatorModal.find('[data-testid="agent-instructions"]').setValue('Review code for best practices and security')
    await agentCreatorModal.find('[data-testid="agent-color-picker"]').setValue('#10B981')
    
    // Create agent
    await agentCreatorModal.find('[data-testid="create-agent-submit"]').trigger('click')
    await nextTick()
    
    // Verify second agent was created
    const agents = agentsStore.agents.get()
    expect(agents.length).toBe(2)
    expect(agents[1].name).toBe('Code Quality Assistant')
    expect(agents[1].color).toBe('#10B981')

    // Step 2: Access Graph View
    // Navigate to Graph view
    workspaceWrapper.vm.currentView = 'graph'
    await nextTick()
    
    const relationshipGraph = workspaceWrapper.findComponent(RelationshipGraph)
    expect(relationshipGraph.exists()).toBe(true)
    
    // Verify both agents appear as nodes with correct colors
    const graphNodes = relationshipGraph.findAllComponents(GraphNode)
    expect(graphNodes.length).toBe(2)
    
    const writerNode = graphNodes.find(node => node.vm.agent.name === 'My First Writer')
    const reviewerNode = graphNodes.find(node => node.vm.agent.name === 'Code Quality Assistant')
    
    expect(writerNode.exists()).toBe(true)
    expect(reviewerNode.exists()).toBe(true)
    
    // Verify node colors
    expect(writerNode.vm.agent.color).toBe('#4F46E5')
    expect(reviewerNode.vm.agent.color).toBe('#10B981')
    
    // Verify nodes are positioned with default layout
    expect(writerNode.vm.position).toBeDefined()
    expect(reviewerNode.vm.position).toBeDefined()
    expect(writerNode.vm.position.x).toBeGreaterThanOrEqual(0)
    expect(writerNode.vm.position.y).toBeGreaterThanOrEqual(0)
    
    // Verify zoom and pan controls are visible
    const graphControls = relationshipGraph.findComponent(GraphControls)
    expect(graphControls.exists()).toBe(true)
    
    const zoomInButton = graphControls.find('[data-testid="zoom-in-button"]')
    const zoomOutButton = graphControls.find('[data-testid="zoom-out-button"]')
    const resetViewButton = graphControls.find('[data-testid="reset-view-button"]')
    
    expect(zoomInButton.exists()).toBe(true)
    expect(zoomOutButton.exists()).toBe(true)
    expect(resetViewButton.exists()).toBe(true)

    // Step 3: Create Agent Relationship
    // Start drag operation from writer to reviewer node
    const writerNodeElement = writerNode.find('[data-testid="graph-node"]')
    const reviewerNodeElement = reviewerNode.find('[data-testid="graph-node"]')
    
    // Simulate drag from writer to reviewer
    await writerNodeElement.trigger('mousedown', { 
      clientX: writerNode.vm.position.x, 
      clientY: writerNode.vm.position.y 
    })
    
    await relationshipGraph.trigger('mousemove', { 
      clientX: reviewerNode.vm.position.x, 
      clientY: reviewerNode.vm.position.y 
    })
    
    await reviewerNodeElement.trigger('mouseup')
    await nextTick()
    
    // Verify relationship creator modal opens
    const relationshipCreator = workspaceWrapper.findComponent(RelationshipCreator)
    expect(relationshipCreator.exists()).toBe(true)
    expect(relationshipCreator.vm.isVisible).toBe(true)
    
    // Verify source and target agents are pre-selected
    expect(relationshipCreator.vm.sourceAgent.id).toBe('agent-writer-1')
    expect(relationshipCreator.vm.targetAgent.id).toBe(agents[1].id)
    
    // Configure relationship
    const relationshipTypeSelect = relationshipCreator.find('[data-testid="relationship-type-select"]')
    await relationshipTypeSelect.setValue('collaborates')
    
    const bidirectionalCheckbox = relationshipCreator.find('[data-testid="bidirectional-checkbox"]')
    await bidirectionalCheckbox.setChecked(true)
    
    const descriptionTextarea = relationshipCreator.find('[data-testid="relationship-description"]')
    await descriptionTextarea.setValue('Writer collaborates with reviewer for quality assurance')
    
    // Create relationship
    const createRelationshipButton = relationshipCreator.find('[data-testid="create-relationship-button"]')
    await createRelationshipButton.trigger('click')
    await nextTick()
    
    // Verify modal closes
    expect(relationshipCreator.vm.isVisible).toBe(false)

    // Step 4: Verify Graph Updates
    // Verify relationship appears in store
    const relationships = relationshipsStore.relationships.get()
    expect(relationships.length).toBe(1)
    
    const relationship = relationships[0]
    expect(relationship.sourceAgentId).toBe('agent-writer-1')
    expect(relationship.targetAgentId).toBe(agents[1].id)
    expect(relationship.type).toBe('collaborates')
    expect(relationship.bidirectional).toBe(true)
    expect(relationship.description).toBe('Writer collaborates with reviewer for quality assurance')
    
    // Verify link appears between agents
    const graphEdges = relationshipGraph.findAllComponents(GraphEdge)
    expect(graphEdges.length).toBe(1)
    
    const edge = graphEdges[0]
    expect(edge.vm.relationship.id).toBe(relationship.id)
    
    // Verify relationship strength affects link thickness
    const edgeElement = edge.find('[data-testid="graph-edge"]')
    const linkStyle = edgeElement.element.style.strokeWidth
    expect(parseFloat(linkStyle)).toBeGreaterThan(1) // Should have thickness based on strength
    
    // Verify bidirectional arrow/line
    const edgeMarkers = edge.findAll('[data-testid="edge-marker"]')
    expect(edgeMarkers.length).toBe(2) // Bidirectional should have two markers
    
    // Verify tooltips show relationship details on hover
    await edgeElement.trigger('mouseenter')
    await nextTick()
    
    const relationshipTooltip = relationshipGraph.find('[data-testid="relationship-tooltip"]')
    expect(relationshipTooltip.exists()).toBe(true)
    expect(relationshipTooltip.text()).toContain('collaborates')
    expect(relationshipTooltip.text()).toContain('Writer collaborates with reviewer')
    
    // Test drag to reposition nodes
    const originalPosition = { ...writerNode.vm.position }
    
    await writerNodeElement.trigger('mousedown', { 
      clientX: originalPosition.x, 
      clientY: originalPosition.y 
    })
    
    await relationshipGraph.trigger('mousemove', { 
      clientX: originalPosition.x + 50, 
      clientY: originalPosition.y + 30 
    })
    
    await relationshipGraph.trigger('mouseup')
    await nextTick()
    
    // Verify node position updated
    expect(writerNode.vm.position.x).toBeCloseTo(originalPosition.x + 50, 1)
    expect(writerNode.vm.position.y).toBeCloseTo(originalPosition.y + 30, 1)

    // Step 5: Test Graph Controls
    // Test zoom in
    const currentScale = graphStore.viewport.get().scale
    
    await zoomInButton.trigger('click')
    await nextTick()
    
    const newScale = graphStore.viewport.get().scale
    expect(newScale).toBeGreaterThan(currentScale)
    
    // Test zoom out
    await zoomOutButton.trigger('click')
    await zoomOutButton.trigger('click') // Zoom out twice to go below original
    await nextTick()
    
    const zoomedOutScale = graphStore.viewport.get().scale
    expect(zoomedOutScale).toBeLessThan(currentScale)
    
    // Test pan controls
    const panLeftButton = graphControls.find('[data-testid="pan-left-button"]')
    const panRightButton = graphControls.find('[data-testid="pan-right-button"]')
    
    const currentViewport = graphStore.viewport.get()
    
    await panLeftButton.trigger('click')
    await nextTick()
    
    const pannedViewport = graphStore.viewport.get()
    expect(pannedViewport.x).toBeLessThan(currentViewport.x)
    
    // Test reset view
    await resetViewButton.trigger('click')
    await nextTick()
    
    const resetViewport = graphStore.viewport.get()
    expect(resetViewport.x).toBe(0)
    expect(resetViewport.y).toBe(0)
    expect(resetViewport.scale).toBe(1)
    
    // Verify all nodes are visible and centered
    expect(writerNode.vm.isVisible).toBe(true)
    expect(reviewerNode.vm.isVisible).toBe(true)
    
    // Test animation toggle
    const animationToggle = graphControls.find('[data-testid="animation-toggle"]')
    expect(animationToggle.exists()).toBe(true)
    
    // Animation should be on by default
    expect(relationshipGraph.vm.animationEnabled).toBe(true)
    
    await animationToggle.trigger('click')
    await nextTick()
    
    // Verify force simulation is disabled
    expect(relationshipGraph.vm.animationEnabled).toBe(false)
    expect(relationshipGraph.vm.simulation.stop).toHaveBeenCalled()
  })

  it('should handle multiple relationships and complex graph layouts', async () => {
    // Create multiple agents for complex graph
    const additionalAgents = [
      { name: 'Data Analyst', template: 'data-analyst', color: '#8B5CF6' },
      { name: 'Security Expert', template: 'security-expert', color: '#F59E0B' },
      { name: 'UX Designer', template: 'ux-designer', color: '#EC4899' }
    ]
    
    // Add agents to store
    const allAgents = [...mockAgents]
    for (const agentData of additionalAgents) {
      const agent: Agent = {
        id: `agent-${agentData.name.toLowerCase().replace(' ', '-')}`,
        name: agentData.name,
        template: { id: agentData.template, name: agentData.name },
        status: 'idle',
        color: agentData.color,
        capabilities: ['analysis'],
        instructions: `${agentData.name} instructions`,
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString()
      }
      allAgents.push(agent)
    }
    
    agentsStore.agents.set(allAgents)
    
    // Navigate to graph view
    workspaceWrapper.vm.currentView = 'graph'
    await nextTick()
    
    const relationshipGraph = workspaceWrapper.findComponent(RelationshipGraph)
    
    // Verify all nodes are rendered
    const graphNodes = relationshipGraph.findAllComponents(GraphNode)
    expect(graphNodes.length).toBe(4) // Original 1 + 3 additional
    
    // Create multiple relationships
    const relationships: AgentRelationship[] = [
      {
        id: 'rel-1',
        sourceAgentId: allAgents[0].id,
        targetAgentId: allAgents[1].id,
        type: 'collaborates' as RelationshipType,
        strength: 0.8 as RelationshipStrength,
        bidirectional: true,
        description: 'Writer and Data Analyst collaboration'
      },
      {
        id: 'rel-2',
        sourceAgentId: allAgents[1].id,
        targetAgentId: allAgents[2].id,
        type: 'reports_to' as RelationshipType,
        strength: 0.9 as RelationshipStrength,
        bidirectional: false,
        description: 'Data Analyst reports to Security Expert'
      },
      {
        id: 'rel-3',
        sourceAgentId: allAgents[0].id,
        targetAgentId: allAgents[3].id,
        type: 'collaborates' as RelationshipType,
        strength: 0.7 as RelationshipStrength,
        bidirectional: true,
        description: 'Writer and UX Designer collaboration'
      }
    ]
    
    relationshipsStore.relationships.set(relationships)
    await nextTick()
    
    // Verify all edges are rendered
    const graphEdges = relationshipGraph.findAllComponents(GraphEdge)
    expect(graphEdges.length).toBe(3)
    
    // Verify different relationship types have different visual styles
    const collaboratesEdges = graphEdges.filter(edge => 
      edge.vm.relationship.type === 'collaborates'
    )
    const reportsToEdges = graphEdges.filter(edge => 
      edge.vm.relationship.type === 'reports_to'
    )
    
    expect(collaboratesEdges.length).toBe(2)
    expect(reportsToEdges.length).toBe(1)
    
    // Verify different relationship strengths affect visual appearance
    const strongRelationship = graphEdges.find(edge => 
      edge.vm.relationship.strength === 0.9
    )
    const weakerRelationship = graphEdges.find(edge => 
      edge.vm.relationship.strength === 0.7
    )
    
    const strongEdgeStyle = strongRelationship.find('[data-testid="graph-edge"]').element.style
    const weakerEdgeStyle = weakerRelationship.find('[data-testid="graph-edge"]').element.style
    
    expect(parseFloat(strongEdgeStyle.strokeWidth)).toBeGreaterThan(parseFloat(weakerEdgeStyle.strokeWidth))
  })

  it('should handle graph performance with many nodes', async () => {
    // Create large number of agents for performance testing
    const manyAgents: Agent[] = []
    for (let i = 0; i < 50; i++) {
      manyAgents.push({
        id: `agent-${i}`,
        name: `Agent ${i}`,
        template: { id: 'test-template', name: 'Test Template' },
        status: 'idle',
        color: `hsl(${i * 7}, 70%, 50%)`, // Different colors
        capabilities: ['test'],
        instructions: `Agent ${i} instructions`,
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString()
      })
    }
    
    agentsStore.agents.set(manyAgents)
    
    // Navigate to graph view
    workspaceWrapper.vm.currentView = 'graph'
    await nextTick()
    
    const relationshipGraph = workspaceWrapper.findComponent(RelationshipGraph)
    
    // Verify all nodes are rendered (but may use virtualization)
    expect(relationshipGraph.vm.nodes.length).toBe(50)
    
    // Verify viewport culling is working
    const visibleNodes = relationshipGraph.findAllComponents(GraphNode)
    expect(visibleNodes.length).toBeLessThanOrEqual(50) // May be less due to culling
    
    // Test zoom performance
    const graphControls = relationshipGraph.findComponent(GraphControls)
    const zoomInButton = graphControls.find('[data-testid="zoom-in-button"]')
    
    const startTime = performance.now()
    
    // Perform multiple zoom operations
    for (let i = 0; i < 5; i++) {
      await zoomInButton.trigger('click')
      await nextTick()
    }
    
    const endTime = performance.now()
    const duration = endTime - startTime
    
    // Should complete quickly (under 100ms for UI responsiveness)
    expect(duration).toBeLessThan(100)
    
    // Verify frame rate indicator if available
    const performanceIndicator = relationshipGraph.find('[data-testid="performance-indicator"]')
    if (performanceIndicator.exists()) {
      const fps = parseInt(performanceIndicator.text())
      expect(fps).toBeGreaterThanOrEqual(30) // Minimum acceptable FPS
    }
  })

  it('should handle relationship editing and deletion', async () => {
    // Set up graph with existing relationship
    const agents = agentsStore.agents.get()
    const relationship: AgentRelationship = {
      id: 'rel-edit-test',
      sourceAgentId: agents[0].id,
      targetAgentId: agents[0].id, // Self-relationship for testing
      type: 'collaborates' as RelationshipType,
      strength: 0.5 as RelationshipStrength,
      bidirectional: true,
      description: 'Test relationship for editing'
    }
    
    relationshipsStore.relationships.set([relationship])
    
    workspaceWrapper.vm.currentView = 'graph'
    await nextTick()
    
    const relationshipGraph = workspaceWrapper.findComponent(RelationshipGraph)
    const graphEdge = relationshipGraph.findComponent(GraphEdge)
    
    // Right-click on edge to open context menu
    const edgeElement = graphEdge.find('[data-testid="graph-edge"]')
    await edgeElement.trigger('contextmenu')
    await nextTick()
    
    // Verify context menu appears
    const contextMenu = relationshipGraph.find('[data-testid="edge-context-menu"]')
    expect(contextMenu.exists()).toBe(true)
    
    const editButton = contextMenu.find('[data-testid="edit-relationship-button"]')
    const deleteButton = contextMenu.find('[data-testid="delete-relationship-button"]')
    
    expect(editButton.exists()).toBe(true)
    expect(deleteButton.exists()).toBe(true)
    
    // Test editing
    await editButton.trigger('click')
    await nextTick()
    
    const relationshipEditor = workspaceWrapper.findComponent(RelationshipCreator)
    expect(relationshipEditor.exists()).toBe(true)
    expect(relationshipEditor.vm.isVisible).toBe(true)
    expect(relationshipEditor.vm.editingRelationship.id).toBe(relationship.id)
    
    // Modify relationship
    const strengthSlider = relationshipEditor.find('[data-testid="relationship-strength-slider"]')
    await strengthSlider.setValue(0.8)
    
    const saveButton = relationshipEditor.find('[data-testid="save-relationship-button"]')
    await saveButton.trigger('click')
    await nextTick()
    
    // Verify changes are saved
    const updatedRelationships = relationshipsStore.relationships.get()
    expect(updatedRelationships[0].strength).toBe(0.8)
    
    // Test deletion
    await edgeElement.trigger('contextmenu')
    await nextTick()
    
    const updatedContextMenu = relationshipGraph.find('[data-testid="edge-context-menu"]')
    const updatedDeleteButton = updatedContextMenu.find('[data-testid="delete-relationship-button"]')
    
    await updatedDeleteButton.trigger('click')
    await nextTick()
    
    // Verify confirmation dialog
    const deleteConfirmation = workspaceWrapper.find('[data-testid="delete-confirmation-dialog"]')
    expect(deleteConfirmation.exists()).toBe(true)
    
    const confirmDeleteButton = deleteConfirmation.find('[data-testid="confirm-delete-button"]')
    await confirmDeleteButton.trigger('click')
    await nextTick()
    
    // Verify relationship is deleted
    expect(relationshipsStore.relationships.get().length).toBe(0)
    expect(relationshipGraph.findAllComponents(GraphEdge).length).toBe(0)
  })

  it('should handle graph layout algorithms', async () => {
    // Create connected graph for layout testing
    const agents = Array.from({ length: 6 }, (_, i) => ({
      id: `agent-${i}`,
      name: `Agent ${i}`,
      template: { id: 'test', name: 'Test' },
      status: 'idle' as const,
      color: '#4F46E5',
      capabilities: ['test'],
      instructions: 'Test agent',
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString()
    }))
    
    agentsStore.agents.set(agents)
    
    workspaceWrapper.vm.currentView = 'graph'
    await nextTick()
    
    const relationshipGraph = workspaceWrapper.findComponent(RelationshipGraph)
    const graphControls = relationshipGraph.findComponent(GraphControls)
    
    // Test different layout algorithms
    const layoutSelect = graphControls.find('[data-testid="layout-algorithm-select"]')
    expect(layoutSelect.exists()).toBe(true)
    
    // Test force-directed layout (default)
    expect(layoutSelect.element.value).toBe('force-directed')
    
    // Switch to circular layout
    await layoutSelect.setValue('circular')
    await nextTick()
    
    // Verify layout service is called with new algorithm
    expect(mockGraphService.calculateLayout).toHaveBeenCalledWith('circular', expect.any(Array))
    
    // Test hierarchical layout
    await layoutSelect.setValue('hierarchical')
    await nextTick()
    
    expect(mockGraphService.calculateLayout).toHaveBeenCalledWith('hierarchical', expect.any(Array))
    
    // Verify nodes are repositioned
    const graphNodes = relationshipGraph.findAllComponents(GraphNode)
    for (const node of graphNodes) {
      expect(node.vm.position).toBeDefined()
      expect(typeof node.vm.position.x).toBe('number')
      expect(typeof node.vm.position.y).toBe('number')
    }
  })
})