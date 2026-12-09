import { useState } from 'react'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { useTranslation } from 'react-i18next'
import { allocationApi } from '../../services/api'
import { toast } from 'react-toastify'
import { format, parseISO } from 'date-fns'
import BulkAllocationModal from '../../components/admin/BulkAllocationModal'

/* ── Inline edit badge for a single allocation entry ─────────── */
function EntryBadge({ entry, onDelete, onUpdate, deleteLoading }) {
  const { t } = useTranslation()
  const [editing, setEditing]       = useState(false)
  const [editCow, setEditCow]       = useState(String(entry.cow_liters ?? entry.liters ?? 0))
  const [editBuffalo, setEditBuffalo] = useState(String(entry.buffalo_liters ?? 0))
  const [editNote, setEditNote]     = useState(entry.note ?? '')
  const [saving, setSaving]         = useState(false)

  const handleSave = async () => {
    const c = Number(editCow) || 0
    const b = Number(editBuffalo) || 0
    if ((c + b) <= 0) { toast.warning(t('allocation.toast.enterLeastSomeLiters')); return }
    setSaving(true)
    try {
      await onUpdate(entry.id, { cow_liters: c, buffalo_liters: b, note: editNote })
      setEditing(false)
      toast.success(t('allocation.toast.entryUpdated'))
    } catch { toast.error(t('allocation.toast.updateFailed')) }
    finally { setSaving(false) }
  }

  if (editing) {
    return (
      <span className="d-inline-flex align-items-center gap-1 rounded p-1"
        style={{ background: '#fff', border: '1.5px solid #ea580c', fontSize: 12 }}>
        <input type="number" step="0.5" min="0" value={editCow}
          onChange={e => setEditCow(e.target.value)}
          className="form-control form-control-sm" style={{ width: 65 }} autoFocus
          placeholder={t('allocation.editCowPlaceholder')} />
        <span className="text-muted" style={{ fontSize: 11 }}>C</span>
        <input type="number" step="0.5" min="0" value={editBuffalo}
          onChange={e => setEditBuffalo(e.target.value)}
          className="form-control form-control-sm" style={{ width: 65 }}
          placeholder={t('allocation.editBufPlaceholder')} />
        <span className="text-muted" style={{ fontSize: 11 }}>B</span>
        <input type="text" value={editNote}
          onChange={e => setEditNote(e.target.value)}
          className="form-control form-control-sm" style={{ width: 90 }}
          placeholder={t('allocation.editNotePlaceholder')} />
        <button className="btn btn-success btn-sm py-0 px-2" onClick={handleSave} disabled={saving}>
          {saving ? <span className="spinner-border spinner-border-sm"></span> : <i className="bi bi-check-lg"></i>}
        </button>
        <button className="btn btn-outline-secondary btn-sm py-0 px-2" onClick={() => setEditing(false)}>
          <i className="bi bi-x-lg"></i>
        </button>
      </span>
    )
  }

  const cowL     = Number(entry.cow_liters ?? 0)
  const bufL     = Number(entry.buffalo_liters ?? 0)
  const totalL   = cowL + bufL || Number(entry.liters ?? 0)
  const isReturn = cowL < 0 || bufL < 0

  if (isReturn) {
    return (
      <span className="badge d-inline-flex align-items-center gap-1 py-1 px-2"
        style={{ background: '#fee2e2', color: '#b91c1c', border: '1px solid #fecaca', fontSize: 12 }}>
        <i className="bi bi-arrow-counterclockwise" style={{ fontSize: 11 }}></i>
        {entry.allocated_at || entry.created_at
          ? (() => { try { return format(parseISO(entry.allocated_at || entry.created_at), 'hh:mm a') } catch { return '—' } })()
          : '—'}
        &nbsp;—&nbsp;{t('allocation.returned')}&nbsp;
        {cowL < 0 && <span style={{ fontWeight: 700 }}>{Math.abs(cowL).toFixed(1)}C</span>}
        {cowL < 0 && bufL < 0 && <span>+</span>}
        {bufL < 0 && <span style={{ fontWeight: 700 }}>{Math.abs(bufL).toFixed(1)}B</span>}
        {entry.note && <span className="ms-1" style={{ opacity: 0.8 }}>({entry.note})</span>}
      </span>
    )
  }

  return (
    <span className="badge d-inline-flex align-items-center gap-1 py-1 px-2"
      style={{ background: '#e8f4fd', color: '#ea580c', border: '1px solid #b8d9f8', fontSize: 12 }}>
      <i className="bi bi-clock" style={{ fontSize: 11 }}></i>
      {entry.allocated_at || entry.created_at
        ? (() => { try { return format(parseISO(entry.allocated_at || entry.created_at), 'hh:mm a') } catch { return '—' } })()
        : '—'}
      &nbsp;—&nbsp;
      {cowL > 0 && <><span style={{ color: '#ca8a04', fontWeight: 700 }}>{cowL.toFixed(1)}C</span></>}
      {cowL > 0 && bufL > 0 && <span className="text-muted">+</span>}
      {bufL > 0 && <><span style={{ color: '#7c3aed', fontWeight: 700 }}>{bufL.toFixed(1)}B</span></>}
      {cowL === 0 && bufL === 0 && <strong>{totalL.toFixed(1)} L</strong>}
      {entry.note && <span className="text-muted ms-1">({entry.note})</span>}

      {/* Edit button */}
      <button
        type="button"
        className="btn btn-link btn-sm p-0 ms-1"
        style={{ color: '#ea580c', lineHeight: 1 }}
        title={t('allocation.editEntry')}
        onClick={() => setEditing(true)}
      >
        <i className="bi bi-pencil-fill" style={{ fontSize: 10 }}></i>
      </button>

      {/* Delete button */}
      <button
        type="button"
        className="btn-close ms-1"
        style={{ fontSize: 9, opacity: 0.5 }}
        title={t('allocation.removeEntry')}
        disabled={deleteLoading}
        onClick={() => {
          if (window.confirm(t('allocation.removeConfirm', { value: Number(entry.liters).toFixed(1) })))
            onDelete(entry.id)
        }}
      ></button>
    </span>
  )
}

