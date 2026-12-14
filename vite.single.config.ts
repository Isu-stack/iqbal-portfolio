import tailwindcss from '@tailwindcss/vite'
import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'

// Builds one standalone HTML file: no server, no external files.
// scripts/singlefile.mjs inlines the script, the CSS and every image.
export default defineConfig({
  base: './',
  plugins: [react(), tailwindcss()],
  // The form posts to /api/contact on the site that serves the page. Set
  // VITE_CONTACT_ENDPOINT only when the page needs another host.
  build: {
    outDir: 'dist-single',
    emptyOutDir: true,
    assetsInlineLimit: Number.MAX_SAFE_INTEGER,
    cssCodeSplit: false,
    modulePreload: false,
    // One plain script: module scripts do not load from file:// in Chrome.
    rollupOptions: { input: 'single.html', output: { format: 'iife', inlineDynamicImports: true, entryFileNames: 'assets/single.js' } },
  },
})
