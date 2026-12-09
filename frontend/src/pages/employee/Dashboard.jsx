import { useState } from 'react'
import { useQuery, useQueryClient } from '@tanstack/react-query'
import { employeePortalApi } from '../../services/api'
import { format } from 'date-fns'
import { toast } from 'react-toastify'
import { useTranslation } from 'react-i18next'

export default function EmployeeDashboard() {
  const { t } = useTranslation()
  const queryClient = useQueryClient()
  const [showReturn, setShowReturn] = useState(false)

  const { data, isLoading } = useQuery({
    queryKey: ['employee-allocation'],
    queryFn: () => employeePortalApi.allocation().then(r => r.data),
    refetchInterval: 60000,
  })

  if (isLoading) return <div className="flex items-center justify-center h-64"><div className="animate-spin rounded-full h-8 w-8 border-b-2 border-orange-600" /></div>

  const d = data ?? {}
  const pct = d.allocated_liters > 0 ? Math.round((d.delivered_liters / d.allocated_liters) * 100) : 0
  const returnRequests = d.return_requests ?? []
  const hasPendingReturn = returnRequests.some(r => r.status === 'pending')

  return (
    <div className="space-y-4 max-w-lg mx-auto">
      <div>
        <h1 className="text-xl font-bold text-gray-900">{t('employeePanel.dashboard.todaySummary')}</h1>
        <p className="text-sm text-gray-500">{format(new Date(), 'EEEE, d MMMM yyyy')}</p>
      </div>

      {/* Progress card */}
      <div className="card">
        <div className="flex justify-between mb-2">
          <span className="text-sm font-medium text-gray-700">{t('employeePanel.dashboard.deliveryProgress')}</span>
          <span className="text-sm font-bold text-orange-600">{pct}%</span>
        </div>
        <div className="w-full bg-gray-200 rounded-full h-3 mb-4">
          <div className="bg-orange-500 h-3 rounded-full transition-all" style={{ width: `${pct}%` }} />
        </div>
        <div className="grid grid-cols-3 gap-3 text-center">
          <div>
            <p className="text-xl font-bold text-gray-900">{d.allocated_liters ?? 0}L</p>
            <p className="text-xs text-gray-500">{t('employeePanel.dashboard.allocated')}</p>
          </div>
          <div>
            <p className="text-xl font-bold text-green-600">{d.delivered_liters ?? 0}L</p>
            <p className="text-xs text-gray-500">{t('employeePanel.dashboard.delivered')}</p>
          </div>
          <div>
            <p className="text-xl font-bold text-yellow-600">{d.remaining_liters ?? 0}L</p>
            <p className="text-xs text-gray-500">{t('employeePanel.dashboard.remaining')}</p>
          </div>
        </div>
      </div>

      {/* Delivery counts */}
      <div className="grid grid-cols-3 gap-3">
        {[
          ['👥', t('employeePanel.dashboard.customers'), d.total_customers],
          ['✅', t('employeePanel.dashboard.completed'), d.completed_deliveries],
          ['⏳', t('employeePanel.dashboard.pending'), d.pending_deliveries],
        ].map(([icon, label, val]) => (
          <div key={label} className="card text-center py-4">
            <p className="text-2xl mb-1">{icon}</p>
            <p className="text-xl font-bold text-gray-900">{val ?? 0}</p>
            <p className="text-xs text-gray-500">{label}</p>
          </div>
        ))}
      </div>

      {/* Return Milk */}
      <div className="card">
        <div className="flex justify-between items-center mb-2">
          <span className="text-sm font-medium text-gray-700">{t('employeePanel.dashboard.returnRemainingMilk')}</span>
          <span className="text-sm font-bold text-yellow-600">{t('employeePanel.dashboard.litersLeft', { n: d.remaining_liters ?? 0 })}</span>
        </div>
        <div className="grid grid-cols-2 gap-2 mb-3 text-center">
          <div className="rounded-lg py-2" style={{ background: '#fefce8' }}>
            <p className="text-sm font-bold text-yellow-700">🐄 {d.remaining_cow ?? 0} L</p>
            <p className="text-xs text-gray-500">{t('employeePanel.dashboard.cowRemaining')}</p>
          </div>
          <div className="rounded-lg py-2" style={{ background: '#f5f3ff' }}>
            <p className="text-sm font-bold text-purple-700">🐃 {d.remaining_buffalo ?? 0} L</p>
            <p className="text-xs text-gray-500">{t('employeePanel.dashboard.buffaloRemaining')}</p>
          </div>
        </div>

        {hasPendingReturn ? (
          <div className="text-center text-sm text-yellow-700 bg-yellow-50 rounded-lg py-2">
            {t('employeePanel.dashboard.pendingReturnNotice')}
          </div>
        ) : (
          <button
            className="btn-primary w-full text-sm"
            disabled={(d.remaining_cow ?? 0) <= 0 && (d.remaining_buffalo ?? 0) <= 0}
            onClick={() => setShowReturn(true)}
          >
            {t('employeePanel.dashboard.requestMilkReturn')}
          </button>
        )}

        {returnRequests.length > 0 && (
          <div className="mt-3 space-y-2">
            {returnRequests.map(r => <ReturnRequestRow key={r.id} request={r} />)}
          </div>
        )}
      </div>

      {/* Quick action */}
      <a href="/employee/deliveries" className="btn-primary w-full text-center block py-3 text-sm font-semibold">
        {t('employeePanel.dashboard.viewTodayDeliveries')} →
      </a>

      {showReturn && (
        <ReturnMilkModal
          remainingCow={d.remaining_cow ?? 0}
          remainingBuffalo={d.remaining_buffalo ?? 0}
          onClose={() => setShowReturn(false)}
          onSaved={() => {
            setShowReturn(false)
            queryClient.invalidateQueries({ queryKey: ['employee-allocation'] })
          }}
        />
      )}
    </div>
  )
}

