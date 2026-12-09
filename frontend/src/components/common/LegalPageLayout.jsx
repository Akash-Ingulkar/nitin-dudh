import { useNavigate } from 'react-router-dom'
import { useQuery } from '@tanstack/react-query'
import { legalApi } from '../../services/api'
import { LEGAL_DEFAULTS } from '../../data/legalDefaults'

export default function LegalPageLayout({ field, title }) {
  const navigate = useNavigate()

  const { data, isLoading } = useQuery({
    queryKey: ['legal-content'],
    queryFn: () => legalApi.get().then(r => r.data),
  })

  const content = (data && data[field]) || LEGAL_DEFAULTS[field]

  return (
    <div style={{ minHeight: '100vh', background: '#f8fafc' }}>
      <header style={{ background: '#2a1205', padding: '18px 20px' }}>
        <div style={{ maxWidth: 860, margin: '0 auto' }} className="d-flex align-items-center gap-2">
          <div style={{
            width: 34, height: 34, borderRadius: 10, flexShrink: 0,
            background: 'linear-gradient(135deg, #f97316, #c2410c)',
            display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 16,
          }}>🥛</div>
          <span style={{ color: '#fff', fontWeight: 800, fontSize: 16 }}>Nitin Dugdhalay</span>
        </div>
      </header>

      <div style={{ maxWidth: 860, margin: '0 auto', padding: '40px 20px 80px' }}>
        <button onClick={() => navigate('/')} className="btn btn-sm btn-outline-secondary mb-4">
          <i className="bi bi-arrow-left me-1"></i> Back to Home
        </button>

        <h2 className="fw-bold mb-4">{title}</h2>

        {isLoading ? (
          <div className="text-center py-5"><span className="spinner-border text-primary"></span></div>
        ) : (
          <div className="card border-0 shadow-sm" style={{ borderRadius: 16 }}>
            <div className="card-body p-4 p-md-5">
              <div style={{ whiteSpace: 'pre-wrap', lineHeight: 1.8, fontSize: 15, color: '#334155' }}>
                {content}
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  )
}
