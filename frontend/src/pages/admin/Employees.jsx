import { useState } from 'react'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { useNavigate } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import { employeeApi } from '../../services/api'
import { toast } from 'react-toastify'
import { format } from 'date-fns'

/* ─────────────────────────────────────────────────────────────
   FORM FIELD — defined OUTSIDE the modal so React never
   unmounts/remounts it on every keystroke (fixes focus loss)
───────────────────────────────────────────────────────────── */
function FormField({ id, label, type = 'text', icon, placeholder, required, hint, value, onChange, error, submitted, append }) {
  const cls = !submitted
    ? 'form-control'
    : `form-control ${error ? 'is-invalid' : 'is-valid'}`

  return (
    <div className="mb-3">
      <label htmlFor={id} className="form-label fw-semibold small mb-1">
        {label} {required && <span className="text-danger">*</span>}
      </label>
      <div className="input-group">
        {icon && (
          <span className="input-group-text bg-light">
            <i className={`bi ${icon} text-primary`}></i>
          </span>
        )}
        <input
          id={id}
          type={type}
          className={cls}
          value={value}
          onChange={e => onChange(id, e.target.value)}
          placeholder={placeholder}
          autoComplete="off"
        />
        {append}
        {submitted && error && (
          <div className="invalid-feedback">{error}</div>
        )}
      </div>
      {hint && <div className="form-text text-muted small">{hint}</div>}
    </div>
  )
}

