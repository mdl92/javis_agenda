import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'

// https://vite.dev/config/
export default defineConfig({
  plugins: [react()],
  // Rutas relativas: la misma build sirve en GitHub Pages (usuario.github.io/repo/)
  // y en Firebase Hosting, sin depender del nombre del repositorio.
  base: './',
  build: {
    // El SDK de Firebase pesa bastante; es normal para este tipo de app.
    chunkSizeWarningLimit: 1200,
  },
})
