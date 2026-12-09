import { useState, useCallback } from 'react'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { employeePortalApi } from '../../services/api'
import { toast } from 'react-toastify'
import { format } from 'date-fns'
import { useTranslation } from 'react-i18next'
import CustomerProducts from '../../components/employee/CustomerProducts'
import NavigateButton from '../../components/common/NavigateButton'

const C = {
  blue: '#9a3412', blueL: '#f97316', green: '#059669', greenL: '#d1fae5',
  red: '#dc2626', redL: '#fee2e2', orange: '#d97706', orangeL: '#fef3c7',
  slate: '#64748b', cow: '#ca8a04', cowL: '#fef9c3', buf: '#7c3aed', bufL: '#ede9fe',
}

function RingProgress({ pct, size = 80, stroke = 8, color = C.blue }) {
  const r = (size - stroke) / 2
  const circ = 2 * Math.PI * r
  const dash = (pct / 100) * circ
  return (
    <svg width={size} height={size} style={{ transform: 'rotate(-90deg)' }}>
      <circle cx={size/2} cy={size/2} r={r} fill="none" stroke="#e2e8f0" strokeWidth={stroke} />
      <circle cx={size/2} cy={size/2} r={r} fill="none" stroke={color}
        strokeWidth={stroke} strokeDasharray={`${dash} ${circ}`}
        strokeLinecap="round" style={{ transition: 'stroke-dasharray 0.6s ease' }} />
    </svg>
  )
}

/* ── Milk quantity stepper ──────────────────────────────────── */
function MilkStepper({ label, value, onChange, color, colorL, remaining, border }) {
  const { t } = useTranslation()
  const v = Number(value) || 0
  const over = v > remaining

  return (
    <div style={{ flex: 1, minWidth: 0 }}>
      <div style={{ fontSize: 10, fontWeight: 800, color, marginBottom: 4, textTransform: 'uppercase', letterSpacing: 0.5, whiteSpace: 'nowrap', overflow: 'hidden' }}>
        {label} <span style={{ fontWeight: 400, color: C.slate }}>· {remaining.toFixed(1)}L</span>
      </div>
      <div style={{ display: 'flex', alignItems: 'center' }}>
        <button onClick={() => onChange(String(Math.max(0, v - 0.5)))}
          style={{ width: 32, height: 40, border: `1.5px solid ${border}`, borderRight: 'none', borderRadius: '8px 0 0 8px', background: colorL, color, fontSize: 18, fontWeight: 700, cursor: 'pointer' }}>
          −
        </button>
        <input type="number" step="0.5" min="0" value={value}
          onChange={e => onChange(e.target.value)}
          style={{ flex: 1, minWidth: 0, height: 40, border: `1.5px solid ${over ? '#fca5a5' : border}`, borderLeft: 'none', borderRight: 'none', textAlign: 'center', fontSize: 16, fontWeight: 800, color: over ? C.red : '#1e293b', background: '#fff', outline: 'none' }} />
        <button onClick={() => onChange(String(v + 0.5))}
          style={{ width: 32, height: 40, border: `1.5px solid ${border}`, borderLeft: 'none', borderRadius: '0 8px 8px 0', background: colorL, color, fontSize: 18, fontWeight: 700, cursor: 'pointer' }}>
          +
        </button>
      </div>
      {over && <div style={{ fontSize: 10, color: C.red, marginTop: 2 }}>{t('employeePanel.deliveries.exceedsAllocation')}</div>}
    </div>
  )
}

