import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import { shopApi } from './server/api.js'

export default defineConfig(({ mode }) => ({
  plugins: [react(), ...(mode === 'pages' ? [] : [shopApi()])],
  base: './',
  server: {
    fs: { deny: ['.env', '.env.*', '*.{crt,pem}', '**/.git/**', '**/.local-store/**'] },
    watch: { ignored: ['**/.local-store/**'] },
  },
}))
