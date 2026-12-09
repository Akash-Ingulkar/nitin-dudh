import { useEffect } from 'react'
import { useBranding, brandAsset } from '../../hooks/useBranding'

/**
 * The business logo uploaded by the admin, or the default milk-glass badge when none is set.
 * size = box size in px; style overrides the default badge look (background, shadow…).
 */
export default function BrandLogo({ size = 38, radius = 12, style, fallback = '🥛' }) {
  const { logo } = useBranding()
  const src = brandAsset(logo)
  const box = { width: size, height: size, borderRadius: radius, flexShrink: 0, display: 'flex', alignItems: 'center', justifyContent: 'center' }

  if (src) {
    return (
      <div style={{ ...box, background: '#fff', overflow: 'hidden', boxShadow: '0 4px 12px rgba(0,0,0,0.15)', ...style, ...{ background: '#fff' } }}>
        <img src={src} alt="Logo" style={{ width: '100%', height: '100%', objectFit: 'contain' }} />
      </div>
    )
  }
  return (
    <div style={{ ...box, fontSize: size * 0.47, background: 'linear-gradient(135deg, #f97316, #c2410c)', boxShadow: '0 4px 12px rgba(249,115,22,0.4)', ...style }}>
      {fallback}
    </div>
  )
}

/** Keeps the browser-tab icon in sync with the favicon uploaded by the admin */
export function FaviconSync() {
  const { favicon } = useBranding()
  useEffect(() => {
    if (!favicon) return
    let link = document.querySelector('link[rel="icon"]')
    if (!link) { link = document.createElement('link'); link.rel = 'icon'; document.head.appendChild(link) }
    link.removeAttribute('type')
    link.href = `${brandAsset(favicon)}?v=${encodeURIComponent(favicon)}`
  }, [favicon])
  return null
}
