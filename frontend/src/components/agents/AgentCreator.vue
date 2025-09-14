<template>
  <div
    v-if="visible"
    class="agent-creator"
    data-testid="agent-creator"
    @click="handleBackdropClick"
  >
    <div
      class="agent-creator__modal"
      role="dialog"
      :aria-labelledby="modalTitleId"
      aria-modal="true"
      @click.stop
    >
      <!-- Header -->
      <div class="agent-creator__header">
        <h2 :id="modalTitleId" class="agent-creator__title">
          {{ editMode ? 'Edit Agent' : 'Create New Agent' }}
        </h2>
        <button
          class="agent-creator__close"
          data-testid="close-button"
          :aria-label="'Close dialog'"
          @click="handleClose"
        >
          ✕
        </button>
      </div>

      <!-- Form -->
      <form class="agent-creator__form" @submit.prevent="handleSubmit">
        <!-- Agent Name -->
        <div class="agent-creator__field">
          <label for="agent-name" class="agent-creator__label">
            Agent Name <span class="agent-creator__required">*</span>
          </label>
          <input
            id="agent-name"
            v-model="formData.name"
            type="text"
            class="agent-creator__input"
            :class="{ 'agent-creator__input--error': errors.name }"
            placeholder="Enter agent name"
            maxlength="100"
            data-testid="name-input"
            :aria-describedby="errors.name ? 'name-error' : undefined"
            required
          />
          <div v-if="errors.name" id="name-error" class="agent-creator__error">
            {{ errors.name }}
          </div>
        </div>

        <!-- Template Selection -->
        <div class="agent-creator__field">
          <label for="agent-template" class="agent-creator__label">
            Template <span class="agent-creator__required">*</span>
          </label>
          <select
            id="agent-template"
            v-model="formData.templateId"
            class="agent-creator__select"
            :class="{ 'agent-creator__input--error': errors.template }"
            data-testid="template-select"
            :aria-describedby="errors.template ? 'template-error' : undefined"
            required
          >
            <option value="">Select a template</option>
            <optgroup
              v-for="category in templatesByCategory"
              :key="category.name"
              :label="category.label"
            >
              <option
                v-for="template in category.templates"
                :key="template.id"
                :value="template.id"
              >
                {{ template.icon }} {{ template.name }}
              </option>
            </optgroup>
          </select>
          <div v-if="errors.template" id="template-error" class="agent-creator__error">
            {{ errors.template }}
          </div>
          
          <!-- Template description -->
          <div v-if="selectedTemplate" class="agent-creator__template-info">
            <div class="agent-creator__template-description">
              {{ selectedTemplate.description }}
            </div>
            <div class="agent-creator__template-category">
              Category: {{ selectedTemplate.category }}
            </div>
          </div>
        </div>

        <!-- Instructions -->
        <div class="agent-creator__field">
          <label for="agent-instructions" class="agent-creator__label">
            Custom Instructions
          </label>
          <textarea
            id="agent-instructions"
            v-model="formData.instructions"
            class="agent-creator__textarea"
            :class="{ 'agent-creator__input--error': errors.instructions }"
            placeholder="Enter custom instructions for this agent (optional)"
            rows="4"
            maxlength="2000"
            data-testid="instructions-input"
            :aria-describedby="errors.instructions ? 'instructions-error' : undefined"
          ></textarea>
          <div class="agent-creator__help-text">
            These instructions will be combined with the template's default instructions.
          </div>
          <div v-if="errors.instructions" id="instructions-error" class="agent-creator__error">
            {{ errors.instructions }}
          </div>
        </div>

        <!-- Capabilities -->
        <div class="agent-creator__field">
          <label for="agent-capabilities" class="agent-creator__label">
            Capabilities
          </label>
          <div class="agent-creator__capability-input">
            <input
              id="agent-capabilities"
              v-model="capabilityInput"
              type="text"
              class="agent-creator__input"
              placeholder="Add capability and press Enter"
              data-testid="capability-input"
              @keydown.enter.prevent="addCapability"
            />
            <button
              type="button"
              class="agent-creator__add-capability"
              data-testid="add-capability"
              @click="addCapability"
              :disabled="!capabilityInput.trim()"
            >
              Add
            </button>
          </div>
          
          <div v-if="formData.capabilities.length > 0" class="agent-creator__capability-list">
            <div
              v-for="(capability, index) in formData.capabilities"
              :key="index"
              class="agent-creator__capability-tag"
            >
              {{ capability }}
              <button
                type="button"
                class="agent-creator__remove-capability"
                :aria-label="`Remove ${capability} capability`"
                @click="removeCapability(index)"
              >
                ✕
              </button>
            </div>
          </div>
        </div>

        <!-- Color Selection -->
        <div class="agent-creator__field">
          <label class="agent-creator__label">
            Theme Color
          </label>
          <div class="agent-creator__color-options">
            <button
              v-for="color in colorOptions"
              :key="color.value"
              type="button"
              class="agent-creator__color-option"
              :class="{ 'agent-creator__color-option--selected': formData.color === color.value }"
              :style="{ backgroundColor: color.value }"
              :aria-label="`Select ${color.name} color`"
              @click="formData.color = color.value"
            >
              <span v-if="formData.color === color.value" class="agent-creator__color-check">✓</span>
            </button>
            
            <div class="agent-creator__custom-color">
              <input
                v-model="formData.color"
                type="color"
                class="agent-creator__color-input"
                data-testid="color-input"
                :aria-label="'Custom color picker'"
              />
              <label class="agent-creator__color-label">Custom</label>
            </div>
          </div>
        </div>

        <!-- Position (if in edit mode) -->
        <div v-if="editMode && formData.position" class="agent-creator__field">
          <label class="agent-creator__label">
            Graph Position
          </label>
          <div class="agent-creator__position-inputs">
            <div class="agent-creator__position-input">
              <label for="position-x">X:</label>
              <input
                id="position-x"
                v-model.number="formData.position.x"
                type="number"
                class="agent-creator__input agent-creator__input--small"
                data-testid="position-x"
              />
            </div>
            <div class="agent-creator__position-input">
              <label for="position-y">Y:</label>
              <input
                id="position-y"
                v-model.number="formData.position.y"
                type="number"
                class="agent-creator__input agent-creator__input--small"
                data-testid="position-y"
              />
            </div>
          </div>
        </div>

        <!-- Form Actions -->
        <div class="agent-creator__actions">
          <button
            type="button"
            class="agent-creator__button agent-creator__button--secondary"
            data-testid="cancel-button"
            @click="handleClose"
          >
            Cancel
          </button>
          <button
            type="submit"
            class="agent-creator__button agent-creator__button--primary"
            data-testid="submit-button"
            :disabled="!isFormValid || submitting"
          >
            <span v-if="submitting" class="agent-creator__spinner"></span>
            {{ submitting ? 'Creating...' : (editMode ? 'Update Agent' : 'Create Agent') }}
          </button>
        </div>
      </form>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref, computed, watch, onMounted, onUnmounted, nextTick } from 'vue'
