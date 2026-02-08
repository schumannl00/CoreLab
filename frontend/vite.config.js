import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import { resolve } from 'path'

export default defineConfig({
  plugins: [react()],
  build: {
    // Output directly to Django's static folder
    outDir: resolve(__dirname, '../static/dist'),
    emptyOutDir: true, // Clears the folder before building
    manifest: true,    // Helpful for Django to find files later
    rollupOptions: {
      input: {
        main: './src/entries/main.jsx',

      },
      output: {
        entryFileNames: `[name].js`, // Forces name to be 'main.js' (easier for manual linking)
        chunkFileNames: `[name].js`,
        assetFileNames: `[name].[ext]`
      }
    }
  },
  // This allows the "Hot Reload" to work when running inside Django
  server: {
    origin: 'http://localhost:5173',
  }
})