import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

export default defineConfig({
  plugins: [react()],
  build: {
    // Scena 3D (Three.js) e intenționat un fișier separat de ~1 MB, încărcat la cerere.
    chunkSizeWarningLimit: 1100,
  },
})
