import { mkdirSync, readFileSync, readdirSync, writeFileSync } from 'node:fs'
import { pageTitle, pages, type Lang } from '../src/lib/meta.ts'

const esc = (s: string) => s.replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;')

/** One HTML file per page and language, so links open on any static host and previews show the right page. */
export function writePages(out: string, site = '') {
  const base = readFileSync(`${out}/index.html`, 'utf8'), assets = readdirSync(`${out}/assets`)
  const preload = [/^kaisei-tokumin-latin-700.*woff2$/, /^zen-kaku-gothic-new-latin-400.*woff2$/].flatMap((r) => assets.filter((a) => r.test(a)))
    .map((a) => `<link rel="preload" as="font" type="font/woff2" crossorigin href="/assets/${a}">`)
  const url = (path: string, lang: Lang) => `${site}${lang === 'ja' ? '/ja' : ''}${path === '/' ? '/' : `${path}/`}`
  const html = (path: string, lang: Lang) => {
    const title = esc(pageTitle(path, lang)), description = esc(pages[path][lang].description)
    const image = `${site}/share/${lang}-${pages[path].share}.jpg?v=2` // raise v when the pictures change: apps keep old ones by address
    const head = [
      ...(lang === 'pt' ? preload : []),
      `<meta property="og:type" content="website">`, `<meta property="og:locale" content="${lang === 'ja' ? 'ja_JP' : 'pt_BR'}">`,
      `<meta property="og:title" content="${title}">`, `<meta property="og:description" content="${description}">`,
      `<meta property="og:image" content="${image}">`, `<meta property="og:image:width" content="1200">`, `<meta property="og:image:height" content="630">`,
      `<meta name="twitter:card" content="summary_large_image">`,
      ...(site ? [`<meta property="og:url" content="${url(path, lang)}">`, `<link rel="canonical" href="${url(path, lang)}">`,
        `<link rel="alternate" hreflang="pt-BR" href="${url(path, 'pt')}">`, `<link rel="alternate" hreflang="ja" href="${url(path, 'ja')}">`] : []),
    ].join('\n    ')
    return base.replace(/<html lang="[^"]*"/, `<html lang="${lang === 'ja' ? 'ja' : 'pt-BR'}"`)
      .replace(/<title>[^<]*<\/title>/, `<title>${title}</title>`)
      .replace(/(<meta name="description" content=")[^"]*/, `$1${description}`)
      .replace('</head>', `  ${head}\n  </head>`)
  }
  for (const lang of ['pt', 'ja'] as const) for (const path of Object.keys(pages)) {
    const dir = `${out}${lang === 'ja' ? '/ja' : ''}${path === '/' ? '' : path}`
    mkdirSync(dir, { recursive: true })
    writeFileSync(`${dir}/index.html`, html(path, lang))
  }
  writeFileSync(`${out}/404.html`, html('/', 'pt'))
  if (!site) console.warn('\nSITE_URL is not set: shared links will have no preview image. Example: SITE_URL=https://exemplo.com npm run build')
}
