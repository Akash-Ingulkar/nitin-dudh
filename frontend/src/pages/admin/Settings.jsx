import { useState, useEffect, useRef } from 'react'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { useTranslation } from 'react-i18next'
import { settingsApi, milkRateApi } from '../../services/api'
import { toast } from 'react-toastify'
import { format } from 'date-fns'

/* ── Section card ──────────────────────────────────────────── */
function Section({ icon, title, subtitle, color, children }) {
  return (
    <div className="card border-0 shadow-sm mb-4" style={{ borderRadius: 16 }}>
      <div className="card-header bg-white border-bottom py-3">
        <div className="d-flex align-items-center gap-3">
          <div className="rounded-3 d-flex align-items-center justify-content-center text-white flex-shrink-0"
            style={{ width: 44, height: 44, background: color }}>
            <i className={`bi ${icon} fs-5`}></i>
          </div>
          <div>
            <h6 className="mb-0 fw-bold">{title}</h6>
            <small className="text-muted">{subtitle}</small>
          </div>
        </div>
      </div>
      <div className="card-body p-4">{children}</div>
    </div>
  )
}

/* ── Toggle switch row ─────────────────────────────────────── */
function ToggleRow({ label, desc, checked, onChange }) {
  return (
    <div className="d-flex align-items-center justify-content-between py-2">
      <div>
        <div className="fw-semibold small">{label}</div>
        {desc && <div className="text-muted" style={{ fontSize: 12 }}>{desc}</div>}
      </div>
      <div className="form-check form-switch mb-0 ms-3">
        <input className="form-check-input" type="checkbox" role="switch"
          checked={checked} onChange={e => onChange(e.target.checked)}
          style={{ width: 44, height: 24, cursor: 'pointer' }} />
      </div>
    </div>
  )
}

/* ── Field — defined at module level so it's a stable component ── */
function Field({ label, type = 'text', value, onChange, placeholder, hint, icon, secret }) {
  const [show, setShow] = useState(false)
  return (
    <div className="mb-3">
      <label className="form-label fw-semibold small mb-1">{label}</label>
      <div className="input-group">
        {icon && <span className="input-group-text bg-light"><i className={`bi ${icon} text-muted`}></i></span>}
        <input
          type={secret && !show ? 'password' : type}
          className="form-control"
          value={value ?? ''}
          onChange={e => onChange(e.target.value)}
          placeholder={placeholder}
          autoComplete="new-password"
        />
        {secret && (
          <button type="button" className="btn btn-outline-secondary"
            onClick={() => setShow(s => !s)}>
            <i className={`bi ${show ? 'bi-eye-slash' : 'bi-eye'}`}></i>
          </button>
        )}
      </div>
      {hint && <div className="form-text text-muted">{hint}</div>}
    </div>
  )
}

/* ── Test button ───────────────────────────────────────────── */
function TestButton({ channel, label, color }) {
  const { t } = useTranslation()
  const [target, setTarget] = useState('')
  const [loading, setLoading] = useState(false)

  const handleTest = async () => {
    if (!target.trim()) { toast.warning(t('settings.enterToTest', { channel: label })); return }
    setLoading(true)
    try {
      await settingsApi.test(channel, target)
      toast.success(t('settings.testSentTo', { channel: label, target }))
    } catch (e) {
      toast.error(e.response?.data?.message || t('settings.testFailed', { channel: label }))
    } finally { setLoading(false) }
  }

  const placeholder = '919876543210'

  return (
    <div className="border rounded-3 p-3 mt-3" style={{ background: '#fffcf8' }}>
      <div className="small fw-semibold text-muted mb-2">
        <i className="bi bi-send me-1"></i>{t('settings.sendTestChannel', { channel: label })}
      </div>
      <div className="d-flex gap-2">
        <input type="text" className="form-control form-control-sm"
          placeholder={placeholder} value={target}
          onChange={e => setTarget(e.target.value)} />
        <button className="btn btn-sm px-3 text-white" disabled={loading}
          style={{ background: color, minWidth: 80 }}
          onClick={handleTest}>
          {loading
            ? <span className="spinner-border spinner-border-sm"></span>
            : <><i className="bi bi-send me-1"></i>{t('settings.test')}</>}
        </button>
      </div>
    </div>
  )
}

