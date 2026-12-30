import { t } from '../lib/router'
import { Fragment, useEffect, useRef, useState } from 'react'
import type { Db, Service } from '../lib/data'
import { A } from '../ui/A'
import { shortHour } from '../lib/time'
import { ScrollTrigger, gsap, useGSAP } from '../lib/motion'
import { reducedMotion } from '../world/state'

type Cloth = { el: HTMLElement; path: SVGPathElement; seam: SVGPathElement; w: number; h: number; sway: number; v: number; lag: number; lv: number }

/** Each curtain is a damped pendulum; its hem trails behind, which is what makes it read as cloth. */
function draw(c: Cloth) {
  const { w, h } = c, k = Math.min(1, h / 400), s = c.sway * k, l = c.lag * k
  const lift = Math.abs(s) * 0.1
  c.path.setAttribute('d', `M0 0H${w}C${w} ${h * 0.4} ${w + s * 0.35} ${h * 0.7} ${w + s} ${h - lift}Q${w * 0.75 + l} ${h - lift + l * 0.35} ${w / 2 + s} ${h}T${s} ${h - lift}C${s * 0.35} ${h * 0.7} 0 ${h * 0.4} 0 0Z`)
  c.seam.setAttribute('d', `M8 ${h - 16}M${s + 8} ${h - 16 - lift}Q${w * 0.25 + s} ${h - 16 - l * 0.2} ${w / 2 + s} ${h - 16}T${w + s - 8} ${h - 16 - lift}`)
  c.el.style.setProperty('--sway', `${(-Math.atan2(s, h) * 180) / Math.PI}deg`)
}

function Panel({ s, open, onToggle }: { s: Service; open: boolean; onToggle: () => void }) {
  return (
    <button type="button" className="noren-panel" data-color={s.color} id={s.id} aria-expanded={open} aria-controls={`${s.id}-detail`} onClick={onToggle}>
      <svg aria-hidden="true"><path className="cloth" /><path className="seam" /></svg>
      <span className="noren-face">
        <span className="noren-kanji" lang="ja" aria-hidden="true">{s.kanji}</span>
        <span className="noren-title">{s.title}</span>
        <span className="noren-sum">{s.summary}</span>
      </span>
    </button>
  )
}

function Detail({ s, db }: { s: Service; db: Db }) {
  const counter = db.counters.find((c) => c.id === s.counter)!
  const [copied, setCopied] = useState(false)
  const copy = async () => {
    await navigator.clipboard.writeText(s.email)
    setCopied(true)
    setTimeout(() => setCopied(false), 2000)
  }
  return (
    <div className="detail-inner">
      <div>
        <h3>{s.title}</h3>
        <ul className="link-list">{s.links.map((l) => <li key={l.href}><A href={l.href}>{l.title}</A></li>)}</ul>
        <A className="btn" href={s.guide.href}>{s.guide.label}</A>
      </div>
      <div className="detail-side">
        <h4>{t('Guichê: ', '窓口：')}{counter.name}</h4>
        <ul>{counter.slots.map((x) => <li key={x.from}>{shortHour(x.from)}{t(' às ', '〜')}{shortHour(x.to)}{x.note && t(`, ${x.note}`, `　${x.note}`)}</li>)}</ul>
        <p>{counter.info}</p>
        {counter.book && <p><A href={counter.book.href}>{counter.book.label}</A></p>}
        <p className="mail"><a href={`mailto:${s.email}`}>{s.email}</a><button type="button" className="text-btn" onClick={copy}>{copied ? t("E-mail copiado", "コピーしました") : t("Copiar e-mail", "アドレスをコピー")}</button></p>
      </div>
    </div>
  )
}

export function Noren({ db }: { db: Db }) {
  const root = useRef<HTMLElement>(null)
  const [open, setOpen] = useState<string | null>(null)

  useEffect(() => { const id = setTimeout(() => ScrollTrigger.refresh(), 500); return () => clearTimeout(id) }, [open])

  useGSAP((_, contextSafe) => {
    const cloths: Cloth[] = [...root.current!.querySelectorAll<HTMLElement>('.noren-panel')].map((el) => ({
      el, path: el.querySelector('.cloth')!, seam: el.querySelector('.seam')!, w: 0, h: 0, sway: 0, v: 0, lag: 0, lv: 0,
    }))
    const measure = () => cloths.forEach((c) => { c.w = c.el.offsetWidth; c.h = c.el.offsetHeight; draw(c) })
    const ro = new ResizeObserver(measure)
    cloths.forEach((c) => ro.observe(c.el))
    measure()
    if (reducedMotion) return () => ro.disconnect()

    let last = 0, visible = false
    const step = (time: number) => {
      const dt = Math.min(time - last, 0.033)
      last = time
      if (!visible) return
      cloths.forEach((c, i) => {
        const breeze = Math.sin(time * 0.9 + i * 0.7) * 16
        c.v += (-46 * c.sway - 3.4 * c.v + breeze) * dt
        c.sway = gsap.utils.clamp(-46, 46, c.sway + c.v * dt)
        c.lv += (60 * (-c.v * 0.12 - c.lag) - 5 * c.lv) * dt
        c.lag = gsap.utils.clamp(-40, 40, c.lag + c.lv * dt)
        draw(c)
      })
    }
    gsap.ticker.add(step)
    const push = contextSafe!((e: PointerEvent) => {
      if (e.pointerType !== 'mouse') return
      for (const c of cloths) {
        const b = c.el.getBoundingClientRect(), x = (e.clientX - b.left - b.width / 2) / b.width
        c.v += gsap.utils.clamp(-40, 40, e.movementX) * 5.5 * Math.exp(-x * x * 3)
      }
    })
    const rail = root.current!.querySelector<HTMLElement>('.noren')!
    rail.addEventListener('pointermove', push)
    ScrollTrigger.create({
      trigger: rail, start: 'top bottom', end: 'bottom top',
      onToggle: (t) => { visible = t.isActive },
      onEnter: () => cloths.forEach((c, i) => { c.v += 190 + i * 30 }),
    })
    return () => { ro.disconnect(); gsap.ticker.remove(step); rail.removeEventListener('pointermove', push) }
  }, { scope: root })

  return (
    <section ref={root} id="servicos" className="services wrap">
      <div className="head">
        <h2>{t("Serviços", "手続き・サービス")}</h2>
        <p>{t("Escolha uma cortina para ver orientações, horários e contatos.", "のれんをくぐると、ご案内・窓口時間・連絡先が開きます。")}</p>
        <span className="tate" lang="ja" aria-hidden="true">窓口</span>
      </div>
      <div className="noren">
        {db.services.map((s) => (
          <Fragment key={s.id}>
            <Panel s={s} open={open === s.id} onToggle={() => setOpen(open === s.id ? null : s.id)} />
            <div className="detail" id={`${s.id}-detail`} data-open={open === s.id} inert={open !== s.id}><Detail s={s} db={db} /></div>
          </Fragment>
        ))}
      </div>
    </section>
  )
}
