import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

// Relative base keeps every asset path valid on GitHub Pages project sites.
// Hash routing means no server-side SPA fallback is required.
export default defineConfig({
  base: './',
  plugins: [react()],
  build: {
    outDir: 'dist',
    sourcemap: false
  }
})
