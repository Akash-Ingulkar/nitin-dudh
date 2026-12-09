import { useState } from 'react'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { toast } from 'react-toastify'
import { shopOrderApi, paymentQrApi } from '../../services/api'
import DeliverOrderModal from '../../components/common/DeliverOrderModal'
import { markOrderHandled } from '../../utils/orderAlert'

const rupees = (v) => `₹${Number(v ?? 0).toLocaleString('en-IN', { maximumFractionDigits: 2 })}`
const STATUS = {
  new:       { label: 'New',       color: '#c2410c', bg: '#fff7ed', border: '#fdba74', icon: 'bi-bell-fill' },
  confirmed: { label: 'Accepted',  color: '#1d4ed8', bg: '#eff6ff', border: '#93c5fd', icon: 'bi-check2-circle' },
  delivered: { label: 'Delivered', color: '#15803d', bg: '#f0fdf4', border: '#86efac', icon: 'bi-truck' },
  cancelled: { label: 'Cancelled', color: '#475569', bg: '#f1f5f9', border: '#cbd5e1', icon: 'bi-x-circle' },
}
const PAY_MODE = {
  cash:         { label: 'Cash',          icon: 'bi-cash-coin',    color: '#15803d', bg: '#dcfce7' },
  online:       { label: 'Online / UPI',  icon: 'bi-phone',        color: '#1d4ed8', bg: '#dbeafe' },
  monthly_bill: { label: 'Monthly bill',  icon: 'bi-journal-plus', color: '#7c3aed', bg: '#ede9fe' },
}
const TABS = ['new', 'confirmed', 'delivered', 'cancelled', 'all']
const storage = (p) => `${import.meta.env.VITE_STORAGE_URL || '/storage'}/${p}`

const fmtDate = (s) => s ? new Date(s).toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' }) : '—'
const ago = (s) => {
  const m = Math.round((Date.now() - new Date(s).getTime()) / 60000)
  if (m < 1) return 'just now'
  if (m < 60) return `${m} min ago`
  if (m < 1440) return `${Math.round(m / 60)} hr ago`
  return fmtDate(s)
}
const waLink = (phone, text) => `https://wa.me/91${String(phone).replace(/\D/g, '').slice(-10)}?text=${encodeURIComponent(text)}`


