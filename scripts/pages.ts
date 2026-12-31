import { mkdirSync, readFileSync, readdirSync, writeFileSync } from 'node:fs'
import { pageTitle, pages, type Lang } from '../src/lib/meta.ts'

const esc = (s: string) => s.replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;')

type Story = { slug?: string; title: string; lead: string }
const stories = (out: string, file: string): Record<string, Story> => {
  const db = JSON.parse(readFileSync(`${out}/${file}`, 'utf8')) as { news: Story[]; bulletins: Story[] }
  return Object.fromEntries([...db.news, ...db.bulletins].filter((n) => n.slug).map((n) => [`/noticias/${n.slug}`, n]))
}

/** One HTML file per page and language, so links open on any static host and previews show the right page. */
export function writePages(out: string, site = '') {
  const base = readFileSync(`${out}/index.html`, 'utf8'), assets = readdirSync(`${out}/assets`)
  const preload = [/^kaisei-tokumin-latin-700.*woff2$/, /^zen-kaku-gothic-new-latin-400.*woff2$/].flatMap((r) => assets.filter((a) => r.test(a)))
    .map((a) => `<link rel="preload" as="font" type="font/woff2" crossorigin href="/assets/${a}">`)
  const url = (path: string, lang: Lang) => `${site}${lang === 'ja' ? '/ja' : ''}${path === '/' ? '/' : `${path}/`}`
  const news = { pt: stories(out, 'db.json'), ja: stories(out, 'db.ja.json') }
  const html = (path: string, lang: Lang) => {
    const story = news[lang][path]
    const title = esc(pageTitle(path, lang, story?.title)), description = esc(story ? `${story.lead}${lang === 'ja' ? '非公式のデザイン案です。' : ' Conceito não oficial.'}` : pages[path][lang].description)
    const image = `${site}/share/${lang}-${pages[story ? '/noticias' : path].share}.jpg?v=2` // raise v when the pictures change: apps keep old ones by address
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
  for (const lang of ['pt', 'ja'] as const) for (const path of [...Object.keys(pages), ...Object.keys(news[lang])]) {
    const dir = `${out}${lang === 'ja' ? '/ja' : ''}${path === '/' ? '' : path}`
    mkdirSync(dir, { recursive: true })
    writeFileSync(`${dir}/index.html`, html(path, lang))
  }
  writeFileSync(`${out}/404.html`, html('/', 'pt'))
  if (!site) console.warn('\nSITE_URL is not set: shared links will have no preview image. Example: SITE_URL=https://exemplo.com npm run build')
}
