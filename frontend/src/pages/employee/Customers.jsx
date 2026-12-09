import { useState, useMemo, useEffect } from 'react'
import { useQuery, useQueryClient } from '@tanstack/react-query'
import { employeePortalApi } from '../../services/api'
import { toast } from 'react-toastify'
import { useTranslation } from 'react-i18next'
import LocationField from '../../components/common/LocationField'
import NavigateButton from '../../components/common/NavigateButton'

export default function EmployeeCustomers() {
  const { t } = useTranslation()
  const [search,     setSearch]     = useState('')
  const [openLine,   setOpenLine]   = useState(null)   // line_id of expanded section (null = all open)
  const [showAdd,    setShowAdd]    = useState(false)
  const [editCustomer, setEditCustomer] = useState(null)
  const queryClient = useQueryClient()

  const { data, isLoading } = useQuery({
    queryKey: ['employee-customers'],
    queryFn: () => employeePortalApi.customers().then(r => r.data),
    staleTime: 60_000,
  })

  const lines = data?.lines ?? []
  const total = data?.total ?? 0

  /* ── filter across all lines ── */
  const q = search.trim().toLowerCase()
  const filtered = useMemo(() => {
    if (!q) return lines
    return lines
      .map(line => ({
        ...line,
        customers: line.customers.filter(c =>
          c.name?.toLowerCase().includes(q) ||
          c.phone?.includes(q) ||
          c.address?.toLowerCase().includes(q)
        ),
      }))
      .filter(line => line.customers.length > 0)
  }, [lines, q])

  /* auto-open first line when not searching */
  const expandedLine = openLine ?? (lines[0]?.line_id ?? null)

  const toggle = (id) => setOpenLine(prev => prev === id ? null : id)

  if (isLoading) return (
    <div className="d-flex flex-column align-items-center justify-content-center" style={{ minHeight: '60vh', gap: 12 }}>
      <div className="spinner-border text-primary" style={{ width: 36, height: 36 }}></div>
      <div className="text-muted small">{t('employeePanel.customers.loadingCustomers')}</div>
    </div>
  )

  return (
    <div style={{ maxWidth: 600, margin: '0 auto' }}>

      {/* ── Header ──────────────────────────────── */}
      <div className="d-flex align-items-center justify-content-between mb-3">
        <div>
          <h5 className="fw-bold mb-0" style={{ color: '#1e3a5f' }}>{t('employeePanel.customers.myCustomers')}</h5>
          <div className="text-muted small">
            {t('employeePanel.customers.customerCount', { count: total })} {t('employeePanel.customers.lineCount', { count: lines.length })}
          </div>
        </div>
        <div className="rounded-circle d-flex align-items-center justify-content-center fw-bold text-white"
          style={{ width: 44, height: 44, background: 'linear-gradient(135deg,#9a3412,#f97316)', fontSize: 18 }}>
          {total}
        </div>
      </div>

      {/* ── Add Customer button ────────────────── */}
      <button
        className="btn w-100 fw-semibold mb-3 d-flex align-items-center justify-content-center gap-2"
        style={{ background: 'linear-gradient(135deg,#9a3412,#f97316)', color: '#fff', borderRadius: 12, padding: '12px 0', border: 'none' }}
        onClick={() => setShowAdd(true)}
      >
        <i className="bi bi-person-plus-fill"></i> {t('employeePanel.customers.addNewCustomer')}
      </button>

      {showAdd && (
        <CustomerFormModal
          onClose={() => setShowAdd(false)}
          onSaved={() => {
            setShowAdd(false)
            queryClient.invalidateQueries({ queryKey: ['employee-customers'] })
          }}
        />
      )}

      {editCustomer && (
        <CustomerFormModal
          customer={editCustomer}
          onClose={() => setEditCustomer(null)}
          onSaved={() => {
            setEditCustomer(null)
            queryClient.invalidateQueries({ queryKey: ['employee-customers'] })
          }}
        />
      )}

      {/* ── Search ──────────────────────────────── */}
      <div className="position-relative mb-3">
        <i className="bi bi-search position-absolute text-muted"
          style={{ left: 12, top: '50%', transform: 'translateY(-50%)', fontSize: 14 }}></i>
        <input
          className="form-control ps-5 rounded-pill"
          placeholder={t('employeePanel.customers.searchPlaceholder')}
          value={search}
          onChange={e => setSearch(e.target.value)}
          style={{ background: '#fff', border: '1.5px solid #e2e8f0', fontSize: 14 }}
        />
        {search && (
          <button className="btn btn-sm position-absolute p-0"
            style={{ right: 12, top: '50%', transform: 'translateY(-50%)', color: '#94a3b8', background: 'none', border: 'none' }}
            onClick={() => setSearch('')}>
            <i className="bi bi-x-circle-fill fs-6"></i>
          </button>
        )}
      </div>

      {/* ── Empty states ────────────────────────── */}
      {lines.length === 0 && (
        <div className="text-center py-5">
          <div style={{ fontSize: 48, marginBottom: 12 }}>👥</div>
          <div className="fw-semibold text-muted">{t('employeePanel.customers.noneAssignedYet')}</div>
          <div className="small text-muted mt-1">{t('employeePanel.customers.contactAdminAssign')}</div>
        </div>
      )}

      {lines.length > 0 && filtered.length === 0 && (
        <div className="text-center py-5">
          <div style={{ fontSize: 40, marginBottom: 10 }}>🔍</div>
          <div className="fw-semibold text-muted">{t('employeePanel.customers.noMatch', { search })}</div>
        </div>
      )}

      {/* ── Line sections ───────────────────────── */}
      {filtered.map((line, li) => {
        const isOpen = q ? true : (expandedLine === line.line_id || openLine === line.line_id)
        const totalLiters = line.customers.reduce((s, c) => s + (c.cow_liters + c.buffalo_liters), 0)

        return (
          <div key={line.line_id ?? li} className="mb-3"
            style={{ borderRadius: 14, overflow: 'hidden', boxShadow: '0 2px 12px rgba(0,0,0,0.07)' }}>

            {/* Line header — tappable */}
            <button
              className="d-flex align-items-center w-100 px-4 py-3 border-0 text-start"
              style={{ background: 'linear-gradient(135deg,#9a3412 0%,#f97316 100%)', cursor: 'pointer' }}
              onClick={() => !q && toggle(line.line_id)}
            >
              <div className="rounded-circle bg-white bg-opacity-25 d-flex align-items-center justify-content-center me-3 flex-shrink-0"
                style={{ width: 38, height: 38 }}>
                <i className="bi bi-signpost-fill text-white fs-6"></i>
              </div>
              <div className="flex-grow-1">
                <div className="fw-bold text-white" style={{ fontSize: 15 }}>{line.line_name}</div>
                <div className="text-white-50 small">
                  {t('employeePanel.customers.customerCount', { count: line.customers.length })} &nbsp;·&nbsp; {t('employeePanel.customers.litersPerDay', { n: totalLiters.toFixed(1) })}
                </div>
              </div>
              {!q && (
                <i className={`bi bi-chevron-${isOpen ? 'up' : 'down'} text-white-50 fs-6`}></i>
              )}
            </button>

            {/* Customer list */}
            {isOpen && (
              <div style={{ background: '#fff' }}>
                {line.customers.map((c, idx) => (
                  <CustomerCard key={c.id} customer={c} last={idx === line.customers.length - 1}
                    onEdit={() => setEditCustomer(c)} />
                ))}
              </div>
            )}
          </div>
        )
      })}

    </div>
  )
}

