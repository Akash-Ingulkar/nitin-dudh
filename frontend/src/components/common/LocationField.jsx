import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { parseLocation, mapsUrl, formatCoords, hasLocation } from '../../utils/location'

/**
 * Customer map location input for the add / edit customer forms (admin and employee).
 * value: { latitude, longitude, location_url }   onChange(next) receives the full new value.
 */
export default function LocationField({ value, onChange, id = 'customer-location' }) {
  const { t } = useTranslation()
  const [text, setText]       = useState('')
  const [busy, setBusy]       = useState(false)
  const [message, setMessage] = useState(null)   // { kind: 'error' | 'info', text }

  const empty = { latitude: null, longitude: null, location_url: null }

  const useCurrent = () => {
    setMessage(null)
    if (!window.isSecureContext || !navigator.geolocation) {
      setMessage({ kind: 'error', text: t('location.unavailable') })
      return
    }
    setBusy(true)
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setBusy(false)
        onChange({ ...empty, latitude: +pos.coords.latitude.toFixed(7), longitude: +pos.coords.longitude.toFixed(7) })
        setMessage({ kind: 'info', text: t('location.accuracy', { m: Math.round(pos.coords.accuracy) }) })
      },
      (err) => {
        setBusy(false)
        setMessage({ kind: 'error', text: err.code === 1 ? t('location.denied') : t('location.failed') })
      },
      { enableHighAccuracy: true, timeout: 15000, maximumAge: 0 },
    )
  }

  const applyText = (raw) => {
    setText(raw)
    if (!raw.trim()) { setMessage(null); return }
    const parsed = parseLocation(raw)
    if (!parsed) { setMessage({ kind: 'error', text: t('location.invalid') }); return }
    onChange({ ...empty, ...parsed })
    setMessage(parsed.location_url ? { kind: 'info', text: t('location.linkSaved') } : null)
  }

  const clear = () => { onChange(empty); setText(''); setMessage(null) }
  const set = hasLocation(value)
  const url = mapsUrl(value)

  return (
    <div>
      <label htmlFor={id} className="form-label fw-semibold small mb-1">
        <i className="bi bi-geo-alt-fill me-1" style={{ color: '#c2410c' }}></i>{t('location.label')}
      </label>

      <div className="d-flex flex-wrap gap-2">
        <button type="button" className="btn btn-outline-primary btn-sm d-inline-flex align-items-center gap-1" onClick={useCurrent} disabled={busy}>
          {busy
            ? <><span className="spinner-border spinner-border-sm"></span>{t('location.locating')}</>
            : <><i className="bi bi-crosshair"></i>{t('location.useCurrent')}</>}
        </button>
        <input id={id} type="text" className="form-control form-control-sm" style={{ flex: '1 1 220px', minWidth: 0 }}
          placeholder={t('location.pastePlaceholder')} value={text}
          onChange={e => applyText(e.target.value)} />
      </div>

      {set && (
        <div className="d-flex flex-wrap align-items-center gap-2 mt-2 px-2 py-1 rounded-2 small"
          style={{ background: '#f0fdf4', border: '1px solid #bbf7d0' }}>
          <i className="bi bi-check-circle-fill text-success"></i>
          <span className="fw-semibold" style={{ fontVariantNumeric: 'tabular-nums' }}>
            {value.latitude != null ? formatCoords(value) : t('location.mapLink')}
          </span>
          <a href={url} target="_blank" rel="noreferrer" className="ms-auto">
            {t('location.open')} <i className="bi bi-box-arrow-up-right"></i>
          </a>
          <button type="button" className="btn btn-link btn-sm text-danger p-0" onClick={clear}>{t('location.clear')}</button>
        </div>
      )}

      {message && (
        <div className={`small mt-1 ${message.kind === 'error' ? 'text-danger' : 'text-muted'}`}>{message.text}</div>
      )}
      {!set && !message && <div className="form-text small mt-1">{t('location.hint')}</div>}
    </div>
  )
}
