import { useState, useRef } from 'react'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { useTranslation } from 'react-i18next'
import { customerApi, lineApi } from '../../services/api'
import { toast } from 'react-toastify'
import { format } from 'date-fns'
import LocationField from '../../components/common/LocationField'
import NavigateButton from '../../components/common/NavigateButton'

/* ─────────────────────────────────────────────────────────────
   REUSABLE FORM FIELD  — defined OUTSIDE modals to prevent
   React from unmounting inputs on every keystroke
───────────────────────────────────────────────────────────── */
function CustField({ id, label, type = 'text', icon, placeholder, required, hint,
                     value, onChange, error, submitted, children, append }) {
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
        {children ?? (
          <input
            id={id}
            type={type}
            className={cls}
            value={value}
            onChange={e => onChange(id, e.target.value)}
            placeholder={placeholder}
            autoComplete="off"
          />
        )}
        {append}
        {submitted && error && <div className="invalid-feedback">{error}</div>}
      </div>
      {hint && <div className="form-text text-muted small">{hint}</div>}
    </div>
  )
}

/* ─────────────────────────────────────────────────────────────
   ADD / EDIT CUSTOMER MODAL
───────────────────────────────────────────────────────────── */
function CustomerFormModal({ customer, lines, onClose, onSaved }) {
  const { t } = useTranslation()
  const isEdit = !!customer
  const [form, setForm] = useState({
    name:           customer?.user?.name      ?? '',
    phone:          customer?.user?.phone     ?? '',
    email:          customer?.user?.email     ?? '',
    password:       '',
    address:        customer?.address         ?? '',
    line_id:        customer?.line_id         ?? '',
    sequence_no:    customer?.sequence_no     ?? '',
    cow_liters:     customer?.cow_liters      ?? '0',
    buffalo_liters: customer?.buffalo_liters  ?? '0',
    notes:          customer?.notes           ?? '',
    latitude:       customer?.latitude        ?? null,
    longitude:      customer?.longitude       ?? null,
    location_url:   customer?.location_url    ?? null,
  })

  // Find the currently selected line object for showing its employee
  const selectedLine = lines.find(l => String(l.id) === String(form.line_id))
  const [errors, setErrors]       = useState({})
  const [loading, setLoading]     = useState(false)
  const [submitted, setSubmitted] = useState(false)
  const [showPass, setShowPass]   = useState(false)

  const set = (k, v) => {
    setForm(p => ({ ...p, [k]: v }))
    if (submitted) setErrors(p => ({ ...p, [k]: '' }))
  }

  const validate = () => {
    const e = {}
    if (!form.name.trim())  e.name  = t('customers.errors.nameRequired')
    if (!form.phone.trim()) e.phone = t('customers.errors.phoneRequired')
    else if (!/^\d{10}$/.test(form.phone.replace(/\s/g, ''))) e.phone = t('customers.errors.phoneInvalid')
    // Password required only on add; on edit it's optional but must be ≥4 if filled
    if (!isEdit) {
      if (!form.password.trim()) e.password = t('customers.errors.passwordRequired')
      else if (form.password.length < 4) e.password = t('customers.errors.passwordMin')
    } else if (form.password.trim() && form.password.length < 4) {
      e.password = t('customers.errors.passwordMin')
    }
    if (!form.address.trim()) e.address = t('customers.errors.addressRequired')
    if ((Number(form.cow_liters) + Number(form.buffalo_liters)) <= 0)
      e.cow_liters = t('customers.errors.milkQuantityRequired')
    setErrors(e)
    return Object.keys(e).length === 0
  }

  const handleSubmit = async (e) => {
    e.preventDefault()
    setSubmitted(true)
    if (!validate()) return
    setLoading(true)
    try {
      const payload = {
        ...form,
        line_id:        form.line_id        || null,
        sequence_no:    form.sequence_no    ? Number(form.sequence_no)    : null,
        cow_liters:     Number(form.cow_liters)     || 0,
        buffalo_liters: Number(form.buffalo_liters) || 0,
      }
      if (isEdit && !payload.password.trim()) {
        delete payload.password
      }
      if (isEdit) {
        await customerApi.update(customer.id, payload)
        toast.success(t('customers.toast.customerUpdated'))
      } else {
        await customerApi.create(payload)
        toast.success(t('customers.toast.customerAdded'))
      }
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

  // Plain function call — avoids the nested-component focus bug
  const F = (props) => CustField({ ...props, value: form[props.id], onChange: set, error: errors[props.id], submitted })

  return (
    <div className="modal show d-block" style={{ background: 'rgba(0,0,0,0.55)', zIndex: 1055 }} tabIndex="-1">
      <div className="modal-dialog modal-lg modal-dialog-centered"
        style={{ maxHeight: '95vh', display: 'flex', alignItems: 'center' }}>
        <div className="modal-content border-0 shadow-lg"
          style={{ maxHeight: '90vh', display: 'flex', flexDirection: 'column', overflow: 'hidden', borderRadius: 12 }}>

          {/* Gradient header */}
          <div className="modal-header border-0 text-white p-4"
            style={{ background: 'linear-gradient(135deg, #198754 0%, #0f5132 100%)' }}>
            <div className="d-flex align-items-center gap-3">
              <div className="rounded-circle bg-white bg-opacity-25 d-flex align-items-center justify-content-center"
                style={{ width: 48, height: 48 }}>
                <i className={`bi ${isEdit ? 'bi-pencil-square' : 'bi-person-plus-fill'} fs-5 text-white`}></i>
              </div>
              <div>
                <h5 className="modal-title mb-0 fw-bold">{isEdit ? t('customers.modal.editCustomerTitle') : t('customers.modal.addCustomerTitle')}</h5>
                <small className="opacity-75">{isEdit ? t('customers.modal.editingCustomer', { name: customer.user?.name }) : t('customers.modal.fillDetails')}</small>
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
                      style={{ width: 30, height: 30, background: '#198754', fontSize: 14 }}>
                      <i className="bi bi-person-fill"></i>
                    </div>
                    <h6 className="mb-0 fw-semibold text-success">{t('customers.modal.personalInformation')}</h6>
                    <hr className="flex-grow-1 my-0 ms-2" />
                  </div>
                  <div className="row g-3">
                    <div className="col-md-6">
                      {F({ id:'name',  label:t('customers.modal.fullName'),    icon:'bi-person',    placeholder:t('customers.modal.enterFullName'),   required:true })}
                    </div>
                    <div className="col-md-6">
                      {F({ id:'phone', label:t('customers.modal.phoneNumber'), icon:'bi-telephone', placeholder:'e.g. 9876543210',   required:true })}
                    </div>
                  </div>
                </div>

                {/* ── Account Credentials (shown in both add & edit) ── */}
                <div className="col-12">
                  <div className="d-flex align-items-center gap-2 mb-3">
                    <div className="rounded d-flex align-items-center justify-content-center text-white"
                      style={{ width: 30, height: 30, background: '#ea580c', fontSize: 14 }}>
                      <i className="bi bi-shield-lock-fill"></i>
                    </div>
                    <h6 className="mb-0 fw-semibold text-primary">Account Credentials</h6>
                    <hr className="flex-grow-1 my-0 ms-2" />
                  </div>
                  <div className="row g-3">
                    <div className="col-md-6">
                      {F({ id:'email', label:t('customers.modal.emailOptional'), icon:'bi-envelope', placeholder:'customer@example.com', type:'text' })}
                    </div>
                    <div className="col-md-6">
                      {F({
                        id:'password',
                        label: isEdit ? t('customers.modal.newPasswordOptional') : t('customers.modal.password'),
                        icon:'bi-key',
                        placeholder: isEdit ? t('customers.modal.leaveBlankKeepCurrent') : t('customers.modal.minCharacters'),
                        required: !isEdit,
                        type: showPass ? 'text' : 'password',
                        hint: isEdit ? t('customers.modal.passwordHint') : '',
                        append: (
                          <button type="button" className="input-group-text bg-light"
                            style={{ cursor:'pointer', border:'1px solid #ced4da', borderLeft:'none' }}
                            onClick={() => setShowPass(p => !p)}
                            tabIndex={-1}>
                            <i className={`bi ${showPass ? 'bi-eye-slash' : 'bi-eye'} text-muted`}></i>
                          </button>
                        ),
                      })}
                    </div>
                  </div>
                </div>

                {/* ── Line Assignment ── */}
                <div className="col-12">
                  <div className="d-flex align-items-center gap-2 mb-3">
                    <div className="rounded d-flex align-items-center justify-content-center text-white"
                      style={{ width: 30, height: 30, background: '#7c3aed', fontSize: 14 }}>
                      <i className="bi bi-signpost-split-fill"></i>
                    </div>
                    <h6 className="mb-0 fw-semibold" style={{ color: '#7c3aed' }}>{t('customers.modal.lineAssignment')}</h6>
                    <hr className="flex-grow-1 my-0 ms-2" />
                  </div>
                  <div className="row g-3">

                    {/* Line dropdown */}
                    <div className="col-md-6">
                      <CustField id="line_id" label={t('customers.modal.deliveryLine')} icon="bi-signpost-split"
                        value={form.line_id} onChange={set} error={errors.line_id} submitted={submitted}>
                        <select
                          id="line_id"
                          className="form-select"
                          value={form.line_id}
                          onChange={e => { set('line_id', e.target.value); set('sequence_no', '') }}
                        >
                          <option value="">{t('customers.modal.noLineOption')}</option>
                          {lines.map(l => (
                            <option key={l.id} value={l.id}>{l.name}</option>
                          ))}
                        </select>
                      </CustField>
                      {/* Show line's employee as read-only info */}
                      {selectedLine && (
                        <div className="mt-n2 mb-2">
                          {selectedLine.employee?.user ? (
                            <span className="badge px-2 py-1" style={{ background: '#7c3aed18', color: '#7c3aed', border: '1px solid #7c3aed30', fontSize: 12 }}>
                              <i className="bi bi-person-badge me-1"></i>
                              {t('customers.modal.employeeLabel', { name: selectedLine.employee.user.name })}
                            </span>
                          ) : (
                            <span className="badge bg-warning-subtle text-warning border border-warning-subtle px-2 py-1" style={{ fontSize: 11 }}>
                              <i className="bi bi-exclamation-circle me-1"></i>{t('customers.modal.lineNoEmployee')}
                            </span>
                          )}
                        </div>
                      )}
                    </div>

                    {/* Sequence position */}
                    <div className="col-md-6">
                      <div className="mb-3">
                        <label className="form-label fw-semibold small mb-1">
                          {t('customers.modal.positionInLine')}
                        </label>
                        <div className="input-group">
                          <span className="input-group-text bg-light"><i className="bi bi-sort-numeric-down text-primary"></i></span>
                          <input
                            type="number" min="1" step="1"
                            className="form-control"
                            value={form.sequence_no}
                            onChange={e => set('sequence_no', e.target.value)}
                            placeholder={form.line_id ? t('customers.modal.leaveBlankLastInLine') : t('customers.modal.selectLineFirst')}
                            disabled={!form.line_id}
                          />
                        </div>
                        {form.line_id && (
                          <div className="form-text text-muted small">
                            {t('customers.modal.positionHint')}
                          </div>
                        )}
                      </div>
                    </div>

                    {/* Milk subscription — cow + buffalo */}
                    <div className="col-12">
                      <label className="form-label fw-semibold small mb-1">
                        {t('customers.modal.dailyMilkSubscription')} <span className="text-danger">*</span>
                        {(Number(form.cow_liters) + Number(form.buffalo_liters)) > 0 && (
                          <span className="ms-2 badge bg-primary-subtle text-primary border border-primary-subtle">
                            {t('customers.modal.totalPerDay', { value: (Number(form.cow_liters) + Number(form.buffalo_liters)).toFixed(1) })}
                          </span>
                        )}
                      </label>
                      {errors.cow_liters && submitted && (
                        <div className="text-danger small mb-1">{errors.cow_liters}</div>
                      )}
                      <div className="row g-2">
                        <div className="col-6">
                          <div className="input-group input-group-sm">
                            <span className="input-group-text" style={{ background: '#fef9c3', borderColor: '#ca8a04' }}>
                              <i className="bi bi-droplet-fill" style={{ color: '#ca8a04' }}></i>
                            </span>
                            <input
                              type="number" step="0.5" min="0"
                              className="form-control"
                              value={form.cow_liters}
                              onChange={e => set('cow_liters', e.target.value)}
                              placeholder="0"
                            />
                            <span className="input-group-text" style={{ fontSize: 11, background: '#fef9c3', color: '#92400e', fontWeight: 600 }}>
                              {t('customers.modal.cowUnit')}
                            </span>
                          </div>
                        </div>
                        <div className="col-6">
                          <div className="input-group input-group-sm">
                            <span className="input-group-text" style={{ background: '#ede9fe', borderColor: '#7c3aed' }}>
                              <i className="bi bi-droplet-fill" style={{ color: '#7c3aed' }}></i>
                            </span>
                            <input
                              type="number" step="0.5" min="0"
                              className="form-control"
                              value={form.buffalo_liters}
                              onChange={e => set('buffalo_liters', e.target.value)}
                              placeholder="0"
                            />
                            <span className="input-group-text" style={{ fontSize: 11, background: '#ede9fe', color: '#5b21b6', fontWeight: 600 }}>
                              {t('customers.modal.bufUnit')}
                            </span>
                          </div>
                        </div>
                      </div>
                    </div>
                  </div>
                </div>

                {/* ── Additional Info ── */}
                <div className="col-12">
                  <div className="d-flex align-items-center gap-2 mb-3">
                    <div className="rounded d-flex align-items-center justify-content-center text-white"
                      style={{ width: 30, height: 30, background: '#6610f2', fontSize: 14 }}>
                      <i className="bi bi-info-circle-fill"></i>
                    </div>
                    <h6 className="mb-0 fw-semibold" style={{ color:'#6610f2' }}>{t('customers.modal.additionalDetails')}</h6>
                    <hr className="flex-grow-1 my-0 ms-2" />
                  </div>
                  <div className="row g-3">
                    <div className="col-md-6">
                      {F({ id:'address', label:t('customers.modal.deliveryAddress'), icon:'bi-geo-alt', placeholder:t('customers.modal.addressPlaceholder'), required:true })}
                    </div>
                    <div className="col-md-6">
                      <div className="mb-3">
                        <label htmlFor="notes" className="form-label fw-semibold small mb-1">{t('customers.modal.notesOptional')}</label>
                        <div className="input-group">
                          <span className="input-group-text bg-light"><i className="bi bi-chat-text text-primary"></i></span>
                          <textarea
                            id="notes"
                            className="form-control"
                            rows={2}
                            value={form.notes}
                            onChange={e => set('notes', e.target.value)}
                            placeholder={t('customers.modal.notesPlaceholder')}
                          />
                        </div>
                      </div>
                    </div>
                    <div className="col-12">
                      <LocationField
                        id="admin-customer-location"
                        value={{ latitude: form.latitude, longitude: form.longitude, location_url: form.location_url }}
                        onChange={loc => setForm(p => ({ ...p, ...loc }))}
                      />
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
              <button type="submit" className="btn btn-success px-5" disabled={loading}>
                {loading
                  ? <><span className="spinner-border spinner-border-sm me-2"></span>{t('common.saving')}</>
                  : isEdit
                  ? <><i className="bi bi-check2-circle me-2"></i>{t('customers.modal.updateCustomer')}</>
                  : <><i className="bi bi-person-plus me-2"></i>{t('customers.addCustomer')}</>}
              </button>
            </div>
          </form>

        </div>
      </div>
    </div>
  )
}

/* ─────────────────────────────────────────────────────────────
   VIEW CUSTOMER MODAL
───────────────────────────────────────────────────────────── */
function ViewCustomerModal({ customer, onClose, onEdit }) {
  const { t } = useTranslation()
  const u        = customer?.user ?? {}
  const emp      = customer?.employee?.user
  const isActive = customer?.account_status === 'active'
  const initials = u.name?.charAt(0)?.toUpperCase() ?? '?'

  return (
    <div className="modal show d-block" style={{ background: 'rgba(0,0,0,0.5)', zIndex: 1055 }} tabIndex="-1">
      <div className="modal-dialog modal-dialog-centered" style={{ maxWidth: 480 }}>
        <div className="modal-content border-0 shadow-lg overflow-hidden">

          {/* Profile header */}
          <div className="text-center text-white p-4 pb-5"
            style={{ background: 'linear-gradient(135deg, #198754 0%, #6610f2 100%)' }}>
            <button className="btn-close btn-close-white position-absolute top-0 end-0 m-3" onClick={onClose}></button>
            <div className="rounded-circle mx-auto d-flex align-items-center justify-content-center fw-bold mb-3"
              style={{ width: 80, height: 80, background: 'rgba(255,255,255,0.25)', fontSize: 32,
                border: '3px solid rgba(255,255,255,0.5)' }}>
              {initials}
            </div>
            <h5 className="fw-bold mb-1">{u.name}</h5>
            <small className="opacity-75">{u.email}</small>
          </div>

          {/* Status badge */}
          <div className="text-center" style={{ marginTop: -16 }}>
            <span className={`badge ${isActive ? 'bg-success' : 'bg-danger'} px-3 py-2 rounded-pill shadow-sm`}>
              <i className={`bi ${isActive ? 'bi-check-circle-fill' : 'bi-x-circle-fill'} me-1`}></i>
              {isActive ? t('common.active').toUpperCase() : t('common.inactive').toUpperCase()}
            </span>
          </div>

          <div className="modal-body px-4 pt-3 pb-2">
            {[
              { icon: 'bi-telephone-fill',  color: '#198754', label: t('common.phone'),               value: u.phone ?? '—' },
              { icon: 'bi-geo-alt-fill',    color: '#ea580c', label: t('common.address'),             value: <span className="d-inline-flex flex-wrap align-items-center gap-2">{customer?.address ?? '—'}<NavigateButton customer={customer} compact /></span> },
              { icon: 'bi-person-badge',    color: '#fd7e14', label: t('customers.view.deliveryEmployee'), value: emp ? `${emp.name}` : t('customers.view.unassigned') },
              { icon: 'bi-droplet-fill',    color: '#ca8a04', label: t('customers.view.cowMilk'),      value: t('customers.perDayLiters', { value: customer?.cow_liters ?? 0 }) },
              { icon: 'bi-droplet-fill',    color: '#7c3aed', label: t('customers.view.buffaloMilk'),  value: t('customers.perDayLiters', { value: customer?.buffalo_liters ?? 0 }) },
              { icon: 'bi-chat-text-fill',  color: '#6c757d', label: t('common.notes'),            value: customer?.notes || '—' },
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
          </div>

          <div className="modal-footer bg-light border-top px-4 py-3 gap-2">
            <button className="btn btn-outline-secondary flex-grow-1" onClick={onClose}>{t('common.close')}</button>
            <a className="btn btn-outline-primary flex-grow-1" href={`/admin/month-deliveries?customer=${customer?.id}`}>
              <i className="bi bi-calendar2-week me-2"></i>{t('nav.monthDeliveries')}
            </a>
            <button className="btn btn-success flex-grow-1" onClick={() => { onClose(); onEdit(customer) }}>
              <i className="bi bi-pencil-square me-2"></i>{t('customers.editCustomer')}
            </button>
          </div>

        </div>
      </div>
    </div>
  )
}

/* ─────────────────────────────────────────────────────────────
   DELETE CONFIRM MODAL
───────────────────────────────────────────────────────────── */
function DeleteConfirmModal({ customer, onClose, onConfirm, loading }) {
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
            <h5 className="fw-bold mb-1">{t('customers.delete.title')}</h5>
            <p className="text-muted mb-0">
              {t('customers.delete.confirmText', { name: customer?.user?.name })}<br />
              <small className="text-danger">{t('customers.delete.warningText')}</small>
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

/* ─────────────────────────────────────────────────────────────
   BULK IMPORT MODAL
───────────────────────────────────────────────────────────── */
function BulkImportModal({ onClose, onImported }) {
  const { t } = useTranslation()
  const fileRef = useRef()
  const [file, setFile]               = useState(null)
  const [uploading, setUploading]     = useState(false)
  const [downloadingSample, setDownloadingSample] = useState(false)
  const [result, setResult]           = useState(null)

  const pickFile = (e) => {
    const f = e.target.files[0]
    if (f) { setFile(f); setResult(null) }
  }

  // Same auth-header + blob download pattern used for report exports
  const downloadFile = async (endpoint, defaultFilename) => {
    const token = localStorage.getItem('token')
    const res   = await fetch(`/api${endpoint}`, { headers: { Authorization: `Bearer ${token}` } })
    if (!res.ok) throw new Error('Download failed')
    const disposition = res.headers.get('Content-Disposition') ?? ''
    const match        = disposition.match(/filename="?([^";\n]+)"?/)
    const filename      = match ? match[1] : defaultFilename
    const blob    = await res.blob()
    const blobUrl = URL.createObjectURL(blob)
    const a       = document.createElement('a')
    a.href = blobUrl; a.download = filename; a.click()
    URL.revokeObjectURL(blobUrl)
  }

  const handleDownloadSample = async () => {
    setDownloadingSample(true)
    try {
      await downloadFile('/admin/customers/sample-csv', 'nitin-dugdhalay-customers-sample.csv')
    } catch {
      toast.error(t('customers.import.sampleFailed'))
    } finally { setDownloadingSample(false) }
  }

  const handleUpload = async () => {
    if (!file) return
    setUploading(true); setResult(null)
    try {
      const fd = new FormData()
      fd.append('file', file)
      const res = await customerApi.import(fd)
      setResult(res.data)
      if (res.data.created > 0) onImported()
    } catch (e) {
      toast.error(e.response?.data?.message || t('customers.import.uploadFailed'))
    } finally { setUploading(false) }
  }

  return (
    <div className="modal show d-block" style={{ background: 'rgba(0,0,0,0.5)', zIndex: 1055 }} tabIndex="-1">
      <div className="modal-dialog modal-lg modal-dialog-centered">
        <div className="modal-content border-0 shadow-lg" style={{ borderRadius: 12 }}>

          <div className="modal-header border-0 text-white p-4"
            style={{ background: 'linear-gradient(135deg, #ea580c 0%, #0a58ca 100%)' }}>
            <div className="d-flex align-items-center gap-3">
              <div className="rounded-circle bg-white bg-opacity-25 d-flex align-items-center justify-content-center"
                style={{ width: 48, height: 48 }}>
                <i className="bi bi-cloud-upload-fill fs-5 text-white"></i>
              </div>
              <div>
                <h5 className="modal-title mb-0 fw-bold">{t('customers.import.title')}</h5>
                <small className="opacity-75">{t('customers.import.subtitle')}</small>
              </div>
            </div>
            <button type="button" className="btn-close btn-close-white ms-auto" onClick={onClose}></button>
          </div>

          <div className="modal-body p-4">
            <div className="d-flex align-items-center justify-content-between bg-light rounded-3 p-3 mb-4 flex-wrap gap-2">
              <div>
                <div className="fw-semibold small">{t('customers.import.needTemplate')}</div>
                <div className="text-muted small">{t('customers.import.needTemplateHint')}</div>
              </div>
              <button className="btn btn-outline-primary btn-sm" onClick={handleDownloadSample} disabled={downloadingSample}>
                {downloadingSample
                  ? <span className="spinner-border spinner-border-sm me-1"></span>
                  : <i className="bi bi-filetype-csv me-1"></i>}
                {t('customers.import.downloadSample')}
              </button>
            </div>

            <label className="form-label fw-semibold small">{t('customers.import.chooseFile')}</label>
            <input ref={fileRef} type="file" accept=".csv,text/csv" className="form-control mb-2" onChange={pickFile} />
            <div className="form-text mb-3">{t('customers.import.fileHint')}</div>

            {result && (
              <div className={`alert ${result.failed > 0 ? 'alert-warning' : 'alert-success'} mb-0`}>
                <div className="fw-semibold mb-2">
                  {t('customers.import.resultSummary', { created: result.created, total: result.total_rows, failed: result.failed })}
                </div>
                {result.errors.length > 0 && (
                  <div style={{ maxHeight: 200, overflowY: 'auto' }}>
                    <table className="table table-sm table-borderless mb-0 bg-transparent">
                      <thead>
                        <tr><th style={{ width: 70 }}>{t('customers.import.row')}</th><th>{t('customers.import.error')}</th></tr>
                      </thead>
                      <tbody>
                        {result.errors.map((err, i) => (
                          <tr key={i}><td>{err.row}</td><td>{err.message}</td></tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </div>
            )}
          </div>

          <div className="modal-footer bg-light border-top px-4 py-3">
            <button className="btn btn-outline-secondary" onClick={onClose}>{t('common.close')}</button>
            <button className="btn btn-primary" disabled={!file || uploading} onClick={handleUpload}>
              {uploading
                ? <><span className="spinner-border spinner-border-sm me-2"></span>{t('customers.import.uploading')}</>
                : <><i className="bi bi-cloud-upload me-2"></i>{t('customers.import.upload')}</>}
            </button>
          </div>

        </div>
      </div>
    </div>
  )
}

/* ─────────────────────────────────────────────────────────────
   MAIN CUSTOMERS PAGE
───────────────────────────────────────────────────────────── */
export default function CustomersPage() {
  const { t } = useTranslation()
  const [showAdd, setShowAdd]       = useState(false)
  const [showImport, setShowImport] = useState(false)
  const [editCust, setEditCust]     = useState(null)
  const [viewCust, setViewCust]     = useState(null)
  const [deleteCust, setDeleteCust] = useState(null)
  const [search, setSearch]         = useState('')
  const [statusFilter, setStatusFilter] = useState('')
  const [lineFilter, setLineFilter]  = useState('')
  const [page, setPage]             = useState(1)
  const [exportLoading, setExportLoading] = useState(false)
  const queryClient = useQueryClient()

  const resetPage = () => setPage(1)

  const { data, isLoading } = useQuery({
    queryKey: ['customers', search, statusFilter, lineFilter, page],
    queryFn: () => customerApi.list({
      search, status: statusFilter, line_id: lineFilter, per_page: 20, page
    }).then(r => r.data),
  })

  const { data: lineData } = useQuery({
    queryKey: ['admin-lines'],
    queryFn: () => lineApi.list().then(r => r.data),
  })

  const invalidate = () => queryClient.invalidateQueries(['customers'])

  const handleDownloadList = async () => {
    setExportLoading(true)
    try {
      const token = localStorage.getItem('token')
      const res   = await fetch('/api/admin/reports/export?type=customers', { headers: { Authorization: `Bearer ${token}` } })
      if (!res.ok) throw new Error('Download failed')
      const disposition = res.headers.get('Content-Disposition') ?? ''
      const match       = disposition.match(/filename="?([^";\n]+)"?/)
      const filename    = match ? match[1] : `nitin-dugdhalay-customers-${format(new Date(), 'yyyy-MM-dd')}.csv`
      const blob        = await res.blob()
      const blobUrl     = URL.createObjectURL(blob)
      const a           = document.createElement('a')
      a.href = blobUrl; a.download = filename; a.click()
      URL.revokeObjectURL(blobUrl)
    } catch {
      toast.error(t('customers.downloadListFailed'))
    } finally { setExportLoading(false) }
  }

  const lines      = lineData ?? []
  const customers  = data?.data      ?? []
  const total      = data?.total     ?? 0
  const lastPage   = data?.last_page ?? 1
  const active    = customers.filter(c => c.account_status === 'active').length
  const inactive  = customers.filter(c => c.account_status === 'inactive').length
  const noLine    = customers.filter(c => !c.line_id).length

  const toggleMutation = useMutation({
    mutationFn: ({ id, status }) => customerApi.update(id, { account_status: status }),
    onSuccess: () => { invalidate(); toast.success(t('customers.toast.statusUpdated')) },
    onError: () => toast.error(t('customers.toast.statusUpdateFailed')),
  })

  const deleteMutation = useMutation({
    mutationFn: (id) => customerApi.delete(id),
    onSuccess: () => { invalidate(); setDeleteCust(null); toast.success(t('customers.toast.customerDeleted')) },
    onError: (err) => toast.error(err.response?.data?.message || t('customers.toast.deleteFailed')),
  })

  return (
    <>
      {/* ── Page Header ───────────────────────── */}
      <div className="d-flex align-items-center justify-content-between mb-4 flex-wrap gap-2">
        <div>
          <h4 className="mb-1 fw-bold">{t('customers.pageTitle')}</h4>
          <nav aria-label="breadcrumb">
            <ol className="breadcrumb mb-0">
              <li className="breadcrumb-item"><a href="/admin/dashboard"><i className="bi bi-house-door"></i></a></li>
              <li className="breadcrumb-item active">{t('customers.pageTitle')}</li>
            </ol>
          </nav>
        </div>
        <div className="d-flex gap-2 flex-wrap">
          <button className="btn btn-outline-secondary" onClick={handleDownloadList} disabled={exportLoading}>
            {exportLoading
              ? <span className="spinner-border spinner-border-sm me-2"></span>
              : <i className="bi bi-download me-2"></i>}
            {t('customers.downloadList')}
          </button>
          <button className="btn btn-outline-primary" onClick={() => setShowImport(true)}>
            <i className="bi bi-cloud-upload me-2"></i>{t('customers.bulkUpload')}
          </button>
          <button className="btn btn-success px-4" onClick={() => setShowAdd(true)}>
            <i className="bi bi-person-plus-fill me-2"></i>{t('customers.addCustomer')}
          </button>
        </div>
      </div>

      {/* ── Stat Cards ────────────────────────── */}
      <div className="row g-3 mb-4">
        {[
          { label: t('customers.totalCustomers'), value: total,      icon: 'bi-people-fill',       color: '#198754' },
          { label: t('common.active'),            value: active,     icon: 'bi-person-check-fill',  color: '#ea580c' },
          { label: t('common.inactive'),          value: inactive,   icon: 'bi-person-dash-fill',   color: '#dc3545' },
          { label: t('customers.noLine'),         value: noLine,     icon: 'bi-signpost',            color: '#fd7e14' },
        ].map(s => (
          <div key={s.label} className="col-6 col-md-3">
            <div className="card border-0 shadow-sm h-100">
              <div className="card-body d-flex align-items-center gap-3 py-3">
                <div className="rounded-circle d-flex align-items-center justify-content-center text-white flex-shrink-0"
                  style={{ width: 48, height: 48, background: s.color }}>
                  <i className={`bi ${s.icon} fs-5`}></i>
                </div>
                <div>
                  <div className="fw-bold fs-4 lh-1">{s.value}</div>
                  <div className="text-muted small">{s.label}</div>
                </div>
              </div>
            </div>
          </div>
        ))}
      </div>

      {/* ── Table Card ────────────────────────── */}
      <div className="card border-0 shadow-sm">
        {/* Toolbar */}
        <div className="card-header bg-white py-3 d-flex align-items-center gap-2 flex-wrap">
          <h6 className="mb-0 fw-semibold me-auto">
            <i className="bi bi-people me-2 text-success"></i>{t('customers.customerList')}
          </h6>
          {/* Search */}
          <div className="input-group" style={{ maxWidth: 220 }}>
            <span className="input-group-text bg-light"><i className="bi bi-search text-muted"></i></span>
            <input
              type="text"
              className="form-control form-control-sm"
              placeholder={t('customers.searchPlaceholder')}
              value={search}
              onChange={e => { setSearch(e.target.value); resetPage() }}
            />
          </div>
          {/* Line filter */}
          <select
            className="form-select form-select-sm"
            style={{ maxWidth: 150 }}
            value={lineFilter}
            onChange={e => { setLineFilter(e.target.value); resetPage() }}
          >
            <option value="">{t('customers.allLines')}</option>
            {lines.map(l => (
              <option key={l.id} value={l.id}>{l.name}</option>
            ))}
          </select>
          {/* Status filter */}
          <select
            className="form-select form-select-sm"
            style={{ maxWidth: 130 }}
            value={statusFilter}
            onChange={e => { setStatusFilter(e.target.value); resetPage() }}
          >
            <option value="">{t('common.allStatuses')}</option>
            <option value="active">{t('common.active')}</option>
            <option value="inactive">{t('common.inactive')}</option>
          </select>
        </div>

        <div className="card-body p-0">
          {isLoading ? (
            <div className="text-center py-5">
              <div className="spinner-border text-success" role="status"></div>
              <p className="mt-2 text-muted small">{t('customers.loadingCustomers')}</p>
            </div>
          ) : customers.length === 0 ? (
            <div className="text-center py-5">
              <i className="bi bi-people fs-1 text-muted d-block mb-2"></i>
              <p className="text-muted mb-0">{t('customers.noCustomersFound')}</p>
              <button className="btn btn-sm btn-success mt-3" onClick={() => setShowAdd(true)}>
                <i className="bi bi-plus-circle me-1"></i>{t('customers.addFirstCustomer')}
              </button>
            </div>
          ) : (
            <div className="table-responsive">
              <table className="table table-hover align-middle mb-0">
                <thead className="table-light">
                  <tr>
                    <th className="ps-4">#</th>
                    <th>{t('customers.colCustomer')}</th>
                    <th>{t('common.phone')}</th>
                    <th>{t('customers.colLinePosition')}</th>
                    <th className="text-center">{t('customers.colDailyMilk')}</th>
                    <th className="text-center">{t('common.status')}</th>
                    <th className="text-center" style={{ width: 160 }}>{t('common.actions')}</th>
                  </tr>
                </thead>
                <tbody>
                  {customers.map((c, idx) => {
                    const u        = c.user ?? {}
                    const isActive = c.account_status === 'active'
                    const initials = u.name?.charAt(0)?.toUpperCase() ?? '?'

                    return (
                      <tr key={c.id}>
                        <td className="ps-4 text-muted small">{idx + 1}</td>

                        {/* Customer info */}
                        <td>
                          <div className="d-flex align-items-center gap-2">
                            <div
                              className="rounded-circle d-flex align-items-center justify-content-center text-white fw-bold flex-shrink-0"
                              style={{ width: 40, height: 40, fontSize: 16,
                                background: isActive ? '#198754' : '#adb5bd' }}
                            >
                              {initials}
                            </div>
                            <div>
                              <div className="fw-semibold">{u.name}</div>
                              <div className="text-muted small">{u.email}</div>
                            </div>
                          </div>
                        </td>

                        {/* Phone */}
                        <td>
                          <span className="small">
                            <i className="bi bi-telephone me-1 text-muted"></i>{u.phone ?? '—'}
                          </span>
                        </td>

                        {/* Line + position */}
                        <td>
                          {c.line ? (
                            <div className="d-flex align-items-center gap-2">
                              <span className="badge px-2 py-1" style={{ background: '#7c3aed18', color: '#7c3aed', border: '1px solid #7c3aed30', fontSize: 12 }}>
                                <i className="bi bi-signpost-split me-1"></i>{c.line.name}
                              </span>
                              {c.sequence_no && (
                                <span className="badge bg-light text-dark border" style={{ fontSize: 12, minWidth: 28 }}>
                                  #{c.sequence_no}
                                </span>
                              )}
                            </div>
                          ) : (
                            <span className="badge bg-secondary-subtle text-secondary border border-secondary-subtle px-2 py-1" style={{ fontSize: 11 }}>
                              <i className="bi bi-dash-circle me-1"></i>{t('customers.noLine')}
                            </span>
                          )}
                        </td>

                        {/* Milk subscription */}
                        <td className="text-center">
                          <div className="d-flex flex-column gap-1 align-items-center">
                            {Number(c.cow_liters) > 0 && (
                              <span className="badge px-2 py-1 fw-semibold" style={{ background: '#fef9c3', color: '#92400e', border: '1px solid #ca8a04', fontSize: 11 }}>
                                <i className="bi bi-droplet me-1"></i>{t('customers.cowLitersBadge', { value: c.cow_liters })}
                              </span>
                            )}
                            {Number(c.buffalo_liters) > 0 && (
                              <span className="badge px-2 py-1 fw-semibold" style={{ background: '#ede9fe', color: '#5b21b6', border: '1px solid #7c3aed', fontSize: 11 }}>
                                <i className="bi bi-droplet me-1"></i>{t('customers.bufLitersBadge', { value: c.buffalo_liters })}
                              </span>
                            )}
                          </div>
                        </td>

                        {/* Status toggle */}
                        <td className="text-center">
                          <div className="d-flex justify-content-center align-items-center gap-2">
                            <div className="form-check form-switch mb-0">
                              <input
                                className="form-check-input"
                                type="checkbox"
                                role="switch"
                                checked={isActive}
                                onChange={() => toggleMutation.mutate({
                                  id: c.id,
                                  status: isActive ? 'inactive' : 'active'
                                })}
                                style={{ width: 40, height: 22, cursor: 'pointer' }}
                              />
                            </div>
                            <span className={`badge ${isActive ? 'bg-success' : 'bg-secondary'}`}>
                              {isActive ? t('common.active') : t('common.inactive')}
                            </span>
                          </div>
                        </td>

                        {/* Actions */}
                        <td className="text-center">
                          <div className="d-flex justify-content-center gap-1">
                            <button
                              className="btn btn-sm btn-outline-success"
                              title={t('customers.viewDetails')}
                              onClick={() => setViewCust(c)}
                            >
                              <i className="bi bi-eye"></i>
                            </button>
                            <a
                              className="btn btn-sm btn-outline-primary"
                              title={t('nav.monthDeliveries')}
                              href={`/admin/month-deliveries?customer=${c.id}`}
                            >
                              <i className="bi bi-calendar2-week"></i>
                            </a>
                            <button
                              className="btn btn-sm btn-outline-warning"
                              title={t('customers.editCustomer')}
                              onClick={() => setEditCust(c)}
                            >
                              <i className="bi bi-pencil-square"></i>
                            </button>
                            <button
                              className="btn btn-sm btn-outline-danger"
                              title={t('customers.deleteCustomer')}
                              onClick={() => setDeleteCust(c)}
                            >
                              <i className="bi bi-trash3"></i>
                            </button>
                          </div>
                        </td>
                      </tr>
                    )
                  })}
                </tbody>
              </table>
            </div>
          )}
        </div>

        {total > 0 && (
          <div className="card-footer bg-white py-2 px-4 d-flex align-items-center justify-content-between flex-wrap gap-2">
            <span className="text-muted small">
              {t('customers.showingRange', { from: ((page - 1) * 20) + 1, to: Math.min(page * 20, total), total })}
            </span>
            {lastPage > 1 && (
              <nav>
                <ul className="pagination pagination-sm mb-0">
                  <li className={`page-item ${page === 1 ? 'disabled' : ''}`}>
                    <button className="page-link" onClick={() => setPage(p => p - 1)}>{t('customers.prev')}</button>
                  </li>
                  {Array.from({ length: lastPage }, (_, i) => i + 1)
                    .filter(p => p === 1 || p === lastPage || Math.abs(p - page) <= 1)
                    .reduce((acc, p, idx, arr) => {
                      if (idx > 0 && p - arr[idx - 1] > 1) acc.push('...')
                      acc.push(p)
                      return acc
                    }, [])
                    .map((p, i) => p === '...'
                      ? <li key={`e${i}`} className="page-item disabled"><span className="page-link">…</span></li>
                      : <li key={p} className={`page-item ${p === page ? 'active' : ''}`}>
                          <button className="page-link" onClick={() => setPage(p)}>{p}</button>
                        </li>
                    )
                  }
                  <li className={`page-item ${page === lastPage ? 'disabled' : ''}`}>
                    <button className="page-link" onClick={() => setPage(p => p + 1)}>{t('customers.next')}</button>
                  </li>
                </ul>
              </nav>
            )}
          </div>
        )}
      </div>

      {/* ── Modals ─────────────────────────────── */}
      {showAdd && (
        <CustomerFormModal
          lines={lines}
          onClose={() => setShowAdd(false)}
          onSaved={() => { setShowAdd(false); invalidate() }}
        />
      )}

      {editCust && (
        <CustomerFormModal
          customer={editCust}
          lines={lines}
          onClose={() => setEditCust(null)}
          onSaved={() => { setEditCust(null); invalidate() }}
        />
      )}

      {showImport && (
        <BulkImportModal
          onClose={() => setShowImport(false)}
          onImported={invalidate}
        />
      )}

      {viewCust && (
        <ViewCustomerModal
          customer={viewCust}
          onClose={() => setViewCust(null)}
          onEdit={(c) => setEditCust(c)}
        />
      )}

      {deleteCust && (
        <DeleteConfirmModal
          customer={deleteCust}
          loading={deleteMutation.isPending}
          onClose={() => setDeleteCust(null)}
          onConfirm={() => deleteMutation.mutate(deleteCust.id)}
        />
      )}
    </>
  )
}
