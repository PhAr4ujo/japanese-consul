import { t } from '../lib/router'
import type { ReactNode } from 'react'
import { formatDate } from '../lib/time'
import { scrollTo } from '../lib/motion'
import { A } from './A'

type Props = { title: string; ja: string; lead: string; sections: [string, string][]; children?: ReactNode }

/** Opens every guide over its own place on the planet. */
export function PageHead({ title, ja, lead, sections, children }: Props) {
  return (
    <section className="page-head">
      <div className="page-title">
        <span className="tate" lang="ja" aria-hidden="true">{ja}</span>
        <div>
          <h1 tabIndex={-1}>{title}</h1>
          <p>{lead}</p>
          {children && <div className="page-actions">{children}</div>}
        </div>
      </div>
      <nav className="toc" aria-label={t("Nesta página", "このページの内容")}>
        {sections.map(([id, label]) => <a key={id} href={`#${id}`} onClick={(e) => { e.preventDefault(); history.replaceState(history.state, '', `#${id}`); scrollTo(`#${id}`) }}>{label}</a>)}
      </nav>
    </section>
  )
}

export function Source({ href, updated }: { href: string; updated: string }) {
  return (
    <p className="source wrap">{t('Resumo da página oficial, atualizada em ', '公式ページ（')}{formatDate(updated, { day: 'numeric', month: 'long', year: 'numeric' })}{t('. ', '更新）の要約です。')}<A href={href}>{t('Confira a versão oficial', '来館前に公式ページをご確認ください')}</A>{t(' antes de vir.', '。')}</p>
  )
}

export function Choice<T extends string>({ legend, name, options, value, onChange }: { legend: string; name: string; options: [T, string][]; value: T | null; onChange: (v: T) => void }) {
  return (
    <fieldset className="choice">
      <legend>{legend}</legend>
      <div>
        {options.map(([v, label]) => (
          <label key={v}><input type="radio" name={name} checked={value === v} onChange={() => onChange(v)} /><span>{label}</span></label>
        ))}
      </div>
    </fieldset>
  )
}

export function Links({ items }: { items: { title: string; href: string }[] }) {
  return <ul className="doc-links">{items.map((l) => <li key={l.href}><A href={l.href}>{l.title}</A></li>)}</ul>
}
