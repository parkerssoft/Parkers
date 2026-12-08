import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'

// https://vite.dev/config/
// During development the Node API runs separately (npm run dev:api). Set API_PORT if it runs on
// another port than 4000 (it must match the PORT the API was started with).
const apiTarget = `http://localhost:${process.env.API_PORT || 4000}`

export default defineConfig({
  plugins: [react()],
  server: {
    // Forward API and upload requests to the Node API
    proxy: {
      '/api': apiTarget,
      '/uploads': apiTarget,
    },
  },
})
