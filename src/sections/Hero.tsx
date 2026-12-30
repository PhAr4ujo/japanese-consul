import { t } from '../lib/router'
import { useEffect, useRef, useState, type PointerEvent } from 'react'
import type { Db } from '../lib/data'
import { localTime, officeStatus, period } from '../lib/time'
import { ScrollTrigger, gsap, scrollTo, useGSAP } from '../lib/motion'
import { reducedMotion, world } from '../world/state'
import { A } from '../ui/A'
import { Search } from '../ui/Search'

let greeted = false
const stops = () => t(['São Paulo', 'Oceano', 'Japão'], ['サンパウロ', '大洋', '日本'])

function useClock() {
  const read = () => ({ sp: localTime('sp'), tokyo: localTime('tokyo') })
  const [now, set] = useState(read)
  useEffect(() => { const id = setInterval(() => set(read()), 1000); return () => clearInterval(id) }, [])
  return now
}

/** One dial for two cities: 12 hours apart, the hands always agree. */
function Dial({ hour }: { hour: number }) {
  const h = (hour % 12) * 30, m = (hour % 1) * 360
  return (
    <svg className="dial" viewBox="-50 -50 100 100" aria-hidden="true">
      <circle r="47" />
      {Array.from({ length: 12 }, (_, i) => <line key={i} y1={-41} y2={i % 3 ? -38 : -34} transform={`rotate(${i * 30})`} />)}
      <line className="hand" y1="6" y2="-22" strokeWidth="5" transform={`rotate(${h})`} />
      <line className="hand" y1="6" y2="-33" strokeWidth="2.6" transform={`rotate(${m})`} />
      <circle className="pin" r="4.5" />
    </svg>
  )
}

export function Hero({ db }: { db: Db }) {
  const root = useRef<HTMLElement>(null)
  const drag = useRef<{ x: number; y: number; from: number; moved: boolean } | null>(null)
  const [stage, setStage] = useState(0)
  const now = useClock()
  const status = officeStatus(db, now.sp)

  useGSAP(() => {
    if (!reducedMotion && scrollY < 50 && !greeted) {
      greeted = true
      world.intro = -Math.PI * 0.62
      world.angle = world.intro
      gsap.to(world, { intro: 0, duration: 2.6, ease: 'power3.inOut' })
    }
    ScrollTrigger.create({
      trigger: root.current, start: 'top top', end: 'bottom bottom',
      onUpdate: ({ progress: p }) => {
        // Rest at each place, travel in between.
        const ease = gsap.parseEase('power2.inOut'), leg = (a: number, b: number) => ease(gsap.utils.clamp(0, 1, (p - a) / (b - a)))
        world.scroll = (leg(0.06, 0.42) + leg(0.55, 0.92)) * (Math.PI / 2)
        setStage(p < 0.24 ? 0 : p < 0.73 ? 1 : 2)
      },
    })
  }, { scope: root })

  const point = (e: PointerEvent) => ({ x: (e.clientX / innerWidth) * 2 - 1, y: 1 - (e.clientY / innerHeight) * 2 })
  const interactive = (e: PointerEvent) => (e.target as HTMLElement).closest('a,button,input,label,li')
  const down = (e: PointerEvent) => {
    if (interactive(e) || e.button) return
    drag.current = { x: e.clientX, y: e.clientY, from: world.drag, moved: false }
  }
  const move = (e: PointerEvent) => {
    const p = point(e), d = drag.current
    if (e.pointerType === 'mouse') world.gust = gsap.utils.clamp(-9, 9, world.gust + (p.x - world.pointer.x) * 14)
    Object.assign(world.pointer, p)
    if (!d) return
    const dx = e.clientX - d.x
    if (!d.moved && Math.abs(dx) > 6 && Math.abs(dx) > Math.abs(e.clientY - d.y)) {
      d.moved = world.dragging = true
      e.currentTarget.setPointerCapture(e.pointerId)
    }
    if (d.moved) world.drag = d.from - (dx / innerWidth) * Math.PI * 1.1
  }
  const up = (e: PointerEvent) => {
    if (e.type === 'pointerup' && drag.current && !drag.current.moved && Math.hypot(e.clientX - drag.current.x, e.clientY - drag.current.y) < 6) world.bursts.push(point(e))
    drag.current = null
    world.dragging = false
  }
  const travel = (i: number) => {
    const el = root.current!
    scrollTo(el.offsetTop + (el.offsetHeight - innerHeight) * [0, 0.485, 1][i], 2.4)
  }

  return (
    <section ref={root} id="inicio" className="hero" onPointerDown={down} onPointerMove={move} onPointerUp={up} onPointerCancel={up}>
      <div className="hero-view">
        <div className="hero-text">
          <div className="scene-copy" data-on={stage === 0} inert={stage !== 0}>
            <h1 tabIndex={-1}>{t(<>É {period(now.sp.hour)} em São{'\u00a0'}Paulo, {period(now.tokyo.hour)} em Tóquio.</>, <>サンパウロは{period(now.sp.hour)}、<br />東京は{period(now.tokyo.hour)}。</>)}</h1>
            <p>{t("Doze horas exatas separam as duas cidades. O consulado as aproxima.", "時差はちょうど12時間。同じ針が、二つの空を指しています。")}</p>
            <Search db={db} />
          </div>
          <div className="scene-copy" data-on={stage === 1} inert={stage !== 1}>
            <h2>{t("Em 1908, esta travessia levou 52 dias.", "1908年、この海を渡るのに52日かかりました。")}</h2>
            <p>{t("O Kasato Maru saiu de Kobe e chegou a Santos com os primeiros imigrantes japoneses. Hoje, o Brasil tem a maior comunidade nikkei fora do Japão.", "笠戸丸は最初の移民を乗せて神戸を発ち、サントスに着きました。いまブラジルには、海外で最も大きな日系社会があります。")}</p>
          </div>
          <div className="scene-copy" data-on={stage === 2} inert={stage !== 2}>
            <h2>{t("Do outro lado do planeta, o Japão recebe você.", "地球の反対側の日本へ、帰る人にも訪れる人にも。")}</h2>
            <p>{t("Veja como pedir o visto e o que preparar antes do embarque.", "旅券の残存期間と必要書類を、出発の前にお確かめください。")}</p>
            <A className="btn" href={t('/visto', '/passaporte')}>{t('Preparar minha viagem', '旅券の準備をする')}</A>
          </div>
        </div>
        <div className="hero-foot">
          <div className="clock">
            <Dial hour={now.sp.hour} />
            <p><span>{t('São Paulo', 'サンパウロ')} <b>{now.sp.label}</b></span><span>{t('Tóquio', '東京')} <b>{now.tokyo.label}</b></span></p>
          </div>
          <div className="route" role="group" aria-label={t("Viajar pela paisagem", "景色をめぐる")}>
            {stops().map((s, i) => <button key={s} type="button" aria-current={stage === i} onClick={() => travel(i)}>{s}</button>)}
          </div>
          <a className="status" href="#visita" onClick={(e) => { e.preventDefault(); scrollTo('#visita') }}>
            <span className="hanko" data-open={status.open} lang="ja" aria-hidden="true">{status.open ? '開' : '閉'}</span>
            <span><b>{status.title}</b>{status.detail}</span>
          </a>
        </div>
      </div>
    </section>
  )
}
