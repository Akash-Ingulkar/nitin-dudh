import { useMemo, useRef, useState } from 'react'
import { useParams, Link } from 'react-router-dom'
import { useQuery, useQueryClient } from '@tanstack/react-query'
import { publicInvoiceApi } from '../services/api'
import { renderInvoiceDocument, openInvoicePrintWindow } from '../utils/invoiceTemplate'
import UpiPayButtons from '../components/common/UpiPayButtons'

const STORAGE_URL = import.meta.env.VITE_STORAGE_URL || 'http://localhost:8000/storage'
const rupees = (v) => `₹${Number(v).toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`
const fmtDate = (s) => s ? new Date(s).toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' }) : ''

const stepBadge = (n, done) => (
  <span style={{ width: 26, height: 26, borderRadius: '50%', flexShrink: 0, display: 'inline-flex', alignItems: 'center', justifyContent: 'center',
    background: done ? '#16a34a' : '#ea580c', color: '#fff', fontWeight: 800, fontSize: 13 }}>
    {done ? <i className="bi bi-check-lg"></i> : n}
  </span>
)

/** Public invoice page — the link customers receive. No login needed; the token in the URL identifies the bill.
 *  The customer can pay by UPI and upload the payment screenshot right here; the admin then approves it. */
export default function InvoiceView() {
  const { token } = useParams()
  const queryClient = useQueryClient()
  const { data, isLoading, isError } = useQuery({
    queryKey: ['public-invoice', token],
    queryFn: () => publicInvoiceApi.get(token).then(r => r.data),
    retry: false,
  })

  const html = useMemo(() => data
    // pay buttons live in the steps above, so the invoice copy below doesn't repeat them
    ? renderInvoiceDocument([{ bill: { ...data, payment_upi_id: null }, deliveries: data.deliveries ?? [], productSales: data.product_sales ?? [] }], `Invoice ${data.billing_month}`)
    : '', [data])

  // grow the invoice frame to its full content height (no scroll inside a scroll on phones)
  const [frameHeight, setFrameHeight] = useState(900)
  const fitFrame = (e) => {
    const frame = e.currentTarget
    const measure = () => {
      const doc = frame.contentDocument
      if (doc?.body) setFrameHeight(Math.ceil(doc.body.getBoundingClientRect().height) + 40)   // +40: the page's top/bottom margin
    }
    measure()
    ;[...(frame.contentDocument?.images ?? [])].forEach(img => { if (!img.complete) img.addEventListener('load', measure) })
    frame.contentWindow?.addEventListener('resize', measure)
  }

  const due = Number(data?.outstanding_balance ?? 0)
  const pending = data?.pending_payment
  const canPay = due > 0 && !pending

  // ── upload form ──
  const uploadRef = useRef(null)
  const fileRef = useRef(null)
  const [tappedPay, setTappedPay] = useState(false)
  const [amount, setAmount] = useState('')
  const [utr, setUtr] = useState('')
  const [file, setFile] = useState(null)
  const [preview, setPreview] = useState(null)
  const [sending, setSending] = useState(false)
  const [error, setError] = useState(null)
  const [done, setDone] = useState(null)

  const amountValue = amount === '' ? due.toFixed(2) : amount

  const pickFile = (e) => {
    const f = e.target.files?.[0]
    if (!f) return
    setFile(f); setPreview(URL.createObjectURL(f)); setError(null)
  }

  // after a Pay button is tapped, bring the upload step into view for when they come back from the app
  const onPayTap = () => {
    setTappedPay(true)
    setTimeout(() => uploadRef.current?.scrollIntoView({ behavior: 'smooth', block: 'center' }), 600)
  }

  const submit = async () => {
    if (!file) { setError('Please attach the payment screenshot.'); return }
    if (!(Number(amountValue) > 0)) { setError('Please enter the amount you paid.'); return }
    setSending(true); setError(null)
    try {
      const fd = new FormData()
      fd.append('amount', amountValue)
      fd.append('payment_method', 'upi')
      if (utr.trim()) fd.append('utr', utr.trim())
      fd.append('screenshot', file)
      const { data: r } = await publicInvoiceApi.submitPayment(token, fd)
      setDone(r.message)
      queryClient.invalidateQueries({ queryKey: ['public-invoice', token] })
    } catch (e) {
      const errs = e.response?.data?.errors
      setError(errs ? Object.values(errs).flat()[0] : (e.response?.status === 429 ? 'Too many tries — please wait a minute and try again.' : e.response?.data?.message || 'Could not send. Please check your internet and try again.'))
    } finally {
      setSending(false)
    }
  }

  return (
    <div style={{ minHeight: '100vh', background: '#fff8f1', fontFamily: "'Segoe UI', Arial, sans-serif" }}>
      <header style={{ background: 'linear-gradient(135deg,#9a3412,#ea580c)', color: '#fff' }}>
        <div style={{ maxWidth: 900, margin: '0 auto', padding: '14px 16px', display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 12, flexWrap: 'wrap' }}>
          <div>
            <div style={{ fontWeight: 800, fontSize: 18 }}>{data?.business_name ?? 'Nitin Dugdhalay'}</div>
            <div style={{ fontSize: 12.5, opacity: .85 }}>Monthly invoice{data ? ` · ${data.billing_month}` : ''}</div>
          </div>
          {data && (
            <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
              <button type="button" className="btn btn-light btn-sm fw-semibold" onClick={() => openInvoicePrintWindow(html)}>
                <i className="bi bi-printer me-1"></i>Print / Save PDF
              </button>
              <Link to="/login" className="btn btn-outline-light btn-sm fw-semibold">
                <i className="bi bi-box-arrow-in-right me-1"></i>Log in
              </Link>
            </div>
          )}
        </div>
      </header>

      <main style={{ maxWidth: 900, margin: '0 auto', padding: '16px' }}>
        {isLoading && <div className="text-center py-5"><div className="spinner-border" style={{ color: '#ea580c' }}></div></div>}

        {isError && (
          <div className="card border-0 shadow-sm text-center p-5" style={{ borderRadius: 14 }}>
            <i className="bi bi-file-earmark-x" style={{ fontSize: 44, color: '#fdba74' }}></i>
            <h5 className="fw-bold mt-2">Invoice not found</h5>
            <p className="text-muted mb-0">This link is not valid. Please use the latest link we sent you, or log in to see your bills.</p>
          </div>
        )}

        {data && (
          <>
            {/* balance */}
            <div className="card border-0 shadow-sm mb-3" style={{ borderRadius: 14 }}>
              <div className="card-body">
                <div className="text-muted small">Hello {data.customer?.user?.name}, your balance for {data.billing_month}</div>
                <div style={{ fontSize: 28, fontWeight: 800, color: due > 0 ? '#c2410c' : '#16a34a', fontVariantNumeric: 'tabular-nums' }}>
                  {due > 0 ? rupees(due) : 'Paid in full ✓'}
                </div>
                {due > 0 && data.due_date && !pending && <div className="small text-muted">Please pay by {fmtDate(data.due_date)}</div>}
              </div>
            </div>

            {/* already submitted — waiting for approval */}
            {due > 0 && pending && (
              <div className="card border-0 shadow-sm mb-3" style={{ borderRadius: 14, borderLeft: '5px solid #16a34a' }}>
                <div className="card-body d-flex gap-3 align-items-start">
                  <i className="bi bi-hourglass-split" style={{ fontSize: 28, color: '#16a34a' }}></i>
                  <div>
                    <div className="fw-bold" style={{ color: '#15803d', fontSize: 17 }}>{done ?? 'Payment received — waiting for confirmation'}</div>
                    <div className="text-muted small mt-1">
                      We got your payment of <b>{rupees(pending.amount)}</b> on {fmtDate(pending.created_at ?? pending.payment_date)}.
                      Your bill will show as <b>Paid</b> once we check it. You don't need to do anything else.
                    </div>
                  </div>
                </div>
              </div>
            )}

            {canPay && (
              <>
                {/* step 1: pay */}
                <div className="card border-0 shadow-sm mb-3" style={{ borderRadius: 14 }}>
                  <div className="card-body">
                    <div className="d-flex align-items-center gap-2 mb-3">
                      {stepBadge(1, tappedPay)}
                      <div className="fw-bold" style={{ fontSize: 16 }}>Pay {rupees(due)} by UPI</div>
                    </div>
                    <div onClick={(e) => { if (e.target.closest('a')) onPayTap() }}>
                      <UpiPayButtons center upiId={data.payment_upi_id} name={data.payment_upi_name} amount={due}
                        note={`Bill #${data.id} ${data.billing_month ?? ''}`.trim()} />
                    </div>
                    {data.payment_qr && (
                      <div className="text-center mt-3">
                        {data.payment_upi_id && <div className="text-muted small mb-2">— or scan this QR —</div>}
                        <img src={`${STORAGE_URL}/${data.payment_qr}`} alt="UPI payment QR code"
                          style={{ width: 170, height: 170, objectFit: 'contain', borderRadius: 8, border: '1px solid #fde4cc', background: '#fff' }} />
                      </div>
                    )}
                  </div>
                </div>

                {/* step 2: upload screenshot */}
                <div ref={uploadRef} className="card border-0 shadow-sm mb-3"
                  style={{ borderRadius: 14, outline: tappedPay ? '3px solid #fdba74' : 'none', transition: 'outline .3s' }}>
                  <div className="card-body">
                    <div className="d-flex align-items-center gap-2 mb-1">
                      {stepBadge(2, false)}
                      <div className="fw-bold" style={{ fontSize: 16 }}>Paid? Send us the screenshot</div>
                    </div>
                    <div className="text-muted small mb-3">
                      {tappedPay
                        ? 'After paying in the app, come back here, take a screenshot of the success screen and attach it below.'
                        : 'After paying, attach the screenshot of the payment success screen. We will confirm it and mark your bill paid.'}
                    </div>

                    <input ref={fileRef} type="file" accept="image/*" className="d-none" onChange={pickFile} />
                    <button type="button" onClick={() => fileRef.current?.click()}
                      className="w-100 d-flex flex-column align-items-center justify-content-center mb-3"
                      style={{ minHeight: preview ? 0 : 120, padding: preview ? 8 : 16, border: '2px dashed #fdba74', borderRadius: 12, background: '#fff7ed', color: '#9a3412', cursor: 'pointer' }}>
                      {preview ? (
                        <>
                          <img src={preview} alt="Payment screenshot" style={{ maxHeight: 260, maxWidth: '100%', borderRadius: 8 }} />
                          <span className="small mt-2 fw-semibold"><i className="bi bi-arrow-repeat me-1"></i>Change screenshot</span>
                        </>
                      ) : (
                        <>
                          <i className="bi bi-image" style={{ fontSize: 34 }}></i>
                          <span className="fw-bold">Attach payment screenshot</span>
                          <span className="small text-muted">Tap to choose from gallery</span>
                        </>
                      )}
                    </button>

                    <div className="row g-2 mb-3">
                      <div className="col-6">
                        <label className="form-label small fw-semibold mb-1" htmlFor="pay-amt">Amount paid (₹)</label>
                        <input id="pay-amt" type="number" inputMode="decimal" min="1" step="0.01" className="form-control"
                          value={amountValue} onChange={e => setAmount(e.target.value)} />
                      </div>
                      <div className="col-6">
                        <label className="form-label small fw-semibold mb-1" htmlFor="pay-utr">UTR / Ref no. <span className="text-muted fw-normal">(optional)</span></label>
                        <input id="pay-utr" className="form-control" maxLength={40} placeholder="12-digit no."
                          value={utr} onChange={e => setUtr(e.target.value)} />
                      </div>
                    </div>

                    {error && <div className="alert alert-danger py-2 small">{error}</div>}

                    <button type="button" className="btn w-100 fw-bold" disabled={sending} onClick={submit}
                      style={{ background: '#16a34a', color: '#fff', borderRadius: 12, padding: '12px 0', fontSize: 16 }}>
                      {sending ? <span className="spinner-border spinner-border-sm"></span> : <><i className="bi bi-send-check me-2"></i>Send payment proof</>}
                    </button>
                  </div>
                </div>
              </>
            )}

            {/* the invoice itself (same layout as the printed invoice) */}
            <div className="card border-0 shadow-sm" style={{ borderRadius: 14, overflow: 'hidden', padding: 0 }}>
              <iframe title="Invoice" srcDoc={html} scrolling="no" onLoad={fitFrame}
                style={{ width: '100%', height: frameHeight, border: 0, background: '#fff', display: 'block' }} />
            </div>
          </>
        )}
      </main>
    </div>
  )
}