import type { UIAgent, CreateAgentParams, UpdateAgentParams, AgentPosition } from '../../types/Agent'
import type { UITemplate, TemplateCategory } from '../../types/Template'
import { AgentValidator } from '../../types/Agent'

// Props
interface AgentCreatorProps {
  visible: boolean
  templates: UITemplate[]
  editAgent?: UIAgent | null
  loading?: boolean
}

const props = withDefaults(defineProps<AgentCreatorProps>(), {
  editAgent: null,
  loading: false
})

// Events
interface AgentCreatorEvents {
  close: []
  create: [params: CreateAgentParams]
  update: [agentId: string, params: UpdateAgentParams]
}

const emit = defineEmits<AgentCreatorEvents>()

// Reactive state
const modalTitleId = 'agent-creator-title'
const submitting = ref(false)
const capabilityInput = ref('')

// Form data
const formData = ref({
  name: '',
  templateId: '',
  instructions: '',
  capabilities: [] as string[],
  color: '#6366f1',
  position: null as AgentPosition | null
})

// Form errors
const errors = ref({
  name: '',
  template: '',
  instructions: ''
})

// Color options
const colorOptions = [
  { name: 'Purple', value: '#6366f1' },
  { name: 'Blue', value: '#3b82f6' },
  { name: 'Green', value: '#10b981' },
  { name: 'Yellow', value: '#f59e0b' },
  { name: 'Red', value: '#ef4444' },
  { name: 'Pink', value: '#ec4899' },
  { name: 'Indigo', value: '#6366f1' },
  { name: 'Teal', value: '#14b8a6' }
]

