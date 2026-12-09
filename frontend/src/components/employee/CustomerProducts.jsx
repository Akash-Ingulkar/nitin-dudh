import { useState } from 'react'
import { useQuery } from '@tanstack/react-query'
import { useTranslation } from 'react-i18next'
import { toast } from 'react-toastify'
import { productApi } from '../../services/api'

const C = { brand: '#c2410c', brandL: '#fff7ed', line: '#fed7aa', slate: '#64748b', ink: '#1e293b' }
const rupees = (v) => `₹${Number(v).toLocaleString('en-IN', { maximumFractionDigits: 2 })}`

/**
 * Extra products (ghee, paneer…) for one customer on one day, shown inside the delivery card.
 * Lists what was given and lets the employee add more; each entry is added to the monthly bill.
 */
export default function CustomerProducts({ customerId, customerName, sales, date, canAdd, onAdd, onRemove }) {
  const { t } = useTranslation()
  const [open, setOpen]       = useState(false)
  const [picked, setPicked]   = useState(null)
  const [qty, setQty]         = useState(1)
  const [saving, setSaving]   = useState(false)

  const { data: catalogue = [] } = useQuery({
    queryKey: ['public-products'],
    queryFn: () => productApi.publicList().then(r => r.data),
    staleTime: 5 * 60 * 1000,
    enabled: open,
  })

  // daily milk is billed per litre through deliveries, so it isn't offered here
  const products = catalogue.filter(p => p.category !== 'Milk')
  const total = sales.reduce((s, x) => s + Number(x.amount), 0)

  const close = () => { setOpen(false); setPicked(null); setQty(1) }

  const handleAdd = async () => {
    if (!picked || qty <= 0) return
    setSaving(true)
    try {
      await onAdd({ customer_id: customerId, product_id: picked.id, quantity: qty, sale_date: date })
      toast.success(t('employeePanel.products.added', { product: picked.name, customer: customerName }))
      close()
    } catch (e) {
      toast.error(e.response?.data?.message || t('employeePanel.deliveries.toasts.failed'))
    } finally { setSaving(false) }
  }

  const handleRemove = async (sale) => {
    try {
      await onRemove(sale.id)
      toast.info(t('employeePanel.products.removed'))
    } catch (e) {
      toast.error(e.response?.data?.message || t('employeePanel.deliveries.toasts.failed'))
    }
  }

  if (!canAdd && sales.length === 0) return null

  return (
    <div style={{ borderTop: `1px dashed ${C.line}`, background: '#fffcf8', padding: '10px 16px 12px' }}>
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 8, marginBottom: sales.length || open ? 8 : 0 }}>
        <div style={{ fontSize: 11, fontWeight: 800, color: C.brand, textTransform: 'uppercase', letterSpacing: 0.6 }}>
          <i className="bi bi-basket2-fill me-1"></i>{t('employeePanel.products.title')}
          {sales.length > 0 && <span style={{ color: C.slate, fontWeight: 700 }}> · {rupees(total)}</span>}
        </div>
        {canAdd && !open && (
          <button type="button" onClick={() => setOpen(true)}
            style={{ border: `1.5px solid ${C.line}`, background: '#fff', color: C.brand, borderRadius: 999, padding: '4px 12px', fontSize: 12.5, fontWeight: 700, cursor: 'pointer' }}>
            <i className="bi bi-plus-lg me-1"></i>{t('employeePanel.products.add')}
          </button>
        )}
      </div>

      {/* already given today */}
      {sales.length > 0 && (
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>
          {sales.map(s => (
            <span key={s.id} style={{ display: 'inline-flex', alignItems: 'center', gap: 6, background: C.brandL, border: `1px solid ${C.line}`, borderRadius: 999, padding: '3px 4px 3px 10px', fontSize: 12.5, color: C.ink }}>
              <b style={{ fontWeight: 700 }}>{s.product_name}</b>
              <span style={{ color: C.slate }}>× {Number(s.quantity)} · {rupees(s.amount)}</span>
              <button type="button" title={t('employeePanel.products.remove')} aria-label={t('employeePanel.products.remove')}
                onClick={() => handleRemove(s)}
                style={{ width: 22, height: 22, borderRadius: '50%', border: 'none', background: '#fff', color: '#dc2626', cursor: 'pointer', display: 'inline-flex', alignItems: 'center', justifyContent: 'center', fontSize: 12 }}>
                <i className="bi bi-x-lg"></i>
              </button>
            </span>
          ))}
        </div>
      )}

      {/* picker */}
      {open && (
        <div style={{ marginTop: 8, background: '#fff', border: `1.5px solid ${C.line}`, borderRadius: 14, padding: 12 }}>
          <div style={{ fontSize: 12.5, fontWeight: 700, color: C.ink, marginBottom: 8 }}>{t('employeePanel.products.choose')}</div>
          {products.length === 0 ? (
            <div style={{ fontSize: 12.5, color: C.slate }}>{t('employeePanel.products.notAvailable')}</div>
          ) : (
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(130px, 1fr))', gap: 6, maxHeight: 220, overflowY: 'auto' }}>
              {products.map(p => {
                const on = picked?.id === p.id
                return (
                  <button type="button" key={p.id} onClick={() => setPicked(p)}
                    style={{ textAlign: 'left', border: `1.5px solid ${on ? C.brand : '#e2e8f0'}`, background: on ? C.brandL : '#fff', borderRadius: 10, padding: '7px 9px', cursor: 'pointer' }}>
                    <div style={{ fontSize: 12.5, fontWeight: 700, color: C.ink, lineHeight: 1.2 }}>{p.name}</div>
                    <div style={{ fontSize: 11.5, color: C.slate }}>{rupees(p.price)} / {p.unit}</div>
                  </button>
                )
              })}
            </div>
          )}

          {picked && (
            <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginTop: 10, flexWrap: 'wrap' }}>
              <span style={{ fontSize: 12.5, color: C.slate }}>{t('employeePanel.products.qty')}</span>
              <div style={{ display: 'flex', alignItems: 'center' }}>
                <button type="button" onClick={() => setQty(q => Math.max(1, q - 1))}
                  style={{ width: 34, height: 36, border: `1.5px solid ${C.line}`, borderRight: 'none', borderRadius: '8px 0 0 8px', background: C.brandL, color: C.brand, fontSize: 18, fontWeight: 700, cursor: 'pointer' }}>−</button>
                <input type="number" min="1" step="1" value={qty} onChange={e => setQty(Math.max(0, Number(e.target.value)))}
                  aria-label={t('employeePanel.products.qty')}
                  style={{ width: 52, height: 36, border: `1.5px solid ${C.line}`, textAlign: 'center', fontSize: 15, fontWeight: 800, outline: 'none' }} />
                <button type="button" onClick={() => setQty(q => q + 1)}
                  style={{ width: 34, height: 36, border: `1.5px solid ${C.line}`, borderLeft: 'none', borderRadius: '0 8px 8px 0', background: C.brandL, color: C.brand, fontSize: 18, fontWeight: 700, cursor: 'pointer' }}>+</button>
              </div>
              <b style={{ fontSize: 15, color: C.ink }}>= {rupees(qty * Number(picked.price))}</b>
            </div>
          )}

          <div style={{ fontSize: 11.5, color: C.slate, marginTop: 8 }}>{t('employeePanel.products.billNote')}</div>
          <div style={{ display: 'flex', gap: 8, marginTop: 10 }}>
            <button type="button" onClick={handleAdd} disabled={!picked || qty <= 0 || saving}
              style={{ flex: 1, height: 42, borderRadius: 10, border: 'none', background: !picked ? '#cbd5e1' : `linear-gradient(135deg, ${C.brand}, #f97316)`, color: '#fff', fontWeight: 700, fontSize: 14, cursor: picked ? 'pointer' : 'not-allowed' }}>
              {saving ? t('employeePanel.products.adding') : t('employeePanel.products.addToBill')}
            </button>
            <button type="button" onClick={close}
              style={{ flex: 1, height: 42, borderRadius: 10, border: '1.5px solid #e2e8f0', background: '#fff', color: C.slate, fontWeight: 600, fontSize: 14, cursor: 'pointer' }}>
              {t('employeePanel.deliveries.cancel')}
            </button>
          </div>
        </div>
      )}
    </div>
  )
}