function OrderCard({ o, employees, onStatus, onAssign, onDeliver, onAccept, busy }) {
  const st = o.status === 'confirmed' && o.employee_id ? { ...STATUS.confirmed, label: 'Assigned', icon: 'bi-person-check' } : (STATUS[o.status] ?? STATUS.new)
  const pm = o.payment_mode ? PAY_MODE[o.payment_mode] : null
  const open = o.status === 'new' || o.status === 'confirmed'
  const suggested = o.customer?.employee_id
  const confirmMsg = `Hello ${o.customer_name}, your order #${o.order_no} of ${rupees(o.total)} from Nitin Dugdhalay is confirmed. Delivery: ${fmtDate(o.delivery_date)}. Thank you! 🙏`
  return (
    <div className="card border-0 shadow-sm h-100" style={{ borderRadius: 16, borderTop: `4px solid ${st.border}` }}>
      <div className="card-body p-3 d-flex flex-column">
        <div className="d-flex align-items-start justify-content-between gap-2 mb-2">
          <div>
            <div className="fw-bold" style={{ fontSize: 16, color: '#1e293b' }}>#{o.order_no}</div>
            <div className="small text-muted">{ago(o.created_at)}</div>
          </div>
          <span className="badge rounded-pill d-inline-flex align-items-center gap-1" style={{ background: st.bg, color: st.color, border: `1px solid ${st.border}`, fontSize: 12, padding: '6px 10px' }}>
            <i className={`bi ${st.icon}`}></i>{st.label}
          </span>
        </div>

        <div className="p-2 mb-2" style={{ background: '#f8fafc', borderRadius: 10 }}>
          <div className="fw-semibold">{o.customer_name} {o.customer_id
            ? <span className="badge bg-success-subtle text-success ms-1" style={{ fontSize: 10.5 }}><i className="bi bi-patch-check-fill me-1"></i>Line customer</span>
            : <span className="badge bg-secondary-subtle text-secondary ms-1" style={{ fontSize: 10.5 }}>New customer</span>}</div>
          <div className="small"><i className="bi bi-telephone me-1 text-muted"></i>{o.phone}</div>
          <div className="small text-muted"><i className="bi bi-geo-alt me-1"></i>{o.address}</div>
          <div className="small mt-1"><i className="bi bi-calendar-event me-1 text-muted"></i>Delivery: <b>{fmtDate(o.delivery_date)}</b></div>
          {o.notes && <div className="small mt-1" style={{ color: '#9a3412' }}><i className="bi bi-chat-left-text me-1"></i>{o.notes}</div>}
        </div>

        <table className="table table-sm mb-2" style={{ fontSize: 13 }}>
          <tbody>
            {o.items.map(i => (
              <tr key={i.id}>
                <td className="ps-0">{i.product_name} <span className="text-muted">({i.unit})</span></td>
                <td className="text-center text-nowrap">× {i.quantity}</td>
                <td className="text-end pe-0 text-nowrap">{rupees(i.amount)}</td>
              </tr>
            ))}
            <tr className="fw-bold"><td className="ps-0 border-0">Total</td><td className="border-0"></td><td className="text-end pe-0 border-0" style={{ color: '#9a3412', fontSize: 15 }}>{rupees(o.total)}</td></tr>
          </tbody>
        </table>

        {o.status === 'new' && (
          <button type="button" disabled={busy} onClick={() => onAccept(o)}
            className="btn w-100 text-white fw-bold mb-2 d-flex align-items-center justify-content-center gap-2"
            style={{ background: 'linear-gradient(135deg,#15803d,#22c55e)', borderRadius: 12, padding: '10px 0', fontSize: 16, boxShadow: '0 6px 16px rgba(22,163,74,.3)' }}>
            <i className="bi bi-check2-circle" style={{ fontSize: 19 }}></i>Accept order
          </button>
        )}

        {/* delivery person */}
        {open ? (
          <div className="mb-2">
            <label className="small fw-semibold text-muted mb-1"><i className="bi bi-person-badge me-1"></i>Delivery by</label>
            <select className="form-select form-select-sm" value={o.employee_id ?? ''} disabled={busy}
              onChange={e => onAssign(o, e.target.value ? Number(e.target.value) : null)}
              style={{ borderColor: o.employee_id ? '#93c5fd' : '#fdba74', background: o.employee_id ? '#eff6ff' : '#fff7ed' }}>
              <option value="">— Assign to an employee —</option>
              {employees.map(e => <option key={e.id} value={e.id}>{e.name}{e.id === suggested ? ' (customer\'s line)' : ''}</option>)}
            </select>
          </div>
        ) : o.employee?.user && (
          <div className="small mb-2 text-muted"><i className="bi bi-person-badge me-1"></i>Delivery by <b className="text-dark">{o.employee.user.name}</b></div>
        )}

        {/* payment */}
        {o.status === 'delivered' && pm && (
          <div className="p-2 mb-2 small" style={{ background: pm.bg, borderRadius: 10, color: pm.color }}>
            <div className="fw-bold"><i className={`bi ${pm.icon} me-1`}></i>
              {o.payment_mode === 'monthly_bill' ? `Added to monthly bill · ${rupees(o.total)}` : `${pm.label} received · ${rupees(o.paid_amount)}`}
            </div>
            <div style={{ opacity: .85 }}>
              {o.delivered_at && <>Delivered {new Date(o.delivered_at).toLocaleString('en-IN', { day: '2-digit', month: 'short', hour: '2-digit', minute: '2-digit' })}</>}
              {o.delivered_by?.name && <> by {o.delivered_by.name}</>}
              {o.payment_ref && <> · UTR {o.payment_ref}</>}
            </div>
            {o.payment_screenshot && <a href={storage(o.payment_screenshot)} target="_blank" rel="noreferrer" className="fw-semibold" style={{ color: pm.color }}><i className="bi bi-image me-1"></i>View payment screenshot</a>}
          </div>
        )}

        <div className="d-flex flex-wrap gap-2 mt-auto">
          <a href={`tel:${o.phone}`} className="btn btn-sm btn-outline-secondary"><i className="bi bi-telephone-fill me-1"></i>Call</a>
          <a href={waLink(o.phone, confirmMsg)} target="_blank" rel="noreferrer" className="btn btn-sm text-white" style={{ background: '#25d366' }}><i className="bi bi-whatsapp me-1"></i>WhatsApp</a>
          <div className="ms-auto d-flex gap-2">
            {open && <button className="btn btn-sm btn-success" disabled={busy} onClick={() => onDeliver(o)}><i className="bi bi-check2-circle me-1"></i>Delivered</button>}
            {open && <button className="btn btn-sm btn-outline-danger" disabled={busy} onClick={() => onStatus(o, 'cancelled')} title="Cancel order"><i className="bi bi-x-lg"></i></button>}
            {!open && <button className="btn btn-sm btn-outline-secondary" disabled={busy} onClick={() => onStatus(o, 'new')} title="Move back to New"><i className="bi bi-arrow-counterclockwise"></i></button>}
          </div>
        </div>
      </div>
    </div>
  )
}

