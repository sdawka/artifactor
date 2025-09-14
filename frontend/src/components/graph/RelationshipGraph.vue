<template>
  <div class="relationship-graph" data-testid="relationship-graph">
    <!-- Controls Header -->
    <div class="relationship-graph__controls">
      <div class="relationship-graph__controls-left">
        <button
          class="relationship-graph__control-btn"
          :class="{ 'relationship-graph__control-btn--active': layoutMode === 'force' }"
          @click="setLayoutMode('force')"
        >
          🌀 Force
        </button>
        <button
          class="relationship-graph__control-btn"
          :class="{ 'relationship-graph__control-btn--active': layoutMode === 'hierarchical' }"
          @click="setLayoutMode('hierarchical')"
        >
          📊 Hierarchical
        </button>
        <button
          class="relationship-graph__control-btn"
          :class="{ 'relationship-graph__control-btn--active': layoutMode === 'circular' }"
          @click="setLayoutMode('circular')"
        >
          ⭕ Circular
        </button>
      </div>

      <div class="relationship-graph__controls-center">
        <div class="relationship-graph__search">
          <input
            v-model="searchQuery"
            type="text"
            placeholder="Search agents..."
            class="relationship-graph__search-input"
            data-testid="search-input"
          />
        </div>
        
        <div class="relationship-graph__filters">
          <select v-model="relationshipFilter" class="relationship-graph__filter-select">
            <option value="">All Relationships</option>
            <option value="collaborates">Collaborates</option>
            <option value="reviews">Reviews</option>
            <option value="depends_on">Depends On</option>
            <option value="notifies">Notifies</option>
          </select>
        </div>
      </div>

      <div class="relationship-graph__controls-right">
        <button
          class="relationship-graph__control-btn"
          :aria-label="'Zoom in'"
          @click="zoomIn"
        >
          🔍+
        </button>
        <button
          class="relationship-graph__control-btn"
          :aria-label="'Zoom out'"
          @click="zoomOut"
        >
          🔍-
        </button>
        <button
          class="relationship-graph__control-btn"
          :aria-label="'Reset zoom'"
          @click="resetZoom"
        >
          🎯
        </button>
        <button
          class="relationship-graph__control-btn"
          :aria-label="'Toggle fullscreen'"
          @click="toggleFullscreen"
        >
          {{ isFullscreen ? '🪟' : '📺' }}
        </button>
      </div>
    </div>

    <!-- Legend -->
    <div class="relationship-graph__legend" data-testid="legend">
      <div class="relationship-graph__legend-title">Relationships</div>
      <div class="relationship-graph__legend-items">
        <div
          v-for="type in relationshipTypes"
          :key="type.value"
          class="relationship-graph__legend-item"
        >
          <div
            class="relationship-graph__legend-line"
            :style="{ backgroundColor: type.color }"
          ></div>
          <span class="relationship-graph__legend-icon">{{ type.icon }}</span>
          <span class="relationship-graph__legend-label">{{ type.label }}</span>
        </div>
      </div>
    </div>

    <!-- Main Graph Container -->
    <div
      ref="graphContainer"
      class="relationship-graph__container"
      :class="{ 'relationship-graph__container--fullscreen': isFullscreen }"
      data-testid="graph-container"
    >
      <!-- Loading State -->
      <div v-if="loading" class="relationship-graph__loading">
        <span class="relationship-graph__loading-spinner"></span>
        Loading graph...
      </div>

      <!-- Empty State -->
      <div v-else-if="filteredAgents.length === 0" class="relationship-graph__empty">
        <div class="relationship-graph__empty-icon">🤖</div>
        <div class="relationship-graph__empty-title">No agents to display</div>
        <div class="relationship-graph__empty-description">
          Create some agents to see their relationships visualized here.
        </div>
      </div>

      <!-- SVG will be rendered here by D3 -->
      <svg
        ref="svgElement"
        class="relationship-graph__svg"
        :width="svgDimensions.width"
        :height="svgDimensions.height"
      >
        <!-- Defs for patterns, gradients, markers -->
        <defs>
          <!-- Arrow markers for relationship direction -->
          <marker
            v-for="type in relationshipTypes"
            :key="`arrow-${type.value}`"
            :id="`arrow-${type.value}`"
            viewBox="0 -5 10 10"
            refX="8"
            refY="0"
            markerWidth="6"
            markerHeight="6"
            orient="auto"
            markerUnits="strokeWidth"
          >
            <path
              d="M0,-5L10,0L0,5"
              :fill="type.color"
              stroke="none"
            />
          </marker>
          
          <!-- Glow filter for selected nodes -->
          <filter id="glow">
            <feGaussianBlur stdDeviation="3" result="coloredBlur"/>
            <feMerge> 
              <feMergeNode in="coloredBlur"/>
              <feMergeNode in="SourceGraphic"/>
            </feMerge>
          </filter>
        </defs>

        <!-- Background grid (optional) -->
        <g v-if="showGrid" class="relationship-graph__grid">
          <!-- Grid lines will be drawn by D3 -->
        </g>

        <!-- Links/Edges -->
        <g class="relationship-graph__links"></g>

        <!-- Link Labels -->
        <g class="relationship-graph__link-labels"></g>

        <!-- Nodes -->
        <g class="relationship-graph__nodes"></g>

        <!-- Node Labels -->
        <g class="relationship-graph__node-labels"></g>
      </svg>

      <!-- Tooltip -->
      <div
        ref="tooltip"
        class="relationship-graph__tooltip"
        data-testid="tooltip"
        :style="tooltipStyle"
      >
        <div v-if="tooltipData" class="relationship-graph__tooltip-content">
          <div v-if="tooltipData.type === 'agent'" class="relationship-graph__tooltip-agent">
            <div class="relationship-graph__tooltip-title">{{ tooltipData.name }}</div>
            <div class="relationship-graph__tooltip-template">{{ tooltipData.template.name }}</div>
            <div class="relationship-graph__tooltip-status">Status: {{ tooltipData.status }}</div>
            <div v-if="tooltipData.capabilities.length > 0" class="relationship-graph__tooltip-capabilities">
              Capabilities: {{ tooltipData.capabilities.slice(0, 3).join(', ') }}
              <span v-if="tooltipData.capabilities.length > 3">+{{ tooltipData.capabilities.length - 3 }}</span>
            </div>
          </div>
          
          <div v-else-if="tooltipData.type === 'relationship'" class="relationship-graph__tooltip-relationship">
            <div class="relationship-graph__tooltip-title">{{ getRelationshipLabel(tooltipData.relationshipType) }}</div>
            <div class="relationship-graph__tooltip-agents">
              {{ tooltipData.sourceAgent.name }} → {{ tooltipData.targetAgent.name }}
            </div>
            <div v-if="tooltipData.description" class="relationship-graph__tooltip-description">
              {{ tooltipData.description }}
            </div>
            <div v-if="tooltipData.strength" class="relationship-graph__tooltip-strength">
              Strength: {{ tooltipData.strength }}/10
            </div>
          </div>
        </div>
      </div>
    </div>

    <!-- Graph Statistics -->
    <div class="relationship-graph__stats" data-testid="stats">
      <div class="relationship-graph__stat">
        <span class="relationship-graph__stat-value">{{ filteredAgents.length }}</span>
        <span class="relationship-graph__stat-label">Agents</span>
      </div>
      <div class="relationship-graph__stat">
        <span class="relationship-graph__stat-value">{{ filteredRelationships.length }}</span>
        <span class="relationship-graph__stat-label">Relationships</span>
      </div>
      <div class="relationship-graph__stat">
        <span class="relationship-graph__stat-value">{{ connectedComponents }}</span>
        <span class="relationship-graph__stat-label">Components</span>
      </div>
      <div v-if="selectedAgent" class="relationship-graph__stat relationship-graph__stat--selected">
        <span class="relationship-graph__stat-value">{{ selectedAgent.name }}</span>
        <span class="relationship-graph__stat-label">Selected</span>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref, computed, watch, onMounted, onUnmounted, nextTick } from 'vue'
