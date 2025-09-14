/**
 * Event-Driven Application Example
 * 
 * Demonstrates comprehensive event system usage:
 * - Global and local event listeners
 * - Event propagation between artifacts
 * - Real-time notifications and updates
 * - Event-based workflow automation
 * - Custom event handling patterns
 * - Event filtering and processing
 */

import { 
  Artifactor, 
  LLMClient, 
  TemplateConfig, 
  Schema,
  ArtifactorConfig,
  IArtifactInstance,
  EventListener
} from 'artifactor';

// Event-aware Mock LLM Client
class EventDrivenLLMClient implements LLMClient {
  chat = {
    completions: {
      create: async (params: any) => {
        const messages = params.messages;
        const lastMessage = messages[messages.length - 1];
        const content = lastMessage.content.toLowerCase();
        
        // Simulate different types of updates based on context
        if (content.includes('notification') || content.includes('alert')) {
          return {
            choices: [{
              message: {
                content: JSON.stringify({
                  type: "notification",
                  title: "Update Complete",
                  message: "Your content has been successfully updated",
                  priority: "normal",
                  timestamp: new Date().toISOString()
                })
              }
            }]
          };
        } else if (content.includes('blog') || content.includes('article')) {
          return {
            choices: [{
              message: {
                content: JSON.stringify({
                  title: "Getting Started with Event-Driven Architecture",
                  content: "Event-driven architecture is a powerful pattern that enables loose coupling between components...",
                  tags: ["architecture", "events", "design-patterns"],
                  status: "draft",
                  wordCount: 1200
                })
              }
            }]
          };
        } else if (content.includes('user') || content.includes('profile')) {
          return {
            choices: [{
              message: {
                content: JSON.stringify({
                  name: "Alice Johnson",
                  email: "alice.johnson@example.com", 
                  preferences: {
                    notifications: true,
                    theme: "dark",
                    language: "en"
                  },
                  activity: {
                    lastLogin: new Date().toISOString(),
                    articlesPublished: 12,
                    totalViews: 5420
                  }
                })
              }
            }]
          };
        }
        
        return {
          choices: [{
            message: {
              content: JSON.stringify({
                status: "updated",
                message: "Content has been updated successfully"
              })
            }
          }]
        };
      }
    }
  };
}

// Blog Article Schema
const articleSchema: Schema = {
  type: 'object',
  properties: {
    title: { type: 'string', required: true },
    content: { type: 'text', required: true },
    author: {
      type: 'object',
      properties: {
        name: { type: 'string', required: true },
        email: { type: 'string' },
        bio: { type: 'text' }
      }
    },
    metadata: {
      type: 'object',
      properties: {
        tags: {
          type: 'array',
          items: { type: 'string' }
        },
        category: { type: 'string' },
        publishDate: { type: 'string' },
        status: { type: 'string' },
        wordCount: { type: 'number' },
        readTime: { type: 'number' }
      }
    },
    seo: {
      type: 'object',
      properties: {
        metaDescription: { type: 'string' },
        keywords: {
          type: 'array',
          items: { type: 'string' }
        },
        slug: { type: 'string' }
      }
    }
  }
};

// User Profile Schema
const userProfileSchema: Schema = {
  type: 'object',
  properties: {
    name: { type: 'string', required: true },
    email: { type: 'string', required: true },
    bio: { type: 'text' },
    preferences: {
      type: 'object',
      properties: {
        notifications: { type: 'boolean' },
        theme: { type: 'string' },
        language: { type: 'string' }
      }
    },
    activity: {
      type: 'object',
      properties: {
        lastLogin: { type: 'string' },
        articlesPublished: { type: 'number' },
        totalViews: { type: 'number' },
        followers: { type: 'number' }
      }
    }
  }
};

