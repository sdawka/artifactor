<template>
  <div class="home-view">
    <div class="hero-section">
      <h1>Welcome to Artifactor</h1>
      <p class="hero-description">
        Manage AI agents, create intelligent artifacts, and build collaborative workspaces.
      </p>
      <div class="hero-actions">
        <router-link to="/workspace" class="btn">
          Go to Workspace
        </router-link>
        <router-link to="/agents" class="btn btn-secondary">
          View Agents
        </router-link>
      </div>
    </div>

    <div class="features-section">
      <div class="features-grid">
        <div class="feature-card">
          <h3>AI Agents</h3>
          <p>Create and manage intelligent agents with specialized capabilities and roles.</p>
          <router-link to="/agents" class="feature-link">Explore Agents →</router-link>
        </div>
        
        <div class="feature-card">
          <h3>Smart Artifacts</h3>
          <p>Generate and edit documents, code, and content with AI assistance.</p>
          <router-link to="/artifacts" class="feature-link">View Artifacts →</router-link>
        </div>
        
        <div class="feature-card">
          <h3>Interactive Chat</h3>
          <p>Collaborate with AI agents through natural conversation interfaces.</p>
          <router-link to="/chat" class="feature-link">Start Chatting →</router-link>
        </div>
        
        <div class="feature-card">
          <h3>Organized Workspaces</h3>
          <p>Keep your projects organized with comprehensive workspace management.</p>
          <router-link to="/workspace" class="feature-link">Manage Workspace →</router-link>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
// No specific logic needed for home view
</script>

<style scoped>
.home-view {
  padding: 2rem 0;
}

.hero-section {
  text-align: center;
  padding: 4rem 0;
  margin-bottom: 4rem;
}

.hero-section h1 {
  font-size: 3rem;
  color: #2c3e50;
  margin-bottom: 1rem;
  font-weight: 700;
}

.hero-description {
  font-size: 1.25rem;
  color: #6c757d;
  margin-bottom: 2rem;
  max-width: 600px;
  margin-left: auto;
  margin-right: auto;
}

.hero-actions {
  display: flex;
  gap: 1rem;
  justify-content: center;
  flex-wrap: wrap;
}

.features-section {
  margin-bottom: 4rem;
}

.features-grid {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(280px, 1fr));
  gap: 2rem;
}

.feature-card {
  background: white;
  padding: 2rem;
  border-radius: 0.5rem;
  box-shadow: 0 2px 8px rgba(0, 0, 0, 0.1);
  border: 1px solid #e9ecef;
  transition: transform 0.2s ease, box-shadow 0.2s ease;
}

.feature-card:hover {
  transform: translateY(-2px);
  box-shadow: 0 4px 16px rgba(0, 0, 0, 0.15);
}

.feature-card h3 {
  color: #007bff;
  margin-bottom: 1rem;
  font-size: 1.25rem;
}

.feature-card p {
  color: #6c757d;
  margin-bottom: 1.5rem;
  line-height: 1.6;
}

.feature-link {
  color: #007bff;
  text-decoration: none;
  font-weight: 500;
  transition: color 0.2s ease;
}

.feature-link:hover {
  color: #0056b3;
}

@media (max-width: 768px) {
  .hero-section h1 {
    font-size: 2rem;
  }
  
  .hero-description {
    font-size: 1.125rem;
  }
  
  .hero-actions {
    flex-direction: column;
    align-items: center;
  }
  
  .features-grid {
    grid-template-columns: 1fr;
  }
}
</style>