import { useState, useEffect } from 'react'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { toast } from 'react-toastify'
import { legalApi } from '../../services/api'
import { LEGAL_DEFAULTS } from '../../data/legalDefaults'

export default function LegalContent() {
  const queryClient = useQueryClient()

  const { data, isLoading } = useQuery({
    queryKey: ['legal-content-admin'],
    queryFn: () => legalApi.get().then(r => r.data),
  })

  const [form, setForm] = useState(null)

  useEffect(() => {
    if (data !== undefined) {
      setForm({
        terms: data.terms ?? LEGAL_DEFAULTS.terms,
        privacy: data.privacy ?? LEGAL_DEFAULTS.privacy,
      })
    }
  }, [data])

  const saveMutation = useMutation({
    mutationFn: () => legalApi.update(form),
    onSuccess: () => {
      toast.success('Legal page content saved')
      queryClient.invalidateQueries(['legal-content'])
      queryClient.invalidateQueries(['legal-content-admin'])
    },
    onError: (e) => toast.error(e.response?.data?.message || 'Failed to save'),
  })

  if (isLoading || !form) {
    return <div className="text-center py-5"><span className="spinner-border text-primary"></span></div>
  }

  return (
    <div>
      <div className="d-flex flex-wrap justify-content-between align-items-center mb-4 gap-2">
        <div>
          <h4 className="fw-bold mb-1">Terms & Privacy Content</h4>
          <p className="text-muted mb-0 small">Edit the public Terms &amp; Conditions and Privacy Policy pages.</p>
        </div>
        <div className="d-flex gap-2">
          <a href="/terms" target="_blank" rel="noreferrer" className="btn btn-outline-secondary">
            <i className="bi bi-eye me-1"></i> Preview Terms
          </a>
          <a href="/privacy" target="_blank" rel="noreferrer" className="btn btn-outline-secondary">
            <i className="bi bi-eye me-1"></i> Preview Privacy
          </a>
          <button className="btn btn-primary" onClick={() => saveMutation.mutate()} disabled={saveMutation.isPending}>
            {saveMutation.isPending
              ? <><span className="spinner-border spinner-border-sm me-2"></span>Saving…</>
              : <><i className="bi bi-floppy2 me-2"></i>Save Changes</>}
          </button>
        </div>
      </div>

      <div className="card border-0 shadow-sm mb-4" style={{ borderRadius: 16 }}>
        <div className="card-header bg-white border-bottom py-3">
          <h6 className="mb-0 fw-bold"><i className="bi bi-file-earmark-text-fill me-2 text-primary"></i>Terms & Conditions</h6>
        </div>
        <div className="card-body p-4">
          <textarea className="form-control" rows={16} value={form.terms}
            onChange={e => setForm(f => ({ ...f, terms: e.target.value }))} />
        </div>
      </div>

      <div className="card border-0 shadow-sm mb-4" style={{ borderRadius: 16 }}>
        <div className="card-header bg-white border-bottom py-3">
          <h6 className="mb-0 fw-bold"><i className="bi bi-shield-lock-fill me-2 text-primary"></i>Privacy Policy</h6>
        </div>
        <div className="card-body p-4">
          <textarea className="form-control" rows={16} value={form.privacy}
            onChange={e => setForm(f => ({ ...f, privacy: e.target.value }))} />
        </div>
      </div>

      <div className="d-flex justify-content-end mb-4">
        <button className="btn btn-primary" onClick={() => saveMutation.mutate()} disabled={saveMutation.isPending}>
          {saveMutation.isPending
            ? <><span className="spinner-border spinner-border-sm me-2"></span>Saving…</>
            : <><i className="bi bi-floppy2 me-2"></i>Save Changes</>}
        </button>
      </div>
    </div>
  )
}
