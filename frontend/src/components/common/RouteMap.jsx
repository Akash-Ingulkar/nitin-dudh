import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react'

/**
 * Lightweight slippy map (no extra library): OpenStreetMap tiles + numbered stop markers
 * joined by a route line. Drag to pan, mouse wheel / +/- / double-click to zoom.
 *
 * stops: [{ key, lat, lng, label, color, routeColor, title }]
 *   stops are joined in the given order, per routeColor group
 * selectedKey / onSelect: highlight + click a marker
 */
const TILE = 256
const MIN_Z = 3, MAX_Z = 19

const project = (lat, lng, z) => {
  const s = TILE * 2 ** z
  const sin = Math.sin((Math.max(-85, Math.min(85, lat)) * Math.PI) / 180)
  return { x: ((lng + 180) / 360) * s, y: (0.5 - Math.log((1 + sin) / (1 - sin)) / (4 * Math.PI)) * s }
}
const unproject = (x, y, z) => {
  const s = TILE * 2 ** z
  const lng = (x / s) * 360 - 180
  const n = Math.PI - (2 * Math.PI * y) / s
  return { lat: (180 / Math.PI) * Math.atan(Math.sinh(n)), lng }
}

function fitView(points, w, h, pad = 48) {
  if (!points.length) return { center: { lat: 18.5204, lng: 73.8567 }, zoom: 11 }   // Pune
  if (points.length === 1) return { center: points[0], zoom: 16 }
  for (let z = 17; z >= MIN_Z; z--) {
    const ps = points.map(p => project(p.lat, p.lng, z))
    const xs = ps.map(p => p.x), ys = ps.map(p => p.y)
    if (Math.max(...xs) - Math.min(...xs) <= w - pad * 2 && Math.max(...ys) - Math.min(...ys) <= h - pad * 2) {
      const c = unproject((Math.max(...xs) + Math.min(...xs)) / 2, (Math.max(...ys) + Math.min(...ys)) / 2, z)
      return { center: c, zoom: z }
    }
  }
  return { center: points[0], zoom: MIN_Z }
}

