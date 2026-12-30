import { t } from './router'
import type { Counter, Db } from './data'

/** ?hora=21.5 previews the site at 21:30 in São Paulo. */
const override = new URLSearchParams(location.search).get('hora')
const forced = override !== null && Number.isFinite(Number(override)) ? ((Number(override) % 24) + 24) % 24 : null

const fmt = (timeZone: string) =>
  new Intl.DateTimeFormat('en-CA', {
    timeZone, hourCycle: 'h23', year: 'numeric', month: '2-digit', day: '2-digit',
    hour: '2-digit', minute: '2-digit', second: '2-digit',
  })
const zones = { sp: fmt('America/Sao_Paulo'), tokyo: fmt('Asia/Tokyo') }

export type Local = { iso: string; hour: number; label: string }

export function localTime(zone: keyof typeof zones, at = new Date()): Local {
  const p = Object.fromEntries(zones[zone].formatToParts(at).map((x) => [x.type, x.value]))
  let hour = +p.hour + +p.minute / 60 + +p.second / 3600
  if (forced !== null) hour = zone === 'sp' ? forced : (forced + 12) % 24
  const m = Math.floor(hour * 60 + 1e-6)
  return {
    iso: `${p.year}-${p.month}-${p.day}`,
    hour,
    label: `${String(Math.floor(m / 60)).padStart(2, '0')}:${String(m % 60).padStart(2, '0')}`,
  }
}

export const period = (h: number) =>
  t(h < 6 ? 'madrugada' : h < 12 ? 'manhã' : h < 18 ? 'tarde' : 'noite', h < 5 ? '深夜' : h < 11 ? '朝' : h < 16 ? '昼' : h < 19 ? '夕方' : '夜')

export const toHours = (s: string) => {
  const [h, m] = s.split(':').map(Number)
  return h + m / 60
}
export const shortHour = (s: string) => s.replace(/^0/, '')

const atNoon = (iso: string) => new Date(`${iso}T12:00:00Z`)
const addDays = (iso: string, n: number) => {
  const d = atNoon(iso)
  d.setUTCDate(d.getUTCDate() + n)
  return d.toISOString().slice(0, 10)
}
export const formatDate = (iso: string, o: Intl.DateTimeFormatOptions, locale = t('pt-BR', 'ja-JP')) =>
  new Intl.DateTimeFormat(locale, { timeZone: 'UTC', ...o }).format(atNoon(iso))

export function dayOff(iso: string, db: Db): string | null {
  const holiday = db.holidays.find((h) => h.date === iso)
  if (holiday) return holiday.name
  const wd = atNoon(iso).getUTCDay()
  return wd === 0 || wd === 6 ? t("fim de semana", "土日") : null
}

export const weekday = (iso: string) => atNoon(iso).getUTCDay()
export const counterOpen = (c: Counter, now: Local) =>
  c.slots.find((s) => now.hour >= toHours(s.from) && now.hour < toHours(s.to) && (!s.days || s.days.includes(weekday(now.iso))))

/** Last day of a 3-month period that counts its first day: 10 April gives 9 July. */
export function threeMonths(iso: string) {
  const [y, m, d] = iso.split('-').map(Number)
  const lastDay = new Date(Date.UTC(y, m + 3, 0)).getUTCDate()
  const end = d > lastDay ? new Date(Date.UTC(y, m + 2, lastDay, 12)) : new Date(Date.UTC(y, m + 2, d - 1, 12))
  return end.toISOString().slice(0, 10)
}
export const daysBetween = (a: string, b: string) => Math.round((+atNoon(b) - +atNoon(a)) / 864e5)

export type Status = { open: boolean; title: string; detail: string }

export function officeStatus(db: Db, now: Local): Status {
  const off = dayOff(now.iso, db)
  if (!off) {
    const openNow = db.counters.map((c) => counterOpen(c, now)).filter((s) => s !== undefined)
    if (openNow.length) {
      const until = openNow.map((s) => s.to).sort().at(-1)!
      return { open: true, title: t("Aberto agora", "開館中"), detail: t(`Atendimento até as ${shortHour(until)}`, `窓口は${shortHour(until)}まで`) }
    }
    const next = db.counters.flatMap((c) => c.slots.map((s) => s.from)).filter((f) => toHours(f) > now.hour).sort()[0]
    if (next) return { open: false, title: t("Fechado agora", "ただいま閉館中"), detail: t(`Abre hoje às ${shortHour(next)}`, `本日${shortHour(next)}から`) }
  }
  let day = addDays(now.iso, 1)
  while (dayOff(day, db)) day = addDays(day, 1)
  const when = formatDate(day, { weekday: 'long', day: 'numeric', month: 'long' })
  return { open: false, title: off ? t(`Fechado hoje (${off.toLowerCase()})`, `本日休館（${off}）`) : t("Fechado agora", "ただいま閉館中"), detail: t(`Reabre ${when}, às 9:00`, `次の開館は${when} 9:00`) }
}