import * as d3 from 'd3'
import type { UIAgent, AgentRelationship, AgentRelationshipType } from '../../types/Agent'

// Props
interface RelationshipGraphProps {
  agents: UIAgent[]
  relationships: AgentRelationship[]
  selectedAgentId?: string
  loading?: boolean
  interactive?: boolean
}

const props = withDefaults(defineProps<RelationshipGraphProps>(), {
  selectedAgentId: '',
  loading: false,
  interactive: true
})

// Events
interface RelationshipGraphEvents {
  'agent:select': [agentId: string]
  'agent:hover': [agentId: string | null]
  'relationship:select': [relationshipId: string]
  'layout:change': [layout: string]
}

const emit = defineEmits<RelationshipGraphEvents>()

// Reactive state
const graphContainer = ref<HTMLDivElement>()
const svgElement = ref<SVGElement>()
const tooltip = ref<HTMLDivElement>()

const searchQuery = ref('')
const relationshipFilter = ref<AgentRelationshipType | ''>('')
const layoutMode = ref<'force' | 'hierarchical' | 'circular'>('force')
const isFullscreen = ref(false)
const showGrid = ref(false)

// Graph state
const svgDimensions = ref({ width: 800, height: 600 })
const zoomTransform = ref({ x: 0, y: 0, k: 1 })
const tooltipData = ref<any>(null)
const tooltipStyle = ref({ display: 'none', left: '0px', top: '0px' })

