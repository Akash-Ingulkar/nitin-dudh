import { useState } from 'react'
import { useQuery } from '@tanstack/react-query'
import { customerPortalApi } from '../../services/api'
import { format } from 'date-fns'

const C = {
  green:  '#059669', greenL:  '#ecfdf5',
  blue:   '#9a3412', blueL:   '#fff7ed',
  red:    '#dc2626', redL:    '#fff1f2',
  yellow: '#d97706', yellowL: '#fffbeb',
  slate:  '#64748b',
}

function DeliveryItem({ del, idx }) {
  const done   = del.status === 'completed'
  const failed = del.status === 'failed'
  const accent = done ? C.green : failed ? C.red : C.yellow
  const accentL = done ? C.greenL : failed ? C.redL : C.yellowL

  const dateStr  = String(del.delivery_date ?? '').slice(0, 10)
  const timeStr  = done && del.delivered_at
    ? new Date(del.delivered_at).toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit' })
    : null

  return (
    <div style={{
      background: '#fff', borderRadius: 16, marginBottom: 10,
      boxShadow: '0 2px 10px rgba(0,0,0,0.06)',
      borderLeft: `4px solid ${accent}`,
      display: 'flex', alignItems: 'center', gap: 12, padding: '12px 14px',
    }}>
      {/* Status circle */}
      <div style={{
        width: 44, height: 44, borderRadius: 12, flexShrink: 0,
        background: accentL,
        display: 'flex', alignItems: 'center', justifyContent: 'center',
      }}>
        <i className={`bi ${done ? 'bi-check2-all' : failed ? 'bi-x-circle' : 'bi-hourglass-split'}`}
          style={{ color: accent, fontSize: 20 }}></i>
      </div>

      {/* Date + time */}
      <div style={{ flex: 1 }}>
        <div style={{ fontWeight: 700, fontSize: 15, color: '#1e293b' }}>{dateStr}</div>
        {timeStr && (
          <div style={{ fontSize: 12, color: C.slate, marginTop: 2 }}>
            <i className="bi bi-clock me-1" style={{ fontSize: 11 }}></i>Delivered at {timeStr}
          </div>
        )}
        {failed && del.notes && (
          <div style={{ fontSize: 12, color: C.red, marginTop: 2 }}>
            <i className="bi bi-info-circle me-1" style={{ fontSize: 11 }}></i>{del.notes}
          </div>
        )}
        {!done && !failed && (
          <div style={{ fontSize: 12, color: C.yellow, marginTop: 2 }}>Delivery pending…</div>
        )}
      </div>

      {/* Liters */}
      <div style={{ textAlign: 'right', flexShrink: 0 }}>
        <div style={{ fontWeight: 800, fontSize: 20, color: accent, lineHeight: 1 }}>
          {done ? del.delivered_liters : del.allocated_liters}
          <span style={{ fontSize: 12, fontWeight: 500, color: C.slate }}> L</span>
        </div>
        <div style={{
          fontSize: 11, fontWeight: 700, marginTop: 3,
          padding: '2px 8px', borderRadius: 20,
          background: accentL, color: accent, display: 'inline-block',
        }}>
          {done ? 'Delivered' : failed ? 'Failed' : 'Pending'}
        </div>
      </div>
    </div>
  )
}

