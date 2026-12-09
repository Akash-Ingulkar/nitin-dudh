import { useQuery } from '@tanstack/react-query'
import { customerPortalApi } from '../../services/api'
import { useAuth } from '../../context/AuthContext'
import { format } from 'date-fns'
import { useNavigate } from 'react-router-dom'

const C = {
  rose:   '#ea580c', roseD:   '#ea580c', roseL: '#fff7ed',
  green:  '#059669', greenL:  '#ecfdf5',
  blue:   '#9a3412', blueL:   '#fff7ed',
  red:    '#dc2626', redL:    '#fff1f2',
  yellow: '#d97706', yellowL: '#fffbeb',
  purple: '#7c3aed', purpleL: '#f5f3ff',
  slate:  '#64748b',
}

function StatPill({ icon, value, label, color, bg }) {
  return (
    <div style={{
      flex: 1, background: bg, borderRadius: 14,
      padding: '10px 12px', display: 'flex', alignItems: 'center', gap: 8,
    }}>
      <div style={{
        width: 32, height: 32, borderRadius: 8, background: color,
        display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0,
      }}>
        <i className={`bi ${icon}`} style={{ color: '#fff', fontSize: 14 }}></i>
      </div>
      <div>
        <div style={{ fontWeight: 800, fontSize: 17, color: '#1e293b', lineHeight: 1 }}>{value}</div>
        <div style={{ fontSize: 11, color: C.slate, marginTop: 2 }}>{label}</div>
      </div>
    </div>
  )
}

