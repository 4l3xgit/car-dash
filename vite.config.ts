import react from '@vitejs/plugin-react'
import { VitePWA } from 'vite-plugin-pwa'
import { defineConfig } from 'vitest/config'

const BASE = '/car-dash/'

export default defineConfig({
  base: BASE,
  plugins: [
    react(),
    VitePWA({
      // A new service worker takes over as soon as it is installed and the page
      // reloads itself, so the next open of the installed app is the new version.
      registerType: 'autoUpdate',
      includeAssets: ['icons/apple-touch-icon.png'],
      manifest: {
        name: 'Car Dash',
        short_name: 'Car Dash',
        description: 'Car dashboard for a phone in a mount',
        start_url: BASE,
        scope: BASE,
        display: 'standalone',
        orientation: 'any',
        background_color: '#000000',
        theme_color: '#000000',
        icons: [
          { src: 'icons/icon-192.png', sizes: '192x192', type: 'image/png' },
          { src: 'icons/icon-512.png', sizes: '512x512', type: 'image/png' },
          { src: 'icons/icon-maskable-512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
        ],
      },
      workbox: {
        globPatterns: ['**/*.{js,css,html,png,woff2,svg}'],
        // The throwaway Spotify check page (public/spotify-check.html) is not part of the app:
        // keep it out of the precache and out of the SPA navigation fallback.
        globIgnores: ['spotify-check.html'],
        navigateFallback: `${BASE}index.html`,
        navigateFallbackDenylist: [/\/spotify-check\.html(\?|$)/],
      },
    }),
  ],
  test: {
    environment: 'jsdom',
    setupFiles: ['./tests/setup.ts'],
    include: ['tests/**/*.test.{ts,tsx}'],
  },
})