// D3 instances
let simulation: d3.Simulation<any, any> | null = null
let svg: d3.Selection<SVGElement, unknown, null, undefined> | null = null
let zoom: d3.ZoomBehavior<SVGElement, unknown> | null = null

// Constants
const relationshipTypes = [
  { value: 'collaborates', label: 'Collaborates', icon: '🤝', color: '#10b981' },
  { value: 'reviews', label: 'Reviews', icon: '👁️', color: '#6366f1' },
  { value: 'depends_on', label: 'Depends On', icon: '⬅️', color: '#f59e0b' },
  { value: 'notifies', label: 'Notifies', icon: '📢', color: '#ef4444' }
] as const

// Computed properties
const filteredAgents = computed(() => {
  let filtered = props.agents
  
  if (searchQuery.value) {
    const query = searchQuery.value.toLowerCase()
    filtered = filtered.filter(agent =>
      agent.name.toLowerCase().includes(query) ||
      agent.template.name.toLowerCase().includes(query) ||
      agent.capabilities.some(cap => cap.toLowerCase().includes(query))
    )
  }
  
  return filtered
})

const filteredRelationships = computed(() => {
  let filtered = props.relationships
  
  // Filter by relationship type
  if (relationshipFilter.value) {
    filtered = filtered.filter(rel => rel.type === relationshipFilter.value)
  }
  
  // Only include relationships between visible agents
  const agentIds = new Set(filteredAgents.value.map(a => a.id))
  filtered = filtered.filter(rel => 
    agentIds.has(rel.sourceAgentId) && agentIds.has(rel.targetAgentId)
  )
  
  return filtered
})

const selectedAgent = computed(() => {
  return props.selectedAgentId ? 
    filteredAgents.value.find(a => a.id === props.selectedAgentId) : null
})

const connectedComponents = computed(() => {
  // Calculate number of connected components in the graph
  const agentIds = filteredAgents.value.map(a => a.id)
  const visited = new Set<string>()
  let components = 0
  
  const dfs = (agentId: string) => {
    if (visited.has(agentId)) return
    visited.add(agentId)
    
    filteredRelationships.value.forEach(rel => {
      if (rel.sourceAgentId === agentId && !visited.has(rel.targetAgentId)) {
        dfs(rel.targetAgentId)
      }
      if (rel.targetAgentId === agentId && !visited.has(rel.sourceAgentId)) {
        dfs(rel.sourceAgentId)
      }
    })
  }
  
  agentIds.forEach(id => {
    if (!visited.has(id)) {
      dfs(id)
      components++
    }
  })
  
  return components
})

// Methods
const initializeGraph = () => {
  if (!svgElement.value || !graphContainer.value) return

  // Set up SVG dimensions
  const containerRect = graphContainer.value.getBoundingClientRect()
  svgDimensions.value = {
    width: containerRect.width,
    height: containerRect.height - 100 // Account for controls
  }

  // Initialize D3 SVG selection
  svg = d3.select(svgElement.value)

  // Set up zoom behavior
  zoom = d3.zoom<SVGElement, unknown>()
    .scaleExtent([0.1, 4])
    .on('zoom', (event) => {
      zoomTransform.value = event.transform
      svg?.selectAll('.relationship-graph__nodes, .relationship-graph__links, .relationship-graph__node-labels, .relationship-graph__link-labels')
        .attr('transform', event.transform)
    })

  svg.call(zoom)

  // Initialize simulation
  setupSimulation()
  updateGraph()
}

