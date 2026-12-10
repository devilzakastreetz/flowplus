import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';
import { VitePWA } from 'vite-plugin-pwa';

// Режимы сборки:
//   npm run build           — веб/PWA и мобильное приложение (Capacitor), base "/"
//   BASE_PATH=/flowplus/ — веб-версия для GitHub Pages
//   npm run build:desktop   — приложение для ПК (Electron): только админ-панель, файлы из file://
export default defineConfig(({ mode }) => {
  const electron = mode === 'electron';
  const base = electron ? './' : (process.env.BASE_PATH ?? '/');

  return {
    base,
    plugins: [
      react(),
      tailwindcss(),
      !electron &&
        VitePWA({
          registerType: 'autoUpdate',
          injectRegister: 'auto',
          includeAssets: ['favicon.svg', 'apple-touch-icon.png', 'demo/*.svg'],
          manifest: {
            name: 'FlowPulse — Kaizen-система хаба',
            short_name: 'FlowPulse',
            description: 'Проблемы и Kaizen-идеи логистического хаба: подача, исполнение, отчёт и оценка',
            lang: 'ru',
            start_url: base,
            scope: base,
            display: 'standalone',
            orientation: 'any',
            background_color: '#FFFFFF',
            theme_color: '#FFFFFF',
            icons: [
              { src: 'pwa-192.png', sizes: '192x192', type: 'image/png' },
              { src: 'pwa-512.png', sizes: '512x512', type: 'image/png' },
              { src: 'pwa-512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
            ],
          },
          workbox: {
            globPatterns: ['**/*.{js,css,html,svg,png,webmanifest}'],
            maximumFileSizeToCacheInBytes: 5 * 1024 * 1024,
            navigateFallback: `${base}index.html`,
            runtimeCaching: [
              {
                urlPattern: ({ url }) => url.pathname.includes('/storage/v1/object/public/'),
                handler: 'CacheFirst',
                options: { cacheName: 'flowpulse-photos', expiration: { maxEntries: 200, maxAgeSeconds: 30 * 24 * 3600 } },
              },
            ],
          },
        }),
    ],
    build: {
      outDir: electron ? 'dist-desktop' : 'dist',
      chunkSizeWarningLimit: 1500,
    },
  };
});
