import './world/preload'
import { Suspense, lazy, useEffect, useLayoutEffect, useRef, useState } from 'react'
import { loadDb, peekDb, type Db } from './lib/data'
import { ScrollTrigger, startScroll } from './lib/motion'
import { isDark, reducedMotion, world } from './world/state'
import { localTime } from './lib/time'
import { Header } from './ui/Header'
import { Hero } from './sections/Hero'
import { Alerts } from './sections/Alerts'
import { Noren } from './sections/Noren'
import { Emaki } from './sections/Emaki'
import { Study } from './sections/Study'
import { Fuda } from './sections/Fuda'
import { Visit } from './sections/Visit'
import { Footer } from './sections/Footer'
import { Passage } from './ui/Passage'
import { getPlace, places, t, usePlace } from './lib/router'
import { Visa } from './pages/Visa'
import { Passport } from './pages/Passport'
import { Records } from './pages/Records'
import { Grants } from './pages/Grants'
import { Culture } from './pages/Culture'
import { NewsList, StoryPage } from './pages/News'

// Start downloading and modelling the planet right away, not after the text is on screen.
const worldChunk = import('./world/WorldCanvas')
const WorldCanvas = lazy(() => worldChunk)

const pages: Record<string, (p: { db: Db }) => React.ReactNode> = { '/visto': Visa, '/passaporte': Passport, '/registros': Records, '/bolsas': Grants, '/cultura': Culture, '/noticias': NewsList }

function Home({ db }: { db: Db }) {
  return (
    <>
      <Hero db={db} />
      <div className="paper" id="conteudo">
        <Alerts db={db} />
        <Noren db={db} />
        <Emaki db={db} />
        <Study db={db} />
        <Fuda db={db} />
        <Visit db={db} />
      </div>
    </>
  )
}

function Page({ db }: { db: Db }) {
  const { path, lang } = usePlace()
  const Current = pages[path] ?? (path.startsWith('/noticias/') ? StoryPage : Home)
  const [sky, setSky] = useState(true)
  const [over, setOver] = useState(true)
  const hourAt = (angle: number) => (((localTime('sp').hour + (angle / Math.PI) * 12) % 24) + 24) % 24
  const [dark, setDark] = useState(() => isDark(hourAt(places[path].angle)))
  const arrived = useRef(false)
  useLayoutEffect(() => {
    const p = places[path]
    world.zoom = p.zoom
    world.viewLift = p.lift
    // Text colours follow this hour, so it must be right even before the 3D starts, or if it never does.
    world.hour = hourAt(p.angle)
    setDark(isDark(world.hour))
    // Start almost there, so the last bit of the turn shows as the curtain parts. Home's first visit has its own opening.
    if (path !== '/' || arrived.current) {
      world.scroll = p.angle
      world.angle = p.angle - (reducedMotion ? 0 : 0.4)
    }
    arrived.current = true
  }, [path])

  useEffect(() => {
    const stop = startScroll()
    const check = () => {
      const b = document.querySelector('.paper')!.getBoundingClientRect()
      const panel = document.querySelector('.footer-panel')!.getBoundingClientRect()
      setSky(b.top > 0 || b.bottom < innerHeight)
      setOver(b.top > 110 || (b.bottom < 64 && panel.top > innerHeight * 0.35))
    }
    check()
    addEventListener('scroll', check, { passive: true })
    addEventListener('resize', check)
    const id = setInterval(() => setDark(isDark(world.hour)), 120)
    document.fonts.ready.then(() => ScrollTrigger.refresh())
    return () => { stop(); clearInterval(id); removeEventListener('scroll', check); removeEventListener('resize', check) }
  }, [])

  return (
    <div className="site" data-sky={dark ? 'dark' : 'light'}>
      <Suspense fallback={null}><WorldCanvas active={sky} /></Suspense>
      <Header db={db} over={over} />
      <main>
        <Current key={lang + path} db={db} />
      </main>
      <Footer db={db} />
      <Passage />
    </div>
  )
}

export function App() {
  const { lang } = usePlace()
  const [, setReady] = useState(false)
  const db = peekDb(lang)
  const [error, setError] = useState(false)
  const load = () => { setError(false); loadDb(getPlace().lang).then(() => setReady(true), () => setError(true)) }
  useEffect(load, [])
  if (error) return <div className="boot"><p>{t("As informações não carregaram. Verifique sua conexão.", "情報を読み込めませんでした。通信環境をご確認ください。")}</p><button className="btn" onClick={load}>{t("Tentar de novo", "もう一度読み込む")}</button></div>
  return db ? <Page db={db} /> : <div className="boot" aria-busy="true" />
}
