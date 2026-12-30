import { t } from '../lib/router'
import { useEffect, useState } from 'react'
import type { Db } from '../lib/data'
import { counterOpen, dayOff, formatDate, localTime, officeStatus, shortHour, toHours } from '../lib/time'

const FROM = 8.5, TO = 17.5
const pct = (h: number) => ((h - FROM) / (TO - FROM)) * 100

function Map() {
  return (
    <svg className="map" viewBox="0 0 640 420" role="img" aria-label={t("Mapa esquemático: o consulado fica na Avenida Paulista, 2300, entre as ruas Bela Cintra e Haddock Lobo, ao lado do metrô Consolação.", "略地図：総領事館はパウリスタ大通り2300番地、ベラ・シントラ通りとハドック・ロボ通りの間、地下鉄コンソラソン駅のすぐそばです。")}>
      <g className="blocks">{[[-60, 150], [120, 130], [280, 130], [440, 260]].flatMap(([x, w], i) => [
        <rect key={`a${i}`} x={x} y={-40} width={w} height={225} rx="6" />, <rect key={`b${i}`} x={x} y={245} width={w} height={230} rx="6" />])}</g>
      <text x="20" y="221" className="ave">Avenida Paulista</text>
      {([[105, 'R. da Consolação'], [265, 'R. Bela Cintra'], [425, 'R. Haddock Lobo']] as const).map(([x, t]) => (
        <text key={t} className="street" transform={`translate(${x + 4} 400) rotate(-90)`}>{t}</text>
      ))}
      <g className="metro" transform="translate(450 215)"><circle r="15" /><path d="M-6 6V-6l6 7 6-7V6" /><text x="24" y="5">{t("Metrô Consolação", "地下鉄 Consolação駅")}</text></g>
      <g className="pin" transform="translate(345 182)"><path d="M0 0C-30-34-34-50-34-66a34 34 0 0 1 68 0C34-50 30-34 0 0Z" /><circle cy="-66" r="15" /></g>
      <text x="345" y="60" textAnchor="middle" className="here">{t("Consulado, nº 2300", "総領事館（2300番地）")}</text>
    </svg>
  )
}

export function Visit({ db }: { db: Db }) {
  const [now, setNow] = useState(() => localTime('sp'))
  useEffect(() => { const id = setInterval(() => setNow(localTime('sp')), 15000); return () => clearInterval(id) }, [])
  const status = officeStatus(db, now)
  const off = dayOff(now.iso, db)
  const next = db.holidays.filter((h) => h.date >= now.iso).slice(0, 6)
  const { office } = db
  return (
    <section id="visita" className="visit">
      <div className="wrap">
        <div className="head">
          <h2>{t("Visite o consulado", "交通・開館時間")}</h2>
          <p><b>{status.title}{t('.', '。')}</b> {status.detail}{t('.', '。')}</p>
          <span className="tate" lang="ja" aria-hidden="true">案内</span>
        </div>
        <div className="visit-grid">
          <Map />
          <div className="address">
            <address>{office.address.map((l) => <span key={l}>{l}</span>)}</address>
            <ul>{office.transit.map((t) => <li key={t}>{t}</li>)}<li>{office.parking}</li></ul>
            <p className="actions"><a className="btn" href={office.mapHref} target="_blank" rel="noopener">{t("Abrir no Google Maps", "Googleマップで開く")}</a>
              <a href={office.entryPdf} target="_blank" rel="noopener">{t("Como entrar no prédio (PDF)", "入館方法（PDF）")}</a></p>
            <p><a className="phone" href={office.phoneHref}>{office.phone}</a>{office.phoneHours}</p>
          </div>
        </div>
        <h3>{t("Horário dos guichês", "窓口対応時間")}</h3>
        <div className="hours" role="table" aria-label={t("Horário dos guichês, de segunda a sexta", "窓口対応時間（月曜〜金曜）")}>
          <div className="axis" aria-hidden="true">{[9, 10, 11, 12, 13, 14, 15, 16, 17].map((h) => <span key={h} style={{ left: `${pct(h)}%` }}>{t(`${h}h`, `${h}時`)}</span>)}</div>
          {db.counters.map((c) => {
            const live = !off && counterOpen(c, now)
            return (
              <div key={c.id} role="row" className="hour-row">
                <div role="rowheader">{c.name}{c.bookingNote && <small>{c.bookingNote}</small>}</div>
                <div role="cell" className="lane">
                  {c.slots.map((s) => (
                    <span key={s.from} data-live={live === s} style={{ left: `${pct(toHours(s.from))}%`, width: `${pct(toHours(s.to)) - pct(toHours(s.from))}%` }}>
                      {shortHour(s.from)}–{shortHour(s.to)}{s.note && <em>{s.note}</em>}
                    </span>
                  ))}
                </div>
              </div>
            )
          })}
          {!off && now.hour > FROM && now.hour < TO && <div className="now" aria-hidden="true"><i style={{ left: `${pct(now.hour)}%` }}>{now.label}</i></div>}
        </div>
        <h3>{t("Próximos dias sem expediente", "今後の休館日")}</h3>
        <ul className="holidays">
          {next.map((h) => (
            <li key={h.date}><b>{+h.date.slice(8)}</b><span>{`${formatDate(h.date, { month: 'long' })}${t(', ', ' ')}${formatDate(h.date, { weekday: 'long' })}`}<em>{h.name}</em></span></li>
          ))}
        </ul>
      </div>
    </section>
  )
}
