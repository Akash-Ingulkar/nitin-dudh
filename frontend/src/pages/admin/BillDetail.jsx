import { useState } from 'react'
import { useParams, useNavigate } from 'react-router-dom'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { useTranslation } from 'react-i18next'
import { billingApi, paymentApi } from '../../services/api'
import { groupProductSales } from '../../utils/productSales'
import UpiPayButtons from '../../components/common/UpiPayButtons'
import { invoiceUrl, invoiceMessage, whatsappUrl, waNumber } from '../../utils/whatsapp'
import { toast } from 'react-toastify'

/* ── Status config ───────────────────────────────────────── */
const STATUS_META = {
  draft:          { labelKey: 'billing.status.draft',     cls: 'bg-secondary', icon: 'bi-file-earmark'       },
  generated:      { labelKey: 'billing.status.generated', cls: 'bg-primary',   icon: 'bi-file-earmark-check' },
  sent:           { labelKey: 'billing.status.sent',      cls: 'bg-info',      icon: 'bi-send-check'         },
  partially_paid: { labelKey: 'billDetail.status.partiallyPaid', cls: 'bg-warning text-dark', icon: 'bi-clock-history' },
  paid:           { labelKey: 'billing.status.paid',      cls: 'bg-success',   icon: 'bi-check-circle-fill'  },
}

