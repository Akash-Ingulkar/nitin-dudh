import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

export default defineConfig({
  plugins: [react()],
  server: {
    port: 5173,
    // allow the temporary public test link (Cloudflare quick tunnel: https://<random>.trycloudflare.com)
    // and GitHub Codespaces (https://<codespace>-5174.app.github.dev)
    allowedHosts: ['.trycloudflare.com', '.app.github.dev'],
    // Codespaces serves the site over https on port 443 → live-reload must connect there
    hmr: process.env.CODESPACES ? { clientPort: 443 } : undefined,
    proxy: {
      '/api': {
        target: 'http://localhost:8000',
        changeOrigin: true,
      },
      // uploaded files (logo, QR code, product photos) — served through this address so phones on Wi-Fi can load them too
      '/storage': {
        target: 'http://localhost:8000',
        changeOrigin: true,
      },
    },
  },
})
