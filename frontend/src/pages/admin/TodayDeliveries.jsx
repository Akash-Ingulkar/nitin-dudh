import { useState } from 'react'
import { useQuery, useQueryClient } from '@tanstack/react-query'
import { useTranslation } from 'react-i18next'
import { reportApi, employeeApi, productSaleApi } from '../../services/api'
import CustomerProducts from '../../components/employee/CustomerProducts'
import { toast } from 'react-toastify'
import { format } from 'date-fns'

/* ── Status config ────────────────────────────────────────── */
const STATUS = {
  completed: { labelKey: 'reports.deliveredStatus', bg: '#ecfdf5', color: '#059669', icon: 'bi-check2-circle' },
  pending:   { labelKey: 'common.pending',           bg: '#fffbeb', color: '#d97706', icon: 'bi-hourglass-split' },
  failed:    { labelKey: 'common.failed',            bg: '#fff1f2', color: '#dc2626', icon: 'bi-x-circle'       },
  skipped:   { labelKey: 'monthDeliveries.cancelled', bg: '#f1f5f9', color: '#475569', icon: 'bi-slash-circle'  },
}

function StatCard({ icon, label, value, color, bg, unit }) {
  return (
    <div className="col-6 col-md-3 col-xl">
      <div className="card border-0 shadow-sm h-100" style={{ borderRadius: 16 }}>
        <div className="card-body d-flex align-items-center gap-3 py-3">
          <div className="tdy-stat-icon rounded-3 d-flex align-items-center justify-content-center text-white flex-shrink-0"
            style={{ width: 50, height: 50, background: color }}>
            <i className={`bi ${icon} fs-4`}></i>
          </div>
          <div>
            <div className="tdy-stat-value fw-bold lh-1 mb-1" style={{ fontSize: 24 }}>
              {value}{unit && <small style={{ fontSize: 14, fontWeight: 400, color: '#94a3b8' }}> {unit}</small>}
            </div>
            <div className="text-muted small">{label}</div>
          </div>
        </div>
      </div>
    </div>
  )
}

/* ── Edit Delivery modal (admin-only — any date, no stock restriction) ──── */
/* ── Extra products a customer took that day (ghee, paneer…) ── */
export function ProductChips({ sales, compact }) {
  if (!sales?.length) return compact ? null : <span className="text-muted small">—</span>
  const total = sales.reduce((s, x) => s + Number(x.amount), 0)
  return (
    <div className={`d-flex flex-column gap-1 ${compact ? 'align-items-start' : 'align-items-center'}`}>
      <div className="d-flex flex-wrap gap-1" style={{ justifyContent: compact ? 'flex-start' : 'center' }}>
        {sales.map(x => (
          <span key={x.id} className="badge fw-semibold" title={`${x.product_name} (${x.unit}) × ${Number(x.quantity)} = ₹${Number(x.amount)}`}
            style={{ background: '#fff7ed', color: '#9a3412', border: '1px solid #fed7aa', fontSize: 11 }}>
            {x.product_name} × {Number(x.quantity)}
          </span>
        ))}
      </div>
      <span className="fw-bold small" style={{ color: '#c2410c' }}>₹{total.toLocaleString('en-IN')}</span>
    </div>
  )
}

