import { defineConfig } from 'vite'
import vue from '@vitejs/plugin-vue'
import { resolve } from 'path'

// https://vitejs.dev/config/
export default defineConfig({
  plugins: [
    vue({
      script: {
        defineModel: true,
        propsDestructure: true
      }
    })
  ],

  // Path resolution
  resolve: {
    alias: {
      '@': resolve(__dirname, './src'),
      '@/components': resolve(__dirname, './src/components'),
      '@/stores': resolve(__dirname, './src/stores'),
      '@/types': resolve(__dirname, './src/types'),
      '@/services': resolve(__dirname, './src/services'),
      '@/composables': resolve(__dirname, './src/composables'),
      '@/utils': resolve(__dirname, './src/utils')
    }
  },

  // Development server configuration
  server: {
    port: 5174,
    host: true,
    strictPort: false,
    open: true,
    cors: true,
    hmr: {
      overlay: true
    }
  },

  // Build configuration
  build: {
    target: 'es2022',
    outDir: 'dist',
    assetsDir: 'assets',
    sourcemap: true,
    minify: 'esbuild',
    rollupOptions: {
      output: {
        manualChunks: {
          // Vendor chunks for better caching
          vue: ['vue'],
          'vue-router': ['vue-router'],
          'nanostores': ['nanostores', '@nanostores/vue'],
          'd3': ['d3'],
          'monaco': ['monaco-editor']
        }
      }
    },
    // Chunk size warning limit
    chunkSizeWarningLimit: 1000
  },

  // Dependency optimization
  optimizeDeps: {
    include: [
      'vue',
      'vue-router',
      'nanostores',
      '@nanostores/vue',
      'd3',
      'monaco-editor'
    ],
    exclude: [
      // Exclude large dependencies that should be loaded on-demand
    ]
  },

  // Environment variables
  define: {
    __VUE_OPTIONS_API__: false,
    __VUE_PROD_DEVTOOLS__: false
  },

  // CSS configuration
  css: {
    devSourcemap: true,
    preprocessorOptions: {
      scss: {
        additionalData: '@import "@/styles/variables.scss";'
      }
    }
  },

  // Worker configuration for Monaco Editor
  worker: {
    format: 'es',
    plugins: () => [
      // Monaco Editor web workers
    ]
  },

  // Preview server (for production builds)
  preview: {
    port: 4173,
    host: true,
    strictPort: true,
    cors: true
  },

  // Test configuration
  test: {
    globals: true,
    environment: 'jsdom',
    setupFiles: ['./tests/setup.ts']
  },

  // ESBuild configuration
  esbuild: {
    target: 'es2022',
    drop: ['console', 'debugger'] // Remove in production
  }
})