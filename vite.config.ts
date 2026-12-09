/// <reference types="vitest" />
import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import { VitePWA } from 'vite-plugin-pwa';
import { fileURLToPath, URL } from 'node:url';
import { readFileSync } from 'node:fs';

const pkg = JSON.parse(readFileSync(new URL('./package.json', import.meta.url), 'utf8')) as { version: string };

// GitHub Pages serves the app from /<repo-name>/
const base = process.env.VITE_BASE ?? '/HabitTracker/';

export default defineConfig({
  base,
  define: { 'import.meta.env.VITE_APP_VERSION': JSON.stringify(pkg.version) },
  plugins: [
    react(),
    VitePWA({
      registerType: 'autoUpdate',
      includeAssets: ['favicon.svg', 'favicon.ico', 'apple-touch-icon.png'],
      manifest: {
        name: 'Sprig — tiny habits, real growth',
        short_name: 'Sprig',
        description: 'A local-first habit tracker that makes small habits feel rewarding, visual and smart.',
        theme_color: '#5b4bea',
        background_color: '#f7f7fb',
        display: 'standalone',
        start_url: '.',
        scope: '.',
        categories: ['productivity', 'health', 'lifestyle'],
        shortcuts: [
          { name: 'New habit', short_name: 'New habit', description: 'Create a habit', url: './#/habits?new=1', icons: [{ src: 'pwa-192.png', sizes: '192x192' }] },
          { name: 'Calendar', short_name: 'Calendar', description: 'Check off or backfill a day', url: './#/calendar', icons: [{ src: 'pwa-192.png', sizes: '192x192' }] },
          { name: 'Insights', short_name: 'Insights', description: 'See your trends and coach tips', url: './#/insights', icons: [{ src: 'pwa-192.png', sizes: '192x192' }] },
        ],
        icons: [
          { src: 'pwa-192.png', sizes: '192x192', type: 'image/png' },
          { src: 'pwa-512.png', sizes: '512x512', type: 'image/png' },
          { src: 'pwa-maskable-512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
        ],
      },
      workbox: {
        globPatterns: ['**/*.{js,css,html,svg,png,ico,woff2}'],
        navigateFallback: 'index.html',
      },
    }),
  ],
  resolve: {
    alias: { '@': fileURLToPath(new URL('./src', import.meta.url)) },
  },
  build: {
    target: 'es2020',
    chunkSizeWarningLimit: 700,
    rollupOptions: {
      output: {
        manualChunks: {
          react: ['react', 'react-dom', 'react-router-dom'],
        },
      },
    },
  },
  test: {
    globals: true,
    environment: 'jsdom',
    setupFiles: ['./src/test/setup.ts'],
    include: ['src/**/*.test.{ts,tsx}'],
    css: false,
    coverage: {
      provider: 'v8',
      include: ['src/lib/**', 'src/store/**'],
      exclude: ['**/*.test.*', 'src/lib/i18n/**', '**/types.ts'],
      reporter: ['text-summary', 'json-summary'],
    },
  },
});