export default function RouteMap({ stops = [], selectedKey, onSelect, height = 380, me }) {
  const boxRef = useRef(null)
  const [size, setSize] = useState({ w: 0, h: height })
  const [view, setView] = useState(null)          // { center, zoom }
  const drag = useRef(null)
  const fitKey = stops.map(s => s.key).join(',')

  useLayoutEffect(() => {
    const el = boxRef.current
    if (!el) return
    const ro = new ResizeObserver(([e]) => setSize({ w: e.contentRect.width, h: e.contentRect.height }))
    ro.observe(el)
    return () => ro.disconnect()
  }, [])

  const fitAll = useCallback(() => {
    if (!size.w) return
    setView(fitView(stops.map(s => ({ lat: s.lat, lng: s.lng })), size.w, size.h))
  }, [stops, size.w, size.h])

  // refit when the set of stops changes (e.g. another line chosen) or on first size
  useEffect(() => { fitAll() }, [fitKey, size.w > 0])   // eslint-disable-line react-hooks/exhaustive-deps

  // centre on the selected stop
  useEffect(() => {
    const s = stops.find(x => x.key === selectedKey)
    if (s && view) setView(v => ({ center: { lat: s.lat, lng: s.lng }, zoom: Math.max(v.zoom, 15) }))
  }, [selectedKey])   // eslint-disable-line react-hooks/exhaustive-deps

  const zoomAt = useCallback((delta, px, py) => {
    setView(v => {
      if (!v) return v
      const z = Math.max(MIN_Z, Math.min(MAX_Z, v.zoom + delta))
      if (z === v.zoom) return v
      const c = project(v.center.lat, v.center.lng, v.zoom)
      // keep the point under the cursor fixed
      const ox = (px ?? size.w / 2) - size.w / 2, oy = (py ?? size.h / 2) - size.h / 2
      const k = 2 ** (z - v.zoom)
      const nc = unproject((c.x + ox) * k - ox, (c.y + oy) * k - oy, z)
      return { center: nc, zoom: z }
    })
  }, [size.w, size.h])

  // wheel zoom (needs a non-passive listener to stop page scroll)
  useEffect(() => {
    const el = boxRef.current
    if (!el) return
    let last = 0
    const onWheel = (e) => {
      e.preventDefault()
      const now = Date.now()
      if (now - last < 180) return
      last = now
      const r = el.getBoundingClientRect()
      zoomAt(e.deltaY < 0 ? 1 : -1, e.clientX - r.left, e.clientY - r.top)
    }
    el.addEventListener('wheel', onWheel, { passive: false })
    return () => el.removeEventListener('wheel', onWheel)
  }, [zoomAt])

  // ── pointer pan + pinch zoom ──
  const pointers = useRef(new Map())
  const onPointerDown = (e) => {
    if (e.target.closest('[data-marker],[data-ctrl]')) return
    e.currentTarget.setPointerCapture(e.pointerId)
    pointers.current.set(e.pointerId, { x: e.clientX, y: e.clientY })
    if (pointers.current.size === 1) drag.current = { x: e.clientX, y: e.clientY }
    if (pointers.current.size === 2) {
      const [a, b] = [...pointers.current.values()]
      drag.current = { pinch: Math.hypot(a.x - b.x, a.y - b.y) }
    }
  }
  const onPointerMove = (e) => {
    if (!pointers.current.has(e.pointerId) || !view) return
    pointers.current.set(e.pointerId, { x: e.clientX, y: e.clientY })
    const d = drag.current
    if (!d) return
    if (pointers.current.size === 2 && d.pinch) {
      const [a, b] = [...pointers.current.values()]
      const dist = Math.hypot(a.x - b.x, a.y - b.y)
      if (dist / d.pinch > 1.6 || dist / d.pinch < 0.6) {
        const r = boxRef.current.getBoundingClientRect()
        zoomAt(dist > d.pinch ? 1 : -1, (a.x + b.x) / 2 - r.left, (a.y + b.y) / 2 - r.top)
        drag.current = { pinch: dist }
      }
      return
    }
    if (d.pinch) return
    const dx = e.clientX - d.x, dy = e.clientY - d.y
    drag.current = { x: e.clientX, y: e.clientY }
    setView(v => {
      const c = project(v.center.lat, v.center.lng, v.zoom)
      return { ...v, center: unproject(c.x - dx, c.y - dy, v.zoom) }
    })
  }
  const onPointerUp = (e) => {
    pointers.current.delete(e.pointerId)
    drag.current = pointers.current.size === 1 ? { ...[...pointers.current.values()][0] } : null
  }

  // ── geometry for the current view ──
  const geo = useMemo(() => {
    if (!view || !size.w) return null
    const z = view.zoom
    const c = project(view.center.lat, view.center.lng, z)
    const ox = c.x - size.w / 2, oy = c.y - size.h / 2      // world px of the box's top-left
    const n = 2 ** z
    const tiles = []
    for (let tx = Math.floor(ox / TILE); tx <= Math.floor((ox + size.w) / TILE); tx++) {
      for (let ty = Math.floor(oy / TILE); ty <= Math.floor((oy + size.h) / TILE); ty++) {
        if (ty < 0 || ty >= n) continue
        const wx = ((tx % n) + n) % n
        tiles.push({ key: `${z}/${tx}/${ty}`, src: `https://tile.openstreetmap.org/${z}/${wx}/${ty}.png`, left: tx * TILE - ox, top: ty * TILE - oy })
      }
    }
    const pts = stops.map(s => { const p = project(s.lat, s.lng, z); return { ...s, px: p.x - ox, py: p.y - oy } })
    const routes = {}
    pts.forEach(p => { (routes[p.routeColor ?? '#ea580c'] ??= []).push(p) })
    const mePt = me ? (() => { const p = project(me.lat, me.lng, z); return { px: p.x - ox, py: p.y - oy } })() : null
    return { tiles, pts, routes, mePt }
  }, [view, size, stops, me])

  const ctrlBtn = { width: 36, height: 36, border: 'none', background: '#fff', color: '#334155', fontSize: 18, display: 'flex', alignItems: 'center', justifyContent: 'center', cursor: 'pointer' }

  return (
    <div ref={boxRef}
      onPointerDown={onPointerDown} onPointerMove={onPointerMove} onPointerUp={onPointerUp} onPointerCancel={onPointerUp}
      onDoubleClick={e => { if (e.target.closest('[data-marker],[data-ctrl]')) return; const r = boxRef.current.getBoundingClientRect(); zoomAt(1, e.clientX - r.left, e.clientY - r.top) }}
      style={{ position: 'relative', height, overflow: 'hidden', borderRadius: 16, background: '#e5e7eb', touchAction: 'none', cursor: drag.current ? 'grabbing' : 'grab', userSelect: 'none', border: '1px solid #fed7aa' }}>

      {geo?.tiles.map(t => (
        <img key={t.key} src={t.src} alt="" draggable={false}
          style={{ position: 'absolute', left: t.left, top: t.top, width: TILE, height: TILE, pointerEvents: 'none' }} />
      ))}

      {geo && (
        <svg width={size.w} height={size.h} style={{ position: 'absolute', inset: 0, pointerEvents: 'none' }}>
          {Object.entries(geo.routes).map(([color, ps]) => ps.length > 1 && (
            <g key={color}>
              <polyline points={ps.map(p => `${p.px},${p.py}`).join(' ')} fill="none" stroke="#fff" strokeWidth="7" strokeLinejoin="round" strokeLinecap="round" opacity="0.9" />
              <polyline points={ps.map(p => `${p.px},${p.py}`).join(' ')} fill="none" stroke={color} strokeWidth="3.5" strokeDasharray="9 6" strokeLinejoin="round" strokeLinecap="round" />
            </g>
          ))}
        </svg>
      )}

      {geo?.mePt && (
        <div title="You" style={{ position: 'absolute', left: geo.mePt.px - 9, top: geo.mePt.py - 9, width: 18, height: 18, borderRadius: '50%', background: '#2563eb', border: '3px solid #fff', boxShadow: '0 0 0 6px rgba(37,99,235,0.25)', pointerEvents: 'none' }} />
      )}

      {geo?.pts.map(p => {
        const sel = p.key === selectedKey
        return (
          <button key={p.key} data-marker type="button" title={p.title}
            onClick={() => onSelect?.(p.key)}
            style={{
              position: 'absolute', left: p.px, top: p.py, transform: 'translate(-50%, -100%)',
              zIndex: sel ? 5 : 2, border: 'none', background: 'transparent', padding: 0, cursor: 'pointer',
            }}>
            <span style={{
              display: 'flex', alignItems: 'center', justifyContent: 'center',
              minWidth: sel ? 38 : 30, height: sel ? 38 : 30, padding: '0 6px', borderRadius: '50% 50% 50% 0', transform: 'rotate(-45deg)',
              background: p.color, border: `${sel ? 3 : 2}px solid #fff`, boxShadow: sel ? '0 0 0 4px rgba(234,88,12,0.35), 0 4px 10px rgba(0,0,0,.35)' : '0 3px 8px rgba(0,0,0,.35)',
            }}>
              <span style={{ transform: 'rotate(45deg)', color: '#fff', fontWeight: 800, fontSize: sel ? 15 : 13, lineHeight: 1 }}>{p.label}</span>
            </span>
          </button>
        )
      })}

      {/* controls */}
      <div data-ctrl style={{ position: 'absolute', right: 10, top: 10, display: 'flex', flexDirection: 'column', borderRadius: 10, overflow: 'hidden', boxShadow: '0 2px 8px rgba(0,0,0,.2)' }}>
        <button type="button" style={ctrlBtn} onClick={() => zoomAt(1)} aria-label="Zoom in"><i className="bi bi-plus-lg"></i></button>
        <button type="button" style={{ ...ctrlBtn, borderTop: '1px solid #e2e8f0' }} onClick={() => zoomAt(-1)} aria-label="Zoom out"><i className="bi bi-dash-lg"></i></button>
        <button type="button" style={{ ...ctrlBtn, borderTop: '1px solid #e2e8f0', fontSize: 15 }} onClick={fitAll} aria-label="Show all"><i className="bi bi-arrows-fullscreen"></i></button>
      </div>

      <div style={{ position: 'absolute', right: 0, bottom: 0, background: 'rgba(255,255,255,.85)', fontSize: 10, padding: '1px 6px', borderTopLeftRadius: 6, pointerEvents: 'auto' }}>
        © <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noreferrer">OpenStreetMap</a>
      </div>
    </div>
  )
}