export default function AllocationPage() {
  const { t } = useTranslation()
  const [date, setDate]     = useState(format(new Date(), 'yyyy-MM-dd'))
  const [cow, setCow]       = useState({})   // { employee_id: string }
  const [buffalo, setBuffalo] = useState({}) // { employee_id: string }
  const [notes, setNotes]   = useState({})   // { employee_id: string }
  const [showBulk, setShowBulk] = useState(false)
  const queryClient = useQueryClient()

  const { data, isLoading } = useQuery({
    queryKey: ['allocations', date],
    queryFn: () => allocationApi.list({ date }).then(r => r.data),
  })

  const saveMutation = useMutation({
    mutationFn: (payload) => allocationApi.save(payload),
    onSuccess: (res) => {
      const added = res.data?.data ?? []
      const total = added.reduce((s, r) => s + Number(r.total_today ?? 0), 0)
      toast.success(t('allocation.toast.savedDayTotal', { value: total.toFixed(1) }))
      if (res.data?.has_setup_warning) {
        toast.warning(t('allocation.toast.setupWarning'), { autoClose: 8000 })
      }
      queryClient.invalidateQueries(['allocations', date])
      setCow({})
      setBuffalo({})
      setNotes({})
    },
    onError: (err) => toast.error(err.response?.data?.message || t('allocation.toast.saveFailed')),
  })

  const deleteMutation = useMutation({
    mutationFn: (id) => allocationApi.deleteEntry(id),
    onSuccess: () => {
      toast.success(t('allocation.toast.entryRemoved'))
      queryClient.invalidateQueries(['allocations', date])
    },
    onError: () => toast.error(t('allocation.toast.couldNotRemove')),
  })

  const updateMutation = useMutation({
    mutationFn: ({ id, data }) => allocationApi.updateEntry(id, data),
    onSuccess: () => queryClient.invalidateQueries(['allocations', date]),
    onError: () => toast.error(t('allocation.toast.couldNotUpdate')),
  })

  const handleSave = () => {
    // Collect all employee IDs that have any cow or buffalo input
    const empIds = new Set([
      ...Object.keys(cow).filter(id => Number(cow[id]) > 0),
      ...Object.keys(buffalo).filter(id => Number(buffalo[id]) > 0),
    ])

    const allocations = [...empIds].map(employee_id => ({
      employee_id:    Number(employee_id),
      cow_liters:     Number(cow[employee_id])     || 0,
      buffalo_liters: Number(buffalo[employee_id]) || 0,
      note:           notes[employee_id]           || null,
    }))

    if (!allocations.length) {
      toast.warning(t('allocation.toast.enterAtLeastOneEmployee'))
      return
    }
    saveMutation.mutate({ date, allocations })
  }

  const employees     = data?.employees ?? []
  const totalAllocated = employees.reduce((s, e) => s + Number(e.allocated_liters || 0), 0)
  const totalDelivered = employees.reduce((s, e) => s + Number(e.delivered_liters  || 0), 0)
  const totalPending   = employees.reduce((s, e) => s + Number(e.pending_deliveries || 0), 0)

  const formatTime = (ts) => {
    if (!ts) return '—'
    try {
      // If the timestamp has no timezone info (e.g. "2026-06-01 10:32:00" from MySQL),
      // append 'Z' so it's treated as UTC — otherwise browsers show it as local time.
      const normalized = ts.includes('Z') || ts.includes('+')
        ? ts
        : ts.trim().replace(' ', 'T') + 'Z'
      return new Date(normalized).toLocaleTimeString('en-IN', {
        hour: '2-digit', minute: '2-digit', hour12: true,
      })
    } catch { return ts }
  }

  return (
    <>
      <style>{`
        @media (max-width: 767.98px) {
          .row.g-3 > [class*="col-"] { align-self: flex-start; }
          .alloc-date-row { flex-wrap: wrap; }
          .alloc-info-badge {
            order: 10; width: 100%; margin-left: 0 !important;
            white-space: normal !important; text-align: left;
          }
          .alloc-stat-icon { width: 40px !important; height: 40px !important; }
          .alloc-stat-icon i { font-size: 1.1rem !important; }
          .alloc-stat-value { font-size: 18px !important; }
          .alloc-table-wrap { display: none; }
          .alloc-cards { display: block !important; }
        }
        @media (min-width: 768px) {
          .alloc-cards { display: none; }
        }
      `}</style>
      {/* ── Page Header ─────────────────────────────── */}
      <div className="d-flex align-items-center mb-4">
        <div>
          <h4 className="mb-1 fw-bold">{t('allocation.pageTitle')}</h4>
          <nav aria-label="breadcrumb">
            <ol className="breadcrumb mb-0">
              <li className="breadcrumb-item">
                <a href="/admin/dashboard"><i className="bi bi-house-door"></i></a>
              </li>
              <li className="breadcrumb-item active">{t('nav.dailyAllocation')}</li>
            </ol>
          </nav>
        </div>
      </div>

      {/* ── Date Picker ─────────────────────────────── */}
      <div className="card border-0 shadow-sm mb-4">
        <div className="card-body py-3">
          <div className="d-flex align-items-center gap-3 alloc-date-row">
            <i className="bi bi-calendar3 text-primary fs-5"></i>
            <label className="fw-semibold mb-0 text-nowrap">{t('allocation.allocationDate')}</label>
            <input
              type="date"
              className="form-control"
              style={{ maxWidth: 200 }}
              value={date}
              onChange={e => { setDate(e.target.value); setCow({}); setBuffalo({}); setNotes({}) }}
            />
            <span className="text-muted small ms-1">
              {format(new Date(date + 'T00:00:00'), 'EEEE, dd MMMM yyyy')}
            </span>
            {/* How additive allocation works */}
            <button type="button" className="btn btn-sm btn-outline-primary ms-auto d-flex align-items-center gap-1 text-nowrap" onClick={() => setShowBulk(true)}>
              <i className="bi bi-calendar-range"></i> Bulk allocation (date range)
            </button>
            <span className="badge bg-info-subtle text-info border border-info-subtle d-flex align-items-center gap-1 alloc-info-badge">
              <i className="bi bi-info-circle"></i>
              {t('allocation.additiveInfo')}
            </span>
          </div>
        </div>
      </div>

      {/* ── Summary Cards ───────────────────────────── */}
      <div className="row g-3 mb-4">
        {[
          { label: t('common.employees'),                 value: employees.length,          unit: '',  icon: 'bi-people-fill',     color: '#ea580c' },
          { label: t('allocation.totalAllocated'),         value: totalAllocated.toFixed(1), unit: 'L', icon: 'bi-droplet-fill',    color: '#198754' },
          { label: t('allocation.deliveredToday'),         value: totalDelivered.toFixed(1), unit: 'L', icon: 'bi-truck',           color: '#20c997' },
          { label: t('allocation.pendingDeliveries'),      value: totalPending,              unit: '',  icon: 'bi-hourglass-split',  color: '#ffc107' },
        ].map(stat => (
          <div key={stat.label} className="col-6 col-md-3">
            <div className="card border-0 shadow-sm h-100">
              <div className="card-body d-flex align-items-center gap-3">
                <div
                  className="alloc-stat-icon rounded-circle d-flex align-items-center justify-content-center text-white flex-shrink-0"
                  style={{ width: 50, height: 50, background: stat.color }}
                >
                  <i className={`bi ${stat.icon} fs-5`}></i>
                </div>
                <div>
                  <div className="alloc-stat-value fw-bold fs-3 lh-1">
                    {stat.value}
                    {stat.unit && <small className="fs-6 fw-normal text-muted"> {stat.unit}</small>}
                  </div>
                  <div className="text-muted small">{stat.label}</div>
                </div>
              </div>
            </div>
          </div>
        ))}
      </div>

      {/* ── Allocation Table ─────────────────────────── */}
      <div className="card border-0 shadow-sm">
        <div className="card-header bg-white d-flex align-items-center justify-content-between py-3">
          <div>
            <h6 className="mb-0 fw-semibold">
              <i className="bi bi-table me-2 text-primary"></i>{t('allocation.employeeAllocation')}
            </h6>
            <small className="text-muted">
              {t('allocation.enterLitersHint')}
            </small>
          </div>
          <span className="badge bg-primary-subtle text-primary rounded-pill px-3">
            {t('allocation.customersTotal', { count: employees.reduce((s, e) => s + Number(e.total_customers || 0), 0) })}
          </span>
        </div>

        <div className="card-body p-0">
          {isLoading ? (
            <div className="text-center py-5">
              <div className="spinner-border text-primary" role="status"></div>
              <p className="mt-2 text-muted small">{t('common.loading')}</p>
            </div>
          ) : employees.length === 0 ? (
            <div className="text-center py-5">
              <i className="bi bi-inbox fs-1 text-muted d-block mb-2"></i>
              <p className="text-muted">{t('allocation.noActiveEmployees')}</p>
            </div>
          ) : (
            <>
            <div className="table-responsive alloc-table-wrap">
              <table className="table table-hover align-middle mb-0">
                <thead className="table-light">
                  <tr>
                    <th className="ps-4">#</th>
                    <th>{t('common.employee')}</th>
                    <th className="text-center">{t('common.customers')}</th>
                    <th className="text-center" style={{ minWidth: 160 }}>{t('allocation.colTodaysTotal')}</th>
                    <th style={{ width: 140 }}>
                      <span style={{ color: '#ca8a04' }}><i className="bi bi-plus-circle me-1"></i>{t('allocation.colCowL')}</span>
                    </th>
                    <th style={{ width: 140 }}>
                      <span style={{ color: '#7c3aed' }}><i className="bi bi-plus-circle me-1"></i>{t('allocation.colBuffaloL')}</span>
                    </th>
                    <th style={{ width: 180 }}>{t('allocation.colNoteOptional')}</th>
                    <th className="text-center">{t('allocation.colDelivered')}</th>
                    <th className="text-center">{t('allocation.colPending')}</th>
                    <th style={{ minWidth: 140 }}>{t('allocation.colProgress')}</th>
                  </tr>
                </thead>
                <tbody>
                  {employees.map((emp, idx) => {
                    const allocated  = Number(emp.allocated_liters  || 0)
                    const delivered  = Number(emp.delivered_liters  || 0)
                    const pending    = Number(emp.pending_deliveries || 0)
                    const completion = allocated > 0
                      ? Math.min(100, Math.round((delivered / allocated) * 100))
                      : 0
                    const progressCls = completion === 100
                      ? 'bg-success'
                      : completion > 50 ? 'bg-primary'
                      : completion > 0  ? 'bg-warning'
                      : 'bg-secondary'

                    const entries = emp.allocation_entries ?? []

                    return (
                      <>
                        {/* ── Main employee row ── */}
                        <tr key={emp.employee_id}>
                          <td className="ps-4 text-muted small">{idx + 1}</td>

                          <td>
                            <div className="d-flex align-items-center gap-2">
                              <div
                                className="rounded-circle d-flex align-items-center justify-content-center text-white fw-bold flex-shrink-0"
                                style={{ width: 38, height: 38, background: '#ea580c', fontSize: 15 }}
                              >
                                {emp.employee_name?.charAt(0).toUpperCase()}
                              </div>
                              <div>
                                <div className="fw-semibold">{emp.employee_name}</div>
                                <div className="text-muted small">{emp.employee_code}</div>
                              </div>
                            </div>
                          </td>

                          <td className="text-center">
                            {emp.total_customers === 0 ? (
                              <span className="badge bg-warning text-dark border border-warning" title={t('allocation.noCustomersTooltip')}>
                                <i className="bi bi-exclamation-triangle-fill me-1"></i>0
                              </span>
                            ) : (
                              <span className="badge bg-light text-dark border">
                                {emp.total_customers}
                              </span>
                            )}
                          </td>

                          {/* Today's total (sum of all entries) */}
                          <td className="text-center">
                            {allocated > 0 ? (
                              <div>
                                <div>
                                  <span className="fw-bold fs-6" style={{ color: '#ca8a04' }}>{Number(emp.allocated_cow ?? 0).toFixed(1)}</span>
                                  <span className="text-muted small"> C</span>
                                  <span className="mx-1 text-muted">+</span>
                                  <span className="fw-bold fs-6" style={{ color: '#7c3aed' }}>{Number(emp.allocated_buffalo ?? 0).toFixed(1)}</span>
                                  <span className="text-muted small"> B</span>
                                </div>
                                <div className="text-primary fw-semibold" style={{ fontSize: 12 }}>{allocated.toFixed(1)} L total</div>
                                {entries.length > 1 && (
                                  <div className="text-muted" style={{ fontSize: 11 }}>{t('allocation.entriesCount', { count: entries.length })}</div>
                                )}
                              </div>
                            ) : (
                              <span className="text-muted">—</span>
                            )}
                          </td>

                          {/* Input: cow liters */}
                          <td>
                            <div className="input-group input-group-sm">
                              <span className="input-group-text" style={{ background: '#fef9c3', borderColor: '#ca8a04' }}>
                                <i className="bi bi-droplet-fill" style={{ color: '#ca8a04' }}></i>
                              </span>
                              <input
                                type="number" step="0.5" min="0"
                                className="form-control"
                                value={cow[emp.employee_id] || ''}
                                placeholder="0"
                                onChange={e => setCow(prev => ({ ...prev, [emp.employee_id]: e.target.value }))}
                              />
                            </div>
                          </td>

                          {/* Input: buffalo liters */}
                          <td>
                            <div className="input-group input-group-sm">
                              <span className="input-group-text" style={{ background: '#ede9fe', borderColor: '#7c3aed' }}>
                                <i className="bi bi-droplet-fill" style={{ color: '#7c3aed' }}></i>
                              </span>
                              <input
                                type="number" step="0.5" min="0"
                                className="form-control"
                                value={buffalo[emp.employee_id] || ''}
                                placeholder="0"
                                onChange={e => setBuffalo(prev => ({ ...prev, [emp.employee_id]: e.target.value }))}
                              />
                            </div>
                          </td>

                          {/* Note */}
                          <td>
                            <input
                              type="text"
                              className="form-control form-control-sm"
                              value={notes[emp.employee_id] || ''}
                              placeholder={t('allocation.notePlaceholder')}
                              onChange={e =>
                                setNotes(prev => ({ ...prev, [emp.employee_id]: e.target.value }))
                              }
                            />
                          </td>

                          {/* Delivered */}
                          <td className="text-center">
                            <span className={`fw-semibold ${delivered > 0 ? 'text-success' : 'text-muted'}`}>
                              {delivered.toFixed(1)} L
                            </span>
                          </td>

                          {/* Pending */}
                          <td className="text-center">
                            {pending > 0
                              ? <span className="badge bg-warning text-dark">{pending}</span>
                              : <span className="badge bg-success">{t('common.done')}</span>}
                          </td>

                          {/* Progress */}
                          <td>
                            <div className="d-flex align-items-center gap-2">
                              <div className="progress flex-grow-1" style={{ height: 8, borderRadius: 4 }}>
                                <div
                                  className={`progress-bar ${progressCls}`}
                                  style={{ width: `${completion}%`, borderRadius: 4 }}
                                ></div>
                              </div>
                              <span className="text-muted small fw-semibold" style={{ minWidth: 34 }}>
                                {completion}%
                              </span>
                            </div>
                          </td>
                        </tr>

                        {/* ── Today's entries (created on this date) with edit/delete ── */}
                        {entries.length > 0 && (
                          <tr key={`${emp.employee_id}-today`} className="table-light">
                            <td></td>
                            <td colSpan={8} className="py-2 px-3">
                              <div className="d-flex align-items-start gap-2 flex-wrap">
                                <small className="fw-semibold me-1 pt-1" style={{ color: '#ea580c' }}>
                                  <i className="bi bi-clock-history me-1"></i>{t('allocation.todaysEntries')}
                                </small>
                                {entries.map((entry) => (
                                  <EntryBadge
                                    key={entry.id}
                                    entry={entry}
                                    deleteLoading={deleteMutation.isPending}
                                    onDelete={(id) => deleteMutation.mutate(id)}
                                    onUpdate={(id, data) => updateMutation.mutateAsync({ id, data })}
                                  />
                                ))}
                                {entries.length > 1 && (
                                  <span className="badge bg-primary-subtle text-primary border border-primary-subtle ms-1 py-1 px-2">
                                    {t('allocation.totalTodaySuffix', { value: allocated.toFixed(1) })}
                                  </span>
                                )}
                              </div>
                            </td>
                          </tr>
                        )}

                      </>
                    )
                  })}
                </tbody>

                {/* Footer totals */}
                {employees.length > 1 && (
                  <tfoot className="table-light border-top">
                    <tr className="fw-semibold">
                      <td className="ps-4" colSpan={3}>{t('common.total')}</td>
                      <td className="text-center text-primary">{totalAllocated.toFixed(1)} L</td>
                      <td colSpan={2}></td>
                      <td className="text-center text-success">{totalDelivered.toFixed(1)} L</td>
                      <td className="text-center">
                        {totalPending > 0
                          ? <span className="badge bg-warning text-dark">{totalPending}</span>
                          : <span className="badge bg-success">{t('allocation.allDone')}</span>}
                      </td>
                      <td></td>
                    </tr>
                  </tfoot>
                )}
              </table>
            </div>

            {/* Mobile cards */}
            <div className="alloc-cards" style={{ display: 'none' }}>
              {employees.map((emp) => {
                const allocated  = Number(emp.allocated_liters  || 0)
                const delivered  = Number(emp.delivered_liters  || 0)
                const pending    = Number(emp.pending_deliveries || 0)
                const completion = allocated > 0
                  ? Math.min(100, Math.round((delivered / allocated) * 100))
                  : 0
                const progressCls = completion === 100
                  ? 'bg-success'
                  : completion > 50 ? 'bg-primary'
                  : completion > 0  ? 'bg-warning'
                  : 'bg-secondary'
                const entries = emp.allocation_entries ?? []

                return (
                  <div key={emp.employee_id} className="border-bottom p-3">
                    <div className="d-flex align-items-center gap-2 mb-2">
                      <div className="rounded-circle d-flex align-items-center justify-content-center text-white fw-bold flex-shrink-0"
                        style={{ width: 38, height: 38, background: '#ea580c', fontSize: 15 }}>
                        {emp.employee_name?.charAt(0).toUpperCase()}
                      </div>
                      <div className="flex-grow-1">
                        <div className="fw-semibold">{emp.employee_name}</div>
                        <div className="text-muted small">
                          {emp.employee_code} ·{' '}
                          {emp.total_customers === 0
                            ? <span className="text-warning fw-semibold"><i className="bi bi-exclamation-triangle-fill me-1"></i>{t('allocation.noCustomersAssigned')}</span>
                            : t('allocation.customersCount', { count: emp.total_customers })}
                        </div>
                      </div>
                      {pending > 0
                        ? <span className="badge bg-warning text-dark">{t('allocation.pendingCount', { count: pending })}</span>
                        : <span className="badge bg-success">{t('common.done')}</span>}
                    </div>

                    {allocated > 0 && (
                      <div className="mb-2 small">
                        <span className="fw-bold" style={{ color: '#ca8a04' }}>{Number(emp.allocated_cow ?? 0).toFixed(1)} C</span>
                        <span className="mx-1 text-muted">+</span>
                        <span className="fw-bold" style={{ color: '#7c3aed' }}>{Number(emp.allocated_buffalo ?? 0).toFixed(1)} B</span>
                        <span className="mx-1 text-muted">=</span>
                        <span className="text-primary fw-semibold">{t('allocation.totalTodayLabel', { value: allocated.toFixed(1) })}</span>
                        {entries.length > 1 && (
                          <span className="text-muted ms-1">({t('allocation.entriesCount', { count: entries.length })})</span>
                        )}
                      </div>
                    )}

                    <div className="d-flex gap-2 mb-2">
                      <div className="input-group input-group-sm">
                        <span className="input-group-text" style={{ background: '#fef9c3', borderColor: '#ca8a04' }}>
                          <i className="bi bi-droplet-fill" style={{ color: '#ca8a04' }}></i>
                        </span>
                        <input type="number" step="0.5" min="0" className="form-control"
                          value={cow[emp.employee_id] || ''} placeholder={t('allocation.cowLPlaceholder')}
                          onChange={e => setCow(prev => ({ ...prev, [emp.employee_id]: e.target.value }))} />
                      </div>
                      <div className="input-group input-group-sm">
                        <span className="input-group-text" style={{ background: '#ede9fe', borderColor: '#7c3aed' }}>
                          <i className="bi bi-droplet-fill" style={{ color: '#7c3aed' }}></i>
                        </span>
                        <input type="number" step="0.5" min="0" className="form-control"
                          value={buffalo[emp.employee_id] || ''} placeholder={t('allocation.bufLPlaceholder')}
                          onChange={e => setBuffalo(prev => ({ ...prev, [emp.employee_id]: e.target.value }))} />
                      </div>
                    </div>

                    <input type="text" className="form-control form-control-sm mb-2"
                      value={notes[emp.employee_id] || ''} placeholder={t('allocation.colNoteOptional')}
                      onChange={e => setNotes(prev => ({ ...prev, [emp.employee_id]: e.target.value }))} />

                    <div className="d-flex align-items-center gap-2 mb-2">
                      <span className={`small fw-semibold ${delivered > 0 ? 'text-success' : 'text-muted'}`}>
                        {t('allocation.deliveredPrefix', { value: delivered.toFixed(1) })}
                      </span>
                      <div className="progress flex-grow-1" style={{ height: 8, borderRadius: 4 }}>
                        <div className={`progress-bar ${progressCls}`} style={{ width: `${completion}%`, borderRadius: 4 }}></div>
                      </div>
                      <span className="text-muted small fw-semibold">{completion}%</span>
                    </div>

                    {entries.length > 0 && (
                      <div className="d-flex align-items-start gap-2 flex-wrap">
                        <small className="fw-semibold me-1 pt-1" style={{ color: '#ea580c' }}>
                          <i className="bi bi-clock-history me-1"></i>{t('allocation.todaysEntries')}
                        </small>
                        {entries.map((entry) => (
                          <EntryBadge
                            key={entry.id}
                            entry={entry}
                            deleteLoading={deleteMutation.isPending}
                            onDelete={(id) => deleteMutation.mutate(id)}
                            onUpdate={(id, data) => updateMutation.mutateAsync({ id, data })}
                          />
                        ))}
                      </div>
                    )}
                  </div>
                )
              })}

              {employees.length > 1 && (
                <div className="d-flex justify-content-between align-items-center p-3 fw-semibold">
                  <span>{t('common.total')}</span>
                  <span className="text-primary">{totalAllocated.toFixed(1)} L</span>
                  <span className="text-success">{t('allocation.deliveredSuffix', { value: totalDelivered.toFixed(1) })}</span>
                </div>
              )}
            </div>
            </>
          )}
        </div>
      </div>

      {/* ── Add Allocation button — below the table ── */}
      <div className="d-flex justify-content-end mt-3">
        <button
          className="btn btn-primary px-5 py-2"
          onClick={handleSave}
          disabled={saveMutation.isPending}
        >
          {saveMutation.isPending
            ? <><span className="spinner-border spinner-border-sm me-2" role="status"></span>{t('allocation.adding')}</>
            : <><i className="bi bi-plus-circle me-2"></i>{t('allocation.addAllocation')}</>}
        </button>
      </div>
      {showBulk && (
        <BulkAllocationModal
          onClose={() => setShowBulk(false)}
          onDone={() => queryClient.invalidateQueries({ queryKey: ['allocations'] })}
        />
      )}
    </>
  )
}