const setupSimulation = () => {
  if (!svg) return

  const width = svgDimensions.value.width
  const height = svgDimensions.value.height

  simulation = d3.forceSimulation()
    .force('link', d3.forceLink().id((d: any) => d.id).distance(100).strength(0.1))
    .force('charge', d3.forceManyBody().strength(-300))
    .force('center', d3.forceCenter(width / 2, height / 2))
    .force('collision', d3.forceCollide().radius(40))

  if (layoutMode.value === 'hierarchical') {
    simulation.force('y', d3.forceY().y((d: any) => {
      // Simple hierarchical layout based on number of connections
      const connections = filteredRelationships.value.filter(r => 
        r.sourceAgentId === d.id || r.targetAgentId === d.id
      ).length
      return height * (1 - Math.min(connections / 10, 0.8))
    }).strength(0.5))
  } else if (layoutMode.value === 'circular') {
    simulation.force('x', d3.forceX().x((d: any, i: number) => {
      const angle = (i / filteredAgents.value.length) * 2 * Math.PI
      return width / 2 + Math.cos(angle) * Math.min(width, height) * 0.3
    }).strength(0.5))
    simulation.force('y', d3.forceY().y((d: any, i: number) => {
      const angle = (i / filteredAgents.value.length) * 2 * Math.PI
      return height / 2 + Math.sin(angle) * Math.min(width, height) * 0.3
    }).strength(0.5))
  }
}

const updateGraph = () => {
  if (!svg) return

  // Prepare data
  const nodes = filteredAgents.value.map(agent => ({
    id: agent.id,
    name: agent.name,
    color: agent.color,
    status: agent.status,
    template: agent.template,
    capabilities: agent.capabilities,
    x: agent.position?.x,
    y: agent.position?.y
  }))

  const links = filteredRelationships.value.map(rel => ({
    id: rel.id,
    source: rel.sourceAgentId,
    target: rel.targetAgentId,
    type: rel.type,
    bidirectional: rel.bidirectional,
    strength: rel.metadata?.strength || 5,
    description: rel.metadata?.description
  }))

  // Update simulation
  simulation?.nodes(nodes)
  simulation?.force<d3.ForceLink<any, any>>('link')?.links(links)

  // Render links
  const linkSelection = svg.select('.relationship-graph__links')
    .selectAll('.relationship-graph__link')
    .data(links, (d: any) => d.id)

  const linkEnter = linkSelection.enter()
    .append('line')
    .attr('class', 'relationship-graph__link')
    .attr('stroke', (d: any) => getRelationshipColor(d.type))
    .attr('stroke-width', (d: any) => Math.max(1, d.strength / 2))
    .attr('stroke-opacity', 0.6)
    .attr('marker-end', (d: any) => `url(#arrow-${d.type})`)
    .on('mouseover', handleLinkMouseOver)
    .on('mouseout', handleLinkMouseOut)
    .on('click', handleLinkClick)

  linkSelection.exit().remove()
  const linkUpdate = linkEnter.merge(linkSelection as any)

  // Render nodes
  const nodeSelection = svg.select('.relationship-graph__nodes')
    .selectAll('.relationship-graph__node')
    .data(nodes, (d: any) => d.id)

  const nodeEnter = nodeSelection.enter()
    .append('circle')
    .attr('class', 'relationship-graph__node')
    .attr('r', 20)
    .attr('fill', (d: any) => d.color)
    .attr('stroke', '#fff')
    .attr('stroke-width', 2)
    .style('cursor', 'pointer')
    .on('mouseover', handleNodeMouseOver)
    .on('mouseout', handleNodeMouseOut)
    .on('click', handleNodeClick)

  if (props.interactive) {
    nodeEnter.call(d3.drag<SVGCircleElement, any>()
      .on('start', handleDragStart)
      .on('drag', handleDrag)
      .on('end', handleDragEnd) as any)
  }

  nodeSelection.exit().remove()
  const nodeUpdate = nodeEnter.merge(nodeSelection as any)

  // Update node appearance based on selection
  nodeUpdate
    .attr('filter', (d: any) => d.id === props.selectedAgentId ? 'url(#glow)' : null)
    .attr('stroke-width', (d: any) => d.id === props.selectedAgentId ? 4 : 2)

  // Render node labels
  const labelSelection = svg.select('.relationship-graph__node-labels')
    .selectAll('.relationship-graph__node-label')
    .data(nodes, (d: any) => d.id)

  const labelEnter = labelSelection.enter()
    .append('text')
    .attr('class', 'relationship-graph__node-label')
    .attr('text-anchor', 'middle')
    .attr('dy', 35)
    .attr('font-size', '12px')
    .attr('font-weight', 'bold')
    .attr('fill', '#374151')
    .style('pointer-events', 'none')
    .text((d: any) => d.name.length > 12 ? d.name.slice(0, 12) + '...' : d.name)

  labelSelection.exit().remove()
  const labelUpdate = labelEnter.merge(labelSelection as any)

  // Set up simulation tick
  simulation?.on('tick', () => {
    linkUpdate
      .attr('x1', (d: any) => d.source.x)
      .attr('y1', (d: any) => d.source.y)
      .attr('x2', (d: any) => d.target.x)
      .attr('y2', (d: any) => d.target.y)

    nodeUpdate
      .attr('cx', (d: any) => d.x)
      .attr('cy', (d: any) => d.y)

    labelUpdate
      .attr('x', (d: any) => d.x)
      .attr('y', (d: any) => d.y)
  })

  // Restart simulation
  simulation?.alpha(1).restart()
}

