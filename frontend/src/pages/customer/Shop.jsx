import { useState } from 'react'
import { useQuery, useQueryClient } from '@tanstack/react-query'
import { customerPortalApi } from '../../services/api'
import ProductsSection from '../../components/landing/ProductCards'

const rupees = (v) => `₹${Number(v ?? 0).toLocaleString('en-IN', { maximumFractionDigits: 2 })}`
const fmtDate = (s) => s ? new Date(s).toLocaleDateString('en-IN', { day: '2-digit', month: 'short' }) : null

/** where the order is right now, as the customer should see it */
function orderStage(o) {
  if (o.status === 'cancelled') return { label: 'Cancelled', icon: 'bi-x-circle-fill', color: '#64748b', bg: '#f1f5f9', step: -1 }
  if (o.status === 'delivered') return { label: 'Delivered', icon: 'bi-check-circle-fill', color: '#15803d', bg: '#dcfce7', step: 3 }
  if (o.assigned) return { label: 'Out for delivery', icon: 'bi-truck', color: '#1d4ed8', bg: '#dbeafe', step: 2 }
  if (o.status === 'confirmed') return { label: 'Confirmed', icon: 'bi-hand-thumbs-up-fill', color: '#1d4ed8', bg: '#dbeafe', step: 1 }
  return { label: 'Order placed', icon: 'bi-bag-check-fill', color: '#c2410c', bg: '#ffedd5', step: 0 }
}
const PAID = { cash: 'Paid by cash', online: 'Paid online', monthly_bill: 'Added to monthly bill' }