export default function CustomerDashboard() {
  const { user } = useAuth()
  const navigate  = useNavigate()

  const { data, isLoading } = useQuery({
    queryKey: ['customer-dashboard'],
    queryFn: () => customerPortalApi.dashboard().then(r => r.data),
    refetchInterval: 60000,
  })

  if (isLoading) return (
    <div style={{ textAlign: 'center', padding: '60px 0' }}>
      <div className="spinner-border" style={{ color: C.rose }}></div>
    </div>
  )

  const d            = data ?? {}
  const today        = d.today_delivery
  const recentDels   = d.recent_deliveries ?? []
  const employee     = d.customer?.employee?.user
  const outstanding  = Number(d.outstanding_balance ?? 0)
  const firstName    = user?.name?.split(' ')[0] ?? 'there'
  const initials     = employee?.name?.charAt(0)?.toUpperCase() ?? '?'

  const todayDone    = today?.status === 'completed'
  const todayFailed  = today?.status === 'failed'

  const completedDels = recentDels.filter(r => r.status === 'completed').length
  const totalLiters   = recentDels
    .filter(r => r.status === 'completed')
    .reduce((s, r) => s + Number(r.delivered_liters || 0), 0)

  return (
    <div style={{ maxWidth: 540, margin: '0 auto' }}>

      {/* ── Greeting hero ───────────────────────── */}
      <div style={{
        background: 'linear-gradient(135deg, #9a3412 0%, #ea580c 60%, #f97316 100%)',
        borderRadius: 22, padding: '22px 20px 20px', marginBottom: 18,
        boxShadow: '0 8px 30px rgba(234,88,12,0.25)',
        position: 'relative', overflow: 'hidden',
      }}>
        {/* decorative circles */}
        <div style={{
          position: 'absolute', top: -30, right: -30,
          width: 100, height: 100, borderRadius: '50%',
          background: 'rgba(255,255,255,0.08)',
        }} />
        <div style={{
          position: 'absolute', bottom: -20, right: 40,
          width: 60, height: 60, borderRadius: '50%',
          background: 'rgba(255,255,255,0.06)',
        }} />

        <div style={{ color: 'rgba(255,255,255,0.8)', fontSize: 13, marginBottom: 4 }}>
          {format(new Date(), 'EEEE, d MMMM yyyy')}
        </div>
        <div style={{ color: '#fff', fontWeight: 800, fontSize: 24, lineHeight: 1.2, marginBottom: 16 }}>
          Hello, {firstName}! 👋
        </div>
        <div style={{ display: 'flex', gap: 10 }}>
          <StatPill icon="bi-truck-front-fill" value={recentDels.length}  label="This week" color="#ea580c" bg="rgba(255,255,255,0.2)" />
          <StatPill icon="bi-droplet-fill"      value={`${totalLiters.toFixed(1)}L`} label="Received" color="#ea580c" bg="rgba(255,255,255,0.2)" />
          <StatPill icon="bi-check2-circle"     value={completedDels}     label="Delivered" color="#9a3412" bg="rgba(255,255,255,0.2)" />
        </div>
      </div>

      {/* ── Outstanding balance alert ────────────── */}
      {outstanding > 0 && (
        <div
          onClick={() => navigate('/customer/bills')}
          style={{
            background: 'linear-gradient(135deg, #dc2626, #ef4444)',
            borderRadius: 18, padding: '16px 18px', marginBottom: 14,
            cursor: 'pointer', boxShadow: '0 6px 20px rgba(220,38,38,0.3)',
            display: 'flex', alignItems: 'center', gap: 14,
          }}>
          <div style={{
            width: 48, height: 48, borderRadius: 14,
            background: 'rgba(255,255,255,0.2)',
            display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0,
          }}>
            <i className="bi bi-exclamation-triangle-fill" style={{ color: '#fff', fontSize: 22 }}></i>
          </div>
          <div style={{ flex: 1 }}>
            <div style={{ color: '#fff', fontWeight: 800, fontSize: 18, lineHeight: 1 }}>
              ₹{outstanding.toFixed(0)} Outstanding
            </div>
            <div style={{ color: 'rgba(255,255,255,0.8)', fontSize: 12, marginTop: 4 }}>
              Tap to view bill &amp; pay →
            </div>
          </div>
          <i className="bi bi-chevron-right" style={{ color: 'rgba(255,255,255,0.8)', fontSize: 18 }}></i>
        </div>
      )}

      {/* ── Today's Delivery ─────────────────────── */}
      <div style={{
        background: '#fff', borderRadius: 18, marginBottom: 14,
        boxShadow: '0 2px 12px rgba(0,0,0,0.07)',
        borderTop: `4px solid ${todayDone ? C.green : todayFailed ? C.red : C.yellow}`,
        overflow: 'hidden',
      }}>
        <div style={{ padding: '14px 16px' }}>
          <div style={{ fontSize: 12, fontWeight: 700, color: C.slate, textTransform: 'uppercase', letterSpacing: 1, marginBottom: 10 }}>
            <i className="bi bi-calendar-day me-1"></i>Today's Delivery
          </div>

          {today ? (
            <div className="d-flex align-items-center gap-3">
              <div style={{
                width: 52, height: 52, borderRadius: 14, flexShrink: 0,
                background: todayDone ? C.green : todayFailed ? C.red : C.yellow,
                display: 'flex', alignItems: 'center', justifyContent: 'center',
                boxShadow: `0 4px 12px ${todayDone ? C.green : C.yellow}50`,
              }}>
                <i className={`bi ${todayDone ? 'bi-check2-all' : todayFailed ? 'bi-x-lg' : 'bi-hourglass-split'}`}
                  style={{ color: '#fff', fontSize: 22 }}></i>
              </div>
              <div style={{ flex: 1 }}>
                <div style={{ fontWeight: 700, fontSize: 16, color: '#1e293b' }}>
                  {todayDone ? 'Delivered ✓' : todayFailed ? 'Delivery Failed' : 'Delivery Pending'}
                </div>
                {todayDone ? (
                  <div style={{ fontSize: 13, color: C.green, marginTop: 3 }}>
                    {today.delivered_liters} L delivered at{' '}
                    {today.delivered_at
                      ? new Date(today.delivered_at).toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit' })
                      : '—'}
                  </div>
                ) : (
                  <div style={{ fontSize: 13, color: C.slate, marginTop: 3 }}>
                    {today.allocated_liters} L allocated · awaiting delivery
                  </div>
                )}
              </div>
              <div style={{ textAlign: 'right', flexShrink: 0 }}>
                <div style={{ fontWeight: 800, fontSize: 22, color: todayDone ? C.green : C.yellow, lineHeight: 1 }}>
                  {todayDone ? today.delivered_liters : today.allocated_liters}
                  <span style={{ fontSize: 13, fontWeight: 500, color: C.slate }}> L</span>
                </div>
              </div>
            </div>
          ) : (
            <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
              <div style={{
                width: 48, height: 48, borderRadius: 14,
                background: '#f1f5f9',
                display: 'flex', alignItems: 'center', justifyContent: 'center',
              }}>
                <i className="bi bi-truck" style={{ color: C.slate, fontSize: 22 }}></i>
              </div>
              <div style={{ color: C.slate, fontSize: 14 }}>
                No delivery scheduled for today
              </div>
            </div>
          )}
        </div>
      </div>

      {/* ── Current Bill ────────────────────────── */}
      {d.current_bill && (
        <div
          onClick={() => navigate('/customer/bills')}
          style={{
            background: '#fff', borderRadius: 18, marginBottom: 14,
            boxShadow: '0 2px 12px rgba(0,0,0,0.07)',
            padding: '14px 16px', cursor: 'pointer',
          }}>
          <div style={{ fontSize: 12, fontWeight: 700, color: C.slate, textTransform: 'uppercase', letterSpacing: 1, marginBottom: 10 }}>
            <i className="bi bi-receipt-cutoff me-1"></i>Current Month Bill
          </div>
          <div className="d-flex align-items-center justify-content-between">
            <div>
              <div style={{ fontWeight: 700, fontSize: 17, color: '#1e293b' }}>
                {d.current_bill.billing_month}
              </div>
              <div style={{ fontSize: 12, color: C.slate, marginTop: 2 }}>
                {d.current_bill.total_liters} L · ₹{d.current_bill.rate_per_liter}/L
              </div>
            </div>
            <div className="d-flex align-items-center gap-3">
              <div style={{ textAlign: 'right' }}>
                <div style={{ fontWeight: 800, fontSize: 22, color: C.blue }}>
                  ₹{Number(d.current_bill.grand_total).toFixed(0)}
                </div>
                <div style={{
                  fontSize: 11, fontWeight: 700, marginTop: 3,
                  color: d.current_bill.status === 'paid' ? C.green : C.yellow,
                }}>
                  {d.current_bill.status === 'paid' ? '✓ Paid' : 'Pending'}
                </div>
              </div>
              <i className="bi bi-chevron-right" style={{ color: C.slate, fontSize: 16 }}></i>
            </div>
          </div>
        </div>
      )}

      {/* ── Recent Deliveries ───────────────────── */}
      <div style={{
        background: '#fff', borderRadius: 18, marginBottom: 14,
        boxShadow: '0 2px 12px rgba(0,0,0,0.07)',
        overflow: 'hidden',
      }}>
        <div style={{
          padding: '14px 16px 10px',
          display: 'flex', alignItems: 'center', justifyContent: 'space-between',
        }}>
          <div style={{ fontSize: 12, fontWeight: 700, color: C.slate, textTransform: 'uppercase', letterSpacing: 1 }}>
            <i className="bi bi-clock-history me-1"></i>Recent Deliveries
          </div>
          <span
            onClick={() => navigate('/customer/deliveries')}
            style={{ fontSize: 12, color: C.roseD, fontWeight: 600, cursor: 'pointer' }}>
            See all →
          </span>
        </div>

        {recentDels.length === 0 ? (
          <div style={{ textAlign: 'center', padding: '24px', color: C.slate, fontSize: 13 }}>
            No recent deliveries
          </div>
        ) : (
          <div>
            {recentDels.slice(0, 5).map((del, i) => {
              const done   = del.status === 'completed'
              const failed = del.status === 'failed'
              return (
                <div key={del.id} style={{
                  display: 'flex', alignItems: 'center', gap: 12,
                  padding: '10px 16px',
                  borderTop: i > 0 ? '1px solid #f1f5f9' : 'none',
                }}>
                  <div style={{
                    width: 36, height: 36, borderRadius: 10, flexShrink: 0,
                    background: done ? C.greenL : failed ? C.redL : C.yellowL,
                    display: 'flex', alignItems: 'center', justifyContent: 'center',
                  }}>
                    <i className={`bi ${done ? 'bi-check2' : failed ? 'bi-x' : 'bi-hourglass-split'}`}
                      style={{ color: done ? C.green : failed ? C.red : C.yellow, fontSize: 16 }}></i>
                  </div>
                  <div style={{ flex: 1 }}>
                    <div style={{ fontWeight: 600, fontSize: 14, color: '#1e293b' }}>
                      {String(del.delivery_date ?? '').slice(0, 10)}
                    </div>
                    {done && del.delivered_at && (
                      <div style={{ fontSize: 11, color: C.slate }}>
                        at {new Date(del.delivered_at).toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit' })}
                      </div>
                    )}
                  </div>
                  <div style={{ textAlign: 'right' }}>
                    <div style={{ fontWeight: 700, fontSize: 15, color: done ? C.green : C.slate }}>
                      {done ? del.delivered_liters : del.allocated_liters} L
                    </div>
                    <div style={{
                      fontSize: 10, fontWeight: 700,
                      color: done ? C.green : failed ? C.red : C.yellow,
                    }}>
                      {done ? 'Done' : failed ? 'Failed' : 'Pending'}
                    </div>
                  </div>
                </div>
              )
            })}
          </div>
        )}
      </div>

      {/* ── Delivery Person ─────────────────────── */}
      {employee && (
        <div style={{
          background: '#fff', borderRadius: 18, marginBottom: 8,
          boxShadow: '0 2px 12px rgba(0,0,0,0.07)',
          padding: '14px 16px',
        }}>
          <div style={{ fontSize: 12, fontWeight: 700, color: C.slate, textTransform: 'uppercase', letterSpacing: 1, marginBottom: 10 }}>
            <i className="bi bi-person-badge me-1"></i>Your Delivery Person
          </div>
          <div className="d-flex align-items-center gap-3">
            <div style={{
              width: 50, height: 50, borderRadius: 14,
              background: `linear-gradient(135deg, ${C.roseD}, ${C.rose})`,
              display: 'flex', alignItems: 'center', justifyContent: 'center',
              color: '#fff', fontWeight: 800, fontSize: 20, flexShrink: 0,
            }}>
              {initials}
            </div>
            <div style={{ flex: 1 }}>
              <div style={{ fontWeight: 700, fontSize: 16, color: '#1e293b' }}>{employee.name}</div>
              <a href={`tel:${employee.phone}`}
                style={{ fontSize: 13, color: C.roseD, textDecoration: 'none', display: 'flex', alignItems: 'center', gap: 4, marginTop: 3 }}>
                <i className="bi bi-telephone-fill" style={{ fontSize: 12 }}></i>
                {employee.phone}
              </a>
            </div>
            <a href={`tel:${employee.phone}`}
              style={{
                width: 42, height: 42, borderRadius: 12,
                background: C.roseL, border: `1px solid ${C.rose}30`,
                display: 'flex', alignItems: 'center', justifyContent: 'center',
              }}>
              <i className="bi bi-telephone-fill" style={{ color: C.rose, fontSize: 18 }}></i>
            </a>
          </div>
        </div>
      )}

      <div style={{ height: 8 }} />
    </div>
  )
}
