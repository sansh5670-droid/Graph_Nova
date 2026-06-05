import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

export default defineConfig({
  plugins: [react()],
  server: {
    port: 5173,
  },
  build: {
    rollupOptions: {
      output: {
        manualChunks: {
          // React core — cached long-term, rarely changes
          'vendor-react': ['react', 'react-dom', 'react-router-dom'],
          // Heavy app sections — loaded only after login
          'chunk-analytics':  ['./src/components/Analytics.jsx'],
          'chunk-strategies': ['./src/components/StrategiesPage.jsx'],
          'chunk-logger':     ['./src/components/TradeLogger.jsx'],
          'chunk-settings':   ['./src/components/SettingsPage.jsx'],
          'chunk-morning':    ['./src/components/MorningBrief.jsx'],
        },
      },
    },
    // Raise warning threshold since we're now code-splitting
    chunkSizeWarningLimit: 600,
  },
})
