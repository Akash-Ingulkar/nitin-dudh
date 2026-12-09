import { useEffect, useState } from 'react'
import { useQuery, useQueryClient } from '@tanstack/react-query'
import { toast } from 'react-toastify'
import { profileApi } from '../../services/api'
import { useAuth } from '../../context/AuthContext'
import { brandAsset } from '../../hooks/useBranding'

const accent = '#c2410c'

function Card({ icon, color, title, subtitle, children }) {
  return (
    <div className="card border-0 shadow-sm mb-4" style={{ borderRadius: 14 }}>
      <div className="card-body p-4">
        <div className="d-flex align-items-center gap-3 mb-3 pb-3 border-bottom">
          <div className="rounded-3 d-flex align-items-center justify-content-center text-white flex-shrink-0" style={{ width: 44, height: 44, background: color }}>
            <i className={`bi ${icon} fs-5`}></i>
          </div>
          <div>
            <h6 className="fw-bold mb-0">{title}</h6>
            <div className="small text-muted">{subtitle}</div>
          </div>
        </div>
        {children}
      </div>
    </div>
  )
}

function ImageUpload({ kind, label, hint, accept, current, onChanged }) {
  const [busy, setBusy] = useState(false)
  const src = brandAsset(current)
  const upload = async (file) => {
    if (!file) return
    setBusy(true)
    try { const r = await profileApi.upload(kind, file); toast.success(r.data.message); onChanged() }
    catch (e) { toast.error(e.response?.data?.errors?.file?.[0] || e.response?.data?.message || 'Upload failed') }
    finally { setBusy(false) }
  }
  const remove = async () => {
    setBusy(true)
    try { const r = await profileApi.remove(kind); toast.info(r.data.message); onChanged() }
    catch (e) { toast.error(e.response?.data?.message || 'Could not remove') }
    finally { setBusy(false) }
  }
  return (
    <div className="d-flex align-items-center gap-3">
      <div className="rounded-3 border d-flex align-items-center justify-content-center bg-light flex-shrink-0"
        style={{ width: kind === 'logo' ? 88 : 56, height: kind === 'logo' ? 88 : 56, overflow: 'hidden' }}>
        {src ? <img src={src} alt={label} style={{ width: '100%', height: '100%', objectFit: 'contain' }} />
             : <i className={`bi ${kind === 'logo' ? 'bi-image' : 'bi-window'} text-muted fs-4`}></i>}
      </div>
      <div style={{ minWidth: 0 }}>
        <div className="fw-semibold small mb-1">{label}</div>
        <div className="d-flex flex-wrap gap-2 align-items-center">
          <label className="btn btn-sm btn-outline-primary mb-0" style={{ cursor: busy ? 'wait' : 'pointer' }}>
            {busy ? <span className="spinner-border spinner-border-sm me-1"></span> : <i className="bi bi-upload me-1"></i>}
            {src ? 'Change' : 'Upload'}
            <input type="file" accept={accept} hidden disabled={busy} onChange={e => { upload(e.target.files?.[0]); e.target.value = '' }} />
          </label>
          {src && <button type="button" className="btn btn-sm btn-outline-danger" onClick={remove} disabled={busy}>Remove</button>}
        </div>
        <div className="form-text small">{hint}</div>
      </div>
    </div>
  )
}

