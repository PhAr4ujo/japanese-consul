import { allNews, storyHref, type Db, type Notice, type Story } from '../lib/data'
import { t, usePlace } from '../lib/router'
import { formatDate } from '../lib/time'
import { stories } from '../lib/stories'
import { A } from '../ui/A'
import { Links } from '../ui/PageHead'
import { Photo } from '../ui/Photo'

const day = (iso: string) => formatDate(iso, { day: 'numeric', month: 'long', year: 'numeric' })

export function NewsList({ db }: { db: Db }) {
  const months = new Map<string, Notice[]>()
  for (const n of allNews(db)) months.set(n.date.slice(0, 7), [...(months.get(n.date.slice(0, 7)) ?? []), n])
  return (
    <>
      <section className="page-head news-head">
        <div className="page-title">
          <span className="tate" lang="ja" aria-hidden="true">便り</span>
          <div>
            <h1 tabIndex={-1}>{t("Notícias", "新着情報")}</h1>
            <p>{t("O que o consulado andou fazendo, e os avisos que mudam a sua visita.", "総領事館の活動と、来館前に知っておきたいお知らせです。")}</p>
          </div>
        </div>
      </section>
      <div className="paper" id="conteudo">
        <div className="wrap block news-list">
          {[...months].map(([month, items]) => (
            <section key={month} id={`m${month}`}>
              <h2>{formatDate(`${month}-15`, { month: 'long', year: 'numeric' })}</h2>
              <ul>
                {items.map((n) => {
                  const image = n.slug ? n.image ?? n.photos[0]?.src : undefined
                  return (
                    <li key={n.title}>
                      <A href={storyHref(n)} data-photo={!!image}>
                        <time dateTime={n.date}>{+n.date.slice(8)}<small>{formatDate(n.date, { weekday: 'long' })}</small></time>
                        <span><strong>{n.title}</strong>{n.slug && <span>{n.lead}</span>}</span>
                        {image && <Photo src={image} ratio={1.5} />}
                      </A>
                    </li>
                  )
                })}
              </ul>
            </section>
          ))}
        </div>
      </div>
    </>
  )
}

/** One piece of news, told on the same painted scroll as the home page. */
export function StoryPage({ db }: { db: Db }) {
  const { path } = usePlace()
  const list = allNews(db).filter((n): n is Story => !!n.slug)
  const i = list.findIndex((n) => storyHref(n) === path), n = list[i], newer = list[i - 1], older = list[i + 1]
  if (!n) return null
  return (
    <article>
      <header className="page-head story-head">
        <div className="page-title">
          <span className="tate" lang="ja" aria-hidden="true">{stories[n.slug as keyof typeof stories].kanji}</span>
          <div>
            <h1 tabIndex={-1}>{n.title}</h1>
            <p><time dateTime={n.date}>{day(n.date)}</time>{n.place && <>{t(', ', '　')}{n.place}</>}</p>
          </div>
        </div>
      </header>
      <div className="paper" id="conteudo">
        <div className="wrap block story-body" data-photo={!!n.image}>
          {n.image && <Photo src={n.image} ratio={n.ratio} />}
          <div>
            <p className="story-lead">{n.lead}</p>
            {n.list && <ul className="docs">{n.list.map((l) => <li key={l}>{l}</li>)}</ul>}
            {n.body.map((p) => <p key={p}>{p}</p>)}
            {n.links && <Links items={n.links} />}
            <p className="story-source">{t('Resumo nosso, não oficial. ', '非公式の要約です。')}<A href={n.href}>{t('Ler a notícia original no site do consulado', '総領事館の公式ページで原文を読む')}</A></p>
          </div>
        </div>
        {n.photos.length > 0 && (
          <section className="emaki story-photos" aria-label={t("Fotos", "写真")}>
            <div className="emaki-window" tabIndex={0} role="group" aria-label={t("Fotos, role para o lado", "写真（横にスクロール）")}>
              <div className="emaki-track">
                {n.photos.map((p) => <figure key={p.src}><Photo src={p.src} ratio={p.ratio ?? 1.62} /><figcaption>{p.caption}</figcaption></figure>)}
              </div>
            </div>
          </section>
        )}
        <nav className="wrap block story-nav" aria-label={t("Outras notícias", "ほかのお知らせ")}>
          {newer && <A href={storyHref(newer)}><span>{t("Mais recente", "新しいお知らせ")}</span><strong>{newer.title}</strong></A>}
          {older && <A href={storyHref(older)}><span>{t("Anterior", "前のお知らせ")}</span><strong>{older.title}</strong></A>}
          <p><A className="btn" href="/noticias">{t("Ver todas as notícias", "すべてのお知らせ")}</A></p>
        </nav>
      </div>
    </article>
  )
}