function ReturnRequestRow({ request: r }) {
  const { t } = useTranslation()
  const statusStyle = {
    pending:  { bg: '#fef9c3', color: '#92400e', label: t('employeePanel.dashboard.status.pending') },
    approved: { bg: '#dcfce7', color: '#15803d', label: t('employeePanel.dashboard.status.approved') },
    rejected: { bg: '#fee2e2', color: '#b91c1c', label: t('employeePanel.dashboard.status.rejected') },
  }[r.status]

  return (
    <div className="flex items-center justify-between rounded-lg px-3 py-2" style={{ background: '#f8fafc' }}>
      <div>
        <p className="text-sm font-semibold text-gray-800">{t('employeePanel.dashboard.litersReturn', { n: Number(r.total_liters) })}</p>
        <p className="text-xs text-gray-500">
          🐄 {r.cow_liters} L &nbsp;·&nbsp; 🐃 {r.buffalo_liters} L
        </p>
        {r.admin_note && <p className="text-xs text-gray-400 mt-1">{t('employeePanel.dashboard.note', { note: r.admin_note })}</p>}
      </div>
      <span className="text-xs font-semibold rounded-full px-2 py-1" style={{ background: statusStyle.bg, color: statusStyle.color }}>
        {statusStyle.label}
      </span>
    </div>
  )
}