export default function OnlineOrders() {
  const qc = useQueryClient()
  const [tab, setTab] = useState('new')
  const [search, setSearch] = useState('')
  const [page, setPage] = useState(1)
  const [delivering, setDelivering] = useState(null)

  const { data, isLoading } = useQuery({
    queryKey: ['shop-orders', tab, search, page],
    queryFn: () => shopOrderApi.list({ status: tab, search: search.trim() || undefined, page }).then(r => r.data),
    refetchInterval: 30_000,
  })
  const { data: pay } = useQuery({
    queryKey: ['payment-qr-admin-orders'],
    queryFn: () => paymentQrApi.get().then(r => r.data).catch(() => ({})),
    staleTime: 300_000,
  })
  const orders = data?.orders?.data ?? []
  const counts = data?.counts ?? {}
  const today = data?.today ?? {}
  const employees = data?.employees ?? []
  const all = Object.values(counts).reduce((s, n) => s + Number(n), 0)

  const refresh = () => {
    qc.invalidateQueries({ queryKey: ['shop-orders'] })
    qc.invalidateQueries({ queryKey: ['shop-orders-new-count'] })
  }
  const errMsg = (e, d) => e.response?.data?.message || d

  const mut = useMutation({
    mutationFn: ({ id, status }) => shopOrderApi.update(id, { status }),
    onSuccess: (_, v) => { toast.dismiss(`order-${v.id}`); toast.success(v.status === 'new' ? 'Order moved back to New' : `Order ${STATUS[v.status].label.toLowerCase()}`); refresh() },
    onError: (e) => toast.error(errMsg(e, 'Could not update the order')),
  })
  const assignMut = useMutation({
    mutationFn: ({ id, employeeId }) => shopOrderApi.assign(id, employeeId),
    onSuccess: (r) => { toast.success(r.data.employee?.user ? `Assigned to ${r.data.employee.user.name}` : 'Unassigned'); refresh() },
    onError: (e) => toast.error(errMsg(e, 'Could not assign the order')),
  })
  const deliverMut = useMutation({
    mutationFn: ({ id, fd }) => shopOrderApi.deliver(id, fd),
    onSuccess: () => refresh(),
    onError: (e) => toast.error(e.response?.data?.errors ? Object.values(e.response.data.errors)[0][0] : errMsg(e, 'Could not save')),
  })

  const onStatus = (o, status) => {
    if (status === 'cancelled' && !window.confirm(`Cancel order #${o.order_no}?`)) return
    if (status === 'new' && o.status === 'delivered' && !window.confirm(
      o.payment_mode === 'monthly_bill'
        ? `Undo delivery of #${o.order_no}? Its items will be removed from the customer's monthly bill.`
        : `Undo delivery of #${o.order_no}? The recorded payment will be cleared.`)) return
    if (o.status === 'new') markOrderHandled(o.id)   // cancelling a ringing order also silences it
    mut.mutate({ id: o.id, status })
  }
  const busy = mut.isPending || assignMut.isPending

  const strip = [
    { label: 'Cash today',            value: rupees(today.cash),         ...PAY_MODE.cash },
    { label: 'Online today',          value: rupees(today.online),       ...PAY_MODE.online },
    { label: 'To monthly bill today', value: rupees(today.monthly_bill), ...PAY_MODE.monthly_bill },
    { label: 'Not assigned yet',      value: today.unassigned ?? 0, icon: 'bi-exclamation-circle-fill', color: '#c2410c', bg: '#ffedd5' },
  ]

  return (
    <div>
      <div className="d-flex flex-wrap align-items-center justify-content-between gap-2 mb-3">
        <div>
          <h4 className="fw-bold mb-0"><i className="bi bi-bag-check-fill me-2" style={{ color: '#ea580c' }}></i>Online Orders</h4>
          <div className="text-muted small">Assign each order to a delivery employee. They mark it delivered with cash, online payment or the monthly bill.</div>
        </div>
        <div className="input-group" style={{ maxWidth: 300 }}>
          <span className="input-group-text bg-white"><i className="bi bi-search text-muted"></i></span>
          <input className="form-control" placeholder="Name, mobile or order no." value={search} onChange={e => { setSearch(e.target.value); setPage(1) }} />
        </div>
      </div>

      <div className="row g-2 mb-3">
        {strip.map(s => (
          <div key={s.label} className="col-6 col-lg-3">
            <div className="d-flex align-items-center gap-2 p-2 bg-white shadow-sm" style={{ borderRadius: 14 }}>
              <span style={{ width: 38, height: 38, borderRadius: 11, background: s.bg, color: s.color, display: 'grid', placeItems: 'center', fontSize: 18 }}><i className={`bi ${s.icon}`}></i></span>
              <div><div className="fw-bold" style={{ color: s.color }}>{s.value}</div><div className="small text-muted" style={{ fontSize: 11.5 }}>{s.label}</div></div>
            </div>
          </div>
        ))}
      </div>

      <div className="d-flex flex-wrap gap-2 mb-3">
        {TABS.map(k => {
          const on = tab === k
          const n = k === 'all' ? all : Number(counts[k] ?? 0)
          const st = STATUS[k]
          return (
            <button key={k} type="button" onClick={() => { setTab(k); setPage(1) }}
              className="btn btn-sm d-inline-flex align-items-center gap-2"
              style={{ borderRadius: 999, fontWeight: 600, padding: '6px 14px', background: on ? (st?.color ?? '#334155') : '#fff', color: on ? '#fff' : (st?.color ?? '#334155'), border: `1.5px solid ${st?.border ?? '#cbd5e1'}` }}>
              {st && <i className={`bi ${st.icon}`}></i>}{st?.label ?? 'All'}
              <span className="badge rounded-pill" style={{ background: on ? 'rgba(255,255,255,.25)' : (st?.bg ?? '#f1f5f9'), color: on ? '#fff' : (st?.color ?? '#334155') }}>{n}</span>
            </button>
          )
        })}
      </div>

      {isLoading ? (
        <div className="text-center py-5"><div className="spinner-border text-warning"></div></div>
      ) : orders.length === 0 ? (
        <div className="card border-0 shadow-sm text-center py-5" style={{ borderRadius: 16 }}>
          <i className="bi bi-bag" style={{ fontSize: 44, color: '#fdba74' }}></i>
          <div className="fw-semibold mt-2">No {tab === 'all' ? '' : STATUS[tab].label.toLowerCase() + ' '}orders</div>
          <div className="small text-muted">When a customer orders from the home page, it shows up here.</div>
        </div>
      ) : (
        <div className="row g-3">
          {orders.map(o => (
            <div key={o.id} className="col-md-6 col-xl-4">
              <OrderCard o={o} employees={employees} busy={busy}
                onStatus={onStatus}
                onAssign={(ord, employeeId) => assignMut.mutate({ id: ord.id, employeeId })}
                onDeliver={setDelivering}
                onAccept={(ord) => { markOrderHandled(ord.id); mut.mutate({ id: ord.id, status: 'confirmed' }) }} />
            </div>
          ))}
        </div>
      )}

      {(data?.orders?.last_page ?? 1) > 1 && (
        <div className="d-flex justify-content-center gap-2 mt-3">
          <button className="btn btn-sm btn-outline-secondary" disabled={page <= 1} onClick={() => setPage(p => p - 1)}>Previous</button>
          <span className="small align-self-center">Page {page} of {data.orders.last_page}</span>
          <button className="btn btn-sm btn-outline-secondary" disabled={page >= data.orders.last_page} onClick={() => setPage(p => p + 1)}>Next</button>
        </div>
      )}

      {delivering && (
        <DeliverOrderModal order={delivering}
          pay={{ payment_upi_id: pay?.upi_id, payment_upi_name: pay?.upi_name, payment_qr: pay?.qr_code }}
          busy={deliverMut.isPending}
          onClose={() => setDelivering(null)}
          steps={false}
          onSubmit={(fd) => deliverMut.mutateAsync({ id: delivering.id, fd })} />
      )}
    </div>
  )
}
