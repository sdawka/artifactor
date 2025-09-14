/**
 * T020: Chat Conversation Flow Integration Test
 * 
 * Tests the complete chat conversation workflow as described in quickstart.md Scenario 3.
 * This test validates the full user journey from starting a chat session to receiving
 * agent responses with artifact context and change suggestions.
 * 
 * MUST FAIL: Components and services don't exist yet (TDD methodology).
 */

import { mount } from '@vue/test-utils'
import { beforeEach, describe, expect, it, jest } from '@jest/globals'
import { nextTick } from 'vue'

// These imports will fail until components are implemented
import WorkspaceOverview from '@/components/WorkspaceOverview.vue'
import AgentCard from '@/components/AgentCard.vue'
import ChatInterface from '@/components/ChatInterface.vue'
import ChatMessage from '@/components/ChatMessage.vue'
import ArtifactAttachment from '@/components/ArtifactAttachment.vue'

// Store imports that will fail until implemented
import { agentsStore } from '@/stores/agentsStore'
import { chatSessionsStore } from '@/stores/chatSessionsStore'
import { artifactsStore } from '@/stores/artifactsStore'

// Service imports that will fail until implemented
import { artifactorService } from '@/services/artifactorService'
import { chatService } from '@/services/chatService'

// Types that will fail until implemented
import type { Agent, AgentStatus } from '@/types/agent'
import type { ChatSession, ChatMessage as ChatMessageType, MessageType } from '@/types/chat'
import type { Artifact } from '@/types/artifact'