// Templates
const articleTemplate: TemplateConfig = {
  schema: articleSchema,
  instructions: {
    role: "Professional content writer and SEO expert",
    guidelines: [
      "Write engaging, well-structured articles",
      "Optimize for SEO and readability",
      "Include relevant tags and categories",
      "Maintain consistent voice and tone"
    ]
  },
  completion: {
    evaluate: (instance: any) => {
      const data = instance.data || {};
      const missing: string[] = [];
      let score = 0;
      
      if (data.title) score += 25;
      else missing.push("title");
      
      if (data.content) score += 35;
      else missing.push("content");
      
      if (data.author?.name) score += 15;
      else missing.push("author name");
      
      if (data.metadata?.tags?.length > 0) score += 10;
      else missing.push("tags");
      
      if (data.seo?.metaDescription) score += 15;
      else missing.push("SEO meta description");
      
      return {
        complete: score >= 75,
        percentage: score,
        missing,
        suggestions: missing.length > 0 ? [`Add: ${missing.join(', ')}`] : ["Article is ready for publication"]
      };
    }
  }
};

const userProfileTemplate: TemplateConfig = {
  schema: userProfileSchema,
  instructions: {
    role: "User experience specialist",
    guidelines: [
      "Create comprehensive user profiles",
      "Track user activity and engagement",
      "Maintain privacy and security standards"
    ]
  },
  completion: {
    evaluate: (instance: any) => {
      const data = instance.data || {};
      const missing: string[] = [];
      let score = 0;
      
      if (data.name) score += 40;
      else missing.push("name");
      
      if (data.email) score += 40;
      else missing.push("email");
      
      if (data.bio) score += 10;
      if (data.preferences) score += 5;
      if (data.activity) score += 5;
      
      return {
        complete: score >= 80,
        percentage: score,
        missing,
        suggestions: missing.length > 0 ? [`Add: ${missing.join(', ')}`] : ["Profile is complete"]
      };
    }
  }
};

// Event-driven application class
class BlogPlatform {
  private artifactor: Artifactor;
  private articles: Map<string, IArtifactInstance> = new Map();
  private users: Map<string, IArtifactInstance> = new Map();
  private eventLog: Array<{timestamp: string, event: string, details: any}> = [];
  private notificationQueue: Array<any> = [];

  constructor(artifactor: Artifactor) {
    this.artifactor = artifactor;
    this.setupGlobalEventListeners();
  }

  private setupGlobalEventListeners(): void {
    console.log("🎭 Setting up global event listeners...");
    
    // Global artifact lifecycle events
    this.artifactor.on('artifact:created', (event: any) => {
      this.logEvent('artifact:created', event);
      this.notifyUsers(`New artifact created: ${event.artifactId}`);
    });
    
    this.artifactor.on('artifact:updated', (event: any) => {
      this.logEvent('artifact:updated', event);
      this.processUpdateEvent(event);
    });
    
    this.artifactor.on('agent:error', (event: any) => {
      this.logEvent('agent:error', event);
      console.error(`🚨 Agent error: ${event.message}`);
    });
    
    console.log("✅ Global event system initialized");
  }

  private logEvent(eventType: string, details: any): void {
    this.eventLog.push({
      timestamp: new Date().toISOString(),
      event: eventType,
      details
    });
    
    // Keep only last 100 events
    if (this.eventLog.length > 100) {
      this.eventLog = this.eventLog.slice(-100);
    }
    
    console.log(`📝 Event logged: ${eventType} at ${new Date().toLocaleTimeString()}`);
  }

  private notifyUsers(message: string): void {
    this.notificationQueue.push({
      id: Date.now().toString(),
      message,
      timestamp: new Date().toISOString(),
      type: 'info'
    });
    console.log(`📢 Notification queued: ${message}`);
  }

  private processUpdateEvent(event: any): void {
    // Custom logic based on update type
    if (event.changeType === 'ai_update') {
      console.log(`🤖 AI updated artifact ${event.artifactId}`);
      this.notifyUsers(`AI assistance completed for ${event.artifactId}`);
    } else if (event.changeType === 'manual_edit') {
      console.log(`✏️  Manual edit to artifact ${event.artifactId}`);
    } else if (event.changeType === 'subscription_update') {
      console.log(`🔗 Subscription update for artifact ${event.artifactId}`);
    }
  }

