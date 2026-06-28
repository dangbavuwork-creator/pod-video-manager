import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'
import path from 'path'

export default defineConfig({
  plugins: [
    react(),
    tailwindcss(),
  ],
  resolve: {
    alias: {
      '@': path.resolve(__dirname, './src'),
    },
  },
  build: {
    chunkSizeWarningLimit: 800,
    rollupOptions: {
      output: {
        manualChunks: (id: string) => {
          if (id.includes('node_modules/firebase'))    return 'firebase'
          if (id.includes('node_modules/recharts'))    return 'recharts'
          if (id.includes('node_modules/xlsx'))        return 'xlsx'
          if (id.includes('node_modules/date-fns'))    return 'date-fns'
          if (id.includes('node_modules/react-dom'))   return 'react-vendor'
          if (id.includes('node_modules/react-router')) return 'react-vendor'
        },
      },
    },
  },
})
