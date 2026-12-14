import { cloudflare } from '@cloudflare/vite-plugin'
import tailwindcss from '@tailwindcss/vite'
import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'

export default defineConfig({
  plugins: [react(), tailwindcss(), cloudflare()],
  server: { port: 5173, strictPort: false },
  // No source maps: scripts/postbuild.mjs removes .map files, and a Worker
  // that still points at a missing map fails to deploy on Cloudflare.
  build: { sourcemap: false },
})