  async createUser(userData: any): Promise<IArtifactInstance> {
    console.log(`👤 Creating user profile...`);
    
    const userAgent = this.artifactor.createAgent(userProfileTemplate);
    const user = await userAgent.create(userData);
    
    // Set up user-specific event listeners
    user.on('status:changed', (status: any) => {
      console.log(`👤 User ${user.id} profile: ${status.percentage}% complete`);
      if (status.complete) {
        this.notifyUsers(`User profile for ${user.get('name')} is now complete!`);
      }
    });
    
    user.on('data:changed', (changeEvent: any) => {
      console.log(`👤 User ${user.id} data updated`);
      this.triggerUserActivityUpdate(user);
    });
    
    user.on('preferences:changed', (preferences: any) => {
      console.log(`⚙️  User ${user.id} preferences updated`);
      this.applyUserPreferences(user, preferences);
    });
    
    this.users.set(user.id, user);
    console.log(`✅ User created with ID: ${user.id}`);
    
    return user;
  }

  async createArticle(authorId: string, articleData: any): Promise<IArtifactInstance> {
    console.log(`📝 Creating article...`);
    
    const author = this.users.get(authorId);
    if (!author) {
      throw new Error(`Author not found: ${authorId}`);
    }
    
    const articleAgent = this.artifactor.createAgent(articleTemplate);
    const article = await articleAgent.create({
      ...articleData,
      author: {
        name: author.get('name'),
        email: author.get('email'),
        bio: author.get('bio')
      }
    });
    
    // Set up article-specific event listeners
    article.on('status:changed', (status: any) => {
      console.log(`📝 Article ${article.id} status: ${status.percentage}% complete`);
      
      if (status.complete) {
        this.notifyUsers(`Article "${article.get('title')}" is ready for publication!`);
        this.updateAuthorStats(authorId, 'article_completed');
      }
    });
    
    article.on('content:updated', (event: any) => {
      console.log(`📝 Article ${article.id} content updated`);
      this.calculateReadingTime(article);
      this.updateWordCount(article);
    });
    
    article.on('seo:optimized', (event: any) => {
      console.log(`🔍 Article ${article.id} SEO optimized`);
      this.notifyUsers(`SEO optimization completed for "${article.get('title')}"`);
    });
    
    article.on('published', (event: any) => {
      console.log(`📰 Article ${article.id} published`);
      this.handleArticlePublished(article, authorId);
    });
    
    this.articles.set(article.id, article);
    console.log(`✅ Article created with ID: ${article.id}`);
    
    return article;
  }

  private async triggerUserActivityUpdate(user: IArtifactInstance): Promise<void> {
    const activity = user.get('activity') || {};
    const updatedActivity = {
      ...activity,
      lastLogin: new Date().toISOString()
    };
    
    await user.set('activity', updatedActivity);
    console.log(`📊 User activity updated for ${user.id}`);
  }

  private applyUserPreferences(user: IArtifactInstance, preferences: any): void {
    console.log(`⚙️  Applying preferences for user ${user.id}:`, preferences);
    
    if (preferences.notifications === false) {
      console.log(`🔕 Notifications disabled for user ${user.id}`);
    }
    
    if (preferences.theme) {
      console.log(`🎨 Theme set to ${preferences.theme} for user ${user.id}`);
    }
  }

  private async calculateReadingTime(article: IArtifactInstance): Promise<void> {
    const content = article.get('content') || '';
    const wordCount = content.split(/\s+/).length;
    const readTime = Math.ceil(wordCount / 200); // 200 words per minute
    
    const metadata = article.get('metadata') || {};
    await article.set('metadata', {
      ...metadata,
      wordCount,
      readTime
    });
    
    console.log(`📊 Reading time calculated: ${readTime} minutes for article ${article.id}`);
  }

