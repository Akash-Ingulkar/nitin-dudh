import { useState } from 'react'
import { useQuery } from '@tanstack/react-query'
import { useTranslation } from 'react-i18next'
import { reportApi } from '../../services/api'
import { format } from 'date-fns'
import { useAuth } from '../../context/AuthContext'
import {
  BarChart, Bar, LineChart, Line, AreaChart, Area,
  XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer,
  PieChart, Pie, Cell,
} from 'recharts'

/* ── colour tokens ──────────────────────────────────────────── */
const C = {
  blue:   '#9a3412', blueL: '#f97316',
  green:  '#059669', greenL: '#10b981',
  orange: '#d97706', orangeL: '#f59e0b',
  red:    '#dc2626', redL: '#ef4444',
  purple: '#7c3aed', purpleL: '#a78bfa',
  teal:   '#0d9488', tealL: '#14b8a6',
}

/* ── Gradient stat card ─────────────────────────────────────── */
function StatCard({ icon, label, value, sub, from, to, link, hidden, visible, onToggleVisible }) {
  const { t } = useTranslation()
  const displayValue = hidden && !visible ? '₹ ••••••' : value

  return (
    <div className="col-xl-3 col-md-6">
      <div
        onClick={link ? () => window.location.href = link : undefined}
        style={{
          background: `linear-gradient(135deg, ${from} 0%, ${to} 100%)`,
          borderRadius: 18,
          padding: '20px 22px',
          color: '#fff',
          boxShadow: `0 8px 24px ${from}40`,
          cursor: link ? 'pointer' : 'default',
          transition: 'transform 0.15s, box-shadow 0.15s',
          position: 'relative',
          overflow: 'hidden',
        }}
        onMouseEnter={e => { e.currentTarget.style.transform = 'translateY(-3px)'; e.currentTarget.style.boxShadow = `0 14px 32px ${from}55` }}
        onMouseLeave={e => { e.currentTarget.style.transform = 'none'; e.currentTarget.style.boxShadow = `0 8px 24px ${from}40` }}
      >
        {/* decorative circle */}
        <div style={{
          position: 'absolute', top: -20, right: -20,
          width: 90, height: 90, borderRadius: '50%',
          background: 'rgba(255,255,255,0.1)',
        }} />
        <div style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between' }}>
          <div>
            <div style={{ fontSize: 12, fontWeight: 600, opacity: 0.85, textTransform: 'uppercase', letterSpacing: 0.8, marginBottom: 8 }}>
              {label}
            </div>
            <div style={{ fontSize: 32, fontWeight: 900, lineHeight: 1, marginBottom: 6 }}>{displayValue}</div>
            {sub && <div style={{ fontSize: 12, opacity: 0.8 }}>{sub}</div>}
          </div>
          <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 8, flexShrink: 0 }}>
            <div style={{
              width: 48, height: 48, borderRadius: 14,
              background: 'rgba(255,255,255,0.2)',
              display: 'flex', alignItems: 'center', justifyContent: 'center',
            }}>
              <i className={`bi ${icon}`} style={{ fontSize: 22 }}></i>
            </div>
            {hidden && (
              <button
                type="button"
                onClick={e => { e.stopPropagation(); onToggleVisible() }}
                style={{
                  background: 'rgba(255,255,255,0.2)',
                  border: '1px solid rgba(255,255,255,0.35)',
                  borderRadius: 8, padding: '4px 10px',
                  color: '#fff', cursor: 'pointer', fontSize: 13,
                  display: 'flex', alignItems: 'center', gap: 5,
                  transition: 'background 0.15s',
                }}
                onMouseEnter={e => e.currentTarget.style.background = 'rgba(255,255,255,0.32)'}
                onMouseLeave={e => e.currentTarget.style.background = 'rgba(255,255,255,0.2)'}
                title={visible ? t('dashboard.hideAmount') : t('dashboard.showAmount')}
              >
                <i className={`bi ${visible ? 'bi-eye-slash-fill' : 'bi-eye-fill'}`} style={{ fontSize: 14 }}></i>
                <span style={{ fontSize: 11, fontWeight: 600 }}>{visible ? t('common.hide') : t('common.show')}</span>
              </button>
            )}
          </div>
        </div>
        {link && (
          <div style={{ fontSize: 11, opacity: 0.75, marginTop: 10, display: 'flex', alignItems: 'center', gap: 4 }}>
            {t('common.viewDetails')} <i className="bi bi-arrow-right-circle"></i>
          </div>
        )}
      </div>
    </div>
  )
}

