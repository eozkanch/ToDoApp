import { fileURLToPath } from 'node:url';
import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import { VitePWA } from 'vite-plugin-pwa';
import { defineConfig } from 'vitest/config';
import vercel from './vercel.json' with { type: 'json' };

// Preview serves the production headers, so tests run under the real CSP.
const headers = Object.fromEntries(vercel.headers[0]!.headers.map((h) => [h.key, h.value]));

export default defineConfig({
  preview: { headers },
  // The CSP allows no data: fonts, so never inline assets.
  build: { assetsInlineLimit: 0 },
  plugins: [
    react(),
    tailwindcss(),
    VitePWA({
      registerType: 'autoUpdate',
      // Fonts must be available offline too; Turkish needs the latin-ext subset.
      workbox: { globPatterns: ['**/*.{js,css,html,svg,png}', '**/*latin*.woff2'] },
      includeAssets: ['icon.svg', 'theme-init.js', 'apple-touch-icon.png'],
      manifest: {
        name: 'ToDo',
        short_name: 'ToDo',
        description: 'Görevleriniz, yalnızca sizin cihazınızda.',
        lang: 'tr',
        start_url: '/',
        display: 'standalone',
        background_color: '#edf0f8',
        theme_color: '#4b3fd6',
        icons: [
          { src: 'icon-192.png', sizes: '192x192', type: 'image/png' },
          { src: 'icon-512.png', sizes: '512x512', type: 'image/png' },
          { src: 'icon-512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
        ],
      },
    }),
  ],
  resolve: { alias: { '@': fileURLToPath(new URL('./src', import.meta.url)) } },
  test: { include: ['tests/unit/**/*.test.ts'], environment: 'node' },
});
