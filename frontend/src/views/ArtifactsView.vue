<template>
  <div class="artifacts-view">
    <div class="view-header">
      <h2>Artifacts</h2>
      <p>View and manage your AI-generated artifacts</p>
    </div>
    
    <div class="artifacts-content">
      <!-- Placeholder for artifacts list/grid -->
      <div class="placeholder-content">
        <h3>Artifacts Coming Soon</h3>
        <p>This view will display your artifacts once the artifact management components are implemented.</p>
        <div class="placeholder-actions">
          <button class="btn" disabled>Create Artifact</button>
          <button class="btn btn-secondary" disabled>Browse Templates</button>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
// TODO: Import actual artifact components when available
// import ArtifactList from '../components/artifacts/ArtifactList.vue'
</script>

<style scoped>
.artifacts-view {
  min-height: 60vh;
}

.view-header {
  margin-bottom: 2rem;
  text-align: center;
}

.view-header h2 {
  color: #2c3e50;
  margin-bottom: 0.5rem;
}

.view-header p {
  color: #6c757d;
  font-size: 1.125rem;
}

.artifacts-content {
  max-width: 1000px;
  margin: 0 auto;
}

.placeholder-content {
  text-align: center;
  padding: 4rem 2rem;
  background: white;
  border-radius: 0.5rem;
  border: 2px dashed #e9ecef;
}

.placeholder-content h3 {
  color: #6c757d;
  margin-bottom: 1rem;
}

.placeholder-content p {
  color: #6c757d;
  margin-bottom: 2rem;
  max-width: 500px;
  margin-left: auto;
  margin-right: auto;
}

.placeholder-actions {
  display: flex;
  gap: 1rem;
  justify-content: center;
}

.placeholder-actions button[disabled] {
  opacity: 0.6;
  cursor: not-allowed;
}
</style>