/* ── Chart card wrapper ─────────────────────────────────────── */
function ChartCard({ title, subtitle, icon, right, children }) {
  return (
    <div className="card border-0 shadow-sm h-100" style={{ borderRadius: 18 }}>
      <div className="card-body p-4">
        <div className="d-flex align-items-center justify-content-between mb-3">
          <div>
            <h6 className="mb-0 fw-bold" style={{ color: '#1e293b', fontSize: 15 }}>
              <i className={`bi ${icon} me-2`} style={{ color: C.blue }}></i>{title}
            </h6>
            {subtitle && <div className="text-muted" style={{ fontSize: 12, marginTop: 3 }}>{subtitle}</div>}
          </div>
          {right}
        </div>
        {children}
      </div>
    </div>
  )
}

/* ── Custom tooltip ─────────────────────────────────────────── */
const Tip = ({ active, payload, label }) => {
  if (!active || !payload?.length) return null
  return (
    <div style={{ background: '#fff', border: '1px solid #e2e8f0', borderRadius: 10, padding: '8px 12px', fontSize: 12, boxShadow: '0 4px 12px rgba(0,0,0,0.1)' }}>
      <div style={{ fontWeight: 700, marginBottom: 4, color: '#1e293b' }}>{label}</div>
      {payload.map(p => (
        <div key={p.name} style={{ color: p.color }}>
          {p.name}: <strong>{p.value}</strong>
        </div>
      ))}
    </div>
  )
}

/* ── Circular ring ──────────────────────────────────────────── */
function Ring({ pct, size = 100, stroke = 10, color }) {
  const r    = (size - stroke) / 2
  const circ = 2 * Math.PI * r
  const dash = (pct / 100) * circ
  return (
    <svg width={size} height={size} style={{ transform: 'rotate(-90deg)' }}>
      <circle cx={size/2} cy={size/2} r={r} fill="none" stroke="#e2e8f0" strokeWidth={stroke} />
      <circle cx={size/2} cy={size/2} r={r} fill="none" stroke={color}
        strokeWidth={stroke} strokeDasharray={`${dash} ${circ}`} strokeLinecap="round"
        style={{ transition: 'stroke-dasharray .6s ease' }} />
    </svg>
  )
}

/* ── Quick action button ────────────────────────────────────── */
function QAction({ icon, label, color, href }) {
  return (
    <a href={href} style={{ textDecoration: 'none', flex: 1 }}>
      <div style={{
        background: color + '12', border: `1.5px solid ${color}25`,
        borderRadius: 14, padding: '14px 10px', textAlign: 'center',
        cursor: 'pointer', transition: 'all .15s',
      }}
        onMouseEnter={e => { e.currentTarget.style.background = color + '22'; e.currentTarget.style.transform = 'translateY(-2px)' }}
        onMouseLeave={e => { e.currentTarget.style.background = color + '12'; e.currentTarget.style.transform = 'none' }}
      >
        <div style={{
          width: 40, height: 40, borderRadius: 12,
          background: color, display: 'flex', alignItems: 'center',
          justifyContent: 'center', margin: '0 auto 8px',
        }}>
          <i className={`bi ${icon}`} style={{ color: '#fff', fontSize: 18 }}></i>
        </div>
        <div style={{ fontSize: 12, fontWeight: 700, color: '#1e293b' }}>{label}</div>
      </div>
    </a>
  )
}

