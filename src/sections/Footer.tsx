import { formatDate } from '../lib/time'
import { useRef } from 'react'
import type { Db } from '../lib/data'
import { localize, navigate, places, t as tx, usePlace } from '../lib/router'
import { ScrollTrigger, scrollTo, useGSAP } from '../lib/motion'
import { world } from '../world/state'

/** The page ends where it began: the planet completes its turn back to São Paulo. */
export function Footer({ db }: { db: Db }) {
  const root = useRef<HTMLElement>(null)
  const panel = useRef<HTMLDivElement>(null)
  const { path } = usePlace()
  const from = path === '/' ? Math.PI : places[path].angle
  useGSAP(() => {
    ScrollTrigger.create({
      trigger: root.current, start: 'top bottom', end: 'bottom bottom',
      onUpdate: ({ progress }) => {
        const t = Math.min(1, progress * 1.25)
        world.scroll = from + (Math.PI * 2 - from) * t
        world.footer = t
        const covered = Math.max(0, 1 - panel.current!.getBoundingClientRect().top / innerHeight)
        world.lift = Math.min(0.34, Math.max(0, covered - 0.24))
      },
      onLeaveBack: () => { world.scroll = from; world.lift = world.footer = 0 },
    })
  }, { scope: root, dependencies: [from], revertOnUpdate: true })
  return (
    <footer ref={root} className="footer">
      <div className="footer-view">
        <div>
          <p className="footer-line">{tx("Boa viagem. E boa volta.", "いってらっしゃい。おかえりなさい。")}</p>
          <button type="button" className="btn" onClick={() => (path === '/' ? scrollTo(0, 3) : navigate(localize('/')))}>{tx("Voltar ao início", "はじめに戻る")}</button>
        </div>
      </div>
      <div ref={panel} className="footer-panel">
        <div className="wrap">
          <div><strong>{db.office.name}</strong><span lang={tx('ja', 'pt-BR')}>{db.office.nameJa}</span><p>{db.office.jurisdiction}</p><a href={`mailto:${db.office.email}`}>{db.office.email}</a></div>
          <nav aria-label={tx("Links relacionados", "関連リンク")}><ul>{db.footer.links.map((l) => <li key={l.href}><a href={l.href} target="_blank" rel="noopener">{l.title}</a></li>)}</ul></nav>
          <nav aria-label={tx("Redes sociais", "SNS")}><ul>{db.footer.social.map((l) => <li key={l.href}><a href={l.href} target="_blank" rel="noopener">{l.title}</a></li>)}</ul></nav>
          <p className="legal">{tx(<>Estudo de design independente, sem vínculo com o Governo do Japão. Os dados foram copiados em {db.meta.capturedAt.split('-').reverse().join('/')} e podem estar desatualizados. Para serviços, use o <a href={db.meta.source} target="_blank" rel="noopener">site oficial</a>.</>,
            <>日本国政府とは関係のない、個人によるデザイン研究です。内容は{formatDate(db.meta.capturedAt, { dateStyle: 'long' })}時点の写しで、最新でない場合があります。お手続きには必ず<a href={db.meta.source} target="_blank" rel="noopener">公式サイト</a>をご利用ください。</>)}</p>
        </div>
      </div>
    </footer>
  )
}