function MyOrders({ orders, onShop }) {
  if (!orders.length) {
    return (
      <div className="text-center py-5 bg-white shadow-sm" style={{ borderRadius: 18 }}>
        <i className="bi bi-bag" style={{ fontSize: 44, color: '#fdba74' }}></i>
        <div className="fw-semibold mt-2">No orders yet</div>
        <div className="small text-muted mb-3">Order curd, paneer, ghee and more — delivered with your milk.</div>
        <button type="button" className="btn text-white fw-semibold" style={{ background: 'linear-gradient(135deg,#9a3412,#f97316)', borderRadius: 12 }} onClick={onShop}>
          <i className="bi bi-bag-heart me-1"></i>Start shopping
        </button>
      </div>
    )
  }
  const STEPS = ['Placed', 'Confirmed', 'On the way', 'Delivered']
  return (
    <div className="d-grid gap-3">
      {orders.map(o => {
        const st = orderStage(o)
        return (
          <div key={o.id} className="bg-white shadow-sm p-3" style={{ borderRadius: 18 }}>
            <div className="d-flex align-items-start justify-content-between gap-2">
              <div>
                <div className="fw-bold" style={{ color: '#1e293b' }}>Order #{o.order_no}</div>
                <div className="small text-muted">
                  {new Date(o.created_at).toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' })}
                  {o.delivery_date && <> · Delivery {fmtDate(o.delivery_date)}</>}
                </div>
              </div>
              <span className="badge rounded-pill d-inline-flex align-items-center gap-1" style={{ background: st.bg, color: st.color, fontSize: 12, padding: '6px 10px' }}>
                <i className={`bi ${st.icon}`}></i>{st.label}
              </span>
            </div>

            {st.step >= 0 && (
              <div className="d-flex align-items-center my-3">
                {STEPS.map((label, i) => (
                  <div key={label} className="d-flex flex-column align-items-center" style={{ flex: 1, position: 'relative' }}>
                    {i > 0 && <div style={{ position: 'absolute', top: 9, right: '50%', width: '100%', height: 3, background: i <= st.step ? '#16a34a' : '#e2e8f0' }} />}
                    <span style={{ position: 'relative', width: 20, height: 20, borderRadius: '50%', background: i <= st.step ? '#16a34a' : '#e2e8f0', color: '#fff', display: 'grid', placeItems: 'center', fontSize: 11 }}>
                      {i <= st.step && <i className="bi bi-check-lg"></i>}
                    </span>
                    <span className="mt-1 text-center" style={{ fontSize: 10.5, color: i <= st.step ? '#15803d' : '#94a3b8', fontWeight: i === st.step ? 700 : 500 }}>{label}</span>
                  </div>
                ))}
              </div>
            )}

            <div className="p-2" style={{ background: '#f8fafc', borderRadius: 12 }}>
              {o.items.map(i => (
                <div key={i.id} className="d-flex justify-content-between small py-1">
                  <span><b>{i.quantity} ×</b> {i.product_name} <span className="text-muted">({i.unit})</span></span>
                  <span className="text-nowrap">{rupees(i.amount)}</span>
                </div>
              ))}
              <div className="d-flex justify-content-between fw-bold pt-2 mt-1" style={{ borderTop: '1px dashed #cbd5e1' }}>
                <span>Total</span><span style={{ color: '#9a3412' }}>{rupees(o.total)}</span>
              </div>
            </div>

            {o.status === 'delivered' && o.payment_mode && (
              <div className="small mt-2 fw-semibold" style={{ color: o.payment_mode === 'monthly_bill' ? '#7c3aed' : '#15803d' }}>
                <i className={`bi ${o.payment_mode === 'monthly_bill' ? 'bi-journal-plus' : 'bi-cash-coin'} me-1`}></i>
                {PAID[o.payment_mode]}{o.payment_mode !== 'monthly_bill' && o.paid_amount ? ` · ${rupees(o.paid_amount)}` : ''}
              </div>
            )}
          </div>
        )
      })}
    </div>
  )
}

/** Customer panel → Shop: browse all products, order, and track own orders */
export default function CustomerShop() {
  const qc = useQueryClient()
  const [tab, setTab] = useState('shop')

  const { data: account } = useQuery({
    queryKey: ['customer-shop-profile'],
    queryFn: () => customerPortalApi.shopProfile().then(r => r.data),
    staleTime: 10 * 60 * 1000,
  })
  const { data: orders = [] } = useQuery({
    queryKey: ['customer-shop-orders'],
    queryFn: () => customerPortalApi.shopOrders().then(r => r.data),
    refetchInterval: tab === 'orders' ? 30_000 : false,
  })
  const active = orders.filter(o => o.status === 'new' || o.status === 'confirmed').length

  return (
    <div style={{ maxWidth: 1240, margin: '0 auto' }}>
      <div className="d-flex align-items-center justify-content-between gap-2 mb-3">
        <div>
          <h5 className="fw-bold mb-0" style={{ color: '#431407' }}><i className="bi bi-bag-heart-fill me-2" style={{ color: '#ea580c' }}></i>Shop</h5>
          <div className="small text-muted">Order dairy products — delivered to your home</div>
        </div>
      </div>

      <div className="d-flex p-1 mb-3 bg-white shadow-sm" style={{ borderRadius: 14, maxWidth: 420 }}>
        {[['shop', 'All Products', 'bi-grid-fill'], ['orders', 'My Orders', 'bi-receipt']].map(([k, l, ic]) => (
          <button key={k} type="button" onClick={() => setTab(k)} className="btn btn-sm flex-fill fw-semibold position-relative"
            style={{ borderRadius: 11, border: 0, padding: '9px 0', background: tab === k ? 'linear-gradient(135deg,#9a3412,#f97316)' : 'transparent', color: tab === k ? '#fff' : '#64748b' }}>
            <i className={`bi ${ic} me-1`}></i>{l}
            {k === 'orders' && active > 0 && (
              <span className="badge rounded-pill ms-1" style={{ background: tab === k ? '#fff' : '#ea580c', color: tab === k ? '#9a3412' : '#fff' }}>{active}</span>
            )}
          </button>
        ))}
      </div>

      {tab === 'shop' ? (
        <ProductsSection
          heading={false}
          account={account}
          cartKey="nd-cart-customer"
          cartBottom="calc(84px + env(safe-area-inset-bottom, 0px))"
          placeOrder={customerPortalApi.placeShopOrder}
          onPlaced={() => qc.invalidateQueries({ queryKey: ['customer-shop-orders'] })}
        />
      ) : (
        <div style={{ maxWidth: 640, paddingBottom: 24 }}>
          <MyOrders orders={orders} onShop={() => setTab('shop')} />
        </div>
      )}
    </div>
  )
}
