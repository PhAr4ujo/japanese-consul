import { useEffect, useRef, useState } from 'react'
import type { Db } from '../lib/data'
import { pauseScroll } from '../lib/motion'
import { t, usePlace } from '../lib/router'
import { A } from './A'
import { Search } from './Search'

const nav = () => [['/#servicos', t('Serviços', '手続き')], ['/#noticias', t('Notícias', '新着情報')], ['/bolsas', t('Bolsas', '留学')], ['/#visita', t('Visita', 'アクセス')]]

export function Header({ db, over }: { db: Db; over: boolean }) {
  const { path, lang } = usePlace()
  const dialog = useRef<HTMLDialogElement>(null)
  const [searching, setSearching] = useState(false)

  const open = () => { setSearching(true); dialog.current?.showModal(); pauseScroll(true) }
  const close = () => dialog.current?.close()
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === '/' && !/INPUT|TEXTAREA/.test((e.target as HTMLElement).tagName) && !dialog.current?.open) { e.preventDefault(); open() }
    }
    addEventListener('keydown', onKey)
    return () => removeEventListener('keydown', onKey)
  }, [])

  return (
    <>
      <a className="skip" href="#conteudo">{t("Pular para o conteúdo", "本文へ移動")}</a>
      <header className="header" data-over={over}>
        <A className="brand" href="/">
          <strong>{t("Consulado Geral do Japão em São Paulo", "在サンパウロ日本国総領事館")}</strong>
          <span>{t("Conceito de redesign não oficial", "非公式のデザイン案")}</span>
        </A>
        <nav aria-label={t("Principal", "メインメニュー")}>
          {nav().map(([href, label]) => <A key={href} href={href}>{label}</A>)}
        </nav>
        <div className="header-tools">
          <button type="button" className="icon-btn" onClick={open} aria-label={t("Buscar (tecla /)", "検索（/ キー）")}>
            <svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="10.5" cy="10.5" r="6.5" /><path d="m15.5 15.5 5 5" /></svg>
          </button>
          {lang === 'ja' ? <A className="lang" lang="pt-BR" hrefLang="pt-BR" to="pt" href={path}>Português</A> : <A className="lang" lang="ja" hrefLang="ja" to="ja" href={path}>日本語</A>}
        </div>
      </header>
      <dialog ref={dialog} className="search-dialog" aria-label={t("Buscar", "検索")} onClose={() => { setSearching(false); pauseScroll(false) }}
        onClick={(e) => e.target === e.currentTarget && close()}>
        <div>
          {searching && <Search db={db} autoFocus onDone={close} />}
          <button type="button" className="text-btn" onClick={close}>{t("Fechar busca", "検索を閉じる")}</button>
        </div>
      </dialog>
    </>
  )
}
