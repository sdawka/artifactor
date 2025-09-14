# Quickstart Guide - Artifactor UI System

**Generated**: 2025-09-10  
**Purpose**: Executable test scenarios that validate the complete user journey from agent creation to artifact collaboration.

## Prerequisites

Before running the quickstart scenarios, ensure:

```bash
# Install dependencies
npm install

# Start development server
npm run dev

# Open browser to http://localhost:5173
# The UI should load with an empty workspace
```

## Scenario 1: Create Your First Agent

**Objective**: Validate agent creation workflow and template integration.

### Steps

1. **Access Agent Creation**
   - Navigate to the Agents view (should be default)
   - Click "Create New Agent" button
   - Verify the agent creator modal opens

2. **Configure Agent Template**
   - Select "Document Writer" template from dropdown
   - Verify template description appears: "Creates and maintains structured documents"
   - Verify template schema loads in preview panel

3. **Set Agent Properties**
   - Enter name: "My First Writer"
   - Add instructions: "Focus on clear, professional writing with proper formatting"
   - Select capabilities: ["writing", "editing", "formatting"]
   - Choose color: Blue (#4F46E5)

4. **Create and Verify Agent**
   - Click "Create Agent"
   - Verify modal closes and agent appears in agent list
   - Verify agent card shows correct name, template, and status (idle)
   - Verify agent is automatically selected (highlighted)

**Expected Result**: Agent successfully created and visible in the interface with correct properties.

## Scenario 2: Create and Edit an Artifact

**Objective**: Validate artifact creation, editing, and change tracking.

### Steps

1. **Create New Artifact**
   - Navigate to Artifacts view
   - Click "Create New Artifact" button
   - Select type: "Markdown"
   - Enter name: "Project Documentation"
   - Add initial content:
   ```markdown
   # Project Overview
   
   This document outlines the key objectives and requirements.
   
   ## Goals
   - Define project scope
   - Establish timeline
   ```

2. **Save and Verify Artifact**
   - Click "Create Artifact"
   - Verify artifact appears in artifact list
   - Verify artifact is selected and opens in editor
   - Verify content is displayed with markdown syntax highlighting

3. **Edit Artifact Content**
   - Add new section:
   ```markdown
   ## Team Structure
   - Project Manager: [TBD]  
   - Lead Developer: [TBD]
   - QA Engineer: [TBD]
   ```
   - Verify "unsaved changes" indicator appears
   - Press Ctrl+S to save
   - Verify indicator disappears and version increments

4. **Verify Version History**
   - Click version history button (clock icon)
   - Verify two versions are shown: initial and current
   - Click on first version to view diff
   - Verify added content is highlighted in green

**Expected Result**: Artifact created, edited, and version history properly tracked.

## Scenario 3: Agent-User Chat Interaction

**Objective**: Validate real-time chat functionality with AI agent.

### Steps

1. **Start Chat Session**
   - From agent card for "My First Writer", click chat button
   - Verify chat window opens as floating panel
   - Verify chat shows agent name and status
   - Verify message input is focused

2. **Send Initial Message**
   - Type: "Hello! Can you help me improve the project documentation?"
   - Press Enter to send
   - Verify message appears in chat with "user" label and timestamp
   - Verify agent status changes to "processing" with loading indicator

3. **Receive Agent Response**
   - Wait for agent response (simulated or real)
   - Verify agent message appears with agent name and timestamp
   - Verify message type shows as "text" with typing animation
   - Verify agent status returns to "idle"

4. **Attach Artifact to Chat**
   - Click attachment button (paperclip icon)
   - Select "Project Documentation" artifact from dropdown
   - Verify artifact name appears in chat context
   - Send message: "Please suggest improvements to this document"

5. **Receive Artifact Suggestion**
   - Wait for agent response with artifact suggestions
   - Verify message type shows as "artifact_change"
   - Verify preview shows proposed changes with diff highlighting
   - Verify "Apply Changes" and "Reject" buttons appear

**Expected Result**: Successful chat interaction with artifact context and change suggestions.

## Scenario 4: Agent Relationship Graph

**Objective**: Validate visual agent relationships and graph interactions.

### Steps

1. **Create Second Agent**
   - Create new agent with "Code Reviewer" template
   - Name: "Code Quality Assistant"
   - Instructions: "Review code for best practices and security"
   - Color: Green (#10B981)

2. **Access Graph View**
   - Navigate to Graph view
   - Verify both agents appear as nodes with correct colors
   - Verify nodes are positioned with default layout
   - Verify zoom and pan controls are visible

3. **Create Agent Relationship**
   - Drag from "My First Writer" to "Code Quality Assistant"
   - Select relationship type: "Collaborates"
   - Set bidirectional: true
   - Add description: "Writer collaborates with reviewer for quality assurance"
   - Click "Create Relationship"

4. **Verify Graph Updates**
   - Verify link appears between agents with arrow/line
   - Verify relationship strength affects link thickness
   - Verify tooltips show relationship details on hover
   - Test drag to reposition nodes

5. **Test Graph Controls**
   - Use zoom in/out buttons to test viewport scaling
   - Use pan controls to move around graph
   - Click "Reset View" to center and fit all nodes
   - Toggle animation on/off to test force simulation

**Expected Result**: Visual graph with connected agents and interactive controls working properly.

## Scenario 5: Real-time Artifact Collaboration

**Objective**: Validate agent processing of user edits with live feedback.

### Steps

1. **Open Artifact for Collaborative Editing**
   - Open "Project Documentation" in editor
   - Verify both agents are visible in sidebar with status indicators
   - Verify no pending changes initially

2. **Make User Edit**
   - Add new section at end of document:
   ```markdown
   ## Technology Stack
   - Frontend: Vue.js 3
   - Backend: Node.js
   - Database: PostgreSQL
   ```
   - Save changes
   - Verify both agents show "processing" status

3. **Review Agent Suggestions**
   - Wait for processing to complete
   - Verify "Pending Changes" panel appears with suggestions
   - Verify each suggestion shows:
     - Agent name and confidence level
     - Change type (insert/replace/delete)
     - Diff preview with old/new content
     - Reason for suggested change

4. **Apply and Reject Changes**
   - Apply one suggestion with high confidence (>80%)
   - Reject one suggestion with explanation
   - Verify applied changes appear in editor
   - Verify rejected changes are removed from pending list
   - Verify artifact version increments

5. **Verify Change History**
   - Check change history panel
   - Verify entries for user edit, applied suggestion, and rejected suggestion
   - Verify each entry shows source (user or agent ID) and timestamp
   - Click on history item to see diff

**Expected Result**: Seamless real-time collaboration with agents processing user edits and providing contextual suggestions.

## Scenario 6: Workspace Persistence

**Objective**: Validate local storage, auto-save, and data persistence.

### Steps

1. **Verify Auto-Save Functionality**
   - Make small edit to artifact content
   - Wait 5 seconds without manual save
   - Verify auto-save indicator shows "Saving..." then "Saved"
   - Check browser localStorage to confirm data persisted

2. **Test Workspace Export**
   - Click workspace settings menu
   - Select "Export Workspace"
   - Verify JSON file downloads with current date
   - Open exported file to verify all data included:
     - Agents with templates and relationships
     - Artifacts with content and version history
     - Chat sessions with message history

3. **Simulate Browser Refresh**
   - Refresh the browser page (F5)
   - Verify all data loads correctly:
     - Agent list shows both created agents
     - Artifact list shows created documents
     - Graph view shows relationships
     - Chat history is preserved

4. **Test Workspace Import**
   - Create new artifact: "Test Import"
   - Export workspace again
   - Clear all data (simulated fresh install)
   - Import previously exported workspace file
   - Verify all original data restored including:
     - Both agents with correct properties
     - All artifacts with content
     - Agent relationships in graph
     - Chat session history

**Expected Result**: Complete workspace state persisted and restored accurately across browser sessions.

## Performance Validation

**Objective**: Verify the system meets performance requirements under load.

### Memory Usage Test
```javascript
// Run in browser console
console.log('Memory usage:', performance.memory)
// Baseline: < 50MB for empty workspace
// With 100 agents and artifacts: < 200MB
```

### UI Responsiveness Test
- Create 20+ agents rapidly
- Verify UI remains responsive (<100ms interactions)
- Test graph with 50+ nodes and relationships
- Verify 60fps animation during graph interactions

### Processing Indicator Test
- Simulate slow agent response (5+ seconds)
- Verify processing indicators show throughout
- Verify no UI blocking during agent operations
- Test concurrent agent processing (3+ agents)

## Error Handling Validation

**Objective**: Verify graceful error handling and recovery.

### Steps

1. **Network Error Simulation**
   - Disconnect network during agent chat
   - Verify error message appears: "Connection lost. Messages will send when connection resumes."
   - Reconnect network
   - Verify pending messages send automatically

2. **Invalid Artifact Content**
   - Create JSON artifact with invalid syntax
   - Verify validation error shows in editor
   - Verify save is disabled until content is valid
   - Fix syntax and verify error clears

3. **Agent Processing Error**
   - Send message that triggers agent error
   - Verify error message in chat: "Agent encountered an error. Please try again."
   - Verify agent status shows "error" with red indicator
   - Send new message to verify recovery

4. **Storage Quota Exceeded**
   - Fill localStorage near quota limit
   - Verify warning message: "Storage space low. Consider exporting and clearing old data."
   - Verify graceful degradation with auto-save disabled

**Expected Result**: All error scenarios handled gracefully with clear user feedback and recovery options.

## Success Criteria

✅ **All scenarios complete without errors**  
✅ **Performance requirements met** (<100ms UI, <50MB base memory, 60fps animations)  
✅ **Data persistence works** (refresh, export/import successful)  
✅ **Real-time features function** (chat, collaboration, processing indicators)  
✅ **Error handling graceful** (network, validation, processing errors)  
✅ **Graph visualization interactive** (drag, zoom, relationships)  
✅ **Agent-artifact integration seamless** (suggestions, change tracking)  

## Troubleshooting

### Common Issues

**Chat not responding**: Check browser console for LLM client errors  
**Graph not rendering**: Verify D3.js loaded, check SVG container dimensions  
**Auto-save failing**: Check localStorage permissions and quota  
**Agents stuck processing**: Check Artifactor library event subscriptions  
**Performance issues**: Monitor memory usage, check for event listener leaks

### Debug Mode

Enable debug logging:
```javascript
localStorage.setItem('artifactor:debug', 'true')
```

This enables detailed logging for:
- Store mutations and subscriptions  
- Artifactor library events
- Component lifecycle events
- Performance timing measurements

## Next Steps

After successful quickstart validation:

1. Run automated test suite: `npm run test`
2. Run E2E tests: `npm run test:e2e`  
3. Review component contracts in `/contracts/`
4. Check integration with Artifactor library
5. Validate against all functional requirements in spec.md

The quickstart scenarios should complete in **15-20 minutes** and validate all core user workflows defined in the feature specification.