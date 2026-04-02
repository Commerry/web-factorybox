import { defineConfig } from 'vite'
import vue from '@vitejs/plugin-vue'
import path from 'path'

export default defineConfig({
  plugins: [vue()],
  resolve: {
    alias: {
      '@': path.resolve(__dirname, './src'),
    },
  },
  server: {
    port: 2211,
    proxy: {
      '/api': {
        target: 'http://localhost:2210',
        changeOrigin: true,
      },
      '/socket.io': {
        target: 'http://localhost:2210',
        ws: true,
        changeOrigin: true,
      },
    },
  },
  build: {
    outDir: 'dist',
    rollupOptions: {
      output: {
        manualChunks: {
          'vendor-vue': ['vue', 'vue-router', 'pinia'],
          'vendor-charts': ['apexcharts', 'vue3-apexcharts'],
          'vendor-ui': ['lucide-vue-next'],
        },
      },
    },
  },
})
