import { t } from '../lib/router'
import { useEffect, useState } from 'react'
import type { Db, Grant } from '../lib/data'
import { localTime } from '../lib/time'
import { A } from '../ui/A'
import { PageHead, Source } from '../ui/PageHead'

const months = () => t(['Jan', 'Fev', 'Mar', 'Abr', 'Mai', 'Jun', 'Jul', 'Ago', 'Set', 'Out', 'Nov', 'Dez'], Array.from({ length: 12 }, (_, i) => `${i + 1}月`))

/** Position on a 12-month axis that starts at the current month, so what comes next is always ahead. */
const at = (m: number, d: number, start: number) => (((m - start + 12) % 12) + (d - 1) / 31) / 12 * 100

function spans(g: Grant, start: number) {
  const { from, to } = g.window
  const a = at(from[0], from[1], start), b = at(to[0], to[1] + 1, start)
  return a < b ? [[a, b]] : [[a, 100], [0, b]]
}

function state(g: Grant, iso: string): { text: string; on: boolean } {
  const day = (y: number, [m, d]: [number, number]) => `${y}-${String(m).padStart(2, '0')}-${String(d).padStart(2, '0')}`
  if (g.window.forecast) return iso <= day(2027, g.window.to) ? { text: t("Em breve", "まもなく"), on: true } : { text: t("Ver edital", "要項を確認"), on: false }
  const open = iso >= day(2026, g.window.from) && iso <= day(2026, g.window.to)
  return open ? { text: t("Inscrições abertas", "募集中"), on: true } : { text: t("Encerrada", "募集終了"), on: false }
}

export function Grants({ db }: { db: Db }) {
  const { items, common, source, updated } = db.grants
  const today = localTime('sp').iso
  const fromHash = () => items.find((g) => `#${g.id}` === location.hash)?.id ?? null
  const [open, setOpen] = useState<string | null>(fromHash)
  useEffect(() => {
    const sync = () => setOpen((o) => fromHash() ?? o)
    addEventListener('hashchange', sync)
    return () => removeEventListener('hashchange', sync)
  }, [])
  const start = +today.slice(5, 7), now = at(start, +today.slice(8), start)
  const axis = months().map((_, i, all) => all[(start - 1 + i) % 12])

  return (
    <>
      <PageHead title={t("Bolsas e intercâmbio", "留学と交流")} ja="留学" lead={t("O governo japonês paga passagem, estudos e uma bolsa mensal. Veja quando se inscrever e o que cada programa pede.", "渡航費、学費、毎月の奨学金を日本政府が支給します。ブラジル国籍の方のための制度です。")}
        sections={[['calendario', t("Calendário", "募集時期")], ['requisitos', t("Requisitos comuns", "共通の条件")]]} />
      <div className="paper" id="conteudo">
        <section id="calendario" className="wrap block">
          <h2>{t("Calendário de inscrições", "募集カレンダー")}</h2>
          <p className="lead">{t("Os próximos 12 meses, a partir de hoje. Escolha um programa para ver os detalhes.", "これからの12か月です。制度を選ぶと詳細が開きます。")}</p>
          <p className="legend"><span><i data-on="true" />{t('Prevista ou aberta', '募集中・予定')}</span><span><i />{t('Época da última seleção, já encerrada', '前回の募集時期（終了）')}</span></p>
          <div className="year">
            <div className="year-axis" aria-hidden="true">{axis.map((m) => <span key={m}>{m}</span>)}</div>
            {items.map((g) => {
              const s = state(g, today), on = open === g.id
              return (
                <div key={g.id} id={g.id} className="grant" data-open={on}>
                  <button type="button" aria-expanded={on} aria-controls={`${g.id}-info`} onClick={() => { setOpen(on ? null : g.id); history.replaceState(history.state, '', on ? location.pathname : `#${g.id}`) }}>
                    <span className="grant-name">{g.name}<small>{g.window.label}</small></span>
                    <span className="bar" aria-hidden="true">{spans(g, start).map(([a, b]) => <i key={a} data-on={s.on} style={{ left: `${a}%`, width: `${b - a}%` }} />)}<u style={{ left: `${now}%` }} /></span>
                    <span className="grant-state" data-on={s.on}>{s.text}</span>
                  </button>
                  <div id={`${g.id}-info`} className="detail" data-open={on} inert={!on}>
                    <div className="grant-info">
                      <span className="tate" lang="ja" aria-hidden="true">{g.ja}</span>
                      <dl><div><dt>{t("Duração", "期間")}</dt><dd>{g.duration}</dd></div>{g.monthly && <div><dt>{t("Por mês", "月額")}</dt><dd>{g.monthly}</dd></div>}</dl>
                      <div><h3>{t("O que é preciso", "応募条件")}</h3><ul className="docs">{g.needs.map((n) => <li key={n}>{n}</li>)}</ul><p>{g.note}</p><A className="btn" href={g.official}>{t("Ver edital oficial", "募集要項（ポルトガル語）")}</A></div>
                    </div>
                  </div>
                </div>
              )
            })}
          </div>
        </section>
        <section id="requisitos" className="band">
          <div className="wrap split">
            <div><h2>{t("Requisitos comuns", "共通の条件")}</h2><p>{t("Valem para as bolsas MEXT. A inscrição é gratuita e pode ser feita no consulado ou pelo correio, desde que chegue dentro do prazo.", "文部科学省の奨学金に共通する条件です。応募は無料で、窓口か郵送で受け付けます。郵送は期間内必着です。")}</p></div>
            <div><ul className="docs">{common.map((c) => <li key={c}>{c}</li>)}</ul><p>{t('Dúvidas: ', 'お問い合わせ：')}<A href="mailto:cgjcultural1@sp.mofa.go.jp">cgjcultural1@sp.mofa.go.jp</A></p></div>
          </div>
        </section>
        <Source href={source} updated={updated} />
      </div>
    </>
  )
}
