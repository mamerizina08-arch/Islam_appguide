/// <reference types="vitest/config" />
import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import { VitePWA } from 'vite-plugin-pwa';

export default defineConfig({
  plugins: [
    react(),
    VitePWA({
      registerType: 'autoUpdate',
      includeAssets: ['icon.svg', 'apple-touch-icon.png'],
      manifest: {
        name: 'Zina',
        short_name: 'Zina',
        description: 'Application islamique personnelle',
        lang: 'fr',
        start_url: '/',
        display: 'standalone',
        background_color: '#FAF6F0',
        theme_color: '#FAF6F0',
        icons: [
          { src: 'icon-192.png', sizes: '192x192', type: 'image/png' },
          { src: 'icon-512.png', sizes: '512x512', type: 'image/png' },
          { src: 'icon-512-maskable.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' }
        ]
      },
      workbox: {
        // data/cities.json (≈5 MB) and the verified religious content (≈8 MB) are kept on the
        // device so that city search, the Quran and the duas work offline, as required.
        globPatterns: ['**/*.{js,css,html,svg,png,woff2}', 'data/cities.json', 'content/**/*.json'],
        maximumFileSizeToCacheInBytes: 8 * 1024 * 1024,
        navigateFallback: '/index.html'
      }
    })
  ],
  test: {
    environment: 'jsdom',
    globals: true,
    setupFiles: ['./src/test/setup.ts'],
    css: false
  }
});
