import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'

export default defineConfig({
  base: process.env.NODE_ENV === 'production' ? '/HotStockEveryDayTaiwan/' : '/',
  plugins: [
    react(),
    tailwindcss(),
  ],
  server: {
    proxy: {
      '/api': {
        target: 'http://localhost:3001',
        changeOrigin: true,
      }
    },
    watch: {
      // Ignore server-side files — db.json writes must NOT trigger HMR/page reload
      ignored: ['**/server/**', '**/scripts/**', '**/*.json'],
    },
  },
  build: {
    reportCompressedSize: false,
  },
})
