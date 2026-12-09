import { useEffect, useState } from 'react'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { toast } from 'react-toastify'
import { employeePortalApi } from '../../services/api'
import DeliverOrderModal from '../../components/common/DeliverOrderModal'
import { stopOrderRing } from '../../utils/orderAlert'

const rupees = (v) => `₹${Number(v ?? 0).toLocaleString('en-IN', { maximumFractionDigits: 2 })}`
const fmtDate = (s) => s ? new Date(s).toLocaleDateString('en-IN', { day: '2-digit', month: 'short' }) : 'Any day'
const mapsUrl = (address) => `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(address)}`
const PAY_MODE = {
  cash:         { label: 'Cash',         icon: 'bi-cash-coin',    color: '#15803d', bg: '#dcfce7' },
  online:       { label: 'Online / UPI', icon: 'bi-phone',        color: '#1d4ed8', bg: '#dbeafe' },
  monthly_bill: { label: 'Monthly bill', icon: 'bi-journal-plus', color: '#7c3aed', bg: '#ede9fe' },
}

/** Online (home page shop) orders the admin assigned to this delivery employee */
export default function ShopOrders() {
  const qc = useQueryClient()
  const [tab, setTab] = useState('pending')
  const [delivering, setDelivering] = useState(null)
  useEffect(() => { stopOrderRing() }, []) // opening Orders answers the new-order ring

  const { data, isLoading } = useQuery({
    queryKey: ['employee-shop-orders', tab],
    queryFn: () => employeePortalApi.shopOrders({ tab }).then(r => r.data),
    refetchInterval: 60_000,
  })
  const orders = data?.orders ?? []
  const today = data?.today ?? {}

  const deliverMut = useMutation({
    mutationFn: ({ id, fd }) => employeePortalApi.deliverShopOrder(id, fd),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['employee-shop-orders'] })
    },
    onError: (e) => toast.error(e.response?.data?.errors ? Object.values(e.response.data.errors)[0][0] : (e.response?.data?.message || 'Could not save')),
  })

  const today3 = [
    { label: 'Cash', value: today.cash, ...PAY_MODE.cash },
    { label: 'Online', value: today.online, ...PAY_MODE.online },
    { label: 'To bill', value: today.billed, ...PAY_MODE.monthly_bill },
  ]

  return (
    <div>
      <div className="d-flex align-items-center justify-content-between mb-3">
        <div>
          <h5 className="fw-bold mb-0"><i className="bi bi-bag-check-fill me-2" style={{ color: '#ea580c' }}></i>Online Orders</h5>
          <div className="small text-muted">Orders the admin gave you to deliver</div>
        </div>
        {data?.pending > 0 && <span className="badge rounded-pill" style={{ background: '#ea580c', fontSize: 13 }}>{data.pending} to deliver</span>}
      </div>

      {/* today's collection */}
      <div className="d-flex gap-2 mb-3">
        {today3.map(s => (
          <div key={s.label} className="flex-fill p-2 text-center bg-white shadow-sm" style={{ borderRadius: 14 }}>
            <div style={{ color: s.color, fontSize: 16 }}><i className={`bi ${s.icon}`}></i></div>
            <div className="fw-bold" style={{ color: s.color }}>{rupees(s.value)}</div>
            <div className="text-muted" style={{ fontSize: 11 }}>{s.label} today</div>
          </div>
        ))}
      </div>

      <div className="d-flex p-1 mb-3 bg-white shadow-sm" style={{ borderRadius: 12 }}>
        {[['pending', 'To deliver', 'bi-hourglass-split'], ['done', 'Delivered', 'bi-check2-all']].map(([k, l, ic]) => (
          <button key={k} type="button" onClick={() => setTab(k)} className="btn btn-sm flex-fill fw-semibold"
            style={{ borderRadius: 9, background: tab === k ? 'linear-gradient(135deg,#9a3412,#f97316)' : 'transparent', color: tab === k ? '#fff' : '#64748b', border: 0, padding: '8px 0' }}>
            <i className={`bi ${ic} me-1`}></i>{l}
          </button>
        ))}
      </div>

      {isLoading ? (
        <div className="text-center py-5"><div className="spinner-border text-warning"></div></div>
      ) : orders.length === 0 ? (
        <div className="text-center py-5 bg-white shadow-sm" style={{ borderRadius: 16 }}>
          <i className="bi bi-bag" style={{ fontSize: 40, color: '#fdba74' }}></i>
          <div className="fw-semibold mt-2">{tab === 'pending' ? 'No orders to deliver' : 'No orders delivered in the last 7 days'}</div>
          <div className="small text-muted">{tab === 'pending' ? 'When the admin assigns an online order to you, it shows here.' : ''}</div>
        </div>
      ) : (
        <div className="d-grid gap-3">
          {orders.map(o => {
            const pm = o.payment_mode ? PAY_MODE[o.payment_mode] : null
            return (
              <div key={o.id} className="bg-white shadow-sm p-3" style={{ borderRadius: 16, borderLeft: `4px solid ${pm ? pm.color : '#f97316'}` }}>
                <div className="d-flex align-items-start justify-content-between gap-2">
                  <div>
                    <div className="fw-bold" style={{ color: '#1e293b' }}>{o.customer_name}</div>
                    <div className="small text-muted">#{o.order_no} · Deliver: <b className="text-dark">{fmtDate(o.delivery_date)}</b></div>
                  </div>
                  <div className="text-end">
                    <div className="fw-bold" style={{ fontSize: 18, color: '#9a3412' }}>{rupees(o.total)}</div>
                    {o.customer_id
                      ? <span className="badge bg-success-subtle text-success" style={{ fontSize: 10.5 }}>Line customer</span>
                      : <span className="badge bg-warning-subtle text-warning-emphasis" style={{ fontSize: 10.5 }}>Collect payment</span>}
                  </div>
                </div>

                <div className="small mt-2" style={{ color: '#475569' }}><i className="bi bi-geo-alt-fill me-1 text-danger"></i>{o.address}</div>
                {o.notes && <div className="small mt-1" style={{ color: '#9a3412' }}><i className="bi bi-chat-left-text me-1"></i>{o.notes}</div>}

                <div className="mt-2 p-2" style={{ background: '#f8fafc', borderRadius: 10 }}>
                  {o.items.map(i => (
                    <div key={i.id} className="d-flex justify-content-between small py-1">
                      <span><b>{i.quantity} ×</b> {i.product_name} <span className="text-muted">({i.unit})</span></span>
                      <span className="text-nowrap">{rupees(i.amount)}</span>
                    </div>
                  ))}
                </div>

                {pm && (
                  <div className="mt-2 p-2 small fw-semibold" style={{ background: pm.bg, color: pm.color, borderRadius: 10 }}>
                    <i className={`bi ${pm.icon} me-1`}></i>
                    {o.payment_mode === 'monthly_bill' ? 'Added to monthly bill' : `${pm.label} received · ${rupees(o.paid_amount)}`}
                    {o.delivered_at && <span className="fw-normal"> · {new Date(o.delivered_at).toLocaleString('en-IN', { day: '2-digit', month: 'short', hour: '2-digit', minute: '2-digit' })}</span>}
                  </div>
                )}

                <div className="d-flex gap-2 mt-3">
                  <a href={`tel:${o.phone}`} className="btn btn-sm btn-outline-secondary" style={{ borderRadius: 10 }}><i className="bi bi-telephone-fill"></i></a>
                  <a href={mapsUrl(o.address)} target="_blank" rel="noreferrer" className="btn btn-sm btn-outline-success" style={{ borderRadius: 10 }}><i className="bi bi-sign-turn-right-fill me-1"></i>Map</a>
                  {!pm && (
                    <button type="button" className="btn btn-sm text-white fw-bold flex-fill" onClick={() => setDelivering(o)}
                      style={{ background: 'linear-gradient(135deg,#15803d,#22c55e)', borderRadius: 10 }}>
                      <i className="bi bi-check2-circle me-1"></i>Deliver & take payment
                    </button>
                  )}
                </div>
              </div>
            )
          })}
        </div>
      )}

      {delivering && (
        <DeliverOrderModal order={delivering} pay={data} busy={deliverMut.isPending}
          onClose={() => setDelivering(null)}
          onSubmit={(fd) => deliverMut.mutateAsync({ id: delivering.id, fd })} />
      )}
    </div>
  )
}
