import type { AnchorHTMLAttributes } from 'react'
import { localize, navigate, type Lang } from '../lib/router'

type Props = AnchorHTMLAttributes<HTMLAnchorElement> & { href: string; to?: Lang }

/** Internal links walk through the noren; everything else opens in a new tab. `to` switches language. */
export function A({ href, to, ...rest }: Props) {
  if (/^(mailto|tel):/.test(href)) return <a href={href} {...rest} />
  if (!href.startsWith('/')) return <a href={href} target="_blank" rel="noopener" {...rest} />
  const url = localize(href, to)
  return (
    <a href={url} {...rest} onClick={(e) => {
      if (e.metaKey || e.ctrlKey || e.shiftKey || e.button) return
      e.preventDefault()
      navigate(url)
    }} />
  )
}
