import { useTranslation } from 'react-i18next'
import { directionsUrl, hasLocation } from '../../utils/location'

/** "Navigate" link that opens Google Maps directions to the customer's saved location. Renders nothing if none is saved. */
export default function NavigateButton({ customer, compact = false, style }) {
  const { t } = useTranslation()
  if (!hasLocation(customer)) return null
  return (
    <a href={directionsUrl(customer)} target="_blank" rel="noreferrer"
      title={t('location.navigate')}
      onClick={e => e.stopPropagation()}
      className="d-inline-flex align-items-center gap-1 text-decoration-none"
      style={{
        background: '#16a34a', color: '#fff', borderRadius: 999, fontWeight: 700, whiteSpace: 'nowrap',
        padding: compact ? '3px 9px' : '6px 14px', fontSize: compact ? 11.5 : 13, ...style,
      }}>
      <i className="bi bi-sign-turn-right-fill"></i>{t('location.navigate')}
    </a>
  )
}
