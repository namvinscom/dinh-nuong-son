import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import { shopApi } from './server/api.js'

export default defineConfig({
  plugins: [react(), shopApi()],
  base: './',
  server: {
    fs: { deny: ['.env', '.env.*', '*.{crt,pem}', '**/.git/**', '**/.local-store/**'] },
    watch: { ignored: ['**/.local-store/**'] },
  },
})
