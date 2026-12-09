import { useState, useMemo } from 'react'
import { useQuery } from '@tanstack/react-query'
import { useTranslation } from 'react-i18next'
import { reportApi, employeeApi, customerApi, lineApi } from '../../services/api'
import {
  BarChart, Bar, LineChart, Line, PieChart, Pie, Cell,
  XAxis, YAxis, CartesianGrid, Tooltip, Legend,
  ResponsiveContainer,
} from 'recharts'
import { toast } from 'react-toastify'
import { format, startOfWeek } from 'date-fns'

/* ── Colour palette ──────────────────────────────────────────── */
const COLORS = {
  blue:   '#ea580c',
  green:  '#198754',
  yellow: '#ffc107',
  red:    '#dc3545',
  teal:   '#0dcaf0',
  purple: '#6f42c1',
}
const PIE_COLORS = ['#198754', '#ffc107', '#dc3545', '#6c757d']

/* ── Stat card ───────────────────────────────────────────────── */
function StatCard({ icon, label, value, color, bg, trend }) {
  return (
    <div className="card border-0 shadow-sm h-100">
      <div className="card-body d-flex align-items-center gap-3 py-3 rep-stat-card">
        <div
          className="rep-stat-icon rounded-3 d-flex align-items-center justify-content-center text-white flex-shrink-0"
          style={{ width: 52, height: 52, background: color }}
        >
          <i className={`bi ${icon} fs-4`}></i>
        </div>
        <div className="flex-grow-1" style={{ minWidth: 0 }}>
          <div className="rep-stat-value fw-bold fs-3 lh-1 mb-1">{value ?? 0}</div>
          <div className="text-muted small">{label}</div>
        </div>
        {trend !== undefined && (
          <div className={`text-${trend >= 0 ? 'success' : 'danger'} small fw-semibold`}>
            <i className={`bi bi-arrow-${trend >= 0 ? 'up' : 'down'}-right me-1`}></i>
            {Math.abs(trend)}%
          </div>
        )}
      </div>
    </div>
  )
}

/* ── Chart wrapper ───────────────────────────────────────────── */
function ChartCard({ title, subtitle, icon, children, action }) {
  return (
    <div className="card border-0 shadow-sm">
      <div className="card-header bg-white border-bottom d-flex align-items-center justify-content-between py-3">
        <div>
          <h6 className="mb-0 fw-semibold">
            <i className={`bi ${icon} me-2 text-primary`}></i>{title}
          </h6>
          {subtitle && <small className="text-muted">{subtitle}</small>}
        </div>
        {action}
      </div>
      <div className="card-body">{children}</div>
    </div>
  )
}

/* ── Employee delivery table ─────────────────────────────────── */
function EmployeeTable({ rows = [], showPending = false }) {
  const { t } = useTranslation()
  if (!rows.length) return (
    <div className="text-center py-4 text-muted">
      <i className="bi bi-inbox fs-2 d-block mb-2"></i>{t('reports.noEmployeeData')}
    </div>
  )
  return (
    <div className="table-responsive">
      <table className="table table-hover align-middle mb-0" style={{ fontSize: 13 }}>
        <thead className="table-light">
          <tr>
            <th className="ps-4">#</th>
            <th>{t('common.employee')}</th>
            <th className="text-center">{t('common.completed')}</th>
            {showPending && <th className="text-center">{t('common.pending')}</th>}
            <th className="text-center">{t('common.failed')}</th>
            <th className="text-center">{t('reports.cowL')}</th>
            <th className="text-center">{t('reports.buffaloL')}</th>
            <th className="text-center">{t('reports.totalL')}</th>
            <th style={{ minWidth: 130 }}>{t('common.rate')}</th>
          </tr>
        </thead>
        <tbody>
          {rows.map((r, i) => {
            const rate = r.total > 0 ? Math.round((r.deliveries_completed ?? r.completed) / r.total * 100) : 0
            const barCls = rate === 100 ? 'bg-success' : rate >= 70 ? 'bg-primary' : rate >= 40 ? 'bg-warning' : 'bg-danger'
            return (
              <tr key={i}>
                <td className="ps-4 text-muted small">{i + 1}</td>
                <td>
                  <div className="d-flex align-items-center gap-2">
                    <div className="rounded-circle d-flex align-items-center justify-content-center text-white fw-bold flex-shrink-0"
                      style={{ width: 34, height: 34, fontSize: 13, background: COLORS.blue }}>
                      {r.employee?.charAt(0)?.toUpperCase()}
                    </div>
                    <span className="fw-semibold">{r.employee}</span>
                  </div>
                </td>
                <td className="text-center">
                  <span className="badge bg-success-subtle text-success border border-success-subtle px-2">
                    {r.deliveries_completed ?? r.completed}
                    <span className="text-muted fw-normal"> / {r.total}</span>
                  </span>
                </td>
                {showPending && (
                  <td className="text-center">
                    <span className="badge bg-warning-subtle text-warning border border-warning-subtle px-2">
                      {r.pending ?? 0}
                    </span>
                  </td>
                )}
                <td className="text-center">
                  <span className="badge bg-danger-subtle text-danger border border-danger-subtle px-2">
                    {r.failed ?? 0}
                  </span>
                </td>
                <td className="text-center">
                  <span className="badge px-2" style={{ background: '#fef9c3', color: '#92400e', border: '1px solid #fde68a' }}>
                    {Number(r.cow_delivered ?? 0).toFixed(1)}
                  </span>
                </td>
                <td className="text-center">
                  <span className="badge px-2" style={{ background: '#ede9fe', color: '#5b21b6', border: '1px solid #ddd6fe' }}>
                    {Number(r.buffalo_delivered ?? 0).toFixed(1)}
                  </span>
                </td>
                <td className="text-center">
                  <span className="badge bg-info-subtle text-info border border-info-subtle px-2 fw-semibold">
                    {Number(r.liters_delivered ?? 0).toFixed(1)} L
                  </span>
                </td>
                <td>
                  <div className="d-flex align-items-center gap-2">
                    <div className="progress flex-grow-1" style={{ height: 7, borderRadius: 4 }}>
                      <div className={`progress-bar ${barCls}`} style={{ width: `${rate}%`, borderRadius: 4 }}></div>
                    </div>
                    <span className="text-muted small fw-semibold" style={{ minWidth: 34 }}>{rate}%</span>
                  </div>
                </td>
              </tr>
            )
          })}
        </tbody>
      </table>
    </div>
  )
}

/* ── Custom tooltip ──────────────────────────────────────────── */
const CustomTooltip = ({ active, payload, label }) => {
  if (!active || !payload?.length) return null
  return (
    <div className="bg-white border rounded-3 shadow-sm p-2" style={{ fontSize: 12 }}>
      <div className="fw-semibold mb-1 text-dark">{label}</div>
      {payload.map(p => (
        <div key={p.name} style={{ color: p.color }}>
          {p.name}: <strong>{p.value}</strong>
        </div>
      ))}
    </div>
  )
}

