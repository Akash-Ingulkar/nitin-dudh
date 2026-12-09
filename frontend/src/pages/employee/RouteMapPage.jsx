import { useMemo, useState } from 'react'
import { useQuery } from '@tanstack/react-query'
import { useTranslation } from 'react-i18next'
import { format } from 'date-fns'
import { employeePortalApi } from '../../services/api'
import RouteMap from '../../components/common/RouteMap'
import NavigateButton from '../../components/common/NavigateButton'

// marker colour = today's delivery status
const STATUS = {
  pending:   { color: '#ea580c', key: 'pending' },
  completed: { color: '#16a34a', key: 'delivered' },
  failed:    { color: '#dc2626', key: 'failed' },
  skipped:   { color: '#64748b', key: 'cancelled' },
  none:      { color: '#2563eb', key: 'noDelivery' },
}
// route line colour per line (when "All lines" is shown)
const LINE_COLORS = ['#ea580c', '#7c3aed', '#0891b2', '#db2777', '#65a30d', '#ca8a04']

const num = (v) => Number(v) || 0
const litres = (c) => [num(c.cow_liters) > 0 && `🐄 ${num(c.cow_liters)} L`, num(c.buffalo_liters) > 0 && `🐃 ${num(c.buffalo_liters)} L`].filter(Boolean).join(' · ')