export default function BillDetail() {
  const { t } = useTranslation()
  const { id } = useParams()
  const navigate = useNavigate()
  const queryClient = useQueryClient()
  const [cashAmount, setCashAmount] = useState('')
  const [cashNote, setCashNote]     = useState('')
  const [showQr, setShowQr]         = useState(false)
  const [qrData, setQrData]         = useState(null)
  const [adjType, setAdjType]       = useState('charge') // 'charge' (+) or 'discount' (-)
  const [adjAmount, setAdjAmount]   = useState('')
  const [adjNote, setAdjNote]       = useState('')
  const [emailing, setEmailing] = useState(false)

  const { data, isLoading } = useQuery({
    queryKey: ['bill', id],
    queryFn: () => billingApi.get(id).then(r => r.data),
  })

  const recalcMutation = useMutation({
    mutationFn: () => billingApi.recalculate(id),
    onSuccess: (res) => {
      toast.success(t('billDetail.toast.billRecalculated'))
      queryClient.setQueryData(['bill', id], res.data)
    },
    onError: (err) => toast.error(err.response?.data?.message || t('billDetail.toast.recalculateFailed')),
  })

  const cashMutation = useMutation({
    mutationFn: (d) => paymentApi.recordCash(d),
    onSuccess: () => {
      toast.success(t('billDetail.toast.cashRecorded'))
      setCashAmount(''); setCashNote('')
      queryClient.invalidateQueries(['bill', id])
    },
    onError: (err) => toast.error(err.response?.data?.message || t('billDetail.toast.failed')),
  })

  const adjustMutation = useMutation({
    mutationFn: (d) => billingApi.adjust(id, d),
    onSuccess: () => {
      toast.success(t('billDetail.toast.adjustmentSaved'))
      setAdjType('charge'); setAdjAmount(''); setAdjNote('')
      queryClient.invalidateQueries(['bill', id])
    },
    onError: () => toast.error(t('billDetail.toast.adjustmentFailed')),
  })

  const loadQr = async () => {
    try {
      const res = await paymentApi.getUpiQr(id)
      setQrData(res.data)
      setShowQr(true)
    } catch {
      toast.error(t('billDetail.toast.qrLoadFailed'))
    }
  }

  if (isLoading) return (
    <div className="text-center py-5">
      <div className="spinner-border text-primary" role="status"></div>
    </div>
  )

  const bill       = data?.bill ?? data ?? {}
  const emailInvoice = async () => {
    if (!bill.customer?.user?.email) { toast.warning('This customer has no email address. Add one in Customers → Edit.'); return }
    setEmailing(true)
    try {
      const res = await billingApi.emailInvoice(bill.id)
      if (res.data.mode === 'smtp') toast.success(`Invoice emailed to ${bill.customer.user.email}`)
      else toast.info('Test mode: no email account is set up, so the email was saved to storage/logs/mail.log instead of being sent.')
    } catch (e) { toast.error(e.response?.data?.message || 'Could not email the invoice') }
    finally { setEmailing(false) }
  }
  const copyLink = async () => {
    try {
      const { data: r } = await billingApi.invoiceLink(bill.id)
      const link = invoiceUrl(r.token)
      try { await navigator.clipboard.writeText(link); toast.success('Invoice link copied') }
      catch { window.prompt('Copy this invoice link:', link) }
    } catch (e) { toast.error(e.response?.data?.message || 'Could not get the link') }
  }
  // open WhatsApp with the customer's number and the invoice message typed in
  const sendWhatsApp = async () => {
    const win = window.open('', '_blank')   // open now, so the browser doesn't block it as a pop-up
    try {
      const { data: r } = await billingApi.invoiceLink(bill.id)
      const url = whatsappUrl(bill.customer?.user?.phone, invoiceMessage(bill, invoiceUrl(r.token)))
      if (!waNumber(bill.customer?.user?.phone)) toast.info('No valid phone number for this customer — choose the contact in WhatsApp')
      if (win) win.location.href = url; else window.location.href = url
    } catch (e) {
      win?.close()
      toast.error(e.response?.data?.message || 'Could not get the link')
    }
  }

  const deliveries = data?.deliveries ?? []
  const payments   = bill.payments ?? []
  const customer   = bill.customer?.user ?? {}
  const status     = STATUS_META[bill.status] ?? STATUS_META.draft
  const outstanding = Number(bill.outstanding_balance ?? 0)
  const isPaid     = bill.status === 'paid'
  const initials   = customer.name?.charAt(0)?.toUpperCase() ?? '?'

  return (
    <>
      <style>{`
        @media (max-width: 767.98px) {
          .row.g-3 > [class*="col-"] { align-self: flex-start; }
          .bd-stat-card { padding: 10px !important; gap: 8px !important; }
          .bd-stat-icon { width: 36px !important; height: 36px !important; }
          .bd-stat-icon i { font-size: 14px !important; }
          .bd-stat-value { font-size: 16px !important; white-space: nowrap; }
          .bd-stat-label { font-size: 11px !important; }
          .bd-line-item { flex-wrap: wrap; gap: 4px; }
          .bd-line-item > span:last-child { width: 100%; text-align: right; }
        }
      `}</style>
      {/* ── Page Header ─────────────────────────── */}
      <div className="d-flex align-items-center gap-3 mb-4 flex-wrap">
        <button className="btn btn-outline-secondary btn-sm" onClick={() => navigate(-1)}>
          <i className="bi bi-arrow-left me-1"></i>{t('common.back')}
        </button>
        <div className="flex-grow-1">
          <div className="d-flex align-items-center gap-2 flex-wrap">
            <h4 className="mb-0 fw-bold">{t('billDetail.billNumber', { id: bill.id })}</h4>
            <span className={`badge ${status.cls} d-inline-flex align-items-center gap-1 px-3 py-2`}>
              <i className={`bi ${status.icon}`} style={{ fontSize: 12 }}></i>
              {t(status.labelKey)}
            </span>
          </div>
          <nav aria-label="breadcrumb" className="mt-1">
            <ol className="breadcrumb mb-0">
              <li className="breadcrumb-item"><a href="/admin/dashboard"><i className="bi bi-house-door"></i></a></li>
              <li className="breadcrumb-item"><a href="/admin/billing">{t('nav.billing')}</a></li>
              <li className="breadcrumb-item active">{t('billDetail.billNumber', { id: bill.id })}</li>
            </ol>
          </nav>
        </div>
        <div className="d-flex flex-wrap gap-2">
        <button className="btn btn-sm btn-outline-primary px-3" onClick={emailInvoice} disabled={emailing}
          title={bill.customer?.user?.email ? `Email the invoice link to ${bill.customer.user.email}` : 'This customer has no email address'}>
          {emailing ? <span className="spinner-border spinner-border-sm me-1"></span> : <i className="bi bi-envelope me-1"></i>}Email invoice
        </button>
        <button className="btn btn-sm px-3 text-white" style={{ background: '#25d366' }} onClick={sendWhatsApp}
          title="Open WhatsApp with this customer's number and the invoice link message">
          <i className="bi bi-whatsapp me-1"></i>Send on WhatsApp
        </button>
        <button className="btn btn-sm btn-outline-secondary px-3" onClick={copyLink} title="Copy a link the customer can open without logging in (e.g. for WhatsApp)">
          <i className="bi bi-link-45deg me-1"></i>Copy invoice link
        </button>
        <button className="btn btn-warning btn-sm px-3"
          onClick={() => recalcMutation.mutate()}
          disabled={recalcMutation.isPending}
          title={t('billDetail.recalcTooltip')}>
          {recalcMutation.isPending
            ? <><span className="spinner-border spinner-border-sm me-1"></span>{t('billDetail.recalculating')}</>
            : <><i className="bi bi-arrow-repeat me-1"></i>{t('billDetail.recalculateBill')}</>}
        </button>
        </div>
      </div>

      {/* ── Zero-data warning ───────────────────── */}
      {Number(bill.total_liters) === 0 && Number(bill.products_amount ?? 0) === 0 && (
        <div className="alert alert-warning d-flex align-items-start gap-3 mb-4 py-3">
          <i className="bi bi-exclamation-triangle-fill fs-4 flex-shrink-0 mt-1" style={{ color: '#d97706' }}></i>
          <div>
            <div className="fw-bold mb-1">{t('billDetail.zeroDataTitle')}</div>
            <div className="small text-muted">
              {t('billDetail.zeroDataBodyPre')} <strong>{t('billDetail.recalculateBill')}</strong> {t('billDetail.zeroDataBodyPost')}
            </div>
          </div>
        </div>
      )}

      {/* ── Customer + Bill Summary ──────────────── */}
      <div className="row g-4 mb-4">

        {/* Customer card */}
        <div className="col-12 col-md-4">
          <div className="card border-0 shadow-sm h-100"
            style={{ borderRadius: 16, overflow: 'hidden' }}>
            <div className="p-4 text-white text-center"
              style={{ background: isPaid
                ? 'linear-gradient(135deg,#198754,#20c997)'
                : 'linear-gradient(135deg,#9a3412,#f97316)' }}>
              <div className="rounded-circle mx-auto d-flex align-items-center justify-content-center fw-bold mb-2"
                style={{ width: 64, height: 64, background: 'rgba(255,255,255,0.25)',
                  fontSize: 28, border: '2px solid rgba(255,255,255,0.4)' }}>
                {initials}
              </div>
              <div className="fw-bold fs-5">{customer.name}</div>
              <div className="opacity-75 small">{customer.email}</div>
              <div className="opacity-75 small">
                <i className="bi bi-telephone me-1"></i>{customer.phone}
              </div>
            </div>
            <div className="card-body py-3">
              {[
                { label: t('billing.billingMonth'),  value: bill.billing_month, icon: 'bi-calendar3' },
                { label: t('billing.colDueDate'),    value: bill.due_date ? String(bill.due_date).slice(0, 10) : '—', icon: 'bi-calendar-event' },
                { label: t('billDetail.cowRateLabel'),    value: `₹${Number(bill.cow_rate ?? 0).toFixed(2)}/L`, icon: 'bi-tag' },
                { label: t('billDetail.buffaloRateLabel'),value: `₹${Number(bill.buffalo_rate ?? 0).toFixed(2)}/L`, icon: 'bi-tag' },
              ].map(r => (
                <div key={r.label} className="d-flex align-items-center justify-content-between py-2 border-bottom">
                  <div className="text-muted small d-flex align-items-center gap-2">
                    <i className={`bi ${r.icon} text-primary`}></i>{r.label}
                  </div>
                  <div className="fw-semibold small">{r.value}</div>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* Bill breakdown */}
        <div className="col-12 col-md-8">
          <div className="card border-0 shadow-sm h-100" style={{ borderRadius: 16 }}>
            <div className="card-header bg-white border-bottom py-3">
              <h6 className="mb-0 fw-semibold">
                <i className="bi bi-calculator me-2 text-primary"></i>{t('billDetail.billBreakdown')}
              </h6>
            </div>
            <div className="card-body">
              <div className="row g-3 mb-4">
                {[
                  { icon: 'bi-receipt-cutoff', label: t('billDetail.grandTotal'),   value: `₹${Number(bill.grand_total).toFixed(0)}`,  color: '#ea580c' },
                  { icon: 'bi-cash-stack',     label: t('billDetail.paidAmount'),   value: `₹${Number(bill.paid_amount).toFixed(0)}`,  color: '#198754' },
                  { icon: 'bi-exclamation-circle', label: t('billing.outstanding'), value: `₹${outstanding.toFixed(0)}`,  color: outstanding > 0 ? '#dc3545' : '#198754' },
                  { icon: 'bi-droplet-fill',   label: t('billDetail.totalLitres'),  value: `${Number(bill.total_liters).toFixed(1)} L`, color: '#0dcaf0' },
                ].map(s => (
                  <div key={s.label} className="col-6">
                    <div className="bd-stat-card d-flex align-items-center gap-3 p-3 rounded-3"
                      style={{ background: s.color + '15', border: `1px solid ${s.color}30` }}>
                      <div className="bd-stat-icon rounded-circle d-flex align-items-center justify-content-center text-white flex-shrink-0"
                        style={{ width: 40, height: 40, background: s.color }}>
                        <i className={`bi ${s.icon}`} style={{ fontSize: 16 }}></i>
                      </div>
                      <div className="overflow-hidden">
                        <div className="bd-stat-value fw-bold fs-5 lh-1">{s.value}</div>
                        <div className="bd-stat-label text-muted" style={{ fontSize: 12 }}>{s.label}</div>
                      </div>
                    </div>
                  </div>
                ))}
              </div>

              {/* Cow + Buffalo liter totals */}
              {(Number(bill.cow_liters) > 0 || Number(bill.buffalo_liters) > 0) && (
                <div className="d-flex gap-2 mb-3">
                  {Number(bill.cow_liters) > 0 && (
                    <div className="flex-fill text-center rounded-3 py-2 px-3"
                      style={{ background: '#fef9c3', border: '1px solid #fde68a' }}>
                      <div className="fw-bold" style={{ color: '#92400e', fontSize: 18 }}>
                        {Number(bill.cow_liters).toFixed(1)} L
                      </div>
                      <div style={{ fontSize: 12, color: '#a16207' }}>{t('billDetail.cowMilkLabel')}</div>
                    </div>
                  )}
                  {Number(bill.buffalo_liters) > 0 && (
                    <div className="flex-fill text-center rounded-3 py-2 px-3"
                      style={{ background: '#ede9fe', border: '1px solid #ddd6fe' }}>
                      <div className="fw-bold" style={{ color: '#5b21b6', fontSize: 18 }}>
                        {Number(bill.buffalo_liters).toFixed(1)} L
                      </div>
                      <div style={{ fontSize: 12, color: '#6d28d9' }}>{t('billDetail.buffaloMilkLabel')}</div>
                    </div>
                  )}
                </div>
              )}

              {/* Line items */}
              <div className="border rounded-3 overflow-hidden">
                {/* Cow milk row */}
                {Number(bill.cow_liters) > 0 && (
                  <div className="bd-line-item d-flex justify-content-between align-items-center px-3 py-2 border-bottom"
                    style={{ background: '#fef9c3' }}>
                    <div>
                      <span className="small fw-semibold" style={{ color: '#92400e' }}>{t('billDetail.cowMilkLabel')}</span>
                      <span className="text-muted small ms-2">
                        {Number(bill.cow_liters).toFixed(1)} L × ₹{Number(bill.cow_rate).toFixed(2)}/L
                      </span>
                    </div>
                    <span className="fw-bold" style={{ color: '#92400e' }}>
                      ₹{Number(bill.cow_subtotal ?? 0).toFixed(2)}
                    </span>
                  </div>
                )}
                {/* Buffalo milk row */}
                {Number(bill.buffalo_liters) > 0 && (
                  <div className="bd-line-item d-flex justify-content-between align-items-center px-3 py-2 border-bottom"
                    style={{ background: '#ede9fe' }}>
                    <div>
                      <span className="small fw-semibold" style={{ color: '#5b21b6' }}>{t('billDetail.buffaloMilkLabel')}</span>
                      <span className="text-muted small ms-2">
                        {Number(bill.buffalo_liters).toFixed(1)} L × ₹{Number(bill.buffalo_rate).toFixed(2)}/L
                      </span>
                    </div>
                    <span className="fw-bold" style={{ color: '#5b21b6' }}>
                      ₹{Number(bill.buffalo_subtotal ?? 0).toFixed(2)}
                    </span>
                  </div>
                )}
                {/* Extra products (ghee, paneer…) taken during the month */}
                {groupProductSales(data?.product_sales).map(p => (
                  <div key={p.key} className="bd-line-item d-flex justify-content-between align-items-center px-3 py-2 border-bottom"
                    style={{ background: '#fff7ed' }}>
                    <div>
                      <span className="small fw-semibold" style={{ color: '#9a3412' }}>
                        <i className="bi bi-basket2-fill me-1"></i>{p.name}
                      </span>
                      <span className="text-muted small ms-2">{p.quantity} × ₹{p.rate.toFixed(2)}</span>
                    </div>
                    <span className="fw-bold" style={{ color: '#9a3412' }}>₹{p.amount.toFixed(2)}</span>
                  </div>
                ))}
                {/* Other rows */}
                {(() => {
                  const prevDue = Number(bill.previous_due ?? 0)
                  const isAdvance = prevDue < 0
                  return [
                    { label: t('billDetail.subtotal'),     value: Number(bill.subtotal ?? 0) + Number(bill.products_amount ?? 0), muted: false, color: null },
                    { label: t('billDetail.adjustments'),  value: bill.adjustments, muted: true,  color: null },
                    { label: t('billDetail.totalAmount'), value: bill.total_amount, muted: false, color: null },
                    isAdvance
                      ? { label: t('billDetail.advanceCredit'), value: prevDue, muted: false, color: '#198754', prefix: '− ₹', abs: true }
                      : { label: t('billDetail.previousDue'),   value: prevDue, muted: true,  color: prevDue > 0 ? '#dc3545' : null, prefix: '₹', abs: false },
                  ].map((row, i) => (
                    <div key={row.label}
                      className={`d-flex justify-content-between align-items-center px-3 py-2 ${i < 3 ? 'border-bottom' : ''}`}
                      style={{ background: i % 2 === 0 ? '#fafbfc' : '#fff' }}>
                      <span className={row.muted ? 'text-muted small' : 'small fw-semibold'}
                        style={row.color ? { color: row.color } : {}}>
                        {row.label}
                      </span>
                      <span className={row.muted ? 'text-muted small' : 'fw-bold'}
                        style={row.color ? { color: row.color } : {}}>
                        {row.abs
                          ? `− ₹${Math.abs(Number(row.value ?? 0)).toFixed(2)}`
                          : `₹${Number(row.value ?? 0).toFixed(2)}`}
                      </span>
                    </div>
                  ))
                })()}
                {/* Grand total row */}
                <div className="d-flex justify-content-between align-items-center px-3 py-3 border-top"
                  style={{ background: '#fffaf5' }}>
                  <span className="fw-bold text-primary">{t('billDetail.grandTotal')}</span>
                  <span className="fw-bold fs-5 text-primary">₹{Number(bill.grand_total ?? 0).toFixed(2)}</span>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* ── Payments + QR section ───────────────── */}
      {!isPaid && (
        <div className="row g-4 mb-4">
          {/* Record cash payment */}
          <div className="col-12 col-md-6">
            <div className="card border-0 shadow-sm h-100" style={{ borderRadius: 16 }}>
              <div className="card-header bg-white border-bottom py-3">
                <h6 className="mb-0 fw-semibold">
                  <i className="bi bi-cash-coin me-2 text-success"></i>{t('billDetail.recordCashPayment')}
                </h6>
              </div>
              <div className="card-body">
                <div className="mb-3">
                  <label className="form-label small fw-semibold">{t('billDetail.amountLabel')}</label>
                  <div className="input-group">
                    <span className="input-group-text fw-bold">₹</span>
                    <input type="number" step="1" min="1"
                      className="form-control form-control-lg"
                      placeholder={outstanding > 0 ? t('billDetail.duePlaceholder', { value: outstanding.toFixed(0) }) : t('billDetail.advanceAmountPlaceholder')}
                      value={cashAmount}
                      onChange={e => setCashAmount(e.target.value)} />
                  </div>
                  {outstanding > 0 && (
                    <div className="d-flex gap-2 mt-2">
                      <button className="btn btn-sm btn-outline-primary flex-grow-1"
                        onClick={() => setCashAmount(String(outstanding))}>
                        {t('billDetail.fullAmount', { value: outstanding.toFixed(0) })}
                      </button>
                      <button className="btn btn-sm btn-outline-secondary flex-grow-1"
                        onClick={() => setCashAmount(String(Math.floor(outstanding / 2)))}>
                        {t('billDetail.halfAmount', { value: Math.floor(outstanding / 2) })}
                      </button>
                    </div>
                  )}
                  {Number(cashAmount) > outstanding && outstanding >= 0 && (
                    <div className="small mt-2 px-2 py-1 rounded"
                      style={{ background: '#ecfdf5', color: '#065f46', border: '1px solid #bbf7d0' }}>
                      <i className="bi bi-info-circle me-1"></i>
                      {t('billDetail.extraCreditNote', { value: (Number(cashAmount) - outstanding).toFixed(0) })}
                    </div>
                  )}
                </div>
                <div className="mb-3">
                  <label className="form-label small fw-semibold">{t('billDetail.noteOptional')}</label>
                  <input type="text" className="form-control" placeholder={t('billDetail.paymentNotePlaceholder')}
                    value={cashNote} onChange={e => setCashNote(e.target.value)} />
                </div>
                <button className="btn btn-success w-100"
                  disabled={!cashAmount || cashMutation.isPending || Number(cashAmount) <= 0}
                  onClick={() => cashMutation.mutate({ bill_id: id, amount: Number(cashAmount), notes: cashNote })}>
                  {cashMutation.isPending
                    ? <><span className="spinner-border spinner-border-sm me-2"></span>{t('billDetail.recording')}</>
                    : <><i className="bi bi-check2-circle me-2"></i>{t('billDetail.recordPayment')}</>}
                </button>

                <hr className="my-3" />
                <button className="btn btn-outline-primary w-100" onClick={loadQr}>
                  <i className="bi bi-qr-code me-2"></i>{t('billDetail.showUpiQr')}
                </button>
                {outstanding > 0 && bill.payment_upi_id && (
                  <div className="mt-3">
                    <UpiPayButtons center upiId={bill.payment_upi_id} name={bill.payment_upi_name} amount={outstanding}
                      note={`Bill #${bill.id} ${bill.billing_month ?? ''}`.trim()} />
                  </div>
                )}
              </div>
            </div>
          </div>

          {/* Adjustment */}
          <div className="col-12 col-md-6">
            <div className="card border-0 shadow-sm h-100" style={{ borderRadius: 16 }}>
              <div className="card-header bg-white border-bottom py-3">
                <h6 className="mb-0 fw-semibold">
                  <i className="bi bi-sliders me-2 text-warning"></i>{t('billDetail.applyAdjustment')}
                </h6>
              </div>
              <div className="card-body">
                <p className="text-muted small mb-3">
                  {t('billDetail.adjustmentHint')}
                </p>
                <div className="mb-3">
                  <label className="form-label small fw-semibold">{t('billDetail.adjustmentTypeLabel')}</label>
                  <div className="btn-group w-100" role="group">
                    <button type="button"
                      className={`btn ${adjType === 'charge' ? 'btn-danger' : 'btn-outline-danger'}`}
                      onClick={() => setAdjType('charge')}>
                      <i className="bi bi-plus-circle me-1"></i>{t('billDetail.extraCharge')}
                    </button>
                    <button type="button"
                      className={`btn ${adjType === 'discount' ? 'btn-success' : 'btn-outline-success'}`}
                      onClick={() => setAdjType('discount')}>
                      <i className="bi bi-dash-circle me-1"></i>{t('billDetail.discount')}
                    </button>
                  </div>
                </div>
                <div className="mb-3">
                  <label className="form-label small fw-semibold">{t('billDetail.adjustmentAmountLabel')}</label>
                  <div className="input-group">
                    <span className="input-group-text fw-bold">₹</span>
                    <input type="number" step="0.5" min="0" className="form-control"
                      placeholder={t('billDetail.adjustmentPlaceholder')}
                      value={adjAmount} onChange={e => setAdjAmount(e.target.value)} />
                  </div>
                  {Number(adjAmount) > 0 && (
                    <div className={`form-text ${adjType === 'charge' ? 'text-danger' : 'text-success'}`}>
                      {adjType === 'charge'
                        ? t('billDetail.willAddCharge', { amount: adjAmount })
                        : t('billDetail.willGiveDiscount', { amount: adjAmount })}
                    </div>
                  )}
                </div>
                <div className="mb-3">
                  <label className="form-label small fw-semibold">{t('billDetail.reasonLabel')}</label>
                  <input type="text" className="form-control"
                    placeholder={t('billDetail.reasonPlaceholder')}
                    value={adjNote} onChange={e => setAdjNote(e.target.value)} />
                </div>
                <button className="btn btn-warning w-100" disabled={!(Number(adjAmount) > 0) || adjustMutation.isPending}
                  onClick={() => adjustMutation.mutate({
                    adjustments: adjType === 'discount' ? -Math.abs(Number(adjAmount)) : Math.abs(Number(adjAmount)),
                    notes: adjNote,
                  })}>
                  {adjustMutation.isPending
                    ? <><span className="spinner-border spinner-border-sm me-2"></span>{t('common.saving')}</>
                    : <><i className="bi bi-check2 me-2"></i>{t('billDetail.applyAdjustment')}</>}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ── Payment History ─────────────────────── */}
      {payments.length > 0 && (
        <div className="card border-0 shadow-sm mb-4" style={{ borderRadius: 16 }}>
          <div className="card-header bg-white border-bottom py-3">
            <h6 className="mb-0 fw-semibold">
              <i className="bi bi-clock-history me-2 text-primary"></i>
              {t('billDetail.paymentHistory', { count: payments.length })}
            </h6>
          </div>
          <div className="card-body p-0">
            <div className="table-responsive">
              <table className="table table-hover align-middle mb-0">
                <thead className="table-light">
                  <tr>
                    <th className="ps-4">{t('common.date')}</th>
                    <th>{t('billDetail.colMethod')}</th>
                    <th className="text-end pe-4">{t('billDetail.colAmount')}</th>
                    <th>{t('common.status')}</th>
                    <th>{t('common.notes')}</th>
                  </tr>
                </thead>
                <tbody>
                  {payments.map(p => (
                    <tr key={p.id}>
                      <td className="ps-4 text-muted small">{p.payment_date}</td>
                      <td>
                        <span className="badge bg-light text-dark border text-capitalize">
                          <i className={`bi ${p.payment_method === 'cash' ? 'bi-cash' : 'bi-phone'} me-1`}></i>
                          {p.payment_method}
                        </span>
                      </td>
                      <td className="text-end pe-4 fw-bold text-success">₹{Number(p.amount).toFixed(0)}</td>
                      <td>
                        <span className={`badge ${p.status === 'success' ? 'bg-success-subtle text-success' : 'bg-secondary-subtle text-secondary'}`}>
                          {p.status}
                        </span>
                      </td>
                      <td className="text-muted small">{p.notes ?? '—'}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* ── Delivery History ─────────────────────── */}
      <div className="card border-0 shadow-sm" style={{ borderRadius: 16 }}>
        <div className="card-header bg-white border-bottom py-3 d-flex align-items-center justify-content-between">
          <h6 className="mb-0 fw-semibold">
            <i className="bi bi-truck me-2 text-primary"></i>
            {t('billDetail.deliveryRecords', { count: deliveries.length })}
          </h6>
          <span className="badge bg-primary-subtle text-primary border border-primary-subtle px-3">
            {bill.billing_month}
          </span>
        </div>
        <div className="card-body p-0">
          {deliveries.length === 0 ? (
            <div className="text-center py-4 text-muted">
              <i className="bi bi-inbox fs-2 d-block mb-2"></i>
              {t('billDetail.noDeliveriesRecorded')}
            </div>
          ) : (
            <div className="table-responsive">
              <table className="table table-hover align-middle mb-0" style={{ fontSize: 13 }}>
                <thead className="table-light">
                  <tr>
                    <th className="ps-4">#</th>
                    <th>{t('common.date')}</th>
                    <th className="text-center">{t('billDetail.colAllocated')}</th>
                    <th className="text-center">{t('billDetail.cowShort')}</th>
                    <th className="text-center">{t('billDetail.buffaloShort')}</th>
                    <th className="text-center">{t('billDetail.colTotalL')}</th>
                    <th className="text-end pe-4">{t('billDetail.colAmount')}</th>
                  </tr>
                </thead>
                <tbody>
                  {deliveries.map((d, i) => {
                    const dCow     = Number(d.delivered_cow_liters ?? 0)
                    const dBuf     = Number(d.delivered_buffalo_liters ?? 0)
                    const dTotal   = Number(d.delivered_liters ?? 0)
                    const isLegacy = dCow === 0 && dBuf === 0 && dTotal > 0

                    // For legacy rows: estimate split from bill's liters ratio
                    const billCow = Number(bill.cow_liters ?? 0)
                    const billBuf = Number(bill.buffalo_liters ?? 0)
                    const billTot = billCow + billBuf
                    const legacyCow = billTot > 0 ? dTotal * (billCow / billTot) : dTotal
                    const legacyBuf = billTot > 0 ? dTotal * (billBuf / billTot) : 0

                    const cowAmt     = isLegacy
                      ? legacyCow * Number(bill.cow_rate ?? 0)
                      : dCow * Number(bill.cow_rate ?? 0)
                    const buffaloAmt = isLegacy
                      ? legacyBuf * Number(bill.buffalo_rate ?? 0)
                      : dBuf * Number(bill.buffalo_rate ?? 0)
                    const totalAmt   = cowAmt + buffaloAmt

                    return (
                      <tr key={d.id} style={isLegacy ? { background: '#fffbeb' } : {}}>
                        <td className="ps-4 text-muted">{i + 1}</td>
                        <td className="fw-semibold">
                          {String(d.delivery_date ?? '').slice(0, 10)}
                          {isLegacy && (
                            <span className="ms-1 badge bg-warning-subtle text-warning border border-warning-subtle"
                              style={{ fontSize: 9 }} title={t('billDetail.estimatedTooltip')}>
                              {t('billDetail.est')}
                            </span>
                          )}
                        </td>
                        <td className="text-center text-muted">{d.allocated_liters} L</td>
                        <td className="text-center">
                          {(dCow > 0 || isLegacy) ? (
                            <div>
                              <span className="badge px-2" style={{
                                background: '#fef9c3', color: '#92400e', border: '1px solid #fde68a',
                                opacity: isLegacy ? 0.7 : 1,
                              }}>
                                {isLegacy ? legacyCow.toFixed(1) : dCow.toFixed(1)} L
                              </span>
                              <div style={{ fontSize: 10, color: '#9ca3af', marginTop: 2 }}>
                                ₹{cowAmt.toFixed(2)}
                              </div>
                            </div>
                          ) : <span className="text-muted">—</span>}
                        </td>
                        <td className="text-center">
                          {(dBuf > 0 || isLegacy) ? (
                            <div>
                              <span className="badge px-2" style={{
                                background: '#ede9fe', color: '#5b21b6', border: '1px solid #ddd6fe',
                                opacity: isLegacy ? 0.7 : 1,
                              }}>
                                {isLegacy ? legacyBuf.toFixed(1) : dBuf.toFixed(1)} L
                              </span>
                              <div style={{ fontSize: 10, color: '#9ca3af', marginTop: 2 }}>
                                ₹{buffaloAmt.toFixed(2)}
                              </div>
                            </div>
                          ) : <span className="text-muted">—</span>}
                        </td>
                        <td className="text-center">
                          <span className="badge bg-success-subtle text-success border border-success-subtle px-2">
                            {dTotal.toFixed(1)} L
                          </span>
                        </td>
                        <td className="text-end pe-4 fw-semibold text-primary">₹{totalAmt.toFixed(2)}</td>
                      </tr>
                    )
                  })}
                </tbody>
                <tfoot className="table-light border-top fw-semibold">
                  <tr>
                    <td colSpan={3} className="ps-4">{t('common.total')}</td>
                    <td className="text-center" style={{ color: '#92400e' }}>
                      {deliveries.reduce((s, d) => s + Number(d.delivered_cow_liters || 0), 0).toFixed(1)} L
                    </td>
                    <td className="text-center" style={{ color: '#5b21b6' }}>
                      {deliveries.reduce((s, d) => s + Number(d.delivered_buffalo_liters || 0), 0).toFixed(1)} L
                    </td>
                    <td className="text-center text-success">
                      {deliveries.reduce((s, d) => s + Number(d.delivered_liters || 0), 0).toFixed(1)} L
                    </td>
                    <td className="text-end pe-4 text-primary fs-6">
                      ₹{(
                        deliveries.reduce((s, d) => s + Number(d.delivered_cow_liters || 0), 0) * Number(bill.cow_rate || 0) +
                        deliveries.reduce((s, d) => s + Number(d.delivered_buffalo_liters || 0), 0) * Number(bill.buffalo_rate || 0)
                      ).toFixed(2)}
                    </td>
                  </tr>
                </tfoot>
              </table>
            </div>
          )}
        </div>
      </div>

      {/* ── UPI QR Modal ─────────────────────────── */}
      {showQr && qrData && (
        <div className="modal show d-block" style={{ background: 'rgba(0,0,0,0.5)', zIndex: 1055 }}>
          <div className="modal-dialog modal-dialog-centered" style={{ maxWidth: 360 }}>
            <div className="modal-content border-0 shadow-lg text-center" style={{ borderRadius: 16 }}>
              <div className="modal-header border-0 pt-4 pb-0 justify-content-center">
                <div>
                  <div className="rounded-circle mx-auto d-flex align-items-center justify-content-center mb-2"
                    style={{ width: 56, height: 56, background: '#fff7ed' }}>
                    <i className="bi bi-qr-code text-primary fs-3"></i>
                  </div>
                  <h5 className="fw-bold">{t('billDetail.upiPayment')}</h5>
                  <p className="text-muted small">{t('billDetail.scanOrShare')}</p>
                </div>
              </div>
              <div className="modal-body px-4 pb-2">
                <div className="bg-light rounded-3 p-4 mb-3">
                  <div className="fw-bold fs-2 text-primary mb-1">₹{qrData.amount}</div>
                  <div className="text-muted small">{qrData.upi_vpa}</div>
                  <div className="text-muted" style={{ fontSize: 11, marginTop: 4 }}>{t('billDetail.refLabel', { ref: qrData.reference })}</div>
                </div>
                <div className="bg-white border rounded-3 p-3 text-break text-muted"
                  style={{ fontSize: 11, wordBreak: 'break-all' }}>
                  {qrData.upi_string}
                </div>
              </div>
              <div className="modal-footer border-0 justify-content-center pb-4">
                <button className="btn btn-outline-secondary px-5" onClick={() => setShowQr(false)}>
                  {t('common.close')}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </>
  )
}
