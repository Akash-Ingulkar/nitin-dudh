import { useMemo, useState } from 'react'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { useTranslation } from 'react-i18next'
import { toast } from 'react-toastify'
import { format } from 'date-fns'
import { productSaleApi, productApi, customerApi } from '../../services/api'

const accent = '#c2410c'
const rupees = (v) => `₹${Number(v).toLocaleString('en-IN', { minimumFractionDigits: 0, maximumFractionDigits: 2 })}`
const today = () => format(new Date(), 'yyyy-MM-dd')

/* ── Add sale form ─────────────────────────────────────────── */
function AddSaleForm({ customers, products, onClose, onSaved }) {
  const [form, setForm] = useState({ customer_id: '', product_id: '', quantity: 1, sale_date: today(), notes: '' })
  const [errors, setErrors] = useState({})
  const [saving, setSaving] = useState(false)
  const set = (k, v) => { setForm(f => ({ ...f, [k]: v })); setErrors(e => ({ ...e, [k]: '' })) }

  const product = products.find(p => String(p.id) === String(form.product_id))
  const amount = product ? Number(product.price) * Number(form.quantity || 0) : 0

  const submit = async (e) => {
    e.preventDefault()
    const errs = {}
    if (!form.customer_id) errs.customer_id = 'Choose a customer'
    if (!form.product_id) errs.product_id = 'Choose a product'
    if (!(Number(form.quantity) > 0)) errs.quantity = 'Enter a quantity above 0'
    if (Object.keys(errs).length) { setErrors(errs); return }
    setSaving(true)
    try {
      await productSaleApi.create({ ...form, quantity: Number(form.quantity) })
      const c = customers.find(x => String(x.id) === String(form.customer_id))
      toast.success(`${product.name} added to ${c?.user?.name ?? 'the customer'}'s bill`)
      onSaved(form.sale_date)
    } catch (err) {
      const se = err.response?.data?.errors
      if (se) setErrors(Object.fromEntries(Object.entries(se).map(([k, v]) => [k, v[0]])))
      else toast.error(err.response?.data?.message || 'Could not add the product')
    } finally { setSaving(false) }
  }

  return (
    <div className="modal show d-block" style={{ background: 'rgba(0,0,0,0.5)', zIndex: 1055 }} tabIndex="-1">
      <div className="modal-dialog modal-dialog-centered" style={{ maxWidth: 520 }}>
        <div className="modal-content border-0 shadow-lg" style={{ borderRadius: 14 }}>
          <div className="modal-header border-0 text-white p-4" style={{ background: `linear-gradient(135deg, ${accent}, #f97316)`, borderRadius: '14px 14px 0 0' }}>
            <div>
              <h5 className="modal-title mb-0 fw-bold">Add product to a customer's bill</h5>
              <small className="opacity-75">Ghee, paneer, curd… taken on a day. The amount goes into that month's bill.</small>
            </div>
            <button className="btn-close btn-close-white ms-auto" onClick={onClose}></button>
          </div>
          <form onSubmit={submit}>
            <div className="modal-body p-4">
              <div className="row g-3">
                <div className="col-12">
                  <label className="form-label fw-semibold small mb-1" htmlFor="ps-customer">Customer <span className="text-danger">*</span></label>
                  <select id="ps-customer" className={`form-select ${errors.customer_id ? 'is-invalid' : ''}`} value={form.customer_id} onChange={e => set('customer_id', e.target.value)}>
                    <option value="">Select customer…</option>
                    {customers.map(c => <option key={c.id} value={c.id}>{c.user?.name} · {c.user?.phone}</option>)}
                  </select>
                  {errors.customer_id && <div className="invalid-feedback">{errors.customer_id}</div>}
                </div>
                <div className="col-12">
                  <label className="form-label fw-semibold small mb-1" htmlFor="ps-product">Product <span className="text-danger">*</span></label>
                  <select id="ps-product" className={`form-select ${errors.product_id ? 'is-invalid' : ''}`} value={form.product_id} onChange={e => set('product_id', e.target.value)}>
                    <option value="">Select product…</option>
                    {products.map(p => <option key={p.id} value={p.id}>{p.name} — {rupees(p.price)} / {p.unit}{p.is_available ? '' : ' (hidden on website)'}</option>)}
                  </select>
                  {errors.product_id && <div className="invalid-feedback">{errors.product_id}</div>}
                </div>
                <div className="col-6">
                  <label className="form-label fw-semibold small mb-1" htmlFor="ps-qty">Quantity <span className="text-danger">*</span></label>
                  <input id="ps-qty" type="number" min="0.5" step="0.5" className={`form-control ${errors.quantity ? 'is-invalid' : ''}`} value={form.quantity} onChange={e => set('quantity', e.target.value)} />
                  {errors.quantity && <div className="invalid-feedback">{errors.quantity}</div>}
                </div>
                <div className="col-6">
                  <label className="form-label fw-semibold small mb-1" htmlFor="ps-date">Date</label>
                  <input id="ps-date" type="date" max={today()} className={`form-control ${errors.sale_date ? 'is-invalid' : ''}`} value={form.sale_date} onChange={e => set('sale_date', e.target.value)} />
                  {errors.sale_date && <div className="invalid-feedback">{errors.sale_date}</div>}
                </div>
                <div className="col-12">
                  <label className="form-label fw-semibold small mb-1" htmlFor="ps-notes">Note</label>
                  <input id="ps-notes" type="text" maxLength={255} className="form-control" placeholder="Optional" value={form.notes} onChange={e => set('notes', e.target.value)} />
                </div>
                {product && (
                  <div className="col-12">
                    <div className="d-flex justify-content-between align-items-center rounded-3 px-3 py-2" style={{ background: '#fff7ed', border: '1px solid #fed7aa' }}>
                      <span className="small text-muted">{Number(form.quantity || 0)} × {rupees(product.price)}</span>
                      <b style={{ color: accent, fontSize: 18 }}>{rupees(amount)}</b>
                    </div>
                  </div>
                )}
              </div>
            </div>
            <div className="modal-footer bg-light border-top px-4 py-3">
              <button type="button" className="btn btn-outline-secondary px-4" onClick={onClose}>Cancel</button>
              <button type="submit" className="btn text-white px-4" disabled={saving} style={{ background: `linear-gradient(135deg, ${accent}, #f97316)` }}>
                {saving ? <><span className="spinner-border spinner-border-sm me-2"></span>Adding…</> : <><i className="bi bi-plus-circle me-2"></i>Add to bill</>}
              </button>
            </div>
          </form>
        </div>
      </div>
    </div>
  )
}