describe('Chat Conversation Flow Integration', () => {
  let workspaceWrapper: any
  let mockAgent: Agent
  let mockArtifact: Artifact
  let mockChatService: any

  beforeEach(() => {
    // Reset all stores
    agentsStore.agents.set([])
    chatSessionsStore.sessions.set([])
    artifactsStore.artifacts.set([])
    
    // Mock agent data
    mockAgent = {
      id: 'agent-writer-1',
      name: 'My First Writer',
      template: {
        id: 'document-writer',
        name: 'Document Writer',
        description: 'Creates and maintains structured documents'
      },
      status: 'idle' as AgentStatus,
      color: '#4F46E5',
      capabilities: ['writing', 'editing', 'formatting'],
      instructions: 'Focus on clear, professional writing with proper formatting',
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString()
    }
    
    // Mock artifact data
    mockArtifact = {
      id: 'artifact-doc-1',
      name: 'Project Documentation',
      type: 'markdown',
      content: '# Project Overview\n\nThis document outlines the key objectives and requirements.\n\n## Goals\n- Define project scope\n- Establish timeline',
      version: 1,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString()
    }
    
    // Set up stores
    agentsStore.agents.set([mockAgent])
    artifactsStore.artifacts.set([mockArtifact])
    
    // Mock chat service
    mockChatService = {
      sendMessage: jest.fn(),
      attachArtifact: jest.fn(),
      getResponse: jest.fn()
    }
    
    // Mock the chat service to simulate responses
    jest.spyOn(chatService, 'sendMessage').mockImplementation(mockChatService.sendMessage)
    jest.spyOn(artifactorService, 'processMessage').mockResolvedValue({
      type: 'text',
      content: 'Hello! I\'d be happy to help you improve the project documentation. I can assist with structure, clarity, and formatting.',
      suggestions: []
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

  it('should complete the full chat conversation workflow', async () => {
    // Step 1: Start Chat Session
    // Find the agent card and click chat button
    const agentCard = workspaceWrapper.findComponent(AgentCard)
    expect(agentCard.exists()).toBe(true)
    expect(agentCard.vm.agent.name).toBe('My First Writer')
    
    const chatButton = agentCard.find('[data-testid="agent-chat-button"]')
    expect(chatButton.exists()).toBe(true)
    
    await chatButton.trigger('click')
    await nextTick()
    
    // Verify chat window opens as floating panel
    const chatInterface = workspaceWrapper.findComponent(ChatInterface)
    expect(chatInterface.exists()).toBe(true)
    expect(chatInterface.vm.isVisible).toBe(true)
    expect(chatInterface.vm.isFloating).toBe(true)
    
    // Verify chat shows agent name and status
    const chatHeader = chatInterface.find('[data-testid="chat-header"]')
    expect(chatHeader.text()).toContain('My First Writer')
    
    const agentStatus = chatInterface.find('[data-testid="agent-status"]')
    expect(agentStatus.text()).toBe('idle')
    
    // Verify message input is focused
    const messageInput = chatInterface.find('[data-testid="message-input"]')
    expect(messageInput.exists()).toBe(true)
    expect(document.activeElement).toBe(messageInput.element)

    // Step 2: Send Initial Message
    const initialMessage = 'Hello! Can you help me improve the project documentation?'
    await messageInput.setValue(initialMessage)
    
    // Press Enter to send
    await messageInput.trigger('keydown.enter')
    await nextTick()
    
    // Verify message appears in chat with proper formatting
    const chatMessages = chatInterface.findAllComponents(ChatMessage)
    expect(chatMessages.length).toBe(1)
    
    const userMessage = chatMessages[0]
    expect(userMessage.vm.message.content).toBe(initialMessage)
    expect(userMessage.vm.message.sender).toBe('user')
    expect(userMessage.vm.message.timestamp).toBeDefined()
    
    // Verify message display
    const messageContent = userMessage.find('[data-testid="message-content"]')
    expect(messageContent.text()).toBe(initialMessage)
    
    const messageSender = userMessage.find('[data-testid="message-sender"]')
    expect(messageSender.text()).toBe('user')
    
    const messageTimestamp = userMessage.find('[data-testid="message-timestamp"]')
    expect(messageTimestamp.exists()).toBe(true)
    
    // Verify agent status changes to "processing"
    expect(agentCard.vm.agent.status).toBe('processing')
    expect(agentStatus.text()).toBe('processing')
    
    // Verify loading indicator appears
    const loadingIndicator = chatInterface.find('[data-testid="processing-indicator"]')
    expect(loadingIndicator.exists()).toBe(true)
    expect(loadingIndicator.isVisible()).toBe(true)

    // Step 3: Receive Agent Response
    // Simulate agent response processing completion
    await new Promise(resolve => setTimeout(resolve, 100)) // Brief delay to simulate processing
    
    // Trigger response received
    const agentResponseMessage: ChatMessageType = {
      id: 'msg-2',
      content: 'Hello! I\'d be happy to help you improve the project documentation. I can assist with structure, clarity, and formatting.',
      sender: 'agent',
      agentId: mockAgent.id,
      timestamp: new Date().toISOString(),
      type: 'text' as MessageType
    }
    
    chatSessionsStore.addMessage(mockAgent.id, agentResponseMessage)
    await nextTick()
    
    // Verify agent message appears
    const updatedChatMessages = chatInterface.findAllComponents(ChatMessage)
    expect(updatedChatMessages.length).toBe(2)
    
    const agentMessage = updatedChatMessages[1]
    expect(agentMessage.vm.message.content).toContain('I\'d be happy to help')
    expect(agentMessage.vm.message.sender).toBe('agent')
    expect(agentMessage.vm.message.type).toBe('text')
    
    // Verify typing animation (should be complete by now)
    const agentMessageContent = agentMessage.find('[data-testid="message-content"]')
    expect(agentMessageContent.classes()).not.toContain('typing')
    
    // Verify agent status returns to "idle"
    expect(agentCard.vm.agent.status).toBe('idle')
    expect(loadingIndicator.isVisible()).toBe(false)

    // Step 4: Attach Artifact to Chat
    // Click attachment button
    const attachmentButton = chatInterface.find('[data-testid="attachment-button"]')
    expect(attachmentButton.exists()).toBe(true)
    
    await attachmentButton.trigger('click')
    await nextTick()
    
    // Verify artifact dropdown appears
    const artifactDropdown = chatInterface.find('[data-testid="artifact-dropdown"]')
    expect(artifactDropdown.exists()).toBe(true)
    expect(artifactDropdown.isVisible()).toBe(true)
    
    // Select artifact from dropdown
    await artifactDropdown.setValue('artifact-doc-1')
    await nextTick()
    
    // Verify artifact attachment appears in chat context
    const artifactAttachment = chatInterface.findComponent(ArtifactAttachment)
    expect(artifactAttachment.exists()).toBe(true)
    expect(artifactAttachment.vm.artifact.name).toBe('Project Documentation')
    
    const attachmentDisplay = chatInterface.find('[data-testid="attached-artifact"]')
    expect(attachmentDisplay.text()).toContain('Project Documentation')
    
    // Send message with artifact context
    const contextMessage = 'Please suggest improvements to this document'
    await messageInput.setValue(contextMessage)
    await messageInput.trigger('keydown.enter')
    await nextTick()

    // Step 5: Receive Artifact Suggestion
    // Mock agent response with artifact changes
    const artifactChangeMessage: ChatMessageType = {
      id: 'msg-4',
      content: 'I suggest adding a team structure section and improving the goals formatting.',
      sender: 'agent',
      agentId: mockAgent.id,
      timestamp: new Date().toISOString(),
      type: 'artifact_change' as MessageType,
      artifactChanges: {
        artifactId: mockArtifact.id,
        changes: [
          {
            type: 'insert',
            position: { line: 6, column: 0 },
            content: '\n## Team Structure\n- Project Manager: [TBD]\n- Lead Developer: [TBD]\n- QA Engineer: [TBD]',
            reason: 'Adding team structure section for better project organization'
          },
          {
            type: 'replace',
            position: { line: 4, column: 0 },
            oldContent: '## Goals\n- Define project scope\n- Establish timeline',
            newContent: '## Goals\n\n- **Define project scope**: Clearly outline what is and isn\'t included\n- **Establish timeline**: Set realistic milestones and deadlines',
            reason: 'Improved formatting and clarity for goals section'
          }
        ],
        confidence: 0.85
      }
    }
    
    chatSessionsStore.addMessage(mockAgent.id, artifactChangeMessage)
    await nextTick()
    
    // Verify message type shows as "artifact_change"
    const changeMessages = chatInterface.findAllComponents(ChatMessage)
    const changeMessage = changeMessages[changeMessages.length - 1]
    expect(changeMessage.vm.message.type).toBe('artifact_change')
    
    // Verify preview shows proposed changes with diff highlighting
    const diffPreview = changeMessage.find('[data-testid="diff-preview"]')
    expect(diffPreview.exists()).toBe(true)
    
    const insertedContent = diffPreview.find('[data-testid="diff-insert"]')
    expect(insertedContent.exists()).toBe(true)
    expect(insertedContent.text()).toContain('Team Structure')
    
    const replacedContent = diffPreview.find('[data-testid="diff-replace"]')
    expect(replacedContent.exists()).toBe(true)
    expect(replacedContent.text()).toContain('Define project scope')
    
    // Verify "Apply Changes" and "Reject" buttons appear
    const applyButton = changeMessage.find('[data-testid="apply-changes-button"]')
    const rejectButton = changeMessage.find('[data-testid="reject-changes-button"]')
    
    expect(applyButton.exists()).toBe(true)
    expect(rejectButton.exists()).toBe(true)
    expect(applyButton.text()).toBe('Apply Changes')
    expect(rejectButton.text()).toBe('Reject')
    
    // Verify confidence level is displayed
    const confidenceDisplay = changeMessage.find('[data-testid="confidence-level"]')
    expect(confidenceDisplay.exists()).toBe(true)
    expect(confidenceDisplay.text()).toContain('85%')
  })

  it('should handle chat session management', async () => {
    // Start chat
    const agentCard = workspaceWrapper.findComponent(AgentCard)
    const chatButton = agentCard.find('[data-testid="agent-chat-button"]')
    await chatButton.trigger('click')
    await nextTick()
    
    // Verify session created in store
    const sessions = chatSessionsStore.sessions.get()
    expect(sessions.length).toBe(1)
    expect(sessions[0].agentId).toBe(mockAgent.id)
    expect(sessions[0].messages).toEqual([])
    
    // Send message
    const chatInterface = workspaceWrapper.findComponent(ChatInterface)
    const messageInput = chatInterface.find('[data-testid="message-input"]')
    await messageInput.setValue('Test message')
    await messageInput.trigger('keydown.enter')
    await nextTick()
    
    // Verify message added to session
    const updatedSessions = chatSessionsStore.sessions.get()
    expect(updatedSessions[0].messages.length).toBe(1)
    expect(updatedSessions[0].messages[0].content).toBe('Test message')
    
    // Close chat
    const closeButton = chatInterface.find('[data-testid="close-chat-button"]')
    await closeButton.trigger('click')
    await nextTick()
    
    // Verify chat closes but session persists
    expect(chatInterface.vm.isVisible).toBe(false)
    expect(chatSessionsStore.sessions.get().length).toBe(1)
  })

  it('should handle artifact attachment and context', async () => {
    // Start chat and attach artifact
    const agentCard = workspaceWrapper.findComponent(AgentCard)
    const chatButton = agentCard.find('[data-testid="agent-chat-button"]')
    await chatButton.trigger('click')
    await nextTick()
    
    const chatInterface = workspaceWrapper.findComponent(ChatInterface)
    
    // Attach artifact
    const attachmentButton = chatInterface.find('[data-testid="attachment-button"]')
    await attachmentButton.trigger('click')
    await nextTick()
    
    const artifactDropdown = chatInterface.find('[data-testid="artifact-dropdown"]')
    await artifactDropdown.setValue('artifact-doc-1')
    await nextTick()
    
    // Verify artifact context is set
    expect(chatInterface.vm.attachedArtifact).toBeDefined()
    expect(chatInterface.vm.attachedArtifact.id).toBe('artifact-doc-1')
    
    // Send message with context
    const messageInput = chatInterface.find('[data-testid="message-input"]')
    await messageInput.setValue('Review this document')
    await messageInput.trigger('keydown.enter')
    await nextTick()
    
    // Verify message includes artifact context
    const session = chatSessionsStore.sessions.get()[0]
    const message = session.messages[0]
    expect(message.artifactContext).toBeDefined()
    expect(message.artifactContext.artifactId).toBe('artifact-doc-1')
    
    // Remove artifact attachment
    const removeAttachmentButton = chatInterface.find('[data-testid="remove-attachment-button"]')
    await removeAttachmentButton.trigger('click')
    await nextTick()
    
    expect(chatInterface.vm.attachedArtifact).toBeNull()
  })

  it('should handle different message types and formatting', async () => {
    // Start chat
    const agentCard = workspaceWrapper.findComponent(AgentCard)
    const chatButton = agentCard.find('[data-testid="agent-chat-button"]')
    await chatButton.trigger('click')
    await nextTick()
    
    const chatInterface = workspaceWrapper.findComponent(ChatInterface)
    
    // Test different message types
    const messageTypes = [
      { content: 'Plain text message', expectedType: 'text' },
      { content: '```javascript\nconsole.log("code");\n```', expectedType: 'code' },
      { content: 'Message with **markdown** formatting', expectedType: 'markdown' }
    ]
    
    for (const messageType of messageTypes) {
      const messageInput = chatInterface.find('[data-testid="message-input"]')
      await messageInput.setValue(messageType.content)
      await messageInput.trigger('keydown.enter')
      await nextTick()
    }
    
    // Verify all messages are properly formatted
    const chatMessages = chatInterface.findAllComponents(ChatMessage)
    expect(chatMessages.length).toBe(messageTypes.length)
    
    for (let i = 0; i < messageTypes.length; i++) {
      const message = chatMessages[i]
      const messageContent = message.find('[data-testid="message-content"]')
      
      if (messageTypes[i].expectedType === 'code') {
        expect(messageContent.find('code').exists()).toBe(true)
      } else if (messageTypes[i].expectedType === 'markdown') {
        expect(messageContent.find('strong').exists()).toBe(true)
      }
    }
  })

  it('should handle chat errors gracefully', async () => {
    // Mock service error
    jest.spyOn(artifactorService, 'processMessage').mockRejectedValue(new Error('Agent processing failed'))
    
    // Start chat
    const agentCard = workspaceWrapper.findComponent(AgentCard)
    const chatButton = agentCard.find('[data-testid="agent-chat-button"]')
    await chatButton.trigger('click')
    await nextTick()
    
    const chatInterface = workspaceWrapper.findComponent(ChatInterface)
    
    // Send message that will fail
    const messageInput = chatInterface.find('[data-testid="message-input"]')
    await messageInput.setValue('This will fail')
    await messageInput.trigger('keydown.enter')
    await nextTick()
    
    // Wait for error handling
    await new Promise(resolve => setTimeout(resolve, 100))
    
    // Verify error message appears
    const errorMessage = chatInterface.find('[data-testid="error-message"]')
    expect(errorMessage.exists()).toBe(true)
    expect(errorMessage.text()).toContain('Agent encountered an error')
    
    // Verify agent status shows error
    expect(agentCard.vm.agent.status).toBe('error')
    
    const agentStatus = chatInterface.find('[data-testid="agent-status"]')
    expect(agentStatus.text()).toBe('error')
    expect(agentStatus.classes()).toContain('status-error')
    
    // Verify retry functionality
    const retryButton = chatInterface.find('[data-testid="retry-message-button"]')
    expect(retryButton.exists()).toBe(true)
    
    // Test recovery with new message
    jest.spyOn(artifactorService, 'processMessage').mockResolvedValue({
      type: 'text',
      content: 'Recovery successful',
      suggestions: []
    })
    
    await messageInput.setValue('Recovery test')
    await messageInput.trigger('keydown.enter')
    await nextTick()
    
    // Verify agent recovers
    expect(agentCard.vm.agent.status).toBe('idle')
  })
})