/* ── Milk Rates Section ────────────────────────────────────── */
function MilkRatesSection() {
  const { t } = useTranslation()
  const queryClient = useQueryClient()
  const [form, setForm] = useState({ type: 'cow', rate_per_liter: '', effective_from: format(new Date(), 'yyyy-MM-dd') })
  const [saving, setSaving] = useState(false)

  const { data, isLoading } = useQuery({
    queryKey: ['milk-rates'],
    queryFn: () => milkRateApi.list().then(r => r.data),
  })

  const current = data?.current ?? {}
  const history = data?.history ?? []

  const handleSave = async () => {
    if (!form.rate_per_liter || Number(form.rate_per_liter) <= 0) { toast.warning(t('settings.milkRates.enterValidRate')); return }
    setSaving(true)
    try {
      await milkRateApi.create(form)
      toast.success(t('settings.milkRates.rateUpdated', { type: form.type === 'cow' ? t('common.cow') : t('common.buffalo') }))
      queryClient.invalidateQueries(['milk-rates'])
      setForm(p => ({ ...p, rate_per_liter: '' }))
    } catch (e) { toast.error(e.response?.data?.message || t('settings.milkRates.saveFailed')) }
    finally { setSaving(false) }
  }

  return (
    <Section icon="bi-droplet-fill" title={t('settings.milkRates.title')} subtitle={t('settings.milkRates.subtitle')} color="#ca8a04">
      {/* Current rates display */}
      <div className="row g-3 mb-4">
        {[
          { type: 'cow',     label: t('settings.milkRates.currentCowRate'),     icon: '🐄', color: '#ca8a04', bg: '#fef9c3', rate: current.cow },
          { type: 'buffalo', label: t('settings.milkRates.currentBuffaloRate'), icon: '🐃', color: '#7c3aed', bg: '#ede9fe', rate: current.buffalo },
        ].map(r => (
          <div key={r.type} className="col-md-6">
            <div className="rounded-3 p-3 text-center" style={{ background: r.bg, border: `1.5px solid ${r.color}40` }}>
              <div style={{ fontSize: 28 }}>{r.icon}</div>
              <div className="fw-semibold small" style={{ color: r.color }}>{r.label}</div>
              <div className="fw-bold fs-4" style={{ color: r.color }}>
                {isLoading ? '…' : r.rate ? `₹ ${Number(r.rate).toFixed(2)} / L` : t('settings.notSet')}
              </div>
            </div>
          </div>
        ))}
      </div>

      {/* Set new rate form */}
      <div className="rounded-3 p-3 mb-4" style={{ background: '#f8f9fa', border: '1px solid #e9ecef' }}>
        <div className="fw-semibold small mb-3"><i className="bi bi-plus-circle me-1 text-success"></i>{t('settings.milkRates.setNewRate')}</div>
        <div className="row g-3 align-items-end">
          <div className="col-md-3">
            <label className="form-label small fw-semibold">{t('settings.milkRates.milkType')}</label>
            <select className="form-select" value={form.type} onChange={e => setForm(p => ({ ...p, type: e.target.value }))}>
              <option value="cow">🐄 {t('common.cow')}</option>
              <option value="buffalo">🐃 {t('common.buffalo')}</option>
            </select>
          </div>
          <div className="col-md-3">
            <label className="form-label small fw-semibold">{t('settings.milkRates.rateLabel')}</label>
            <div className="input-group">
              <span className="input-group-text">₹</span>
              <input type="number" step="0.50" min="1" className="form-control"
                value={form.rate_per_liter}
                onChange={e => setForm(p => ({ ...p, rate_per_liter: e.target.value }))}
                placeholder={t('settings.milkRates.ratePlaceholder')} />
            </div>
          </div>
          <div className="col-md-4">
            <label className="form-label small fw-semibold">{t('settings.milkRates.effectiveFrom')}</label>
            <input type="date" className="form-control" value={form.effective_from}
              onChange={e => setForm(p => ({ ...p, effective_from: e.target.value }))} />
          </div>
          <div className="col-md-2">
            <button className="btn btn-success w-100" onClick={handleSave} disabled={saving}>
              {saving ? <span className="spinner-border spinner-border-sm"></span> : <><i className="bi bi-check-lg me-1"></i>{t('common.save')}</>}
            </button>
          </div>
        </div>
        <div className="form-text mt-2">{t('settings.milkRates.effectiveFromHint')}</div>
      </div>

    </Section>
  )
}

