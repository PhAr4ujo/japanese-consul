import type { Db } from '../lib/data'
import { t } from '../lib/router'
import { A } from '../ui/A'

/** Recommended sites as senjafuda: the printed name slips pilgrims paste on temple gates. */
export function Fuda({ db }: { db: Db }) {
  return (
    <section id="sites" className="fuda">
      <div className="wrap">
        <div className="head">
          <h2>{t("Sites recomendados", "おすすめのサイト")}</h2>
          <p>{t("Serviços e instituições do Japão que ajudam antes, durante e depois da viagem. Todos abrem em outra aba.", "渡航や暮らし、学びに役立つサイトを選びました。別のタブで開きます。")}</p>
          <span className="tate" lang="ja" aria-hidden="true">千社札</span>
        </div>
        <div className="fuda-wall">
          {db.sites.map((g) => (
            <div key={g.title}>
              <h3>{g.title}</h3>
              <ul>
                {g.items.map((s) => (
                  <li key={s.href}>
                    <A href={s.href}>
                      <b lang="ja" aria-hidden="true" data-long={s.kanji.length > 2 || undefined}>{s.kanji}</b>
                      <span><strong>{s.title}</strong><small>{s.detail}</small></span>
                    </A>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>
      </div>
    </section>
  )
}
