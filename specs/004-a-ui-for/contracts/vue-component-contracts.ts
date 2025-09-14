/**
 * Vue Component Contracts - Artifactor UI System
 * 
 * Defines the expected props, events, and slots for all Vue components.
 * These contracts serve as the interface specification for TDD development.
 * 
 * Generated: 2025-09-10
 */

// Agent Management Components

export interface AgentCardProps {
  agent: UIAgent
  selected?: boolean
  showRelationships?: boolean
}

export interface AgentCardEvents {
  select: (agentId: string) => void
  edit: (agentId: string) => void
  delete: (agentId: string) => void
  chat: (agentId: string) => void
}

export interface AgentListProps {
  agents: UIAgent[]
  selectedId?: string
  filterBy?: string
  sortBy?: 'name' | 'lastActivity' | 'status'
}

export interface AgentListEvents {
  selectAgent: (agentId: string) => void
  createAgent: () => void
  filterChange: (filter: string) => void
}

export interface AgentCreatorProps {
  templates: UITemplate[]
  visible: boolean
}

export interface AgentCreatorEvents {
  create: (agent: Omit<UIAgent, 'id'>) => void
  cancel: () => void
}

export interface AgentEditorProps {
  agent: UIAgent
  templates: UITemplate[]
  visible: boolean
}

export interface AgentEditorEvents {
  save: (changes: Partial<UIAgent>) => void
  cancel: () => void
  delete: (agentId: string) => void
}

// Artifact Management Components

export interface ArtifactCardProps {
  artifact: UIArtifact
  selected?: boolean
  showPreview?: boolean
}

export interface ArtifactCardEvents {
  select: (artifactId: string) => void
  open: (artifactId: string) => void
  rename: (artifactId: string, newName: string) => void
  delete: (artifactId: string) => void
}

export interface ArtifactListProps {
  artifacts: UIArtifact[]
  selectedId?: string
  filterBy?: string
  sortBy?: 'name' | 'lastModified' | 'type'
}

export interface ArtifactListEvents {
  selectArtifact: (artifactId: string) => void
  createArtifact: () => void
  filterChange: (filter: string) => void
}

export interface ArtifactEditorProps {
  artifact: UIArtifact
  pendingChanges: PendingChange[]
  readonly?: boolean
}

export interface ArtifactEditorEvents {
  contentChange: (artifactId: string, content: string) => void
  save: (artifactId: string) => void
  applyChange: (artifactId: string, changeId: string) => void
  rejectChange: (artifactId: string, changeId: string) => void
}

export interface ArtifactCreatorProps {
  visible: boolean
  defaultType?: 'markdown' | 'json' | 'text'
}

export interface ArtifactCreatorEvents {
  create: (artifact: Omit<UIArtifact, 'id' | 'version' | 'lastModified'>) => void
  cancel: () => void
}

// Chat Interface Components

export interface ChatWindowProps {
  session: ChatSession
  agent: UIAgent
  artifact?: UIArtifact
  visible: boolean
  position?: { x: number, y: number }
}

export interface ChatWindowEvents {
  sendMessage: (sessionId: string, content: string) => void
  close: (sessionId: string) => void
  minimize: (sessionId: string) => void
  attachArtifact: (sessionId: string, artifactId: string) => void
}

export interface ChatMessageProps {
  message: ChatMessage
  agent?: UIAgent
  showTimestamp?: boolean
}

export interface ChatMessageEvents {
  copyContent: (content: string) => void
  applyArtifactChange: (changeId: string) => void
}

export interface ChatListProps {
  sessions: ChatSession[]
  agents: Record<string, UIAgent>
}

export interface ChatListEvents {
  openChat: (sessionId: string) => void
  startNewChat: (agentId: string) => void
  deleteChat: (sessionId: string) => void
}

// Graph Visualization Components

export interface AgentGraphProps {
  nodes: GraphNode[]
  links: GraphLink[]
  viewport: { x: number, y: number, scale: number }
  selectedNodeId?: string
  animationEnabled?: boolean
}

export interface AgentGraphEvents {
  nodeSelect: (nodeId: string) => void
  nodeMove: (nodeId: string, position: { x: number, y: number }) => void
  linkCreate: (sourceId: string, targetId: string) => void
  linkDelete: (linkId: string) => void
  viewportChange: (viewport: { x: number, y: number, scale: number }) => void
}

