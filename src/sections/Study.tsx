import { t } from '../lib/router'
import { useState } from 'react'
import type { Db } from '../lib/data'
import { A } from '../ui/A'

export function Study({ db }: { db: Db }) {
  const [who, setWho] = useState('todos')
  const fits = (a: string) => who === 'todos' || a === who
  const n = db.scholarships.filter((s) => fits(s.audience)).length
  return (
    <section id="bolsas" className="study wrap">
      <div className="head">
        <h2>{t("Bolsas de estudo no Japão", "国費留学生制度")}</h2>
        <p>{t("Diga quem você é e destacamos as bolsas do governo japonês para o seu perfil.", "ブラジル国籍の方が対象です。該当する区分を選ぶと、応募できる制度が分かります。")}</p>
        <span className="tate" lang="ja" aria-hidden="true">留学</span>
      </div>
      <div className="chips" role="group" aria-label={t("Seu perfil", "応募者の区分")}>
        {db.audiences.map((a) => <button key={a.id} type="button" aria-pressed={who === a.id} onClick={() => setWho(a.id)}>{a.label}</button>)}
      </div>
      <p className="sr-only" role="status">{t(`${n} bolsas para este perfil`, `該当する制度：${n}件`)}</p>
      <ul className="grants">
        {db.scholarships.map((s) => (
          <li key={s.href} data-fit={fits(s.audience)}>
            <A href={s.href}><strong>{s.title}</strong><span>{s.detail}</span></A>
          </li>
        ))}
      </ul>
      <A className="btn" href="/bolsas">{t("Ver calendário e requisitos", "募集時期と応募条件を見る")}</A>
    </section>
  )
}
