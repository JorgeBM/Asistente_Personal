import path from 'node:path'
import { defineConfig } from 'vitest/config'

export default defineConfig({
  resolve: {
    alias: {
      '@': path.resolve(__dirname, 'src'),
      // Los módulos puros de las Edge Functions (Deno) importan con especificador npm:
      'npm:zod@4': 'zod',
    },
  },
  test: {
    environment: 'jsdom',
    include: ['src/**/*.test.{ts,tsx}', 'supabase/functions/tests/*.test.ts'],
    // Los tests unitarios nunca tocan el proyecto real
    env: { VITE_BACKEND: 'mock' },
  },
})