const getRelationshipColor = (type: AgentRelationshipType) => {
  return relationshipTypes.find(t => t.value === type)?.color || '#6b7280'
}

const getRelationshipLabel = (type: AgentRelationshipType) => {
  return relationshipTypes.find(t => t.value === type)?.label || type
}

const handleNodeMouseOver = (event: MouseEvent, d: any) => {
  if (!tooltip.value) return

  tooltipData.value = {
    type: 'agent',
    ...d
  }

  tooltipStyle.value = {
    display: 'block',
    left: `${event.pageX + 10}px`,
    top: `${event.pageY - 10}px`
  }

  emit('agent:hover', d.id)
}

const handleNodeMouseOut = () => {
  tooltipStyle.value.display = 'none'
  tooltipData.value = null
  emit('agent:hover', null)
}

const handleNodeClick = (event: MouseEvent, d: any) => {
  event.stopPropagation()
  emit('agent:select', d.id)
}

const handleLinkMouseOver = (event: MouseEvent, d: any) => {
  if (!tooltip.value) return

  const sourceAgent = filteredAgents.value.find(a => a.id === d.source.id)
  const targetAgent = filteredAgents.value.find(a => a.id === d.target.id)

  tooltipData.value = {
    type: 'relationship',
    relationshipType: d.type,
    sourceAgent,
    targetAgent,
    description: d.description,
    strength: d.strength
  }

  tooltipStyle.value = {
    display: 'block',
    left: `${event.pageX + 10}px`,
    top: `${event.pageY - 10}px`
  }
}

const handleLinkMouseOut = () => {
  tooltipStyle.value.display = 'none'
  tooltipData.value = null
}

const handleLinkClick = (event: MouseEvent, d: any) => {
  event.stopPropagation()
  emit('relationship:select', d.id)
}

const handleDragStart = (event: any, d: any) => {
  if (!simulation) return
  if (!event.active) simulation.alphaTarget(0.3).restart()
  d.fx = d.x
  d.fy = d.y
}

const handleDrag = (event: any, d: any) => {
  d.fx = event.x
  d.fy = event.y
}

const handleDragEnd = (event: any, d: any) => {
  if (!simulation) return
  if (!event.active) simulation.alphaTarget(0)
  d.fx = null
  d.fy = null
}

const setLayoutMode = (mode: 'force' | 'hierarchical' | 'circular') => {
  layoutMode.value = mode
  setupSimulation()
  updateGraph()
  emit('layout:change', mode)
}

const zoomIn = () => {
  svg?.transition().call(zoom!.scaleBy, 1.5)
}

