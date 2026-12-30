import { useId, useMemo, useState, type KeyboardEvent } from 'react'
import type { Db } from '../lib/data'
import { buildIndex, find, type Hit } from '../lib/search'
import { localize, navigate, t } from '../lib/router'

const suggestions = () => t(['Visto', 'Passaporte', 'Certidão', 'Bolsa'], ['旅券', '在留届', '出生届', '予約'])

export function Search({ db, autoFocus, onDone }: { db: Db; autoFocus?: boolean; onDone?: () => void }) {
  const id = useId()
  const index = useMemo(() => buildIndex(db), [db])
  const [q, setQ] = useState('')
  const [active, setActive] = useState(0)
  const [open, setOpen] = useState(false)
  const hits = useMemo(() => find(index, q), [index, q])
  const show = open && q.trim().length > 0

  const go = (h: Hit) => {
    setOpen(false)
    onDone?.()
    if (h.href.startsWith('/')) navigate(localize(h.href))
    else window.open(h.href, '_blank', 'noopener')
  }
  const onKey = (e: KeyboardEvent) => {
    if (e.nativeEvent.isComposing) return // Enter is still choosing kanji
    if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
      e.preventDefault()
      setOpen(true)
      if (hits.length) setActive((active + (e.key === 'ArrowDown' ? 1 : -1) + hits.length) % hits.length)
    } else if (e.key === 'Enter' && show && hits[active]) { e.preventDefault(); go(hits[active]) }
    else if (e.key === 'Escape' && show) { e.preventDefault(); e.stopPropagation(); setOpen(false) }
  }

  return (
    <div className="search" onBlur={(e) => !e.currentTarget.contains(e.relatedTarget) && setOpen(false)}>
      <label htmlFor={id}>{t("O que você precisa resolver?", "ご用件は何ですか")}</label>
      <div className="search-field">
        <svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="10.5" cy="10.5" r="6.5" /><path d="m15.5 15.5 5 5" /></svg>
        <input
          id={id} type="search" autoComplete="off" autoFocus={autoFocus} placeholder={t("Visto, passaporte, bolsa, certidão", "旅券、戸籍、在留届、予約など")} value={q}
          role="combobox" aria-expanded={show} aria-controls={`${id}-list`} aria-autocomplete="list"
          aria-activedescendant={show && hits[active] ? `${id}-${active}` : undefined}
          onChange={(e) => { setQ(e.target.value); setActive(0); setOpen(true) }} onFocus={() => setOpen(true)} onKeyDown={onKey}
        />
      </div>
      {show ? (
        <div className="search-results">
          <ul id={`${id}-list`} role="listbox" aria-label={t("Resultados", "検索結果")}>
            {hits.map((h, i) => (
              <li key={h.title} id={`${id}-${i}`} role="option" aria-selected={i === active}
                onPointerMove={() => setActive(i)} onPointerDown={(e) => e.preventDefault()} onClick={() => go(h)}>
                <span>{h.title}</span><small>{h.group}</small>
              </li>
            ))}
          </ul>
          {!hits.length && <p>{t(`Nada encontrado para “${q}”. Tente “visto” ou “certidão”, ou ligue para ${db.office.phone}.`, `「${q}」に一致する項目がありません。「旅券」「戸籍」などでお試しいただくか、${db.office.phone} へお電話ください。`)}</p>}
        </div>
      ) : (
        <div className="search-hints">
          {suggestions().map((s) => (
            <button key={s} type="button" onClick={() => { setQ(s); setActive(0); setOpen(true); document.getElementById(id)?.focus() }}>{s}</button>
          ))}
        </div>
      )}
      <p className="sr-only" role="status">{show ? t(`${hits.length} resultados`, `${hits.length}件`) : ''}</p>
    </div>
  )
}
