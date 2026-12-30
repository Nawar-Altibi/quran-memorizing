/// <reference types="vitest/config" />
import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import { VitePWA } from 'vite-plugin-pwa';

// `--mode app` makes the files that go inside the Android app. They are on the phone already, so there the
// service worker only keeps the recitations that were heard.
// `--mode hosting` makes the files for Firebase Hosting (wird-quran.web.app), where the site sits at the root.
// Without a mode it is the GitHub Pages build, under /quran-memorizing/.
export default defineConfig(({ mode }) => ({
  base: mode === 'app' ? './' : mode === 'hosting' ? '/' : '/quran-memorizing/',
  build: { outDir: mode === 'app' ? 'dist-app' : mode === 'hosting' ? 'dist-hosting' : 'dist' },
  plugins: [
    react(),
    VitePWA({
      registerType: 'autoUpdate',
      scope: mode === 'app' || mode === 'hosting' ? '/' : '/quran-memorizing/',
      includeAssets: ['icon.svg'],
      manifest: {
        name: 'وِرد — دفتر الحفظ',
        short_name: 'وِرد',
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
        globPatterns: mode === 'app' ? [] : ['**/*.{js,css,html,svg,woff2,json}'],
        globIgnores: ['**/node_modules/**/*', 'data/{mukhtasar,muyassar,nuzul}.json'], // downloaded when first opened, then kept
        ...(mode === 'app' && { navigateFallback: null }),
        maximumFileSizeToCacheInBytes: 4 * 1024 * 1024,
        runtimeCaching: [
          ...(mode === 'app'
            ? []
            : [
                {
                  urlPattern: /\/data\/(mukhtasar|muyassar|nuzul)\.json$/,
                  handler: 'StaleWhileRevalidate' as const,
                  options: { cacheName: 'tafsir', cacheableResponse: { statuses: [200] } },
                },
              ]),
          {
            urlPattern: /^https:\/\/everyayah\.com\/data\/.*\.mp3$/,
            handler: 'CacheFirst',
            options: {
              cacheName: 'recitations',
              expiration: { maxEntries: 1500, maxAgeSeconds: 60 * 60 * 24 * 180 },
              cacheableResponse: { statuses: [200] }, // whole and readable only: see keep() in src/lib/audio.ts
              rangeRequests: true,
            },
          },
        ],
      },
    }),
  ],
  test: { environment: 'node' },
}));