// Computed properties
const editMode = computed(() => !!props.editAgent)

const selectedTemplate = computed(() => {
  return props.templates.find(t => t.id === formData.value.templateId)
})

const templatesByCategory = computed(() => {
  const categorized = new Map<TemplateCategory, UITemplate[]>()
  
  props.templates.forEach(template => {
    const category = template.category
    if (!categorized.has(category)) {
      categorized.set(category, [])
    }
    categorized.get(category)!.push(template)
  })
  
  const categoryLabels: Record<TemplateCategory, string> = {
    document: 'Documents',
    code: 'Code & Development',
    data: 'Data & Analysis',
    communication: 'Communication',
    analysis: 'Analysis & Research',
    creative: 'Creative & Design',
    custom: 'Custom Templates'
  }
  
  return Array.from(categorized.entries()).map(([category, templates]) => ({
    name: category,
    label: categoryLabels[category],
    templates: templates.sort((a, b) => a.name.localeCompare(b.name))
  }))
})

const isFormValid = computed(() => {
  return formData.value.name.trim() !== '' &&
         formData.value.templateId !== '' &&
         !errors.value.name &&
         !errors.value.template &&
         !errors.value.instructions
})

// Methods
const validateForm = () => {
  errors.value = { name: '', template: '', instructions: '' }
  
  // Validate name
  if (!formData.value.name.trim()) {
    errors.value.name = 'Agent name is required'
  } else if (!AgentValidator.validateName(formData.value.name)) {
    errors.value.name = 'Agent name must be 1-100 characters'
  }
  
  // Validate template
  if (!formData.value.templateId) {
    errors.value.template = 'Please select a template'
  } else if (!selectedTemplate.value) {
    errors.value.template = 'Selected template is not valid'
  }
  
  // Validate instructions
  if (formData.value.instructions && formData.value.instructions.length > 2000) {
    errors.value.instructions = 'Instructions must be less than 2000 characters'
  }
}

const addCapability = () => {
  const capability = capabilityInput.value.trim()
  if (capability && !formData.value.capabilities.includes(capability)) {
    formData.value.capabilities.push(capability)
    capabilityInput.value = ''
  }
}

const removeCapability = (index: number) => {
  formData.value.capabilities.splice(index, 1)
}

const resetForm = () => {
  formData.value = {
    name: '',
    templateId: '',
    instructions: '',
    capabilities: [],
    color: '#6366f1',
    position: null
  }
  errors.value = { name: '', template: '', instructions: '' }
  capabilityInput.value = ''
}

const populateForm = (agent: UIAgent) => {
  formData.value = {
    name: agent.name,
    templateId: agent.template.id,
    instructions: agent.instructions,
    capabilities: [...agent.capabilities],
    color: agent.color,
    position: agent.position ? { ...agent.position } : null
  }
}

const handleSubmit = async () => {
  validateForm()
  
  if (!isFormValid.value) {
    return
  }
  
  submitting.value = true
  
  try {
    if (editMode.value && props.editAgent) {
      const updateParams: UpdateAgentParams = {
        name: formData.value.name,
        instructions: formData.value.instructions || undefined,
        capabilities: formData.value.capabilities,
        color: formData.value.color,
        position: formData.value.position || undefined
      }
      emit('update', props.editAgent.id, updateParams)
    } else {
      const template = selectedTemplate.value!
      const createParams: CreateAgentParams = {
        name: formData.value.name,
        template,
        instructions: formData.value.instructions || undefined,
        capabilities: formData.value.capabilities,
        color: formData.value.color,
        position: formData.value.position || undefined
      }
      emit('create', createParams)
    }
  } finally {
    submitting.value = false
  }
}

