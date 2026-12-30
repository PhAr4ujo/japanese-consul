import { t } from '../lib/router'
import { useEffect, useState } from 'react'
import type { Db, LifeEvent } from '../lib/data'
import { daysBetween, formatDate, localTime, threeMonths } from '../lib/time'
import { A } from '../ui/A'
import { Links, PageHead, Source } from '../ui/PageHead'

const long = (iso: string) => formatDate(iso, { day: 'numeric', month: 'long', year: 'numeric' })

function Deadline({ event }: { event: LifeEvent }) {
  const today = localTime('sp').iso
  const [date, setDate] = useState('')
  const ok = /^\d{4}-\d\d-\d\d$/.test(date) && date <= today && date > '1900'
  const end = ok ? threeMonths(date) : '', left = ok ? daysBetween(today, end) : 0
  return (
    <div className="deadline">
      <label>{event.deadline === 'birth' ? t("Data do nascimento", "出生日") : event.id === 'casamento' ? t("Data do casamento", "婚姻成立日") : event.id === 'obito' ? t('Quando você soube do falecimento', '死亡の事実を知った日') : t("Data da naturalização", "帰化した日")}
        <input type="date" max={today} value={date} onChange={(e) => setDate(e.target.value)} />
      </label>
      <div role="status">
        {ok ? (
          left >= 0 ? (
            <><strong>{t(`Comunique até ${long(end)}`, `${long(end)}までに届け出てください`)}</strong>
              <span className="days" aria-hidden="true"><i style={{ width: `${Math.max(3, Math.min(100, (left / 92) * 100))}%` }} /></span>
              <span>{left === 0 ? t("O prazo termina hoje.", "期限は本日です。") : left === 1 ? t("Falta 1 dia.", "あと1日です。") : t(`Faltam ${left} dias.`, `あと${left}日です。`)}</span></>
          ) : (
            <><strong>{t(`O prazo terminou em ${long(end)}`, `届出期間は${long(end)}に終わりました`)}</strong>
              <span>{event.deadline === 'birth' ? t("Fale com o setor de registro para saber as opções da criança.", "お子さまの国籍については、戸籍国籍・証明班にご相談ください。") : event.id === 'nacionalidade' ? t("Fale com o setor de registro o quanto antes.", "期限後も届け出できます。早めに戸籍国籍・証明班へご連絡ください。") : t("Você ainda pode comunicar, e é importante que faça isso.", "期限後も届け出できます。忘れずにご提出ください。")}</span></>
          )
        ) : <span>{date > today ? t("Escolha uma data que já passou.", "過去の日付を選んでください。") : t("O prazo é de 3 meses. Informe a data para ver o último dia.", "期間は3か月です。日付を入れると、届出の最終日が分かります。")}</span>}
      </div>
    </div>
  )
}

export function Records({ db }: { db: Db }) {
  const { events, source, updated } = db.records
  const pick = () => events.find((e) => `#${e.id}` === location.hash) ?? events[0]
  const [event, setEvent] = useState(pick)
  useEffect(() => {
    const sync = () => setEvent(pick())
    addEventListener('hashchange', sync)
    return () => removeEventListener('hashchange', sync)
  }, [])
  const choose = (e: LifeEvent) => { setEvent(e); history.replaceState(history.state, '', `#${e.id}`) }

  return (
    <>
      <PageHead title={t("Registros de família", "戸籍の届出")} ja="戸籍" lead={t("O koseki guarda a história de cada família japonesa. Escolha o que aconteceu e veja o prazo e os documentos.", "出生、婚姻、死亡から在留届まで。あてはまるものを選ぶと、期限と必要書類が分かります。")}
        sections={[['evento', t("O que aconteceu?", "何がありましたか")], ['entrega', t("Como entregar", "届出の方法")]]} />
      <div className="paper" id="conteudo">
        <section id="evento" className="wrap block">
          <h2>{t("O que aconteceu?", "何がありましたか")}</h2>
          {events.map((e) => <span key={e.id} id={e.id} className="anchor" />)}
          <div className="events" role="group" aria-label={t("Acontecimento", "届出の種類")}>
            {events.map((e) => (
              <button key={e.id} type="button" aria-pressed={e.id === event.id} onClick={() => choose(e)}>
                <b lang="ja" aria-hidden="true">{e.kanji}</b>{e.name}
              </button>
            ))}
          </div>
          <article key={event.id} className="event" aria-live="polite">
            <div>
              <h3>{event.name}</h3>
              <p className="todoke">{t(`Comunicação: ${event.todoke}`, event.todoke)}</p>
              <p>{event.lead}</p>
              {event.warning && <p className="warn">{event.warning}</p>}
              {event.deadline && <Deadline event={event} />}
            </div>
            <div>
              <h4>{t("O que levar", "必要書類")}</h4>
              <ul className="docs">{event.docs.map((d) => <li key={d}>{d}</li>)}</ul>
              {event.links.length > 0 && <Links items={event.links} />}
              <h4>{t("Bom saber", "知っておきたいこと")}</h4>
              <ul className="plain">{event.notes.map((n) => <li key={n}>{n}</li>)}</ul>
            </div>
          </article>
        </section>
        <section id="entrega" className="band">
          <div className="wrap split">
            <div><h2>{t("Como entregar", "届出の方法")}</h2><p>{t("As comunicações são gratuitas. Marque um horário por telefone ou e-mail e informe nome completo, telefone, endereço, o que precisa e a data desejada.", "届出に手数料はかかりません。来館は予約制です。電話またはメールで、氏名、電話番号、住所、用件、希望日時をお知らせください。郵送でも届け出できます。")}</p></div>
            <ul className="plain">
              <li><strong>{t('Guichê de registro:', '窓口：')}</strong> {t('das 9:00 às 12:00 e das 13:30 às 16:00.', '9:00〜12:00、13:30〜16:00')}</li>
              <li><strong>{t('Telefone:', '電話：')}</strong> <A href={db.office.phoneHref}>{db.office.phone}</A></li>
              <li><strong>{t('E-mail:', 'メール：')}</strong> <A href="mailto:cgjcertidao3@sp.mofa.go.jp">cgjcertidao3@sp.mofa.go.jp</A></li>
              <li>{t("O atestado de residência para a aposentadoria japonesa dispensa agendamento.", "年金受給のための在留証明は、提出期限が近い場合など、予約なしでも受け付けます。")}</li>
            </ul>
          </div>
        </section>
        <Source href={source} updated={updated} />
      </div>
    </>
  )
}
