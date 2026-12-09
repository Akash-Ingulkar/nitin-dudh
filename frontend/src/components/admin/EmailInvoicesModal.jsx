import { useState } from 'react'
import { useQuery } from '@tanstack/react-query'
import { Link } from 'react-router-dom'
import { format } from 'date-fns'
import { toast } from 'react-toastify'
import { billingApi } from '../../services/api'

const accent = '#c2410c'

/** Admin: email every customer their bill for a month, with a link to view the invoice online. */
export default function EmailInvoicesModal({ defaultMonth, onClose }) {
  const [month, setMonth] = useState(defaultMonth || format(new Date(), 'yyyy-MM'))
  const [onlyUnpaid, setOnlyUnpaid] = useState(true)
  const [sending, setSending] = useState(false)
  const [result, setResult] = useState(null)

  const { data, isLoading } = useQuery({
    queryKey: ['bills-email-preview', month],
    queryFn: () => billingApi.list({ month, per_page: 500 }).then(r => r.data),
    enabled: !!month,
  })
  const bills = (data?.data ?? []).filter(b => b.status !== 'draft' && (!onlyUnpaid || Number(b.outstanding_balance) > 0))
  const withEmail = bills.filter(b => b.customer?.user?.email)
  const withoutEmail = bills.filter(b => !b.customer?.user?.email)

  const send = async () => {
    setSending(true)
    try {
      const res = await billingApi.emailInvoices({ month, only_unpaid: onlyUnpaid })
      setResult(res.data)
      if (res.data.mode === 'smtp') toast.success(`${res.data.sent} invoice email${res.data.sent === 1 ? '' : 's'} sent`)
    } catch (e) {
      toast.error(e.response?.data?.message || 'Could not send the emails')
    } finally { setSending(false) }
  }

  return (
    <div className="modal show d-block" style={{ background: 'rgba(0,0,0,0.5)', zIndex: 1055 }} tabIndex="-1">
      <div className="modal-dialog modal-dialog-centered" style={{ maxWidth: 540 }}>
        <div className="modal-content border-0 shadow-lg" style={{ borderRadius: 14 }}>
          <div className="modal-header border-0 text-white p-4" style={{ background: `linear-gradient(135deg, #9a3412, #ea580c)`, borderRadius: '14px 14px 0 0' }}>
            <div>
              <h5 className="modal-title mb-0 fw-bold"><i className="bi bi-envelope-paper-fill me-2"></i>Email invoices to customers</h5>
              <small className="opacity-75">Each customer gets their bill amount and a link to view the full invoice.</small>
            </div>
            <button className="btn-close btn-close-white ms-auto" onClick={onClose} disabled={sending}></button>
          </div>

          {!result ? (
            <>
              <div className="modal-body p-4">
                <div className="row g-3 align-items-end">
                  <div className="col-6">
                    <label className="form-label fw-semibold small mb-1" htmlFor="ei-month">Bill month</label>
                    <input id="ei-month" type="month" className="form-control" value={month} max={format(new Date(), 'yyyy-MM')} onChange={e => setMonth(e.target.value)} />
                  </div>
                  <div className="col-6">
                    <div className="form-check form-switch mb-2">
                      <input id="ei-unpaid" className="form-check-input" type="checkbox" checked={onlyUnpaid} onChange={e => setOnlyUnpaid(e.target.checked)} />
                      <label className="form-check-label small fw-semibold" htmlFor="ei-unpaid">Only bills with a balance due</label>
                    </div>
                  </div>
                </div>

                <div className="mt-3 rounded-3 p-3" style={{ background: '#fff7ed', border: '1px solid #fed7aa' }}>
                  {isLoading ? (
                    <div className="small text-muted"><span className="spinner-border spinner-border-sm me-2"></span>Checking bills…</div>
                  ) : bills.length === 0 ? (
                    <div className="small text-muted">No bills for {month}{onlyUnpaid ? ' with a balance due' : ''}. Generate the month's bills first.</div>
                  ) : (
                    <>
                      <div className="fw-semibold"><b style={{ color: accent, fontSize: 18 }}>{withEmail.length}</b> customer{withEmail.length === 1 ? '' : 's'} will get an email</div>
                      {withoutEmail.length > 0 && (
                        <div className="small text-muted mt-1">
                          {withoutEmail.length} without an email address will be skipped: {withoutEmail.map(b => b.customer?.user?.name).join(', ')}
                        </div>
                      )}
                    </>
                  )}
                </div>
              </div>
              <div className="modal-footer bg-light border-top px-4 py-3">
                <button type="button" className="btn btn-outline-secondary px-4" onClick={onClose} disabled={sending}>Cancel</button>
                <button type="button" className="btn text-white px-4" style={{ background: `linear-gradient(135deg, ${accent}, #f97316)` }}
                  disabled={sending || withEmail.length === 0} onClick={send}>
                  {sending ? <><span className="spinner-border spinner-border-sm me-2"></span>Sending…</> : <><i className="bi bi-send-fill me-2"></i>Send {withEmail.length || ''} email{withEmail.length === 1 ? '' : 's'}</>}
                </button>
              </div>
            </>
          ) : (
            <>
              <div className="modal-body p-4">
                {result.mode !== 'smtp' ? (
                  <div className="alert alert-warning small mb-3">
                    <div className="fw-bold mb-1"><i className="bi bi-exclamation-triangle-fill me-1"></i>Test mode: emails were not delivered</div>
                    No email account is set up yet, so the {result.sent} email{result.sent === 1 ? ' was' : 's were'} saved to
                    <code className="mx-1">laravel-base/storage/logs/mail.log</code> instead. The invoice links work.
                    To send real email, add your email account under <Link to="/admin/settings" onClick={onClose}>Settings → Email</Link>.
                  </div>
                ) : (
                  <div className="alert alert-success small mb-3"><i className="bi bi-check-circle-fill me-1"></i>{result.sent} email{result.sent === 1 ? '' : 's'} sent.</div>
                )}
                <ul className="list-unstyled small mb-0 d-grid gap-1">
                  <li><b>{result.sent}</b> of {result.total} bills emailed</li>
                  {result.no_email?.length > 0 && <li className="text-muted">Skipped (no email address): {result.no_email.join(', ')}</li>}
                  {result.failed?.length > 0 && (
                    <li className="text-danger">
                      Failed: {result.failed.map(f => `${f.name} (${f.error})`).join('; ')}
                    </li>
                  )}
                </ul>
              </div>
              <div className="modal-footer bg-light border-top px-4 py-3">
                <button type="button" className="btn btn-primary px-4" onClick={onClose}>Done</button>
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  )
}
