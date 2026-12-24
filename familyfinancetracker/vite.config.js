import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import { VitePWA } from 'vite-plugin-pwa'

export default defineConfig({
  plugins: [
    react(),
    VitePWA({
      registerType: 'autoUpdate',
      includeAssets: ['icons/finora.svg', 'icons/icon-192.svg', 'icons/icon-512.svg'],
      manifest: {
        name: 'Finora',
        short_name: 'Finora',
        description: 'Finora — personal finance tracking and analytics with isolated synthetic demo records',
        start_url: '/',
        display: 'standalone',
        background_color: '#ffffff',
        theme_color: '#12263A',
        orientation: 'portrait',
        icons: [
          {
            src: '/icons/icon-192.svg',
            sizes: '192x192',
            type: 'image/svg+xml',
          },
          {
            src: '/icons/icon-512.svg',
            sizes: '512x512',
            type: 'image/svg+xml',
            purpose: 'any maskable',
          },
        ],
      },
      workbox: {
        // Pages are not precached: a precached page would show returning visitors
        // the previous release until their second visit.
        globPatterns: ['**/*.{js,css,ico,png,svg,woff2}'],
        globIgnores: ['sw-update.js'],
        navigateFallback: null,
        importScripts: ['sw-update.js'],
        runtimeCaching: [
          {
            // Every app route is the same page, so one offline copy serves them all.
            urlPattern: ({ request, url, sameOrigin }) =>
              sameOrigin && request.mode === 'navigate' && !url.pathname.includes('.') && !url.pathname.startsWith('/api/'),
            handler: 'NetworkFirst',
            options: {
              cacheName: 'finora-shell',
              networkTimeoutSeconds: 4,
              plugins: [{ cacheKeyWillBeUsed: async () => '/' }],
            },
          },
          {
            // Authenticated financial requests must never use shared API caches.
            urlPattern: /^https:\/\/.*\/api\/.*/i,
            handler: 'NetworkOnly',
          },
          {
            // Google Fonts: cache-first for fast loads
            urlPattern: /^https:\/\/fonts\.googleapis\.com\/.*/i,
            handler: 'CacheFirst',
            options: {
              cacheName: 'google-fonts-cache',
              expiration: {
                maxEntries: 10,
                maxAgeSeconds: 60 * 60 * 24 * 365, // 1 year
              },
            },
          },
        ],
      },
    }),
  ],
  server: {
    proxy: {
      '/api': {
        target: 'http://localhost:8000',
        changeOrigin: true,
      },
    },
  },
})