  private async updateWordCount(article: IArtifactInstance): Promise<void> {
    const content = article.get('content') || '';
    const wordCount = content.split(/\s+/).filter(word => word.length > 0).length;
    
    const metadata = article.get('metadata') || {};
    await article.set('metadata.wordCount', wordCount);
    
    // Emit custom event
    article.emit('word_count:updated', { wordCount, articleId: article.id });
  }

  private async updateAuthorStats(authorId: string, statType: string): Promise<void> {
    const author = this.users.get(authorId);
    if (!author) return;
    
    const activity = author.get('activity') || {};
    
    switch (statType) {
      case 'article_completed':
        const articlesPublished = (activity.articlesPublished || 0) + 1;
        await author.set('activity.articlesPublished', articlesPublished);
        console.log(`📈 Author ${authorId} now has ${articlesPublished} published articles`);
        break;
      case 'view_added':
        const totalViews = (activity.totalViews || 0) + 1;
        await author.set('activity.totalViews', totalViews);
        console.log(`👀 Author ${authorId} total views: ${totalViews}`);
        break;
    }
  }

  private handleArticlePublished(article: IArtifactInstance, authorId: string): void {
    // Set publish date
    article.set('metadata.publishDate', new Date().toISOString());
    article.set('metadata.status', 'published');
    
    // Update author stats
    this.updateAuthorStats(authorId, 'article_completed');
    
    // Notify subscribers (simulated)
    this.notifyUsers(`New article published: "${article.get('title')}"`);
  }

  async setupCrossArtifactSubscriptions(): Promise<void> {
    console.log("🔗 Setting up cross-artifact subscriptions...");
    
    // Subscribe articles to author profile changes
    for (const [articleId, article] of this.articles) {
      const authorEmail = article.get('author.email');
      
      // Find the author
      const author = Array.from(this.users.values()).find(user => 
        user.get('email') === authorEmail
      );
      
      if (author) {
        article.subscribe(author, {
          fields: ['name', 'bio'],
          autoUpdate: true,
          filter: (sourceData, targetData) => {
            // Only update if name or bio changed
            return sourceData.name !== targetData.author?.name ||
                   sourceData.bio !== targetData.author?.bio;
          }
        });
        
        console.log(`🔗 Article ${articleId} subscribed to author ${author.id}`);
      }
    }
  }

  async simulateRealTimeActivity(): Promise<void> {
    console.log("\n⚡ Simulating Real-Time Activity\n");
    
    // Simulate concurrent updates with events
    const activities = [
      () => this.simulateUserLogin(),
      () => this.simulateArticleEdit(),
      () => this.simulateNewSubscriber(),
      () => this.simulateContentView(),
      () => this.simulateSEOOptimization()
    ];
    
    // Run activities with delays
    for (let i = 0; i < activities.length; i++) {
      await new Promise(resolve => setTimeout(resolve, 1000));
      await activities[i]();
    }
  }

  private async simulateUserLogin(): Promise<void> {
    if (this.users.size > 0) {
      const user = Array.from(this.users.values())[0];
      await user.set('activity.lastLogin', new Date().toISOString());
      console.log(`🔐 User ${user.get('name')} logged in`);
    }
  }

  private async simulateArticleEdit(): Promise<void> {
    if (this.articles.size > 0) {
      const article = Array.from(this.articles.values())[0];
      await article.update("Add more engaging content and improve readability");
      console.log(`✏️  Article "${article.get('title')}" edited`);
    }
  }

  private async simulateNewSubscriber(): Promise<void> {
    if (this.users.size > 0) {
      const user = Array.from(this.users.values())[0];
      const followers = user.get('activity.followers') || 0;
      await user.set('activity.followers', followers + 1);
      console.log(`👥 User ${user.get('name')} gained a new follower`);
    }
  }