const zoomOut = () => {
  svg?.transition().call(zoom!.scaleBy, 1 / 1.5)
}

const resetZoom = () => {
  svg?.transition().call(zoom!.transform, d3.zoomIdentity)
}

const toggleFullscreen = () => {
  isFullscreen.value = !isFullscreen.value
  nextTick(() => {
    handleResize()
  })
}

const handleResize = () => {
  if (!graphContainer.value) return

  const containerRect = graphContainer.value.getBoundingClientRect()
  svgDimensions.value = {
    width: containerRect.width,
    height: containerRect.height - 100
  }

  if (simulation) {
    simulation
      .force('center', d3.forceCenter(svgDimensions.value.width / 2, svgDimensions.value.height / 2))
      .alpha(0.3)
      .restart()
  }
}

// Watchers
watch([() => props.agents, () => props.relationships], () => {
  if (svg) {
    updateGraph()
  }
})

watch([searchQuery, relationshipFilter], () => {
  if (svg) {
    updateGraph()
  }
})

watch(() => props.selectedAgentId, () => {
  if (svg) {
    // Update node selection appearance
    svg.selectAll('.relationship-graph__node')
      .attr('filter', (d: any) => d.id === props.selectedAgentId ? 'url(#glow)' : null)
      .attr('stroke-width', (d: any) => d.id === props.selectedAgentId ? 4 : 2)
  }
})

// Lifecycle
onMounted(() => {
  nextTick(() => {
    if (!props.loading) {
      initializeGraph()
    }
  })

  window.addEventListener('resize', handleResize)
})

onUnmounted(() => {
  window.removeEventListener('resize', handleResize)
  if (simulation) {
    simulation.stop()
  }
})

// Watch for loading state changes
watch(() => props.loading, (loading) => {
  if (!loading && svgElement.value) {
    nextTick(() => {
      initializeGraph()
    })
  }
})
</script>

<style scoped>
.relationship-graph {
  display: flex;
  flex-direction: column;
  height: 100%;
  background: white;
  border-radius: 8px;
  overflow: hidden;
  border: 1px solid #e5e7eb;
}

.relationship-graph__controls {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 12px 16px;
  border-bottom: 1px solid #e5e7eb;
  background: #f8fafc;
  gap: 16px;
}

.relationship-graph__controls-left,
.relationship-graph__controls-center,
.relationship-graph__controls-right {
  display: flex;
  gap: 8px;
  align-items: center;
}

.relationship-graph__controls-center {
  flex: 1;
  justify-content: center;
}

.relationship-graph__control-btn {
  padding: 6px 12px;
  border: 1px solid #d1d5db;
  border-radius: 6px;
  background: white;
  cursor: pointer;
  font-size: 12px;
  transition: all 0.2s ease;
  white-space: nowrap;
}

.relationship-graph__control-btn:hover {
  background: #f3f4f6;
  border-color: #9ca3af;
}

.relationship-graph__control-btn--active {
  background: #6366f1;
  color: white;
  border-color: #6366f1;
}

.relationship-graph__search-input {
  padding: 4px 8px;
  border: 1px solid #d1d5db;
  border-radius: 4px;
  font-size: 14px;
  width: 200px;
}

.relationship-graph__search-input:focus {
  outline: none;
  border-color: #6366f1;
  box-shadow: 0 0 0 2px rgba(99, 102, 241, 0.1);
}

.relationship-graph__filter-select {
  padding: 4px 8px;
  border: 1px solid #d1d5db;
  border-radius: 4px;
  font-size: 14px;
  background: white;
}

.relationship-graph__legend {
  padding: 8px 16px;
  background: #f1f5f9;
  border-bottom: 1px solid #e5e7eb;
  display: flex;
  align-items: center;
  gap: 16px;
}

.relationship-graph__legend-title {
  font-size: 12px;
  font-weight: 600;
  color: #374151;
}

.relationship-graph__legend-items {
  display: flex;
  gap: 12px;
  flex-wrap: wrap;
}

.relationship-graph__legend-item {
  display: flex;
  align-items: center;
  gap: 4px;
  font-size: 11px;
  color: #6b7280;
}

.relationship-graph__legend-line {
  width: 16px;
  height: 2px;
  border-radius: 1px;
}

.relationship-graph__legend-icon {
  font-size: 12px;
}