/* ─────────────────────────────────────────────────────────────
   ADD / EDIT EMPLOYEE MODAL
───────────────────────────────────────────────────────────── */
function EmployeeFormModal({ employee, onClose, onSaved }) {
  const { t } = useTranslation()
  const isEdit = !!employee

  // joining_date from API comes as full ISO datetime "2026-05-29T00:00:00.000000Z"
  // <input type="date"> requires "yyyy-MM-dd" — slice the first 10 chars
  const toDateInput = (val) => (val ? String(val).slice(0, 10) : '')

  const [form, setForm] = useState({
    name:         employee?.user?.name         ?? '',
    email:        employee?.user?.email        ?? '',
    phone:        employee?.user?.phone        ?? '',
    password:     '',
    address:      employee?.address            ?? '',
    joining_date: toDateInput(employee?.joining_date),
    default_cow_liters:     employee?.default_cow_liters     ? String(employee.default_cow_liters)     : '',
    default_buffalo_liters: employee?.default_buffalo_liters ? String(employee.default_buffalo_liters) : '',
  })
  const [errors, setErrors]     = useState({})
  const [loading, setLoading]   = useState(false)
  const [submitted, setSubmitted] = useState(false)
  const [showPass, setShowPass] = useState(false)

  // Typing clears only the error message — no live validation classes shown
  const set = (k, v) => {
    setForm(p => ({ ...p, [k]: v }))
    if (submitted) setErrors(p => ({ ...p, [k]: '' }))
  }

  const validate = (f = form) => {
    const e = {}
    if (!f.name.trim())  e.name  = t('customers.errors.nameRequired')
    if (!f.phone.trim()) e.phone = t('customers.errors.phoneRequired')
    else if (!/^\d{10}$/.test(f.phone.replace(/\s/g, ''))) e.phone = t('customers.errors.phoneInvalid')
    if (!isEdit && !f.password.trim()) e.password = t('customers.errors.passwordRequired')
    if (f.password && f.password.length < 4) e.password = t('customers.errors.passwordMin')
    setErrors(e)
    return Object.keys(e).length === 0
  }

  const handleSubmit = async (e) => {
    e.preventDefault()
    setSubmitted(true)
    if (!validate()) return        // show errors, stop here
    setLoading(true)
    try {
      const payload = {
        ...form,
        default_cow_liters: Number(form.default_cow_liters || 0),
        default_buffalo_liters: Number(form.default_buffalo_liters || 0),
      }
      if (isEdit && !payload.password) delete payload.password
      if (isEdit) {
        await employeeApi.update(employee.id, payload)
        toast.success(t('employees.toast.employeeUpdated'))
      } else {
        await employeeApi.create(payload)
        toast.success(t('employees.toast.employeeAdded'))
      }
      onSaved()
    } catch (err) {
      // Map server-side errors (unique email/phone, etc.) back to fields
      if (err.response?.data?.errors) {
        const serverErr = {}
        Object.entries(err.response.data.errors).forEach(([k, v]) => {
          serverErr[k] = v[0]
        })
        setErrors(serverErr)
      } else {
        toast.error(err.response?.data?.message || t('customers.toast.somethingWrong'))
      }
    } finally { setLoading(false) }
  }

  // Shorthand so JSX stays concise — passes all shared state to FormField
  const F = (props) => (
    <FormField
      {...props}
      value={form[props.id]}
      onChange={set}
      error={errors[props.id]}
      submitted={submitted}
    />
  )

  return (
    <div className="modal show d-block" style={{ background: 'rgba(0,0,0,0.5)', zIndex: 1055 }} tabIndex="-1">
      <div className="modal-dialog modal-lg modal-dialog-centered"
        style={{ maxHeight: '95vh', display: 'flex', alignItems: 'center' }}>
        <div className="modal-content border-0 shadow-lg"
          style={{ maxHeight: '90vh', display: 'flex', flexDirection: 'column', overflow: 'hidden', borderRadius: 12 }}>

          {/* Gradient header */}
          <div className="modal-header border-0 text-white p-4"
            style={{ background: 'linear-gradient(135deg, #ea580c 0%, #0a58ca 100%)' }}>
            <div className="d-flex align-items-center gap-3">
              <div className="rounded-circle bg-white bg-opacity-25 d-flex align-items-center justify-content-center"
                style={{ width: 48, height: 48 }}>
                <i className={`bi ${isEdit ? 'bi-pencil-square' : 'bi-person-plus-fill'} fs-5 text-white`}></i>
              </div>
              <div>
                <h5 className="modal-title mb-0 fw-bold">{isEdit ? t('employees.modal.editTitle') : t('employees.modal.addTitle')}</h5>
                <small className="opacity-75">{isEdit ? t('employees.modal.editingEmployee', { name: employee.user?.name }) : t('employees.modal.fillDetails')}</small>
              </div>
            </div>
            <button type="button" className="btn-close btn-close-white ms-auto" onClick={onClose}></button>
          </div>

          <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', flex: 1, overflow: 'hidden' }}>
            <div className="modal-body p-4" style={{ overflowY: 'auto', flex: 1 }}>
              <div className="row g-4">

                {/* ── Personal Info ── */}
                <div className="col-12">
                  <div className="d-flex align-items-center gap-2 mb-3">
                    <div className="rounded d-flex align-items-center justify-content-center text-white"
                      style={{ width: 30, height: 30, background: '#ea580c', fontSize: 14 }}>
                      <i className="bi bi-person-fill"></i>
                    </div>
                    <h6 className="mb-0 fw-semibold text-primary">{t('customers.modal.personalInformation')}</h6>
                    <hr className="flex-grow-1 my-0 ms-2" />
                  </div>
                  <div className="row g-3">
                    <div className="col-md-6">
                      {F({ id:'name',  label:t('customers.modal.fullName'),    icon:'bi-person',    placeholder:t('customers.modal.enterFullName'),   required:true })}
                    </div>
                    <div className="col-md-6">
                      {F({ id:'phone', label:t('customers.modal.phoneNumber'), icon:'bi-telephone', placeholder:'e.g. 9876543210',  required:true })}
                    </div>
                  </div>
                </div>

                {/* ── Account Info ── */}
                <div className="col-12">
                  <div className="d-flex align-items-center gap-2 mb-3">
                    <div className="rounded d-flex align-items-center justify-content-center text-white"
                      style={{ width: 30, height: 30, background: '#198754', fontSize: 14 }}>
                      <i className="bi bi-shield-lock-fill"></i>
                    </div>
                    <h6 className="mb-0 fw-semibold text-success">{t('customers.modal.accountCredentials')}</h6>
                    <hr className="flex-grow-1 my-0 ms-2" />
                  </div>
                  <div className="row g-3">
                    <div className="col-md-6">
                      {F({ id:'email', label:t('customers.modal.emailOptional'), icon:'bi-envelope', placeholder:'employee@example.com', type:'text' })}
                    </div>
                    <div className="col-md-6">
                      {F({ id:'password', label:t('customers.modal.password'), icon:'bi-key',
                           placeholder: isEdit ? t('customers.modal.leaveBlankKeepCurrent') : t('customers.modal.minCharacters'),
                           type: showPass ? 'text' : 'password', required:!isEdit,
                           hint: isEdit ? t('employees.modal.passwordHint') : '',
                           append: (
                             <button type="button" className="input-group-text bg-light"
                               style={{ cursor:'pointer', border:'1px solid #ced4da', borderLeft:'none' }}
                               onClick={() => setShowPass(p => !p)}
                               tabIndex={-1}>
                               <i className={`bi ${showPass ? 'bi-eye-slash' : 'bi-eye'} text-muted`}></i>
                             </button>
                           )
                      })}
                    </div>
                  </div>
                </div>

                {/* ── Employment Info ── */}
                <div className="col-12">
                  <div className="d-flex align-items-center gap-2 mb-3">
                    <div className="rounded d-flex align-items-center justify-content-center text-white"
                      style={{ width: 30, height: 30, background: '#fd7e14', fontSize: 14 }}>
                      <i className="bi bi-briefcase-fill"></i>
                    </div>
                    <h6 className="mb-0 fw-semibold text-warning">{t('employees.modal.employmentDetails')}</h6>
                    <hr className="flex-grow-1 my-0 ms-2" />
                  </div>
                  <div className="row g-3">
                    <div className="col-md-6">
                      {F({ id:'joining_date', label:t('employees.modal.joiningDate'), icon:'bi-calendar3', type:'date' })}
                    </div>
                    <div className="col-md-6">
                      {F({ id:'address', label:t('common.address'), icon:'bi-geo-alt', placeholder:t('employees.modal.addressPlaceholder') })}
                    </div>
                  </div>
                </div>

                {/* ── Daily Milk Allocation ── */}
                <div className="col-12">
                  <div className="d-flex align-items-center gap-2 mb-3">
                    <div className="rounded d-flex align-items-center justify-content-center text-white"
                      style={{ width: 30, height: 30, background: '#0d9488', fontSize: 14 }}>
                      <i className="bi bi-droplet-fill"></i>
                    </div>
                    <h6 className="mb-0 fw-semibold" style={{ color: '#0d9488' }}>{t('employees.modal.dailyAllocation')}</h6>
                    <hr className="flex-grow-1 my-0 ms-2" />
                  </div>
                  <div className="form-text mb-2">{t('employees.modal.dailyAllocationHint')}</div>
                  <div className="row g-3">
                    <div className="col-md-6">
                      {F({ id:'default_cow_liters', label:t('employees.modal.defaultCowLiters'), icon:'bi-droplet', placeholder:'0', type:'number' })}
                    </div>
                    <div className="col-md-6">
                      {F({ id:'default_buffalo_liters', label:t('employees.modal.defaultBuffaloLiters'), icon:'bi-droplet', placeholder:'0', type:'number' })}
                    </div>
                  </div>
                </div>

              </div>
            </div>

            {/* Footer */}
            <div className="modal-footer bg-light border-top px-4 py-3">
              <button type="button" className="btn btn-outline-secondary px-4" onClick={onClose}>
                <i className="bi bi-x-circle me-2"></i>{t('common.cancel')}
              </button>
              <button type="submit" className="btn btn-primary px-5" disabled={loading}>
                {loading
                  ? <><span className="spinner-border spinner-border-sm me-2"></span>{t('common.saving')}</>
                  : isEdit
                  ? <><i className="bi bi-check2-circle me-2"></i>{t('employees.modal.updateEmployee')}</>
                  : <><i className="bi bi-person-plus me-2"></i>{t('employees.modal.createEmployee')}</>}
              </button>
            </div>
          </form>

        </div>
      </div>
    </div>
  )
}