export interface GraphNode {
  id: string
  name: string
  x: number
  y: number
  color: string
  status: 'idle' | 'processing' | 'error'
  size?: number
}

export interface GraphLink {
  source: string
  target: string
  type: 'collaborates' | 'reviews' | 'depends_on' | 'notifies'
  strength: number
  bidirectional?: boolean
}

export interface GraphControlsProps {
  viewport: { x: number, y: number, scale: number }
  animationEnabled: boolean
}

export interface GraphControlsEvents {
  zoomIn: () => void
  zoomOut: () => void
  resetView: () => void
  toggleAnimation: (enabled: boolean) => void
  centerOnNode: (nodeId: string) => void
}

// Template Management Components

export interface TemplateCardProps {
  template: UITemplate
  selected?: boolean
  showDetails?: boolean
}

export interface TemplateCardEvents {
  select: (templateId: string) => void
  edit: (templateId: string) => void
  duplicate: (templateId: string) => void
  delete: (templateId: string) => void
}

export interface TemplateEditorProps {
  template?: UITemplate
  visible: boolean
}

export interface TemplateEditorEvents {
  save: (template: UITemplate) => void
  cancel: () => void
  validate: (schema: string) => boolean
}

// Workspace Components

export interface WorkspaceHeaderProps {
  workspace: Workspace
  currentView: 'agents' | 'artifacts' | 'graph' | 'chat'
  unsavedChanges: boolean
}

export interface WorkspaceHeaderEvents {
  viewChange: (view: 'agents' | 'artifacts' | 'graph' | 'chat') => void
  save: () => void
  export: () => void
  import: (data: string) => void
  settings: () => void
}

export interface SidebarProps {
  collapsed: boolean
  currentView: string
}

export interface SidebarEvents {
  toggle: () => void
  navigate: (view: string) => void
}

// Utility Components

export interface ProcessingIndicatorProps {
  active: boolean
  message?: string
  progress?: number // 0-100
}

export interface ConfirmDialogProps {
  visible: boolean
  title: string
  message: string
  confirmText?: string
  cancelText?: string
  dangerous?: boolean
}

export interface ConfirmDialogEvents {
  confirm: () => void
  cancel: () => void
}

export interface NotificationProps {
  notifications: Notification[]
}

export interface NotificationEvents {
  dismiss: (notificationId: string) => void
  action: (notificationId: string, actionId: string) => void
}

export interface Notification {
  id: string
  type: 'info' | 'success' | 'warning' | 'error'
  title: string
  message: string
  timestamp: Date
  actions?: Array<{
    id: string
    label: string
    primary?: boolean
  }>
}

// Change Review Components

export interface ChangeReviewProps {
  changes: PendingChange[]
  artifact: UIArtifact
  visible: boolean
}

export interface ChangeReviewEvents {
  applyChange: (changeId: string) => void
  rejectChange: (changeId: string) => void
  applyAll: () => void
  rejectAll: () => void
  close: () => void
}

export interface DiffViewerProps {
  oldContent: string
  newContent: string
  language?: string
  showLineNumbers?: boolean
}

export interface DiffViewerEvents {
  accept: () => void
  reject: () => void
}

// Error Handling Components

export interface ErrorBoundaryProps {
  fallback?: string | (() => string)
}

export interface ErrorBoundaryEvents {
  error: (error: Error, errorInfo: any) => void
  retry: () => void
}

export interface ErrorMessageProps {
  error: Error
  context?: string
  showDetails?: boolean
}

export interface ErrorMessageEvents {
  retry: () => void
  dismiss: () => void
  reportBug: (error: Error, context: string) => void
}

// Type Definitions for Testing

export interface ComponentTestProps<P = any> {
  props: P
  expectedEvents?: string[]
  expectedSlots?: string[]
  mockData?: any
}

export interface ComponentTestResult {
  component: any
  wrapper: any
  emitted: Record<string, any[]>
  rendered: string
}

// Contract Validation

export interface ContractViolation {
  component: string
  property: string
  expected: string
  actual: string
  severity: 'error' | 'warning'
}

export function validateComponentContract<P, E>(
  component: any,
  props: P,
  events: E
): ContractViolation[] {
  // Implementation will validate that component matches contract
  return []
}

// Export all interfaces for use in tests and implementation
export type {
  UIAgent,
  UIArtifact,
  UITemplate,
  AgentRelationship,
  ChatSession,
  ChatMessage,
  ChangeEvent,
  PendingChange,
  Workspace
} from '../data-model.md'