/* ── Payment Scanner (UPI QR Code) Section ────────────────────── */
const STORAGE_URL = import.meta.env.VITE_STORAGE_URL || 'http://localhost:8000/storage'

function PaymentQrSection() {
  const { t } = useTranslation()
  const queryClient = useQueryClient()
  const fileRef = useRef()
  const [preview, setPreview] = useState(null)
  const [file, setFile] = useState(null)

  const { data, isLoading } = useQuery({
    queryKey: ['payment-qr'],
    queryFn: () => settingsApi.get().then(r => r.data?.payment?.qr_code),
  })

  const uploadMutation = useMutation({
    mutationFn: () => {
      const fd = new FormData()
      fd.append('qr_code', file)
      return settingsApi.uploadPaymentQr(fd)
    },
    onSuccess: () => {
      toast.success(t('settings.paymentQr.qrUpdated'))
      setFile(null); setPreview(null)
      queryClient.invalidateQueries(['payment-qr'])
    },
    onError: (e) => toast.error(e.response?.data?.message || t('settings.paymentQr.qrUploadFailed')),
  })

  const deleteMutation = useMutation({
    mutationFn: () => settingsApi.deletePaymentQr(),
    onSuccess: () => {
      toast.success(t('settings.paymentQr.qrRemoved'))
      queryClient.invalidateQueries(['payment-qr'])
    },
    onError: (e) => toast.error(e.response?.data?.message || t('settings.paymentQr.qrRemoveFailed')),
  })

  const pickFile = (e) => {
    const f = e.target.files[0]
    if (!f) return
    setFile(f)
    setPreview(URL.createObjectURL(f))
  }

  const currentQr = data

  return (
    <Section icon="bi-qr-code" title={t('settings.paymentQr.title')} color="#7c3aed"
      subtitle={t('settings.paymentQr.subtitle')}>
      <div className="row g-4 align-items-center">
        <div className="col-md-4 text-center">
          <div className="rounded-3 d-flex align-items-center justify-content-center mx-auto"
            style={{ width: 180, height: 180, background: '#f8f9fa', border: '1.5px dashed #ced4da', overflow: 'hidden' }}>
            {isLoading ? (
              <div className="spinner-border text-secondary"></div>
            ) : preview ? (
              <img src={preview} alt="New QR preview" style={{ width: '100%', height: '100%', objectFit: 'contain' }} />
            ) : currentQr ? (
              <img src={`${STORAGE_URL}/${currentQr}`} alt="Payment QR" style={{ width: '100%', height: '100%', objectFit: 'contain' }} />
            ) : (
              <div className="text-muted small px-2">
                <i className="bi bi-qr-code fs-1 d-block mb-1"></i>{t('settings.paymentQr.noQrUploaded')}
              </div>
            )}
          </div>
        </div>
        <div className="col-md-8">
          <input ref={fileRef} type="file" accept="image/*" className="d-none" onChange={pickFile} />
          <div className="d-flex gap-2 flex-wrap">
            <button className="btn btn-outline-primary" onClick={() => fileRef.current?.click()}>
              <i className="bi bi-upload me-1"></i>{currentQr ? t('settings.paymentQr.replaceQr') : t('settings.paymentQr.uploadQr')}
            </button>
            {file && (
              <button className="btn btn-primary" disabled={uploadMutation.isPending} onClick={() => uploadMutation.mutate()}>
                {uploadMutation.isPending
                  ? <span className="spinner-border spinner-border-sm"></span>
                  : <><i className="bi bi-check-lg me-1"></i>{t('settings.paymentQr.saveQr')}</>}
              </button>
            )}
            {currentQr && !file && (
              <button className="btn btn-outline-danger" disabled={deleteMutation.isPending} onClick={() => deleteMutation.mutate()}>
                {deleteMutation.isPending
                  ? <span className="spinner-border spinner-border-sm"></span>
                  : <><i className="bi bi-trash me-1"></i>{t('settings.paymentQr.remove')}</>}
              </button>
            )}
          </div>
          <div className="form-text mt-2">
            {t('settings.paymentQr.qrHint')}
          </div>
        </div>
      </div>

      <hr className="my-4" />
      <UpiIdForm />
    </Section>
  )
}