/* ─────────────────────────────────────────────────────────────
   VIEW EMPLOYEE MODAL  (with lines & customers)
───────────────────────────────────────────────────────────── */
const LINE_COLORS = ['#7c3aed','#9a3412','#059669','#d97706','#dc2626','#0d9488','#db2777']

function ViewEmployeeModal({ employee, onClose, onEdit }) {
  const { t } = useTranslation()
  const u        = employee?.user ?? {}
  const isActive = u.status === 'active'
  const initials = u.name?.charAt(0)?.toUpperCase() ?? '?'

  const [expandedLine, setExpandedLine] = useState(null)

  // Fetch full details (lines + customers) when modal opens
  const { data: detail, isLoading: detailLoading } = useQuery({
    queryKey: ['employee-detail', employee?.id],
    queryFn: () => employeeApi.get(employee.id).then(r => r.data),
    enabled: !!employee?.id,
  })

  const lines = detail?.delivery_lines ?? []
  const stats = detail?.stats ?? {}

  return (
    <div className="modal show d-block" style={{ background: 'rgba(0,0,0,0.5)', zIndex: 1055 }} tabIndex="-1">
      <div className="modal-dialog modal-lg modal-dialog-centered" style={{ maxHeight: '95vh', display: 'flex', alignItems: 'center' }}>
        <div className="modal-content border-0 shadow-lg overflow-hidden"
          style={{ maxHeight: '92vh', display: 'flex', flexDirection: 'column', borderRadius: 14 }}>

          {/* Profile header */}
          <div className="text-center text-white p-4 pb-5 flex-shrink-0"
            style={{ background: 'linear-gradient(135deg, #ea580c 0%, #6610f2 100%)' }}>
            <button className="btn-close btn-close-white position-absolute top-0 end-0 m-3" onClick={onClose}></button>
            <div className="rounded-circle mx-auto d-flex align-items-center justify-content-center fw-bold mb-3"
              style={{ width: 80, height: 80, background: 'rgba(255,255,255,0.25)', fontSize: 32, border: '3px solid rgba(255,255,255,0.5)' }}>
              {initials}
            </div>
            <h5 className="fw-bold mb-1">{u.name}</h5>
            <span className="badge bg-white text-primary px-3 py-1">{employee?.employee_code}</span>
          </div>

          {/* Status badge floating */}
          <div className="text-center flex-shrink-0" style={{ marginTop: -16 }}>
            <span className={`badge ${isActive ? 'bg-success' : 'bg-danger'} px-3 py-2 rounded-pill shadow-sm`}>
              <i className={`bi ${isActive ? 'bi-check-circle-fill' : 'bi-x-circle-fill'} me-1`}></i>
              {isActive ? t('common.active').toUpperCase() : t('common.inactive').toUpperCase()}
            </span>
          </div>

          {/* Scrollable body */}
          <div className="modal-body px-4 pt-3 pb-2" style={{ overflowY: 'auto', flex: 1 }}>

            {/* ── Basic info rows ── */}
            {[
              { icon: 'bi-envelope-fill',  color: '#ea580c', label: t('common.email'),        value: u.email },
              { icon: 'bi-telephone-fill', color: '#198754', label: t('common.phone'),        value: u.phone },
              { icon: 'bi-geo-alt-fill',   color: '#fd7e14', label: t('common.address'),      value: employee?.address || '—' },
              { icon: 'bi-calendar-event', color: '#6610f2', label: t('employees.modal.joiningDate'), value: employee?.joining_date ? format(new Date(employee.joining_date), 'dd MMM yyyy') : '—' },
              { icon: 'bi-droplet-fill',   color: '#0d9488', label: t('employees.modal.dailyAllocation'),
                value: (Number(employee?.default_cow_liters) > 0 || Number(employee?.default_buffalo_liters) > 0)
                  ? `🐄 ${Number(employee?.default_cow_liters ?? 0)}L · 🐃 ${Number(employee?.default_buffalo_liters ?? 0)}L`
                  : '—' },
            ].map(row => (
              <div key={row.label} className="d-flex align-items-center gap-3 py-2 border-bottom">
                <div className="rounded d-flex align-items-center justify-content-center text-white flex-shrink-0"
                  style={{ width: 36, height: 36, background: row.color }}>
                  <i className={`bi ${row.icon} small`}></i>
                </div>
                <div>
                  <div className="text-muted" style={{ fontSize: 11 }}>{row.label}</div>
                  <div className="fw-semibold small">{row.value}</div>
                </div>
              </div>
            ))}

            {/* ── Stats row ── */}
            {!detailLoading && (
              <div className="row g-2 my-3">
                {[
                  { label: t('employees.view.lines'),  value: stats.total_lines      ?? 0, color: '#7c3aed', icon: 'bi-signpost-split-fill' },
                  { label: t('common.customers'),      value: stats.total_customers  ?? 0, color: '#9a3412', icon: 'bi-people-fill' },
                  { label: t('employees.view.thisMonth'), value: stats.this_month_deliveries ?? 0, color: '#059669', icon: 'bi-check2-all' },
                ].map(s => (
                  <div key={s.label} className="col-4">
                    <div className="rounded-3 p-2 text-center" style={{ background: s.color + '12', border: `1px solid ${s.color}25` }}>
                      <div className="fw-bold fs-5" style={{ color: s.color }}>{s.value}</div>
                      <div className="text-muted" style={{ fontSize: 11 }}>{s.label}</div>
                    </div>
                  </div>
                ))}
              </div>
            )}

            {/* ── Lines & Customers ── */}
            <div className="d-flex align-items-center gap-2 mb-3">
              <div className="rounded d-flex align-items-center justify-content-center text-white"
                style={{ width: 28, height: 28, background: '#7c3aed', fontSize: 13 }}>
                <i className="bi bi-signpost-split-fill"></i>
              </div>
              <h6 className="mb-0 fw-semibold" style={{ color: '#7c3aed' }}>{t('employees.view.assignedLinesCustomers')}</h6>
              <hr className="flex-grow-1 my-0 ms-2" />
            </div>

            {detailLoading ? (
              <div className="text-center py-3">
                <div className="spinner-border spinner-border-sm" style={{ color: '#7c3aed' }}></div>
                <span className="ms-2 text-muted small">{t('employees.view.loadingLines')}</span>
              </div>
            ) : lines.length === 0 ? (
              <div className="text-center py-3 text-muted small">
                <i className="bi bi-signpost fs-4 d-block mb-1"></i>
                {t('employees.view.noLinesAssigned')}
              </div>
            ) : (
              <div className="d-flex flex-column gap-2 mb-3">
                {lines.map((line, idx) => {
                  const color     = LINE_COLORS[idx % LINE_COLORS.length]
                  const customers = line.customers ?? []
                  const isOpen    = expandedLine === line.id

                  return (
                    <div key={line.id} className="border rounded-3 overflow-hidden" style={{ borderColor: color + '40' }}>

                      {/* Line header row */}
                      <div
                        className="d-flex align-items-center gap-2 px-3 py-2"
                        style={{ background: color + '10', borderLeft: `3px solid ${color}`, cursor: 'pointer' }}
                        onClick={() => setExpandedLine(isOpen ? null : line.id)}
                      >
                        <i className="bi bi-signpost-split" style={{ color, fontSize: 15 }}></i>
                        <span className="fw-semibold small" style={{ color, flex: 1 }}>{line.name}</span>
                        {line.description && (
                          <span className="text-muted" style={{ fontSize: 11 }}>{line.description}</span>
                        )}
                        <span className="badge ms-auto" style={{ background: color + '20', color, border: `1px solid ${color}30`, fontSize: 11 }}>
                          {t('employees.view.customerCount', { count: customers.length })}
                        </span>
                        <i className={`bi ${isOpen ? 'bi-chevron-up' : 'bi-chevron-down'} text-muted`} style={{ fontSize: 12 }}></i>
                      </div>

                      {/* Customer list (expanded) */}
                      {isOpen && (
                        customers.length === 0 ? (
                          <div className="px-3 py-2 text-muted small">{t('employees.view.noCustomersInLine')}</div>
                        ) : (
                          <div>
                            {customers.map(c => {
                              const cu = c.user ?? {}
                              return (
                                <div key={c.id} className="d-flex align-items-center gap-3 px-3 py-2 border-top"
                                  style={{ background: '#fff' }}>
                                  {/* Sequence number badge */}
                                  <div className="d-flex align-items-center justify-content-center rounded-circle text-white fw-bold flex-shrink-0"
                                    style={{ width: 26, height: 26, background: color, fontSize: 12 }}>
                                    {c.sequence_no}
                                  </div>
                                  {/* Name + address */}
                                  <div style={{ flex: 1, minWidth: 0 }}>
                                    <div className="fw-semibold small text-truncate">{cu.name}</div>
                                    <div className="text-muted" style={{ fontSize: 11 }}>
                                      <i className="bi bi-telephone me-1"></i>{cu.phone ?? '—'}
                                      {c.address && <><span className="mx-1">·</span><i className="bi bi-geo-alt me-1"></i>{c.address}</>}
                                    </div>
                                  </div>
                                  {/* Daily liters */}
                                  <span className="badge bg-info-subtle text-info border border-info-subtle flex-shrink-0" style={{ fontSize: 11 }}>
                                    <i className="bi bi-droplet me-1"></i>{c.daily_liters} L
                                  </span>
                                  {/* Status dot */}
                                  <span className={`badge flex-shrink-0 ${c.account_status === 'active' ? 'bg-success' : 'bg-secondary'}`}
                                    style={{ fontSize: 10, width: 52 }}>
                                    {c.account_status === 'active' ? t('common.active') : t('common.inactive')}
                                  </span>
                                </div>
                              )
                            })}
                          </div>
                        )
                      )}
                    </div>
                  )
                })}
              </div>
            )}

          </div>

          <div className="modal-footer bg-light border-top px-4 py-3 gap-2 flex-shrink-0">
            <button className="btn btn-outline-secondary flex-grow-1" onClick={onClose}>{t('common.close')}</button>
            <button className="btn btn-primary flex-grow-1" onClick={() => { onClose(); onEdit(employee) }}>
              <i className="bi bi-pencil-square me-2"></i>{t('employees.editEmployee')}
            </button>
          </div>

        </div>
      </div>
    </div>
  )
}