export function EditDeliveryModal({ delivery: d, onClose, onSaved, pendingAsDelivered = false }) {
  const { t } = useTranslation()
  // customer's regular daily amount: the litres planned for this delivery, else their subscription
  const plannedCow = Number(d.cow_liters) || 0
  const plannedBuf = Number(d.buffalo_liters) || 0
  const regularCow = plannedCow + plannedBuf > 0 ? plannedCow : Number(d.customer?.cow_liters) || 0
  const regularBuf = plannedCow + plannedBuf > 0 ? plannedBuf : Number(d.customer?.buffalo_liters) || 0
  // pending & nothing entered yet → pre-fill the regular amount; otherwise show exactly what was recorded
  const recorded = d.status !== 'pending' || Number(d.delivered_cow_liters) + Number(d.delivered_buffalo_liters) > 0
  const initial = (deliv, regular) => recorded ? (Number(deliv) > 0 ? String(Number(deliv)) : '') : (regular > 0 ? String(regular) : '')
  const [cow, setCow]       = useState(initial(d.delivered_cow_liters, regularCow))
  const [buffalo, setBuffalo] = useState(initial(d.delivered_buffalo_liters, regularBuf))
  const [status, setStatus] = useState(pendingAsDelivered && d.status === 'pending' ? 'completed' : d.status)
  const [notes, setNotes]   = useState(d.notes ?? '')
  const [saving, setSaving] = useState(false)

  const custName = d.customer?.user?.name ?? '—'

  // ── extra products (ghee, paneer…) for this customer on this date — saved immediately, added to the monthly bill
  const queryClient = useQueryClient()
  const saleDate = String(d.delivery_date).slice(0, 10)
  const salesKey = ['admin-product-sales', { date: saleDate, customer_id: d.customer_id }]
  const { data: salesData } = useQuery({
    queryKey: salesKey,
    queryFn: () => productSaleApi.list({ date: saleDate, customer_id: d.customer_id }).then(r => r.data),
  })
  const refreshSales = () => queryClient.invalidateQueries({ queryKey: ['admin-product-sales'] })
  const addSale    = async (payload) => { await productSaleApi.create(payload); refreshSales() }
  const removeSale = async (id)      => { await productSaleApi.delete(id); refreshSales() }

  const handleSave = async (e) => {
    e.preventDefault()
    setSaving(true)
    try {
      const res = await reportApi.updateDelivery(d.id, {
        delivered_cow_liters: Number(cow || 0),
        delivered_buffalo_liters: Number(buffalo || 0),
        status,
        notes: notes.trim() || null,
      })
      toast.success(t('todayDeliveries.editModal.toastSaved'))
      if (res.data?.bill_warning) toast.warning(res.data.bill_warning)
      onSaved()
    } catch (err) {
      toast.error(err.response?.data?.message || t('todayDeliveries.editModal.toastFailed'))
    } finally {
      setSaving(false)
    }
  }

  return (
    <div className="modal show d-block" style={{ background: 'rgba(0,0,0,0.5)', zIndex: 1055 }} tabIndex="-1">
      <div className="modal-dialog modal-dialog-centered">
        <div className="modal-content border-0 shadow-lg" style={{ borderRadius: 12 }}>

          <div className="modal-header border-0 text-white p-4"
            style={{ background: 'linear-gradient(135deg, #9a3412 0%, #c2410c 100%)' }}>
            <div>
              <h5 className="modal-title mb-0 fw-bold">
                <i className="bi bi-pencil-square me-2"></i>{t('todayDeliveries.editModal.title')}
              </h5>
              <small className="opacity-75">
                {custName} · {format(new Date(String(d.delivery_date).slice(0, 10) + 'T00:00:00'), 'dd MMM yyyy')}
              </small>
            </div>
            <button type="button" className="btn-close btn-close-white ms-auto" onClick={onClose} disabled={saving}></button>
          </div>

          <form onSubmit={handleSave}>
            <div className="modal-body p-4" style={{ maxHeight: '70vh', overflowY: 'auto' }}>
              <div className="row g-3 mb-3">
                <div className="col-6">
                  <label className="form-label small fw-semibold">{t('todayDeliveries.editModal.cowLiters')}</label>
                  <div className="input-group">
                    <span className="input-group-text">🐄</span>
                    <input type="number" min="0" step="0.5" className="form-control" placeholder="0" value={cow} onChange={e => setCow(e.target.value)} />
                  </div>
                  <div className="form-text small d-flex align-items-center gap-2">
                    {t('todayDeliveries.editModal.regular', { n: regularCow })}
                    {regularCow > 0 && String(regularCow) !== cow && (
                      <button type="button" className="btn btn-link btn-sm p-0" onClick={() => setCow(String(regularCow))}>{t('todayDeliveries.editModal.useRegular')}</button>
                    )}
                  </div>
                </div>
                <div className="col-6">
                  <label className="form-label small fw-semibold">{t('todayDeliveries.editModal.buffaloLiters')}</label>
                  <div className="input-group">
                    <span className="input-group-text">🐃</span>
                    <input type="number" min="0" step="0.5" className="form-control" placeholder="0" value={buffalo} onChange={e => setBuffalo(e.target.value)} />
                  </div>
                  <div className="form-text small d-flex align-items-center gap-2">
                    {t('todayDeliveries.editModal.regular', { n: regularBuf })}
                    {regularBuf > 0 && String(regularBuf) !== buffalo && (
                      <button type="button" className="btn btn-link btn-sm p-0" onClick={() => setBuffalo(String(regularBuf))}>{t('todayDeliveries.editModal.useRegular')}</button>
                    )}
                  </div>
                </div>
              </div>

              <div className="mb-3">
                <label className="form-label small fw-semibold">{t('common.status')}</label>
                <select className="form-select" value={status} onChange={e => setStatus(e.target.value)}>
                  <option value="pending">{t('common.pending')}</option>
                  <option value="completed">{t('common.completed')}</option>
                  <option value="failed">{t('common.failed')}</option>
                  <option value="skipped">{t('monthDeliveries.cancelled')}</option>
                </select>
              </div>

              <div className="mb-1">
                <label className="form-label small fw-semibold">{t('common.notes')}</label>
                <textarea className="form-control" rows={2} value={notes} onChange={e => setNotes(e.target.value)} />
              </div>

              {/* Extra products for this customer & date */}
              <div className="mt-3 border rounded-3 overflow-hidden" style={{ borderColor: '#fed7aa' }}>
                <CustomerProducts
                  customerId={d.customer_id}
                  customerName={custName}
                  sales={salesData?.sales ?? []}
                  date={saleDate}
                  canAdd
                  onAdd={addSale}
                  onRemove={removeSale}
                />
              </div>

              <div className="alert alert-info small d-flex align-items-start gap-2 mt-3 mb-0 py-2">
                <i className="bi bi-info-circle-fill mt-1 flex-shrink-0"></i>
                <div>{t('todayDeliveries.editModal.hint')}</div>
              </div>
            </div>

            <div className="modal-footer bg-light border-top px-4 py-3">
              <button type="button" className="btn btn-outline-secondary" onClick={onClose} disabled={saving}>{t('common.cancel')}</button>
              <button type="submit" className="btn btn-primary" disabled={saving}>
                {saving
                  ? <><span className="spinner-border spinner-border-sm me-2"></span>{t('common.saving')}</>
                  : <><i className="bi bi-check2 me-2"></i>{t('common.save')}</>}
              </button>
            </div>
          </form>

        </div>
      </div>
    </div>
  )
}

