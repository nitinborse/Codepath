import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

export default defineConfig({
  envDir: '../..',
  plugins: [react()],
  server: {
    host: '127.0.0.1',
  },
  preview: {
    host: '0.0.0.0',
  },
  build: {
    sourcemap: false,
  },
})
