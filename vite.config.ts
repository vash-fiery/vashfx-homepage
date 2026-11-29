import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import { cloudflare } from "@cloudflare/vite-plugin";

const PRODUCTION_ASSETS_ORIGIN = 'https://assets.vashfx.org'

// Built JS/CSS load from the asset host only for production builds: Workers
// Builds on `main`, or an explicit ASSETS_ORIGIN. Preview branches, CI, and
// local builds keep same-origin URLs because the asset host only serves the
// production deployment's hashed files. Set ASSETS_ORIGIN="" to disable.
function resolveAssetsOrigin(): string {
  const override = process.env.ASSETS_ORIGIN
  if (override !== undefined) {
    if (override === '') return ''
    const url = new URL(override)
    if (url.protocol !== 'https:' || url.pathname !== '/' || url.search || url.hash) {
      throw new Error('ASSETS_ORIGIN must be an https origin such as https://assets.example.com')
    }
    return url.origin
  }
  return process.env.WORKERS_CI_BRANCH === 'main' ? PRODUCTION_ASSETS_ORIGIN : ''
}

const assetsOrigin = resolveAssetsOrigin()

// https://vite.dev/config/
export default defineConfig({
  plugins: [react(), cloudflare()],
  build: {
    // Emit hashed JS/CSS at the output root so the asset host serves
    // https://assets.vashfx.org/index-<hash>.js rather than /assets/....
    assetsDir: '',
  },
  experimental: {
    renderBuiltUrl(filename, { type }) {
      // Public files (favicon.svg, logo-bimi.svg) keep their root-relative URLs.
      if (!assetsOrigin || type === 'public') return undefined
      return `${assetsOrigin}/${filename}`
    },
  },
})