/* ── Individual customer card ──────────────────────────────── */
function CustomerCard({ customer: c, last, onEdit }) {
  const { t } = useTranslation()
  const statusColor = c.account_status === 'active' ? '#16a34a' : '#dc2626'
  const statusBg    = c.account_status === 'active' ? '#f0fdf4' : '#fef2f2'

  const hasCow     = c.cow_liters     > 0
  const hasBuffalo = c.buffalo_liters > 0

  return (
    <div style={{ borderBottom: last ? 'none' : '1px solid #f1f5f9', padding: '14px 16px' }}>
      <div className="d-flex align-items-start gap-3">

        {/* Avatar */}
        <div className="flex-shrink-0 rounded-circle d-flex align-items-center justify-content-center fw-bold text-white"
          style={{
            width: 42, height: 42, fontSize: 16,
            background: 'linear-gradient(135deg,#c2410c,#8b5cf6)',
          }}>
          {c.name?.charAt(0)?.toUpperCase() ?? '?'}
        </div>

        {/* Info */}
        <div className="flex-grow-1 min-w-0">
          <div className="d-flex align-items-center gap-2 flex-wrap mb-1">
            <span className="fw-bold text-dark" style={{ fontSize: 14.5 }}>{c.name}</span>
            {c.sequence_no && (
              <span className="badge rounded-pill" style={{ background: '#fff7ed', color: '#ea580c', fontSize: 10, fontWeight: 600 }}>
                #{c.sequence_no}
              </span>
            )}
            <span className="badge rounded-pill small" style={{ background: statusBg, color: statusColor, fontSize: 10, fontWeight: 600 }}>
              {c.account_status === 'inactive' ? t('employeePanel.customers.inactive') : t('employeePanel.customers.active')}
            </span>
          </div>

          {c.phone && (
            <a href={`tel:${c.phone}`}
              className="d-flex align-items-center gap-1 text-decoration-none mb-1"
              style={{ color: '#ea580c', fontSize: 13 }}>
              <i className="bi bi-telephone-fill" style={{ fontSize: 11 }}></i>
              {c.phone}
            </a>
          )}

          {c.address && (
            <div className="d-flex align-items-start gap-1 text-muted mb-2" style={{ fontSize: 12 }}>
              <i className="bi bi-geo-alt mt-1 flex-shrink-0" style={{ fontSize: 11 }}></i>
              <span>{c.address}</span>
            </div>
          )}
          {/* map location — opens Google Maps directions */}
          <div className="mb-2"><NavigateButton customer={c} compact /></div>

          {/* Milk breakdown */}
          <div className="d-flex flex-wrap gap-2">
            {hasCow && (
              <span className="d-flex align-items-center gap-1 rounded-pill px-2 py-1"
                style={{ background: '#fefce8', border: '1px solid #fde68a', fontSize: 12, color: '#92400e' }}>
                <span>🐄</span>
                <span className="fw-semibold">{c.cow_liters} L</span>
                <span className="opacity-75">{t('employeePanel.customers.cow')}</span>
              </span>
            )}
            {hasBuffalo && (
              <span className="d-flex align-items-center gap-1 rounded-pill px-2 py-1"
                style={{ background: '#f5f3ff', border: '1px solid #ddd6fe', fontSize: 12, color: '#5b21b6' }}>
                <span>🐃</span>
                <span className="fw-semibold">{c.buffalo_liters} L</span>
                <span className="opacity-75">{t('employeePanel.customers.buffalo')}</span>
              </span>
            )}
            {!hasCow && !hasBuffalo && c.daily_liters > 0 && (
              <span className="d-flex align-items-center gap-1 rounded-pill px-2 py-1"
                style={{ background: '#f0f9ff', border: '1px solid #bae6fd', fontSize: 12, color: '#0369a1' }}>
                <i className="bi bi-droplet-fill"></i>
                <span className="fw-semibold">{c.daily_liters} L</span>
                <span className="opacity-75">{t('employeePanel.customers.perDay')}</span>
              </span>
            )}
          </div>

          {c.notes && (
            <div className="mt-2 rounded px-2 py-1 small text-muted"
              style={{ background: '#f8fafc', border: '1px dashed #e2e8f0', fontSize: 11 }}>
              <i className="bi bi-sticky me-1"></i>{c.notes}
            </div>
          )}
        </div>

        {/* Edit button */}
        <button type="button" onClick={onEdit}
          title={t('employeePanel.customers.editCustomer')}
          className="flex-shrink-0 d-flex align-items-center justify-content-center"
          style={{ width: 32, height: 32, borderRadius: 8, border: '1.5px solid #ffedd5', background: '#fff7ed', color: '#ea580c', fontSize: 13 }}>
          <i className="bi bi-pencil-square"></i>
        </button>
      </div>
    </div>
  )
}