function ReturnMilkModal({ remainingCow, remainingBuffalo, onClose, onSaved }) {
  const { t } = useTranslation()
  const [cow, setCow] = useState('')
  const [buffalo, setBuffalo] = useState('')
  const [reason, setReason] = useState('')
  const [submitted, setSubmitted] = useState(false)
  const [saving, setSaving] = useState(false)

  const cowVal     = Number(cow || 0)
  const buffaloVal = Number(buffalo || 0)

  const errors = {
    total: (cowVal + buffaloVal) <= 0 ? t('employeePanel.dashboard.modal.errors.total') : '',
    cow:   cowVal > remainingCow ? t('employeePanel.dashboard.modal.errors.exceed', { n: remainingCow }) : '',
    buffalo: buffaloVal > remainingBuffalo ? t('employeePanel.dashboard.modal.errors.exceed', { n: remainingBuffalo }) : '',
  }
  const isValid = !errors.total && !errors.cow && !errors.buffalo

  const handleSubmit = async (e) => {
    e.preventDefault()
    setSubmitted(true)
    if (!isValid) return

    setSaving(true)
    try {
      await employeePortalApi.createReturnRequest({
        cow_liters: cowVal,
        buffalo_liters: buffaloVal,
        reason: reason.trim() || null,
      })
      toast.success(t('employeePanel.dashboard.modal.toastSuccess'))
      onSaved()
    } catch (err) {
      toast.error(err.response?.data?.message || t('employeePanel.dashboard.modal.toastError'))
    } finally {
      setSaving(false)
    }
  }

  return (
    <div className="modal show d-block" style={{ background: 'rgba(0,0,0,0.55)' }} tabIndex={-1}>
      <div className="modal-dialog modal-dialog-centered">
        <div className="modal-content" style={{ borderRadius: 16, overflow: 'hidden', border: 'none' }}>

          <div className="modal-header text-white border-0"
            style={{ background: 'linear-gradient(135deg,#9a3412 0%,#f97316 100%)' }}>
            <h6 className="modal-title fw-bold mb-0">
              <i className="bi bi-arrow-counterclockwise me-2"></i>{t('employeePanel.dashboard.modal.title')}
            </h6>
            <button type="button" className="btn-close btn-close-white" onClick={onClose} disabled={saving}></button>
          </div>

          <form onSubmit={handleSubmit}>
            <div className="modal-body">
              <div className="row g-2 mb-2">
                <div className="col-6">
                  <label className="form-label small fw-semibold">{t('employeePanel.dashboard.modal.cowMilk')}</label>
                  <div className="input-group input-group-sm">
                    <span className="input-group-text" style={{ background: '#fef9c3', color: '#ca8a04' }}>🐄</span>
                    <input type="number" min={0} max={remainingCow} step="0.5"
                      className={`form-control ${submitted && errors.cow ? 'is-invalid' : ''}`}
                      value={cow} onChange={e => setCow(e.target.value)} placeholder="0" />
                  </div>
                  <div className="form-text">{t('employeePanel.dashboard.modal.max', { n: remainingCow })}</div>
                  {submitted && errors.cow && <div className="text-danger small">{errors.cow}</div>}
                </div>
                <div className="col-6">
                  <label className="form-label small fw-semibold">{t('employeePanel.dashboard.modal.buffaloMilk')}</label>
                  <div className="input-group input-group-sm">
                    <span className="input-group-text" style={{ background: '#ede9fe', color: '#7c3aed' }}>🐃</span>
                    <input type="number" min={0} max={remainingBuffalo} step="0.5"
                      className={`form-control ${submitted && errors.buffalo ? 'is-invalid' : ''}`}
                      value={buffalo} onChange={e => setBuffalo(e.target.value)} placeholder="0" />
                  </div>
                  <div className="form-text">{t('employeePanel.dashboard.modal.max', { n: remainingBuffalo })}</div>
                  {submitted && errors.buffalo && <div className="text-danger small">{errors.buffalo}</div>}
                </div>
              </div>

              {submitted && errors.total && <div className="text-danger small mb-2">{errors.total}</div>}

              <div className="mb-1">
                <label className="form-label small fw-semibold">{t('employeePanel.dashboard.modal.reason')}</label>
                <textarea className="form-control" rows={2} value={reason} onChange={e => setReason(e.target.value)}
                  placeholder={t('employeePanel.dashboard.modal.reasonPlaceholder')} />
              </div>
            </div>

            <div className="modal-footer border-0">
              <button type="button" className="btn btn-light" onClick={onClose} disabled={saving}>{t('employeePanel.dashboard.modal.cancel')}</button>
              <button type="submit" className="btn text-white fw-semibold"
                style={{ background: 'linear-gradient(135deg,#9a3412,#f97316)' }} disabled={saving}>
                {saving ? <span className="spinner-border spinner-border-sm"></span> : t('employeePanel.dashboard.modal.submit')}
              </button>
            </div>
          </form>

        </div>
      </div>
    </div>
  )
}
