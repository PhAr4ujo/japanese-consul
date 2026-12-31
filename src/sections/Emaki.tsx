import { t } from '../lib/router'
import { useRef, type FocusEvent } from 'react'
import { storyHref, type Db } from '../lib/data'
import { A } from '../ui/A'
import { Photo } from '../ui/Photo'
import { formatDate } from '../lib/time'
import { ScrollTrigger, gsap, scrollTo, useGSAP } from '../lib/motion'

/** News on a painted handscroll: scrolling down unrolls it sideways. Touch screens simply swipe. */
export function Emaki({ db }: { db: Db }) {
  const root = useRef<HTMLElement>(null)
  const track = useRef<HTMLDivElement>(null)
  const trigger = useRef<ScrollTrigger | null>(null)

  useGSAP(() => {
    const mm = gsap.matchMedia()
    mm.add('(min-width: 900px) and (min-height: 600px) and (prefers-reduced-motion: no-preference)', () => {
      const dist = () => track.current!.scrollWidth - innerWidth
      root.current!.dataset.pinned = 'true'
      const tween = gsap.fromTo(track.current, { x: 0 }, {
        x: () => -dist(), ease: 'none',
        scrollTrigger: { trigger: root.current, pin: true, start: 'top top', end: () => `+=${dist()}`, scrub: true, invalidateOnRefresh: true },
      })
      gsap.fromTo('.roller', { '--turn': '0px' }, { '--turn': () => `${-dist() * 0.8}px`, ease: 'none', scrollTrigger: { trigger: root.current, start: 'top top', end: () => `+=${dist()}`, scrub: true } })
      trigger.current = tween.scrollTrigger!
      return () => { trigger.current = null; delete root.current?.dataset.pinned }
    })
  }, { scope: root })

  // Keyboard: bring a focused story into view by moving the page, not the clipped track.
  const reveal = (e: FocusEvent<HTMLElement>) => {
    const st = trigger.current
    if (!st || !e.target.matches(':focus-visible')) return
    root.current!.scrollLeft = 0
    const b = e.target.getBoundingClientRect()
    if (b.left < 80 || b.right > innerWidth - 120) {
      const x = -Number(gsap.getProperty(track.current, 'x')) + b.left - innerWidth / 3
      scrollTo(gsap.utils.clamp(st.start, st.end, st.start + x), 0.6)
    }
  }

  return (
    <section ref={root} id="noticias" className="emaki" onFocus={reveal}>
      <div className="emaki-window" tabIndex={-1}>
        <div ref={track} className="emaki-track">
          <div className="emaki-open">
            <span className="tate" lang="ja" aria-hidden="true">便り</span>
            <h2>{t("Notícias", "新着情報")}</h2>
            <p>{t("Encontros entre o consulado e as comunidades do interior, da capital e do Japão.", "管轄地域の各地と日本を結ぶ、総領事館の活動をお伝えします。")}</p>
          </div>
          {db.news.map((n) => (
            <A key={n.slug} className="story" href={storyHref(n)}>
              <Photo src={n.image} ratio={n.ratio} />
              <time dateTime={n.date}>{formatDate(n.date, { day: 'numeric', month: 'long' })}{t(', ', '　')}{n.place}</time>
              <h3>{n.title}</h3>
            </A>
          ))}
          <div className="bulletins">
            <h3>{t("Comunicados", "お知らせ")}</h3>
            <ul>{db.bulletins.map((b) => (
              <li key={b.href}><time dateTime={b.date}>{formatDate(b.date, { day: 'numeric', month: 'short' })}</time><A href={storyHref(b)}>{b.title}</A></li>
            ))}</ul>
            <p><A className="btn" href="/noticias">{t("Ver todas as notícias", "すべてのお知らせ")}</A></p>
          </div>
        </div>
      </div>
      <div className="roller" aria-hidden="true" />
    </section>
  )
}
