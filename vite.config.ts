import { defineConfig } from 'vitest/config'
import { svelte } from '@sveltejs/vite-plugin-svelte'
import { readFileSync } from 'node:fs'

const paket = JSON.parse(readFileSync(new URL('./package.json', import.meta.url), 'utf-8')) as { version: string }

export default defineConfig({
  // Relativ, damit die Seite auch in einem Unterordner läuft.
  base: './',
  define: { __VERSION__: JSON.stringify(paket.version) },
  plugins: [svelte()],
  server: { port: 5191, strictPort: true },
  build: { chunkSizeWarningLimit: 900 },
  test: { environment: 'node', include: ['tests/**/*.spec.ts'] },
})