export default function CustomerDeliveries() {
  const [month, setMonth] = useState(format(new Date(), 'yyyy-MM'))

  const { data, isLoading } = useQuery({
    queryKey: ['customer-deliveries', month],
    queryFn: () => customerPortalApi.deliveries({ month, per_page: 50 }).then(r => r.data),
  })

  const deliveries   = data?.data ?? []
  const completed    = deliveries.filter(d => d.status === 'completed')
  const pending      = deliveries.filter(d => d.status === 'pending')
  const failed       = deliveries.filter(d => d.status === 'failed')
  const totalLiters  = completed.reduce((s, d) => s + Number(d.delivered_liters || 0), 0)
  const completionPct = deliveries.length > 0
    ? Math.round((completed.length / deliveries.length) * 100)
    : 0

  return (
    <div style={{ maxWidth: 540, margin: '0 auto' }}>

      {/* ── Header ─────────────────────────────── */}
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 16 }}>
        <div>
          <div style={{ fontWeight: 800, fontSize: 22, color: '#1e293b' }}>Deliveries</div>
          <div style={{ fontSize: 13, color: C.slate, marginTop: 2 }}>
            {format(new Date(month + '-01'), 'MMMM yyyy')}
          </div>
        </div>
        <input type="month" value={month} onChange={e => setMonth(e.target.value)}
          style={{
            border: '1.5px solid #d1fae5', borderRadius: 10,
            padding: '6px 10px', fontSize: 13, color: '#1e293b',
            background: '#fff', outline: 'none', cursor: 'pointer',
            boxShadow: '0 2px 8px rgba(5,150,105,0.1)',
          }} />
      </div>

      {/* ── Progress card ──────────────────────── */}
      <div style={{
        background: `linear-gradient(135deg, ${C.green} 0%, #0d9488 100%)`,
        borderRadius: 20, padding: '18px 20px', marginBottom: 14,
        boxShadow: '0 6px 24px rgba(5,150,105,0.25)',
      }}>
        {/* Progress bar */}
        <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 8 }}>
          <span style={{ color: 'rgba(255,255,255,0.85)', fontSize: 13, fontWeight: 600 }}>
            Delivery Completion
          </span>
          <span style={{ color: '#fff', fontWeight: 800, fontSize: 15 }}>{completionPct}%</span>
        </div>
        <div style={{ background: 'rgba(255,255,255,0.2)', borderRadius: 6, height: 8, marginBottom: 16 }}>
          <div style={{
            height: 8, borderRadius: 6,
            width: `${completionPct}%`,
            background: '#fff',
            transition: 'width 0.6s ease',
          }} />
        </div>

        {/* Stats row */}
        <div style={{ display: 'flex', gap: 0 }}>
          {[
            { label: 'Total',     value: deliveries.length,       color: 'rgba(255,255,255,0.7)' },
            { label: 'Delivered', value: completed.length,        color: 'rgba(255,255,255,0.7)' },
            { label: 'Litres',    value: `${totalLiters.toFixed(1)}L`, color: 'rgba(255,255,255,0.7)' },
            { label: 'Pending',   value: pending.length,          color: 'rgba(255,255,255,0.7)' },
          ].map((s, i) => (
            <div key={s.label} style={{
              flex: 1, textAlign: 'center',
              borderLeft: i > 0 ? '1px solid rgba(255,255,255,0.2)' : 'none',
            }}>
              <div style={{ color: '#fff', fontWeight: 800, fontSize: 18, lineHeight: 1 }}>{s.value}</div>
              <div style={{ color: s.color, fontSize: 11, marginTop: 3 }}>{s.label}</div>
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
      {!isLoading && deliveries.length === 0 && (
        <div style={{
          background: '#fff', borderRadius: 20, padding: '48px 24px',
          textAlign: 'center', boxShadow: '0 2px 12px rgba(0,0,0,0.06)',
        }}>
          <div style={{ fontSize: 52, marginBottom: 12 }}>🚚</div>
          <div style={{ fontWeight: 700, fontSize: 17, color: '#1e293b', marginBottom: 6 }}>No deliveries</div>
          <div style={{ fontSize: 13, color: C.slate }}>No deliveries recorded for this month</div>
        </div>
      )}

      {/* ── Pending first ───────────────────────── */}
      {!isLoading && pending.length > 0 && (
        <>
          <div style={{ fontSize: 11, fontWeight: 800, color: C.slate, textTransform: 'uppercase',
            letterSpacing: 1.2, marginBottom: 8, display: 'flex', alignItems: 'center', gap: 5 }}>
            <i className="bi bi-hourglass-split" style={{ color: C.yellow }}></i>
            Pending ({pending.length})
          </div>
          {pending.map((d, i) => <DeliveryItem key={d.id} del={d} idx={i} />)}
        </>
      )}

      {/* ── Failed ──────────────────────────────── */}
      {!isLoading && failed.length > 0 && (
        <>
          <div style={{ fontSize: 11, fontWeight: 800, color: C.slate, textTransform: 'uppercase',
            letterSpacing: 1.2, marginBottom: 8, marginTop: 4, display: 'flex', alignItems: 'center', gap: 5 }}>
            <i className="bi bi-x-circle" style={{ color: C.red }}></i>
            Failed ({failed.length})
          </div>
          {failed.map((d, i) => <DeliveryItem key={d.id} del={d} idx={i} />)}
        </>
      )}

      {/* ── Completed ───────────────────────────── */}
      {!isLoading && completed.length > 0 && (
        <>
          <div style={{ fontSize: 11, fontWeight: 800, color: C.slate, textTransform: 'uppercase',
            letterSpacing: 1.2, marginBottom: 8, marginTop: 4, display: 'flex', alignItems: 'center', gap: 5 }}>
            <i className="bi bi-check2-all" style={{ color: C.green }}></i>
            Completed ({completed.length})
          </div>
          {completed.map((d, i) => <DeliveryItem key={d.id} del={d} idx={i} />)}
        </>
      )}

      <div style={{ height: 8 }} />
    </div>
  )
}
