import { useState, useMemo } from 'react'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { useNavigate } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import { billingApi, milkRateApi, whatsappApi } from '../../services/api'
import { toast } from 'react-toastify'
import { format, subMonths } from 'date-fns'
import { renderInvoiceDocument, openInvoicePrintWindow } from '../../utils/invoiceTemplate'
import EmailInvoicesModal from '../../components/admin/EmailInvoicesModal'
import { invoiceUrl, invoiceMessage, whatsappUrl, waNumber } from '../../utils/whatsapp'

/* ── Status badge helper ─────────────────────────────────── */
const STATUS_META = {
  draft:          { labelKey: 'billing.status.draft',     bg: 'bg-secondary-subtle', text: 'text-secondary', icon: 'bi-file-earmark'          },
  generated:      { labelKey: 'billing.status.generated', bg: 'bg-primary-subtle',   text: 'text-primary',   icon: 'bi-file-earmark-check'    },
  sent:           { labelKey: 'billing.status.sent',      bg: 'bg-info-subtle',      text: 'text-info',      icon: 'bi-send-check'            },
  partially_paid: { labelKey: 'billing.status.partial',   bg: 'bg-warning-subtle',   text: 'text-warning',   icon: 'bi-clock-history'         },
  paid:           { labelKey: 'billing.status.paid',      bg: 'bg-success-subtle',   text: 'text-success',   icon: 'bi-check-circle-fill'     },
}

function StatusBadge({ status }) {
  const { t } = useTranslation()
  const m = STATUS_META[status] ?? STATUS_META.draft
  return (
    <span className={`badge ${m.bg} ${m.text} border border-current px-2 py-1 d-inline-flex align-items-center gap-1`}
      style={{ fontSize: 11, opacity: 0.9 }}>
      <i className={`bi ${m.icon}`} style={{ fontSize: 11 }}></i>
      {t(m.labelKey)}
    </span>
  )
}

/* ── Generate Bills Modal ────────────────────────────────── */
function GenerateBillsModal({ onClose, onGenerate, loading }) {
  const { t } = useTranslation()
  const [month, setMonth] = useState(format(subMonths(new Date(), 1), 'yyyy-MM'))

  const { data: ratesData } = useQuery({
    queryKey: ['milk-rates'],
    queryFn: () => milkRateApi.list().then(r => r.data),
  })
  const currentRates = ratesData?.current ?? {}

  const currentYM  = format(new Date(), 'yyyy-MM')
  const isFuture   = month > currentYM
  const isCurrentM = month === currentYM

  return (
    <div className="modal show d-block" style={{ background: 'rgba(0,0,0,0.5)', zIndex: 1055 }}>
      <div className="modal-dialog modal-dialog-centered" style={{ maxWidth: 440 }}>
        <div className="modal-content border-0 shadow-lg" style={{ borderRadius: 16, overflow: 'hidden' }}>

          {/* Header */}
          <div className="modal-header border-0 text-white p-4"
            style={{ background: 'linear-gradient(135deg, #ea580c 0%, #0a58ca 100%)' }}>
            <div className="d-flex align-items-center gap-3">
              <div className="rounded-circle bg-white bg-opacity-25 d-flex align-items-center justify-content-center"
                style={{ width: 44, height: 44 }}>
                <i className="bi bi-receipt-cutoff fs-5 text-white"></i>
              </div>
              <div>
                <h5 className="modal-title mb-0 fw-bold">{t('billing.generateMonthlyBills')}</h5>
                <small className="opacity-75">{t('billing.autoCalculate')}</small>
              </div>
            </div>
            <button className="btn-close btn-close-white ms-auto" onClick={onClose}></button>
          </div>

          <div className="modal-body p-4">
            <div className="mb-4">
              <label className="form-label fw-semibold small">
                <i className="bi bi-calendar-month me-1 text-primary"></i>{t('billing.billingMonth')}
              </label>
              <input
                type="month"
                className={`form-control form-control-lg ${isFuture ? 'is-invalid' : ''}`}
                value={month}
                max={currentYM}
                onChange={e => setMonth(e.target.value)}
              />
              {isFuture ? (
                <div className="invalid-feedback d-block fw-semibold">
                  <i className="bi bi-exclamation-triangle-fill me-1"></i>
                  {t('billing.cannotSelectFuture', { month: format(new Date(), 'MMMM yyyy') })}
                </div>
              ) : (
                <div className="form-text">{t('billing.billsGeneratedForActive')}</div>
              )}
            </div>

            {/* Future month full warning */}
            {isFuture && (
              <div className="alert alert-danger d-flex align-items-start gap-3 py-3">
                <i className="bi bi-calendar-x-fill fs-4 flex-shrink-0 mt-1"></i>
                <div>
                  <div className="fw-bold mb-1">{t('billing.futureMonthSelected')}</div>
                  <div className="small">
                    {t('billing.futureMonthBody', { month })}
                    <br/>
                    <span className="text-danger fw-semibold">{t('billing.selectMonthOrEarlier', { month: format(new Date(), 'MMMM yyyy') })}</span>
                  </div>
                </div>
              </div>
            )}

            {/* Current rates info box */}
            <div className="rounded-3 p-3 mb-3" style={{ background: '#f8f9fa', border: '1px solid #e9ecef' }}>
              <div className="fw-semibold small mb-2"><i className="bi bi-droplet-fill text-primary me-1"></i>{t('billing.ratesApplied')}</div>
              <div className="d-flex gap-3">
                <div className="flex-fill rounded-2 p-2 text-center" style={{ background: '#fef9c3', border: '1px solid #ca8a04' }}>
                  <div className="fw-bold" style={{ color: '#ca8a04' }}>{t('common.cow')}</div>
                  <div className="fs-5 fw-bold" style={{ color: '#92400e' }}>₹{currentRates.cow ?? '…'}/L</div>
                </div>
                <div className="flex-fill rounded-2 p-2 text-center" style={{ background: '#ede9fe', border: '1px solid #7c3aed' }}>
                  <div className="fw-bold" style={{ color: '#7c3aed' }}>{t('common.buffalo')}</div>
                  <div className="fs-5 fw-bold" style={{ color: '#5b21b6' }}>₹{currentRates.buffalo ?? '…'}/L</div>
                </div>
              </div>
              <div className="text-muted mt-2" style={{ fontSize: 11 }}>{t('billing.changeRatesHint')}</div>
            </div>

            {!isFuture && month && (
              <div className={`alert ${isCurrentM ? 'alert-warning' : 'alert-info'} d-flex align-items-start gap-2 py-2 px-3`}>
                <i className={`bi ${isCurrentM ? 'bi-exclamation-circle' : 'bi-info-circle'} flex-shrink-0 mt-1`}></i>
                <small>
                  {isCurrentM
                    ? <>
                        <strong>{t('billing.currentMonthSelected')}</strong> {t('billing.currentMonthBody')}<br />
                        {t('billing.refreshNote')}<br />
                      </>
                    : <>{t('billing.alreadyGeneratedNote', { month })}<br /></>
                  }
                  {t('billing.ratesLine', { cow: currentRates.cow, buffalo: currentRates.buffalo })}
                </small>
              </div>
            )}
          </div>

          <div className="modal-footer bg-light border-top px-4 py-3">
            <button className="btn btn-outline-secondary px-4" onClick={onClose}>{t('common.cancel')}</button>
            <button className="btn btn-primary px-5" disabled={loading || isFuture}
              onClick={() => onGenerate({ month })}>
              {loading
                ? <><span className="spinner-border spinner-border-sm me-2"></span>{t('billing.processing')}</>
                : <><i className="bi bi-lightning-fill me-2"></i>{t('billing.generateRefresh')}</>}
            </button>
          </div>

        </div>
      </div>
    </div>
  )
}