const handleClose = () => {
  if (!submitting.value) {
    emit('close')
  }
}

const handleBackdropClick = (event: MouseEvent) => {
  if (event.target === event.currentTarget) {
    handleClose()
  }
}

const handleEscapeKey = (event: KeyboardEvent) => {
  if (event.key === 'Escape' && props.visible) {
    handleClose()
  }
}

// Watchers
watch(() => props.editAgent, (agent) => {
  if (agent) {
    populateForm(agent)
  } else {
    resetForm()
  }
}, { immediate: true })

watch(() => props.visible, async (visible) => {
  if (visible) {
    await nextTick()
    const nameInput = document.getElementById('agent-name') as HTMLInputElement
    nameInput?.focus()
  }
})

// Lifecycle
onMounted(() => {
  document.addEventListener('keydown', handleEscapeKey)
})

onUnmounted(() => {
  document.removeEventListener('keydown', handleEscapeKey)
})
</script>

<style scoped>
.agent-creator {
  position: fixed;
  top: 0;
  left: 0;
  right: 0;
  bottom: 0;
  background: rgba(0, 0, 0, 0.5);
  display: flex;
  align-items: center;
  justify-content: center;
  z-index: 1000;
  padding: 20px;
}

.agent-creator__modal {
  background: white;
  border-radius: 12px;
  box-shadow: 0 25px 50px rgba(0, 0, 0, 0.25);
  width: 100%;
  max-width: 600px;
  max-height: 90vh;
  overflow-y: auto;
}

.agent-creator__header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 20px 24px;
  border-bottom: 1px solid #e5e7eb;
}

.agent-creator__title {
  margin: 0;
  font-size: 20px;
  font-weight: 600;
  color: #1f2937;
}

.agent-creator__close {
  width: 32px;
  height: 32px;
  border: none;
  background: #f3f4f6;
  border-radius: 6px;
  cursor: pointer;
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: 16px;
  color: #6b7280;
  transition: all 0.2s ease;
}

.agent-creator__close:hover {
  background: #e5e7eb;
  color: #374151;
}

.agent-creator__form {
  padding: 24px;
  display: flex;
  flex-direction: column;
  gap: 20px;
}

.agent-creator__field {
  display: flex;
  flex-direction: column;
  gap: 6px;
}

.agent-creator__label {
  font-size: 14px;
  font-weight: 500;
  color: #374151;
}

.agent-creator__required {
  color: #ef4444;
}

.agent-creator__input,
.agent-creator__select,
.agent-creator__textarea {
  padding: 8px 12px;
  border: 1px solid #d1d5db;
  border-radius: 6px;
  font-size: 14px;
  transition: border-color 0.2s ease;
}

.agent-creator__input:focus,
.agent-creator__select:focus,
.agent-creator__textarea:focus {
  outline: none;
  border-color: #6366f1;
  box-shadow: 0 0 0 3px rgba(99, 102, 241, 0.1);
}

.agent-creator__input--error {
  border-color: #ef4444;
}

.agent-creator__input--small {
  width: 80px;
}

.agent-creator__error {
  font-size: 12px;
  color: #ef4444;
}

.agent-creator__help-text {
  font-size: 12px;
  color: #6b7280;
}

.agent-creator__template-info {
  padding: 12px;
  background: #f8fafc;
  border-radius: 6px;
  border: 1px solid #e2e8f0;
}

.agent-creator__template-description {
  font-size: 14px;
  color: #4b5563;
  margin-bottom: 4px;
}

.agent-creator__template-category {
  font-size: 12px;
  color: #6b7280;
  font-style: italic;
}

.agent-creator__capability-input {
  display: flex;
  gap: 8px;
}

.agent-creator__add-capability {
  padding: 8px 16px;
  background: #6366f1;
  color: white;
  border: none;
  border-radius: 6px;
  font-size: 14px;
  cursor: pointer;
  transition: background 0.2s ease;
  white-space: nowrap;
}

.agent-creator__add-capability:hover:not(:disabled) {
  background: #5b21b6;
}