/* ── Main dashboard ─────────────────────────────────────────── */
export default function AdminDashboard() {
  const { t } = useTranslation()
  const { user } = useAuth()
  const [showCollected, setShowCollected] = useState(false)
  const [showPending, setShowPending]     = useState(false)

  const { data, isLoading } = useQuery({
    queryKey: ['dashboard'],
    queryFn: () => reportApi.dashboard().then(r => r.data),
    refetchInterval: 60000,
  })
  const { data: trend } = useQuery({
    queryKey: ['delivery-trend'],
    queryFn: () => reportApi.deliveryTrend({ days: 14 }).then(r => r.data),
  })
  const { data: revTrend } = useQuery({
    queryKey: ['revenue-trend'],
    queryFn: () => reportApi.revenueTrend({ months: 6 }).then(r => r.data),
  })

  if (isLoading) return (
    <div className="d-flex align-items-center justify-content-center" style={{ height: 300 }}>
      <div className="spinner-border" style={{ color: C.blue }}></div>
    </div>
  )

  const today    = data?.today      ?? {}
  const thisMonth = data?.this_month ?? {}
  const totals   = data?.totals      ?? {}

  const totalDel = today.total_deliveries ?? 0
  const completed = today.completed ?? 0
  const pct = totalDel > 0 ? Math.round((completed / totalDel) * 100) : 0

  const pieData = [
    { name: t('common.completed'), value: completed },
    { name: t('common.pending'),   value: today.pending ?? 0 },
    { name: t('common.failed'),    value: today.failed  ?? 0 },
  ].filter(d => d.value > 0)
  const pieColors = [C.green, C.orange, C.red]

  return (
    <>
      {/* ══ Welcome banner ════════════════════════════════════ */}
      <div style={{
        background: `linear-gradient(135deg, ${C.blue} 0%, #ea580c 60%, #f97316 100%)`,
        borderRadius: 22, padding: '28px 32px', marginBottom: 28,
        display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: 20,
        boxShadow: '0 10px 40px rgba(154,52,18,0.3)', position: 'relative', overflow: 'hidden',
      }}>
        {/* background decorations */}
        <div style={{ position:'absolute', top:-40, right:80, width:160, height:160, borderRadius:'50%', background:'rgba(255,255,255,0.07)' }} />
        <div style={{ position:'absolute', bottom:-30, right:200, width:100, height:100, borderRadius:'50%', background:'rgba(255,255,255,0.05)' }} />

        <div>
          <div style={{ color:'rgba(255,255,255,0.8)', fontSize:14, marginBottom:6 }}>
            {format(new Date(), 'EEEE, dd MMMM yyyy')}
          </div>
          <div style={{ color:'#fff', fontWeight:900, fontSize:28, lineHeight:1.2, marginBottom:10 }}>
            {t('dashboard.welcomeBack', { name: user?.name?.split(' ')[0] ?? 'Admin' })}
          </div>
          <div style={{ display:'flex', gap:16, flexWrap:'wrap' }}>
            {[
              { label: t('dashboard.deliveriesToday', { count: totalDel }), color:'rgba(255,255,255,0.2)' },
              { label: t('dashboard.completedCount', { count: completed }), color:'rgba(255,255,255,0.2)' },
            ].map(s => (
              <span key={s.label} style={{
                background: s.color, padding:'4px 12px', borderRadius:20,
                fontSize:13, color:'#fff', fontWeight:600,
                border:'1px solid rgba(255,255,255,0.25)',
              }}>{s.label}</span>
            ))}
          </div>
        </div>

        {/* Ring progress */}
        <div style={{ textAlign:'center', flexShrink:0, position:'relative' }}>
          <Ring pct={pct} size={96} stroke={9} color='#34d399' />
          <div style={{
            position:'absolute', inset:0,
            display:'flex', flexDirection:'column',
            alignItems:'center', justifyContent:'center',
          }}>
            <div style={{ color:'#fff', fontWeight:900, fontSize:20, lineHeight:1 }}>{pct}%</div>
            <div style={{ color:'rgba(255,255,255,0.7)', fontSize:10 }}>done</div>
          </div>
          <div style={{ color:'rgba(255,255,255,0.8)', fontSize:12, marginTop:6 }}>{t('dashboard.todaysProgress')}</div>
        </div>
      </div>

      {/* ══ Today's stat cards ════════════════════════════════ */}
      <div className="row g-3 mb-3">
        <StatCard icon="bi-truck-front-fill"    label={t('dashboard.todaysDeliveries')}  value={totalDel}       sub={t('dashboard.completedCount', { count: completed })}        from={C.blue}   to={C.blueL}   link="/admin/today-deliveries" />
        <StatCard icon="bi-droplet-fill"        label={t('dashboard.litresDelivered')}    value={`${today.liters_delivered ?? 0} L`} sub={t('common.today')}       from={C.green}  to={C.greenL}  />
        <StatCard icon="bi-cash-stack"          label={t('dashboard.collectedThisMonth')} value={`₹${(thisMonth.collected ?? 0).toLocaleString('en-IN')}`}              from={C.orange} to={C.orangeL} link="/admin/payments"
          hidden visible={showCollected} onToggleVisible={() => setShowCollected(p => !p)} />
        <StatCard icon="bi-exclamation-octagon-fill" label={t('dashboard.pendingDues')}   value={`₹${(thisMonth.pending_dues ?? 0).toLocaleString('en-IN')}`}           from={C.red}    to={C.redL}    link="/admin/billing"
          hidden visible={showPending} onToggleVisible={() => setShowPending(p => !p)} />
      </div>

      {/* ══ Monthly stat cards ════════════════════════════════ */}
      <div className="row g-3 mb-4">
        <StatCard icon="bi-person-badge-fill"   label={t('dashboard.totalEmployees')}     value={totals.employees ?? 0}                                                  from={C.purple} to={C.purpleL} link="/admin/employees" />
        <StatCard icon="bi-people-fill"         label={t('dashboard.activeCustomers')}    value={totals.customers ?? 0}                                                  from={C.teal}   to={C.tealL}   link="/admin/customers" />
        <StatCard icon="bi-receipt-cutoff"      label={t('dashboard.billsThisMonth')}    value={thisMonth.total_bills ?? 0}                                             from="#0ea5e9"  to="#38bdf8"    link="/admin/billing" />
        <StatCard icon="bi-hourglass-split"     label={t('dashboard.todayPending')}       value={today.pending ?? 0} sub={t('dashboard.doneCount', { count: completed })}                          from="#f59e0b"  to="#fbbf24"    />
      </div>

      {/* ══ Quick actions ═════════════════════════════════════ */}
      <div className="card border-0 shadow-sm mb-4" style={{ borderRadius: 18 }}>
        <div className="card-body p-4">
          <h6 className="fw-bold mb-3" style={{ color:'#1e293b', fontSize:15 }}>
            <i className="bi bi-lightning-fill me-2" style={{ color:C.orange }}></i>{t('common.quickActions')}
          </h6>
          <div className="d-flex gap-3 flex-wrap">
            <QAction icon="bi-truck-front-fill"  label={t('dashboard.todaysDeliveries')} color={C.blue}  href="/admin/today-deliveries" />
            <QAction icon="bi-droplet-fill"      label={t('dashboard.addAllocation')}    color={C.teal}   href="/admin/allocation" />
            <QAction icon="bi-person-plus-fill"  label={t('dashboard.newCustomer')}      color={C.green}  href="/admin/customers" />
            <QAction icon="bi-person-badge"      label={t('dashboard.newEmployee')}      color={C.purple} href="/admin/employees" />
            <QAction icon="bi-lightning-fill"    label={t('dashboard.generateBills')}    color={C.orange} href="/admin/billing" />
            <QAction icon="bi-bar-chart-fill"    label={t('dashboard.viewReports')}      color={C.teal}   href="/admin/reports" />
            <QAction icon="bi-gear-fill"         label={t('nav.settings')}               color="#e11d48"  href="/admin/settings" />
          </div>
        </div>
      </div>

      {/* ══ Charts row ════════════════════════════════════════ */}
      <div className="row g-4 mb-4">
        {/* Delivery trend */}
        <div className="col-xl-8">
          <ChartCard
            icon="bi-bar-chart-line"
            title={t('dashboard.deliveryTrend')}
            subtitle={t('dashboard.deliveryTrendSub')}
            right={
              <div className="d-flex gap-2">
                <span className="badge rounded-pill px-3 py-2" style={{ background:'#991b1b20', color:C.blue }}>
                  <span style={{ width:8, height:8, borderRadius:'50%', background:C.blue, display:'inline-block', marginRight:5 }}></span>{t('common.completed')}
                </span>
                <span className="badge rounded-pill px-3 py-2" style={{ background:'#e2e8f0', color:'#64748b' }}>
                  <span style={{ width:8, height:8, borderRadius:'50%', background:'#94a3b8', display:'inline-block', marginRight:5 }}></span>{t('common.total')}
                </span>
              </div>
            }
          >
            <ResponsiveContainer width="100%" height={230}>
              <BarChart data={trend ?? []} margin={{ top:5, right:5, left:-20, bottom:0 }} barGap={2}>
                <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" vertical={false} />
                <XAxis dataKey="date" tick={{ fontSize:11, fill:'#94a3b8' }} tickFormatter={d => d?.slice(5)} axisLine={false} tickLine={false} />
                <YAxis tick={{ fontSize:11, fill:'#94a3b8' }} axisLine={false} tickLine={false} />
                <Tooltip content={<Tip />} />
                <Bar dataKey="total"     fill="#e2e8f0" name={t('common.total')}     radius={[5,5,0,0]} />
                <Bar dataKey="completed" fill={C.blue}  name={t('common.completed')} radius={[5,5,0,0]} />
              </BarChart>
            </ResponsiveContainer>
          </ChartCard>
        </div>

        {/* Today status donut */}
        <div className="col-xl-4">
          <ChartCard icon="bi-pie-chart-fill" title={t('dashboard.todaysStatus')} subtitle={t('dashboard.todaysStatusSub')}>
            {(today.total_deliveries ?? 0) === 0 ? (
              <div style={{ textAlign:'center', padding:'40px 0', color:'#94a3b8' }}>
                <i className="bi bi-inbox" style={{ fontSize:40, display:'block', marginBottom:8 }}></i>
                {t('dashboard.noDeliveriesToday')}
              </div>
            ) : (
              <>
                <div style={{ display:'flex', alignItems:'center', justifyContent:'center', marginBottom:8 }}>
                  <div style={{ position:'relative' }}>
                    <Ring pct={pct} size={130} stroke={14} color={pct===100 ? C.green : C.blue} />
                    <div style={{
                      position:'absolute', inset:0, display:'flex', flexDirection:'column',
                      alignItems:'center', justifyContent:'center',
                    }}>
                      <div style={{ fontWeight:900, fontSize:26, color:'#1e293b', lineHeight:1 }}>{pct}%</div>
                      <div style={{ fontSize:11, color:'#94a3b8' }}>{t('dashboard.complete')}</div>
                    </div>
                  </div>
                </div>
                <div className="d-flex justify-content-center gap-3 flex-wrap">
                  {pieData.map((d, i) => (
                    <div key={d.name} style={{ display:'flex', alignItems:'center', gap:6 }}>
                      <span style={{ width:10, height:10, borderRadius:3, background:pieColors[i], display:'inline-block' }}></span>
                      <span style={{ fontSize:12, color:'#64748b' }}>{d.name}: <strong style={{ color:'#1e293b' }}>{d.value}</strong></span>
                    </div>
                  ))}
                </div>
              </>
            )}
          </ChartCard>
        </div>
      </div>

      {/* ══ Revenue trend ═════════════════════════════════════ */}
      <div className="row g-4 mb-2">
        <div className="col-12">
          <ChartCard
            icon="bi-graph-up-arrow"
            title={t('dashboard.revenueTrend')}
            subtitle={t('dashboard.revenueTrendSub')}
            right={
              <span className="badge rounded-pill px-3 py-2" style={{ background:'#059669' + '18', color:C.green, fontSize:12 }}>
                <i className="bi bi-currency-rupee me-1"></i>{t('dashboard.monthlyCollection')}
              </span>
            }
          >
            <ResponsiveContainer width="100%" height={200}>
              <AreaChart data={revTrend ?? []} margin={{ top:5, right:5, left:-20, bottom:0 }}>
                <defs>
                  <linearGradient id="revGrad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%"  stopColor={C.green} stopOpacity={0.2} />
                    <stop offset="95%" stopColor={C.green} stopOpacity={0.02} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" vertical={false} />
                <XAxis dataKey="month" tick={{ fontSize:11, fill:'#94a3b8' }} axisLine={false} tickLine={false} />
                <YAxis tick={{ fontSize:11, fill:'#94a3b8' }} axisLine={false} tickLine={false} />
                <Tooltip content={<Tip />} formatter={v => [`₹${v}`, t('dashboard.revenue')]} />
                <Area
                  type="monotone"
                  dataKey="revenue"
                  stroke={C.green}
                  strokeWidth={2.5}
                  fill="url(#revGrad)"
                  dot={{ r:4, fill:C.green, strokeWidth:0 }}
                  activeDot={{ r:6 }}
                  name={t('dashboard.revenue')}
                />
              </AreaChart>
            </ResponsiveContainer>
          </ChartCard>
        </div>
      </div>
    </>
  )
}
