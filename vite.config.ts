import { fileURLToPath, URL } from 'node:url'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'
import { defineConfig } from 'vitest/config'

export default defineConfig(({ mode }) => ({
  // "suite" = served under /nutrition/ next to the workout app (see workout/index.html).
  base: mode === 'suite' ? './' : '/',
  plugins: [react(), tailwindcss()],
  resolve: {
    alias: { '@': fileURLToPath(new URL('./src', import.meta.url)) },
  },
  // Public, browser-safe values shared with the workout app. Never put a secret/service_role key here.
  define: mode === 'suite' ? {
    'import.meta.env.VITE_SUITE': JSON.stringify('1'),
    'import.meta.env.VITE_SUPABASE_URL': JSON.stringify('https://nbvnfpfikxffglwyfkub.supabase.co'),
    'import.meta.env.VITE_SUPABASE_ANON_KEY': JSON.stringify('sb_publishable_XGEDXhoYrhfBv1gfBdU7ew_2_QU1JzK'),
  } : {},
  build: {
    outDir: mode === 'suite' ? 'dist/nutrition' : 'dist',
    chunkSizeWarningLimit: 1200,
    rollupOptions: {
      output: {
        manualChunks(id: string) {
          if (id.includes('node_modules/recharts') || id.includes('node_modules/d3')) return 'charts'
          if (id.includes('node_modules/jspdf') || id.includes('node_modules/html2canvas')) return 'pdf'
          if (id.includes('node_modules/@supabase')) return 'supabase'
        },
      },
    },
  },
  test: {
    environment: 'jsdom',
    include: ['src/**/*.test.ts'],
  },
}))
