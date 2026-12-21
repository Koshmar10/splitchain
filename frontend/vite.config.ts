import react from '@vitejs/plugin-react'
import { loadEnv } from 'vite'
import { defineConfig } from 'vitest/config'

// https://vite.dev/config/
export default defineConfig(({ mode }) => {
  // Cheia Pinata rămâne pe server: nu are prefixul VITE_, deci nu ajunge în browser.
  const jwt = loadEnv(mode, process.cwd(), '').PINATA_JWT

  const proxy = {
    '^/api/pinata/files$': {
      target: 'https://uploads.pinata.cloud',
      changeOrigin: true,
      rewrite: () => '/v3/files',
      headers: { Authorization: `Bearer ${jwt}` },
    },
  }

  return {
    plugins: [react()],
    server: { proxy },
    preview: { proxy },
    test: {
      environment: 'jsdom',
      setupFiles: './src/test/setup.ts',
    },
  }
})
