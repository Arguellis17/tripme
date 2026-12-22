import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'
import { defineConfig } from 'vite'

// https://vite.dev/config/
export default defineConfig({
  // Relative base so the same build works under a GitHub Pages subpath
  // (https://<user>.github.io/tripme/) and inside the Capacitor WebView.
  base: './',
  plugins: [react(), tailwindcss()],
})
