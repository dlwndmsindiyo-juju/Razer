import react, { reactCompilerPreset } from '@vitejs/plugin-react'
import babel from '@rolldown/plugin-babel'
import { defineConfig } from 'vite'

const supportProxy = {
  '/api/support': 'http://localhost:3000',
}

// https://vite.dev/config/
export default defineConfig({
  plugins: [
    react(),
    babel({ presets: [reactCompilerPreset()] })
  ],
  server: {
    open: true,
    proxy: supportProxy,
  },
  preview: {
    proxy: supportProxy,
  },
})