/* UPI ID used by the "Pay with Google Pay / PhonePe" buttons on invoices */
function UpiIdForm() {
  const { t } = useTranslation()
  const queryClient = useQueryClient()
  const [upiId, setUpiId] = useState('')
  const [upiName, setUpiName] = useState('')

  const { data } = useQuery({
    queryKey: ['payment-upi'],
    queryFn: () => settingsApi.get().then(r => r.data?.payment ?? {}),
  })
  useEffect(() => { if (data) { setUpiId(data.upi_id ?? ''); setUpiName(data.upi_name ?? '') } }, [data])

  const save = useMutation({
    mutationFn: () => settingsApi.save({ payment: { upi_id: upiId.trim(), upi_name: upiName.trim() } }),
    onSuccess: () => { toast.success(t('settings.paymentQr.upiSaved')); queryClient.invalidateQueries({ queryKey: ['payment-upi'] }) },
    onError: (e) => toast.error(e.response?.data?.message || t('settings.toast.saveFailed')),
  })

  return (
    <div>
      <div className="fw-bold mb-1"><i className="bi bi-phone me-2" style={{ color: '#7c3aed' }}></i>{t('settings.paymentQr.upiTitle')}</div>
      <div className="text-muted small mb-3">{t('settings.paymentQr.upiHint')}</div>
      <div className="row g-3 align-items-end">
        <div className="col-md-5">
          <label className="form-label small fw-semibold" htmlFor="upi-id">{t('settings.paymentQr.upiId')}</label>
          <input id="upi-id" className="form-control" placeholder="yourname@okhdfcbank" value={upiId} onChange={e => setUpiId(e.target.value)} />
        </div>
        <div className="col-md-4">
          <label className="form-label small fw-semibold" htmlFor="upi-name">{t('settings.paymentQr.upiName')}</label>
          <input id="upi-name" className="form-control" placeholder="Nitin Dugdhalay" value={upiName} onChange={e => setUpiName(e.target.value)} />
        </div>
        <div className="col-md-3">
          <button type="button" className="btn btn-primary w-100" disabled={save.isPending} onClick={() => save.mutate()}>
            {save.isPending ? <span className="spinner-border spinner-border-sm"></span> : <><i className="bi bi-check-lg me-1"></i>{t('settings.paymentQr.saveUpi')}</>}
          </button>
        </div>
      </div>
    </div>
  )
}

