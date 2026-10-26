import { createHash } from 'node:crypto'
import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { defineConfig, loadEnv } from 'vite'
import react from '@vitejs/plugin-react'

// https://vite.dev/config/
export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), '')
  const defaultApiBaseUrl = mode === 'development'
    ? 'http://localhost:8000/api'
    : 'https://api.checkitout.uug.ai/api'
  const apiBaseUrl = env.VITE_API_BASE_URL || defaultApiBaseUrl

  return {
    plugins: [
      react(),
      {
        name: 'checkout-plugin-config',
        transformIndexHtml(html) {
          for (const filename of ['checkout-plugin.umd.js', 'checkout-plugin.css']) {
            const assetUrl = `/assets/${filename}`
            const version = createHash('sha256')
              .update(readFileSync(resolve(process.cwd(), 'public', assetUrl.slice(1))))
              .digest('hex')
              .slice(0, 16)
            html = html.replaceAll(`"${assetUrl}"`, `"${assetUrl}?v=${version}"`)
          }
          return {
            html,
            tags: [{
              tag: 'script',
              children: `window.CheckoutPluginConfig = ${JSON.stringify({ apiBaseUrl })}`,
              injectTo: 'head-prepend',
            }],
          }
        },
      },
    ],
    server: {
      host: true,
    },
  }
})
