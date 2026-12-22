import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'

// https://vite.dev/config/
export default defineConfig({
  plugins: [react()],
  test: {
    environment: 'jsdom',
    setupFiles: './src/test/setup.js',
    clearMocks: true,
    // Las pruebas con formularios de MUI escriben letra por letra: en equipos
    // lentos (o en la CI) pueden pasar de los 5 s por defecto.
    testTimeout: 20000,
  },
})