/* ── Main Settings Page ────────────────────────────────────── */
export default function SettingsPage() {
  const { t } = useTranslation()
  const queryClient = useQueryClient()
  const [whatsapp, setWhatsapp] = useState({})
  const [notifs, setNotifs]     = useState({})

  const { data, isLoading } = useQuery({
    queryKey: ['settings'],
    queryFn: () => settingsApi.get().then(r => r.data),
  })

  useEffect(() => {
    if (data) {
      setWhatsapp(data.whatsapp ?? {})
      setNotifs(data.notifications ?? {})
    }
  }, [data])

  const saveMutation = useMutation({
    mutationFn: () => settingsApi.save({ whatsapp, notifications: notifs }),
    onSuccess: () => {
      toast.success(t('settings.toast.saved'))
      queryClient.invalidateQueries(['settings'])
    },
    onError: (e) => toast.error(e.response?.data?.message || t('settings.toast.saveFailed')),
  })

  const W = (key) => whatsapp[key] ?? ''
  const setW = (key) => (val) => setWhatsapp(p => ({ ...p, [key]: val }))
  const N = (key) => notifs[key] === '1'
  const setN = (key) => (val) => setNotifs(p => ({ ...p, [key]: val ? '1' : '0' }))

  if (isLoading) return (
    <div className="text-center py-5">
      <div className="spinner-border text-primary"></div>
    </div>
  )

  return (
    <>
      {/* ── Header ─────────────────────────────── */}
      <div className="d-flex align-items-center justify-content-between mb-4">
        <div>
          <h4 className="mb-1 fw-bold">{t('nav.settings')}</h4>
          <nav aria-label="breadcrumb">
            <ol className="breadcrumb mb-0">
              <li className="breadcrumb-item"><a href="/admin/dashboard"><i className="bi bi-house-door"></i></a></li>
              <li className="breadcrumb-item active">{t('nav.settings')}</li>
            </ol>
          </nav>
        </div>
        <button className="btn btn-primary px-4" onClick={() => saveMutation.mutate()}
          disabled={saveMutation.isPending}>
          {saveMutation.isPending
            ? <><span className="spinner-border spinner-border-sm me-2"></span>{t('common.saving')}</>
            : <><i className="bi bi-floppy2 me-2"></i>{t('settings.saveAllSettings')}</>}
        </button>
      </div>

      {/* ── Milk Rates ────────────────────────────── */}
      <MilkRatesSection />

      {/* ── Payment Scanner ──────────────────────── */}
      <PaymentQrSection />

      <div className="row g-4">
        <div className="col-12 col-xl-8">

          {/* ── WhatsApp ──────────────────────────── */}
          <Section icon="bi-whatsapp" title={t('settings.whatsapp.title')} color="#25d366"
            subtitle={t('settings.whatsapp.subtitle')}>
            <ToggleRow label={t('settings.whatsapp.enableLabel')} checked={W('enabled') === '1'}
              onChange={v => setW('enabled')(v ? '1' : '0')}
              desc={t('settings.whatsapp.enableDesc')} />
            <hr className="my-3" />

            <div className="mb-3">
              <label className="form-label fw-semibold small mb-1">{t('settings.whatsapp.provider')}</label>
              <select className="form-select" value={W('provider') || 'meta'}
                onChange={e => setW('provider')(e.target.value)}>
                <option value="meta">{t('settings.whatsapp.providerMeta')}</option>
                <option value="interakt">{t('settings.whatsapp.providerInterakt')}</option>
                <option value="msg91">{t('settings.whatsapp.providerMsg91')}</option>
                <option value="twilio">{t('settings.whatsapp.providerTwilio')}</option>
              </select>
            </div>

            {/* Interakt fields */}
            {W('provider') === 'interakt' && (
              <div className="row g-3">
                <div className="col-12">
                  <Field label={t('settings.whatsapp.interaktApiKey')} value={W('auth_key')} onChange={setW('auth_key')}
                    placeholder={t('settings.whatsapp.interaktApiKeyPlaceholder')}
                    icon="bi-key-fill" secret
                    hint={t('settings.whatsapp.interaktApiKeyHint')} />
                </div>
              </div>
            )}

            {/* Meta Cloud API fields */}
            {(W('provider') || 'meta') === 'meta' && (
              <div className="row g-3">
                <div className="col-12">
                  <Field label={t('settings.whatsapp.metaAccessToken')} value={W('access_token')} onChange={setW('access_token')}
                    placeholder="EAAxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxx"
                    icon="bi-key-fill" secret
                    hint={t('settings.whatsapp.metaAccessTokenHint')} />
                </div>
                <div className="col-12">
                  <Field label={t('settings.whatsapp.phoneNumberId')} value={W('phone_number_id')} onChange={setW('phone_number_id')}
                    placeholder="1234567890123456"
                    icon="bi-telephone-fill"
                    hint={t('settings.whatsapp.phoneNumberIdHint')} />
                </div>
              </div>
            )}

            {/* MSG91 fields */}
            {W('provider') === 'msg91' && (
              <div className="row g-3">
                <div className="col-12">
                  <Field label={t('settings.whatsapp.msg91AuthKey')} value={W('auth_key')} onChange={setW('auth_key')}
                    placeholder="MSG91 auth key" icon="bi-key-fill" secret
                    hint={t('settings.whatsapp.msg91AuthKeyHint')} />
                </div>
                <div className="col-md-8">
                  <Field label={t('settings.whatsapp.businessPhone')} value={W('phone')} onChange={setW('phone')}
                    placeholder="919876543210" icon="bi-telephone"
                    hint={t('settings.whatsapp.businessPhoneHintMsg91')} />
                </div>
              </div>
            )}

            {/* Twilio fields */}
            {W('provider') === 'twilio' && (
              <div className="row g-3">
                <div className="col-12">
                  <Field label={t('settings.whatsapp.twilioSid')} value={W('auth_key')} onChange={setW('auth_key')}
                    placeholder="ACxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxx" icon="bi-key-fill" secret
                    hint={t('settings.whatsapp.twilioSidHint')} />
                </div>
                <div className="col-12">
                  <Field label={t('settings.whatsapp.twilioToken')} value={W('auth_token')} onChange={setW('auth_token')}
                    placeholder="••••••••" icon="bi-shield-lock" secret />
                </div>
                <div className="col-md-8">
                  <Field label={t('settings.whatsapp.sandboxNumber')} value={W('phone')} onChange={setW('phone')}
                    placeholder="+14155238886" icon="bi-telephone"
                    hint={t('settings.whatsapp.sandboxNumberHint')} />
                </div>
              </div>
            )}

            <hr className="my-3" />

            {/* Template names */}
            <div className="fw-semibold small mb-1">
              <i className="bi bi-file-text me-1 text-success"></i>{t('settings.whatsapp.templateNamesTitle')}
            </div>
            <div className="text-muted mb-3" style={{ fontSize: 12 }}>
              {t('settings.whatsapp.templateNamesHint')}
            </div>
            <div className="row g-3">
              <div className="col-md-6">
                <Field label={t('settings.triggers.deliveryCompleted')} value={W('tpl_delivery')} onChange={setW('tpl_delivery')}
                  placeholder="delivery_completed" icon="bi-truck"
                  hint={t('settings.whatsapp.tplDeliveryHint')} />
              </div>
              <div className="col-md-6">
                <Field label={t('settings.triggers.billGenerated')} value={W('tpl_bill')} onChange={setW('tpl_bill')}
                  placeholder="bill_generated" icon="bi-receipt"
                  hint={t('settings.whatsapp.tplBillHint')} />
              </div>
              <div className="col-md-6">
                <Field label={t('settings.triggers.paymentReminder')} value={W('tpl_reminder')} onChange={setW('tpl_reminder')}
                  placeholder="payment_reminder" icon="bi-bell"
                  hint={t('settings.whatsapp.tplReminderHint')} />
              </div>
              <div className="col-md-6">
                <Field label={t('settings.whatsapp.tplPaymentLabel')} value={W('tpl_payment')} onChange={setW('tpl_payment')}
                  placeholder="payment_received" icon="bi-cash-stack"
                  hint={t('settings.whatsapp.tplPaymentHint')} />
              </div>
              <div className="col-md-6">
                <Field label={t('settings.whatsapp.tplTestLabel')} value={W('tpl_test')} onChange={setW('tpl_test')}
                  placeholder="hello_world1" icon="bi-send-check"
                  hint={t('settings.whatsapp.tplTestHint')} />
              </div>
            </div>

            <div className="alert alert-info d-flex align-items-start gap-2 mt-3 py-2">
              <i className="bi bi-info-circle-fill mt-1 flex-shrink-0 text-info"></i>
              <div className="small">
                <strong>{t('settings.whatsapp.metaSetupTitle')}</strong><br/>
                {t('settings.whatsapp.metaSetupStep1')}<br/>
                {t('settings.whatsapp.metaSetupStep2')}<br/>
                {t('settings.whatsapp.metaSetupStep3')}<br/>
                {t('settings.whatsapp.metaSetupStep4')}
              </div>
            </div>
            <TestButton channel="whatsapp" label={t('settings.channels.whatsapp')} color="#25d366" />
          </Section>

        </div>

        {/* ── Right column: trigger toggles ─────── */}
        <div className="col-12 col-xl-4">
          <div className="card border-0 shadow-sm" style={{ borderRadius: 16, position: 'sticky', top: 80 }}>
            <div className="card-header bg-white border-bottom py-3">
              <h6 className="mb-0 fw-bold">
                <i className="bi bi-bell-fill me-2 text-warning"></i>{t('settings.triggers.title')}
              </h6>
              <small className="text-muted">{t('settings.triggers.subtitle')}</small>
            </div>
            <div className="card-body">
              <ToggleRow
                label={t('settings.triggers.deliveryCompleted')}
                desc={t('settings.triggers.deliveryCompletedDesc')}
                checked={N('delivery_complete')}
                onChange={setN('delivery_complete')}
              />
              <hr className="my-2" />
              <ToggleRow
                label={t('settings.triggers.billGenerated')}
                desc={t('settings.triggers.billGeneratedDesc')}
                checked={N('bill_generated')}
                onChange={setN('bill_generated')}
              />
              <hr className="my-2" />
              <ToggleRow
                label={t('settings.triggers.paymentReminder')}
                desc={t('settings.triggers.paymentReminderDesc')}
                checked={N('payment_reminder')}
                onChange={setN('payment_reminder')}
              />
            </div>
          </div>

          {/* ── Channel status summary ──────────── */}
          <div className="card border-0 shadow-sm mt-4" style={{ borderRadius: 16 }}>
            <div className="card-header bg-white border-bottom py-3">
              <h6 className="mb-0 fw-bold">
                <i className="bi bi-check2-circle me-2 text-success"></i>{t('settings.channels.title')}
              </h6>
            </div>
            <div className="card-body p-3">
              {[
                { key:'whatsapp',  icon:'bi-whatsapp',       label: t('settings.channels.whatsapp'),  color:'#25d366', enabled: W('enabled') === '1' },
              ].map(ch => (
                <div key={ch.key} className="d-flex align-items-center gap-3 py-2">
                  <div className="rounded-circle d-flex align-items-center justify-content-center flex-shrink-0"
                    style={{ width: 36, height: 36, background: ch.enabled ? ch.color : '#e2e8f0' }}>
                    <i className={`bi ${ch.icon} text-white`} style={{ fontSize: 14 }}></i>
                  </div>
                  <div className="flex-grow-1">
                    <div className="fw-semibold small">{ch.label}</div>
                  </div>
                  <span className={`badge ${ch.enabled ? 'bg-success' : 'bg-secondary'}`}>
                    {ch.enabled ? t('settings.channels.on') : t('settings.channels.off')}
                  </span>
                </div>
              ))}
            </div>
          </div>

          {/* ── How it works ────────────────────── */}
          <div className="card border-0 shadow-sm mt-4" style={{ borderRadius: 16 }}>
            <div className="card-body p-3">
              <div className="fw-bold small mb-2">
                <i className="bi bi-lightbulb-fill text-warning me-1"></i>{t('settings.howItWorks.title')}
              </div>
              <ol className="small text-muted ps-3 mb-0" style={{ lineHeight: 1.8 }}>
                <li>{t('settings.howItWorks.step1')}</li>
                <li>{t('settings.howItWorks.step2')}</li>
                <li>{t('settings.howItWorks.step3')}</li>
                <li>{t('settings.howItWorks.step4')}</li>
              </ol>
            </div>
          </div>
        </div>
      </div>
    </>
  )
}
