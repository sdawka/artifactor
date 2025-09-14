/// <reference types="vite/client" />

declare module '*.vue' {
  import type { DefineComponent } from 'vue'
  const component: DefineComponent<{}, {}, any>
  export default component
}

// Monaco Editor types
declare module 'monaco-editor/esm/vs/editor/editor.worker?worker' {
  class MonacoEditorWorker extends Worker {
    constructor()
  }
  export default MonacoEditorWorker
}

declare module 'monaco-editor/esm/vs/language/typescript/ts.worker?worker' {
  class TypeScriptWorker extends Worker {
    constructor()
  }
  export default TypeScriptWorker
}

// Environment variables
interface ImportMetaEnv {
  readonly VITE_API_URL: string
  readonly VITE_APP_TITLE: string
  readonly VITE_APP_VERSION: string
}

interface ImportMeta {
  readonly env: ImportMetaEnv
}