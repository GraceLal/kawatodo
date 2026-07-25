import { defineConfig, type LibraryFormats, type UserConfig } from 'vite'
import react from '@vitejs/plugin-react'
import { builtinModules } from 'node:module'
import path from 'node:path'

const electronExternal = [
  'electron',
  ...builtinModules,
  ...builtinModules.map((m) => `node:${m}`),
]

function electronLibConfig(entry: string, fileName: string): UserConfig {
  return {
    publicDir: false,
    build: {
      outDir: 'dist-electron',
      emptyOutDir: process.env.ELECTRON_ENTRY === 'main',
      lib: {
        entry: path.resolve(__dirname, entry),
        formats: ['cjs'] as LibraryFormats[],
        fileName: () => fileName,
      },
      rollupOptions: { external: electronExternal },
      minify: false,
      sourcemap: false,
    },
  }
}

// https://vite.dev/config/
export default defineConfig((): UserConfig => {
  if (process.env.ELECTRON_ENTRY === 'main') {
    return electronLibConfig('electron/main.ts', 'main.cjs')
  }

  if (process.env.ELECTRON_ENTRY === 'preload') {
    return electronLibConfig('electron/preload.ts', 'preload.cjs')
  }

  return {
    base: './',
    plugins: [react()],
    server: {
      port: 5173,
      strictPort: true,
      host: '127.0.0.1',
    },
    build: {
      outDir: 'dist',
      emptyOutDir: true,
    },
  }
})
