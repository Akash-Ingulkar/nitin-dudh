import { useMemo, useState } from 'react'
import { useQuery, useQueryClient } from '@tanstack/react-query'
import { useSearchParams, Link } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import { toast } from 'react-toastify'
import { format, subMonths, parseISO } from 'date-fns'
import { reportApi, customerApi, productSaleApi } from '../../services/api'
import { ProductChips } from './TodayDeliveries'
import CustomerProducts from '../../components/employee/CustomerProducts'
import CustomerSearchSelect from '../../components/common/CustomerSearchSelect'

const STATUS_COLOR = {
  completed: { bg: '#ecfdf5', color: '#059669', border: '#86efac' },
  pending:   { bg: '#fffbeb', color: '#b45309', border: '#fcd34d' },
  failed:    { bg: '#fff1f2', color: '#dc2626', border: '#fda4af' },
  skipped:   { bg: '#f1f5f9', color: '#475569', border: '#cbd5e1' },   // cancelled — no milk, not billed
}
const n = (v) => Number(v || 0)

/** The form values a row starts with: what was recorded, or — for a pending day — the regular litres. */
/** The customer's daily milk setup (cow / buffalo litres); falls back to what was planned for that day. */
export function regularOf(d) {
  const sc = n(d.customer?.cow_liters), sb = n(d.customer?.buffalo_liters)
  if (sc + sb > 0) return { cow: sc, buf: sb }
  return { cow: n(d.cow_liters), buf: n(d.buffalo_liters) }
}
function baseValues(d) {
  const recorded = d.status !== 'pending' || n(d.delivered_cow_liters) + n(d.delivered_buffalo_liters) > 0
  const reg = regularOf(d)
  return {
    cow:    recorded ? String(n(d.delivered_cow_liters))     : String(reg.cow),
    buf:    recorded ? String(n(d.delivered_buffalo_liters)) : String(reg.buf),
    status: d.status,
    notes:  d.notes ?? '',
  }
}
const same = (a, b) => n(a.cow) === n(b.cow) && n(a.buf) === n(b.buf) && a.status === b.status && (a.notes || '').trim() === (b.notes || '').trim()