/* ── Print Bills Section ─────────────────────────────────── */
function PrintBillsSection() {
  const { t } = useTranslation()
  const [printMonth, setPrintMonth]   = useState(format(new Date(), 'yyyy-MM'))
  const [selected, setSelected]       = useState(new Set())
  const [waLoading, setWaLoading]     = useState(false)

  const handleBulkWa = async () => {
    if (!printMonth) { toast.warning(t('billing.selectMonthFirst')); return }
    setWaLoading(true)
    try {
      const res = await whatsappApi.bulkReminders(printMonth)
      toast.success(res.data.message)
    } catch (e) {
      toast.error(e.response?.data?.message || t('billing.waFailed'))
    } finally { setWaLoading(false) }
  }

  const { data, isLoading } = useQuery({
    queryKey: ['bills-print', printMonth],
    queryFn: () => billingApi.list({ month: printMonth, per_page: 200 }).then(r => r.data),
    enabled: !!printMonth,
  })

  const bills = useMemo(() => data?.data ?? [], [data])

  const allIds     = useMemo(() => bills.map(b => b.id), [bills])
  const allChecked = allIds.length > 0 && allIds.every(id => selected.has(id))
  const someChecked = allIds.some(id => selected.has(id))

  const toggle = (id) => setSelected(prev => {
    const next = new Set(prev)
    next.has(id) ? next.delete(id) : next.add(id)
    return next
  })

  const toggleAll = () => {
    if (allChecked) setSelected(new Set())
    else setSelected(new Set(allIds))
  }

  const handlePrint = async () => {
    const toBePrinted = bills.filter(b => selected.has(b.id))
    if (toBePrinted.length === 0) { toast.warning(t('billing.selectAtLeastOne')); return }

    const details = await Promise.all(
      toBePrinted.map(b => billingApi.get(b.id).then(r => r.data).catch(() => null))
    )

    const items = toBePrinted.map((b, i) => ({ bill: b, deliveries: details[i]?.deliveries ?? [], productSales: details[i]?.product_sales ?? [] }))
    const html  = renderInvoiceDocument(items, `Bills — ${printMonth} (${toBePrinted.length} invoices)`)

    if (!openInvoicePrintWindow(html)) toast.error(t('billing.popupBlocked'))
  }

  return (
    <div className="card border-0 shadow-sm">
      {/* Toolbar */}
      <div className="card-header bg-white py-3 d-flex align-items-center gap-2 flex-wrap">
        <h6 className="mb-0 fw-semibold me-auto">
          <i className="bi bi-printer me-2 text-primary"></i>{t('billing.printBills')}
        </h6>
        <div className="d-flex align-items-center gap-2 flex-wrap">
          <label className="text-muted small mb-0">{t('billing.monthLabel')}</label>
          <input type="month" className="form-control form-control-sm" style={{ maxWidth: 160 }}
            value={printMonth} max={format(new Date(), 'yyyy-MM')}
            onChange={e => { setPrintMonth(e.target.value); setSelected(new Set()) }} />
          {someChecked && (
            <button className="btn btn-sm btn-outline-secondary"
              onClick={() => setSelected(new Set())}>
              <i className="bi bi-x-circle me-1"></i>{t('billing.clear')}
            </button>
          )}
          <button className="btn btn-sm d-flex align-items-center gap-1 text-white"
            style={{ background: '#25d366', borderColor: '#25d366' }}
            onClick={handleBulkWa} disabled={waLoading} title={t('billing.waReminderTooltip')}>
            {waLoading
              ? <span className="spinner-border spinner-border-sm"></span>
              : <><i className="bi bi-whatsapp"></i> {t('billing.waReminders')}</>}
          </button>
          <button
            className="btn btn-sm btn-primary d-flex align-items-center gap-1"
            onClick={handlePrint} disabled={selected.size === 0}>
            <i className="bi bi-printer-fill"></i>
            {t('billing.printSelectedCount', { count: selected.size > 0 ? `(${selected.size})` : '' })}
          </button>
        </div>
      </div>

      <div className="card-body p-0">
        {isLoading ? (
          <div className="text-center py-5">
            <div className="spinner-border text-primary" role="status"></div>
            <p className="mt-2 text-muted small">{t('billing.loadingBills')}</p>
          </div>
        ) : bills.length === 0 ? (
          <div className="text-center py-5">
            <i className="bi bi-printer fs-1 text-muted d-block mb-2"></i>
            <p className="text-muted mb-1">{t('billing.noBillsForMonth', { month: printMonth })}</p>
            <small className="text-muted">{t('billing.generateFirstHint')}</small>
          </div>
        ) : (
          <div className="table-responsive">
            <table className="table table-hover align-middle mb-0">
              <thead className="table-light">
                <tr>
                  <th className="ps-3" style={{ width: 44 }}>
                    <input type="checkbox" className="form-check-input"
                      checked={allChecked} ref={el => { if (el) el.indeterminate = someChecked && !allChecked }}
                      onChange={toggleAll} />
                  </th>
                  <th>{t('customers.colCustomer')}</th>
                  <th className="text-center">{t('billing.colMonth')}</th>
                  <th className="text-center">{t('billing.colLitres')}</th>
                  <th className="text-end">{t('common.total')}</th>
                  <th className="text-end">{t('billing.colPaid')}</th>
                  <th className="text-end">{t('billing.colOutstanding')}</th>
                  <th className="text-center">{t('common.status')}</th>
                </tr>
              </thead>
              <tbody>
                {bills.map(bill => {
                  const isChecked   = selected.has(bill.id)
                  const outstanding = Number(bill.outstanding_balance ?? 0)
                  const initials    = bill.customer?.user?.name?.charAt(0)?.toUpperCase() ?? '?'

                  return (
                    <tr key={bill.id}
                      onClick={() => toggle(bill.id)}
                      style={{ cursor: 'pointer', background: isChecked ? '#fff7ed' : undefined }}>
                      <td className="ps-3" onClick={e => e.stopPropagation()}>
                        <input type="checkbox" className="form-check-input"
                          checked={isChecked} onChange={() => toggle(bill.id)} />
                      </td>
                      <td>
                        <div className="d-flex align-items-center gap-2">
                          <div className="rounded-circle d-flex align-items-center justify-content-center text-white fw-bold flex-shrink-0"
                            style={{ width: 34, height: 34, fontSize: 13,
                              background: bill.status === 'paid' ? '#198754' : outstanding > 0 ? '#dc3545' : '#ea580c' }}>
                            {initials}
                          </div>
                          <div>
                            <div className="fw-semibold" style={{ fontSize: 14 }}>{bill.customer?.user?.name}</div>
                            <div className="text-muted small">{bill.customer?.user?.phone}</div>
                          </div>
                        </div>
                      </td>
                      <td className="text-center">
                        <span className="badge bg-light text-dark border fw-semibold px-2">
                          {bill.billing_month}
                        </span>
                      </td>
                      <td className="text-center">
                        <span className="badge bg-info-subtle text-info border border-info-subtle px-2">
                          {Number(bill.total_liters).toFixed(1)} L
                        </span>
                      </td>
                      <td className="text-end fw-bold">₹{Number(bill.grand_total).toFixed(0)}</td>
                      <td className="text-end text-success fw-semibold">₹{Number(bill.paid_amount).toFixed(0)}</td>
                      <td className="text-end fw-bold"
                        style={{ color: outstanding > 0 ? '#dc3545' : '#198754' }}>
                        {outstanding > 0 ? `₹${outstanding.toFixed(0)}` : <i className="bi bi-check2"></i>}
                      </td>
                      <td className="text-center"><StatusBadge status={bill.status} /></td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {bills.length > 0 && (
        <div className="card-footer bg-white d-flex align-items-center justify-content-between py-2 px-4">
          <span className="text-muted small">{t('billing.billsSelectedCount', { total: bills.length, selected: selected.size })}</span>
          <div className="d-flex gap-2">
            <button className="btn btn-sm btn-outline-secondary" onClick={toggleAll}>
              {allChecked ? t('billing.deselectAll') : t('billing.selectAll')}
            </button>
            <button className="btn btn-sm text-white d-flex align-items-center gap-1"
              style={{ background: '#25d366', borderColor: '#25d366' }}
              onClick={handleBulkWa} disabled={waLoading}>
              {waLoading
                ? <span className="spinner-border spinner-border-sm"></span>
                : <><i className="bi bi-whatsapp"></i> {t('billing.waReminders')}</>}
            </button>
            <button className="btn btn-sm btn-primary d-flex align-items-center gap-1"
              onClick={handlePrint} disabled={selected.size === 0}>
              <i className="bi bi-printer-fill"></i>
              {selected.size > 0 ? t('billing.printNCount', { count: selected.size }) : t('billing.printSelectedWord')}
            </button>
          </div>
        </div>
      )}
    </div>
  )
}

/* ── Pagination bar ──────────────────────────────────────── */
function Pagination({ currentPage, lastPage, onPageChange }) {
  const { t } = useTranslation()
  if (lastPage <= 1) return null

  const pages = []
  const delta = 2
  const left  = Math.max(2, currentPage - delta)
  const right = Math.min(lastPage - 1, currentPage + delta)

  pages.push(1)
  if (left > 2) pages.push('…')
  for (let i = left; i <= right; i++) pages.push(i)
  if (right < lastPage - 1) pages.push('…')
  if (lastPage > 1) pages.push(lastPage)

  return (
    <nav className="d-flex align-items-center justify-content-between px-4 py-2 border-top bg-white">
      <small className="text-muted">{t('billing.pageOf', { page: currentPage, lastPage })}</small>
      <ul className="pagination pagination-sm mb-0">
        <li className={`page-item ${currentPage === 1 ? 'disabled' : ''}`}>
          <button className="page-link" onClick={() => onPageChange(currentPage - 1)}>
            <i className="bi bi-chevron-left"></i>
          </button>
        </li>
        {pages.map((p, i) =>
          p === '…' ? (
            <li key={`e${i}`} className="page-item disabled">
              <span className="page-link">…</span>
            </li>
          ) : (
            <li key={p} className={`page-item ${p === currentPage ? 'active' : ''}`}>
              <button className="page-link" onClick={() => onPageChange(p)}>{p}</button>
            </li>
          )
        )}
        <li className={`page-item ${currentPage === lastPage ? 'disabled' : ''}`}>
          <button className="page-link" onClick={() => onPageChange(currentPage + 1)}>
            <i className="bi bi-chevron-right"></i>
          </button>
        </li>
      </ul>
    </nav>
  )
}

/* ── Main Billing Page ───────────────────────────────────── */
export default function BillingPage() {
  const { t } = useTranslation()
  const [filterMonth, setFilterMonth]   = useState('')
  const [filterStatus, setFilterStatus] = useState('')
  const [page, setPage]                 = useState(1)
  const [showGenerate, setShowGenerate] = useState(false)
  const [activeTab, setActiveTab]       = useState('records')
  const [bulkSendLoading, setBulkSendLoading] = useState(false)
  const [invoiceLoadingId, setInvoiceLoadingId] = useState(null)
  const [showEmail, setShowEmail] = useState(false)
  const navigate = useNavigate()
  const queryClient = useQueryClient()

  const { data, isLoading } = useQuery({
    queryKey: ['bills', filterMonth, filterStatus, page],
    queryFn: () => billingApi.list({ month: filterMonth, status: filterStatus, per_page: 25, page }).then(r => r.data),
  })

  const { data: duesData } = useQuery({
    queryKey: ['pending-dues'],
    queryFn: () => billingApi.pendingDues().then(r => r.data),
  })

  const generateMutation = useMutation({
    mutationFn: (d) => billingApi.generate(d),
    onSuccess: (res) => {
      toast.success(res.data.message)
      setShowGenerate(false)
      queryClient.invalidateQueries(['bills'])
    },
    onError: (err) => toast.error(err.response?.data?.message || t('billing.generateFailed')),
  })

  const sendMutation = useMutation({
    mutationFn: (id) => billingApi.send(id),
    onSuccess: () => { toast.success(t('billing.billSent')); queryClient.invalidateQueries(['bills']) },
    onError: () => toast.error(t('billing.sendFailed')),
  })

  const waReminderMutation = useMutation({
    mutationFn: (id) => whatsappApi.sendReminder(id),
    onSuccess: (res) => toast.success(res.data.message),
    onError: (err) => toast.error(err.response?.data?.message || t('billing.waSendFailed')),
  })

  const handleBulkSendBills = async () => {
    if (!filterMonth) { toast.warning(t('billing.selectMonthFirst')); return }
    setBulkSendLoading(true)
    try {
      const res = await whatsappApi.bulkSendBills(filterMonth)
      toast.success(res.data.message)
      queryClient.invalidateQueries(['bills'])
    } catch (e) {
      toast.error(e.response?.data?.message || t('billing.waFailed'))
    } finally { setBulkSendLoading(false) }
  }

  // open WhatsApp with the customer's number and the invoice link message typed in
  const sendWhatsApp = async (bill) => {
    const win = window.open('', '_blank')   // open now, so the browser doesn't block it as a pop-up
    try {
      const { data: r } = await billingApi.invoiceLink(bill.id)
      const url = whatsappUrl(bill.customer?.user?.phone, invoiceMessage(bill, invoiceUrl(r.token)))
      if (!waNumber(bill.customer?.user?.phone)) toast.info('No valid phone number for this customer — choose the contact in WhatsApp')
      if (win) win.location.href = url; else window.location.href = url
    } catch (e) {
      win?.close()
      toast.error(e.response?.data?.message || 'Could not get the invoice link')
    }
  }

  const handleViewInvoice = async (billId) => {
    setInvoiceLoadingId(billId)
    try {
      const res  = await billingApi.get(billId)
      const html = renderInvoiceDocument([{ bill: res.data, deliveries: res.data.deliveries ?? [] }], `Invoice #${billId}`)
      if (!openInvoicePrintWindow(html)) toast.error(t('billing.popupBlocked'))
    } catch (e) {
      toast.error(e.response?.data?.message || t('billing.invoiceLoadFailed'))
    } finally { setInvoiceLoadingId(null) }
  }

  const bills     = data?.data ?? []
  const total     = data?.total ?? 0
  const lastPage  = data?.last_page ?? 1
  const curPage   = data?.current_page ?? 1

  const setFilter = (fn) => { fn(); setPage(1) }

  /* summary numbers */
  const totalBills    = bills.length
  const totalAmount   = bills.reduce((s, b) => s + Number(b.grand_total || 0), 0)
  const totalPaid     = bills.reduce((s, b) => s + Number(b.paid_amount || 0), 0)
  const outstanding   = Number(duesData?.total_outstanding ?? 0)

  const STATUS_LIST = ['draft', 'generated', 'sent', 'partially_paid', 'paid']

  return (
    <>
      <style>{`
        @media (max-width: 767.98px) {
          .row.g-3 > [class*="col-"] { align-self: flex-start; }
          .bil-header-btn { width: 100%; }
          .bil-stat-icon { width: 40px !important; height: 40px !important; }
          .bil-stat-icon i { font-size: 1.1rem !important; }
          .bil-stat-value { font-size: 18px !important; }
          .bil-toolbar { flex-direction: column; align-items: stretch !important; }
          .bil-toolbar > * { max-width: 100% !important; width: 100%; }
          .bil-table-wrap { display: none; }
          .bil-cards { display: block !important; }
        }
        @media (min-width: 768px) {
          .bil-cards { display: none; }
        }
      `}</style>
      {/* ── Page Header ─────────────────────────── */}
      <div className="d-flex align-items-center justify-content-between mb-4 flex-wrap gap-3">
        <div>
          <h4 className="mb-1 fw-bold">{t('nav.billing')}</h4>
          <nav aria-label="breadcrumb">
            <ol className="breadcrumb mb-0">
              <li className="breadcrumb-item"><a href="/admin/dashboard"><i className="bi bi-house-door"></i></a></li>
              <li className="breadcrumb-item active">{t('nav.billing')}</li>
            </ol>
          </nav>
        </div>
        <button className="btn btn-primary px-4 bil-header-btn" onClick={() => setShowGenerate(true)}>
          <i className="bi bi-lightning-fill me-2"></i>{t('billing.generateMonthlyBills')}
        </button>
      </div>

      {/* ── Summary Cards ──────────────────────── */}
      <div className="row g-3 mb-4">
        {[
          { icon: 'bi-receipt-cutoff',   label: t('billing.totalBills'),      value: total,                     color: '#ea580c', bg: '#fff7ed' },
          { icon: 'bi-currency-rupee',   label: t('billing.totalAmount'),     value: `₹${totalAmount.toFixed(0)}`, color: '#6f42c1', bg: '#f3eeff' },
          { icon: 'bi-cash-stack',       label: t('billing.collected'),       value: `₹${totalPaid.toFixed(0)}`,   color: '#198754', bg: '#ecfdf5' },
          { icon: 'bi-exclamation-circle',label: t('billing.outstanding'),    value: `₹${outstanding.toFixed(0)}`, color: '#dc3545', bg: '#fff1f2' },
        ].map(s => (
          <div key={s.label} className="col-6 col-md-3">
            <div className="card border-0 shadow-sm h-100">
              <div className="card-body d-flex align-items-center gap-3 py-3">
                <div className="bil-stat-icon rounded-3 d-flex align-items-center justify-content-center flex-shrink-0"
                  style={{ width: 50, height: 50, background: s.color }}>
                  <i className={`bi ${s.icon} fs-4 text-white`}></i>
                </div>
                <div>
                  <div className="bil-stat-value fw-bold fs-4 lh-1">{s.value}</div>
                  <div className="text-muted small">{s.label}</div>
                </div>
              </div>
            </div>
          </div>
        ))}
      </div>

      {/* ── Tabs ────────────────────────────────── */}
      <ul className="nav nav-tabs mb-3">
        <li className="nav-item">
          <button className={`nav-link d-flex align-items-center gap-2 ${activeTab === 'records' ? 'active fw-semibold' : 'text-muted'}`}
            onClick={() => setActiveTab('records')}>
            <i className="bi bi-receipt"></i> {t('billing.billRecords')}
          </button>
        </li>
        <li className="nav-item">
          <button className={`nav-link d-flex align-items-center gap-2 ${activeTab === 'print' ? 'active fw-semibold' : 'text-muted'}`}
            onClick={() => setActiveTab('print')}>
            <i className="bi bi-printer"></i> {t('billing.printBills')}
          </button>
        </li>
      </ul>

      {activeTab === 'print' && <PrintBillsSection />}

      {/* ── Bills Table ─────────────────────────── */}
      {activeTab === 'records' && <div className="card border-0 shadow-sm">
        {/* Toolbar */}
        <div className="card-header bg-white py-3 d-flex align-items-center gap-2 flex-wrap bil-toolbar">
          <h6 className="mb-0 fw-semibold me-auto">
            <i className="bi bi-receipt me-2 text-primary"></i>{t('billing.billRecords')}
          </h6>
          {/* Month filter */}
          <input type="month" className="form-control form-control-sm" style={{ maxWidth: 160 }}
            value={filterMonth} onChange={e => setFilter(() => setFilterMonth(e.target.value))}
            placeholder="Filter month" />
          {/* Status filter */}
          <select className="form-select form-select-sm" style={{ maxWidth: 150 }}
            value={filterStatus} onChange={e => setFilter(() => setFilterStatus(e.target.value))}>
            <option value="">{t('common.allStatuses')}</option>
            {STATUS_LIST.map(s => (
              <option key={s} value={s}>{STATUS_META[s]?.labelKey ? t(STATUS_META[s].labelKey) : s}</option>
            ))}
          </select>
          {/* Bulk WhatsApp send — only bills still 'generated' for the filtered month */}
          <button className="btn btn-sm d-flex align-items-center gap-1 text-white"
            style={{ background: '#25d366', borderColor: '#25d366' }}
            onClick={handleBulkSendBills} disabled={bulkSendLoading} title={t('billing.bulkSendTooltip')}>
            {bulkSendLoading
              ? <span className="spinner-border spinner-border-sm"></span>
              : <><i className="bi bi-whatsapp"></i> {t('billing.bulkSendBills')}</>}
          </button>
          {/* Email every customer a link to view their invoice */}
          <button className="btn btn-sm d-flex align-items-center gap-1 text-white"
            style={{ background: '#c2410c', borderColor: '#c2410c' }}
            onClick={() => setShowEmail(true)} title="Email customers a link to view their invoice">
            <i className="bi bi-envelope-paper-fill"></i> Email Invoices
          </button>
          {(filterMonth || filterStatus) && (
            <button className="btn btn-sm btn-outline-secondary"
              onClick={() => { setFilter(() => { setFilterMonth(''); setFilterStatus('') }) }}>
              <i className="bi bi-x-circle me-1"></i>{t('billing.clear')}
            </button>
          )}
        </div>

        <div className="card-body p-0">
          {isLoading ? (
            <div className="text-center py-5">
              <div className="spinner-border text-primary" role="status"></div>
              <p className="mt-2 text-muted small">{t('billing.loadingBills')}</p>
            </div>
          ) : bills.length === 0 ? (
            <div className="text-center py-5">
              <i className="bi bi-receipt fs-1 text-muted d-block mb-2"></i>
              <p className="text-muted mb-1">{t('billing.noBillsFound')}</p>
              <small className="text-muted">{t('billing.generateForMonth')}</small>
            </div>
          ) : (
            <>
            <div className="table-responsive bil-table-wrap">
              <table className="table table-hover align-middle mb-0">
                <thead className="table-light">
                  <tr>
                    <th className="ps-4">#</th>
                    <th>{t('customers.colCustomer')}</th>
                    <th className="text-center">{t('billing.colMonth')}</th>
                    <th className="text-center">{t('billing.colLitres')}</th>
                    <th className="text-end">{t('common.total')}</th>
                    <th className="text-end">{t('billing.colPaid')}</th>
                    <th className="text-end">{t('billing.colOutstanding')}</th>
                    <th className="text-center">{t('billing.colDueDate')}</th>
                    <th className="text-center">{t('common.status')}</th>
                    <th className="text-center" style={{ width: 130 }}>{t('common.actions')}</th>
                  </tr>
                </thead>
                <tbody>
                  {bills.map((bill, idx) => {
                    const isPaid     = bill.status === 'paid'
                    const isPartial  = bill.status === 'partially_paid'
                    const outstanding = Number(bill.outstanding_balance || 0)
                    const initials   = bill.customer?.user?.name?.charAt(0)?.toUpperCase() ?? '?'

                    return (
                      <tr key={bill.id}>
                        <td className="ps-4 text-muted small">{idx + 1}</td>

                        {/* Customer */}
                        <td>
                          <div className="d-flex align-items-center gap-2">
                            <div className="rounded-circle d-flex align-items-center justify-content-center text-white fw-bold flex-shrink-0"
                              style={{ width: 36, height: 36, fontSize: 14,
                                background: isPaid ? '#198754' : outstanding > 0 ? '#dc3545' : '#ea580c' }}>
                              {initials}
                            </div>
                            <div>
                              <div className="fw-semibold" style={{ fontSize: 14 }}>
                                {bill.customer?.user?.name}
                              </div>
                              <div className="text-muted small">{bill.customer?.user?.phone}</div>
                            </div>
                          </div>
                        </td>

                        {/* Month */}
                        <td className="text-center">
                          <span className="badge bg-light text-dark border fw-semibold px-2 py-1">
                            <i className="bi bi-calendar3 me-1 text-muted"></i>
                            {bill.billing_month}
                          </span>
                        </td>

                        {/* Litres */}
                        <td className="text-center">
                          <div className="d-flex flex-column align-items-center gap-1">
                            <span className="badge bg-info-subtle text-info border border-info-subtle px-2">
                              <i className="bi bi-droplet me-1"></i>{Number(bill.total_liters).toFixed(1)} L
                            </span>
                            <div className="d-flex gap-1">
                              {Number(bill.cow_liters) > 0 && (
                                <span className="badge px-1" style={{ background: '#fef9c3', color: '#92400e', border: '1px solid #fde68a', fontSize: 10 }}>
                                  🐄 {Number(bill.cow_liters).toFixed(1)}L
                                </span>
                              )}
                              {Number(bill.buffalo_liters) > 0 && (
                                <span className="badge px-1" style={{ background: '#ede9fe', color: '#5b21b6', border: '1px solid #ddd6fe', fontSize: 10 }}>
                                  🐃 {Number(bill.buffalo_liters).toFixed(1)}L
                                </span>
                              )}
                            </div>
                          </div>
                        </td>

                        {/* Total */}
                        <td className="text-end fw-bold">₹{Number(bill.grand_total).toFixed(0)}</td>

                        {/* Paid */}
                        <td className="text-end fw-semibold text-success">
                          ₹{Number(bill.paid_amount).toFixed(0)}
                        </td>

                        {/* Outstanding */}
                        <td className="text-end fw-bold"
                          style={{ color: outstanding > 0 ? '#dc3545' : '#198754' }}>
                          {outstanding > 0 ? `₹${outstanding.toFixed(0)}` : <i className="bi bi-check2 text-success"></i>}
                        </td>

                        {/* Due date */}
                        <td className="text-center">
                          <small className="text-muted">
                            {bill.due_date ? String(bill.due_date).slice(0, 10) : '—'}
                          </small>
                        </td>

                        {/* Status */}
                        <td className="text-center">
                          <StatusBadge status={bill.status} />
                        </td>

                        {/* Actions */}
                        <td className="text-center">
                          <div className="d-flex justify-content-center gap-1">
                            <button className="btn btn-sm btn-outline-primary" title={t("billing.viewBill")}
                              onClick={() => navigate(`/admin/billing/${bill.id}`)}>
                              <i className="bi bi-eye"></i>
                            </button>
                            <button className="btn btn-sm btn-outline-secondary" title={t('billing.viewInvoice')}
                              onClick={() => handleViewInvoice(bill.id)}
                              disabled={invoiceLoadingId === bill.id}>
                              {invoiceLoadingId === bill.id
                                ? <span className="spinner-border spinner-border-sm"></span>
                                : <i className="bi bi-receipt"></i>}
                            </button>
                            <button className="btn btn-sm text-white" style={{ background: '#25d366' }} title="Send invoice link on WhatsApp"
                              onClick={() => sendWhatsApp(bill)}>
                              <i className="bi bi-whatsapp"></i>
                            </button>
                            {bill.status === 'generated' && (
                              <button className="btn btn-sm btn-outline-success" title={t("billing.sendToCustomer")}
                                onClick={() => sendMutation.mutate(bill.id)}
                                disabled={sendMutation.isPending}>
                                <i className="bi bi-send"></i>
                              </button>
                            )}
                            {outstanding > 0 && (
                              <button className="btn btn-sm text-white" title={t("billing.waReminderTooltip")}
                                style={{ background: '#25d366', borderColor: '#25d366' }}
                                onClick={() => waReminderMutation.mutate(bill.id)}
                                disabled={waReminderMutation.isPending && waReminderMutation.variables === bill.id}>
                                <i className="bi bi-whatsapp"></i>
                              </button>
                            )}
                          </div>
                        </td>
                      </tr>
                    )
                  })}
                </tbody>
              </table>
            </div>

            {/* Mobile cards */}
            <div className="bil-cards" style={{ display: 'none' }}>
              {bills.map((bill, idx) => {
                const isPaid     = bill.status === 'paid'
                const outstanding = Number(bill.outstanding_balance || 0)
                const initials   = bill.customer?.user?.name?.charAt(0)?.toUpperCase() ?? '?'

                return (
                  <div key={bill.id} className="border-bottom px-3 py-3"
                    onClick={() => navigate(`/admin/billing/${bill.id}`)} style={{ cursor: 'pointer' }}>
                    <div className="d-flex align-items-center gap-2 mb-2">
                      <div className="rounded-circle d-flex align-items-center justify-content-center text-white fw-bold flex-shrink-0"
                        style={{ width: 36, height: 36, fontSize: 14,
                          background: isPaid ? '#198754' : outstanding > 0 ? '#dc3545' : '#ea580c' }}>
                        {initials}
                      </div>
                      <div className="flex-grow-1">
                        <div className="fw-semibold" style={{ fontSize: 14 }}>{bill.customer?.user?.name}</div>
                        <div className="text-muted small">{bill.customer?.user?.phone}</div>
                      </div>
                      <StatusBadge status={bill.status} />
                    </div>
                    <div className="d-flex flex-wrap gap-2 mb-2">
                      <span className="badge bg-light text-dark border fw-semibold px-2 py-1">
                        <i className="bi bi-calendar3 me-1 text-muted"></i>{bill.billing_month}
                      </span>
                      <span className="badge bg-info-subtle text-info border border-info-subtle px-2">
                        <i className="bi bi-droplet me-1"></i>{Number(bill.total_liters).toFixed(1)} L
                      </span>
                      <span className="text-muted small">
                        {t('billing.dueLabel', { date: bill.due_date ? String(bill.due_date).slice(0, 10) : '—' })}
                      </span>
                    </div>
                    <div className="d-flex justify-content-between align-items-center">
                      <div className="d-flex gap-3">
                        <div>
                          <div className="text-muted" style={{ fontSize: 11 }}>{t('common.total')}</div>
                          <div className="fw-bold">₹{Number(bill.grand_total).toFixed(0)}</div>
                        </div>
                        <div>
                          <div className="text-muted" style={{ fontSize: 11 }}>{t('billing.colPaid')}</div>
                          <div className="fw-semibold text-success">₹{Number(bill.paid_amount).toFixed(0)}</div>
                        </div>
                        <div>
                          <div className="text-muted" style={{ fontSize: 11 }}>{t('billing.colOutstanding')}</div>
                          <div className="fw-bold" style={{ color: outstanding > 0 ? '#dc3545' : '#198754' }}>
                            {outstanding > 0 ? `₹${outstanding.toFixed(0)}` : <i className="bi bi-check2"></i>}
                          </div>
                        </div>
                      </div>
                      <div className="d-flex gap-1" onClick={e => e.stopPropagation()}>
                        <button className="btn btn-sm btn-outline-primary" title={t("billing.viewBill")}
                          onClick={() => navigate(`/admin/billing/${bill.id}`)}>
                          <i className="bi bi-eye"></i>
                        </button>
                        <button className="btn btn-sm btn-outline-secondary" title={t('billing.viewInvoice')}
                          onClick={() => handleViewInvoice(bill.id)}
                          disabled={invoiceLoadingId === bill.id}>
                          {invoiceLoadingId === bill.id
                            ? <span className="spinner-border spinner-border-sm"></span>
                            : <i className="bi bi-receipt"></i>}
                        </button>
                        <button className="btn btn-sm text-white" style={{ background: '#25d366' }} title="Send invoice link on WhatsApp"
                          onClick={() => sendWhatsApp(bill)}>
                          <i className="bi bi-whatsapp"></i>
                        </button>
                        {bill.status === 'generated' && (
                          <button className="btn btn-sm btn-outline-success" title={t("billing.sendToCustomer")}
                            onClick={() => sendMutation.mutate(bill.id)}
                            disabled={sendMutation.isPending}>
                            <i className="bi bi-send"></i>
                          </button>
                        )}
                        {outstanding > 0 && (
                          <button className="btn btn-sm text-white" title={t("billing.waReminderTooltipShort")}
                            style={{ background: '#25d366', borderColor: '#25d366' }}
                            onClick={() => waReminderMutation.mutate(bill.id)}
                            disabled={waReminderMutation.isPending && waReminderMutation.variables === bill.id}>
                            <i className="bi bi-whatsapp"></i>
                          </button>
                        )}
                      </div>
                    </div>
                  </div>
                )
              })}
            </div>
            </>
          )}
        </div>

        {total > 0 && (
          <>
            <Pagination currentPage={curPage} lastPage={lastPage} onPageChange={setPage} />
            <div className="card-footer bg-white text-muted small py-2 px-4">
              {t('billing.showingRange', { from: (curPage - 1) * 25 + 1, to: Math.min(curPage * 25, total), total })}
            </div>
          </>
        )}
      </div>}

      {/* ── Generate Modal ──────────────────────── */}
      {showGenerate && (
        <GenerateBillsModal
          onClose={() => setShowGenerate(false)}
          onGenerate={generateMutation.mutate}
          loading={generateMutation.isPending}
        />
      )}
      {showEmail && <EmailInvoicesModal defaultMonth={filterMonth} onClose={() => setShowEmail(false)} />}
    </>
  )
}
