import { useTranslation } from 'react-i18next'
import { setLanguage } from '../../i18n'

/** Compact EN / मराठी toggle. Persists to localStorage and applies instantly. */
export default function LanguageSwitcher({ dark }) {
  const { i18n } = useTranslation()

  const toggle = (lang) => setLanguage(lang)

  return (
    <div
      className="d-flex align-items-center"
      style={{
        background: dark ? 'rgba(255,255,255,0.06)' : '#f1f5f9',
        border: `1px solid ${dark ? 'rgba(255,255,255,0.1)' : '#e2e8f0'}`,
        borderRadius: 8, padding: 2, gap: 2,
      }}
    >
      {[{ code: 'en', label: 'EN' }, { code: 'mr', label: 'मराठी' }].map(l => (
        <button
          key={l.code}
          type="button"
          onClick={() => toggle(l.code)}
          style={{
            border: 'none', borderRadius: 6, padding: '4px 10px',
            fontSize: 12, fontWeight: 700, cursor: 'pointer',
            background: i18n.language === l.code
              ? (dark ? 'rgba(255,255,255,0.18)' : '#fff')
              : 'transparent',
            color: i18n.language === l.code
              ? (dark ? '#fff' : '#1e293b')
              : (dark ? 'rgba(255,255,255,0.5)' : '#64748b'),
            boxShadow: i18n.language === l.code && !dark ? '0 1px 2px rgba(0,0,0,0.08)' : 'none',
            transition: 'all 0.15s',
          }}
        >
          {l.label}
        </button>
      ))}
    </div>
  )
}
