import react from '@vitejs/plugin-react'
import { defineConfig } from 'vitest/config'

export default defineConfig({
  plugins: [react()],
  server: {
    // Same origin in the browser, so the backend needs no CORS configuration
    proxy: { '/api': 'http://localhost:8080' },
  },
  test: {
    environment: 'jsdom',
    setupFiles: './src/test/setup.ts',
    // A cold first test transforms a charting library; leave room beyond the 5 s element wait
    testTimeout: 15000,
    // Stylesheets are empty in tests, except the ones that tests check
    css: { include: /(tokens|components|base)\.css/ },
  },
})
