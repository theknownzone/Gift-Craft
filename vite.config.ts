import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

// Older Android Chrome is still common in India, so everything we ship — dev
// transforms included — is kept to syntax those builds can parse.
export default defineConfig({
  plugins: [react()],
  build: {
    target: 'es2019',
  },
  esbuild: {
    target: 'es2019',
  },
  optimizeDeps: {
    esbuildOptions: { target: 'es2019' },
  },
  server: {
    host: true,
    allowedHosts: true,
  },
})