/* ── Add / Edit Customer modal ───────────────────────────────────────── */
function CustomerFormModal({ customer, onClose, onSaved }) {
  const { t } = useTranslation()
  const isEdit = !!customer
  const { data: lines, isLoading: linesLoading } = useQuery({
    queryKey: ['employee-lines'],
    queryFn: () => employeePortalApi.lines().then(r => r.data),
    staleTime: 60_000,
  })

  const [form, setForm] = useState({
    name: customer?.name ?? '',
    phone: customer?.phone ?? '',
    email: customer?.email ?? '',
    password: '',
    address: customer?.address ?? '',
    latitude: customer?.latitude ?? null,
    longitude: customer?.longitude ?? null,
    location_url: customer?.location_url ?? null,
    line_id: customer?.line_id ? String(customer.line_id) : '',
    sequence_no: customer?.sequence_no ? String(customer.sequence_no) : '',
    cow_liters: customer?.cow_liters ? String(customer.cow_liters) : '',
    buffalo_liters: customer?.buffalo_liters ? String(customer.buffalo_liters) : '',
    notes: customer?.notes ?? '',
  })
  const [submitted, setSubmitted] = useState(false)
  const [saving, setSaving] = useState(false)

  // auto-select the only line, if employee has exactly one and none is set yet
  const linesArr = lines ?? []
  useEffect(() => {
    if (linesArr.length === 1 && !form.line_id) {
      setForm(f => ({ ...f, line_id: String(linesArr[0].id) }))
    }
  }, [linesArr.length])

  const set = (key) => (e) => setForm(f => ({ ...f, [key]: e.target.value }))

  const errors = {
    name:           !form.name.trim() ? t('employeePanel.customers.errors.name') : '',
    phone:          !/^\d{10}$/.test(form.phone) ? t('employeePanel.customers.errors.phone') : '',
    password:       (isEdit ? form.password.length > 0 && form.password.length < 4 : form.password.length < 4)
                       ? t('employeePanel.customers.errors.password') : '',
    address:        !form.address.trim() ? t('employeePanel.customers.errors.address') : '',
    line_id:        !form.line_id ? t('employeePanel.customers.errors.lineId') : '',
    liters:         (Number(form.cow_liters || 0) + Number(form.buffalo_liters || 0)) <= 0
                       ? t('employeePanel.customers.errors.liters') : '',
  }
  const isValid = Object.values(errors).every(e => !e)

  const handleSubmit = async (e) => {
    e.preventDefault()
    setSubmitted(true)
    if (!isValid) return

    setSaving(true)
    try {
      const payload = {
        name: form.name.trim(),
        phone: form.phone.trim(),
        email: form.email.trim(),
        address: form.address.trim(),
        line_id: Number(form.line_id),
        sequence_no: form.sequence_no ? Number(form.sequence_no) : null,
        cow_liters: Number(form.cow_liters || 0),
        buffalo_liters: Number(form.buffalo_liters || 0),
        notes: form.notes.trim() || null,
        latitude: form.latitude,
        longitude: form.longitude,
        location_url: form.location_url,
      }
      if (isEdit) {
        if (form.password) payload.password = form.password
        await employeePortalApi.updateCustomer(customer.id, payload)
        toast.success(t('employeePanel.customers.toastUpdated'))
      } else {
        payload.password = form.password
        await employeePortalApi.createCustomer(payload)
        toast.success(t('employeePanel.customers.toastAdded'))
      }
      onSaved()
    } catch (err) {
      toast.error(err.response?.data?.message || t('employeePanel.customers.toastError'))
    } finally {
      setSaving(false)
    }
  }

  const fieldCls = (err) => `form-control ${submitted ? (err ? 'is-invalid' : 'is-valid') : ''}`

  return (
    <div className="modal show d-block" style={{ background: 'rgba(0,0,0,0.55)' }} tabIndex={-1}>
      <div className="modal-dialog modal-dialog-centered">
        <div className="modal-content" style={{ borderRadius: 16, overflow: 'hidden', border: 'none' }}>

          <div className="modal-header text-white border-0"
            style={{ background: 'linear-gradient(135deg,#9a3412 0%,#f97316 100%)' }}>
            <h6 className="modal-title fw-bold mb-0">
              <i className={`bi ${isEdit ? 'bi-pencil-square' : 'bi-person-plus-fill'} me-2`}></i>
              {isEdit ? t('employeePanel.customers.editCustomer') : t('employeePanel.customers.addNewCustomer')}
            </h6>
            <button type="button" className="btn-close btn-close-white" onClick={onClose} disabled={saving}></button>
          </div>

          <form onSubmit={handleSubmit}>
            <div className="modal-body" style={{ maxHeight: '70vh', overflowY: 'auto' }}>

              <div className="mb-2">
                <label className="form-label small fw-semibold">{t('employeePanel.customers.form.name')}</label>
                <input className={fieldCls(errors.name)} value={form.name} onChange={set('name')} placeholder={t('employeePanel.customers.form.namePlaceholder')} />
                {submitted && errors.name && <div className="invalid-feedback">{errors.name}</div>}
              </div>

              <div className="mb-2">
                <label className="form-label small fw-semibold">{t('employeePanel.customers.form.phone')}</label>
                <input className={fieldCls(errors.phone)} value={form.phone} onChange={set('phone')} placeholder={t('employeePanel.customers.form.phonePlaceholder')} maxLength={10} />
                {submitted && errors.phone && <div className="invalid-feedback">{errors.phone}</div>}
              </div>

              <div className="mb-2">
                <label className="form-label small fw-semibold">{t('employeePanel.customers.form.email')}</label>
                <input type="text" className={fieldCls(errors.email)} value={form.email} onChange={set('email')} placeholder={t('employeePanel.customers.form.emailPlaceholder')} />
                {submitted && errors.email && <div className="invalid-feedback">{errors.email}</div>}
              </div>

              <div className="mb-2">
                <label className="form-label small fw-semibold">
                  {isEdit ? t('employeePanel.customers.form.newPasswordOptional') : t('employeePanel.customers.form.password')}
                </label>
                <input type="password" className={fieldCls(errors.password)} value={form.password} onChange={set('password')} placeholder={t('employeePanel.customers.form.passwordPlaceholder')} />
                {submitted && errors.password && <div className="invalid-feedback">{errors.password}</div>}
                {isEdit && !errors.password && <div className="form-text">{t('employeePanel.customers.form.leaveBlankKeepCurrent')}</div>}
              </div>

              <div className="mb-2">
                <label className="form-label small fw-semibold">{t('employeePanel.customers.form.address')}</label>
                <textarea className={fieldCls(errors.address)} value={form.address} onChange={set('address')} rows={2} placeholder={t('employeePanel.customers.form.addressPlaceholder')} />
                {submitted && errors.address && <div className="invalid-feedback">{errors.address}</div>}
              </div>

              <div className="mb-3">
                <LocationField
                  id="employee-customer-location"
                  value={{ latitude: form.latitude, longitude: form.longitude, location_url: form.location_url }}
                  onChange={loc => setForm(f => ({ ...f, ...loc }))}
                />
              </div>

              {linesArr.length > 1 && (
                <div className="mb-2">
                  <label className="form-label small fw-semibold">{t('employeePanel.customers.form.deliveryLine')}</label>
                  <select className={fieldCls(errors.line_id)} value={form.line_id} onChange={set('line_id')} disabled={linesLoading}>
                    <option value="">{t('employeePanel.customers.form.selectLine')}</option>
                    {linesArr.map(l => <option key={l.id} value={l.id}>{l.name}</option>)}
                  </select>
                  {submitted && errors.line_id && <div className="invalid-feedback">{errors.line_id}</div>}
                </div>
              )}

              {linesArr.length === 1 && (
                <div className="mb-2">
                  <label className="form-label small fw-semibold">{t('employeePanel.customers.form.deliveryLine')}</label>
                  <div className="form-control bg-light text-muted">{linesArr[0].name}</div>
                </div>
              )}

              {!linesLoading && linesArr.length === 0 && (
                <div className="alert alert-warning small py-2 mb-2">
                  {t('employeePanel.customers.form.noLinesWarning')}
                </div>
              )}

              <div className="mb-2">
                <label className="form-label small fw-semibold">{t('employeePanel.customers.form.positionInLine')}</label>
                <input type="number" min={1} className="form-control" value={form.sequence_no} onChange={set('sequence_no')} placeholder={t('employeePanel.customers.form.positionPlaceholder')} />
              </div>

              <div className="row g-2 mb-2">
                <div className="col-6">
                  <label className="form-label small fw-semibold">{t('employeePanel.customers.form.cowMilk')}</label>
                  <div className="input-group input-group-sm">
                    <span className="input-group-text" style={{ background: '#fef9c3', color: '#ca8a04' }}>🐄</span>
                    <input type="number" min={0} step="0.5" className={fieldCls(errors.liters)} value={form.cow_liters} onChange={set('cow_liters')} placeholder="0" />
                  </div>
                </div>
                <div className="col-6">
                  <label className="form-label small fw-semibold">{t('employeePanel.customers.form.buffaloMilk')}</label>
                  <div className="input-group input-group-sm">
                    <span className="input-group-text" style={{ background: '#ede9fe', color: '#7c3aed' }}>🐃</span>
                    <input type="number" min={0} step="0.5" className={fieldCls(errors.liters)} value={form.buffalo_liters} onChange={set('buffalo_liters')} placeholder="0" />
                  </div>
                </div>
                {submitted && errors.liters && <div className="text-danger small mt-1">{errors.liters}</div>}
              </div>

              <div className="mb-1">
                <label className="form-label small fw-semibold">{t('employeePanel.customers.form.notes')}</label>
                <textarea className="form-control" value={form.notes} onChange={set('notes')} rows={2} placeholder={t('employeePanel.customers.form.notesPlaceholder')} />
              </div>

            </div>

            <div className="modal-footer border-0">
              <button type="button" className="btn btn-light" onClick={onClose} disabled={saving}>{t('employeePanel.deliveries.cancel')}</button>
              <button type="submit" className="btn text-white fw-semibold"
                style={{ background: 'linear-gradient(135deg,#9a3412,#f97316)' }} disabled={saving}>
                {saving
                  ? <span className="spinner-border spinner-border-sm"></span>
                  : (isEdit ? t('employeePanel.customers.form.updateCustomer') : t('employeePanel.customers.form.addCustomer'))}
              </button>
            </div>
          </form>

        </div>
      </div>
    </div>
  )
}
