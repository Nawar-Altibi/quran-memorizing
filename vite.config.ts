/// <reference types="vitest/config" />
import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import { VitePWA } from 'vite-plugin-pwa';

export default defineConfig({
  base: '/quran-memorizing/',
  plugins: [
    react(),
    VitePWA({
      registerType: 'autoUpdate',
      scope: '/quran-memorizing/',
      includeAssets: ['icon.svg'],
      manifest: {
        name: 'فسيفساء — دفتر الحفظ',
        short_name: 'فسيفساء',
        description: 'تتبّع حفظ القرآن صفحة صفحة',
        lang: 'ar',
        dir: 'rtl',
        theme_color: '#0E5E5A',
        background_color: '#F5F6F3',
        display: 'standalone',
        icons: [
          { src: 'icon.svg', sizes: 'any', type: 'image/svg+xml', purpose: 'any maskable' },
        ],
      },
      workbox: {
        globPatterns: ['**/*.{js,css,html,svg,woff2,json}'],
        maximumFileSizeToCacheInBytes: 4 * 1024 * 1024,
        runtimeCaching: [
          {
            urlPattern: /^https:\/\/everyayah\.com\/data\/.*\.mp3$/,
            handler: 'CacheFirst',
            options: {
              cacheName: 'recitation',
              expiration: { maxEntries: 1500, maxAgeSeconds: 60 * 60 * 24 * 180 },
              cacheableResponse: { statuses: [0, 200] },
              rangeRequests: true,
            },
          },
        ],
      },
    }),
  ],
  test: { environment: 'node' },
});
