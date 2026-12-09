import { useQuery } from '@tanstack/react-query'
import { customerPortalApi } from '../../services/api'

const C = {
  green:  '#059669', greenL:  '#ecfdf5',
  blue:   '#9a3412', blueL:   '#fff7ed',
  purple: '#7c3aed', purpleL: '#f5f3ff',
  slate:  '#64748b',
}

const METHOD = {
  cash:          { icon: 'bi-cash-stack',           color: '#059669', label: 'Cash'         },
  upi:           { icon: 'bi-phone',                color: '#7c3aed', label: 'UPI'          },
  bank_transfer: { icon: 'bi-bank2',                color: '#9a3412', label: 'Bank Transfer' },
}

export default function CustomerPayments() {
  const { data, isLoading } = useQuery({
    queryKey: ['customer-payments'],
    queryFn: () => customerPortalApi.payments({ per_page: 20 }).then(r => r.data),
  })

  const payments    = data?.data ?? []
  const totalPaid   = payments.reduce((s, p) => s + Number(p.amount || 0), 0)
  const cashTotal   = payments.filter(p => p.payment_method === 'cash').reduce((s, p) => s + Number(p.amount || 0), 0)
  const upiTotal    = payments.filter(p => p.payment_method === 'upi').reduce((s, p) => s + Number(p.amount || 0), 0)

  return (
    <div style={{ maxWidth: 540, margin: '0 auto' }}>

      {/* ── Header ──────────────────────────────── */}
      <div style={{ marginBottom: 16 }}>
        <div style={{ fontWeight: 800, fontSize: 22, color: '#1e293b' }}>Payment History</div>
        <div style={{ fontSize: 13, color: C.slate, marginTop: 2 }}>
          Your milk bill payments
        </div>
      </div>

      {/* ── Hero total card ──────────────────────── */}
      <div style={{
        background: 'linear-gradient(135deg, #059669 0%, #7c3aed 100%)',
        borderRadius: 22, padding: '22px 20px', marginBottom: 14,
        boxShadow: '0 8px 30px rgba(5,150,105,0.25)',
        textAlign: 'center', position: 'relative', overflow: 'hidden',
      }}>
        <div style={{
          position: 'absolute', top: -30, right: -30,
          width: 100, height: 100, borderRadius: '50%',
          background: 'rgba(255,255,255,0.08)',
        }} />
        <div style={{ color: 'rgba(255,255,255,0.8)', fontSize: 13, marginBottom: 6 }}>
          Total Amount Paid
        </div>
        <div style={{ color: '#fff', fontWeight: 900, fontSize: 38, lineHeight: 1, marginBottom: 16 }}>
          ₹{totalPaid.toFixed(0)}
        </div>
        <div style={{ display: 'flex', gap: 10, justifyContent: 'center' }}>
          {[
            { label: 'Transactions', value: payments.length, icon: 'bi-receipt' },
            { label: 'Cash',         value: `₹${cashTotal.toFixed(0)}`, icon: 'bi-cash' },
            { label: 'UPI',          value: `₹${upiTotal.toFixed(0)}`,  icon: 'bi-phone' },
          ].map(s => (
            <div key={s.label} style={{
              flex: 1, background: 'rgba(255,255,255,0.15)',
              borderRadius: 12, padding: '8px 6px', textAlign: 'center',
            }}>
              <i className={`bi ${s.icon}`} style={{ color: 'rgba(255,255,255,0.7)', fontSize: 16, display: 'block', marginBottom: 4 }}></i>
              <div style={{ color: '#fff', fontWeight: 700, fontSize: 14, lineHeight: 1 }}>{s.value}</div>
              <div style={{ color: 'rgba(255,255,255,0.65)', fontSize: 11, marginTop: 2 }}>{s.label}</div>
            </div>
          ))}
        </div>
      </div>

      {/* ── Loading ─────────────────────────────── */}
      {isLoading && (
        <div style={{ textAlign: 'center', padding: '40px 0' }}>
          <div className="spinner-border" style={{ color: C.green }}></div>
        </div>
      )}

      {/* ── Empty ────────────────────────────────── */}
      {!isLoading && payments.length === 0 && (
        <div style={{
          background: '#fff', borderRadius: 20, padding: '48px 24px',
          textAlign: 'center', boxShadow: '0 2px 12px rgba(0,0,0,0.06)',
        }}>
          <div style={{ fontSize: 52, marginBottom: 12 }}>💳</div>
          <div style={{ fontWeight: 700, fontSize: 17, color: '#1e293b', marginBottom: 6 }}>No payments yet</div>
          <div style={{ fontSize: 13, color: C.slate }}>Your payment history will appear here</div>
        </div>
      )}

      {/* ── Payment list ────────────────────────── */}
      {!isLoading && payments.length > 0 && (
        <div>
          <div style={{ fontSize: 11, fontWeight: 800, color: C.slate, textTransform: 'uppercase',
            letterSpacing: 1.2, marginBottom: 10, display: 'flex', alignItems: 'center', gap: 5 }}>
            <i className="bi bi-list-ul" style={{ color: C.green }}></i>
            All Transactions
          </div>
          {payments.map((p, i) => {
            const method = METHOD[p.payment_method] ?? METHOD.cash
            const date   = p.payment_date
              ? new Date(p.payment_date).toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' })
              : '—'

            return (
              <div key={p.id} style={{
                background: '#fff', borderRadius: 16, marginBottom: 10,
                boxShadow: '0 2px 10px rgba(0,0,0,0.06)',
                padding: '14px 16px',
                display: 'flex', alignItems: 'center', gap: 14,
              }}>
                {/* Method icon */}
                <div style={{
                  width: 48, height: 48, borderRadius: 14, flexShrink: 0,
                  background: method.color + '15',
                  display: 'flex', alignItems: 'center', justifyContent: 'center',
                  border: `1px solid ${method.color}25`,
                }}>
                  <i className={`bi ${method.icon}`} style={{ color: method.color, fontSize: 22 }}></i>
                </div>

                {/* Details */}
                <div style={{ flex: 1, minWidth: 0 }}>
                  <div style={{ fontWeight: 700, fontSize: 15, color: '#1e293b' }}>
                    {p.bill?.billing_month ?? '—'}
                  </div>
                  <div style={{ fontSize: 12, color: C.slate, marginTop: 3, display: 'flex', alignItems: 'center', gap: 6 }}>
                    <i className="bi bi-calendar3" style={{ fontSize: 11 }}></i>
                    {date}
                    <span style={{ color: '#cbd5e1' }}>·</span>
                    <span style={{
                      background: method.color + '15', color: method.color,
                      padding: '1px 8px', borderRadius: 20, fontSize: 11, fontWeight: 600,
                    }}>{method.label}</span>
                  </div>
                  {p.notes && (
                    <div style={{ fontSize: 11, color: C.slate, marginTop: 3 }}>
                      <i className="bi bi-chat-text me-1" style={{ fontSize: 10 }}></i>{p.notes}
                    </div>
                  )}
                </div>

                {/* Amount */}
                <div style={{ textAlign: 'right', flexShrink: 0 }}>
                  <div style={{ fontWeight: 800, fontSize: 20, color: C.green, lineHeight: 1 }}>
                    ₹{Number(p.amount).toFixed(0)}
                  </div>
                  <div style={{
                    fontSize: 11, fontWeight: 700, marginTop: 4,
                    background: C.greenL, color: C.green,
                    padding: '2px 8px', borderRadius: 20, display: 'inline-block',
                  }}>
                    <i className="bi bi-check2-circle me-1" style={{ fontSize: 10 }}></i>Paid
                  </div>
                </div>
              </div>
            )
          })}
        </div>
      )}

      <div style={{ height: 8 }} />
    </div>
  )
}
