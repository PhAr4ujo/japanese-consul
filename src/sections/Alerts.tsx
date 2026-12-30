import { t } from '../lib/router'
import type { Db } from '../lib/data'
import { A } from '../ui/A'

export function Alerts({ db }: { db: Db }) {
  return (
    <section className="alerts wrap" aria-label={t("Avisos", "お知らせ")}>
      {db.alerts.map((a) => (
        <article key={a.id} data-level={a.level}>
          <h2>{a.title}</h2>
          <p>{a.body} <A href={a.href}>{a.href.startsWith('/') ? t("Ver horários", "窓口時間を見る") : t("Ler aviso oficial", "公式のお知らせを読む")}</A></p>
        </article>
      ))}
    </section>
  )
}
