import { createRouter, createWebHistory, type RouteRecordRaw } from 'vue-router'

// Lazy load views for better performance
const HomeView = () => import('../views/HomeView.vue')
const WorkspaceView = () => import('../views/WorkspaceView.vue')
const AgentsView = () => import('../views/AgentsView.vue')
const ArtifactsView = () => import('../views/ArtifactsView.vue')
const ChatView = () => import('../views/ChatView.vue')

// Lazy load specific components for detailed views
const ArtifactViewer = () => import('../components/artifacts/ArtifactViewer.vue')
const ArtifactEditor = () => import('../components/artifacts/ArtifactEditor.vue')
const AgentCreator = () => import('../components/agents/AgentCreator.vue')
const RelationshipGraph = () => import('../components/graph/RelationshipGraph.vue')

/**
 * Router configuration for the Artifactor UI
 * Includes lazy loading for performance and nested routes for complex views
 */
const routes: RouteRecordRaw[] = [
  {
    path: '/',
    name: 'Home',
    component: HomeView,
    meta: {
      title: 'Artifactor - AI Agent Management'
    }
  },
  {
    path: '/workspace',
    name: 'Workspace',
    component: WorkspaceView,
    meta: {
      title: 'Workspace - Artifactor',
      requiresWorkspace: true
    },
    children: [
      {
        path: 'graph',
        name: 'WorkspaceGraph',
        component: RelationshipGraph,
        meta: {
          title: 'Relationship Graph - Artifactor'
        }
      }
    ]
  },
  {
    path: '/agents',
    name: 'Agents',
    component: AgentsView,
    meta: {
      title: 'AI Agents - Artifactor',
      requiresWorkspace: true
    },
    children: [
      {
        path: 'create',
        name: 'CreateAgent',
        component: AgentCreator,
        meta: {
          title: 'Create Agent - Artifactor'
        }
      },
      {
        path: ':agentId',
        name: 'AgentDetail',
        component: () => import('../components/agents/AgentCard.vue'),
        props: true,
        meta: {
          title: 'Agent Details - Artifactor'
        }
      }
    ]
  },
  {
    path: '/artifacts',
    name: 'Artifacts',
    component: ArtifactsView,
    meta: {
      title: 'Artifacts - Artifactor',
      requiresWorkspace: true
    },
    children: [
      {
        path: ':artifactId',
        name: 'ArtifactView',
        component: ArtifactViewer,
        props: true,
        meta: {
          title: 'View Artifact - Artifactor'
        }
      },
      {
        path: ':artifactId/edit',
        name: 'ArtifactEdit',
        component: ArtifactEditor,
        props: true,
        meta: {
          title: 'Edit Artifact - Artifactor'
        }
      }
    ]
  },
  {
    path: '/chat',
    name: 'Chat',
    component: ChatView,
    meta: {
      title: 'AI Chat - Artifactor',
      requiresWorkspace: true
    },
    children: [
      {
        path: ':sessionId?',
        name: 'ChatSession',
        component: ChatView,
        props: true,
        meta: {
          title: 'Chat Session - Artifactor'
        }
      }
    ]
  },
  {
    path: '/404',
    name: 'NotFound',
    component: () => import('../views/NotFoundView.vue'),
    meta: {
      title: 'Page Not Found - Artifactor'
    }
  },
  {
    path: '/:pathMatch(.*)*',
    redirect: '/404'
  }
]

export const router = createRouter({
  history: createWebHistory(),
  routes,
  scrollBehavior(to, from, savedPosition) {
    // Return to saved position if available (browser back/forward)
    if (savedPosition) {
      return savedPosition
    }
    
    // Scroll to anchor if present
    if (to.hash) {
      return {
        el: to.hash,
        behavior: 'smooth'
      }
    }
    
    // Scroll to top for new routes
    return { top: 0 }
  }
})

// Navigation guards
router.beforeEach(async (to, from, next) => {
  // Set document title
  const title = to.meta?.title as string
  if (title) {
    document.title = title
  }

  // Check workspace requirement
  if (to.meta?.requiresWorkspace) {
    // Import store dynamically to avoid circular dependency
    const { workspaceStore } = await import('../stores/workspaceStore')
    const currentWorkspace = workspaceStore.get()
    
    if (!currentWorkspace) {
      // Redirect to home if no workspace is loaded
      next({ name: 'Home' })
      return
    }
  }

  next()
})

// Handle router errors
router.onError((error) => {
  console.error('Router error:', error)
  
  // Navigate to 404 for route not found errors
  if (error.message.includes('Failed to resolve component')) {
    router.push('/404')
  }
})

export default router