export default function ProfilePage() {
  const queryClient = useQueryClient()
  const { updateUser } = useAuth()
  const { data, refetch } = useQuery({ queryKey: ['admin-profile'], queryFn: () => profileApi.get().then(r => r.data) })

  const [form, setForm] = useState({ name: '', phone: '', email: '', whatsapp_order_number: '', current_password: '', new_password: '', new_password_confirmation: '' })
  const [errors, setErrors] = useState({})
  const [saving, setSaving] = useState(false)
  const [showPw, setShowPw] = useState(false)

  useEffect(() => {
    if (!data) return
    setForm(f => ({ ...f, name: data.user.name ?? '', phone: data.user.phone ?? '', email: data.user.email ?? '', whatsapp_order_number: data.branding.whatsapp_order_number ?? '' }))
  }, [data])

  const set = (k, v) => { setForm(f => ({ ...f, [k]: v })); setErrors(e => ({ ...e, [k]: '' })) }
  const brandingChanged = () => { refetch(); queryClient.invalidateQueries({ queryKey: ['branding'] }) }

  const save = async (e) => {
    e.preventDefault()
    const errs = {}
    if (!form.name.trim()) errs.name = 'Enter your name'
    if (!/^\d{10}$/.test(form.phone)) errs.phone = 'Enter a 10-digit mobile number'
    if (form.new_password && form.new_password.length < 6) errs.new_password = 'Use at least 6 characters'
    if (form.new_password && form.new_password !== form.new_password_confirmation) errs.new_password_confirmation = 'Passwords do not match'
    if (form.new_password && !form.current_password) errs.current_password = 'Enter your current password'
    if (Object.keys(errs).length) { setErrors(errs); return }

    setSaving(true)
    try {
      const payload = { ...form, email: form.email.trim() || null }
      if (!payload.new_password) { delete payload.new_password; delete payload.new_password_confirmation; delete payload.current_password }
      const res = await profileApi.update(payload)
      updateUser(res.data.user)
      toast.success(form.new_password ? 'Profile and password saved' : 'Profile saved')
      setForm(f => ({ ...f, current_password: '', new_password: '', new_password_confirmation: '' }))
      brandingChanged()
    } catch (err) {
      const se = err.response?.data?.errors
      if (se) setErrors(Object.fromEntries(Object.entries(se).map(([k, v]) => [k, v[0]])))
      else toast.error(err.response?.data?.message || 'Could not save')
    } finally { setSaving(false) }
  }

  const field = (k, label, props = {}) => (
    <div className={props.col ?? 'col-md-6'}>
      <label className="form-label fw-semibold small mb-1" htmlFor={`pf-${k}`}>{label}</label>
      <input id={`pf-${k}`} className={`form-control ${errors[k] ? 'is-invalid' : ''}`} value={form[k]} onChange={e => set(k, e.target.value)}
        type={props.type ?? 'text'} placeholder={props.placeholder} autoComplete={props.autoComplete ?? 'off'} inputMode={props.inputMode} maxLength={props.maxLength} />
      {errors[k] ? <div className="invalid-feedback">{errors[k]}</div> : props.hint && <div className="form-text small">{props.hint}</div>}
    </div>
  )

  if (!data) return <div className="text-center py-5"><div className="spinner-border" style={{ color: accent }}></div></div>

  return (
    <div style={{ maxWidth: 900 }}>
      <div className="mb-4">
        <h4 className="mb-1 fw-bold">My Profile</h4>
        <div className="text-muted small">Your login details, password, and the business logo, favicon and WhatsApp number shown to customers.</div>
      </div>

      <form onSubmit={save}>
        <Card icon="bi-person-fill" color={accent} title="Your account" subtitle="Name and the mobile number you log in with">
          <div className="row g-3">
            {field('name', 'Name')}
            {field('phone', 'Mobile number (login)', { inputMode: 'numeric', maxLength: 10, hint: 'You log in with this number.' })}
            {field('email', 'Email (optional)', { type: 'email', col: 'col-md-6' })}
          </div>
        </Card>

        <Card icon="bi-whatsapp" color="#16a34a" title="WhatsApp orders" subtitle="Where the “Order on WhatsApp” buttons on the website send customers">
          <div className="row g-3">
            {field('whatsapp_order_number', 'WhatsApp number', {
              placeholder: `Leave empty to use your mobile number (${data.user.phone})`, inputMode: 'tel',
              hint: `Now used on the website: ${data.branding.whatsapp_number || '—'}`,
            })}
          </div>
        </Card>

        <Card icon="bi-shield-lock-fill" color="#7c2d12" title="Change password" subtitle="Leave empty to keep your current password">
          <div className="row g-3">
            {field('current_password', 'Current password', { type: showPw ? 'text' : 'password', autoComplete: 'current-password' })}
            <div className="col-md-6 d-flex align-items-end">
              <div className="form-check mb-2">
                <input id="pf-show" className="form-check-input" type="checkbox" checked={showPw} onChange={e => setShowPw(e.target.checked)} />
                <label className="form-check-label small" htmlFor="pf-show">Show passwords</label>
              </div>
            </div>
            {field('new_password', 'New password', { type: showPw ? 'text' : 'password', autoComplete: 'new-password', hint: 'At least 6 characters' })}
            {field('new_password_confirmation', 'Repeat new password', { type: showPw ? 'text' : 'password', autoComplete: 'new-password' })}
          </div>
        </Card>

        <div className="d-flex justify-content-end mb-4">
          <button type="submit" className="btn text-white px-5" disabled={saving} style={{ background: `linear-gradient(135deg, ${accent}, #f97316)` }}>
            {saving ? <><span className="spinner-border spinner-border-sm me-2"></span>Saving…</> : <><i className="bi bi-check2-circle me-2"></i>Save profile</>}
          </button>
        </div>
      </form>

      <Card icon="bi-palette-fill" color="#d97706" title="Logo & favicon" subtitle="Shown on the website, login page, admin, employee and customer panels — saved as soon as you upload">
        <div className="row g-4">
          <div className="col-md-6">
            <ImageUpload kind="logo" label="Logo" accept="image/png,image/jpeg,image/webp,image/svg+xml"
              hint="PNG with a transparent background works best. Square, at least 256 × 256 px, up to 2 MB."
              current={data.branding.logo} onChanged={brandingChanged} />
          </div>
          <div className="col-md-6">
            <ImageUpload kind="favicon" label="Favicon (browser tab icon)" accept="image/png,image/x-icon,image/vnd.microsoft.icon,image/svg+xml,image/jpeg"
              hint="Square PNG or ICO, e.g. 64 × 64 px, up to 512 KB."
              current={data.branding.favicon} onChanged={brandingChanged} />
          </div>
        </div>
      </Card>
    </div>
  )
}