.agent-creator__add-capability:disabled {
  background: #d1d5db;
  cursor: not-allowed;
}

.agent-creator__capability-list {
  display: flex;
  flex-wrap: wrap;
  gap: 6px;
}

.agent-creator__capability-tag {
  display: flex;
  align-items: center;
  gap: 6px;
  padding: 4px 8px;
  background: #e0e7ff;
  color: #3730a3;
  border-radius: 12px;
  font-size: 12px;
  font-weight: 500;
}

.agent-creator__remove-capability {
  width: 16px;
  height: 16px;
  border: none;
  background: none;
  cursor: pointer;
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: 10px;
  color: #6b7280;
  border-radius: 50%;
  transition: all 0.2s ease;
}

.agent-creator__remove-capability:hover {
  background: rgba(0, 0, 0, 0.1);
  color: #374151;
}

.agent-creator__color-options {
  display: flex;
  gap: 8px;
  align-items: center;
  flex-wrap: wrap;
}

.agent-creator__color-option {
  width: 32px;
  height: 32px;
  border: 2px solid transparent;
  border-radius: 6px;
  cursor: pointer;
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: 12px;
  color: white;
  font-weight: bold;
  transition: all 0.2s ease;
}

.agent-creator__color-option:hover {
  transform: scale(1.1);
}

.agent-creator__color-option--selected {
  border-color: #374151;
  box-shadow: 0 0 0 2px #6366f1;
}

.agent-creator__custom-color {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 4px;
}

.agent-creator__color-input {
  width: 32px;
  height: 32px;
  border: none;
  border-radius: 6px;
  cursor: pointer;
}

.agent-creator__color-label {
  font-size: 10px;
  color: #6b7280;
  text-align: center;
}

.agent-creator__position-inputs {
  display: flex;
  gap: 12px;
  align-items: center;
}

.agent-creator__position-input {
  display: flex;
  align-items: center;
  gap: 6px;
  font-size: 14px;
}

.agent-creator__actions {
  display: flex;
  gap: 12px;
  justify-content: flex-end;
  padding-top: 12px;
  border-top: 1px solid #e5e7eb;
}

.agent-creator__button {
  padding: 10px 20px;
  border: none;
  border-radius: 6px;
  font-size: 14px;
  font-weight: 500;
  cursor: pointer;
  transition: all 0.2s ease;
  display: flex;
  align-items: center;
  gap: 6px;
}

.agent-creator__button--secondary {
  background: #f3f4f6;
  color: #374151;
  border: 1px solid #d1d5db;
}

.agent-creator__button--secondary:hover {
  background: #e5e7eb;
}

.agent-creator__button--primary {
  background: #6366f1;
  color: white;
}

.agent-creator__button--primary:hover:not(:disabled) {
  background: #5b21b6;
}

.agent-creator__button--primary:disabled {
  background: #d1d5db;
  cursor: not-allowed;
}

.agent-creator__spinner {
  width: 14px;
  height: 14px;
  border: 2px solid rgba(255, 255, 255, 0.3);
  border-top: 2px solid white;
  border-radius: 50%;
  animation: spin 1s linear infinite;
}

@keyframes spin {
  to { transform: rotate(360deg); }
}

/* Responsive design */
@media (max-width: 640px) {
  .agent-creator {
    padding: 10px;
  }
  
  .agent-creator__modal {
    max-height: 95vh;
  }
  
  .agent-creator__header {
    padding: 16px 20px;
  }
  
  .agent-creator__form {
    padding: 20px;
    gap: 16px;
  }
  
  .agent-creator__capability-input {
    flex-direction: column;
  }
  
  .agent-creator__color-options {
    justify-content: center;
  }
  
  .agent-creator__actions {
    flex-direction: column-reverse;
  }
  
  .agent-creator__button {
    width: 100%;
    justify-content: center;
  }
}

/* Reduced motion */
@media (prefers-reduced-motion: reduce) {
  .agent-creator__close,
  .agent-creator__add-capability,
  .agent-creator__color-option,
  .agent-creator__button {
    transition: none;
  }
  
  .agent-creator__spinner {
    animation: none;
  }
}
</style>