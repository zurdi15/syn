import { fileURLToPath, URL } from 'node:url'

import tailwindcss from '@tailwindcss/vite'
import vue from '@vitejs/plugin-vue'
import { defineConfig } from 'vitest/config'

export default defineConfig({
  base: './',
  plugins: [vue(), tailwindcss()],
  resolve: { alias: { '@': fileURLToPath(new URL('./src', import.meta.url)) } },
  build: {
    assetsDir: 'static',
    assetsInlineLimit: 0,
    emptyOutDir: true,
    outDir: '../internal/server/public_html',
    rolldownOptions: {
      output: {
        assetFileNames: (info) =>
          info.names.some((name) => name.endsWith('.css')) ? 'static/css/[name].[hash].[ext]' : 'static/media/[name].[hash].[ext]',
        chunkFileNames: 'static/js/[name].[hash].js',
        entryFileNames: 'static/js/[name].[hash].js',
      },
    },
  },
  server: { port: 3000 },
  test: { environment: 'jsdom', globals: true, environmentOptions: { jsdom: { url: 'http://localhost/' } } },
})