/** Admin: one customer's whole month as a single editable form — fix pending days, correct delivered ones, save once. */
export default function MonthDeliveries() {
  const { t } = useTranslation()
  const queryClient = useQueryClient()
  const [params, setParams] = useSearchParams()
  const thisMonth = format(new Date(), 'yyyy-MM')
  const lastMonth = format(subMonths(new Date(), 1), 'yyyy-MM')

  const customerId = params.get('customer') || ''
  const month      = params.get('month') || thisMonth
  const [filter, setFilter]   = useState('')
  const [drafts, setDrafts]   = useState({})     // { deliveryId: { cow, buf, status, notes } } — unsaved edits
  const [products, setProducts] = useState(null) // delivery whose extra products window is open
  const [saving, setSaving]   = useState(false)

  const { data: custData } = useQuery({
    queryKey: ['month-deliv-customers'],
    queryFn: () => customerApi.list({ per_page: 1000 }).then(r => r.data),
  })
  const customers = useMemo(
    () => [...(custData?.data ?? [])].sort((a, b) => (a.user?.name ?? '').localeCompare(b.user?.name ?? '')),
    [custData])

  const { data, isLoading } = useQuery({
    queryKey: ['admin-deliveries', 'month', customerId, month],
    queryFn: () => reportApi.deliveries({ month, customer_id: customerId }).then(r => r.data),
    enabled: !!customerId,
  })
  // extra products (ghee, paneer…) for this customer & month, grouped by day
  const { data: salesData } = useQuery({
    queryKey: ['admin-product-sales', { month, customer_id: customerId }],
    queryFn: () => productSaleApi.list({ month, customer_id: customerId }).then(r => r.data),
    enabled: !!customerId,
  })
  const salesByDay = useMemo(() => (salesData?.sales ?? []).reduce((m, x) => {
    const k = String(x.sale_date).slice(0, 10); (m[k] ??= []).push(x); return m
  }, {}), [salesData])
  const refreshSales = () => queryClient.invalidateQueries({ queryKey: ['admin-product-sales'] })
  const all = data?.deliveries ?? []
  const summary = data?.summary ?? {}
  const bill = data?.bill
  const customer = customers.find(c => String(c.id) === customerId)

  // ── form state
  const val = (d) => ({ ...baseValues(d), ...drafts[d.id] })
  const changed = all.filter(d => drafts[d.id] && !same(val(d), baseValues(d)))
  const isChanged = (d) => changed.some(x => x.id === d.id)
  const rows = filter ? all.filter(d => val(d).status === filter) : all
  const pendingRows = all.filter(d => val(d).status === 'pending')

  const setField = (d, key, value) => setDrafts(p => {
    const next = { ...val(d), ...p[d.id], [key]: value }
    // typing litres on a pending day means it was delivered
    if ((key === 'cow' || key === 'buf') && next.status === 'pending' && n(value) > 0) next.status = 'completed'
    return { ...p, [d.id]: next }
  })

  const markAllPendingDelivered = () => {
    const updates = {}
    let skipped = 0
    pendingRows.forEach(d => {
      const v = val(d)
      if (n(v.cow) + n(v.buf) <= 0) { skipped++; return }
      updates[d.id] = { ...v, status: 'completed' }
    })
    setDrafts(p => ({ ...p, ...updates }))
    if (skipped) toast.info(t('monthDeliveries.skippedZero', { n: skipped }))
  }

  const confirmLeave = () => !changed.length || window.confirm(t('monthDeliveries.discardConfirm'))
  const setParam = (k, v) => {
    if (!confirmLeave()) return
    const next = new URLSearchParams(params)
    v ? next.set(k, v) : next.delete(k)
    setParams(next, { replace: true })
    setDrafts({})
  }

  const saveAll = async () => {
    if (!changed.length) return
    setSaving(true)
    try {
      const res = await reportApi.bulkUpdate(changed.map(d => {
        const v = val(d)
        const delivered = v.status === 'completed'
        return {
          id: d.id,
          status: v.status,
          delivered_cow_liters:     delivered ? n(v.cow) : 0,
          delivered_buffalo_liters: delivered ? n(v.buf) : 0,
          notes: v.notes.trim() || null,
        }
      }))
      toast.success(t('monthDeliveries.saved', { n: res.data.updated }))
      if (res.data.bill_warning) toast.warning(res.data.bill_warning)
      setDrafts({})
      queryClient.invalidateQueries({ queryKey: ['admin-deliveries'] })
    } catch (e) {
      toast.error(e.response?.data?.message || t('todayDeliveries.editModal.toastFailed'))
    } finally { setSaving(false) }
  }

  const statusLabel = { pending: t('common.pending'), completed: t('reports.deliveredStatus'), failed: t('common.failed'), skipped: t('monthDeliveries.cancelled') }

  // cancel a day (no milk, not billed) — or bring a cancelled day back with the regular litres
  const toggleCancel = (d) => {
    const v = val(d)
    if (v.status === 'skipped') {
      const reg = regularOf(d)
      const back = d.status !== 'skipped' ? baseValues(d) : { cow: String(reg.cow), buf: String(reg.buf), status: 'pending' }
      setDrafts(p => ({ ...p, [d.id]: { ...v, cow: back.cow, buf: back.buf, status: back.status } }))
    } else {
      setDrafts(p => ({ ...p, [d.id]: { ...v, status: 'skipped' } }))
    }
  }
  const totals = all.reduce((s, d) => {
    const v = val(d)
    return v.status === 'completed' ? { cow: s.cow + n(v.cow), buf: s.buf + n(v.buf) } : s
  }, { cow: 0, buf: 0 })

  return (
    <>
      <style>{`
        .md-table input.form-control, .md-table select.form-select { min-width: 0; }
        .md-table td { padding-top: .45rem; padding-bottom: .45rem; }
        .md-row-changed td { background: #fff7ed !important; }
        .md-row-cancelled td { color: #94a3b8; }
        .md-row-cancelled input { background: #f8fafc !important; }
        .md-row-changed td:first-child { box-shadow: inset 4px 0 0 #ea580c; }
        .md-float { position: fixed; right: 24px; bottom: 20px; z-index: 1040; border-radius: 14px;
          box-shadow: 0 10px 30px rgba(154,52,18,.28); border: 1px solid #fed7aa; max-width: calc(100vw - 32px); }
        @media (max-width: 575.98px) { .md-float { left: 16px; right: 16px; bottom: 76px; } }
      `}</style>

      <div className="d-flex align-items-center justify-content-between mb-4 flex-wrap gap-3">
        <div>
          <h4 className="mb-1 fw-bold">{t('nav.monthDeliveries')}</h4>
          <div className="text-muted small">{t('monthDeliveries.subtitle')}</div>
        </div>
        <Link to="/admin/today-deliveries" className="btn btn-outline-primary btn-sm">
          <i className="bi bi-truck-front me-1"></i>{t('nav.todayDeliveries')}
        </Link>
      </div>

      {/* ── Filters ─────────────────────────────────────── */}
      <div className="card border-0 shadow-sm mb-4" style={{ borderRadius: 16 }}>
        <div className="card-body">
          <div className="row g-3 align-items-end">
            <div className="col-md-5">
              <label className="form-label small fw-semibold mb-1" htmlFor="md-cust">{t('monthDeliveries.customer')}</label>
              <CustomerSearchSelect id="md-cust" customers={customers} value={customerId}
                onChange={v => v !== customerId && setParam('customer', v)}
                placeholder={t('monthDeliveries.searchCustomer')} noResults={t('monthDeliveries.noCustomer')} />
            </div>
            <div className="col-md-3 col-7">
              <label className="form-label small fw-semibold mb-1" htmlFor="md-month">{t('monthDeliveries.month')}</label>
              <input id="md-month" type="month" className="form-control" value={month} max={thisMonth}
                onChange={e => e.target.value && setParam('month', e.target.value)} />
            </div>
            <div className="col-md-4 col-12 d-flex gap-2">
              <button type="button" className={`btn flex-fill ${month === thisMonth ? 'btn-primary' : 'btn-outline-primary'}`} onClick={() => month !== thisMonth && setParam('month', thisMonth)}>
                {t('monthDeliveries.thisMonth')}
              </button>
              <button type="button" className={`btn flex-fill ${month === lastMonth ? 'btn-primary' : 'btn-outline-primary'}`} onClick={() => month !== lastMonth && setParam('month', lastMonth)}>
                {t('monthDeliveries.lastMonth')}
              </button>
            </div>
          </div>
        </div>
      </div>

      {!customerId ? (
        <div className="card border-0 shadow-sm text-center py-5" style={{ borderRadius: 16 }}>
          <i className="bi bi-person-lines-fill" style={{ fontSize: 42, color: '#ea580c' }}></i>
          <div className="fw-semibold mt-2">{t('monthDeliveries.pickFirst')}</div>
        </div>
      ) : isLoading ? (
        <div className="text-center py-5"><div className="spinner-border text-primary"></div></div>
      ) : (
        <>
          {/* ── Summary ────────────────────────────────── */}
          <div className="mb-3" style={{ display: 'grid', gap: 12, gridTemplateColumns: 'repeat(auto-fit, minmax(125px, 1fr))' }}>
            {[
              ['bi-calendar3', t('monthDeliveries.days'), summary.total ?? 0, '#9a3412'],
              ['bi-check2-all', t('common.completed'), summary.completed ?? 0, '#059669'],
              ['bi-hourglass-split', t('common.pending'), summary.pending ?? 0, '#d97706'],
              ['bi-x-circle-fill', t('common.failed'), summary.failed ?? 0, '#dc2626'],
              ['bi-slash-circle', t('monthDeliveries.cancelled'), summary.cancelled ?? 0, '#475569'],
              ['bi-droplet-half', t('todayDeliveries.cowDelivered'), `${n(summary.total_cow_delivered).toFixed(1)} L`, '#ca8a04'],
              ['bi-droplet', t('todayDeliveries.buffaloDelivered'), `${n(summary.total_buffalo_delivered).toFixed(1)} L`, '#7c3aed'],
            ].map(([icon, label, value, color]) => (
              <div key={label}>
                <div className="card border-0 shadow-sm h-100" style={{ borderRadius: 14 }}>
                  <div className="card-body py-3 d-flex align-items-center gap-2">
                    <i className={`bi ${icon}`} style={{ color, fontSize: 22 }}></i>
                    <div>
                      <div className="fw-bold" style={{ fontSize: 18 }}>{value}</div>
                      <div className="text-muted small">{label}</div>
                    </div>
                  </div>
                </div>
              </div>
            ))}
          </div>

          {bill && (
            <div className={`alert ${bill.status === 'paid' ? 'alert-warning' : 'alert-info'} small d-flex align-items-center gap-2 flex-wrap`}>
              <i className="bi bi-receipt"></i>
              <span>
                {bill.status === 'paid'
                  ? t('monthDeliveries.billPaid', { month: format(parseISO(month + '-01'), 'MMM yyyy') })
                  : t('monthDeliveries.billAuto', { month: format(parseISO(month + '-01'), 'MMM yyyy') })}
              </span>
              <Link to={`/admin/billing/${bill.id}`} className="ms-auto fw-semibold">{t('monthDeliveries.openBill')} →</Link>
            </div>
          )}

          {/* ── The month as one form ──────────────────── */}
          <div className="card border-0 shadow-sm" style={{ borderRadius: 16 }}>
            <div className="card-header bg-white border-0 pt-3 d-flex flex-wrap align-items-center gap-2">
              <div className="btn-group btn-group-sm" role="group">
                {[['', t('common.all')], ['pending', t('common.pending')], ['completed', t('reports.deliveredStatus')], ['failed', t('common.failed')], ['skipped', t('monthDeliveries.cancelled')]].map(([v, label]) => (
                  <button key={v} type="button" className={`btn ${filter === v ? 'btn-primary' : 'btn-outline-primary'}`} onClick={() => setFilter(v)}>{label}</button>
                ))}
              </div>
              <div className="ms-auto d-flex gap-2 flex-wrap">
                {pendingRows.length > 0 && (
                  <button type="button" className="btn btn-sm btn-outline-success" onClick={markAllPendingDelivered} disabled={saving}>
                    <i className="bi bi-check2-all me-1"></i>{t('monthDeliveries.fillPending', { n: pendingRows.length })}
                  </button>
                )}
              </div>
            </div>
            <div className="px-3 pb-2 small text-muted">
              <i className="bi bi-info-circle me-1"></i>{t('monthDeliveries.formHint')}
            </div>

            <div className="table-responsive">
              <table className="table align-middle mb-0 md-table" style={{ minWidth: 760 }}>
                <thead className="table-light">
                  <tr>
                    <th style={{ width: 90 }}>{t('monthDeliveries.date')}</th>
                    <th style={{ width: 205 }}>{t('common.status')}</th>
                    <th style={{ width: 90 }} className="text-end">{t('monthDeliveries.regular')}</th>
                    <th style={{ width: 120 }}>🐄 {t('monthDeliveries.cow')} (L)</th>
                    <th style={{ width: 120 }}>🐃 {t('monthDeliveries.buffalo')} (L)</th>
                    <th style={{ minWidth: 200 }}>{t('monthDeliveries.extraProducts')}</th>
                    <th style={{ minWidth: 160 }}>{t('common.notes')}</th>
                  </tr>
                </thead>
                <tbody>
                  {rows.length === 0 ? (
                    <tr><td colSpan={7} className="text-center text-muted py-5">
                      {t('monthDeliveries.none', { name: customer?.user?.name ?? '' })}
                    </td></tr>
                  ) : rows.map(d => {
                    const v = val(d)
                    const sc = STATUS_COLOR[v.status] ?? STATUS_COLOR.pending
                    const day = parseISO(String(d.delivery_date).slice(0, 10))
                    const cancelled = v.status === 'skipped'
                    const litresOff = v.status === 'failed' || cancelled
                    const reg = regularOf(d)
                    const daySales = salesByDay[String(d.delivery_date).slice(0, 10)] ?? []
                    const label = format(day, 'dd MMM')
                    return (
                      <tr key={d.id} className={[isChanged(d) && 'md-row-changed', cancelled && 'md-row-cancelled'].filter(Boolean).join(' ') || undefined}>
                        <td>
                          <div className="fw-semibold" style={cancelled ? { textDecoration: 'line-through' } : undefined}>{label}</div>
                          <div className="text-muted small">{format(day, 'EEE')}</div>
                        </td>
                        <td>
                          <div className="d-flex gap-1">
                            <select className="form-select form-select-sm fw-semibold" aria-label={`${t('common.status')} ${label}`}
                              style={{ background: sc.bg, color: sc.color, borderColor: sc.border, minWidth: 128 }}
                              value={v.status} onChange={e => setField(d, 'status', e.target.value)}>
                              {['pending', 'completed', 'failed', 'skipped'].map(s => <option key={s} value={s}>{statusLabel[s]}</option>)}
                            </select>
                            <button type="button" className={`btn btn-sm flex-shrink-0 ${cancelled ? 'btn-outline-success' : 'btn-outline-danger'}`}
                              title={cancelled ? t('monthDeliveries.restoreDay') : t('monthDeliveries.cancelDay')}
                              aria-label={`${cancelled ? t('monthDeliveries.restoreDay') : t('monthDeliveries.cancelDay')} ${label}`}
                              onClick={() => toggleCancel(d)}>
                              <i className={`bi ${cancelled ? 'bi-arrow-counterclockwise' : 'bi-x-lg'}`}></i>
                            </button>
                          </div>
                        </td>
                        <td className="text-end small text-muted" style={{ whiteSpace: 'nowrap' }}>
                          {reg.cow > 0 && <div>🐄 {reg.cow} L</div>}
                          {reg.buf > 0 && <div>🐃 {reg.buf} L</div>}
                          {reg.cow + reg.buf === 0 && '—'}
                        </td>
                        <td>
                          <input type="number" min="0" step="0.5" inputMode="decimal" className="form-control form-control-sm" placeholder="0"
                            aria-label={`${t('monthDeliveries.cow')} ${label}`} disabled={cancelled} style={litresOff ? { opacity: 0.55 } : { color: '#111827', fontWeight: 600 }}
                            value={v.cow} onChange={e => setField(d, 'cow', e.target.value)} />
                        </td>
                        <td>
                          <input type="number" min="0" step="0.5" inputMode="decimal" className="form-control form-control-sm" placeholder="0"
                            aria-label={`${t('monthDeliveries.buffalo')} ${label}`} disabled={cancelled} style={litresOff ? { opacity: 0.55 } : { color: '#111827', fontWeight: 600 }}
                            value={v.buf} onChange={e => setField(d, 'buf', e.target.value)} />
                        </td>
                        <td>
                          <div className="d-flex align-items-center gap-2">
                            {daySales.length > 0 && <div className="flex-grow-1"><ProductChips sales={daySales} compact /></div>}
                            <button type="button" className={`btn btn-sm ${daySales.length ? 'btn-outline-secondary' : 'btn-outline-primary'} flex-shrink-0`}
                              title={t('monthDeliveries.extraProducts')} aria-label={`${t('monthDeliveries.extraProducts')} ${label}`}
                              onClick={() => setProducts(d)}>
                              <i className={`bi ${daySales.length ? 'bi-pencil' : 'bi-plus-lg'}`}></i>
                              {!daySales.length && <span className="ms-1 small">{t('monthDeliveries.addProduct')}</span>}
                            </button>
                          </div>
                        </td>
                        <td>
                          <input type="text" maxLength={500} className="form-control form-control-sm" placeholder={t('monthDeliveries.notePlaceholder')}
                            aria-label={`${t('common.notes')} ${label}`}
                            value={v.notes} onChange={e => setField(d, 'notes', e.target.value)} />
                        </td>
                      </tr>
                    )
                  })}
                </tbody>
              </table>
            </div>

            {/* ── Save bar ─────────────────────────────── */}
            {all.length > 0 && (
              <div className="bg-white border-top px-3 py-3 d-flex align-items-center gap-2 flex-wrap" style={{ borderRadius: '0 0 16 16' }}>
                <div className="small">
                  <span className="text-muted">{t('monthDeliveries.monthTotal')}:</span>{' '}
                  <b>🐄 {totals.cow.toFixed(1)} L</b> · <b>🐃 {totals.buf.toFixed(1)} L</b>
                  {n(salesData?.total_amount) > 0 && <> · <span className="text-muted">{t('monthDeliveries.extraProducts')}:</span> <b style={{ color: '#c2410c' }}>₹{n(salesData.total_amount).toLocaleString('en-IN')}</b> ({salesData.total_items})</>}
                </div>
                <div className="ms-auto d-flex gap-2 align-items-center">
                  {changed.length > 0 && (
                    <>
                      <span className="small fw-semibold" style={{ color: '#c2410c' }}>{t('monthDeliveries.unsaved', { n: changed.length })}</span>
                      <button type="button" className="btn btn-outline-secondary" disabled={saving} onClick={() => setDrafts({})}>{t('monthDeliveries.discard')}</button>
                    </>
                  )}
                  <button type="button" className="btn btn-primary px-4" disabled={saving || !changed.length} onClick={saveAll}>
                    {saving ? <span className="spinner-border spinner-border-sm me-2"></span> : <i className="bi bi-check2-circle me-2"></i>}
                    {t('monthDeliveries.saveAll', { n: changed.length })}
                  </button>
                </div>
              </div>
            )}
          </div>
        </>
      )}

      {/* floating save — always in view while there are unsaved rows */}
      {changed.length > 0 && (
        <div className="md-float bg-white px-3 py-2 d-flex align-items-center gap-2 flex-wrap">
          <span className="small fw-semibold" style={{ color: '#c2410c' }}>
            <i className="bi bi-pencil-fill me-1"></i>{t('monthDeliveries.unsaved', { n: changed.length })}
          </span>
          <button type="button" className="btn btn-sm btn-outline-secondary" disabled={saving} onClick={() => setDrafts({})}>{t('monthDeliveries.discard')}</button>
          <button type="button" className="btn btn-sm btn-primary px-3" disabled={saving} onClick={saveAll}>
            {saving ? <span className="spinner-border spinner-border-sm me-1"></span> : <i className="bi bi-check2-circle me-1"></i>}
            {t('monthDeliveries.saveAll', { n: changed.length })}
          </button>
        </div>
      )}

      {/* extra products (ghee, paneer…) for one day — saved immediately, added to the monthly bill */}
      {products && (() => {
        const day = String(products.delivery_date).slice(0, 10)
        return (
          <div className="modal show d-block" style={{ background: 'rgba(0,0,0,0.5)', zIndex: 1055 }} tabIndex="-1" onClick={e => e.target === e.currentTarget && setProducts(null)}>
            <div className="modal-dialog modal-dialog-centered">
              <div className="modal-content border-0 shadow-lg overflow-hidden" style={{ borderRadius: 14 }}>
                <div className="modal-header border-0 text-white" style={{ background: 'linear-gradient(135deg, #9a3412, #ea580c)' }}>
                  <div>
                    <h6 className="modal-title fw-bold mb-0"><i className="bi bi-basket me-2"></i>{t('monthDeliveries.extraProducts')}</h6>
                    <small className="opacity-75">{customer?.user?.name} · {format(parseISO(day), 'dd MMM yyyy')}</small>
                  </div>
                  <button type="button" className="btn-close btn-close-white ms-auto" onClick={() => setProducts(null)}></button>
                </div>
                <CustomerProducts
                  customerId={products.customer_id}
                  customerName={customer?.user?.name}
                  sales={salesByDay[day] ?? []}
                  date={day}
                  canAdd
                  onAdd={async (payload) => { await productSaleApi.create(payload); refreshSales(); queryClient.invalidateQueries({ queryKey: ['admin-deliveries'] }) }}
                  onRemove={async (id) => { await productSaleApi.delete(id); refreshSales(); queryClient.invalidateQueries({ queryKey: ['admin-deliveries'] }) }}
                />
                <div className="modal-footer bg-light py-2">
                  <small className="text-muted me-auto">{t('monthDeliveries.productsHint')}</small>
                  <button type="button" className="btn btn-primary btn-sm px-4" onClick={() => setProducts(null)}>{t('common.close')}</button>
                </div>
              </div>
            </div>
          </div>
        )
      })()}
    </>
  )
}
