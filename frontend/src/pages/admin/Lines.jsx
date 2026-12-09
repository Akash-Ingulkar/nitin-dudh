import { useState } from 'react'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { useTranslation } from 'react-i18next'
import { lineApi, employeeApi } from '../../services/api'
import { toast } from 'react-toastify'

/* ── Line Form Modal ────────────────────────────────────────── */
function LineFormModal({ line, employees, allLines, onClose, onSaved }) {
  const { t } = useTranslation()
  const isEdit = !!line
  const [form, setForm] = useState({
    name:        line?.name        ?? '',
    description: line?.description ?? '',
    employee_id: String(line?.employee_id ?? ''),
  })
  const [loading, setLoading] = useState(false)
  const [errors,  setErrors]  = useState({})
  const [confirm, setConfirm] = useState(false)   // show reassign confirmation

  const set = (k, v) => { setForm(p => ({ ...p, [k]: v })); setErrors(p => ({ ...p, [k]: '' })) }

  /* ── derived state for warnings ── */
  const originalEmpId   = String(line?.employee_id ?? '')
  const selectedEmpId   = form.employee_id
  const selectedEmp     = employees.find(e => String(e.id) === selectedEmpId)
  const originalEmp     = employees.find(e => String(e.id) === originalEmpId)

  // same employee selected again (no change)
  const isSameEmployee  = isEdit && selectedEmpId && selectedEmpId === originalEmpId

  // changing to a DIFFERENT employee on an already-assigned line
  const isReassign      = isEdit && selectedEmpId && originalEmpId && selectedEmpId !== originalEmpId

  // employee already has another line assigned (different line)
  const empOtherLine    = selectedEmpId
    ? allLines.find(l => String(l.employee_id) === selectedEmpId && l.id !== line?.id)
    : null

  const handleEmployeeChange = (val) => {
    set('employee_id', val)
    setConfirm(false)
  }

  const handleSubmit = async (e) => {
    e.preventDefault()

    // block if same employee
    if (isSameEmployee) return

    // require confirmation before reassigning
    if (isReassign && !confirm) {
      setConfirm(true)
      return
    }

    const errs = {}
    if (!form.name.trim()) errs.name = t('lines.lineNameRequired')
    if (Object.keys(errs).length) { setErrors(errs); return }

    setLoading(true)
    try {
      const payload = { ...form, employee_id: form.employee_id || null }
      if (isEdit) await lineApi.update(line.id, payload)
      else        await lineApi.create(payload)
      toast.success(isEdit ? t('lines.lineUpdated') : t('lines.lineCreated'))
      onSaved()
    } catch (err) {
      if (err.response?.data?.errors) {
        const se = {}
        Object.entries(err.response.data.errors).forEach(([k, v]) => { se[k] = v[0] })
        setErrors(se)
      } else {
        toast.error(err.response?.data?.message || t('customers.toast.somethingWrong'))
      }
    } finally { setLoading(false) }
  }

  const accent = '#7c3aed'

  return (
    <div className="modal show d-block" style={{ background: 'rgba(0,0,0,0.5)', zIndex: 1055 }} tabIndex="-1">
      <div className="modal-dialog modal-dialog-centered" style={{ maxWidth: 500 }}>
        <div className="modal-content border-0 shadow-lg" style={{ borderRadius: 14 }}>

          <div className="modal-header border-0 text-white p-4"
            style={{ background: `linear-gradient(135deg, ${accent} 0%, #a855f7 100%)`, borderRadius: '14px 14px 0 0' }}>
            <div className="d-flex align-items-center gap-3">
              <div className="rounded-circle bg-white bg-opacity-25 d-flex align-items-center justify-content-center"
                style={{ width: 44, height: 44 }}>
                <i className={`bi ${isEdit ? 'bi-pencil-square' : 'bi-signpost-fill'} fs-5 text-white`}></i>
              </div>
              <div>
                <h5 className="modal-title mb-0 fw-bold">{isEdit ? t('lines.editLine') : t('lines.createDeliveryLine')}</h5>
                <small className="opacity-75">{isEdit ? line.name : t('lines.setUpNewRoute')}</small>
              </div>
            </div>
            <button className="btn-close btn-close-white ms-auto" onClick={onClose}></button>
          </div>

          <form onSubmit={handleSubmit}>
            <div className="modal-body p-4">

              {/* ── Reassign confirmation banner ── */}
              {confirm && isReassign && (
                <div className="alert border-0 mb-3 p-3" style={{ background: '#fff7ed', borderLeft: '4px solid #f97316 !important' }}>
                  <div className="d-flex gap-2 mb-2">
                    <i className="bi bi-exclamation-triangle-fill text-warning fs-5 flex-shrink-0 mt-1"></i>
                    <div>
                      <div className="fw-bold text-dark mb-1">{t('lines.confirmReassignment')}</div>
                      <div className="small text-muted mb-2">
                        {t('lines.confirmReassignBody', {
                          fromName: originalEmp?.user?.name,
                          lineName: line.name,
                          toName: selectedEmp?.user?.name,
                        })}
                      </div>
                      <div className="d-flex gap-2">
                        <button type="submit" className="btn btn-sm btn-warning px-3 fw-bold" disabled={loading}>
                          {loading
                            ? <><span className="spinner-border spinner-border-sm me-1"></span>{t('common.saving')}</>
                            : <><i className="bi bi-check2 me-1"></i>{t('lines.yesReassign')}</>}
                        </button>
                        <button type="button" className="btn btn-sm btn-outline-secondary px-3"
                          onClick={() => setConfirm(false)}>
                          {t('common.cancel')}
                        </button>
                      </div>
                    </div>
                  </div>
                </div>
              )}

              {/* Name */}
              <div className="mb-3">
                <label className="form-label fw-semibold small mb-1">
                  {t('lines.lineNameLabel')} <span className="text-danger">*</span>
                </label>
                <div className="input-group">
                  <span className="input-group-text bg-light"><i className="bi bi-signpost text-primary"></i></span>
                  <input type="text" className={`form-control ${errors.name ? 'is-invalid' : ''}`}
                    value={form.name} onChange={e => set('name', e.target.value)}
                    placeholder={t('lines.lineNamePlaceholder')} autoComplete="off" />
                  {errors.name && <div className="invalid-feedback">{errors.name}</div>}
                </div>
              </div>

              {/* Description */}
              <div className="mb-3">
                <label className="form-label fw-semibold small mb-1">{t('lines.description')}</label>
                <div className="input-group">
                  <span className="input-group-text bg-light"><i className="bi bi-chat-text text-primary"></i></span>
                  <input type="text" className="form-control"
                    value={form.description} onChange={e => set('description', e.target.value)}
                    placeholder={t('lines.descriptionPlaceholder')} autoComplete="off" />
                </div>
              </div>

              {/* Assign Employee */}
              <div className="mb-1">
                <label className="form-label fw-semibold small mb-1">{t('lines.assignEmployee')}</label>
                <div className="input-group">
                  <span className="input-group-text bg-light"><i className="bi bi-person-badge text-primary"></i></span>
                  <select
                    className={`form-select ${isSameEmployee ? 'border-warning' : ''}`}
                    value={form.employee_id}
                    onChange={e => handleEmployeeChange(e.target.value)}
                  >
                    <option value="">{t('lines.unassignedOption')}</option>
                    {employees.map(emp => (
                      <option key={emp.id} value={String(emp.id)}>
                        {emp.user?.name} ({emp.employee_code})
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              {/* ── Inline status messages ── */}
              {isSameEmployee && (
                <div className="d-flex align-items-center gap-2 mt-2 p-2 rounded"
                  style={{ background: '#fefce8', border: '1px solid #fde68a' }}>
                  <i className="bi bi-exclamation-circle-fill text-warning"></i>
                  <span className="small text-warning-emphasis fw-semibold">
                    {t('lines.sameEmployeeNotice', { name: selectedEmp?.user?.name })}
                  </span>
                </div>
              )}

              {isReassign && !confirm && (
                <div className="d-flex align-items-start gap-2 mt-2 p-2 rounded"
                  style={{ background: '#fff7ed', border: '1px solid #fed7aa' }}>
                  <i className="bi bi-arrow-left-right text-warning mt-1 flex-shrink-0"></i>
                  <span className="small" style={{ color: '#92400e' }}>
                    {t('lines.reassignNotice', { fromName: originalEmp?.user?.name, toName: selectedEmp?.user?.name })}
                  </span>
                </div>
              )}

              {empOtherLine && !isSameEmployee && (
                <div className="d-flex align-items-start gap-2 mt-2 p-2 rounded"
                  style={{ background: '#fff7ed', border: '1px solid #fed7aa' }}>
                  <i className="bi bi-info-circle-fill text-primary mt-1 flex-shrink-0"></i>
                  <span className="small text-primary">
                    {t('lines.otherLineNotice', { name: selectedEmp?.user?.name, lineName: empOtherLine.name })}
                  </span>
                </div>
              )}

              {!selectedEmpId && (
                <div className="form-text text-muted small mt-1">
                  {t('lines.allCustomersAssignedHint')}
                </div>
              )}

            </div>

            {/* Footer — hide when confirm banner is visible (it has its own buttons) */}
            {!confirm && (
              <div className="modal-footer bg-light border-top px-4 py-3">
                <button type="button" className="btn btn-outline-secondary px-4" onClick={onClose}>{t('common.cancel')}</button>
                <button
                  type="submit"
                  className="btn px-5 text-white"
                  disabled={loading || isSameEmployee}
                  style={{ background: `linear-gradient(135deg, ${accent}, #a855f7)`, opacity: isSameEmployee ? 0.5 : 1 }}
                >
                  {loading
                    ? <><span className="spinner-border spinner-border-sm me-2"></span>{t('common.saving')}</>
                    : isReassign
                    ? <><i className="bi bi-arrow-left-right me-2"></i>{t('lines.reassignSave')}</>
                    : isEdit
                    ? <><i className="bi bi-check2-circle me-2"></i>{t('lines.updateLine')}</>
                    : <><i className="bi bi-plus-circle me-2"></i>{t('lines.createLine')}</>}
                </button>
              </div>
            )}
          </form>

        </div>
      </div>
    </div>
  )
}

/* ── Delete Confirm ─────────────────────────────────────────── */
function DeleteConfirm({ line, loading, onClose, onConfirm }) {
  const { t } = useTranslation()
  return (
    <div className="modal show d-block" style={{ background: 'rgba(0,0,0,0.5)', zIndex: 1055 }} tabIndex="-1">
      <div className="modal-dialog modal-dialog-centered" style={{ maxWidth: 420 }}>
        <div className="modal-content border-0 shadow-lg">
          <div className="modal-body text-center p-4">
            <div className="rounded-circle mx-auto d-flex align-items-center justify-content-center mb-3"
              style={{ width: 64, height: 64, background: '#fee2e2' }}>
              <i className="bi bi-trash3-fill text-danger fs-3"></i>
            </div>
            <h5 className="fw-bold mb-1">{t('lines.deleteTitle', { name: line?.name })}</h5>
            <p className="text-muted mb-0">
              {t('lines.deleteBody')}<br />
              <small className="text-danger">{t('lines.deleteWarning')}</small>
            </p>
          </div>
          <div className="modal-footer border-0 justify-content-center gap-3 pb-4">
            <button className="btn btn-outline-secondary px-4" onClick={onClose}>{t('common.cancel')}</button>
            <button className="btn btn-danger px-4" onClick={onConfirm} disabled={loading}>
              {loading ? <><span className="spinner-border spinner-border-sm me-2"></span>{t('customers.delete.deleting')}</> : t('customers.delete.yesDelete')}
            </button>
          </div>
        </div>
      </div>
    </div>
  )
}

/* ── Main Page ──────────────────────────────────────────────── */
export default function LinesPage() {
  const { t } = useTranslation()
  const [showAdd, setShowAdd]       = useState(false)
  const [editLine, setEditLine]     = useState(null)
  const [deleteLine, setDeleteLine] = useState(null)
  const [expanded, setExpanded]     = useState(null)
  const queryClient = useQueryClient()

  const { data: lines = [], isLoading } = useQuery({
    queryKey: ['admin-lines'],
    queryFn: () => lineApi.list().then(r => r.data),
  })

  const { data: empData } = useQuery({
    queryKey: ['employees-filter'],
    queryFn: () => employeeApi.list({ per_page: 100 }).then(r => r.data),
  })

  const employees = empData?.data ?? []
  const invalidate = () => queryClient.invalidateQueries(['admin-lines'])

  const deleteMutation = useMutation({
    mutationFn: (id) => lineApi.delete(id),
    onSuccess: () => { invalidate(); setDeleteLine(null); toast.success(t('lines.lineDeleted')) },
    onError: (err) => toast.error(err.response?.data?.message || t('customers.toast.deleteFailed')),
  })

  const totalCustomers = lines.reduce((s, l) => s + (l.customers_count ?? 0), 0)
  const assignedLines  = lines.filter(l => l.employee_id).length

  const lineColors = ['#7c3aed', '#9a3412', '#059669', '#d97706', '#dc2626', '#0d9488', '#db2777']
  const getColor = (idx) => lineColors[idx % lineColors.length]

  return (
    <>
      {/* ── Mobile responsive overrides ───────────────────── */}
      <style>{`
        @media (max-width: 767.98px) {
          .line-header-row { flex-wrap: wrap; }
          .line-actions { width: 100%; justify-content: flex-end; margin-top: 8px; }
          .lines-table-wrap { display: none; }
          .lines-cards { display: block !important; }
          .row.g-3 > [class*="col-"] { align-self: flex-start; }
          .line-stat-icon { width: 40px !important; height: 40px !important; }
          .line-stat-icon i { font-size: 1rem !important; }
          .line-stat-value { font-size: 20px !important; }
        }
        @media (min-width: 768px) {
          .lines-cards { display: none; }
        }
      `}</style>

      {/* ── Header ─────────────────────────────────────── */}
      <div className="d-flex align-items-center justify-content-between mb-4 flex-wrap gap-3">
        <div>
          <h4 className="mb-1 fw-bold">{t('nav.deliveryLines')}</h4>
          <nav aria-label="breadcrumb">
            <ol className="breadcrumb mb-0">
              <li className="breadcrumb-item"><a href="/admin/dashboard"><i className="bi bi-house-door"></i></a></li>
              <li className="breadcrumb-item active">{t('lines.breadcrumb')}</li>
            </ol>
          </nav>
        </div>
        <button className="btn text-white px-4"
          style={{ background: 'linear-gradient(135deg,#7c3aed,#a855f7)', borderRadius: 10 }}
          onClick={() => setShowAdd(true)}>
          <i className="bi bi-plus-circle-fill me-2"></i>{t('lines.createLine')}
        </button>
      </div>

      {/* ── Stat chips ─────────────────────────────────── */}
      <div className="row g-3 mb-4">
        {[
          { label: t('lines.totalLines'),     value: lines.length,   icon: 'bi-signpost-split-fill', color: '#7c3aed' },
          { label: t('lines.withEmployee'),   value: assignedLines,  icon: 'bi-person-check-fill',   color: '#059669' },
          { label: t('customers.totalCustomers'), value: totalCustomers, icon: 'bi-people-fill',      color: '#9a3412' },
        ].map(s => (
          <div key={s.label} className="col-6 col-md-4">
            <div className="card border-0 shadow-sm h-100">
              <div className="card-body d-flex align-items-center gap-3 py-3">
                <div className="line-stat-icon rounded-circle d-flex align-items-center justify-content-center text-white flex-shrink-0"
                  style={{ width: 46, height: 46, background: s.color }}>
                  <i className={`bi ${s.icon} fs-5`}></i>
                </div>
                <div>
                  <div className="line-stat-value fw-bold fs-4 lh-1">{s.value}</div>
                  <div className="text-muted small">{s.label}</div>
                </div>
              </div>
            </div>
          </div>
        ))}
      </div>

      {/* ── Lines list ─────────────────────────────────── */}
      {isLoading ? (
        <div className="text-center py-5">
          <div className="spinner-border" style={{ color: '#7c3aed' }}></div>
        </div>
      ) : lines.length === 0 ? (
        <div className="card border-0 shadow-sm text-center py-5">
          <div style={{ fontSize: 56, marginBottom: 12 }}>🛣️</div>
          <h5 className="fw-bold">{t('lines.noLinesYet')}</h5>
          <p className="text-muted">{t('lines.createFirstLineHint')}</p>
          <button className="btn text-white mx-auto px-4"
            style={{ background: 'linear-gradient(135deg,#7c3aed,#a855f7)', borderRadius: 10, width: 'fit-content' }}
            onClick={() => setShowAdd(true)}>
            <i className="bi bi-plus-circle me-2"></i>{t('lines.createFirstLine')}
          </button>
        </div>
      ) : (
        <div className="d-flex flex-column gap-3">
          {lines.map((line, idx) => {
            const color     = getColor(idx)
            const emp       = line.employee?.user
            const customers = line.customers ?? []
            const isOpen    = expanded === line.id

            return (
              <div key={line.id} className="card border-0 shadow-sm" style={{ borderRadius: 14, overflow: 'hidden' }}>

                {/* Line header */}
                <div className="card-body p-0">
                  <div className="d-flex align-items-center p-3 gap-3 line-header-row" style={{ borderLeft: `4px solid ${color}` }}>

                    {/* Icon */}
                    <div className="d-flex align-items-center justify-content-center rounded-3 text-white flex-shrink-0"
                      style={{ width: 46, height: 46, background: color }}>
                      <i className="bi bi-signpost-split-fill fs-5"></i>
                    </div>

                    {/* Info */}
                    <div style={{ flex: 1, minWidth: 0 }}>
                      <div className="fw-bold fs-6 mb-1">{line.name}</div>
                      <div className="d-flex align-items-center gap-2 flex-wrap">
                        {emp ? (
                          <span className="badge px-2 py-1" style={{ background: color + '18', color, border: `1px solid ${color}30`, fontSize: 12 }}>
                            <i className="bi bi-person-badge me-1"></i>{emp.name}
                          </span>
                        ) : (
                          <span className="badge bg-warning-subtle text-warning border border-warning-subtle px-2 py-1" style={{ fontSize: 11 }}>
                            <i className="bi bi-exclamation-circle me-1"></i>{t('lines.noEmployeeBadge')}
                          </span>
                        )}
                        <span className="badge bg-light text-muted border px-2 py-1" style={{ fontSize: 11 }}>
                          <i className="bi bi-people me-1"></i>{t('lines.customersCountBadge', { count: line.customers_count ?? 0 })}
                        </span>
                        {line.description && (
                          <span className="text-muted small">{line.description}</span>
                        )}
                      </div>
                    </div>

                    {/* Actions */}
                    <div className="d-flex align-items-center gap-2 flex-shrink-0 line-actions">
                      <button className="btn btn-sm btn-outline-secondary"
                        onClick={() => setExpanded(isOpen ? null : line.id)}
                        title={isOpen ? t('lines.collapse') : t('lines.viewCustomers')}>
                        <i className={`bi ${isOpen ? 'bi-chevron-up' : 'bi-chevron-down'}`}></i>
                      </button>
                      <button className="btn btn-sm btn-outline-warning" title={t('common.edit')}
                        onClick={() => setEditLine(line)}>
                        <i className="bi bi-pencil-square"></i>
                      </button>
                      <button className="btn btn-sm btn-outline-danger" title={t('common.delete')}
                        onClick={() => setDeleteLine(line)}>
                        <i className="bi bi-trash3"></i>
                      </button>
                    </div>
                  </div>

                  {/* Expanded customer list */}
                  {isOpen && (
                    <div style={{ borderTop: `1px solid ${color}20`, background: '#fafafa' }}>
                      {customers.length === 0 ? (
                        <div className="text-center py-4 text-muted small">
                          <i className="bi bi-inbox fs-4 d-block mb-1"></i>
                          {t('lines.noCustomersInLineHint')}
                        </div>
                      ) : (
                        <>
                          <div className="table-responsive lines-table-wrap">
                            <table className="table table-sm align-middle mb-0">
                              <thead style={{ background: color + '10' }}>
                                <tr>
                                  <th className="ps-4" style={{ width: 60, color }}>{t('lines.colNo')}</th>
                                  <th style={{ color }}>{t('customers.colCustomer')}</th>
                                  <th style={{ color }}>{t('common.phone')}</th>
                                  <th style={{ color }}>{t('customers.colDailyMilk')}</th>
                                  <th style={{ color }}>{t('common.status')}</th>
                                </tr>
                              </thead>
                              <tbody>
                                {customers.map(c => {
                                  const u = c.user ?? {}
                                  const isActive = c.account_status === 'active'
                                  return (
                                    <tr key={c.id}>
                                      <td className="ps-4">
                                        <span className="d-flex align-items-center justify-content-center rounded-circle text-white fw-bold"
                                          style={{ width: 28, height: 28, background: color, fontSize: 13 }}>
                                          {c.sequence_no}
                                        </span>
                                      </td>
                                      <td>
                                        <div className="fw-semibold small">{u.name}</div>
                                        <div className="text-muted" style={{ fontSize: 11 }}>{u.email}</div>
                                      </td>
                                      <td className="small">{u.phone ?? '—'}</td>
                                      <td>
                                        <span className="badge bg-info-subtle text-info border border-info-subtle px-2">
                                          <i className="bi bi-droplet me-1"></i>{c.daily_liters} L
                                        </span>
                                      </td>
                                      <td>
                                        <span className={`badge ${isActive ? 'bg-success' : 'bg-secondary'}`} style={{ fontSize: 11 }}>
                                          {isActive ? t('common.active') : t('common.inactive')}
                                        </span>
                                      </td>
                                    </tr>
                                  )
                                })}
                              </tbody>
                            </table>
                          </div>

                          {/* ── Mobile cards ─────────────────── */}
                          <div className="lines-cards" style={{ display: 'none' }}>
                            {customers.map(c => {
                              const u = c.user ?? {}
                              const isActive = c.account_status === 'active'
                              return (
                                <div key={c.id} className="d-flex align-items-center gap-2 p-3 border-bottom">
                                  <span className="d-flex align-items-center justify-content-center rounded-circle text-white fw-bold flex-shrink-0"
                                    style={{ width: 28, height: 28, background: color, fontSize: 13 }}>
                                    {c.sequence_no}
                                  </span>
                                  <div style={{ flex: 1, minWidth: 0 }}>
                                    <div className="fw-semibold small">{u.name}</div>
                                    <div className="text-muted" style={{ fontSize: 11 }}>{u.phone ?? '—'}</div>
                                  </div>
                                  <div className="d-flex flex-column align-items-end gap-1 flex-shrink-0">
                                    <span className="badge bg-info-subtle text-info border border-info-subtle px-2" style={{ fontSize: 11 }}>
                                      <i className="bi bi-droplet me-1"></i>{c.daily_liters} L
                                    </span>
                                    <span className={`badge ${isActive ? 'bg-success' : 'bg-secondary'}`} style={{ fontSize: 11 }}>
                                      {isActive ? t('common.active') : t('common.inactive')}
                                    </span>
                                  </div>
                                </div>
                              )
                            })}
                          </div>
                        </>
                      )}
                    </div>
                  )}
                </div>
              </div>
            )
          })}
        </div>
      )}

      {/* ── Modals ─────────────────────────────────────── */}
      {showAdd && (
        <LineFormModal employees={employees} allLines={lines}
          onClose={() => setShowAdd(false)}
          onSaved={() => { setShowAdd(false); invalidate() }} />
      )}
      {editLine && (
        <LineFormModal line={editLine} employees={employees} allLines={lines}
          onClose={() => setEditLine(null)}
          onSaved={() => { setEditLine(null); invalidate() }} />
      )}
      {deleteLine && (
        <DeleteConfirm line={deleteLine} loading={deleteMutation.isPending}
          onClose={() => setDeleteLine(null)}
          onConfirm={() => deleteMutation.mutate(deleteLine.id)} />
      )}
    </>
  )
}