export default function RouteMapPage() {
  const { t } = useTranslation()
  const tr = (k, o) => t(`employeePanel.routeMap.${k}`, o)
  const today = format(new Date(), 'yyyy-MM-dd')
  const [lineFilter, setLineFilter] = useState('all')
  const [selected, setSelected] = useState(null)
  const [me, setMe] = useState(null)
  const [locating, setLocating] = useState(false)

  const { data: custData, isLoading } = useQuery({
    queryKey: ['employee-customers'],
    queryFn: () => employeePortalApi.customers().then(r => r.data),
    staleTime: 60_000,
  })
  const { data: delData } = useQuery({
    queryKey: ['employee-deliveries', today],
    queryFn: () => employeePortalApi.allocation({ date: today }).then(r => r.data),
    refetchInterval: 30_000,
  })

  const lines = custData?.lines ?? []
  const statusByCustomer = useMemo(() => {
    const m = {}
    ;(delData?.deliveries ?? []).forEach(d => { m[d.customer_id] = d.status })
    return m
  }, [delData])

  // every customer in route order (line, then customer no.)
  const stops = useMemo(() => {
    const out = []
    lines.forEach((line, li) => {
      if (lineFilter !== 'all' && String(line.line_id) !== lineFilter) return
      const sorted = [...line.customers].sort((a, b) => (a.sequence_no ?? 9999) - (b.sequence_no ?? 9999))
      sorted.forEach((c, i) => {
        const st = STATUS[statusByCustomer[c.id] ?? 'none'] ?? STATUS.none
        out.push({
          ...c,
          no: c.sequence_no ?? i + 1,
          lineName: line.line_name,
          lineColor: LINE_COLORS[li % LINE_COLORS.length],
          statusKey: st.key,
          color: st.color,
          hasCoords: c.latitude != null && c.longitude != null,
        })
      })
    })
    return out
  }, [lines, lineFilter, statusByCustomer])

  const mapStops = useMemo(() => stops.filter(s => s.hasCoords).map(s => ({
    key: s.id, lat: s.latitude, lng: s.longitude, label: s.no, color: s.color,
    routeColor: s.lineColor, title: `${s.no}. ${s.name}`,
  })), [stops])

  const counts = useMemo(() => stops.reduce((a, s) => ({ ...a, [s.statusKey]: (a[s.statusKey] ?? 0) + 1 }), {}), [stops])
  const missing = stops.filter(s => !s.hasCoords).length
  const sel = stops.find(s => s.id === selected)

  // open the remaining (not yet delivered) stops as one route in Google Maps — max 10 stops per link
  const remaining = stops.filter(s => s.hasCoords && (s.statusKey === 'pending' || s.statusKey === 'noDelivery'))
  const routeUrl = (() => {
    const list = remaining.slice(0, 10)
    if (!list.length) return null
    const pt = (s) => `${s.latitude},${s.longitude}`
    const dest = list[list.length - 1]
    const way = list.slice(0, -1).map(pt).join('|')
    return `https://www.google.com/maps/dir/?api=1&travelmode=driving&destination=${pt(dest)}${way ? `&waypoints=${encodeURIComponent(way)}` : ''}`
  })()

  const locateMe = () => {
    if (!navigator.geolocation) return
    setLocating(true)
    navigator.geolocation.getCurrentPosition(
      p => { setMe({ lat: p.coords.latitude, lng: p.coords.longitude }); setLocating(false) },
      () => setLocating(false),
      { enableHighAccuracy: true, timeout: 10000 })
  }

  if (isLoading) return (
    <div className="d-flex justify-content-center align-items-center" style={{ minHeight: '60vh' }}>
      <div className="spinner-border text-warning"></div>
    </div>
  )

  const chip = (active) => ({
    border: `1.5px solid ${active ? '#ea580c' : '#fed7aa'}`, background: active ? '#ea580c' : '#fff',
    color: active ? '#fff' : '#9a3412', borderRadius: 999, padding: '5px 14px', fontSize: 13, fontWeight: 600, whiteSpace: 'nowrap', cursor: 'pointer',
  })

  return (
    <div style={{ maxWidth: 760, margin: '0 auto', paddingBottom: 16 }}>
      {/* header */}
      <div className="d-flex align-items-center justify-content-between mb-2 gap-2 flex-wrap">
        <div>
          <h5 className="fw-bold mb-0" style={{ color: '#1e3a5f' }}><i className="bi bi-map-fill me-2" style={{ color: '#ea580c' }}></i>{tr('title')}</h5>
          <div className="text-muted small">{tr('subtitle', { count: stops.length })}</div>
        </div>
        <div className="d-flex gap-2">
          <button type="button" onClick={locateMe} disabled={locating} className="btn btn-sm btn-outline-primary" style={{ borderRadius: 999 }}>
            {locating ? <span className="spinner-border spinner-border-sm"></span> : <i className="bi bi-crosshair"></i>} {tr('myLocation')}
          </button>
          {routeUrl && (
            <a href={routeUrl} target="_blank" rel="noreferrer" className="btn btn-sm" style={{ background: '#16a34a', color: '#fff', borderRadius: 999, fontWeight: 600 }}>
              <i className="bi bi-sign-turn-right-fill me-1"></i>{tr('startRoute')}
            </a>
          )}
        </div>
      </div>

      {/* line filter */}
      {lines.length > 1 && (
        <div className="d-flex gap-2 mb-2" style={{ overflowX: 'auto', paddingBottom: 2 }}>
          <button type="button" style={chip(lineFilter === 'all')} onClick={() => { setLineFilter('all'); setSelected(null) }}>{tr('allLines')}</button>
          {lines.map((l, i) => (
            <button key={l.line_id ?? 'none'} type="button" style={chip(lineFilter === String(l.line_id))} onClick={() => { setLineFilter(String(l.line_id)); setSelected(null) }}>
              <span style={{ display: 'inline-block', width: 9, height: 9, borderRadius: '50%', background: LINE_COLORS[i % LINE_COLORS.length], marginRight: 6, border: '1px solid #fff' }}></span>
              {l.line_name} ({l.customers.length})
            </button>
          ))}
        </div>
      )}

      {/* legend */}
      <div className="d-flex flex-wrap gap-3 mb-2 small">
        {Object.values(STATUS).map(s => (
          <span key={s.key} className="d-inline-flex align-items-center gap-1" style={{ color: '#475569' }}>
            <span style={{ width: 11, height: 11, borderRadius: '50%', background: s.color }}></span>
            {tr(s.key)} <b>{counts[s.key] ?? 0}</b>
          </span>
        ))}
      </div>

      <RouteMap stops={mapStops} selectedKey={selected} onSelect={setSelected} me={me} height={window.innerWidth < 576 ? 340 : 430} />

      {missing > 0 && (
        <div className="small mt-2" style={{ color: '#9a3412' }}>
          <i className="bi bi-exclamation-triangle me-1"></i>{tr('missing', { count: missing })}
        </div>
      )}

      {/* selected customer card */}
      {sel && (
        <div className="mt-3 p-3" style={{ background: '#fff', borderRadius: 14, border: `2px solid ${sel.color}`, boxShadow: '0 4px 14px rgba(0,0,0,.06)' }}>
          <div className="d-flex align-items-start gap-3">
            <span style={{ minWidth: 40, height: 40, borderRadius: 12, background: sel.color, color: '#fff', fontWeight: 800, display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 17 }}>{sel.no}</span>
            <div className="flex-grow-1" style={{ minWidth: 0 }}>
              <div className="fw-bold" style={{ color: '#1e293b' }}>{sel.name}</div>
              <div className="small text-muted">{sel.address}</div>
              <div className="small mt-1">{litres(sel) || '—'} · <span style={{ color: sel.color, fontWeight: 700 }}>{tr(sel.statusKey)}</span></div>
            </div>
            <button type="button" className="btn-close" onClick={() => setSelected(null)} aria-label="Close"></button>
          </div>
          <div className="d-flex gap-2 mt-2">
            {sel.phone && <a href={`tel:${sel.phone}`} className="btn btn-sm btn-outline-secondary" style={{ borderRadius: 999 }}><i className="bi bi-telephone-fill me-1"></i>{sel.phone}</a>}
            <NavigateButton customer={sel} />
          </div>
        </div>
      )}

      {/* stop list in route order */}
      <div className="mt-3" style={{ background: '#fff', borderRadius: 14, border: '1px solid #fde3cc', overflow: 'hidden' }}>
        <div className="px-3 py-2 fw-bold small" style={{ background: '#fff7ed', color: '#9a3412' }}>
          <i className="bi bi-list-ol me-1"></i>{tr('stopList')}
        </div>
        {stops.length === 0 && <div className="p-3 text-muted small">{tr('noCustomers')}</div>}
        {stops.map((s, i) => {
          const showLine = lineFilter === 'all' && lines.length > 1 && (i === 0 || stops[i - 1].lineName !== s.lineName)
          return (
            <div key={s.id}>
              {showLine && (
                <div className="px-3 pt-2 pb-1 small fw-bold" style={{ color: s.lineColor, borderTop: i ? '1px solid #f1f5f9' : 'none' }}>
                  <i className="bi bi-signpost-2-fill me-1"></i>{s.lineName}
                </div>
              )}
              <div onClick={() => s.hasCoords && setSelected(s.id)}
                className="d-flex align-items-center gap-2 px-3 py-2"
                style={{ borderTop: '1px solid #f1f5f9', cursor: s.hasCoords ? 'pointer' : 'default', background: s.id === selected ? '#fff7ed' : undefined }}>
                <span style={{ minWidth: 30, height: 30, borderRadius: '50%', background: s.color, color: '#fff', fontWeight: 800, fontSize: 13, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>{s.no}</span>
                <div className="flex-grow-1" style={{ minWidth: 0 }}>
                  <div className="fw-semibold text-truncate" style={{ color: '#1e293b', textDecoration: s.statusKey === 'cancelled' ? 'line-through' : 'none' }}>{s.name}</div>
                  <div className="small text-muted text-truncate">
                    {litres(s) || '—'} · <span style={{ color: s.color }}>{tr(s.statusKey)}</span>
                    {!s.hasCoords && <span className="ms-1 badge" style={{ background: '#fef3c7', color: '#92400e' }}>{tr('noLocation')}</span>}
                  </div>
                </div>
                <NavigateButton customer={s} compact />
              </div>
            </div>
          )
        })}
      </div>
    </div>
  )
}
