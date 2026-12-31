import { t } from './router'
import { allNews, storyHref, type Db } from './data'

export type Hit = { title: string; group: string; href: string; hay: string }
/** Ignores accents and case, full or half width, and katakana or hiragana. */
const plain = (s: string) =>
  s.normalize('NFKD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[\u30a1-\u30f6]/g, (c) => String.fromCharCode(c.charCodeAt(0) - 0x60))
const cjk = /[\u3040-\u30ff\u3400-\u9fff]/

export function buildIndex(db: Db): Hit[] {
  const seen = new Set<string>()
  const hit = (title: string, group: string, href: string, extra = '') => ({ title, group, href, hay: plain(`${title} ${group} ${extra}`) })
  return [
    ...db.services.map((s) => hit(s.guide.label, s.title, s.guide.href, s.keywords)),
    ...db.records.events.map((e) => hit(`${e.name} (${e.todoke})`, t("Registros de família", "戸籍・届出"), `/registros#${e.id}`, t("certidão registro koseki prazo", "こせき とどけ 期限"))),
    ...db.services.flatMap((s) => s.links.map((l) => hit(l.title, s.title, l.href, s.keywords))),
    ...db.scholarships.map((s) => hit(t(`Bolsa: ${s.title}`, `留学：${s.title}`), t("Bolsas de estudo", "国費留学"), s.href, s.detail)),
    hit(t("Agendar atendimento", "来館予約"), t("Visita ao consulado", "総領事館のご案内"), db.office.bookingHref, t("horario marcar hora agendamento", "よやく 窓口")),
    hit(t("Endereço e horários", "所在地・開館時間"), t("Visita ao consulado", "総領事館のご案内"), '/#visita', t("mapa telefone contato email metro paulista feriado", "地図 電話 メール 地下鉄 休館日 じゅうしょ アクセス")),
    ...db.sites.flatMap((g) => g.items.map((s) => hit(s.title, t("Sites recomendados", "おすすめのサイト"), s.href, `${s.kanji} ${s.detail}`))),
    ...allNews(db).map((n) => hit(n.title, t("Notícias", "新着情報"), storyHref(n), n.slug ? `${n.place ?? ''} ${n.lead}` : '')),
  ].filter((h) => !seen.has(h.title) && seen.add(h.title))
}

export function find(index: Hit[], query: string, max = 6) {
  const words = plain(query).split(/\s+/).filter(Boolean)
  if (!words.length) return []
  return index
    .map((h) => {
      const title = plain(h.title)
      let score = 0
      for (const w of words) {
        if (title.startsWith(w)) score += 5
        else if (title.includes(` ${w}`)) score += 4
        else if (h.hay.includes(` ${w}`) || h.hay.startsWith(w)) score += 2
        else if (cjk.test(w) && title.includes(w)) score += 4
        else if ((w.length > 3 || cjk.test(w)) && h.hay.includes(w)) score += 1
        else return { h, score: 0 }
      }
      return { h, score }
    })
    .filter((x) => x.score > 0)
    .sort((a, b) => b.score - a.score)
    .slice(0, max)
    .map((x) => x.h)
}
