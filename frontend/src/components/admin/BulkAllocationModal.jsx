import { useMemo, useState } from 'react'
import { useQuery } from '@tanstack/react-query'
import { format, addDays, addMonths, startOfMonth, endOfMonth, differenceInCalendarDays, parseISO } from 'date-fns'
import { toast } from 'react-toastify'
import { allocationApi, employeeApi } from '../../services/api'

const fmt = (d) => format(d, 'yyyy-MM-dd')
const L = (v) => `${Number(v || 0).toLocaleString('en-IN', { maximumFractionDigits: 2 })} L`

/** Admin: give employees the same daily cow/buffalo litres for every day in a date range (e.g. the 1st to the 30th). */
export default function BulkAllocationModal({ onClose, onDone }) {
  const today = new Date()
  const [from, setFrom] = useState(fmt(today))
  const [to, setTo]     = useState(fmt(endOfMonth(today)))
  const [skipExisting, setSkipExisting] = useState(true)
  const [note, setNote] = useState('')
  const [values, setValues] = useState({})   // { employee_id: { cow, buffalo } }
  const [saving, setSaving] = useState(false)
  const [result, setResult] = useState(null)

  const { data: empData, isLoading } = useQuery({
    queryKey: ['bulk-alloc-employees'],
    queryFn: () => employeeApi.list({ per_page: 200 }).then(r => r.data),
  })
  const employees = useMemo(() => (empData?.data ?? []).filter(e => (e.status ?? e.user?.status ?? 'active') !== 'inactive'), [empData])

  // pre-fill each employee's default daily litres once the list arrives
  const val = (id, key, emp) => values[id]?.[key] ?? (Number(emp?.[`default_${key}_liters`]) > 0 ? String(Number(emp[`default_${key}_liters`])) : '')
  const setVal = (id, key, v) => setValues(p => ({ ...p, [id]: { ...p[id], [key]: v } }))

  const days = from && to && to >= from ? differenceInCalendarDays(parseISO(to), parseISO(from)) + 1 : 0
  const rows = employees.map(e => {
    const cow = Number(val(e.id, 'cow', e)) || 0, buffalo = Number(val(e.id, 'buffalo', e)) || 0
    return { e, cow, buffalo, perDay: cow + buffalo }
  })
  const active = rows.filter(r => r.perDay > 0)
  const perDayTotal = active.reduce((s, r) => s + r.perDay, 0)

  const presets = [
    { label: 'Rest of this month', from: today, to: endOfMonth(today) },
    { label: 'Next month', from: startOfMonth(addMonths(today, 1)), to: endOfMonth(addMonths(today, 1)) },
    { label: 'Next 7 days', from: today, to: addDays(today, 6) },
  ]

  const submit = async () => {
    if (!days) { toast.warning('Choose a valid date range'); return }
    if (days > 62) { toast.warning('Choose at most 62 days at a time'); return }
    if (!active.length) { toast.warning('Enter cow or buffalo litres for at least one employee'); return }
    setSaving(true)
    try {
      const res = await allocationApi.bulk({
        start_date: from, end_date: to, add_on_top: !skipExisting,
        allocations: active.map(r => ({ employee_id: r.e.id, cow_liters: r.cow, buffalo_liters: r.buffalo, note: note.trim() || null })),
      })
      setResult(res.data)
      onDone?.()
    } catch (err) {
      toast.error(err.response?.data?.message || 'Could not save the allocation')
    } finally { setSaving(false) }
  }

  return (
    <div className="modal show d-block" style={{ background: 'rgba(0,0,0,0.5)', zIndex: 1055 }} tabIndex="-1">
      <div className="modal-dialog modal-dialog-centered modal-lg">
        <div className="modal-content border-0 shadow-lg" style={{ borderRadius: 14 }}>
          <div className="modal-header border-0 text-white p-4" style={{ background: 'linear-gradient(135deg, #9a3412, #ea580c)', borderRadius: '14px 14px 0 0' }}>
            <div>
              <h5 className="modal-title mb-0 fw-bold"><i className="bi bi-calendar-range me-2"></i>Bulk allocation for a date range</h5>
              <small className="opacity-75">Give each employee the same milk every day — for example from the 1st to the 30th.</small>
            </div>
            <button className="btn-close btn-close-white ms-auto" onClick={onClose} disabled={saving}></button>
          </div>

          {!result ? (
            <>
              <div className="modal-body p-4" style={{ maxHeight: '70vh', overflowY: 'auto' }}>
                {/* date range */}
                <div className="d-flex flex-wrap gap-2 mb-2">
                  {presets.map(p => (
                    <button key={p.label} type="button" className="btn btn-sm btn-outline-primary"
                      onClick={() => { setFrom(fmt(p.from)); setTo(fmt(p.to)) }}>{p.label}</button>
                  ))}
                </div>
                <div className="row g-3 align-items-end mb-3">
                  <div className="col-sm-4">
                    <label className="form-label fw-semibold small mb-1" htmlFor="ba-from">From</label>
                    <input id="ba-from" type="date" className="form-control" value={from} onChange={e => setFrom(e.target.value)} />
                  </div>
                  <div className="col-sm-4">
                    <label className="form-label fw-semibold small mb-1" htmlFor="ba-to">To</label>
                    <input id="ba-to" type="date" className="form-control" value={to} min={from} onChange={e => setTo(e.target.value)} />
                  </div>
                  <div className="col-sm-4">
                    <div className="rounded-3 px-3 py-2 text-center" style={{ background: '#fff7ed', border: '1px solid #fed7aa' }}>
                      <div className="fw-bold" style={{ color: '#c2410c', fontSize: 20 }}>{days > 0 ? `${days} day${days === 1 ? '' : 's'}` : '—'}</div>
                      <div className="small text-muted">
                        {days > 0 ? `${format(parseISO(from), 'dd MMM')} – ${format(parseISO(to), 'dd MMM yyyy')}` : 'Pick both dates'}
                      </div>
                    </div>
                  </div>
                </div>
                {days > 62 && <div className="alert alert-warning small py-2">Choose at most 62 days at a time.</div>}

                {/* employees */}
                {isLoading ? (
                  <div className="text-center py-4"><div className="spinner-border text-primary"></div></div>
                ) : employees.length === 0 ? (
                  <div className="text-muted small">No active employees.</div>
                ) : (
                  <div className="table-responsive">
                    <table className="table align-middle mb-2">
                      <thead className="table-light">
                        <tr>
                          <th>Employee</th>
                          <th style={{ width: 130 }}>Cow L / day</th>
                          <th style={{ width: 130 }}>Buffalo L / day</th>
                          <th className="text-end">Per day</th>
                          <th className="text-end">For {days || 0} days</th>
                        </tr>
                      </thead>
                      <tbody>
                        {rows.map(({ e, perDay }) => (
                          <tr key={e.id}>
                            <td>
                              <div className="fw-semibold">{e.user?.name ?? e.name}</div>
                              <div className="text-muted small">{e.employee_code}</div>
                            </td>
                            <td><input type="number" min="0" step="0.5" className="form-control form-control-sm" placeholder="0" aria-label={`Cow litres per day for ${e.user?.name ?? ''}`}
                              value={val(e.id, 'cow', e)} onChange={ev => setVal(e.id, 'cow', ev.target.value)} /></td>
                            <td><input type="number" min="0" step="0.5" className="form-control form-control-sm" placeholder="0" aria-label={`Buffalo litres per day for ${e.user?.name ?? ''}`}
                              value={val(e.id, 'buffalo', e)} onChange={ev => setVal(e.id, 'buffalo', ev.target.value)} /></td>
                            <td className="text-end" style={{ fontVariantNumeric: 'tabular-nums' }}>{perDay ? L(perDay) : '—'}</td>
                            <td className="text-end fw-semibold" style={{ fontVariantNumeric: 'tabular-nums' }}>{perDay && days ? L(perDay * days) : '—'}</td>
                          </tr>
                        ))}
                      </tbody>
                      {active.length > 0 && (
                        <tfoot className="table-light">
                          <tr className="fw-bold">
                            <td colSpan={3}>Total</td>
                            <td className="text-end">{L(perDayTotal)}</td>
                            <td className="text-end" style={{ color: '#c2410c' }}>{L(perDayTotal * (days || 0))}</td>
                          </tr>
                        </tfoot>
                      )}
                    </table>
                  </div>
                )}

                <div className="row g-3">
                  <div className="col-md-6">
                    <label className="form-label fw-semibold small mb-1" htmlFor="ba-note">Note (optional)</label>
                    <input id="ba-note" className="form-control" maxLength={255} placeholder="e.g. December monthly allocation" value={note} onChange={e => setNote(e.target.value)} />
                  </div>
                  <div className="col-md-6 d-flex align-items-end">
                    <div className="form-check form-switch mb-2">
                      <input id="ba-skip" className="form-check-input" type="checkbox" checked={skipExisting} onChange={e => setSkipExisting(e.target.checked)} />
                      <label className="form-check-label small" htmlFor="ba-skip">
                        <b>Skip days already allocated</b> (recommended)
                        <div className="text-muted">Off = add these litres on top of what's already there.</div>
                      </label>
                    </div>
                  </div>
                </div>
              </div>

              <div className="modal-footer bg-light border-top px-4 py-3">
                <button type="button" className="btn btn-outline-secondary px-4" onClick={onClose} disabled={saving}>Cancel</button>
                <button type="button" className="btn btn-primary px-4" onClick={submit} disabled={saving || !active.length || !days || days > 62}>
                  {saving ? <><span className="spinner-border spinner-border-sm me-2"></span>Allocating {days} days…</>
                          : <><i className="bi bi-calendar-check me-2"></i>Allocate {days || ''} day{days === 1 ? '' : 's'}</>}
                </button>
              </div>
            </>
          ) : (
            <>
              <div className="modal-body p-4">
                <div className="alert alert-success mb-3"><i className="bi bi-check-circle-fill me-2"></i>{result.message}</div>
                <ul className="list-unstyled small d-grid gap-1 mb-0">
                  <li><b>{result.created}</b> employee-day allocation{result.created === 1 ? '' : 's'} added over {result.days} day{result.days === 1 ? '' : 's'}</li>
                  {result.skipped > 0 && <li className="text-muted"><b>{result.skipped}</b> skipped because that day was already allocated</li>}
                  <li><b>{result.deliveries_created}</b> customer delivery record{result.deliveries_created === 1 ? '' : 's'} created</li>
                  {result.no_customers?.length > 0 && (
                    <li className="text-warning">No active customers assigned to: {result.no_customers.join(', ')} — no deliveries were created for them.</li>
                  )}
                </ul>
              </div>
              <div className="modal-footer bg-light border-top px-4 py-3">
                <button type="button" className="btn btn-primary px-4" onClick={onClose}>Done</button>
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  )
}