/* ── Delivery Card ─────────────────────────────────────────── */
function DeliveryCard({ delivery, cowInput, buffaloInput, onCowChange, onBuffaloChange, remainingCow, remainingBuffalo, onMarkDelivered, onMarkFailed, onUpdate, isToday, productSlot }) {
  const { t } = useTranslation()
  const [notes, setNotes]         = useState('')
  const [loading, setLoading]     = useState(false)
  const [showFail, setShowFail]   = useState(false)
  const [failNote, setFailNote]   = useState('')
  const [showEdit, setShowEdit]   = useState(false)
  const [editCow, setEditCow]     = useState('')
  const [editBuf, setEditBuf]     = useState('')
  const [editNotes, setEditNotes] = useState('')

  const isDone    = delivery.status === 'completed'
  const isFailed  = delivery.status === 'failed'
  const isPending = delivery.status === 'pending'

  const customerName  = delivery.customer?.user?.name  ?? '—'
  const customerPhone = delivery.customer?.user?.phone ?? '—'
  const address       = delivery.customer?.address     ?? ''
  const initials      = customerName.charAt(0).toUpperCase()

  // Subscription (what customer should get)
  const subCow = Number(delivery.cow_liters ?? 0)
  const subBuf = Number(delivery.buffalo_liters ?? 0)
  // Customers who take buffalo daily see the buffalo box first
  const bufFirst = subBuf > 0

  // What employee is entering
  const entCow = Number(cowInput)     || 0
  const entBuf = Number(buffaloInput) || 0

  const cowOver = entCow > remainingCow
  const bufOver = entBuf > remainingBuffalo
  const noStock = isPending && (remainingCow <= 0 && subCow > 0) && (remainingBuffalo <= 0 && subBuf > 0)
  const anyOver = cowOver || bufOver
  const canDeliver = (entCow + entBuf) > 0 && !cowOver && !bufOver

  const accent  = isDone ? C.green : isFailed ? C.red : anyOver ? C.orange : C.blue
  const accentL = isDone ? C.greenL : isFailed ? C.redL : anyOver ? C.orangeL : '#fff7ed'

  const handleDeliver = async () => {
    if ((entCow + entBuf) <= 0) { toast.warning(t('employeePanel.deliveries.toasts.enterLiters')); return }
    if (cowOver) { toast.error(t('employeePanel.deliveries.toasts.onlyCowRemaining', { n: remainingCow.toFixed(1) })); return }
    if (bufOver) { toast.error(t('employeePanel.deliveries.toasts.onlyBuffaloRemaining', { n: remainingBuffalo.toFixed(1) })); return }
    setLoading(true)
    try {
      await onMarkDelivered(delivery.id, { delivered_cow_liters: entCow, delivered_buffalo_liters: entBuf, notes })
      toast.success(t('employeePanel.deliveries.toasts.delivered', { name: customerName }))
    } catch (e) { toast.error(e.response?.data?.message || t('employeePanel.deliveries.toasts.failed')) }
    finally { setLoading(false) }
  }

  const handleFail = async () => {
    if (!failNote.trim()) { toast.warning(t('employeePanel.deliveries.toasts.enterReason')); return }
    setLoading(true)
    try {
      await onMarkFailed(delivery.id, { notes: failNote })
      toast.info(t('employeePanel.deliveries.toasts.markedFailed'))
    } catch (e) { toast.error(e.response?.data?.message || t('employeePanel.deliveries.toasts.failed')) }
    finally { setLoading(false); setShowFail(false) }
  }

  const openEdit = () => {
    setEditCow(String(delivery.delivered_cow_liters ?? 0))
    setEditBuf(String(delivery.delivered_buffalo_liters ?? 0))
    setEditNotes(delivery.notes ?? '')
    setShowEdit(true)
  }

  const handleSaveEdit = async () => {
    setLoading(true)
    try {
      const payload = { notes: editNotes }
      if (isDone) {
        payload.delivered_cow_liters     = Number(editCow) || 0
        payload.delivered_buffalo_liters = Number(editBuf) || 0
      }
      await onUpdate(delivery.id, payload)
      toast.success(t('employeePanel.deliveries.toasts.updated'))
      setShowEdit(false)
    } catch (e) { toast.error(e.response?.data?.message || t('employeePanel.deliveries.toasts.updateFailed')) }
    finally { setLoading(false) }
  }

  const handleReopen = async () => {
    setLoading(true)
    try {
      await onUpdate(delivery.id, { reopen: true })
      toast.success(t('employeePanel.deliveries.toasts.reopened'))
      setShowEdit(false)
    } catch (e) { toast.error(e.response?.data?.message || t('employeePanel.deliveries.toasts.reopenFailed')) }
    finally { setLoading(false) }
  }

  const fmtTime = (s) => {
    if (!s) return '—'
    const d = new Date(s.includes('Z') || s.includes('+') ? s : s.trim().replace(' ', 'T') + 'Z')
    return d.toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit' })
  }

  return (
    <div style={{ background: '#fff', borderRadius: 18, marginBottom: 14, overflow: 'hidden', boxShadow: '0 2px 12px rgba(0,0,0,0.07)', borderLeft: `4px solid ${accent}` }}>

      {/* ── Customer info row ── */}
      <div style={{ padding: '14px 16px 10px', display: 'flex', alignItems: 'center', gap: 12 }}>
        <div style={{ width: 46, height: 46, borderRadius: 14, flexShrink: 0, background: isDone ? C.green : isFailed ? C.red : C.blue, display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#fff', fontWeight: 800, fontSize: 18, boxShadow: `0 4px 12px ${accent}40` }}>
          {isDone ? <i className="bi bi-check2" style={{ fontSize: 22 }}></i>
            : isFailed ? <i className="bi bi-x-lg" style={{ fontSize: 18 }}></i>
            : initials}
        </div>
        <div style={{ flex: 1, minWidth: 0 }}>
          <div style={{ fontWeight: 700, fontSize: 15, color: '#1e293b', marginBottom: 2 }}>{customerName}</div>
          <div style={{ fontSize: 12, color: C.slate, display: 'flex', alignItems: 'center', gap: 6, flexWrap: 'wrap' }}>
            <span><i className="bi bi-telephone" style={{ marginRight: 3 }}></i>{customerPhone}</span>
            {address && <><span style={{ color: '#cbd5e1' }}>·</span><span><i className="bi bi-geo-alt" style={{ marginRight: 3 }}></i>{address}</span></>}
            <NavigateButton customer={delivery.customer} compact />
          </div>
        </div>
        {/* Subscription badges */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: 3, alignItems: 'flex-end', flexShrink: 0 }}>
          {subCow > 0 && (
            <span style={{ order: bufFirst ? 2 : 1, fontSize: 11, fontWeight: 700, background: C.cowL, color: C.cow, border: `1px solid ${C.cow}40`, borderRadius: 8, padding: '2px 7px' }}>
              {t('employeePanel.deliveries.litersCow', { n: subCow })}
            </span>
          )}
          {subBuf > 0 && (
            <span style={{ order: bufFirst ? 1 : 2, fontSize: 11, fontWeight: 700, background: C.bufL, color: C.buf, border: `1px solid ${C.buf}40`, borderRadius: 8, padding: '2px 7px' }}>
              {t('employeePanel.deliveries.litersBuffalo', { n: subBuf })}
            </span>
          )}
          <div style={{ display: 'inline-block', marginTop: 2, padding: '2px 8px', borderRadius: 20, fontSize: 11, fontWeight: 700, background: accentL, color: accent }}>
            {isDone ? t('employeePanel.deliveries.status.done') : isFailed ? t('employeePanel.deliveries.status.failed') : t('employeePanel.deliveries.status.pending')}
          </div>
        </div>
      </div>

      {/* ── Completed info ── */}
      {isDone && !showEdit && (
        <div style={{ margin: '0 16px 14px', background: C.greenL, borderRadius: 12, padding: '10px 14px', display: 'flex', alignItems: 'center', gap: 10 }}>
          <div style={{ width: 32, height: 32, background: C.green, borderRadius: 10, display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
            <i className="bi bi-check2-all" style={{ color: '#fff', fontSize: 16 }}></i>
          </div>
          <div style={{ flex: 1 }}>
            <div style={{ fontWeight: 700, fontSize: 13, color: C.green, display: 'flex', gap: 8 }}>
              {Number(delivery.delivered_cow_liters) > 0 && (
                <span style={{ order: bufFirst ? 2 : 1, background: C.cowL, color: C.cow, borderRadius: 6, padding: '1px 7px', fontSize: 12 }}>
                  {t('employeePanel.deliveries.litersCow', { n: delivery.delivered_cow_liters })}
                </span>
              )}
              {Number(delivery.delivered_buffalo_liters) > 0 && (
                <span style={{ order: bufFirst ? 1 : 2, background: C.bufL, color: C.buf, borderRadius: 6, padding: '1px 7px', fontSize: 12 }}>
                  {t('employeePanel.deliveries.litersBuffalo', { n: delivery.delivered_buffalo_liters })}
                </span>
              )}
              <span style={{ color: '#065f46' }}>{t('employeePanel.deliveries.totalLiters', { n: delivery.delivered_liters })}</span>
            </div>
            <div style={{ fontSize: 11, color: '#065f46', marginTop: 2 }}>
              {t('employeePanel.deliveries.at', { time: fmtTime(delivery.delivered_at) })}{delivery.notes && ` · ${delivery.notes}`}
            </div>
          </div>
          {isToday && (
            <button onClick={openEdit} title={t('employeePanel.deliveries.editDelivery')} style={{ width: 32, height: 32, borderRadius: 8, border: '1.5px solid #6ee7b7', background: '#fff', color: C.green, cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
              <i className="bi bi-pencil-square" style={{ fontSize: 14 }}></i>
            </button>
          )}
        </div>
      )}

      {/* ── Edit form (completed) ── */}
      {isDone && showEdit && (
        <div style={{ background: '#f0fdf4', borderTop: '1px solid #bbf7d0', padding: '14px 16px' }}>
          <div style={{ fontSize: 12, fontWeight: 700, color: C.green, marginBottom: 10 }}>
            <i className="bi bi-pencil-square me-1"></i>{t('employeePanel.deliveries.editDelivery')}
          </div>
          <div style={{ display: 'flex', gap: 8, marginBottom: 8 }}>
            <div style={{ order: bufFirst ? 2 : 1, flex: 1, minWidth: 0 }}>
              <div style={{ fontSize: 10, fontWeight: 800, color: C.cow, marginBottom: 4, textTransform: 'uppercase' }}>{t('employeePanel.deliveries.cowL')}</div>
              <div style={{ display: 'flex', alignItems: 'center' }}>
                <button onClick={() => setEditCow(p => String(Math.max(0, Number(p) - 0.5)))}
                  style={{ width: 36, height: 42, border: `1.5px solid ${C.cow}50`, borderRight: 'none', borderRadius: '8px 0 0 8px', background: C.cowL, color: C.cow, fontSize: 18, fontWeight: 700, cursor: 'pointer' }}>−</button>
                <input type="number" step="0.5" min="0" value={editCow} onChange={e => setEditCow(e.target.value)}
                  style={{ flex: 1, height: 42, border: `1.5px solid ${C.cow}50`, borderLeft: 'none', borderRight: 'none', textAlign: 'center', fontSize: 16, fontWeight: 800, color: '#1e293b', background: '#fff', outline: 'none', minWidth: 0 }} />
                <button onClick={() => setEditCow(p => String(Number(p) + 0.5))}
                  style={{ width: 36, height: 42, border: `1.5px solid ${C.cow}50`, borderLeft: 'none', borderRadius: '0 8px 8px 0', background: C.cowL, color: C.cow, fontSize: 18, fontWeight: 700, cursor: 'pointer' }}>+</button>
              </div>
            </div>
            <div style={{ order: bufFirst ? 1 : 2, flex: 1, minWidth: 0 }}>
              <div style={{ fontSize: 10, fontWeight: 800, color: C.buf, marginBottom: 4, textTransform: 'uppercase' }}>{t('employeePanel.deliveries.buffaloL')}</div>
              <div style={{ display: 'flex', alignItems: 'center' }}>
                <button onClick={() => setEditBuf(p => String(Math.max(0, Number(p) - 0.5)))}
                  style={{ width: 36, height: 42, border: `1.5px solid ${C.buf}50`, borderRight: 'none', borderRadius: '8px 0 0 8px', background: C.bufL, color: C.buf, fontSize: 18, fontWeight: 700, cursor: 'pointer' }}>−</button>
                <input type="number" step="0.5" min="0" value={editBuf} onChange={e => setEditBuf(e.target.value)}
                  style={{ flex: 1, height: 42, border: `1.5px solid ${C.buf}50`, borderLeft: 'none', borderRight: 'none', textAlign: 'center', fontSize: 16, fontWeight: 800, color: '#1e293b', background: '#fff', outline: 'none', minWidth: 0 }} />
                <button onClick={() => setEditBuf(p => String(Number(p) + 0.5))}
                  style={{ width: 36, height: 42, border: `1.5px solid ${C.buf}50`, borderLeft: 'none', borderRadius: '0 8px 8px 0', background: C.bufL, color: C.buf, fontSize: 18, fontWeight: 700, cursor: 'pointer' }}>+</button>
              </div>
            </div>
          </div>
          <div style={{ marginBottom: 10 }}>
            <div style={{ fontSize: 10, fontWeight: 800, color: C.slate, marginBottom: 4, textTransform: 'uppercase' }}>{t('employeePanel.deliveries.note')}</div>
            <input type="text" value={editNotes} onChange={e => setEditNotes(e.target.value)} placeholder={t('employeePanel.deliveries.optionalPlaceholder')}
              style={{ width: '100%', height: 38, border: '1.5px solid #bbf7d0', borderRadius: 8, padding: '0 10px', fontSize: 13, background: '#fff', outline: 'none', boxSizing: 'border-box' }} />
          </div>
          <div style={{ display: 'flex', gap: 8 }}>
            <button onClick={handleSaveEdit} disabled={loading}
              style={{ flex: 1, height: 40, borderRadius: 10, border: 'none', background: `linear-gradient(135deg, ${C.green}, #10b981)`, color: '#fff', fontWeight: 700, fontSize: 13, cursor: 'pointer' }}>
              {loading ? t('employeePanel.deliveries.saving') : <><i className="bi bi-check2-circle me-1"></i>{t('employeePanel.deliveries.save')}</>}
            </button>
            <button onClick={() => setShowEdit(false)} disabled={loading}
              style={{ flex: 1, height: 40, borderRadius: 10, border: '1.5px solid #e2e8f0', background: '#fff', color: C.slate, fontWeight: 600, fontSize: 13, cursor: 'pointer' }}>
              {t('employeePanel.deliveries.cancel')}
            </button>
          </div>
        </div>
      )}

      {/* ── Failed info ── */}
      {isFailed && !showEdit && (
        <div style={{ margin: '0 16px 14px', background: C.redL, borderRadius: 12, padding: '10px 14px', display: 'flex', alignItems: 'center', gap: 10 }}>
          <i className="bi bi-x-circle-fill" style={{ color: C.red, fontSize: 20, flexShrink: 0 }}></i>
          <div style={{ fontSize: 13, color: C.red, flex: 1 }}>{t('employeePanel.deliveries.deliveryFailed')}{delivery.notes ? ` — ${delivery.notes}` : ''}</div>
          {isToday && (
            <button onClick={openEdit} title={t('employeePanel.deliveries.editReopen')} style={{ width: 32, height: 32, borderRadius: 8, border: '1.5px solid #fca5a5', background: '#fff', color: C.red, cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
              <i className="bi bi-pencil-square" style={{ fontSize: 14 }}></i>
            </button>
          )}
        </div>
      )}

      {/* ── Edit form (failed) ── */}
      {isFailed && showEdit && (
        <div style={{ background: '#fff5f5', borderTop: '1px solid #fecaca', padding: '14px 16px' }}>
          <div style={{ fontSize: 12, fontWeight: 700, color: C.red, marginBottom: 8 }}>
            <i className="bi bi-pencil-square me-1"></i>{t('employeePanel.deliveries.editFailureReason')}
          </div>
          <input type="text" value={editNotes} onChange={e => setEditNotes(e.target.value)} placeholder={t('employeePanel.deliveries.updateReasonPlaceholder')} autoFocus
            style={{ width: '100%', height: 40, border: '1.5px solid #fca5a5', borderRadius: 10, padding: '0 12px', fontSize: 13, background: '#fff', outline: 'none', boxSizing: 'border-box', marginBottom: 10 }} />
          <div style={{ display: 'flex', gap: 8 }}>
            <button onClick={handleReopen} disabled={loading}
              style={{ flex: 1, height: 40, borderRadius: 10, border: 'none', background: `linear-gradient(135deg, ${C.blue}, ${C.blueL})`, color: '#fff', fontWeight: 700, fontSize: 12, cursor: 'pointer' }}>
              {loading ? t('employeePanel.deliveries.saving') : <><i className="bi bi-arrow-counterclockwise me-1"></i>{t('employeePanel.deliveries.reopen')}</>}
            </button>
            <button onClick={handleSaveEdit} disabled={loading}
              style={{ flex: 1, height: 40, borderRadius: 10, border: 'none', background: `linear-gradient(135deg, ${C.red}, #ef4444)`, color: '#fff', fontWeight: 700, fontSize: 12, cursor: 'pointer' }}>
              {loading ? t('employeePanel.deliveries.saving') : <><i className="bi bi-save me-1"></i>{t('employeePanel.deliveries.save')}</>}
            </button>
            <button onClick={() => setShowEdit(false)} disabled={loading}
              style={{ flex: 1, height: 40, borderRadius: 10, border: '1.5px solid #e2e8f0', background: '#fff', color: C.slate, fontWeight: 600, fontSize: 12, cursor: 'pointer' }}>{t('employeePanel.deliveries.cancel')}</button>
          </div>
        </div>
      )}

      {/* ── Pending action area ── */}
      {isPending && !showFail && (
        <div style={{ background: '#fffcf8', borderTop: '1px solid #e8f0fe', padding: '14px 16px' }}>

          {/* Per-type remaining chips — shown for both types regardless of the
              customer's usual subscription, so an employee can deliver
              whichever milk the customer actually wants that day.
              Buffalo comes first for customers who take buffalo daily. */}
          <div style={{ display: 'flex', gap: 6, marginBottom: 12 }}>
            <div style={{ order: bufFirst ? 2 : 1, flex: 1, display: 'flex', alignItems: 'center', gap: 6, background: remainingCow <= 0 ? C.redL : C.cowL, borderRadius: 8, padding: '6px 10px', border: `1px solid ${remainingCow <= 0 ? '#fca5a5' : C.cow + '40'}` }}>
              <i className="bi bi-droplet-fill" style={{ color: remainingCow <= 0 ? C.red : C.cow, fontSize: 12 }}></i>
              <span style={{ fontSize: 11, fontWeight: 600, color: remainingCow <= 0 ? C.red : C.cow }}>
                {remainingCow <= 0 ? t('employeePanel.deliveries.noCowLeft') : t('employeePanel.deliveries.cowLeft', { n: remainingCow.toFixed(1) })}
              </span>
            </div>
            <div style={{ order: bufFirst ? 1 : 2, flex: 1, display: 'flex', alignItems: 'center', gap: 6, background: remainingBuffalo <= 0 ? C.redL : C.bufL, borderRadius: 8, padding: '6px 10px', border: `1px solid ${remainingBuffalo <= 0 ? '#fca5a5' : C.buf + '40'}` }}>
              <i className="bi bi-droplet-fill" style={{ color: remainingBuffalo <= 0 ? C.red : C.buf, fontSize: 12 }}></i>
              <span style={{ fontSize: 11, fontWeight: 600, color: remainingBuffalo <= 0 ? C.red : C.buf }}>
                {remainingBuffalo <= 0 ? t('employeePanel.deliveries.noBuffaloLeft') : t('employeePanel.deliveries.buffaloLeft', { n: remainingBuffalo.toFixed(1) })}
              </span>
            </div>
          </div>

          {/* Cow + Buffalo inputs — always both, so the employee can switch or
              add the other type for this delivery even if it's not what the
              customer normally subscribes to. Buffalo comes first for
              customers who take buffalo daily. */}
          <div style={{ display: 'flex', gap: 8, marginBottom: 8 }}>
            <div style={{ order: bufFirst ? 2 : 1, flex: 1, minWidth: 0 }}>
              <MilkStepper label={t('employeePanel.deliveries.cow')} value={cowInput} onChange={v => onCowChange(delivery.id, v)}
                color={C.cow} colorL={C.cowL} border={C.cow + '60'} remaining={remainingCow} />
            </div>
            <div style={{ order: bufFirst ? 1 : 2, flex: 1, minWidth: 0 }}>
              <MilkStepper label={t('employeePanel.deliveries.buffalo')} value={buffaloInput} onChange={v => onBuffaloChange(delivery.id, v)}
                color={C.buf} colorL={C.bufL} border={C.buf + '60'} remaining={remainingBuffalo} />
            </div>
          </div>
          {/* Note — full width on its own row */}
          <div style={{ marginBottom: 12 }}>
            <div style={{ fontSize: 10, fontWeight: 800, color: C.slate, marginBottom: 4, textTransform: 'uppercase', letterSpacing: 0.5 }}>{t('employeePanel.deliveries.note')}</div>
            <input type="text" value={notes} onChange={e => setNotes(e.target.value)} placeholder={t('employeePanel.deliveries.optionalPlaceholder')}
              style={{ width: '100%', height: 40, border: '1.5px solid #ffedd5', borderRadius: 8, padding: '0 10px', fontSize: 13, color: '#1e293b', background: '#fff', outline: 'none', boxSizing: 'border-box' }} />
          </div>

          {/* Action buttons */}
          <div style={{ display: 'flex', gap: 10 }}>
            <button onClick={handleDeliver} disabled={loading || !canDeliver}
              style={{ flex: 1, height: 46, borderRadius: 12, border: 'none', background: !canDeliver ? '#94a3b8' : `linear-gradient(135deg, ${C.green}, #10b981)`, color: '#fff', fontWeight: 700, fontSize: 14, cursor: !canDeliver ? 'not-allowed' : 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 8, boxShadow: !canDeliver ? 'none' : '0 4px 14px rgba(5,150,105,0.35)', transition: 'all 0.2s' }}>
              {loading
                ? <><span className="spinner-border spinner-border-sm"></span> {t('employeePanel.deliveries.saving')}</>
                : !canDeliver
                ? <><i className="bi bi-slash-circle"></i> {t('employeePanel.deliveries.enterLitres')}</>
                : <><i className="bi bi-check2-circle" style={{ fontSize: 18 }}></i> {t('employeePanel.deliveries.markDelivered')}</>}
            </button>
            <button onClick={() => setShowFail(true)} disabled={loading}
              style={{ width: 46, height: 46, borderRadius: 12, border: '2px solid #fca5a5', background: '#fff7f7', color: C.red, fontSize: 18, cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
              <i className="bi bi-x-circle"></i>
            </button>
          </div>
        </div>
      )}

      {/* ── Fail reason form ── */}
      {isPending && showFail && (
        <div style={{ background: '#fff5f5', borderTop: '1px solid #fecaca', padding: '14px 16px' }}>
          <div style={{ fontSize: 12, fontWeight: 700, color: C.red, marginBottom: 8, display: 'flex', alignItems: 'center', gap: 6 }}>
            <i className="bi bi-exclamation-triangle-fill"></i> {t('employeePanel.deliveries.whyCouldntDeliver')}
          </div>
          <input type="text" value={failNote} onChange={e => setFailNote(e.target.value)} autoFocus
            placeholder={t('employeePanel.deliveries.failReasonPlaceholder')}
            style={{ width: '100%', height: 44, border: '1.5px solid #fca5a5', borderRadius: 10, padding: '0 12px', fontSize: 13, background: '#fff', outline: 'none', marginBottom: 10, boxSizing: 'border-box' }} />
          <div style={{ display: 'flex', gap: 10 }}>
            <button onClick={handleFail} disabled={loading}
              style={{ flex: 1, height: 44, borderRadius: 10, border: 'none', background: `linear-gradient(135deg, ${C.red}, #ef4444)`, color: '#fff', fontWeight: 700, fontSize: 14, cursor: 'pointer', boxShadow: '0 4px 12px rgba(220,38,38,0.3)' }}>
              {loading ? t('employeePanel.deliveries.saving') : t('employeePanel.deliveries.confirmFailed')}
            </button>
            <button onClick={() => setShowFail(false)}
              style={{ flex: 1, height: 44, borderRadius: 10, border: '1.5px solid #e2e8f0', background: '#fff', color: C.slate, fontWeight: 600, fontSize: 14, cursor: 'pointer' }}>
              {t('employeePanel.deliveries.cancel')}
            </button>
          </div>
        </div>
      )}

      {/* ── Extra products (ghee, paneer…) for this customer ── */}
      {productSlot}

    </div>
  )
}

/* ── Main Page ─────────────────────────────────────────────── */
export default function DeliveriesPage() {
  const { t } = useTranslation()
  const [date, setDate]       = useState(format(new Date(), 'yyyy-MM-dd'))
  const [cowInputs, setCowInputs]       = useState({})   // { delivery_id: string }
  const [bufInputs, setBufInputs]       = useState({})   // { delivery_id: string }
  const queryClient = useQueryClient()

  const { data, isLoading } = useQuery({
    queryKey: ['employee-deliveries', date],
    queryFn: () => employeePortalApi.allocation({ date }).then(r => r.data),
    refetchInterval: 30000,

  })

  // until the employee types something, each pending card shows the customer's regular (planned) litres
  const planned   = (v) => (Number(v) > 0 ? String(Number(v)) : '')
  const cowValue  = (d) => cowInputs[d.id] ?? planned(d.cow_liters)
  const bufValue  = (d) => bufInputs[d.id] ?? planned(d.buffalo_liters)

  // ── 'Deliver all': mark every pending card delivered with the litres shown in its boxes
  const [confirmAll, setConfirmAll] = useState(false)
  const [deliveringAll, setDeliveringAll] = useState(false)
  const deliverAll = async (list) => {
    setDeliveringAll(true)
    let ok = 0
    const failed = []
    for (const d of list) {   // one by one, so the server's stock check sees each previous delivery
      try {
        await employeePortalApi.markDelivered(d.id, { delivered_cow_liters: Number(cowValue(d)) || 0, delivered_buffalo_liters: Number(bufValue(d)) || 0, notes: null })
        ok++
      } catch (e) {
        failed.push(`${d.customer?.user?.name ?? '#' + d.id}: ${e.response?.data?.message || 'failed'}`)
      }
    }
    setDeliveringAll(false)
    setConfirmAll(false)
    queryClient.invalidateQueries({ queryKey: ['employee-deliveries', date] })
    if (ok) toast.success(t('employeePanel.deliveries.allDone', { n: ok }))
    if (failed.length) toast.error(failed.join(' · '), { autoClose: 8000 })
  }

  const handleCowChange = useCallback((id, val) => setCowInputs(prev => ({ ...prev, [id]: val })), [])
  const handleBufChange = useCallback((id, val) => setBufInputs(prev => ({ ...prev, [id]: val })), [])

  const deliverMutation = useMutation({
    mutationFn: ({ id, payload }) => employeePortalApi.markDelivered(id, payload),
    onSuccess: () => queryClient.invalidateQueries(['employee-deliveries', date]),
  })
  const failMutation = useMutation({
    mutationFn: ({ id, payload }) => employeePortalApi.markFailed(id, payload),
    onSuccess: () => queryClient.invalidateQueries(['employee-deliveries', date]),
  })
  const updateMutation = useMutation({
    mutationFn: ({ id, payload }) => employeePortalApi.updateDelivery(id, payload),
    onSuccess: () => queryClient.invalidateQueries(['employee-deliveries', date]),
  })

  // ── extra products given today (added to each customer's monthly bill)
  const { data: salesData } = useQuery({
    queryKey: ['employee-product-sales', date],
    queryFn: () => employeePortalApi.productSales({ date }).then(r => r.data),
  })
  const refreshSales = () => queryClient.invalidateQueries({ queryKey: ['employee-product-sales', date] })
  const addSale    = async (payload) => { await employeePortalApi.addProductSale(payload); refreshSales() }
  const removeSale = async (id)      => { await employeePortalApi.removeProductSale(id); refreshSales() }
  const [anyCustomer, setAnyCustomer] = useState('')
  const { data: myCustomers } = useQuery({
    queryKey: ['employee-customers-list'],
    queryFn: () => employeePortalApi.customers().then(r => (r.data?.lines ?? r.data ?? []).flatMap(l => l.customers ?? [])),
    staleTime: 5 * 60 * 1000,
  })
  const salesByCustomer = (salesData?.sales ?? []).reduce((m, s) => ((m[s.customer_id] ??= []).push(s), m), {})
  // employees can add products for today and the previous 7 days
  const canAddProducts = (() => {
    const days = (new Date(format(new Date(), 'yyyy-MM-dd')) - new Date(date)) / 86400000
    return days >= 0 && days <= 7
  })()
  const productSlot = (d) => (
    <CustomerProducts
      customerId={d.customer_id}
      customerName={d.customer?.user?.name ?? ''}
      sales={salesByCustomer[d.customer_id] ?? []}
      date={date}
      canAdd={canAddProducts}
      onAdd={addSale}
      onRemove={removeSale}
    />
  )

  const isToday    = date === format(new Date(), 'yyyy-MM-dd')
  const deliveries = data?.deliveries ?? []
  const pending    = deliveries.filter(d => d.status === 'pending')
  const completed  = deliveries.filter(d => d.status === 'completed')
  const failed     = deliveries.filter(d => d.status === 'failed')
  const cancelledDays = deliveries.filter(d => d.status === 'skipped')   // cancelled by admin — no milk today

  const allocCow    = Number(data?.allocated_cow    ?? 0)
  const allocBuf    = Number(data?.allocated_buffalo ?? 0)
  const allocTotal  = Number(data?.allocated_liters  ?? 0)
  const delivCow    = Number(data?.delivered_cow    ?? 0)
  const delivBuf    = Number(data?.delivered_buffalo ?? 0)
  const delivTotal  = Number(data?.delivered_liters  ?? 0)
  const remCow      = Number(data?.remaining_cow    ?? 0)
  const remBuf      = Number(data?.remaining_buffalo ?? 0)

  const pct         = allocTotal > 0 ? Math.min(100, Math.round((delivTotal / allocTotal) * 100)) : 0
  const progressColor = pct === 100 ? C.green : C.blue

  return (
    <div style={{ maxWidth: 540, margin: '0 auto' }}>

      {/* ── Header ── */}
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 16 }}>
        <div>
          <div style={{ fontWeight: 800, fontSize: 20, color: '#1e293b' }}>{t('employeePanel.deliveries.myDeliveries')}</div>
          <div style={{ fontSize: 12, color: C.slate, marginTop: 2 }}>{format(new Date(date + 'T00:00:00'), 'EEE, dd MMM yyyy')}</div>
        </div>
        <input type="date" value={date}
          onChange={e => { setDate(e.target.value); setCowInputs({}); setBufInputs({}) }}
          style={{ border: '1.5px solid #ffedd5', borderRadius: 10, padding: '6px 10px', fontSize: 13, color: '#1e293b', background: '#fff', outline: 'none', cursor: 'pointer' }} />
      </div>

      {/* ── Progress card ── */}
      <div style={{ background: `linear-gradient(135deg, ${C.blue} 0%, ${C.blueL} 100%)`, borderRadius: 20, padding: '18px', marginBottom: 16, boxShadow: '0 8px 32px rgba(154,52,18,0.25)' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 16 }}>
          <div style={{ position: 'relative', flexShrink: 0 }}>
            <RingProgress pct={pct} size={84} stroke={9} color={pct === 100 ? '#34d399' : '#fff'} />
            <div style={{ position: 'absolute', inset: 0, display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center' }}>
              <div style={{ fontSize: 17, fontWeight: 900, color: '#fff', lineHeight: 1 }}>{pct}%</div>
              <div style={{ fontSize: 10, color: 'rgba(255,255,255,0.7)' }}>{t('employeePanel.deliveries.done')}</div>
            </div>
          </div>
          <div style={{ flex: 1 }}>
            {/* Cow row */}
            {allocCow > 0 && (
              <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 6 }}>
                <span style={{ fontSize: 11, color: 'rgba(255,255,255,0.7)', width: 50, flexShrink: 0 }}>🐄 {t('employeePanel.deliveries.cow')}</span>
                <div style={{ flex: 1, background: 'rgba(255,255,255,0.2)', borderRadius: 4, height: 5 }}>
                  <div style={{ height: 5, borderRadius: 4, width: `${Math.min(100, allocCow > 0 ? (delivCow / allocCow) * 100 : 0)}%`, background: '#fde68a', transition: 'width 0.6s ease' }} />
                </div>
                <span style={{ fontSize: 11, color: '#fde68a', fontWeight: 700, minWidth: 70, textAlign: 'right' }}>{delivCow.toFixed(1)} / {allocCow.toFixed(1)} L</span>
              </div>
            )}
            {/* Buffalo row */}
            {allocBuf > 0 && (
              <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 8 }}>
                <span style={{ fontSize: 11, color: 'rgba(255,255,255,0.7)', width: 50, flexShrink: 0 }}>🐃 {t('employeePanel.deliveries.buf')}</span>
                <div style={{ flex: 1, background: 'rgba(255,255,255,0.2)', borderRadius: 4, height: 5 }}>
                  <div style={{ height: 5, borderRadius: 4, width: `${Math.min(100, allocBuf > 0 ? (delivBuf / allocBuf) * 100 : 0)}%`, background: '#c4b5fd', transition: 'width 0.6s ease' }} />
                </div>
                <span style={{ fontSize: 11, color: '#c4b5fd', fontWeight: 700, minWidth: 70, textAlign: 'right' }}>{delivBuf.toFixed(1)} / {allocBuf.toFixed(1)} L</span>
              </div>
            )}
            <div style={{ background: 'rgba(255,255,255,0.2)', borderRadius: 4, height: 6 }}>
              <div style={{ height: 6, borderRadius: 4, width: `${pct}%`, background: pct === 100 ? '#34d399' : '#fff', transition: 'width 0.6s ease' }} />
            </div>
            <div style={{ display: 'flex', justifyContent: 'space-between', marginTop: 4 }}>
              <span style={{ fontSize: 11, color: 'rgba(255,255,255,0.7)' }}>{t('employeePanel.deliveries.total', { paid: delivTotal.toFixed(1), of: allocTotal.toFixed(1) })}</span>
              <span style={{ fontSize: 11, color: 'rgba(255,255,255,0.7)' }}>{t('employeePanel.deliveries.litersLeft', { n: allocTotal > 0 ? (allocTotal - delivTotal).toFixed(1) : 0 })}</span>
            </div>
          </div>
        </div>
      </div>

      {/* ── Summary chips ── */}
      <div style={{ display: 'flex', gap: 8, marginBottom: 20 }}>
        {[
          { icon: 'bi-people-fill', label: t('employeePanel.deliveries.total_'), value: deliveries.length, color: C.blue, bg: '#fff7ed' },
          { icon: 'bi-check2-all', label: t('employeePanel.deliveries.done'), value: completed.length, color: C.green, bg: C.greenL },
          { icon: 'bi-hourglass-split', label: t('employeePanel.deliveries.status.pending'), value: pending.length, color: C.orange, bg: C.orangeL },
        ].map(s => (
          <div key={s.label} style={{ background: s.bg, borderRadius: 14, padding: '10px 14px', display: 'flex', alignItems: 'center', gap: 8, flex: 1 }}>
            <div style={{ width: 32, height: 32, borderRadius: 10, background: s.color, display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
              <i className={`bi ${s.icon}`} style={{ color: '#fff', fontSize: 14 }}></i>
            </div>
            <div>
              <div style={{ fontSize: 18, fontWeight: 800, color: '#1e293b', lineHeight: 1 }}>{s.value}</div>
              <div style={{ fontSize: 11, color: C.slate, marginTop: 2 }}>{s.label}</div>
            </div>
          </div>
        ))}
      </div>

      {/* ── Extra products for any customer (also those without a milk delivery today) ── */}
      {canAddProducts && (myCustomers?.length ?? 0) > 0 && (
        <div style={{ background: '#fff', borderRadius: 18, marginBottom: 16, overflow: 'hidden', boxShadow: '0 2px 12px rgba(0,0,0,0.07)', borderLeft: '4px solid #f97316' }}>
          <div style={{ padding: '12px 16px 0', display: 'flex', alignItems: 'center', gap: 10, flexWrap: 'wrap' }}>
            <label htmlFor="any-customer" style={{ fontSize: 13, fontWeight: 700, color: '#1e293b' }}>
              <i className="bi bi-basket2-fill me-1" style={{ color: '#c2410c' }}></i>{t('employeePanel.products.add')}
            </label>
            <select id="any-customer" value={anyCustomer} onChange={e => setAnyCustomer(e.target.value)}
              style={{ flex: 1, minWidth: 160, height: 38, border: '1.5px solid #fed7aa', borderRadius: 10, padding: '0 10px', fontSize: 13, background: '#fff' }}>
              <option value="">— {t('employeePanel.products.chooseCustomer')} —</option>
              {myCustomers.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}
            </select>
            {(salesData?.total_amount ?? 0) > 0 && (
              <span style={{ fontSize: 12, color: '#64748b' }}>{t('employeePanel.products.today')}: <b style={{ color: '#c2410c' }}>₹{Number(salesData.total_amount).toLocaleString('en-IN')}</b></span>
            )}
          </div>
          {anyCustomer ? (
            <CustomerProducts key={anyCustomer}
              customerId={Number(anyCustomer)}
              customerName={myCustomers.find(c => String(c.id) === anyCustomer)?.name ?? ''}
              sales={salesByCustomer[anyCustomer] ?? []}
              date={date} canAdd onAdd={addSale} onRemove={removeSale} />
          ) : <div style={{ height: 12 }}></div>}
        </div>
      )}

      {/* ── Loading ── */}
      {isLoading && (
        <div style={{ textAlign: 'center', padding: '40px 0' }}>
          <div className="spinner-border" style={{ color: C.blue }}></div>
          <div style={{ marginTop: 12, color: C.slate, fontSize: 13 }}>{t('employeePanel.deliveries.loadingDeliveries')}</div>
        </div>
      )}

      {/* ── Empty ── */}
      {!isLoading && deliveries.length === 0 && (
        <div style={{ background: '#fff', borderRadius: 20, padding: '48px 24px', textAlign: 'center', boxShadow: '0 2px 12px rgba(0,0,0,0.06)' }}>
          <div style={{ fontSize: 56, marginBottom: 12 }}>📦</div>
          <div style={{ fontWeight: 700, fontSize: 17, color: '#1e293b', marginBottom: 6 }}>{t('employeePanel.deliveries.noDeliveries')}</div>
          {allocTotal > 0 ? (
            <div style={{ fontSize: 13, color: '#d97706', background: '#fef3c7', borderRadius: 10, padding: '10px 16px', marginTop: 8, border: '1px solid #fcd34d' }}>
              <i className="bi bi-exclamation-triangle-fill me-2"></i>
              {t('employeePanel.deliveries.allocatedNoDeliveries', { n: allocTotal.toFixed(1) })}
            </div>
          ) : (
            <div style={{ fontSize: 13, color: C.slate }}>{t('employeePanel.deliveries.noDeliveriesScheduled')}</div>
          )}
        </div>
      )}

      {/* ── Pending ── */}
      {!isLoading && pending.length > 0 && (
        <div style={{ marginBottom: 4 }}>
          <div style={{ fontSize: 11, fontWeight: 800, color: C.slate, textTransform: 'uppercase', letterSpacing: 1.2, marginBottom: 10, display: 'flex', alignItems: 'center', gap: 6 }}>
            <i className="bi bi-hourglass-split" style={{ color: C.orange }}></i>
            {t('employeePanel.deliveries.status.pending')} · {pending.length}
            {isToday && pending.length > 0 && !confirmAll && (
              <button type="button" onClick={() => setConfirmAll(true)}
                style={{ marginLeft: 'auto', border: 'none', borderRadius: 999, padding: '7px 14px', background: `linear-gradient(135deg, ${C.green}, #10b981)`, color: '#fff', fontWeight: 800, fontSize: 12.5, letterSpacing: 0.3, textTransform: 'none', boxShadow: '0 4px 12px rgba(5,150,105,0.3)', cursor: 'pointer' }}>
                <i className="bi bi-check2-all me-1"></i>{t('employeePanel.deliveries.deliverAll', { n: pending.length })}
              </button>
            )}
          </div>
          {confirmAll && (() => {
            const ready = pending.filter(d => (Number(cowValue(d)) || 0) + (Number(bufValue(d)) || 0) > 0)
            const empty = pending.length - ready.length
            const cowSum = ready.reduce((s, d) => s + (Number(cowValue(d)) || 0), 0)
            const bufSum = ready.reduce((s, d) => s + (Number(bufValue(d)) || 0), 0)
            const short = cowSum > remCow + 1e-9 || bufSum > remBuf + 1e-9
            return (
              <div style={{ background: '#fff', borderRadius: 16, padding: 14, marginBottom: 14, border: `1.5px solid ${short ? '#fca5a5' : '#a7f3d0'}`, boxShadow: '0 4px 16px rgba(0,0,0,0.06)' }}>
                <div style={{ fontWeight: 800, fontSize: 15, color: '#1e293b', marginBottom: 4 }}>
                  {t('employeePanel.deliveries.allConfirm', { n: ready.length })}
                </div>
                <div style={{ fontSize: 13, color: C.slate, marginBottom: 10 }}>
                  {cowSum > 0 && <span>🐄 {cowSum.toFixed(1)} L </span>}{bufSum > 0 && <span>🐃 {bufSum.toFixed(1)} L</span>}
                  {empty > 0 && <div>{t('employeePanel.deliveries.allSkipEmpty', { n: empty })}</div>}
                  {short && <div style={{ color: C.red, fontWeight: 700, marginTop: 4 }}>{t('employeePanel.deliveries.allNotEnough', { cow: remCow.toFixed(1), buf: remBuf.toFixed(1) })}</div>}
                </div>
                <div style={{ display: 'flex', gap: 8 }}>
                  <button type="button" disabled={deliveringAll || ready.length === 0 || short} onClick={() => deliverAll(ready)}
                    style={{ flex: 1, height: 44, borderRadius: 12, border: 'none', background: (ready.length === 0 || short) ? '#94a3b8' : `linear-gradient(135deg, ${C.green}, #10b981)`, color: '#fff', fontWeight: 800, fontSize: 14, cursor: 'pointer' }}>
                    {deliveringAll ? t('employeePanel.deliveries.saving') : <><i className="bi bi-check2-all me-1"></i>{t('employeePanel.deliveries.allYes')}</>}
                  </button>
                  <button type="button" disabled={deliveringAll} onClick={() => setConfirmAll(false)}
                    style={{ flex: 1, height: 44, borderRadius: 12, border: '1.5px solid #e2e8f0', background: '#fff', color: C.slate, fontWeight: 600, fontSize: 14, cursor: 'pointer' }}>
                    {t('employeePanel.deliveries.cancel')}
                  </button>
                </div>
                <div style={{ fontSize: 11.5, color: C.slate, marginTop: 8 }}>{t('employeePanel.deliveries.allHint')}</div>
              </div>
            )
          })()}
          {pending.map(d => {
            // Calculate remaining for this card excluding other pending inputs
            const othersCow = pending.filter(p => p.id !== d.id).reduce((s, p) => s + (Number(cowValue(p)) || 0), 0)
            const othersBuf = pending.filter(p => p.id !== d.id).reduce((s, p) => s + (Number(bufValue(p)) || 0), 0)
            const cardRemCow = Math.max(0, remCow - othersCow)
            const cardRemBuf = Math.max(0, remBuf - othersBuf)
            return (
              <DeliveryCard key={d.id} delivery={d}
                cowInput={cowValue(d)}
                buffaloInput={bufValue(d)}
                onCowChange={handleCowChange}
                onBuffaloChange={handleBufChange}
                remainingCow={cardRemCow}
                remainingBuffalo={cardRemBuf}
                onMarkDelivered={(id, p) => deliverMutation.mutateAsync({ id, payload: p })}
                onMarkFailed={(id, p) => failMutation.mutateAsync({ id, payload: p })}
                onUpdate={(id, p) => updateMutation.mutateAsync({ id, payload: p })}
                isToday={isToday}
                productSlot={productSlot(d)}
              />
            )
          })}
        </div>
      )}

      {/* ── Cancelled by admin (don't deliver) ── */}
      {!isLoading && cancelledDays.length > 0 && (
        <div style={{ marginBottom: 16 }}>
          <div style={{ fontSize: 11, fontWeight: 800, color: C.slate, textTransform: 'uppercase', letterSpacing: 1.2, marginBottom: 10, display: 'flex', alignItems: 'center', gap: 6 }}>
            <i className="bi bi-slash-circle" style={{ color: '#475569' }}></i>
            {t('employeePanel.deliveries.cancelledTitle')} · {cancelledDays.length}
          </div>
          {cancelledDays.map(d => (
            <div key={d.id} style={{ background: '#f8fafc', border: '1px dashed #cbd5e1', borderRadius: 14, padding: '10px 14px', marginBottom: 8, display: 'flex', alignItems: 'center', gap: 10 }}>
              <i className="bi bi-slash-circle" style={{ color: '#64748b', fontSize: 18 }}></i>
              <div style={{ flex: 1, minWidth: 0 }}>
                <div style={{ fontWeight: 700, color: '#334155', textDecoration: 'line-through' }}>{d.customer?.user?.name ?? '—'}</div>
                <div style={{ fontSize: 12, color: '#64748b' }}>{d.notes || t('employeePanel.deliveries.cancelledHint')}</div>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* ── Failed ── */}
      {!isLoading && failed.length > 0 && (
        <div style={{ marginBottom: 4 }}>
          <div style={{ fontSize: 11, fontWeight: 800, color: C.slate, textTransform: 'uppercase', letterSpacing: 1.2, marginBottom: 10, display: 'flex', alignItems: 'center', gap: 6 }}>
            <i className="bi bi-x-circle" style={{ color: C.red }}></i>
            {t('employeePanel.deliveries.status.failed')} · {failed.length}
          </div>
          {failed.map(d => (
            <DeliveryCard key={d.id} delivery={d}
              cowInput="" buffaloInput="" onCowChange={() => {}} onBuffaloChange={() => {}}
              remainingCow={0} remainingBuffalo={0}
              onMarkDelivered={() => {}} onMarkFailed={() => {}}
              onUpdate={(id, p) => updateMutation.mutateAsync({ id, payload: p })}
              isToday={isToday}
              productSlot={productSlot(d)}
            />
          ))}
        </div>
      )}

      {/* ── Completed ── */}
      {!isLoading && completed.length > 0 && (
        <div>
          <div style={{ fontSize: 11, fontWeight: 800, color: C.slate, textTransform: 'uppercase', letterSpacing: 1.2, marginBottom: 10, display: 'flex', alignItems: 'center', gap: 6 }}>
            <i className="bi bi-check2-all" style={{ color: C.green }}></i>
            {t('employeePanel.dashboard.completed')} · {completed.length}
          </div>
          {completed.map(d => (
            <DeliveryCard key={d.id} delivery={d}
              cowInput="" buffaloInput="" onCowChange={() => {}} onBuffaloChange={() => {}}
              remainingCow={0} remainingBuffalo={0}
              onMarkDelivered={() => {}} onMarkFailed={() => {}}
              onUpdate={(id, p) => updateMutation.mutateAsync({ id, payload: p })}
              isToday={isToday}
              productSlot={productSlot(d)}
            />
          ))}
        </div>
      )}

      <div style={{ height: 8 }}></div>
    </div>
  )
}