/* ── Main page ─────────────────────────────────────────────── */
export default function ProductSalesPage() {
  const { t } = useTranslation()
  const queryClient = useQueryClient()
  const [mode, setMode]         = useState('day')          // 'day' | 'month'
  const [date, setDate]         = useState(today())
  const [month, setMonth]       = useState(format(new Date(), 'yyyy-MM'))
  const [customerId, setCustomerId] = useState('')
  const [showAdd, setShowAdd]   = useState(false)
  const [confirmDel, setConfirmDel] = useState(null)

  const params = { ...(mode === 'day' ? { date } : { month }), ...(customerId ? { customer_id: customerId } : {}) }
  const { data, isLoading } = useQuery({
    queryKey: ['admin-product-sales', params],
    queryFn: () => productSaleApi.list(params).then(r => r.data),
  })
  const { data: custData } = useQuery({
    queryKey: ['product-sales-customers'],
    queryFn: () => customerApi.list({ per_page: 1000 }).then(r => r.data),
  })
  const { data: catalogue = [] } = useQuery({
    queryKey: ['admin-products'],
    queryFn: () => productApi.list().then(r => r.data),
  })
  // daily milk is billed per litre through deliveries, so it isn't offered here
  const products = useMemo(() => catalogue.filter(p => p.category !== 'Milk'), [catalogue])

  const customers = useMemo(() => [...(custData?.data ?? [])].sort((a, b) => (a.user?.name ?? '').localeCompare(b.user?.name ?? '')), [custData])
  const sales = data?.sales ?? []
  const customerCount = new Set(sales.map(s => s.customer_id)).size

  const delMutation = useMutation({
    mutationFn: (id) => productSaleApi.delete(id),
    onSuccess: () => { queryClient.invalidateQueries({ queryKey: ['admin-product-sales'] }); setConfirmDel(null); toast.success('Removed from the bill') },
    onError: (e) => toast.error(e.response?.data?.message || 'Could not remove'),
  })

  return (
    <>
      <div className="d-flex align-items-center justify-content-between mb-4 flex-wrap gap-3">
        <div>
          <h4 className="mb-1 fw-bold">{t('nav.productSales')}</h4>
          <div className="text-muted small">Extra products customers take (ghee, paneer, curd…). Each entry is added to that month's bill.</div>
        </div>
        <button className="btn text-white px-4" style={{ background: `linear-gradient(135deg,${accent},#f97316)`, borderRadius: 10 }} onClick={() => setShowAdd(true)}>
          <i className="bi bi-plus-circle-fill me-2"></i>Add product sale
        </button>
      </div>

      {/* filters */}
      <div className="card border-0 shadow-sm mb-3" style={{ borderRadius: 14 }}>
        <div className="card-body d-flex flex-wrap align-items-end gap-3">
          <div className="btn-group" role="group" aria-label="View by">
            <button type="button" className={`btn btn-sm ${mode === 'day' ? 'btn-primary' : 'btn-outline-primary'}`} onClick={() => setMode('day')}>Day</button>
            <button type="button" className={`btn btn-sm ${mode === 'month' ? 'btn-primary' : 'btn-outline-primary'}`} onClick={() => setMode('month')}>Month</button>
          </div>
          {mode === 'day' ? (
            <div>
              <label className="form-label small mb-1" htmlFor="ps-filter-date">Date</label>
              <input id="ps-filter-date" type="date" className="form-control form-control-sm" value={date} max={today()} onChange={e => setDate(e.target.value)} />
            </div>
          ) : (
            <div>
              <label className="form-label small mb-1" htmlFor="ps-filter-month">Month</label>
              <input id="ps-filter-month" type="month" className="form-control form-control-sm" value={month} onChange={e => setMonth(e.target.value)} />
            </div>
          )}
          <div style={{ minWidth: 220 }}>
            <label className="form-label small mb-1" htmlFor="ps-filter-customer">Customer</label>
            <select id="ps-filter-customer" className="form-select form-select-sm" value={customerId} onChange={e => setCustomerId(e.target.value)}>
              <option value="">All customers</option>
              {customers.map(c => <option key={c.id} value={c.id}>{c.user?.name}</option>)}
            </select>
          </div>
        </div>
      </div>

      {/* totals */}
      <div className="row g-3 mb-3">
        {[
          { label: 'Products sold', value: sales.length, icon: 'bi-basket2-fill', color: accent },
          { label: 'Amount added to bills', value: rupees(data?.total_amount ?? 0), icon: 'bi-currency-rupee', color: '#16a34a' },
          { label: 'Customers', value: customerCount, icon: 'bi-people-fill', color: '#9a3412' },
        ].map(s => (
          <div key={s.label} className="col-12 col-md-4">
            <div className="card border-0 shadow-sm h-100">
              <div className="card-body d-flex align-items-center gap-3 py-3">
                <div className="rounded-circle d-flex align-items-center justify-content-center text-white flex-shrink-0" style={{ width: 44, height: 44, background: s.color }}>
                  <i className={`bi ${s.icon} fs-5`}></i>
                </div>
                <div>
                  <div className="fw-bold fs-4 lh-1" style={{ fontVariantNumeric: 'tabular-nums' }}>{s.value}</div>
                  <div className="text-muted small">{s.label}</div>
                </div>
              </div>
            </div>
          </div>
        ))}
      </div>

      {/* list */}
      <div className="card border-0 shadow-sm" style={{ borderRadius: 14 }}>
        <div className="card-body">
          {isLoading ? (
            <div className="text-center py-5"><div className="spinner-border" style={{ color: accent }}></div></div>
          ) : sales.length === 0 ? (
            <div className="text-center py-5 text-muted">
              <i className="bi bi-basket2 d-block mb-2" style={{ fontSize: 40, color: '#fdba74' }}></i>
              No products sold {mode === 'day' ? 'on this day' : 'in this month'}.
              <div className="small mt-1">Employees can add products from their delivery screen, or use “Add product sale”.</div>
            </div>
          ) : (
            <div className="table-responsive">
              <table className="table align-middle mb-0">
                <thead className="table-light">
                  <tr>
                    <th>Date</th><th>Customer</th><th>Product</th>
                    <th className="text-end">Qty</th><th className="text-end">Rate</th><th className="text-end">Amount</th>
                    <th>Added by</th><th></th>
                  </tr>
                </thead>
                <tbody>
                  {sales.map(s => (
                    <tr key={s.id}>
                      <td className="text-nowrap small">{format(new Date(s.sale_date + 'T00:00:00'), 'dd MMM yyyy')}</td>
                      <td>
                        <div className="fw-semibold">{s.customer?.user?.name ?? '—'}</div>
                        <div className="text-muted small">{s.customer?.user?.phone}</div>
                      </td>
                      <td>
                        <div className="fw-semibold">{s.product_name}</div>
                        <div className="text-muted small">{s.unit}{s.notes ? ` · ${s.notes}` : ''}</div>
                      </td>
                      <td className="text-end" style={{ fontVariantNumeric: 'tabular-nums' }}>{Number(s.quantity)}</td>
                      <td className="text-end" style={{ fontVariantNumeric: 'tabular-nums' }}>{rupees(s.unit_price)}</td>
                      <td className="text-end fw-bold" style={{ fontVariantNumeric: 'tabular-nums' }}>{rupees(s.amount)}</td>
                      <td className="small">{s.creator?.name ?? '—'}</td>
                      <td className="text-end">
                        <button className="btn btn-sm btn-outline-danger" title="Remove from bill" onClick={() => setConfirmDel(s)}>
                          <i className="bi bi-trash3"></i>
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>

      {showAdd && (
        <AddSaleForm customers={customers} products={products}
          onClose={() => setShowAdd(false)}
          onSaved={(d) => { setShowAdd(false); setMode('day'); setDate(d); queryClient.invalidateQueries({ queryKey: ['admin-product-sales'] }) }} />
      )}

      {confirmDel && (
        <div className="modal show d-block" style={{ background: 'rgba(0,0,0,0.5)', zIndex: 1055 }} tabIndex="-1">
          <div className="modal-dialog modal-dialog-centered" style={{ maxWidth: 420 }}>
            <div className="modal-content border-0 shadow-lg">
              <div className="modal-body text-center p-4">
                <h5 className="fw-bold mb-2">Remove {confirmDel.product_name}?</h5>
                <p className="text-muted mb-0">
                  {rupees(confirmDel.amount)} will be taken off {confirmDel.customer?.user?.name}'s bill for {format(new Date(confirmDel.sale_date + 'T00:00:00'), 'MMMM yyyy')}.
                </p>
              </div>
              <div className="modal-footer border-0 justify-content-center gap-3 pb-4">
                <button className="btn btn-outline-secondary px-4" onClick={() => setConfirmDel(null)}>Cancel</button>
                <button className="btn btn-danger px-4" disabled={delMutation.isPending} onClick={() => delMutation.mutate(confirmDel.id)}>
                  {delMutation.isPending ? 'Removing…' : 'Yes, remove'}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </>
  )
}
