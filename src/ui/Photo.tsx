import { useState } from 'react'

/** Photos load from the official site; a wave pattern stands in if one is missing. */
export function Photo({ src, ratio, alt = '' }: { src: string; ratio?: number; alt?: string }) {
  const [failed, setFailed] = useState(false)
  return (
    <span className="photo" style={{ aspectRatio: ratio }} data-failed={failed}>
      {!failed && <img src={src} alt={alt} loading="lazy" decoding="async" referrerPolicy="no-referrer" onError={() => setFailed(true)} />}
    </span>
  )
}
