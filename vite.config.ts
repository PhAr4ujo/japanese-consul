import { defineConfig, type Plugin } from 'vite'
import react from '@vitejs/plugin-react'
import { writeFonts } from './scripts/fonts.ts'
import { writePages } from './scripts/pages.ts'

const site = (process.env.SITE_URL ?? '').replace(/\/+$/, '')
const fonts: Plugin = { name: 'used-fonts', config: writeFonts }
const pages: Plugin = { name: 'static-pages', apply: 'build', closeBundle: () => writePages('dist', site) }

export default defineConfig({ plugins: [fonts, react(), pages], build: { chunkSizeWarningLimit: 1200 }, worker: { format: 'es' } })