/* ── Main component ──────────────────────────────────────────── */
export default function ReportsPage() {
  const { t } = useTranslation()
  const [tab, setTab]           = useState('daily')
  const [dailyDate, setDailyDate] = useState(format(new Date(), 'yyyy-MM-dd'))
  const [weekStart, setWeekStart] = useState(format(startOfWeek(new Date(), { weekStartsOn: 1 }), 'yyyy-MM-dd'))
  const [month, setMonth]         = useState(format(new Date(), 'yyyy-MM'))
  const [collectionMonth, setCollectionMonth] = useState(format(new Date(), 'yyyy-MM'))

  // Employee report state
  const [empId, setEmpId]           = useState('')
  const [empPeriod, setEmpPeriod]   = useState('monthly')
  const [empDate, setEmpDate]       = useState(format(new Date(), 'yyyy-MM-dd'))
  const [empWeekStart, setEmpWeekStart] = useState(format(startOfWeek(new Date(), { weekStartsOn: 1 }), 'yyyy-MM-dd'))
  const [empMonth, setEmpMonth]     = useState(format(new Date(), 'yyyy-MM'))

  // Customer report state
  const [custId, setCustId]             = useState('')
  const [custLineId, setCustLineId]     = useState('')
  const [custPeriod, setCustPeriod]     = useState('monthly')
  const [custDate, setCustDate]         = useState(format(new Date(), 'yyyy-MM-dd'))
  const [custWeekStart, setCustWeekStart] = useState(format(startOfWeek(new Date(), { weekStartsOn: 1 }), 'yyyy-MM-dd'))
  const [custMonth, setCustMonth]       = useState(format(new Date(), 'yyyy-MM'))

  const { data: daily,   isLoading: dLoad } = useQuery({
    queryKey: ['report-daily', dailyDate],
    queryFn: () => reportApi.daily({ date: dailyDate }).then(r => r.data),
    enabled: tab === 'daily',
  })
  const { data: weekly,  isLoading: wLoad } = useQuery({
    queryKey: ['report-weekly', weekStart],
    queryFn: () => reportApi.weekly({ start_date: weekStart }).then(r => r.data),
    enabled: tab === 'weekly',
  })
  const { data: monthly, isLoading: mLoad } = useQuery({
    queryKey: ['report-monthly', month],
    queryFn: () => reportApi.monthly({ month }).then(r => r.data),
    enabled: tab === 'monthly',
  })

  const { data: collection, isLoading: cLoad } = useQuery({
    queryKey: ['report-payment-collection', collectionMonth],
    queryFn: () => reportApi.paymentCollection({ month: collectionMonth }).then(r => r.data),
    enabled: tab === 'collection',
  })

  /* group customer rows by delivery line (already sorted by line/sequence on the server) */
  const customersByLine = useMemo(() => {
    const customers = collection?.customers ?? []
    const groups = []
    let current = null
    for (const c of customers) {
      const key = c.line_name || 'Unassigned'
      if (!current || current.line_name !== key) {
        current = {
          line_name: key, rows: [],
          total_billed: 0, total_paid: 0, total_outstanding: 0, paid_count: 0,
        }
        groups.push(current)
      }
      current.rows.push(c)
      current.total_billed += c.grand_total
      current.total_paid += c.paid_amount
      current.total_outstanding += c.outstanding_balance
      if (c.status === 'paid') current.paid_count += 1
    }
    return groups
  }, [collection])

  const { data: empListData } = useQuery({
    queryKey: ['employees-report-list'],
    queryFn: () => employeeApi.list({ per_page: 100 }).then(r => r.data),
    enabled: tab === 'employee',
  })
  const employees = empListData?.data ?? []

  const empParams = empId ? {
    employee_id: empId, period: empPeriod,
    ...(empPeriod === 'daily'  ? { date: empDate }
      : empPeriod === 'weekly' ? { start_date: empWeekStart }
      : { month: empMonth }),
  } : null

  const { data: empReport, isLoading: eLoad } = useQuery({
    queryKey: ['report-employee', empId, empPeriod, empDate, empWeekStart, empMonth],
    queryFn: () => reportApi.employeeReport(empParams).then(r => r.data),
    enabled: tab === 'employee' && !!empId,
  })

  const { data: custListData } = useQuery({
    queryKey: ['customers-report-list'],
    queryFn: () => customerApi.list({ per_page: 500 }).then(r => r.data),
    enabled: tab === 'customer',
  })
  const customersList = custListData?.data ?? []

  const { data: linesListData } = useQuery({
    queryKey: ['lines-report-list'],
    queryFn: () => lineApi.list().then(r => r.data),
    enabled: tab === 'customer',
  })
  const linesList = linesListData ?? []

  const custParams = custId ? {
    customer_id: custId, period: custPeriod,
    ...(custPeriod === 'daily'  ? { date: custDate }
      : custPeriod === 'weekly' ? { start_date: custWeekStart }
      : { month: custMonth }),
  } : null

  const { data: custReport, isLoading: cuLoad } = useQuery({
    queryKey: ['report-customer', custId, custPeriod, custDate, custWeekStart, custMonth],
    queryFn: () => reportApi.customerReport(custParams).then(r => r.data),
    enabled: tab === 'customer' && !!custId,
  })

  const custAllParams = {
    period: custPeriod,
    ...(custLineId ? { line_id: custLineId } : {}),
    ...(custPeriod === 'daily'  ? { date: custDate }
      : custPeriod === 'weekly' ? { start_date: custWeekStart }
      : { month: custMonth }),
  }

  const { data: custAllReport, isLoading: cuAllLoad } = useQuery({
    queryKey: ['report-customer-all', custPeriod, custDate, custWeekStart, custMonth, custLineId],
    queryFn: () => reportApi.customerReportAll(custAllParams).then(r => r.data),
    enabled: tab === 'customer' && !custId,
  })

  /* ── Helper: fetch a binary/text file with auth token and trigger download ── */
  const downloadFile = async (endpoint, params, defaultFilename) => {
    const token = localStorage.getItem('token')
    const query = new URLSearchParams(params).toString()
    const url   = `/api${endpoint}${query ? '?' + query : ''}`
    const res   = await fetch(url, { headers: { Authorization: `Bearer ${token}` } })
    if (!res.ok) {
      const err = await res.json().catch(() => ({}))
      throw new Error(err.message || 'Download failed')
    }
    const disposition = res.headers.get('Content-Disposition') ?? ''
    const match       = disposition.match(/filename="?([^";\n]+)"?/)
    const filename    = match ? match[1] : defaultFilename
    const blob        = await res.blob()
    const blobUrl     = URL.createObjectURL(blob)
    const a           = document.createElement('a')
    a.href     = blobUrl
    a.download = filename
    a.click()
    URL.revokeObjectURL(blobUrl)
  }

  const [backupLoading, setBackupLoading]   = useState(false)
  const [exportLoading, setExportLoading]   = useState(false)

  const handleBackup = async () => {
    setBackupLoading(true)
    try {
      await downloadFile('/admin/backup', {}, `nitin-dugdhalay-backup-${format(new Date(), 'yyyy-MM-dd')}.json`)
      toast.success(t('reports.backupSuccess'))
    } catch (e) {
      toast.error(e.message || t('reports.backupFailed'))
    } finally { setBackupLoading(false) }
  }

  const handleExport = async () => {
    setExportLoading(true)
    const params = { type: tab }
    if (tab === 'daily')   params.date       = dailyDate
    if (tab === 'weekly')  params.start_date = weekStart
    if (tab === 'monthly') params.month      = month
    if (tab === 'customer' && !custId) {
      params.type   = 'customer_grid'
      params.period = custPeriod
      if (custLineId) params.line_id = custLineId
      if (custPeriod === 'daily')   params.date       = custDate
      if (custPeriod === 'weekly')  params.start_date = custWeekStart
      if (custPeriod === 'monthly') params.month      = custMonth
    }
    try {
      await downloadFile('/admin/reports/export', params, `nitin-dugdhalay-${tab}-report.csv`)
      toast.success(t('reports.reportDownloaded'))
    } catch (e) {
      toast.error(e.message || t('reports.exportFailed'))
    } finally { setExportLoading(false) }
  }

  const TABS = [
    { key: 'daily',     icon: 'bi-calendar-day',     label: t('reports.tabs.daily') },
    { key: 'weekly',    icon: 'bi-calendar-week',    label: t('reports.tabs.weekly') },
    { key: 'monthly',   icon: 'bi-calendar-month',   label: t('reports.tabs.monthly') },
    { key: 'employee',  icon: 'bi-person-lines-fill',label: t('reports.tabs.employee') },
    { key: 'customer',  icon: 'bi-people-fill',      label: t('reports.tabs.customer') },
    { key: 'collection',icon: 'bi-cash-coin',        label: t('reports.tabs.collection') },
  ]

  const isLoading = (tab === 'daily' && dLoad) || (tab === 'weekly' && wLoad) || (tab === 'monthly' && mLoad) || (tab === 'employee' && eLoad) || (tab === 'customer' && (cuLoad || cuAllLoad)) || (tab === 'collection' && cLoad)

  /* daily pie data */
  const dailyPie = [
    { name: t('common.completed'), value: daily?.summary?.completed ?? 0 },
    { name: t('common.pending'),   value: daily?.summary?.pending   ?? 0 },
    { name: t('common.failed'),    value: daily?.summary?.failed    ?? 0 },
  ].filter(d => d.value > 0)

  return (
    <>
      <style>{`
        @media (max-width: 767.98px) {
          .row.g-3 > [class*="col-"] { align-self: flex-start; }
          .rep-header-actions { width: 100%; }
          .rep-header-actions > .btn { flex: 1 1 0; }
          .rep-stat-card { padding: 10px !important; gap: 8px !important; }
          .rep-stat-icon { width: 40px !important; height: 40px !important; }
          .rep-stat-icon i { font-size: 1.1rem !important; }
          .rep-stat-value { font-size: 18px !important; }
          .rep-tab-card { padding: 10px !important; gap: 8px !important; }
          .rep-tab-icon { width: 36px !important; height: 36px !important; }
          .rep-tab-icon i { font-size: 1rem !important; }
          .rep-tab-label { font-size: 13px !important; }
          .rep-tab-desc { font-size: 10px !important; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
        }
      `}</style>
      {/* ── Page Header ────────────────────────────── */}
      <div className="d-flex align-items-center justify-content-between mb-4 flex-wrap gap-3">
        <div>
          <h4 className="mb-1 fw-bold">{t('reports.pageTitle')}</h4>
          <nav aria-label="breadcrumb">
            <ol className="breadcrumb mb-0">
              <li className="breadcrumb-item"><a href="/admin/dashboard"><i className="bi bi-house-door"></i></a></li>
              <li className="breadcrumb-item active">{t('nav.reports')}</li>
            </ol>
          </nav>
        </div>
        <div className="d-flex gap-2 rep-header-actions">
          <button
            className="btn btn-outline-success"
            onClick={handleExport}
            disabled={exportLoading}
          >
            {exportLoading
              ? <><span className="spinner-border spinner-border-sm me-2"></span>{t('reports.downloading')}</>
              : <><i className="bi bi-file-earmark-spreadsheet me-2"></i>{t('reports.exportCsv')}</>}
          </button>
          <button
            className="btn btn-primary"
            onClick={handleBackup}
            disabled={backupLoading}
          >
            {backupLoading
              ? <><span className="spinner-border spinner-border-sm me-2"></span>{t('reports.preparing')}</>
              : <><i className="bi bi-cloud-arrow-down me-2"></i>{t('reports.backupData')}</>}
          </button>
        </div>
      </div>

      {/* ── Tab Navigation ─────────────────────────── */}
      <div className="row g-3 mb-4">
        {TABS.map(tabItem => (
          <div key={tabItem.key} className="col-6 col-md-3">
            <button
              className="w-100 border-0 p-0 bg-transparent"
              onClick={() => setTab(tabItem.key)}
            >
              <div className={`card border-2 h-100 ${tab === tabItem.key ? 'border-primary shadow-sm' : 'border-transparent shadow-sm'}`}
                style={{ borderRadius: 14, transition: 'all .2s' }}>
                <div className="card-body py-3 d-flex align-items-center gap-3 rep-tab-card">
                  <div
                    className="rep-tab-icon rounded-3 d-flex align-items-center justify-content-center flex-shrink-0"
                    style={{
                      width: 44, height: 44,
                      background: tab === tabItem.key ? COLORS.blue : '#f1f5f9',
                      transition: 'background .2s',
                    }}
                  >
                    <i className={`bi ${tabItem.icon} fs-5`}
                      style={{ color: tab === tabItem.key ? '#fff' : '#94a3b8' }}></i>
                  </div>
                  <div className="text-start" style={{ minWidth: 0 }}>
                    <div className={`rep-tab-label fw-bold ${tab === tabItem.key ? 'text-primary' : 'text-muted'}`}
                      style={{ fontSize: 15 }}>{tabItem.label}</div>
                    <div className="rep-tab-desc text-muted" style={{ fontSize: 11 }}>
                      {t('reports.tabDesc.' + tabItem.key)}
                    </div>
                  </div>
                </div>
              </div>
            </button>
          </div>
        ))}
      </div>

      {/* ── Loading spinner ─────────────────────────── */}
      {isLoading && (
        <div className="text-center py-5">
          <div className="spinner-border text-primary" role="status"></div>
          <p className="mt-2 text-muted small">{t('reports.loadingReport')}</p>
        </div>
      )}

      {/* ══════════ DAILY REPORT ══════════════════════ */}
      {tab === 'daily' && !dLoad && (
        <>
          {/* Date picker */}
          <div className="card border-0 shadow-sm mb-4">
            <div className="card-body py-3 d-flex align-items-center gap-3 flex-wrap">
              <i className="bi bi-calendar3 text-primary fs-5"></i>
              <label className="fw-semibold mb-0">{t('reports.reportDate')}</label>
              <input type="date" className="form-control" style={{ maxWidth: 200 }}
                value={dailyDate} onChange={e => setDailyDate(e.target.value)} />
              <span className="text-muted small ms-1">
                {format(new Date(dailyDate + 'T00:00:00'), 'EEEE, dd MMMM yyyy')}
              </span>
            </div>
          </div>

          {daily ? (
            <>
              {/* Stat cards */}
              <div className="row g-3 mb-4">
                <div className="col-6 col-md-3">
                  <StatCard icon="bi-truck" label={t('reports.totalDeliveries')}
                    value={daily.summary?.total} color={COLORS.blue} />
                </div>
                <div className="col-6 col-md-3">
                  <StatCard icon="bi-check2-circle" label={t('common.completed')}
                    value={daily.summary?.completed} color={COLORS.green} />
                </div>
                <div className="col-6 col-md-3">
                  <StatCard icon="bi-hourglass-split" label={t('common.pending')}
                    value={daily.summary?.pending} color={COLORS.yellow} />
                </div>
                <div className="col-6 col-md-3">
                  <StatCard icon="bi-x-circle" label={t('common.failed')}
                    value={daily.summary?.failed} color={COLORS.red} />
                </div>
              </div>

              <div className="row g-4 mb-4">
                {/* Employee performance bar chart */}
                <div className="col-12 col-lg-8">
                  <ChartCard title={t('reports.employeePerformance')} icon="bi-bar-chart"
                    subtitle={t('reports.completedVsPendingPerEmployee')}>
                    <ResponsiveContainer width="100%" height={240}>
                      <BarChart data={daily.by_employee ?? []}
                        margin={{ top: 5, right: 10, left: -20, bottom: 5 }}>
                        <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" />
                        <XAxis dataKey="employee" tick={{ fontSize: 11 }} />
                        <YAxis tick={{ fontSize: 11 }} />
                        <Tooltip content={<CustomTooltip />} />
                        <Legend wrapperStyle={{ fontSize: 12 }} />
                        <Bar dataKey="completed" name={t('common.completed')} fill={COLORS.green} radius={[4, 4, 0, 0]} />
                        <Bar dataKey="pending"   name={t('common.pending')}   fill={COLORS.yellow} radius={[4, 4, 0, 0]} />
                        <Bar dataKey="failed"    name={t('common.failed')}    fill={COLORS.red}    radius={[4, 4, 0, 0]} />
                      </BarChart>
                    </ResponsiveContainer>
                  </ChartCard>
                </div>

                {/* Delivery status pie */}
                <div className="col-12 col-lg-4">
                  <ChartCard title={t('reports.deliveryStatus')} icon="bi-pie-chart"
                    subtitle={t('reports.todaysDistribution')}>
                    {dailyPie.length > 0 ? (
                      <ResponsiveContainer width="100%" height={240}>
                        <PieChart>
                          <Pie data={dailyPie} cx="50%" cy="45%"
                            innerRadius={55} outerRadius={85}
                            dataKey="value" label={({ name, percent }) => `${name} ${(percent * 100).toFixed(0)}%`}
                            labelLine={false} style={{ fontSize: 11 }}>
                            {dailyPie.map((_, i) => (
                              <Cell key={i} fill={PIE_COLORS[i]} />
                            ))}
                          </Pie>
                          <Tooltip />
                        </PieChart>
                      </ResponsiveContainer>
                    ) : (
                      <div className="text-center py-5 text-muted">
                        <i className="bi bi-inbox fs-1 d-block mb-2"></i>
                        {t('reports.noDeliveryData')}
                      </div>
                    )}
                  </ChartCard>
                </div>
              </div>

              {/* Liters delivered */}
              <div className="row g-3 mb-4">
                <div className="col-6 col-md-3">
                  <StatCard icon="bi-droplet-fill" label={t('reports.totalAllocated')}
                    value={`${daily.summary?.total_allocated ?? 0} L`} color={COLORS.teal} />
                </div>
                <div className="col-6 col-md-3">
                  <StatCard icon="bi-droplet-half" label={t('reports.totalDelivered')}
                    value={`${daily.summary?.total_delivered ?? 0} L`} color={COLORS.purple} />
                </div>
              </div>

              {/* Employee delivery table */}
              <div className="card border-0 shadow-sm mb-4">
                <div className="card-header bg-white border-bottom py-3">
                  <h6 className="mb-0 fw-semibold">
                    <i className="bi bi-people me-2 text-primary"></i>{t('reports.employeeDeliveries')}
                    <small className="text-muted fw-normal ms-2">— {format(new Date(dailyDate + 'T00:00:00'), 'dd MMM yyyy')}</small>
                  </h6>
                </div>
                <div className="card-body p-0">
                  <EmployeeTable rows={daily.by_employee ?? []} showPending />
                </div>
              </div>
            </>
          ) : (
            <div className="card border-0 shadow-sm text-center py-5">
              <i className="bi bi-bar-chart-line fs-1 text-muted d-block mb-2"></i>
              <p className="text-muted">{t('reports.noDataForDate')}</p>
            </div>
          )}
        </>
      )}

      {/* ══════════ WEEKLY REPORT ═════════════════════ */}
      {tab === 'weekly' && !wLoad && (
        <>
          {/* Week picker */}
          <div className="card border-0 shadow-sm mb-4">
            <div className="card-body py-3 d-flex align-items-center gap-3 flex-wrap">
              <i className="bi bi-calendar-week text-primary fs-5"></i>
              <label className="fw-semibold mb-0">{t('reports.weekStartMonday')}</label>
              <input type="date" className="form-control" style={{ maxWidth: 200 }}
                value={weekStart} onChange={e => setWeekStart(e.target.value)} />
              {weekly && (
                <span className="badge bg-primary-subtle text-primary border border-primary-subtle px-3 py-2">
                  <i className="bi bi-calendar-range me-1"></i>
                  {weekly.start_date} → {weekly.end_date}
                </span>
              )}
            </div>
          </div>

          {weekly ? (
            <>
              {/* Summary cards */}
              <div className="row g-3 mb-4">
                <div className="col-6 col-md-3">
                  <StatCard icon="bi-truck" label={t('reports.totalDeliveries')}
                    value={weekly.summary?.total_deliveries} color={COLORS.blue} />
                </div>
                <div className="col-6 col-md-3">
                  <StatCard icon="bi-check2-all" label={t('common.completed')}
                    value={weekly.summary?.completed} color={COLORS.green} />
                </div>
                <div className="col-6 col-md-3">
                  <StatCard icon="bi-droplet-fill" label={t('billDetail.totalLitres')}
                    value={`${weekly.summary?.total_liters ?? 0} L`} color={COLORS.teal} />
                </div>
                <div className="col-6 col-md-3">
                  <StatCard icon="bi-percent" label={t('reports.successRate')}
                    value={`${weekly.summary?.total_deliveries
                      ? Math.round((weekly.summary.completed / weekly.summary.total_deliveries) * 100)
                      : 0}%`}
                    color={COLORS.purple} />
                </div>
              </div>

              {/* Daily breakdown chart */}
              <ChartCard title={t('reports.dailyDeliveryBreakdown')} icon="bi-bar-chart-line"
                subtitle={t('reports.completedPerDayThisWeek')}>
                <ResponsiveContainer width="100%" height={260}>
                  <BarChart data={weekly.daily_breakdown ?? []}
                    margin={{ top: 5, right: 10, left: -20, bottom: 5 }}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" />
                    <XAxis dataKey="date" tick={{ fontSize: 11 }}
                      tickFormatter={d => d?.slice(5).replace('-', '/')} />
                    <YAxis tick={{ fontSize: 11 }} />
                    <Tooltip content={<CustomTooltip />} />
                    <Legend wrapperStyle={{ fontSize: 12 }} />
                    <Bar dataKey="completed" name={t('common.completed')} fill={COLORS.blue} radius={[6, 6, 0, 0]} />
                    <Bar dataKey="pending"   name={t('common.pending')}   fill={COLORS.yellow} radius={[6, 6, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </ChartCard>

              {/* Employee breakdown table */}
              <div className="card border-0 shadow-sm mt-4">
                <div className="card-header bg-white border-bottom py-3">
                  <h6 className="mb-0 fw-semibold">
                    <i className="bi bi-people me-2 text-primary"></i>{t('reports.employeeDeliveries')}
                    <small className="text-muted fw-normal ms-2">— {weekly.start_date} → {weekly.end_date}</small>
                  </h6>
                </div>
                <div className="card-body p-0">
                  <EmployeeTable rows={weekly.by_employee ?? []} />
                </div>
              </div>
            </>
          ) : (
            <div className="card border-0 shadow-sm text-center py-5">
              <i className="bi bi-calendar-week fs-1 text-muted d-block mb-2"></i>
              <p className="text-muted">{t('reports.noDataForWeek')}</p>
            </div>
          )}
        </>
      )}

      {/* ══════════ MONTHLY REPORT ════════════════════ */}
      {tab === 'monthly' && !mLoad && (
        <>
          {/* Month picker */}
          <div className="card border-0 shadow-sm mb-4">
            <div className="card-body py-3 d-flex align-items-center gap-3 flex-wrap">
              <i className="bi bi-calendar-month text-primary fs-5"></i>
              <label className="fw-semibold mb-0">{t('billing.colMonth')}</label>
              <input type="month" className="form-control" style={{ maxWidth: 200 }}
                value={month} onChange={e => setMonth(e.target.value)} />
              <span className="text-muted small ms-1">
                {format(new Date(month + '-01'), 'MMMM yyyy')}
              </span>
            </div>
          </div>

          {monthly ? (
            <>
              {/* Billing summary */}
              <div className="row g-3 mb-4">
                {[
                  { icon: 'bi-receipt-cutoff',   label: t('billing.totalBills'),    value: monthly.billing?.total_bills,           color: COLORS.blue   },
                  { icon: 'bi-currency-rupee',    label: t('billing.totalAmount'),   value: `₹${monthly.billing?.total_amount ?? 0}`,color: COLORS.purple },
                  { icon: 'bi-cash-stack',        label: t('billing.collected'),      value: `₹${monthly.billing?.collected ?? 0}`,  color: COLORS.green  },
                  { icon: 'bi-exclamation-circle',label: t('reports.pendingDues'),   value: `₹${monthly.billing?.pending ?? 0}`,    color: COLORS.red    },
                ].map(s => (
                  <div key={s.label} className="col-6 col-md-3">
                    <StatCard {...s} />
                  </div>
                ))}
              </div>

              <div className="row g-4 mb-4">
                {/* Revenue trend */}
                <div className="col-12 col-lg-8">
                  <ChartCard title={t('reports.deliveryTrend')} icon="bi-graph-up"
                    subtitle={t('reports.dailyCompletedThisMonth')}>
                    <ResponsiveContainer width="100%" height={240}>
                      <LineChart data={monthly.daily_deliveries ?? []}
                        margin={{ top: 5, right: 10, left: -20, bottom: 5 }}>
                        <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" />
                        <XAxis dataKey="date" tick={{ fontSize: 11 }}
                          tickFormatter={d => d?.slice(8)} />
                        <YAxis tick={{ fontSize: 11 }} />
                        <Tooltip content={<CustomTooltip />} />
                        <Line type="monotone" dataKey="completed" name={t('common.completed')}
                          stroke={COLORS.blue} strokeWidth={2.5}
                          dot={{ fill: COLORS.blue, r: 3 }} />
                      </LineChart>
                    </ResponsiveContainer>
                  </ChartCard>
                </div>

                {/* Collection donut */}
                <div className="col-12 col-lg-4">
                  <ChartCard title={t('reports.collectionRate')} icon="bi-pie-chart"
                    subtitle={t('reports.collectedVsPendingAmount')}>
                    <ResponsiveContainer width="100%" height={240}>
                      <PieChart>
                        <Pie
                          data={[
                            { name: t('billing.collected'), value: Number(monthly.billing?.collected ?? 0) },
                            { name: t('common.pending'),   value: Number(monthly.billing?.pending   ?? 0) },
                          ]}
                          cx="50%" cy="45%"
                          innerRadius={55} outerRadius={85}
                          dataKey="value"
                          label={({ name, percent }) => `${name} ${(percent * 100).toFixed(0)}%`}
                          labelLine={false} style={{ fontSize: 11 }}
                        >
                          <Cell fill={COLORS.green} />
                          <Cell fill={COLORS.red} />
                        </Pie>
                        <Tooltip formatter={v => `₹${v}`} />
                      </PieChart>
                    </ResponsiveContainer>
                  </ChartCard>
                </div>
              </div>

              {/* Employee performance table */}
              <div className="card border-0 shadow-sm">
                <div className="card-header bg-white border-bottom py-3">
                  <h6 className="mb-0 fw-semibold">
                    <i className="bi bi-people me-2 text-primary"></i>{t('reports.employeeDeliveries')}
                    <small className="text-muted fw-normal ms-2">— {format(new Date(month + '-01'), 'MMMM yyyy')}</small>
                  </h6>
                </div>
                <div className="card-body p-0">
                  <EmployeeTable rows={monthly.employee_performance ?? []} />
                </div>
              </div>
            </>
          ) : (
            <div className="card border-0 shadow-sm text-center py-5">
              <i className="bi bi-calendar-month fs-1 text-muted d-block mb-2"></i>
              <p className="text-muted">{t('reports.noDataForMonth')}</p>
            </div>
          )}
        </>
      )}

      {/* ══════════ EMPLOYEE REPORT ════════════════════ */}
      {tab === 'employee' && (
        <>
          {/* Controls */}
          <div className="card border-0 shadow-sm mb-4">
            <div className="card-body py-3">
              <div className="row g-3 align-items-end">

                {/* Employee selector */}
                <div className="col-12 col-md-4">
                  <label className="form-label fw-semibold small mb-1">
                    <i className="bi bi-person-badge me-1 text-primary"></i>{t('reports.selectEmployee')}
                  </label>
                  <select className="form-select" value={empId} onChange={e => setEmpId(e.target.value)}>
                    <option value="">{t('reports.chooseEmployeeOption')}</option>
                    {employees.map(e => (
                      <option key={e.id} value={e.id}>{e.user?.name}</option>
                    ))}
                  </select>
                </div>

                {/* Period selector */}
                <div className="col-12 col-md-3">
                  <label className="form-label fw-semibold small mb-1">{t('reports.period')}</label>
                  <div className="btn-group w-100">
                    {['daily','weekly','monthly'].map(p => (
                      <button key={p} type="button"
                        className={`btn btn-sm ${empPeriod === p ? 'btn-primary' : 'btn-outline-secondary'}`}
                        onClick={() => setEmpPeriod(p)}>
                        {t('reports.tabs.' + p)}
                      </button>
                    ))}
                  </div>
                </div>

                {/* Date picker for selected period */}
                <div className="col-12 col-md-4">
                  <label className="form-label fw-semibold small mb-1">
                    {empPeriod === 'daily' ? t('common.date') : empPeriod === 'weekly' ? t('reports.weekStartMonday') : t('billing.colMonth')}
                  </label>
                  {empPeriod === 'daily' && (
                    <input type="date" className="form-control" value={empDate}
                      onChange={e => setEmpDate(e.target.value)} />
                  )}
                  {empPeriod === 'weekly' && (
                    <input type="date" className="form-control" value={empWeekStart}
                      onChange={e => setEmpWeekStart(e.target.value)} />
                  )}
                  {empPeriod === 'monthly' && (
                    <input type="month" className="form-control" value={empMonth}
                      onChange={e => setEmpMonth(e.target.value)} />
                  )}
                </div>
              </div>
            </div>
          </div>

          {/* No employee selected */}
          {!empId && (
            <div className="card border-0 shadow-sm text-center py-5">
              <i className="bi bi-person-lines-fill fs-1 text-muted d-block mb-2"></i>
              <p className="text-muted">{t('reports.selectEmployeeHint')}</p>
            </div>
          )}

          {/* Loading */}
          {empId && eLoad && (
            <div className="text-center py-5">
              <div className="spinner-border text-primary"></div>
              <p className="mt-2 text-muted small">{t('reports.loadingEmployeeReport')}</p>
            </div>
          )}

          {/* Report content */}
          {empId && !eLoad && empReport && (
            <>
              {/* Employee header */}
              <div className="card border-0 shadow-sm mb-4" style={{ borderRadius: 16 }}>
                <div className="card-body py-3 d-flex align-items-center gap-3">
                  <div className="rounded-circle d-flex align-items-center justify-content-center text-white fw-bold flex-shrink-0"
                    style={{ width: 52, height: 52, fontSize: 20, background: COLORS.blue }}>
                    {empReport.employee?.name?.charAt(0)?.toUpperCase()}
                  </div>
                  <div className="flex-grow-1">
                    <h5 className="mb-0 fw-bold">{empReport.employee?.name}</h5>
                    <div className="text-muted small">
                      <i className="bi bi-telephone me-1"></i>{empReport.employee?.phone || '—'}
                      <span className="ms-3"><i className="bi bi-envelope me-1"></i>{empReport.employee?.email || '—'}</span>
                    </div>
                  </div>
                  <span className="badge bg-primary-subtle text-primary border border-primary-subtle px-3 py-2">
                    <i className="bi bi-calendar3 me-1"></i>{empReport.label}
                  </span>
                </div>
              </div>

              {/* Summary cards */}
              <div className="row g-3 mb-4">
                <div className="col-6 col-md-2">
                  <StatCard icon="bi-truck" label={t('common.total')} value={empReport.summary?.total ?? 0} color={COLORS.blue} />
                </div>
                <div className="col-6 col-md-2">
                  <StatCard icon="bi-check2-circle" label={t('common.completed')} value={empReport.summary?.completed ?? 0} color={COLORS.green} />
                </div>
                <div className="col-6 col-md-2">
                  <StatCard icon="bi-hourglass-split" label={t('common.pending')} value={empReport.summary?.pending ?? 0} color={COLORS.yellow} />
                </div>
                <div className="col-6 col-md-2">
                  <StatCard icon="bi-x-circle" label={t('common.failed')} value={empReport.summary?.failed ?? 0} color={COLORS.red} />
                </div>
                <div className="col-6 col-md-2">
                  <StatCard icon="bi-droplet-half" label={t('reports.cowL')}
                    value={Number(empReport.summary?.cow_delivered ?? 0).toFixed(1)} color="#ca8a04" />
                </div>
                <div className="col-6 col-md-2">
                  <StatCard icon="bi-droplet" label={t('reports.buffaloL')}
                    value={Number(empReport.summary?.buffalo_delivered ?? 0).toFixed(1)} color="#7c3aed" />
                </div>
              </div>

              {/* Daily breakdown chart (only for weekly/monthly) */}
              {empPeriod !== 'daily' && (empReport.daily_breakdown?.length ?? 0) > 0 && (
                <div className="mb-4">
                  <ChartCard title={t('reports.dailyDeliveryBreakdown')} icon="bi-bar-chart-line"
                    subtitle={`${t('reports.deliveriesPerDay')} — ${empReport.label}`}>
                    <ResponsiveContainer width="100%" height={240}>
                      <BarChart data={empReport.daily_breakdown}
                        margin={{ top: 5, right: 10, left: -20, bottom: 5 }}>
                        <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" />
                        <XAxis dataKey="date" tick={{ fontSize: 11 }}
                          tickFormatter={d => d?.slice(5).replace('-', '/')} />
                        <YAxis tick={{ fontSize: 11 }} />
                        <Tooltip content={<CustomTooltip />} />
                        <Legend wrapperStyle={{ fontSize: 12 }} />
                        <Bar dataKey="completed" name={t('common.completed')} fill={COLORS.green} radius={[4, 4, 0, 0]} />
                        <Bar dataKey="pending"   name={t('common.pending')}   fill={COLORS.yellow} radius={[4, 4, 0, 0]} />
                        <Bar dataKey="failed"    name={t('common.failed')}    fill={COLORS.red}    radius={[4, 4, 0, 0]} />
                      </BarChart>
                    </ResponsiveContainer>
                  </ChartCard>
                </div>
              )}

              {/* Delivery detail table */}
              <div className="card border-0 shadow-sm">
                <div className="card-header bg-white border-bottom py-3">
                  <h6 className="mb-0 fw-semibold">
                    <i className="bi bi-list-ul me-2 text-primary"></i>{t('reports.deliveryRecords')}
                    <span className="badge bg-primary-subtle text-primary ms-2">{empReport.deliveries?.length ?? 0}</span>
                  </h6>
                </div>
                <div className="card-body p-0">
                  {(empReport.deliveries?.length ?? 0) === 0 ? (
                    <div className="text-center py-5 text-muted">
                      <i className="bi bi-inbox fs-1 d-block mb-2"></i>
                      {t('reports.noDeliveriesForPeriod')}
                    </div>
                  ) : (
                    <div className="table-responsive">
                      <table className="table table-hover align-middle mb-0" style={{ fontSize: 13 }}>
                        <thead className="table-light">
                          <tr>
                            <th className="ps-4">#</th>
                            <th>{t('common.date')}</th>
                            <th>{t('customers.colCustomer')}</th>
                            <th className="text-center">{t('reports.colAllocated')}</th>
                            <th className="text-center">{t('billDetail.cowShort')}</th>
                            <th className="text-center">{t('billDetail.buffaloShort')}</th>
                            <th className="text-center">{t('reports.colTotalDelivered')}</th>
                            <th className="text-center">{t('common.status')}</th>
                            <th>{t('common.notes')}</th>
                          </tr>
                        </thead>
                        <tbody>
                          {empReport.deliveries.map((d, idx) => {
                            const STATUS_CFG = {
                              completed: { bg: '#ecfdf5', color: '#059669', label: t('reports.deliveredStatus') },
                              pending:   { bg: '#fffbeb', color: '#d97706', label: t('common.pending')   },
                              failed:    { bg: '#fff1f2', color: '#dc2626', label: t('common.failed')    },
                            }
                            const st = STATUS_CFG[d.status] ?? STATUS_CFG.pending
                            return (
                              <tr key={d.id}>
                                <td className="ps-4 text-muted">{idx + 1}</td>
                                <td className="small text-muted">{d.delivery_date?.slice(0, 10)}</td>
                                <td>
                                  <div className="fw-semibold">{d.customer?.user?.name ?? '—'}</div>
                                  <div className="text-muted" style={{ fontSize: 11 }}>{d.customer?.user?.phone ?? ''}</div>
                                </td>
                                <td className="text-center text-muted small">{Number(d.allocated_liters).toFixed(1)} L</td>
                                <td className="text-center">
                                  {d.status === 'completed' ? (
                                    <span className="badge px-2" style={{ background: '#fef9c3', color: '#92400e', border: '1px solid #fde68a' }}>
                                      {Number(d.delivered_cow_liters ?? 0).toFixed(1)} L
                                    </span>
                                  ) : <span className="text-muted">—</span>}
                                </td>
                                <td className="text-center">
                                  {d.status === 'completed' ? (
                                    <span className="badge px-2" style={{ background: '#ede9fe', color: '#5b21b6', border: '1px solid #ddd6fe' }}>
                                      {Number(d.delivered_buffalo_liters ?? 0).toFixed(1)} L
                                    </span>
                                  ) : <span className="text-muted">—</span>}
                                </td>
                                <td className="text-center">
                                  {d.status === 'completed' ? (
                                    <span className="fw-bold text-success">{Number(d.delivered_liters ?? 0).toFixed(1)} L</span>
                                  ) : <span className="text-muted">—</span>}
                                </td>
                                <td className="text-center">
                                  <span className="badge px-2 py-1"
                                    style={{ background: st.bg, color: st.color, border: `1px solid ${st.color}30`, fontSize: 11 }}>
                                    {st.label}
                                  </span>
                                </td>
                                <td className="text-muted small" style={{ maxWidth: 140 }}>
                                  <span style={{ display: 'block', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                                    {d.notes || '—'}
                                  </span>
                                </td>
                              </tr>
                            )
                          })}
                        </tbody>
                        {/* Footer totals */}
                        {empReport.deliveries.length > 1 && (
                          <tfoot className="table-light border-top fw-semibold">
                            <tr>
                              <td colSpan={3} className="ps-4">{t('common.total')}</td>
                              <td className="text-center text-muted">
                                {empReport.deliveries.reduce((s, d) => s + Number(d.allocated_liters || 0), 0).toFixed(1)} L
                              </td>
                              <td className="text-center">
                                <span style={{ color: '#92400e' }}>
                                  {Number(empReport.summary?.cow_delivered ?? 0).toFixed(1)} L
                                </span>
                              </td>
                              <td className="text-center">
                                <span style={{ color: '#5b21b6' }}>
                                  {Number(empReport.summary?.buffalo_delivered ?? 0).toFixed(1)} L
                                </span>
                              </td>
                              <td className="text-center text-success">
                                {Number(empReport.summary?.liters_delivered ?? 0).toFixed(1)} L
                              </td>
                              <td colSpan={2}></td>
                            </tr>
                          </tfoot>
                        )}
                      </table>
                    </div>
                  )}
                </div>
              </div>
            </>
          )}
        </>
      )}

      {/* ══════════ CUSTOMER REPORT ════════════════════ */}
      {tab === 'customer' && (
        <>
          {/* Controls */}
          <div className="card border-0 shadow-sm mb-4">
            <div className="card-body py-3">
              <div className="row g-3 align-items-end">

                {/* Customer selector */}
                <div className="col-12 col-md-3">
                  <label className="form-label fw-semibold small mb-1">
                    <i className="bi bi-person-badge me-1 text-primary"></i>{t('reports.selectCustomer')}
                  </label>
                  <select className="form-select" value={custId} onChange={e => setCustId(e.target.value)}>
                    <option value="">{t('reports.chooseCustomerOption')}</option>
                    {customersList.map(c => (
                      <option key={c.id} value={c.id}>{c.user?.name}</option>
                    ))}
                  </select>
                </div>

                {/* Line selector — narrows the All-Customers grid to one delivery line */}
                {!custId && (
                  <div className="col-12 col-md-3">
                    <label className="form-label fw-semibold small mb-1">
                      <i className="bi bi-signpost me-1 text-primary"></i>{t('reports.selectLine')}
                    </label>
                    <select className="form-select" value={custLineId} onChange={e => setCustLineId(e.target.value)}>
                      <option value="">{t('reports.allLines')}</option>
                      {linesList.map(l => (
                        <option key={l.id} value={l.id}>{l.name}</option>
                      ))}
                    </select>
                  </div>
                )}

                {/* Period selector */}
                <div className="col-12 col-md-3">
                  <label className="form-label fw-semibold small mb-1">{t('reports.period')}</label>
                  <div className="btn-group w-100">
                    {['daily','weekly','monthly'].map(p => (
                      <button key={p} type="button"
                        className={`btn btn-sm ${custPeriod === p ? 'btn-primary' : 'btn-outline-secondary'}`}
                        onClick={() => setCustPeriod(p)}>
                        {t('reports.tabs.' + p)}
                      </button>
                    ))}
                  </div>
                </div>

                {/* Date picker for selected period */}
                <div className="col-12 col-md-3">
                  <label className="form-label fw-semibold small mb-1">
                    {custPeriod === 'daily' ? t('common.date') : custPeriod === 'weekly' ? t('reports.weekStartMonday') : t('billing.colMonth')}
                  </label>
                  {custPeriod === 'daily' && (
                    <input type="date" className="form-control" value={custDate}
                      onChange={e => setCustDate(e.target.value)} />
                  )}
                  {custPeriod === 'weekly' && (
                    <input type="date" className="form-control" value={custWeekStart}
                      onChange={e => setCustWeekStart(e.target.value)} />
                  )}
                  {custPeriod === 'monthly' && (
                    <input type="month" className="form-control" value={custMonth}
                      onChange={e => setCustMonth(e.target.value)} />
                  )}
                </div>
              </div>
            </div>
          </div>

          {/* All-customers grid (shown when no single customer is selected) */}
          {!custId && cuAllLoad && (
            <div className="text-center py-5">
              <div className="spinner-border text-primary"></div>
              <p className="mt-2 text-muted small">{t('reports.loadingCustomerReport')}</p>
            </div>
          )}

          {!custId && !cuAllLoad && custAllReport && (
            <div className="card border-0 shadow-sm">
              <div className="card-header bg-white border-bottom py-3 d-flex align-items-center justify-content-between flex-wrap gap-2">
                <h6 className="mb-0 fw-semibold">
                  <i className="bi bi-grid-3x3 me-2 text-primary"></i>{t('reports.allCustomers')}
                  <span className="badge bg-primary-subtle text-primary ms-2">{custAllReport.summary?.total_customers ?? 0}</span>
                </h6>
                <div className="d-flex align-items-center gap-3">
                  <span className="text-muted small">{custAllReport.label}</span>
                  <span className="badge bg-success-subtle text-success border border-success-subtle px-2 py-1">
                    {t('reports.totalLitersDelivered')}: {Number(custAllReport.summary?.grand_total_liters ?? 0).toFixed(1)} L
                  </span>
                </div>
              </div>
              <div className="card-body p-0">
                {(custAllReport.customers?.length ?? 0) === 0 ? (
                  <div className="text-center py-5 text-muted">
                    <i className="bi bi-inbox fs-1 d-block mb-2"></i>
                    {t('reports.noCustomersFound')}
                  </div>
                ) : (
                  <div className="table-responsive" style={{ maxHeight: 560, overflowY: 'auto' }}>
                    <table className="table table-hover align-middle mb-0" style={{ fontSize: 12.5 }}>
                      <thead className="table-light" style={{ position: 'sticky', top: 0, zIndex: 2 }}>
                        <tr>
                          <th className="ps-3" style={{ position: 'sticky', left: 0, zIndex: 3, background: '#f8f9fa', minWidth: 160 }}>
                            {t('customers.colCustomer')}
                          </th>
                          {custAllReport.dates?.map(d => (
                            <th key={d.date} className="text-center" style={{ minWidth: 44 }}>
                              {custPeriod === 'monthly' ? d.day : (
                                <>
                                  <div style={{ fontSize: 10, color: '#94a3b8' }}>{d.weekday}</div>
                                  <div>{d.day}</div>
                                </>
                              )}
                            </th>
                          ))}
                          <th className="text-center pe-3" style={{ minWidth: 80 }}>{t('common.total')} (L)</th>
                        </tr>
                      </thead>
                      <tbody>
                        {custAllReport.customers.map(c => (
                          <tr key={c.customer_id}>
                            <td className="ps-3" style={{ position: 'sticky', left: 0, zIndex: 1, background: '#fff' }}>
                              <div className="fw-semibold text-truncate" style={{ maxWidth: 150 }}>{c.name}</div>
                              {c.line_name && <div className="text-muted" style={{ fontSize: 10.5 }}>{c.line_name}</div>}
                            </td>
                            {c.days.map((day, i) => (
                              <td key={i} className="text-center">
                                {day.liters !== null ? (
                                  <div style={{ lineHeight: 1.3 }}>
                                    {day.cow > 0 && (
                                      <div style={{ color: '#ca8a04', fontWeight: 600, fontSize: 11 }}>🐄{day.cow}</div>
                                    )}
                                    {day.buffalo > 0 && (
                                      <div style={{ color: '#7c3aed', fontWeight: 600, fontSize: 11 }}>🐃{day.buffalo}</div>
                                    )}
                                    {day.cow === 0 && day.buffalo === 0 && (
                                      <span style={{ color: '#059669', fontWeight: 600 }}>{day.liters}</span>
                                    )}
                                  </div>
                                ) : (
                                  <span style={{ color: '#dc2626' }}>✕</span>
                                )}
                              </td>
                            ))}
                            <td className="text-center pe-3">
                              <div className="fw-bold text-success">{c.total_liters.toFixed(1)}</div>
                              <div style={{ fontSize: 10, lineHeight: 1.3 }}>
                                {c.total_cow > 0 && <span style={{ color: '#ca8a04' }}>🐄{c.total_cow.toFixed(1)} </span>}
                                {c.total_buffalo > 0 && <span style={{ color: '#7c3aed' }}>🐃{c.total_buffalo.toFixed(1)}</span>}
                              </div>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </div>
            </div>
          )}

          {/* Loading */}
          {custId && cuLoad && (
            <div className="text-center py-5">
              <div className="spinner-border text-primary"></div>
              <p className="mt-2 text-muted small">{t('reports.loadingCustomerReport')}</p>
            </div>
          )}

          {/* Report content */}
          {custId && !cuLoad && custReport && (
            <>
              {/* Customer header */}
              <div className="card border-0 shadow-sm mb-4" style={{ borderRadius: 16 }}>
                <div className="card-body py-3 d-flex align-items-center gap-3 flex-wrap">
                  <div className="rounded-circle d-flex align-items-center justify-content-center text-white fw-bold flex-shrink-0"
                    style={{ width: 52, height: 52, fontSize: 20, background: COLORS.purple }}>
                    {custReport.customer?.name?.charAt(0)?.toUpperCase()}
                  </div>
                  <div className="flex-grow-1">
                    <h5 className="mb-0 fw-bold">{custReport.customer?.name}</h5>
                    <div className="text-muted small">
                      <i className="bi bi-telephone me-1"></i>{custReport.customer?.phone || '—'}
                      {custReport.customer?.line_name && (
                        <span className="ms-3"><i className="bi bi-signpost-split me-1"></i>{custReport.customer.line_name}</span>
                      )}
                    </div>
                  </div>
                  <span className="badge bg-primary-subtle text-primary border border-primary-subtle px-3 py-2">
                    <i className="bi bi-calendar3 me-1"></i>{custReport.label}
                  </span>
                </div>
              </div>

              {/* Summary cards */}
              <div className="row g-3 mb-4">
                <div className="col-6 col-md-2">
                  <StatCard icon="bi-calendar3" label={t('reports.totalDays')} value={custReport.summary?.total_days ?? 0} color={COLORS.blue} />
                </div>
                <div className="col-6 col-md-2">
                  <StatCard icon="bi-check2-circle" label={t('reports.deliveredDays')} value={custReport.summary?.delivered_days ?? 0} color={COLORS.green} />
                </div>
                <div className="col-6 col-md-2">
                  <StatCard icon="bi-x-circle" label={t('reports.notDeliveredDays')} value={custReport.summary?.not_delivered_days ?? 0} color={COLORS.red} />
                </div>
                <div className="col-6 col-md-2">
                  <StatCard icon="bi-droplet-half" label={t('reports.cowL')}
                    value={Number(custReport.summary?.cow_delivered ?? 0).toFixed(1)} color="#ca8a04" />
                </div>
                <div className="col-6 col-md-2">
                  <StatCard icon="bi-droplet" label={t('reports.buffaloL')}
                    value={Number(custReport.summary?.buffalo_delivered ?? 0).toFixed(1)} color="#7c3aed" />
                </div>
                <div className="col-6 col-md-2">
                  <StatCard icon="bi-droplet-fill" label={t('reports.totalLitersDelivered')}
                    value={Number(custReport.summary?.liters_delivered ?? 0).toFixed(1)} color={COLORS.teal} />
                </div>
              </div>

              {/* Daily breakdown chart (only for weekly/monthly) */}
              {custPeriod !== 'daily' && (custReport.days?.length ?? 0) > 0 && (
                <div className="mb-4">
                  <ChartCard title={t('reports.dailyDeliveryBreakdown')} icon="bi-bar-chart-line"
                    subtitle={`${t('reports.deliveriesPerDay')} — ${custReport.label}`}>
                    <ResponsiveContainer width="100%" height={240}>
                      <BarChart data={custReport.days}
                        margin={{ top: 5, right: 10, left: -20, bottom: 5 }}>
                        <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" />
                        <XAxis dataKey="date" tick={{ fontSize: 11 }}
                          tickFormatter={d => d?.slice(5).replace('-', '/')} />
                        <YAxis tick={{ fontSize: 11 }} />
                        <Tooltip content={<CustomTooltip />} />
                        <Legend wrapperStyle={{ fontSize: 12 }} />
                        <Bar dataKey="delivered_cow"     name={t('reports.cowL')}     fill="#ca8a04" radius={[4, 4, 0, 0]} stackId="a" />
                        <Bar dataKey="delivered_buffalo" name={t('reports.buffaloL')} fill="#7c3aed" radius={[4, 4, 0, 0]} stackId="a" />
                      </BarChart>
                    </ResponsiveContainer>
                  </ChartCard>
                </div>
              )}

              {/* Day-by-day table */}
              <div className="card border-0 shadow-sm">
                <div className="card-header bg-white border-bottom py-3">
                  <h6 className="mb-0 fw-semibold">
                    <i className="bi bi-list-ul me-2 text-primary"></i>{t('reports.deliveryRecords')}
                    <span className="badge bg-primary-subtle text-primary ms-2">{custReport.days?.length ?? 0}</span>
                  </h6>
                </div>
                <div className="card-body p-0">
                  {(custReport.days?.length ?? 0) === 0 ? (
                    <div className="text-center py-5 text-muted">
                      <i className="bi bi-inbox fs-1 d-block mb-2"></i>
                      {t('reports.noDeliveriesForPeriod')}
                    </div>
                  ) : (
                    <div className="table-responsive">
                      <table className="table table-hover align-middle mb-0" style={{ fontSize: 13 }}>
                        <thead className="table-light">
                          <tr>
                            <th className="ps-4">#</th>
                            <th>{t('common.date')}</th>
                            <th>{t('reports.colDay')}</th>
                            <th className="text-center">{t('billDetail.cowShort')}</th>
                            <th className="text-center">{t('billDetail.buffaloShort')}</th>
                            <th className="text-center">{t('reports.colTotalDelivered')}</th>
                            <th className="text-center">{t('common.status')}</th>
                            <th>{t('common.notes')}</th>
                          </tr>
                        </thead>
                        <tbody>
                          {custReport.days.map((d, idx) => {
                            const STATUS_CFG = {
                              completed:     { bg: '#ecfdf5', color: '#059669', label: t('reports.deliveredStatus') },
                              pending:       { bg: '#fffbeb', color: '#d97706', label: t('common.pending')          },
                              failed:        { bg: '#fff1f2', color: '#dc2626', label: t('common.failed')           },
                              not_scheduled: { bg: '#f1f5f9', color: '#64748b', label: t('reports.notScheduled')    },
                            }
                            const st = STATUS_CFG[d.status] ?? STATUS_CFG.not_scheduled
                            return (
                              <tr key={d.date}>
                                <td className="ps-4 text-muted">{idx + 1}</td>
                                <td className="small text-muted">{d.date}</td>
                                <td className="small text-muted">{d.weekday}</td>
                                <td className="text-center">
                                  {d.status === 'completed' ? (
                                    <span className="badge px-2" style={{ background: '#fef9c3', color: '#92400e', border: '1px solid #fde68a' }}>
                                      {Number(d.delivered_cow ?? 0).toFixed(1)} L
                                    </span>
                                  ) : <span className="text-muted">—</span>}
                                </td>
                                <td className="text-center">
                                  {d.status === 'completed' ? (
                                    <span className="badge px-2" style={{ background: '#ede9fe', color: '#5b21b6', border: '1px solid #ddd6fe' }}>
                                      {Number(d.delivered_buffalo ?? 0).toFixed(1)} L
                                    </span>
                                  ) : <span className="text-muted">—</span>}
                                </td>
                                <td className="text-center">
                                  {d.status === 'completed' ? (
                                    <span className="fw-bold text-success">{Number(d.delivered_liters ?? 0).toFixed(1)} L</span>
                                  ) : <span className="text-muted">—</span>}
                                </td>
                                <td className="text-center">
                                  <span className="badge px-2 py-1"
                                    style={{ background: st.bg, color: st.color, border: `1px solid ${st.color}30`, fontSize: 11 }}>
                                    {st.label}
                                  </span>
                                </td>
                                <td className="text-muted small" style={{ maxWidth: 140 }}>
                                  <span style={{ display: 'block', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                                    {d.notes || '—'}
                                  </span>
                                </td>
                              </tr>
                            )
                          })}
                        </tbody>
                        {/* Footer totals */}
                        {custReport.days.length > 1 && (
                          <tfoot className="table-light border-top fw-semibold">
                            <tr>
                              <td colSpan={3} className="ps-4">{t('common.total')}</td>
                              <td className="text-center">
                                <span style={{ color: '#92400e' }}>
                                  {Number(custReport.summary?.cow_delivered ?? 0).toFixed(1)} L
                                </span>
                              </td>
                              <td className="text-center">
                                <span style={{ color: '#5b21b6' }}>
                                  {Number(custReport.summary?.buffalo_delivered ?? 0).toFixed(1)} L
                                </span>
                              </td>
                              <td className="text-center text-success">
                                {Number(custReport.summary?.liters_delivered ?? 0).toFixed(1)} L
                              </td>
                              <td colSpan={2}></td>
                            </tr>
                          </tfoot>
                        )}
                      </table>
                    </div>
                  )}
                </div>
              </div>
            </>
          )}
        </>
      )}

      {/* ══════════ PAYMENT COLLECTION REPORT ════════════════════ */}
      {tab === 'collection' && !cLoad && (
        <>
          {/* Month picker */}
          <div className="card border-0 shadow-sm mb-4">
            <div className="card-body py-3 d-flex align-items-center gap-3 flex-wrap">
              <i className="bi bi-cash-coin text-primary fs-5"></i>
              <label className="fw-semibold mb-0">{t('billing.billingMonth')}</label>
              <input type="month" className="form-control" style={{ maxWidth: 200 }}
                value={collectionMonth} onChange={e => setCollectionMonth(e.target.value)} />
              <span className="text-muted small ms-1">
                {t('reports.billGeneratedHint', { month: format(new Date(collectionMonth + '-01'), 'MMMM yyyy') })}
              </span>
            </div>
          </div>

          {collection ? (
            <>
              {/* Summary cards */}
              <div className="row g-3 mb-4">
                <div className="col-6 col-md-3">
                  <StatCard icon="bi-receipt-cutoff" label={t('reports.totalBilled')}
                    value={`₹${collection.summary?.total_billed ?? 0}`} color={COLORS.purple} />
                </div>
                <div className="col-6 col-md-3">
                  <StatCard icon="bi-cash-stack" label={t('reports.totalCollected')}
                    value={`₹${collection.summary?.total_collected ?? 0}`} color={COLORS.green} />
                </div>
                <div className="col-6 col-md-3">
                  <StatCard icon="bi-exclamation-circle" label={t('billing.outstanding')}
                    value={`₹${collection.summary?.total_outstanding ?? 0}`} color={COLORS.red} />
                </div>
                <div className="col-6 col-md-3">
                  <StatCard icon="bi-pie-chart" label={t('reports.billsPaidTotal')}
                    value={`${collection.summary?.paid_bills ?? 0} / ${collection.summary?.total_bills ?? 0}`} color={COLORS.blue} />
                </div>
              </div>

              <div className="row g-3 mb-4">
                <div className="col-6 col-md-3">
                  <StatCard icon="bi-person-badge" label={t('reports.collectedByEmployees')}
                    value={`₹${collection.summary?.total_cash_by_employees ?? 0}`} color={COLORS.teal} />
                </div>
                <div className="col-6 col-md-3">
                  <StatCard icon="bi-qr-code" label={t('reports.collectedByAdmin')}
                    value={`₹${collection.summary?.total_admin_direct ?? 0}`} color={COLORS.yellow} />
                </div>
              </div>

              <div className="row g-4 mb-4">
                {/* Collection donut */}
                <div className="col-12 col-lg-4">
                  <ChartCard title={t('reports.collectedVsOutstanding')} icon="bi-pie-chart"
                    subtitle={format(new Date(collectionMonth + '-01'), 'MMMM yyyy')}>
                    {(collection.summary?.total_collected > 0 || collection.summary?.total_outstanding > 0) ? (
                      <ResponsiveContainer width="100%" height={240}>
                        <PieChart>
                          <Pie
                            data={[
                              { name: t('reports.totalCollected'),   value: Number(collection.summary?.total_collected ?? 0) },
                              { name: t('billing.outstanding'), value: Number(collection.summary?.total_outstanding ?? 0) },
                            ]}
                            cx="50%" cy="45%"
                            innerRadius={55} outerRadius={85}
                            dataKey="value"
                            label={({ name, percent }) => `${name} ${(percent * 100).toFixed(0)}%`}
                            labelLine={false} style={{ fontSize: 11 }}
                          >
                            <Cell fill={COLORS.green} />
                            <Cell fill={COLORS.red} />
                          </Pie>
                          <Tooltip formatter={v => `₹${v}`} />
                        </PieChart>
                      </ResponsiveContainer>
                    ) : (
                      <div className="text-center py-5 text-muted">
                        <i className="bi bi-inbox fs-1 d-block mb-2"></i>
                        {t('reports.noBillsForMonth')}
                      </div>
                    )}
                  </ChartCard>
                </div>

                {/* Employee cash collections table */}
                <div className="col-12 col-lg-8">
                  <ChartCard title={t('reports.cashCollectedByEmployees')} icon="bi-person-badge"
                    subtitle={t('reports.totalCashPerEmployeeHint')}>
                    {(collection.employee_collections?.length ?? 0) === 0 ? (
                      <div className="text-center py-4 text-muted">
                        <i className="bi bi-inbox fs-2 d-block mb-2"></i>{t('reports.noCashCollections')}
                      </div>
                    ) : (
                      <div className="table-responsive">
                        <table className="table table-hover align-middle mb-0" style={{ fontSize: 13 }}>
                          <thead className="table-light">
                            <tr>
                              <th className="ps-4">{t('common.employee')}</th>
                              <th>{t('common.phone')}</th>
                              <th className="text-center">{t('reports.colPayments')}</th>
                              <th className="text-end pe-4">{t('reports.colAmountCollected')}</th>
                            </tr>
                          </thead>
                          <tbody>
                            {collection.employee_collections.map(e => (
                              <tr key={e.employee_id}>
                                <td className="ps-4">
                                  <div className="d-flex align-items-center gap-2">
                                    <div className="rounded-circle d-flex align-items-center justify-content-center text-white fw-bold flex-shrink-0"
                                      style={{ width: 30, height: 30, fontSize: 12, background: COLORS.blue }}>
                                      {e.name?.charAt(0)?.toUpperCase()}
                                    </div>
                                    <span className="fw-semibold">{e.name}</span>
                                  </div>
                                </td>
                                <td className="text-muted">{e.phone || '—'}</td>
                                <td className="text-center">
                                  <span className="badge bg-primary-subtle text-primary border border-primary-subtle px-2">
                                    {e.payments_count}
                                  </span>
                                </td>
                                <td className="text-end pe-4 fw-bold text-success">₹{e.total_collected}</td>
                              </tr>
                            ))}
                          </tbody>
                          <tfoot className="table-light border-top fw-semibold">
                            <tr>
                              <td colSpan={3} className="ps-4">{t('reports.totalCashCollected')}</td>
                              <td className="text-end pe-4 text-success">
                                ₹{collection.summary?.total_cash_by_employees ?? 0}
                              </td>
                            </tr>
                          </tfoot>
                        </table>
                      </div>
                    )}
                  </ChartCard>
                </div>
              </div>

              {/* Customer payment status table */}
              <div className="card border-0 shadow-sm">
                <div className="card-header bg-white border-bottom py-3">
                  <h6 className="mb-0 fw-semibold">
                    <i className="bi bi-people me-2 text-primary"></i>{t('reports.customerPaymentStatus')}
                    <small className="text-muted fw-normal ms-2">— {format(new Date(collectionMonth + '-01'), 'MMMM yyyy')}</small>
                    <span className="badge bg-primary-subtle text-primary ms-2">{collection.customers?.length ?? 0}</span>
                  </h6>
                </div>
                <div className="card-body p-0">
                  {(collection.customers?.length ?? 0) === 0 ? (
                    <div className="text-center py-5 text-muted">
                      <i className="bi bi-inbox fs-1 d-block mb-2"></i>
                      {t('reports.noBillsGeneratedYet')}
                    </div>
                  ) : (
                    <div className="table-responsive">
                      <table className="table table-hover align-middle mb-0" style={{ fontSize: 13 }}>
                        <thead className="table-light">
                          <tr>
                            <th className="ps-4">{t('customers.colCustomer')}</th>
                            <th>{t('common.phone')}</th>
                            <th className="text-end">{t('reports.colBillAmount')}</th>
                            <th className="text-end">{t('billing.colPaid')}</th>
                            <th className="text-end">{t('reports.remaining')}</th>
                            <th className="text-center pe-4">{t('common.status')}</th>
                          </tr>
                        </thead>
                        {customersByLine.map(group => {
                          const ST = {
                            paid:           { bg: '#ecfdf5', color: '#059669', label: t('billing.status.paid') },
                            partially_paid: { bg: '#fff7ed', color: '#ea580c', label: t('billing.status.partial') },
                            sent:           { bg: '#fffbeb', color: '#d97706', label: t('billing.status.sent') },
                            generated:      { bg: '#fff1f2', color: '#dc2626', label: t('reports.unpaidStatus') },
                          }
                          return (
                            <tbody key={group.line_name}>
                              <tr style={{ background: '#f8fafc' }}>
                                <td colSpan={6} className="ps-4 py-2">
                                  <span className="fw-bold text-primary">
                                    <i className="bi bi-signpost-split me-2"></i>{group.line_name}
                                  </span>
                                  <span className="badge bg-success-subtle text-success border border-success-subtle ms-2">
                                    {t('reports.paidOfTotal', { paid: group.paid_count, total: group.rows.length })}
                                  </span>
                                  {group.total_outstanding > 0 && (
                                    <span className="badge bg-danger-subtle text-danger border border-danger-subtle ms-2">
                                      {t('reports.dueAmount', { value: group.total_outstanding.toFixed(2) })}
                                    </span>
                                  )}
                                </td>
                              </tr>
                              {group.rows.map(c => {
                                const st = ST[c.status] ?? ST.generated
                                return (
                                  <tr key={c.bill_id}>
                                    <td className="ps-4">
                                      <div className="d-flex align-items-center gap-2">
                                        <div className="rounded-circle d-flex align-items-center justify-content-center text-white fw-bold flex-shrink-0"
                                          style={{ width: 30, height: 30, fontSize: 12, background: COLORS.purple }}>
                                          {c.name?.charAt(0)?.toUpperCase()}
                                        </div>
                                        <span className="fw-semibold">{c.name}</span>
                                      </div>
                                    </td>
                                    <td className="text-muted">{c.phone || '—'}</td>
                                    <td className="text-end">₹{c.grand_total.toFixed(2)}</td>
                                    <td className="text-end text-success">₹{c.paid_amount.toFixed(2)}</td>
                                    <td className={`text-end ${c.outstanding_balance > 0 ? 'text-danger fw-semibold' : 'text-muted'}`}>
                                      ₹{c.outstanding_balance.toFixed(2)}
                                    </td>
                                    <td className="text-center pe-4">
                                      <span className="badge px-2 py-1"
                                        style={{ background: st.bg, color: st.color, border: `1px solid ${st.color}30`, fontSize: 11 }}>
                                        {st.label}
                                      </span>
                                    </td>
                                  </tr>
                                )
                              })}
                            </tbody>
                          )
                        })}
                        <tfoot className="table-light border-top fw-semibold">
                          <tr>
                            <td colSpan={2} className="ps-4">{t('common.total')}</td>
                            <td className="text-end">₹{collection.summary?.total_billed ?? 0}</td>
                            <td className="text-end text-success">₹{collection.summary?.total_collected ?? 0}</td>
                            <td className="text-end text-danger">₹{collection.summary?.total_outstanding ?? 0}</td>
                            <td className="pe-4"></td>
                          </tr>
                        </tfoot>
                      </table>
                    </div>
                  )}
                </div>
              </div>

              {/* Payment transactions log */}
              <div className="card border-0 shadow-sm mt-4">
                <div className="card-header bg-white border-bottom py-3">
                  <h6 className="mb-0 fw-semibold">
                    <i className="bi bi-clock-history me-2 text-primary"></i>{t('reports.paymentRecords')}
                    <small className="text-muted fw-normal ms-2">— {t('reports.paymentRecordsHint')}</small>
                    <span className="badge bg-primary-subtle text-primary ms-2">{collection.transactions?.length ?? 0}</span>
                  </h6>
                </div>
                <div className="card-body p-0">
                  {(collection.transactions?.length ?? 0) === 0 ? (
                    <div className="text-center py-5 text-muted">
                      <i className="bi bi-inbox fs-1 d-block mb-2"></i>
                      {t('reports.noPaymentsRecordedYet')}
                    </div>
                  ) : (
                    <div className="table-responsive">
                      <table className="table table-hover align-middle mb-0" style={{ fontSize: 13 }}>
                        <thead className="table-light">
                          <tr>
                            <th className="ps-4">{t('reports.colDateTime')}</th>
                            <th>{t('customers.colCustomer')}</th>
                            <th>{t('common.phone')}</th>
                            <th className="text-end">{t('billDetail.colAmount')}</th>
                            <th className="text-center">{t('billDetail.colMethod')}</th>
                            <th>{t('reports.colCollectedBy')}</th>
                            <th className="pe-4">{t('common.notes')}</th>
                          </tr>
                        </thead>
                        <tbody>
                          {collection.transactions.map(tx => (
                            <tr key={tx.id}>
                              <td className="ps-4 text-muted">
                                {tx.date ? format(new Date(tx.date), 'dd MMM yyyy, hh:mm a') : '—'}
                              </td>
                              <td className="fw-semibold">{tx.customer_name}</td>
                              <td className="text-muted">{tx.customer_phone || '—'}</td>
                              <td className="text-end fw-bold text-success">₹{tx.amount.toFixed(2)}</td>
                              <td className="text-center">
                                <span className="badge bg-light text-dark border px-2" style={{ textTransform: 'capitalize' }}>
                                  {tx.payment_method?.replace('_', ' ')}
                                </span>
                              </td>
                              <td>
                                {tx.collected_role === 'employee' ? (
                                  <span className="badge bg-info-subtle text-info border border-info-subtle px-2">
                                    <i className="bi bi-person-badge me-1"></i>{tx.collected_by}
                                  </span>
                                ) : (
                                  <span className="badge bg-warning-subtle text-warning border border-warning-subtle px-2">
                                    <i className="bi bi-shield-check me-1"></i>{t('reports.adminRecordedBy', { name: tx.recorded_by })}
                                  </span>
                                )}
                              </td>
                              <td className="pe-4 text-muted small">{tx.notes || '—'}</td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  )}
                </div>
              </div>
            </>
          ) : (
            <div className="card border-0 shadow-sm text-center py-5">
              <i className="bi bi-cash-coin fs-1 text-muted d-block mb-2"></i>
              <p className="text-muted">{t('reports.noDataForMonth')}</p>
            </div>
          )}
        </>
      )}
    </>
  )
}
