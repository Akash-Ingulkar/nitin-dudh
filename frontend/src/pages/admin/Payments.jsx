import { useState } from 'react'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { useTranslation } from 'react-i18next'
import { toast } from 'react-toastify'
import { paymentApi } from '../../services/api'

const STORAGE_URL = import.meta.env.VITE_STORAGE_URL || 'http://localhost:8000/storage'

/* ── Screenshot lightbox ─────────────────────────── */
function ScreenshotModal({ path, onClose }) {
  const { t } = useTranslation()
  return (
    <div className="modal show d-block" style={{ background: 'rgba(0,0,0,0.7)', zIndex: 1060 }} onClick={onClose}>
      <div className="modal-dialog modal-dialog-centered" onClick={e => e.stopPropagation()}>
        <div className="modal-content border-0 bg-transparent">
          <button className="btn-close btn-close-white ms-auto mb-2" onClick={onClose}></button>
          <img src={`${STORAGE_URL}/${path}`} alt={t('payments.screenshotAlt')} style={{ width: '100%', borderRadius: 12 }} />
        </div>
      </div>
    </div>
  )
}

export default function PaymentsPage() {
  const { t } = useTranslation()
  const queryClient = useQueryClient()
  const [filterStatus, setFilterStatus] = useState('')
  const [filterMethod, setFilterMethod] = useState('')
  const [notes, setNotes] = useState({})   // { paymentId: admin_note draft }
  const [viewScreenshot, setViewScreenshot] = useState(null)

  const { data, isLoading } = useQuery({
    queryKey: ['payments', filterStatus, filterMethod],
    queryFn: () => paymentApi.list({ status: filterStatus, method: filterMethod, per_page: 20 }).then(r => r.data),
  })

  const approveMut = useMutation({
    mutationFn: ({ id, admin_note }) => paymentApi.approve(id, { admin_note }),
    onSuccess: () => { toast.success(t('payments.approved')); queryClient.invalidateQueries({ queryKey: ['payments'] }) },
    onError: (e) => toast.error(e.response?.data?.message || t('payments.actionFailed')),
  })
  const rejectMut = useMutation({
    mutationFn: ({ id, admin_note }) => paymentApi.reject(id, { admin_note }),
    onSuccess: () => { toast.success(t('payments.rejected')); queryClient.invalidateQueries({ queryKey: ['payments'] }) },
    onError: (e) => toast.error(e.response?.data?.message || t('payments.actionFailed')),
  })

  const payments = data?.data ?? []
  const methodBadge = { cash: 'badge-blue', upi: 'badge-green', bank_transfer: 'badge-yellow' }
  const statusLabel = { pending: t('common.pending'), success: t('payments.status.success'), failed: t('common.failed') }
  const methodLabel = { cash: t('payments.method.cash'), upi: t('payments.method.upi'), bank_transfer: t('payments.method.bankTransfer') }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-gray-900">{t('nav.payments')}</h1>
        <p className="text-gray-500 text-sm">{t('payments.totalCount', { count: data?.total ?? 0 })}</p>
      </div>

      <div className="card p-4 flex flex-wrap gap-4">
        <div>
          <label className="label">{t('common.status')}</label>
          <select className="input" value={filterStatus} onChange={e => setFilterStatus(e.target.value)}>
            <option value="">{t('common.all')}</option>
            {['pending','success','failed'].map(s => <option key={s} value={s}>{statusLabel[s]}</option>)}
          </select>
        </div>
        <div>
          <label className="label">{t('billDetail.colMethod')}</label>
          <select className="input" value={filterMethod} onChange={e => setFilterMethod(e.target.value)}>
            <option value="">{t('common.all')}</option>
            {['cash','upi','bank_transfer'].map(m => <option key={m} value={m}>{methodLabel[m]}</option>)}
          </select>
        </div>
      </div>

      <div className="card p-0 overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead className="bg-gray-50 border-b">
              <tr>
                {['#', t('customers.colCustomer'), t('payments.colBillMonth'), t('billDetail.colAmount'), t('billDetail.colMethod'), t('common.date'), t('common.status'), t('common.actions')].map(h => (
                  <th key={h} className="px-4 py-3 text-left font-medium text-gray-600">{h}</th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-50">
              {isLoading ? (
                <tr><td colSpan={8} className="px-4 py-8 text-center text-gray-400">{t('common.loading')}</td></tr>
              ) : payments.length === 0 ? (
                <tr><td colSpan={8} className="px-4 py-8 text-center text-gray-400">{t('payments.noPaymentsFound')}</td></tr>
              ) : payments.map(p => {
                const isPending = p.status === 'pending'
                const busy = (approveMut.isPending && approveMut.variables?.id === p.id) || (rejectMut.isPending && rejectMut.variables?.id === p.id)
                return (
                <tr key={p.id} className="hover:bg-gray-50">
                  <td className="px-4 py-3 text-gray-400 font-mono text-xs">#{p.id}</td>
                  <td className="px-4 py-3 font-medium text-gray-900">{p.customer?.user?.name}</td>
                  <td className="px-4 py-3 font-mono text-xs text-gray-500">{p.bill?.billing_month}</td>
                  <td className="px-4 py-3 font-bold text-green-600">₹{p.amount}</td>
                  <td className="px-4 py-3"><span className={methodBadge[p.payment_method]}>{methodLabel[p.payment_method] ?? p.payment_method}</span></td>
                  <td className="px-4 py-3 text-gray-500 text-xs">{p.payment_date ? new Date(p.payment_date).toLocaleDateString('en-IN') : '—'}</td>
                  <td className="px-4 py-3">
                    <span className={p.status === 'success' ? 'badge-green' : p.status === 'failed' ? 'badge-red' : 'badge-yellow'}>{statusLabel[p.status] ?? p.status}</span>
                    {p.collected_by_employee_id && (
                      <div className="text-xs text-gray-400 mt-0.5">{t('payments.collectedByEmployee')}</div>
                    )}
                    {!p.collected_by_employee_id && p.payment_photo && (
                      <div className="text-xs text-gray-400 mt-0.5">{t('payments.submittedByCustomer')}</div>
                    )}
                    {p.payment_photo && (
                      <button
                        className="mt-1 flex items-center gap-1 border border-gray-200 rounded-md px-2 py-0.5 text-xs text-gray-600 hover:bg-gray-50"
                        onClick={() => setViewScreenshot(p.payment_photo)}
                      >
                        <i className="bi bi-image"></i> {t('payments.viewScreenshot')}
                      </button>
                    )}
                    {!isPending && p.admin_note && (
                      <div className="text-xs text-gray-400 mt-0.5">{t('payments.noteLabel', { note: p.admin_note })}</div>
                    )}
                  </td>
                  <td className="px-4 py-3">
                    {isPending ? (
                      <div className="flex flex-col gap-1.5 min-w-[180px]">
                        <input
                          type="text"
                          className="border border-gray-200 rounded-md px-2 py-1 text-xs focus:outline-none focus:ring-1 focus:ring-orange-400"
                          placeholder={t('payments.adminNotePlaceholder')}
                          value={notes[p.id] ?? ''}
                          onChange={e => setNotes(n => ({ ...n, [p.id]: e.target.value }))}
                          disabled={busy}
                        />
                        <div className="flex gap-1.5">
                          <button
                            className="flex-1 bg-green-600 text-white text-xs font-medium rounded-md px-2 py-1 hover:bg-green-700 disabled:opacity-50"
                            disabled={busy}
                            onClick={() => approveMut.mutate({ id: p.id, admin_note: notes[p.id] || null })}
                          >
                            {approveMut.isPending && approveMut.variables?.id === p.id ? t('common.loading') : t('payments.approve')}
                          </button>
                          <button
                            className="flex-1 border border-red-300 text-red-600 text-xs font-medium rounded-md px-2 py-1 hover:bg-red-50 disabled:opacity-50"
                            disabled={busy}
                            onClick={() => rejectMut.mutate({ id: p.id, admin_note: notes[p.id] || null })}
                          >
                            {rejectMut.isPending && rejectMut.variables?.id === p.id ? t('common.loading') : t('payments.reject')}
                          </button>
                        </div>
                      </div>
                    ) : (
                      <span className="text-gray-300 text-xs">—</span>
                    )}
                  </td>
                </tr>
              )})}
            </tbody>
          </table>
        </div>
      </div>

      {viewScreenshot && <ScreenshotModal path={viewScreenshot} onClose={() => setViewScreenshot(null)} />}
    </div>
  )
}
