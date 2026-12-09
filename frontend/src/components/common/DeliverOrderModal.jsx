import { useEffect, useState } from 'react'
import UpiPayButtons from './UpiPayButtons'

const rupees = (v) => `₹${Number(v ?? 0).toLocaleString('en-IN', { maximumFractionDigits: 2 })}`
const storage = (p) => `${import.meta.env.VITE_STORAGE_URL || '/storage'}/${p}`

/**
 * "Deliver order" sheet for an online (home page shop) order: choose how the customer paid —
 * cash, online (UPI, pay buttons + QR shown to the customer) or, for an existing line customer,
 * add it to their monthly bill.
 *
 * props: order, pay ({ payment_upi_id, payment_upi_name, payment_qr }), busy, onSubmit(FormData), onClose
 */
export default function DeliverOrderModal({ order, pay = {}, busy, onSubmit, onClose, steps = true }) {
  const isLineCustomer = !!order.customer_id
  // steps: 'handover' (check items given) → 'payment' → 'done'. The admin skips the hand-over step.
  const [step, setStep] = useState(steps ? 'handover' : 'payment')
  const [checked, setChecked] = useState(() => new Set())
  const allChecked = (order.items ?? []).every(i => checked.has(i.id))
  const toggleItem = (id) => setChecked(s => { const n = new Set(s); n.has(id) ? n.delete(id) : n.add(id); return n })
  const [mode, setMode] = useState(isLineCustomer ? 'monthly_bill' : 'cash')
  const [amount, setAmount] = useState(String(Number(order.total)))
  const [ref, setRef] = useState('')
  const [shot, setShot] = useState(null)
  const [preview, setPreview] = useState(null)
  const [showQr, setShowQr] = useState(false)

  useEffect(() => {
    document.body.style.overflow = 'hidden'
    return () => { document.body.style.overflow = '' }
  }, [])
  useEffect(() => () => { if (preview) URL.revokeObjectURL(preview) }, [preview])

  const pickShot = (f) => {
    if (preview) URL.revokeObjectURL(preview)
    setShot(f || null)
    setPreview(f ? URL.createObjectURL(f) : null)
  }

  const submit = (e) => {
    e.preventDefault()
    const fd = new FormData()
    fd.append('payment_mode', mode)
    if (mode !== 'monthly_bill') fd.append('paid_amount', amount || '0')
    if (mode === 'online' && ref.trim()) fd.append('payment_ref', ref.trim())
    if (mode === 'online' && shot) fd.append('screenshot', shot)
    // parent returns a promise (mutateAsync); on success show the "Done" screen
    Promise.resolve(onSubmit(fd)).then(() => setStep('done')).catch(() => {})
  }

  const STEPS = steps ? [['handover', 'Hand over'], ['payment', 'Take payment'], ['done', 'Done']] : [['payment', 'Take payment'], ['done', 'Done']]
  const stepIdx = STEPS.findIndex(([k]) => k === step)

  const options = [
    ...(isLineCustomer ? [{ k: 'monthly_bill', icon: 'bi-journal-plus', title: 'Add to monthly bill', sub: 'Customer pays with this month\'s milk bill', color: '#7c3aed' }] : []),
    { k: 'cash',   icon: 'bi-cash-coin',  title: 'Cash received',       sub: 'Customer paid cash now',           color: '#15803d' },
    { k: 'online', icon: 'bi-phone',      title: 'Online / UPI payment', sub: 'Customer paid by GPay, PhonePe…',  color: '#1d4ed8' },
  ]

  return (
    <div onClick={onClose} style={{ position: 'fixed', inset: 0, background: 'rgba(15,23,42,.55)', zIndex: 2000, display: 'flex', alignItems: 'flex-end', justifyContent: 'center' }}>
      <form onClick={e => e.stopPropagation()} onSubmit={submit}
        style={{ background: '#fff', width: '100%', maxWidth: 520, minWidth: 0, boxSizing: 'border-box', overflowX: 'hidden', maxHeight: '92vh', overflowY: 'auto', borderRadius: '20px 20px 0 0', padding: '18px 18px calc(18px + env(safe-area-inset-bottom, 0px))', boxShadow: '0 -10px 40px rgba(0,0,0,.2)' }}>
        <div className="d-flex align-items-start justify-content-between mb-2">
          <div>
            <div className="fw-bold" style={{ fontSize: 17 }}>Deliver order #{order.order_no}</div>
            <div className="small text-muted">{order.customer_name} · {order.items?.length} item(s)</div>
          </div>
          <button type="button" className="btn btn-sm btn-light rounded-circle" onClick={onClose} aria-label="Close"><i className="bi bi-x-lg"></i></button>
        </div>

        {/* stepper */}
        <div className="d-flex align-items-center mb-3 mt-1">
          {STEPS.map(([k, label], i) => {
            const done = i < stepIdx || step === 'done'
            const on = i === stepIdx
            return (
              <div key={k} className="d-flex align-items-center" style={{ flex: i < STEPS.length - 1 ? 1 : '0 0 auto', minWidth: 0 }}>
                <div className="d-flex align-items-center gap-1">
                  <span style={{ width: 26, height: 26, borderRadius: '50%', display: 'grid', placeItems: 'center', fontSize: 12.5, fontWeight: 700, flexShrink: 0,
                    background: done ? '#16a34a' : on ? '#ea580c' : '#e2e8f0', color: done || on ? '#fff' : '#64748b' }}>
                    {done ? <i className="bi bi-check-lg"></i> : i + 1}
                  </span>
                  <span className={on ? '' : 'd-none d-sm-inline'} style={{ fontSize: 12, fontWeight: on ? 700 : 600, color: done ? '#16a34a' : on ? '#9a3412' : '#94a3b8', whiteSpace: 'nowrap' }}>{label}</span>
                </div>
                {i < STEPS.length - 1 && <div style={{ flex: 1, minWidth: 14, height: 2, margin: '0 8px', background: done ? '#16a34a' : '#e2e8f0', borderRadius: 2 }} />}
              </div>
            )
          })}
        </div>

        {step === 'handover' && (
          <>
            <div className="d-flex align-items-center justify-content-between mb-2">
              <div className="small fw-bold text-uppercase text-muted" style={{ letterSpacing: '.04em' }}>Give these items to the customer</div>
              {!allChecked && <button type="button" className="btn btn-sm btn-link p-0 fw-semibold text-decoration-none" style={{ color: '#ea580c' }} onClick={() => setChecked(new Set(order.items.map(i => i.id)))}>Tick all</button>}
            </div>
            <div className="d-grid gap-2 mb-3">
              {order.items?.map(i => {
                const on = checked.has(i.id)
                return (
                  <button type="button" key={i.id} onClick={() => toggleItem(i.id)} className="d-flex align-items-center gap-3 text-start"
                    style={{ border: `2px solid ${on ? '#16a34a' : '#e2e8f0'}`, background: on ? '#f0fdf4' : '#fff', borderRadius: 12, padding: '10px 12px' }}>
                    <i className={`bi ${on ? 'bi-check-square-fill' : 'bi-square'}`} style={{ fontSize: 20, color: on ? '#16a34a' : '#cbd5e1' }}></i>
                    <span className="flex-grow-1" style={{ minWidth: 0 }}><b>{i.quantity} ×</b> {i.product_name} <span className="text-muted small">({i.unit})</span></span>
                    <span className="text-nowrap small fw-semibold">{rupees(i.amount)}</span>
                  </button>
                )
              })}
            </div>
            <div className="d-flex align-items-center justify-content-between p-3 mb-3" style={{ background: '#fff7ed', borderRadius: 14, border: '1px solid #fed7aa' }}>
              <span className="fw-semibold" style={{ color: '#9a3412' }}>Order total</span>
              <span className="fw-bold" style={{ fontSize: 22, color: '#9a3412' }}>{rupees(order.total)}</span>
            </div>
            <div>
              <button type="button" disabled={!allChecked} onClick={() => setStep('payment')} className="btn btn-lg w-100 text-white fw-bold"
                style={{ background: allChecked ? 'linear-gradient(135deg,#9a3412,#f97316)' : '#cbd5e1', borderRadius: 14, border: 0 }}>
                <i className="bi bi-box-seam me-2"></i>{allChecked ? 'Handed over · Next' : 'Tick every item first'}
              </button>
            </div>
          </>
        )}

        {step === 'done' && (
          <div className="text-center py-3">
            <div style={{ width: 76, height: 76, borderRadius: '50%', background: '#dcfce7', color: '#16a34a', display: 'grid', placeItems: 'center', fontSize: 40, margin: '0 auto 10px' }}>
              <i className="bi bi-check-lg"></i>
            </div>
            <div className="fw-bold" style={{ fontSize: 20, color: '#15803d' }}>Order delivered!</div>
            <div className="text-muted mt-1 mb-3">
              {mode === 'monthly_bill'
                ? <>{rupees(order.total)} added to {order.customer_name}'s monthly bill.</>
                : <>{rupees(amount)} received by {mode === 'cash' ? 'cash' : 'online / UPI'} from {order.customer_name}.</>}
            </div>
            <button type="button" onClick={onClose} className="btn btn-lg w-100 text-white fw-bold" style={{ background: 'linear-gradient(135deg,#15803d,#22c55e)', borderRadius: 14 }}>
              <i className="bi bi-check2-all me-2"></i>Done
            </button>
          </div>
        )}

        {step === 'payment' && <>

        <div className="d-flex align-items-center justify-content-between p-3 mb-3" style={{ background: '#fff7ed', borderRadius: 14, border: '1px solid #fed7aa' }}>
          <span className="fw-semibold" style={{ color: '#9a3412' }}>Order total</span>
          <span className="fw-bold" style={{ fontSize: 22, color: '#9a3412' }}>{rupees(order.total)}</span>
        </div>

        <div className="small fw-bold text-uppercase text-muted mb-2" style={{ letterSpacing: '.04em' }}>How did the customer pay?</div>
        <div className="d-grid gap-2 mb-3">
          {options.map(o => {
            const on = mode === o.k
            return (
              <button type="button" key={o.k} onClick={() => setMode(o.k)}
                className="d-flex align-items-center gap-3 text-start"
                style={{ border: `2px solid ${on ? o.color : '#e2e8f0'}`, background: on ? `${o.color}0f` : '#fff', borderRadius: 14, padding: '11px 14px', transition: 'all .15s' }}>
                <span style={{ width: 40, height: 40, borderRadius: 12, background: on ? o.color : '#f1f5f9', color: on ? '#fff' : o.color, display: 'grid', placeItems: 'center', fontSize: 19, flexShrink: 0 }}>
                  <i className={`bi ${o.icon}`}></i>
                </span>
                <span className="flex-grow-1">
                  <span className="d-block fw-bold" style={{ color: '#1e293b' }}>{o.title}</span>
                  <span className="d-block small text-muted">{o.sub}</span>
                </span>
                <i className={`bi ${on ? 'bi-check-circle-fill' : 'bi-circle'}`} style={{ fontSize: 20, color: on ? o.color : '#cbd5e1' }}></i>
              </button>
            )
          })}
        </div>
        {!isLineCustomer && (
          <div className="small text-muted mb-3"><i className="bi bi-info-circle me-1"></i>"Add to monthly bill" is only for existing line customers. This mobile number is not a line customer.</div>
        )}

        {mode === 'monthly_bill' && (
          <div className="p-3 mb-3 small" style={{ background: '#f5f3ff', borderRadius: 12, color: '#5b21b6' }}>
            <i className="bi bi-journal-check me-1"></i>
            All {order.items?.length} item(s) worth <b>{rupees(order.total)}</b> will be added to the customer's <b>monthly milk bill</b> (as extra products, dated today). No money to collect now.
          </div>
        )}

        {mode !== 'monthly_bill' && (
          <div className="mb-3">
            <label className="form-label small fw-semibold mb-1">Amount received (₹)</label>
            <input type="number" inputMode="decimal" min="0" step="0.01" className="form-control form-control-lg" value={amount} onChange={e => setAmount(e.target.value)} required />
          </div>
        )}

        {mode === 'online' && (
          <>
            {(pay.payment_upi_id || pay.payment_qr) && (
              <div className="p-3 mb-3" style={{ background: '#eff6ff', borderRadius: 14 }}>
                <div className="small fw-semibold mb-2" style={{ color: '#1d4ed8' }}>Show this to the customer to pay</div>
                {pay.payment_upi_id && (
                  <UpiPayButtons upiId={pay.payment_upi_id} name={pay.payment_upi_name} amount={Number(order.total)} note={`Order ${order.order_no}`} center />
                )}
                {pay.payment_qr && (
                  <div className="text-center mt-2">
                    {showQr
                      ? <img src={storage(pay.payment_qr)} alt="UPI QR" style={{ width: 220, maxWidth: '100%', borderRadius: 12, background: '#fff', padding: 8 }} />
                      : <button type="button" className="btn btn-sm btn-outline-primary" onClick={() => setShowQr(true)}><i className="bi bi-qr-code me-1"></i>Show QR code to scan</button>}
                  </div>
                )}
              </div>
            )}
            <div className="mb-3">
              <label className="form-label small fw-semibold mb-1">UPI transaction / UTR no. <span className="text-muted fw-normal">(optional)</span></label>
              <input className="form-control" value={ref} onChange={e => setRef(e.target.value)} maxLength={100} placeholder="e.g. 4123 5678 9012" />
            </div>
            <div className="mb-3">
              <label className="form-label small fw-semibold mb-1">Payment screenshot <span className="text-muted fw-normal">(optional)</span></label>
              <input type="file" accept="image/*" className="form-control" onChange={e => pickShot(e.target.files?.[0])} />
              {preview && <img src={preview} alt="" className="mt-2" style={{ maxHeight: 160, borderRadius: 10, border: '1px solid #e2e8f0' }} />}
            </div>
          </>
        )}

        <button type="submit" disabled={busy} className="btn btn-lg w-100 text-white fw-bold" style={{ background: 'linear-gradient(135deg,#15803d,#22c55e)', borderRadius: 14 }}>
          {busy ? <span className="spinner-border spinner-border-sm me-2"></span> : <i className="bi bi-check2-circle me-2"></i>}
          {mode === 'monthly_bill' ? 'Add to bill · complete delivery' : `${rupees(amount)} received · complete delivery`}
        </button>
        {steps && <button type="button" className="btn btn-link w-100 mt-1 text-muted text-decoration-none" onClick={() => setStep('handover')}><i className="bi bi-arrow-left me-1"></i>Back</button>}
        </>}
      </form>
    </div>
  )
}