.relationship-graph__container {
  flex: 1;
  position: relative;
  overflow: hidden;
}

.relationship-graph__container--fullscreen {
  position: fixed;
  top: 0;
  left: 0;
  right: 0;
  bottom: 0;
  z-index: 1000;
  background: white;
}

.relationship-graph__loading {
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 8px;
  height: 100%;
  color: #6b7280;
}

.relationship-graph__loading-spinner {
  width: 16px;
  height: 16px;
  border: 2px solid #e5e7eb;
  border-top: 2px solid #6366f1;
  border-radius: 50%;
  animation: spin 1s linear infinite;
}

.relationship-graph__empty {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  height: 100%;
  text-align: center;
  padding: 40px;
}

.relationship-graph__empty-icon {
  font-size: 48px;
  margin-bottom: 16px;
  opacity: 0.5;
}

.relationship-graph__empty-title {
  font-size: 18px;
  font-weight: 600;
  color: #1f2937;
  margin-bottom: 8px;
}

.relationship-graph__empty-description {
  font-size: 14px;
  color: #6b7280;
}

.relationship-graph__svg {
  width: 100%;
  height: 100%;
  background: #fafafa;
}

.relationship-graph__tooltip {
  position: absolute;
  background: rgba(0, 0, 0, 0.9);
  color: white;
  padding: 8px 12px;
  border-radius: 6px;
  font-size: 12px;
  pointer-events: none;
  z-index: 100;
  max-width: 200px;
}

.relationship-graph__tooltip-title {
  font-weight: 600;
  margin-bottom: 4px;
}

.relationship-graph__tooltip-template,
.relationship-graph__tooltip-status,
.relationship-graph__tooltip-capabilities,
.relationship-graph__tooltip-agents,
.relationship-graph__tooltip-description,
.relationship-graph__tooltip-strength {
  font-size: 11px;
  opacity: 0.9;
  margin-bottom: 2px;
}

.relationship-graph__stats {
  display: flex;
  gap: 16px;
  padding: 8px 16px;
  background: #f8fafc;
  border-top: 1px solid #e5e7eb;
  font-size: 12px;
}

.relationship-graph__stat {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 2px;
}

.relationship-graph__stat--selected {
  color: #6366f1;
  font-weight: 600;
}

.relationship-graph__stat-value {
  font-weight: 600;
  font-size: 14px;
  color: #1f2937;
}

.relationship-graph__stat-label {
  color: #6b7280;
  font-size: 10px;
  text-transform: uppercase;
  letter-spacing: 0.5px;
}

@keyframes spin {
  to { transform: rotate(360deg); }
}

/* D3 generated elements */
.relationship-graph__svg :deep(.relationship-graph__link) {
  transition: stroke-opacity 0.2s ease;
}

.relationship-graph__svg :deep(.relationship-graph__link:hover) {
  stroke-opacity: 1;
  stroke-width: 3;
}

.relationship-graph__svg :deep(.relationship-graph__node) {
  transition: all 0.2s ease;
}

.relationship-graph__svg :deep(.relationship-graph__node:hover) {
  stroke-width: 3;
  r: 22;
}

.relationship-graph__svg :deep(.relationship-graph__node-label) {
  font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif;
}

/* Responsive design */
@media (max-width: 768px) {
  .relationship-graph__controls {
    flex-direction: column;
    gap: 8px;
    padding: 8px 12px;
  }
  
  .relationship-graph__controls-left,
  .relationship-graph__controls-center,
  .relationship-graph__controls-right {
    width: 100%;
    justify-content: center;
  }
  
  .relationship-graph__search-input {
    width: 150px;
  }
  
  .relationship-graph__legend {
    flex-direction: column;
    align-items: flex-start;
    gap: 8px;
  }
  
  .relationship-graph__stats {
    flex-wrap: wrap;
    gap: 8px;
  }
}

/* Reduced motion */
@media (prefers-reduced-motion: reduce) {
  .relationship-graph__control-btn {
    transition: none;
  }
  
  .relationship-graph__loading-spinner {
    animation: none;
  }
  
  .relationship-graph__svg :deep(.relationship-graph__link),
  .relationship-graph__svg :deep(.relationship-graph__node) {
    transition: none;
  }
}
</style>