  private async simulateContentView(): Promise<void> {
    if (this.articles.size > 0 && this.users.size > 0) {
      const article = Array.from(this.articles.values())[0];
      const authorEmail = article.get('author.email');
      const author = Array.from(this.users.values()).find(u => u.get('email') === authorEmail);
      
      if (author) {
        this.updateAuthorStats(author.id, 'view_added');
        console.log(`👀 Article "${article.get('title')}" received a view`);
      }
    }
  }

  private async simulateSEOOptimization(): Promise<void> {
    if (this.articles.size > 0) {
      const article = Array.from(this.articles.values())[0];
      
      await article.set('seo.metaDescription', 'Comprehensive guide to event-driven architecture patterns and best practices.');
      await article.set('seo.keywords', ['event-driven', 'architecture', 'software-design', 'scalability']);
      await article.set('seo.slug', 'event-driven-architecture-guide');
      
      article.emit('seo:optimized', { articleId: article.id });
      console.log(`🔍 SEO optimization completed for "${article.get('title')}"`);
    }
  }

  getEventSummary(): any {
    console.log("\n📊 Event System Summary");
    console.log(`- Total events logged: ${this.eventLog.length}`);
    console.log(`- Queued notifications: ${this.notificationQueue.length}`);
    console.log(`- Active articles: ${this.articles.size}`);
    console.log(`- Active users: ${this.users.size}`);
    
    // Event type breakdown
    const eventTypes = this.eventLog.reduce((acc, log) => {
      acc[log.event] = (acc[log.event] || 0) + 1;
      return acc;
    }, {} as Record<string, number>);
    
    console.log("\nEvent Type Breakdown:");
    Object.entries(eventTypes).forEach(([type, count]) => {
      console.log(`  ${type}: ${count}`);
    });
    
    return {
      totalEvents: this.eventLog.length,
      queuedNotifications: this.notificationQueue.length,
      activeArticles: this.articles.size,
      activeUsers: this.users.size,
      eventTypes
    };
  }

  getRecentEvents(limit: number = 10): any[] {
    return this.eventLog.slice(-limit);
  }

  clearNotificationQueue(): any[] {
    const notifications = [...this.notificationQueue];
    this.notificationQueue = [];
    return notifications;
  }
}