export default function TodayDeliveriesPage() {
  const { t } = useTranslation()
  const [date, setDate]         = useState(format(new Date(), 'yyyy-MM-dd'))
  const [status, setStatus]     = useState('')
  const [empFilter, setEmpFilter] = useState('')
  const [search, setSearch]     = useState('')
  const [editDelivery, setEditDelivery] = useState(null)
  const queryClient = useQueryClient()

  const { data, isLoading } = useQuery({
    queryKey: ['admin-deliveries', date, status, empFilter, search],
    queryFn: () => reportApi.deliveries({ date, status, employee_id: empFilter, search }).then(r => r.data),
    refetchInterval: 30000,
  })

  const { data: empData } = useQuery({
    queryKey: ['employees-filter'],
    queryFn: () => employeeApi.list({ per_page: 100 }).then(r => r.data),
  })

  // extra products sold on this date — refreshed whenever the edit window adds/removes one
  const { data: daySales } = useQuery({
    queryKey: ['admin-product-sales', { date }],
    queryFn: () => productSaleApi.list({ date }).then(r => r.data),
    refetchInterval: 30000,
  })
  const salesByCustomer = (daySales?.sales ?? []).reduce((m, x) => ((m[x.customer_id] ??= []).push(x), m), {})

  const deliveries = data?.deliveries ?? []
  // bulk 'deliver all' for the pending rows currently shown (respects search / employee / status filters)
  const pendingInList = deliveries.filter(d => d.status === 'pending')
  const [confirmBulk, setConfirmBulk] = useState(false)
  const [bulkSaving, setBulkSaving]   = useState(false)
  const deliverAll = async () => {
    setBulkSaving(true)
    try {
      const res = await reportApi.bulkComplete(pendingInList.map(d => d.id))
      const { completed, skipped, bill_warning } = res.data
      if (completed > 0) toast.success(t('todayDeliveries.deliverAllDone', { n: completed }))
      if (skipped?.length) toast.warning(t('todayDeliveries.deliverAllSkipped', { n: skipped.length, names: skipped.join(', ') }))
      if (bill_warning) toast.warning(bill_warning)
      queryClient.invalidateQueries({ queryKey: ['admin-deliveries'] })
    } catch (e) {
      toast.error(e.response?.data?.message || t('todayDeliveries.editModal.toastFailed'))
    } finally { setBulkSaving(false); setConfirmBulk(false) }
  }
  const summary    = data?.summary    ?? {}
  const employees  = empData?.data    ?? []

  const pct = summary.total > 0
    ? Math.round((summary.completed / summary.total) * 100)
    : 0

  const toLocal = (ts) => {
    if (!ts) return null
    const s = ts.includes('Z') || ts.includes('+') ? ts : ts.trim().replace(' ', 'T') + 'Z'
    return new Date(s)
  }

  const computeRow = (d) => {
    const st        = STATUS[d.status] ?? STATUS.pending
    const custName  = d.customer?.user?.name  ?? '—'
    const custPhone = d.customer?.user?.phone ?? '—'
    const empName   = d.employee?.user?.name  ?? '—'
    const initials  = custName.charAt(0).toUpperCase()
    const delivTime = d.delivered_at
      ? toLocal(d.delivered_at)?.toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit' })
      : '—'
    return { st, custName, custPhone, empName, initials, delivTime }
  }

  return (
    <>
      {/* ── Mobile responsive overrides ───────────────────── */}
      <style>{`
        @media (max-width: 767.98px) {
          .tdy-header-date { max-width: 100% !important; width: 100%; }
          .tdy-toolbar { flex-direction: column; align-items: stretch !important; }
          .tdy-toolbar > * { max-width: 100% !important; width: 100%; }
          .tdy-table-wrap { display: none; }
          .tdy-cards { display: block !important; }
          .row.g-3 > [class*="col-"] { align-self: flex-start; }
          .tdy-stat-icon { width: 40px !important; height: 40px !important; }
          .tdy-stat-icon i { font-size: 1.1rem !important; }
          .tdy-stat-value { font-size: 18px !important; }
        }
        @media (min-width: 768px) {
          .tdy-cards { display: none; }
        }
      `}</style>

      {/* ── Page Header ─────────────────────────────────── */}
      <div className="d-flex align-items-center justify-content-between mb-4 flex-wrap gap-3">
        <div>
          <h4 className="mb-1 fw-bold">{t('nav.todayDeliveries')}</h4>
          <nav aria-label="breadcrumb">
            <ol className="breadcrumb mb-0">
              <li className="breadcrumb-item"><a href="/admin/dashboard"><i className="bi bi-house-door"></i></a></li>
              <li className="breadcrumb-item active">{t('nav.todayDeliveries')}</li>
            </ol>
          </nav>
        </div>
        <div className="d-flex gap-2 align-items-center flex-wrap tdy-header-date">
        <a href="/admin/month-deliveries" className="btn btn-outline-primary">
          <i className="bi bi-calendar2-week me-1"></i>{t('nav.monthDeliveries')}
        </a>
        <input
          type="date"
          className="form-control"
          style={{ maxWidth: 180 }}
          value={date}
          onChange={e => setDate(e.target.value)}
        />
        </div>
      </div>

      {/* ── Summary Cards ────────────────────────────────── */}
      <div className="row g-3 mb-4">
        <StatCard icon="bi-truck-front-fill"    label={t('reports.totalDeliveries')}  value={summary.total     ?? 0} color="#9a3412" />
        <StatCard icon="bi-check2-all"          label={t('common.completed')}         value={summary.completed ?? 0} color="#059669" />
        <StatCard icon="bi-hourglass-split"     label={t('common.pending')}           value={summary.pending   ?? 0} color="#d97706" />
        <StatCard icon="bi-x-circle-fill"       label={t('common.failed')}            value={summary.failed    ?? 0} color="#dc2626" />
        <StatCard icon="bi-droplet-fill"        label={t('dashboard.litresDelivered')}  value={Number(summary.total_delivered ?? 0).toFixed(1)} unit="L" color="#0d9488" />
        <StatCard icon="bi-droplet-half"        label={t('todayDeliveries.cowDelivered')}     value={Number(summary.total_cow_delivered ?? 0).toFixed(1)} unit="L" color="#ca8a04" />
        <StatCard icon="bi-droplet"             label={t('todayDeliveries.buffaloDelivered')} value={Number(summary.total_buffalo_delivered ?? 0).toFixed(1)} unit="L" color="#7c3aed" />
      </div>

      {/* ── Progress bar ─────────────────────────────────── */}
      <div className="card border-0 shadow-sm mb-4" style={{ borderRadius: 16 }}>
        <div className="card-body py-3">
          <div className="d-flex align-items-center justify-content-between mb-2">
            <span className="fw-semibold small">
              {t('todayDeliveries.deliveryProgress', { date: format(new Date(date + 'T00:00:00'), 'EEEE, dd MMMM yyyy') })}
            </span>
            <span className="fw-bold" style={{ color: pct === 100 ? '#059669' : '#9a3412' }}>
              {summary.completed ?? 0} / {summary.total ?? 0} &nbsp;({pct}%)
            </span>
          </div>
          <div className="progress" style={{ height: 10, borderRadius: 6 }}>
            <div
              className={`progress-bar ${pct === 100 ? 'bg-success' : 'bg-primary'}`}
              style={{ width: `${pct}%`, borderRadius: 6, transition: 'width .6s' }}
            ></div>
          </div>
        </div>
      </div>

      {/* ── Deliveries Table ─────────────────────────────── */}
      <div className="card border-0 shadow-sm" style={{ borderRadius: 16 }}>
        {/* Toolbar */}
        <div className="card-header bg-white py-3 d-flex align-items-center gap-2 flex-wrap tdy-toolbar" style={{ borderRadius: '16px 16px 0 0' }}>
          <h6 className="mb-0 fw-semibold me-auto">
            <i className="bi bi-list-ul me-2 text-primary"></i>
            {t('todayDeliveries.deliveryRecords')} <span className="badge bg-primary-subtle text-primary ms-1">{deliveries.length}</span>
          </h6>

          {/* Search */}
          <div className="input-group" style={{ maxWidth: 220 }}>
            <span className="input-group-text bg-light"><i className="bi bi-search text-muted"></i></span>
            <input type="text" className="form-control form-control-sm"
              placeholder={t('todayDeliveries.searchCustomer')}
              value={search}
              onChange={e => setSearch(e.target.value)} />
          </div>

          {/* Employee filter */}
          <select className="form-select form-select-sm" style={{ maxWidth: 170 }}
            value={empFilter} onChange={e => setEmpFilter(e.target.value)}>
            <option value="">{t('todayDeliveries.allEmployees')}</option>
            {employees.map(e => (
              <option key={e.id} value={e.id}>{e.user?.name}</option>
            ))}
          </select>

          {/* Status filter */}
          <select className="form-select form-select-sm" style={{ maxWidth: 140 }}
            value={status} onChange={e => setStatus(e.target.value)}>
            <option value="">{t('common.allStatuses')}</option>
            <option value="pending">{t('common.pending')}</option>
            <option value="completed">{t('common.completed')}</option>
            <option value="failed">{t('common.failed')}</option>
          </select>

          {(search || status || empFilter) && (
            <button className="btn btn-sm btn-outline-secondary"
              onClick={() => { setSearch(''); setStatus(''); setEmpFilter('') }}>
              <i className="bi bi-x-circle me-1"></i>{t('billing.clear')}
            </button>
          )}

          {/* Mark every pending delivery in this list as delivered (planned litres) */}
          {pendingInList.length > 0 && (
            <button className="btn btn-sm btn-success fw-semibold d-flex align-items-center gap-1"
              onClick={() => setConfirmBulk(true)} disabled={bulkSaving}>
              {bulkSaving ? <span className="spinner-border spinner-border-sm"></span> : <i className="bi bi-check2-all"></i>}
              {t('todayDeliveries.deliverAll', { n: pendingInList.length })}
            </button>
          )}
        </div>

        {confirmBulk && (
          <div className="modal show d-block" style={{ background: 'rgba(0,0,0,0.5)', zIndex: 1055 }} tabIndex="-1">
            <div className="modal-dialog modal-dialog-centered" style={{ maxWidth: 460 }}>
              <div className="modal-content border-0 shadow-lg" style={{ borderRadius: 14 }}>
                <div className="modal-body p-4 text-center">
                  <div className="rounded-circle mx-auto d-flex align-items-center justify-content-center mb-3" style={{ width: 60, height: 60, background: '#dcfce7' }}>
                    <i className="bi bi-check2-all text-success fs-2"></i>
                  </div>
                  <h5 className="fw-bold mb-2">{t('todayDeliveries.deliverAllTitle', { n: pendingInList.length })}</h5>
                  <p className="text-muted small mb-0">{t('todayDeliveries.deliverAllBody')}</p>
                </div>
                <div className="modal-footer border-0 justify-content-center gap-2 pb-4">
                  <button className="btn btn-outline-secondary px-4" onClick={() => setConfirmBulk(false)} disabled={bulkSaving}>{t('common.cancel')}</button>
                  <button className="btn btn-success px-4" onClick={deliverAll} disabled={bulkSaving}>
                    {bulkSaving ? <><span className="spinner-border spinner-border-sm me-2"></span>{t('common.saving')}</> : <><i className="bi bi-check2-all me-1"></i>{t('todayDeliveries.deliverAllConfirm')}</>}
                  </button>
                </div>
              </div>
            </div>
          </div>
        )}

        <div className="card-body p-0">
          {isLoading ? (
            <div className="text-center py-5">
              <div className="spinner-border text-primary" role="status"></div>
              <p className="mt-2 text-muted small">{t('todayDeliveries.loadingDeliveries')}</p>
            </div>
          ) : deliveries.length === 0 ? (
            <div className="text-center py-5">
              <i className="bi bi-inbox fs-1 text-muted d-block mb-2"></i>
              <p className="text-muted">{t('todayDeliveries.noDeliveriesFound')}</p>
              <a href="/admin/allocation" className="btn btn-sm btn-primary mt-2">
                <i className="bi bi-plus-circle me-1"></i>{t('todayDeliveries.createAllocation')}
              </a>
            </div>
          ) : (
            <>
            <div className="table-responsive tdy-table-wrap">
              <table className="table table-hover align-middle mb-0">
                <thead className="table-light">
                  <tr>
                    <th className="ps-4">#</th>
                    <th>{t('customers.colCustomer')}</th>
                    <th>{t('common.phone')}</th>
                    <th>{t('common.employee')}</th>
                    <th className="text-center">{t('reports.colAllocated')}</th>
                    <th className="text-center">{t('reports.deliveredStatus')}</th>
                    <th className="text-center">{t('todayDeliveries.colExtraProducts')}</th>
                    <th className="text-center">{t('todayDeliveries.colDeliveryTime')}</th>
                    <th className="text-center">{t('common.status')}</th>
                    <th>{t('common.notes')}</th>
                    <th className="text-center">{t('common.actions')}</th>
                  </tr>
                </thead>
                <tbody>
                  {deliveries.map((d, idx) => {
                    const { st, custName, custPhone, empName, initials, delivTime } = computeRow(d)

                    return (
                      <tr key={d.id}>
                        <td className="ps-4 text-muted small">{idx + 1}</td>

                        {/* Customer */}
                        <td>
                          <div className="d-flex align-items-center gap-2">
                            <div className="rounded-circle d-flex align-items-center justify-content-center text-white fw-bold flex-shrink-0"
                              style={{ width: 36, height: 36, fontSize: 14,
                                background: d.status === 'completed' ? '#059669' : d.status === 'failed' ? '#dc2626' : '#9a3412' }}>
                              {initials}
                            </div>
                            <div>
                              <div className="fw-semibold" style={{ fontSize: 14 }}>{custName}</div>
                              <div className="text-muted" style={{ fontSize: 11 }}>{d.customer?.address ?? ''}</div>
                            </div>
                          </div>
                        </td>

                        {/* Phone */}
                        <td className="small">
                          <i className="bi bi-telephone me-1 text-muted"></i>{custPhone}
                        </td>

                        {/* Employee */}
                        <td>
                          <span className="badge bg-primary-subtle text-primary border border-primary-subtle px-2">
                            <i className="bi bi-person-badge me-1" style={{ fontSize: 11 }}></i>
                            {empName}
                          </span>
                        </td>

                        {/* Allocated */}
                        <td className="text-center">
                          <span className="text-muted small fw-semibold">{d.allocated_liters} L</span>
                        </td>

                        {/* Delivered */}
                        <td className="text-center">
                          {d.status === 'completed' ? (
                            <div className="d-flex flex-column align-items-center gap-1">
                              <span className="fw-bold text-success" style={{ fontSize: 13 }}>{Number(d.delivered_liters).toFixed(1)} L</span>
                              {(Number(d.delivered_cow_liters) > 0 || Number(d.delivered_buffalo_liters) > 0) && (
                                <div className="d-flex gap-1">
                                  {Number(d.delivered_cow_liters) > 0 && (
                                    <span className="badge px-1 py-0" style={{ background: '#fef9c3', color: '#92400e', fontSize: 10, border: '1px solid #fde68a' }}>
                                      🐄 {Number(d.delivered_cow_liters).toFixed(1)}L
                                    </span>
                                  )}
                                  {Number(d.delivered_buffalo_liters) > 0 && (
                                    <span className="badge px-1 py-0" style={{ background: '#ede9fe', color: '#5b21b6', fontSize: 10, border: '1px solid #ddd6fe' }}>
                                      🐃 {Number(d.delivered_buffalo_liters).toFixed(1)}L
                                    </span>
                                  )}
                                </div>
                              )}
                            </div>
                          ) : (
                            <span className="text-muted">—</span>
                          )}
                        </td>

                        {/* Extra products */}
                        <td className="text-center" style={{ maxWidth: 220 }}>
                          <ProductChips sales={salesByCustomer[d.customer_id]} />
                        </td>

                        {/* Delivery time */}
                        <td className="text-center">
                          {d.status === 'completed' ? (
                            <span className="badge bg-light text-dark border small">
                              <i className="bi bi-clock me-1"></i>{delivTime}
                            </span>
                          ) : (
                            <span className="text-muted small">—</span>
                          )}
                        </td>

                        {/* Status */}
                        <td className="text-center">
                          <span className="badge d-inline-flex align-items-center gap-1 px-2 py-1"
                            style={{ background: st.bg, color: st.color, border: `1px solid ${st.color}30`, fontSize: 12 }}>
                            <i className={`bi ${st.icon}`} style={{ fontSize: 11 }}></i>
                            {t(st.labelKey)}
                          </span>
                        </td>

                        {/* Notes */}
                        <td className="text-muted small" style={{ maxWidth: 150 }}>
                          {d.notes ? (
                            <span title={d.notes} style={{ display: 'block', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                              {d.notes}
                            </span>
                          ) : '—'}
                        </td>

                        {/* Actions */}
                        <td className="text-center">
                          <button className="btn btn-sm btn-outline-primary" title={t('todayDeliveries.editModal.title')}
                            onClick={() => setEditDelivery(d)}>
                            <i className="bi bi-pencil-square"></i>
                          </button>
                        </td>
                      </tr>
                    )
                  })}
                </tbody>

                {/* Footer totals */}
                {deliveries.length > 1 && (
                  <tfoot className="table-light border-top">
                    <tr className="fw-semibold">
                      <td colSpan={4} className="ps-4">{t('common.total')}</td>
                      <td className="text-center text-muted">
                        {deliveries.reduce((s, d) => s + Number(d.allocated_liters || 0), 0).toFixed(1)} L
                      </td>
                      <td className="text-center">
                        <div className="d-flex flex-column align-items-center gap-1">
                          <span className="text-success">
                            {deliveries.filter(d => d.status === 'completed').reduce((s, d) => s + Number(d.delivered_liters || 0), 0).toFixed(1)} L
                          </span>
                          <div className="d-flex gap-1">
                            <span className="badge px-1" style={{ background: '#fef9c3', color: '#92400e', fontSize: 10, border: '1px solid #fde68a' }}>
                              🐄 {deliveries.filter(d => d.status === 'completed').reduce((s, d) => s + Number(d.delivered_cow_liters || 0), 0).toFixed(1)}L
                            </span>
                            <span className="badge px-1" style={{ background: '#ede9fe', color: '#5b21b6', fontSize: 10, border: '1px solid #ddd6fe' }}>
                              🐃 {deliveries.filter(d => d.status === 'completed').reduce((s, d) => s + Number(d.delivered_buffalo_liters || 0), 0).toFixed(1)}L
                            </span>
                          </div>
                        </div>
                      </td>
                      <td className="text-center" style={{ color: '#c2410c' }}>
                        ₹{deliveries.reduce((s, d) => s + (salesByCustomer[d.customer_id] ?? []).reduce((a, x) => a + Number(x.amount), 0), 0).toLocaleString('en-IN')}
                      </td>
                      <td colSpan={4}></td>
                    </tr>
                  </tfoot>
                )}
              </table>
            </div>

            {/* ── Mobile cards ───────────────────────────── */}
            <div className="tdy-cards" style={{ display: 'none' }}>
              {deliveries.map((d, idx) => {
                const { st, custName, custPhone, empName, initials, delivTime } = computeRow(d)

                return (
                  <div key={d.id} className="border-bottom p-3">
                    <div className="d-flex align-items-center justify-content-between mb-2 gap-2">
                      <div className="d-flex align-items-center gap-2">
                        <div className="rounded-circle d-flex align-items-center justify-content-center text-white fw-bold flex-shrink-0"
                          style={{ width: 36, height: 36, fontSize: 14,
                            background: d.status === 'completed' ? '#059669' : d.status === 'failed' ? '#dc2626' : '#9a3412' }}>
                          {initials}
                        </div>
                        <div>
                          <div className="fw-semibold" style={{ fontSize: 14 }}>{custName}</div>
                          <div className="text-muted" style={{ fontSize: 11 }}>{d.customer?.address ?? ''}</div>
                        </div>
                      </div>
                      <span className="badge d-inline-flex align-items-center gap-1 px-2 py-1 flex-shrink-0"
                        style={{ background: st.bg, color: st.color, border: `1px solid ${st.color}30`, fontSize: 12 }}>
                        <i className={`bi ${st.icon}`} style={{ fontSize: 11 }}></i>
                        {t(st.labelKey)}
                      </span>
                    </div>

                    <div className="d-flex flex-wrap gap-3 small text-muted mb-2">
                      <span><i className="bi bi-telephone me-1"></i>{custPhone}</span>
                      <span><i className="bi bi-person-badge me-1"></i>{empName}</span>
                    </div>

                    <div className="d-flex flex-wrap align-items-center gap-3 small">
                      <span>{t('todayDeliveries.allocatedLabel')} <strong>{d.allocated_liters} L</strong></span>
                      {d.status === 'completed' && (
                        <span>{t('todayDeliveries.deliveredLabel')} <strong className="text-success">{Number(d.delivered_liters).toFixed(1)} L</strong></span>
                      )}
                      {delivTime !== '—' && (
                        <span><i className="bi bi-clock me-1"></i>{delivTime}</span>
                      )}
                    </div>

                    {d.status === 'completed' && (Number(d.delivered_cow_liters) > 0 || Number(d.delivered_buffalo_liters) > 0) && (
                      <div className="d-flex gap-1 mt-2">
                        {Number(d.delivered_cow_liters) > 0 && (
                          <span className="badge px-1 py-0" style={{ background: '#fef9c3', color: '#92400e', fontSize: 10, border: '1px solid #fde68a' }}>
                            🐄 {Number(d.delivered_cow_liters).toFixed(1)}L
                          </span>
                        )}
                        {Number(d.delivered_buffalo_liters) > 0 && (
                          <span className="badge px-1 py-0" style={{ background: '#ede9fe', color: '#5b21b6', fontSize: 10, border: '1px solid #ddd6fe' }}>
                            🐃 {Number(d.delivered_buffalo_liters).toFixed(1)}L
                          </span>
                        )}
                      </div>
                    )}

                    {salesByCustomer[d.customer_id]?.length > 0 && (
                      <div className="mt-2">
                        <div className="small fw-semibold mb-1" style={{ color: '#9a3412' }}><i className="bi bi-basket2-fill me-1"></i>{t('todayDeliveries.colExtraProducts')}</div>
                        <ProductChips sales={salesByCustomer[d.customer_id]} compact />
                      </div>
                    )}

                    {d.notes && (
                      <div className="text-muted small mt-2">
                        <i className="bi bi-chat-left-text me-1"></i>{d.notes}
                      </div>
                    )}

                    <button className="btn btn-sm btn-outline-primary mt-2" onClick={() => setEditDelivery(d)}>
                      <i className="bi bi-pencil-square me-1"></i>{t('common.edit')}
                    </button>
                  </div>
                )
              })}

              {/* Mobile totals */}
              {deliveries.length > 1 && (
                <div className="p-3 fw-semibold small d-flex flex-wrap gap-3 align-items-center bg-light">
                  <span>{t('todayDeliveries.totalAllocatedMobile', { value: deliveries.reduce((s, d) => s + Number(d.allocated_liters || 0), 0).toFixed(1) })}</span>
                  <span className="text-success">
                    {t('todayDeliveries.deliveredMobile', { value: deliveries.filter(d => d.status === 'completed').reduce((s, d) => s + Number(d.delivered_liters || 0), 0).toFixed(1) })}
                  </span>
                </div>
              )}
            </div>
            </>
          )}
        </div>
      </div>

      {editDelivery && (
        <EditDeliveryModal
          delivery={editDelivery}
          onClose={() => setEditDelivery(null)}
          onSaved={() => {
            setEditDelivery(null)
            queryClient.invalidateQueries({ queryKey: ['admin-deliveries'] })
          }}
        />
      )}
    </>
  )
}