/* ─────────────────────────────────────────────────────────────
   MAIN PAGE
───────────────────────────────────────────────────────────── */
export default function EmployeesPage() {
  const { t } = useTranslation()
  const [showAdd, setShowAdd]           = useState(false)
  const [editEmp, setEditEmp]           = useState(null)
  const [viewEmp, setViewEmp]           = useState(null)
  const [search, setSearch]             = useState('')
  const [statusFilter, setStatusFilter] = useState('')
  const queryClient = useQueryClient()

  const { data, isLoading } = useQuery({
    queryKey: ['employees', search, statusFilter],
    queryFn: () => employeeApi.list({ search, status: statusFilter, per_page: 20 }).then(r => r.data),
  })

  const invalidate = () => queryClient.invalidateQueries(['employees'])

  const toggleMutation = useMutation({
    mutationFn: (id) => employeeApi.toggleStatus(id),
    onSuccess: (res) => {
      invalidate()
      const statusLabel = res.data?.status === 'active' ? t('common.active') : t('common.inactive')
      toast.success(t('employees.statusUpdatedTo', { status: statusLabel }))
    },
    onError: () => toast.error(t('employees.statusUpdateFailed')),
  })

  const employees = data?.data ?? []
  const total     = data?.total ?? 0
  const active    = employees.filter(e => e.user?.status === 'active').length
  const inactive  = employees.filter(e => e.user?.status === 'inactive').length

  return (
    <>
      {/* ── Mobile responsive overrides ───────────────────── */}
      <style>{`
        @media (max-width: 767.98px) {
          .emp-header .btn { width: 100%; }
          .row.g-3 > [class*="col-"] { align-self: flex-start; }
          .emp-stat-icon { width: 40px !important; height: 40px !important; }
          .emp-stat-icon i { font-size: 1rem !important; }
          .emp-stat-value { font-size: 20px !important; }
          .emp-toolbar { flex-direction: column; align-items: stretch !important; }
          .emp-toolbar > * { max-width: 100% !important; width: 100%; }
          .emp-table-wrap { display: none; }
          .emp-cards { display: block !important; }
        }
        @media (min-width: 768px) {
          .emp-cards { display: none; }
        }
      `}</style>

      {/* ── Page Header ─────────────────────────── */}
      <div className="d-flex align-items-center justify-content-between mb-4 flex-wrap gap-3 emp-header">
        <div>
          <h4 className="mb-1 fw-bold">{t('nav.employees')}</h4>
          <nav aria-label="breadcrumb">
            <ol className="breadcrumb mb-0">
              <li className="breadcrumb-item"><a href="/admin/dashboard"><i className="bi bi-house-door"></i></a></li>
              <li className="breadcrumb-item active">{t('nav.employees')}</li>
            </ol>
          </nav>
        </div>
        <button className="btn btn-primary px-4" onClick={() => setShowAdd(true)}>
          <i className="bi bi-person-plus-fill me-2"></i>{t('employees.addEmployee')}
        </button>
      </div>

      {/* ── Stat Cards ──────────────────────────── */}
      <div className="row g-3 mb-4">
        {[
          { label: t('employees.totalEmployees'), value: total,    icon: 'bi-people-fill',      color: '#ea580c' },
          { label: t('common.active'),            value: active,   icon: 'bi-person-check-fill', color: '#198754' },
          { label: t('common.inactive'),          value: inactive, icon: 'bi-person-dash-fill',  color: '#dc3545' },
        ].map(s => (
          <div key={s.label} className="col-6 col-md-4">
            <div className="card border-0 shadow-sm h-100">
              <div className="card-body d-flex align-items-center gap-3 py-3">
                <div className="emp-stat-icon rounded-circle d-flex align-items-center justify-content-center text-white flex-shrink-0"
                  style={{ width: 48, height: 48, background: s.color }}>
                  <i className={`bi ${s.icon} fs-5`}></i>
                </div>
                <div>
                  <div className="emp-stat-value fw-bold fs-4 lh-1">{s.value}</div>
                  <div className="text-muted small">{s.label}</div>
                </div>
              </div>
            </div>
          </div>
        ))}
      </div>

      {/* ── Table Card ──────────────────────────── */}
      <div className="card border-0 shadow-sm">
        {/* Toolbar */}
        <div className="card-header bg-white d-flex align-items-center gap-3 py-3 flex-wrap emp-toolbar">
          <h6 className="mb-0 fw-semibold me-auto">
            <i className="bi bi-person-badge me-2 text-primary"></i>{t('employees.employeeList')}
          </h6>
          {/* Search */}
          <div className="input-group" style={{ maxWidth: 240 }}>
            <span className="input-group-text bg-light"><i className="bi bi-search text-muted"></i></span>
            <input
              type="text"
              className="form-control form-control-sm"
              placeholder={t('employees.searchPlaceholder')}
              value={search}
              onChange={e => setSearch(e.target.value)}
            />
          </div>
          {/* Status filter */}
          <select
            className="form-select form-select-sm"
            style={{ maxWidth: 140 }}
            value={statusFilter}
            onChange={e => setStatusFilter(e.target.value)}
          >
            <option value="">{t('common.allStatuses')}</option>
            <option value="active">{t('common.active')}</option>
            <option value="inactive">{t('common.inactive')}</option>
          </select>
        </div>

        <div className="card-body p-0">
          {isLoading ? (
            <div className="text-center py-5">
              <div className="spinner-border text-primary" role="status"></div>
              <p className="mt-2 text-muted small">{t('employees.loadingEmployees')}</p>
            </div>
          ) : employees.length === 0 ? (
            <div className="text-center py-5">
              <i className="bi bi-people fs-1 text-muted d-block mb-2"></i>
              <p className="text-muted">{t('employees.noEmployeesFound')}</p>
            </div>
          ) : (
            <>
            <div className="table-responsive emp-table-wrap">
              <table className="table table-hover align-middle mb-0">
                <thead className="table-light">
                  <tr>
                    <th className="ps-4">#</th>
                    <th>{t('common.employee')}</th>
                    <th>{t('common.phone')}</th>
                    <th>{t('employees.colJoiningDate')}</th>
                    <th className="text-center">{t('common.status')}</th>
                    <th className="text-center" style={{ width: 200 }}>{t('common.actions')}</th>
                  </tr>
                </thead>
                <tbody>
                  {employees.map((emp, idx) => {
                    const u       = emp.user ?? {}
                    const isActive = u.status === 'active'
                    const initials = u.name?.charAt(0)?.toUpperCase() ?? '?'

                    return (
                      <tr key={emp.id}>
                        <td className="ps-4 text-muted small">{idx + 1}</td>

                        {/* Employee */}
                        <td>
                          <div className="d-flex align-items-center gap-2">
                            <div
                              className="rounded-circle d-flex align-items-center justify-content-center text-white fw-bold flex-shrink-0"
                              style={{ width: 40, height: 40, background: isActive ? '#ea580c' : '#adb5bd', fontSize: 16 }}
                            >
                              {initials}
                            </div>
                            <div>
                              <div className="fw-semibold">{u.name}</div>
                              <div className="text-muted small">{u.email}</div>
                              <code className="text-muted" style={{ fontSize: 11 }}>{emp.employee_code}</code>
                            </div>
                          </div>
                        </td>

                        {/* Phone */}
                        <td>
                          <span className="small"><i className="bi bi-telephone me-1 text-muted"></i>{u.phone ?? '—'}</span>
                        </td>

                        {/* Joining Date */}
                        <td className="small text-muted">
                          {emp.joining_date ? format(new Date(emp.joining_date), 'dd MMM yyyy') : '—'}
                        </td>

                        {/* Status toggle */}
                        <td className="text-center">
                          <div className="form-check form-switch d-flex justify-content-center align-items-center gap-2 mb-0">
                            <input
                              className="form-check-input"
                              type="checkbox"
                              role="switch"
                              checked={isActive}
                              onChange={() => toggleMutation.mutate(emp.id)}
                              disabled={toggleMutation.isPending}
                              style={{ width: 40, height: 22, cursor: 'pointer' }}
                            />
                            <span className={`badge ${isActive ? 'bg-success' : 'bg-secondary'}`}>
                              {isActive ? t('common.active') : t('common.inactive')}
                            </span>
                          </div>
                        </td>

                        {/* Actions */}
                        <td className="text-center">
                          <div className="d-flex justify-content-center gap-1">
                            {/* View */}
                            <button
                              className="btn btn-sm btn-outline-primary"
                              title={t('employees.viewDetails')}
                              onClick={() => setViewEmp(emp)}
                            >
                              <i className="bi bi-eye"></i>
                            </button>
                            {/* Edit */}
                            <button
                              className="btn btn-sm btn-outline-warning"
                              title={t('employees.editEmployee')}
                              onClick={() => setEditEmp(emp)}
                            >
                              <i className="bi bi-pencil-square"></i>
                            </button>
                          </div>
                        </td>
                      </tr>
                    )
                  })}
                </tbody>
              </table>
            </div>

            {/* ── Mobile cards ───────────────────────────── */}
            <div className="emp-cards" style={{ display: 'none' }}>
              {employees.map((emp, idx) => {
                const u        = emp.user ?? {}
                const isActive = u.status === 'active'
                const initials = u.name?.charAt(0)?.toUpperCase() ?? '?'

                return (
                  <div key={emp.id} className="border-bottom p-3">
                    <div className="d-flex align-items-center gap-2 mb-2">
                      <div
                        className="rounded-circle d-flex align-items-center justify-content-center text-white fw-bold flex-shrink-0"
                        style={{ width: 40, height: 40, background: isActive ? '#ea580c' : '#adb5bd', fontSize: 16 }}
                      >
                        {initials}
                      </div>
                      <div style={{ flex: 1, minWidth: 0 }}>
                        <div className="fw-semibold text-truncate">{u.name}</div>
                        <div className="text-muted small text-truncate">{u.email}</div>
                        <code className="text-muted" style={{ fontSize: 11 }}>{emp.employee_code}</code>
                      </div>
                      <span className={`badge flex-shrink-0 ${isActive ? 'bg-success' : 'bg-secondary'}`}>
                        {isActive ? t('common.active') : t('common.inactive')}
                      </span>
                    </div>

                    <div className="d-flex flex-wrap gap-3 small text-muted mb-2">
                      <span><i className="bi bi-telephone me-1"></i>{u.phone ?? '—'}</span>
                      <span><i className="bi bi-calendar3 me-1"></i>{emp.joining_date ? format(new Date(emp.joining_date), 'dd MMM yyyy') : '—'}</span>
                    </div>

                    <div className="d-flex align-items-center gap-2">
                      <div className="form-check form-switch d-flex align-items-center gap-2 mb-0">
                        <input
                          className="form-check-input"
                          type="checkbox"
                          role="switch"
                          checked={isActive}
                          onChange={() => toggleMutation.mutate(emp.id)}
                          disabled={toggleMutation.isPending}
                          style={{ width: 40, height: 22, cursor: 'pointer' }}
                        />
                        <span className="text-muted small">{t('employees.toggleStatus')}</span>
                      </div>
                      <div className="d-flex gap-1 ms-auto">
                        <button className="btn btn-sm btn-outline-primary" title={t('employees.viewDetails')} onClick={() => setViewEmp(emp)}>
                          <i className="bi bi-eye"></i>
                        </button>
                        <button className="btn btn-sm btn-outline-warning" title={t('employees.editEmployee')} onClick={() => setEditEmp(emp)}>
                          <i className="bi bi-pencil-square"></i>
                        </button>
                      </div>
                    </div>
                  </div>
                )
              })}
            </div>
            </>
          )}
        </div>

        {/* Pagination footer */}
        {total > 0 && (
          <div className="card-footer bg-white text-muted small py-2 px-4">
            {t('employees.showingCount', { shown: employees.length, total })}
          </div>
        )}
      </div>

      {/* ── Modals ──────────────────────────────── */}
      {showAdd && (
        <EmployeeFormModal
          onClose={() => setShowAdd(false)}
          onSaved={() => { setShowAdd(false); invalidate() }}
        />
      )}

      {editEmp && (
        <EmployeeFormModal
          employee={editEmp}
          onClose={() => setEditEmp(null)}
          onSaved={() => { setEditEmp(null); invalidate() }}
        />
      )}

      {viewEmp && (
        <ViewEmployeeModal
          employee={viewEmp}
          onClose={() => setViewEmp(null)}
          onEdit={(emp) => setEditEmp(emp)}
        />
      )}

    </>
  )
}