async function demonstrateEventDrivenApp() {
  console.log("🎭 Event-Driven Application Demonstration\n");
  
  try {
    // Initialize system
    const mockClient = new EventDrivenLLMClient();
    const config: ArtifactorConfig = {
      llm: mockClient,
      model: "gpt-4",
      temperature: 0.7
    };
    
    const artifactor = new Artifactor(config);
    console.log("✅ Artifactor initialized");
    
    // Create blog platform
    const platform = new BlogPlatform(artifactor);
    console.log("✅ Blog platform initialized with event system\n");
    
    // Step 1: Create users
    console.log("👥 Step 1: Create Users");
    const author1 = await platform.createUser({
      name: "Sarah Wilson",
      email: "sarah.wilson@example.com",
      bio: "Senior software architect passionate about event-driven systems",
      preferences: {
        notifications: true,
        theme: "dark",
        language: "en"
      }
    });
    
    const author2 = await platform.createUser({
      name: "Mike Chen",
      email: "mike.chen@example.com",
      bio: "DevOps engineer and cloud architecture expert"
    });
    
    console.log("✅ Users created\n");
    
    // Step 2: Create articles
    console.log("📝 Step 2: Create Articles");
    const article1 = await platform.createArticle(author1.id, {
      title: "Event-Driven Architecture Fundamentals",
      content: "Event-driven architecture is a powerful pattern...",
      metadata: {
        category: "Architecture",
        tags: ["events", "microservices", "design-patterns"]
      }
    });
    
    const article2 = await platform.createArticle(author2.id, {
      title: "Scaling Event Systems in the Cloud",
      content: "When building event-driven systems at scale..."
    });
    
    console.log("✅ Articles created\n");
    
    // Step 3: Set up cross-artifact subscriptions
    console.log("🔗 Step 3: Set Up Subscriptions");
    await platform.setupCrossArtifactSubscriptions();
    console.log("✅ Subscriptions established\n");
    
    // Step 4: Demonstrate event cascade
    console.log("🌊 Step 4: Event Cascade Demo");
    console.log("Updating author bio...");
    await author1.update("Update bio to include recent conference speaking experience");
    
    // Give time for events to propagate
    await new Promise(resolve => setTimeout(resolve, 500));
    
    console.log("✅ Event cascade completed\n");
    
    // Step 5: Real-time activity simulation
    await platform.simulateRealTimeActivity();
    
    // Step 6: Event system analysis
    console.log("\n📊 Step 6: Event System Analysis");
    platform.getEventSummary();
    
    console.log("\nRecent Events:");
    const recentEvents = platform.getRecentEvents(5);
    recentEvents.forEach(event => {
      console.log(`  ${event.timestamp.split('T')[1].split('.')[0]} - ${event.event}`);
    });
    
    // Step 7: Notification processing
    console.log("\n📢 Step 7: Process Notifications");
    const notifications = platform.clearNotificationQueue();
    console.log(`Processing ${notifications.length} notifications:`);
    notifications.forEach(notification => {
      console.log(`  📩 ${notification.message} (${notification.type})`);
    });
    
    // Step 8: Demonstrate custom event handling
    console.log("\n🎯 Step 8: Custom Event Demo");
    
    // Set up custom event listener on article
    article1.on('word_count:updated', (data: any) => {
      console.log(`📊 Custom event: Word count is now ${data.wordCount} for article ${data.articleId}`);
    });
    
    // Trigger custom event
    await article1.update("Add more detailed examples and code snippets to make the article more comprehensive");
    
    // Step 9: Event filtering demo
    console.log("\n🔍 Step 9: Event Filtering Demo");
    
    let filterCount = 0;
    const filteredListener: EventListener = (event: any) => {
      filterCount++;
      console.log(`🔥 Filtered event ${filterCount}: ${event.type || 'update'}`);
    };
    
    // Add filtered listener
    article1.on('status:changed', filteredListener);
    
    // Trigger multiple status changes
    await article1.set('metadata.status', 'draft');
    await article1.set('metadata.status', 'review');
    await article1.set('metadata.status', 'published');
    
    // Remove the listener
    article1.off('status:changed', filteredListener);
    console.log(`✅ Filtered listener processed ${filterCount} events\n`);
    
    // Step 10: Final system state
    console.log("🏁 Step 10: Final System State");
    
    console.log("Author 1 Stats:");
    const author1Activity = author1.get('activity');
    console.log(`  - Articles: ${author1Activity?.articlesPublished || 0}`);
    console.log(`  - Views: ${author1Activity?.totalViews || 0}`);
    console.log(`  - Followers: ${author1Activity?.followers || 0}`);
    
    console.log("\nArticle 1 Stats:");
    const article1Meta = article1.get('metadata');
    console.log(`  - Status: ${article1Meta?.status || 'draft'}`);
    console.log(`  - Words: ${article1Meta?.wordCount || 0}`);
    console.log(`  - Read Time: ${article1Meta?.readTime || 0} minutes`);
    console.log(`  - Completion: ${article1.getStatus().percentage}%`);
    
    console.log("\n🎉 Event-Driven Application Demonstration Complete!");
    console.log("✨ All event listeners, subscriptions, and workflows functioning correctly");
    
    platform.getEventSummary();
    
  } catch (error) {
    console.error("❌ Error in event-driven demonstration:", error);
    throw error;
  }
}

// Run demonstration
async function main() {
  await demonstrateEventDrivenApp();
}

if (import.meta.url === `file://${process.argv[1]}`) {
  main().catch(console.error);
}

export {
  EventDrivenLLMClient,
  BlogPlatform,
  articleTemplate,
  userProfileTemplate,
  demonstrateEventDrivenApp
};