import { defineConfig } from 'vitest/config'
import react from '@vitejs/plugin-react'
import { cms } from './vite-cms'
import tailwindcss from '@tailwindcss/vite'

export default defineConfig({
  base: '/',
  plugins: [cms(), react(), tailwindcss()],
  build: { manifest: true, rollupOptions: { input: { index: 'index.html', admin: 'admin/index.html' } } },
  test: { environment: 'jsdom', include: ['src/**/*.test.{ts,tsx}'] },
})
