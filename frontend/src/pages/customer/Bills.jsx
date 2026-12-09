import { useRef, useState } from 'react'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { customerPortalApi, paymentQrApi } from '../../services/api'
import UpiPayButtons from '../../components/common/UpiPayButtons'
import { groupProductSales } from '../../utils/productSales'
import { toast } from 'react-toastify'

const STORAGE_URL = import.meta.env.VITE_STORAGE_URL || 'http://localhost:8000/storage'

/* ── Colour tokens ──────────────────────────────── */
const C = {
  blue:   '#9a3412',
  blueL:  '#f97316',
  green:  '#059669',
  yellow: '#d97706',
  red:    '#dc2626',
}

/* ── Status config ──────────────────────────────── */
const STATUS = {
  draft:          { label: 'Draft',   color: '#64748b', bg: '#f1f5f9', icon: 'bi-file-earmark'      },
  generated:      { label: 'Pending', color: C.yellow,  bg: '#fffbeb', icon: 'bi-clock'              },
  sent:           { label: 'Sent',    color: C.blueL,   bg: '#fff7ed', icon: 'bi-envelope-open'      },
  partially_paid: { label: 'Partial', color: C.yellow,  bg: '#fffbeb', icon: 'bi-clock-history'      },
  paid:           { label: 'Paid',    color: C.green,   bg: '#ecfdf5', icon: 'bi-check-circle-fill'  },
}

const fmt  = (n) => Number(n ?? 0).toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })
const fmtD = (s) => s ? String(s).slice(0, 10) : '—'
const fmtDay = (s) => s
  ? new Date(s).toLocaleDateString('en-IN', { day: '2-digit', month: 'short', weekday: 'short' })
  : '—'

/* ── Invoice Modal ──────────────────────────────── */
function InvoiceModal({ billId, onClose }) {
  const { data, isLoading } = useQuery({
    queryKey: ['customer-bill-detail', billId],
    queryFn: () => customerPortalApi.billDetail(billId).then(r => r.data),
  })

  const bill        = data?.bill ?? {}
  const payments    = (bill.payments ?? []).filter(p => p.status === 'success')
  const outstanding = Number(bill.outstanding_balance ?? 0)
  const prevDue     = Number(bill.previous_due ?? 0)
  const st          = STATUS[bill.status] ?? STATUS.sent
  const deliveries  = [...(data?.deliveries ?? [])].sort((a, b) => a.delivery_date.localeCompare(b.delivery_date))
  const productLines = groupProductSales(data?.product_sales)
  const subtotalWithProducts = Number(bill.subtotal ?? 0) + Number(bill.products_amount ?? 0)

  const { data: payInfo } = useQuery({
    queryKey: ['payment-info'],
    queryFn: () => paymentQrApi.get().then(r => r.data),
    enabled: outstanding > 0,
    staleTime: 5 * 60 * 1000,
  })
  const qrData = payInfo?.qr_code

  const handleDownload = () => {
    const custName = bill.customer?.user?.name ?? 'Customer'
    const phone    = bill.customer?.user?.phone ?? ''
    const email    = bill.customer?.user?.email ?? ''
    const month    = bill.billing_month ?? '—'

    const cowRow = Number(bill.cow_liters) > 0
      ? `<tr>
          <td>🐄 Cow Milk</td>
          <td style="text-align:center">${Number(bill.cow_liters).toFixed(2)} L</td>
          <td style="text-align:center">₹${Number(bill.cow_rate).toFixed(2)}</td>
          <td style="text-align:right">₹${fmt(bill.cow_subtotal)}</td>
        </tr>` : ''

    const bufRow = Number(bill.buffalo_liters) > 0
      ? `<tr>
          <td>🐃 Buffalo Milk</td>
          <td style="text-align:center">${Number(bill.buffalo_liters).toFixed(2)} L</td>
          <td style="text-align:center">₹${Number(bill.buffalo_rate).toFixed(2)}</td>
          <td style="text-align:right">₹${fmt(bill.buffalo_subtotal)}</td>
        </tr>` : ''

    const productRows = productLines.map(p => `<tr>
          <td>${p.name} <span style="color:#94a3b8;font-size:11px">(${p.unit})</span></td>
          <td style="text-align:center">${p.quantity}</td>
          <td style="text-align:center">₹${p.rate.toFixed(2)}</td>
          <td style="text-align:right">₹${fmt(p.amount)}</td>
        </tr>`).join('')

    const adjRow = Number(bill.adjustments) !== 0
      ? `<tr><td colspan="3" style="text-align:right;color:#64748b">Adjustment</td>
          <td style="text-align:right">${Number(bill.adjustments) < 0 ? '−' : '+'}₹${fmt(Math.abs(bill.adjustments))}</td></tr>` : ''

    const prevRow = prevDue > 0
      ? `<tr><td colspan="3" style="text-align:right;color:#64748b">Previous Balance</td>
          <td style="text-align:right;color:#dc2626">₹${fmt(prevDue)}</td></tr>`
      : prevDue < 0
      ? `<tr><td colspan="3" style="text-align:right;color:#64748b">Advance Credit</td>
          <td style="text-align:right;color:#059669">−₹${fmt(Math.abs(prevDue))}</td></tr>`
      : ''

    const payRows = payments.map(p => `
      <tr>
        <td>${fmtD(p.payment_date)}</td>
        <td>${(p.payment_method ?? '').toUpperCase()}</td>
        <td style="text-align:right;color:#059669;font-weight:700">₹${fmt(p.amount)}</td>
        <td style="color:#64748b">${p.notes ?? '—'}</td>
      </tr>`).join('')

    const deliveryRows = deliveries.map(d => `
      <tr>
        <td>${fmtDay(d.delivery_date)}</td>
        <td style="text-align:center">${Number(d.delivered_cow_liters) > 0 ? Number(d.delivered_cow_liters).toFixed(2) + ' L' : '—'}</td>
        <td style="text-align:center">${Number(d.delivered_buffalo_liters) > 0 ? Number(d.delivered_buffalo_liters).toFixed(2) + ' L' : '—'}</td>
        <td style="text-align:right;font-weight:700">${Number(d.delivered_liters).toFixed(2)} L</td>
      </tr>`).join('')

    const isPaid = outstanding <= 0
    const watermark = isPaid ? 'PAID' : (bill.status === 'partially_paid' ? 'PARTIALLY PAID' : 'UNPAID')
    const watermarkColor = isPaid ? '#059669' : (bill.status === 'partially_paid' ? '#d97706' : '#dc2626')

    const html = `<!DOCTYPE html><html><head>
      <meta charset="UTF-8"/>
      <title>Invoice — Bill #${bill.id}</title>
      <style>
        *{box-sizing:border-box;margin:0;padding:0}
        *{-webkit-print-color-adjust:exact!important;print-color-adjust:exact!important;color-adjust:exact!important}
        body{font-family:'Segoe UI',Arial,sans-serif;font-size:13px;color:#1e293b;background:#eef2f9;padding:24px}
        .page{position:relative;max-width:760px;margin:0 auto;background:#fff;border-radius:16px;
          box-shadow:0 4px 24px rgba(154,52,18,.08);overflow:hidden}
        .watermark{position:absolute;top:54%;left:50%;transform:translate(-50%,-50%) rotate(-28deg);
          font-size:88px;font-weight:900;letter-spacing:8px;color:${watermarkColor};opacity:.06;
          white-space:nowrap;pointer-events:none;z-index:0;text-transform:uppercase}
        .banner{position:relative;display:flex;justify-content:space-between;align-items:flex-start;
          background:linear-gradient(135deg,#7c2d12,#9a3412 45%,#f97316);color:#fff;padding:28px 36px;overflow:hidden}
        .banner::before{content:'';position:absolute;top:-60px;right:-60px;width:200px;height:200px;
          border-radius:50%;background:rgba(255,255,255,.06)}
        .banner::after{content:'';position:absolute;bottom:-80px;right:80px;width:160px;height:160px;
          border-radius:50%;background:rgba(255,255,255,.05)}
        .brand{display:flex;align-items:center;gap:12px;position:relative;z-index:1}
        .brand-logo{width:50px;height:50px;border-radius:14px;background:rgba(255,255,255,.18);
          display:flex;align-items:center;justify-content:center;font-size:26px;flex-shrink:0;
          border:1px solid rgba(255,255,255,.25)}
        .brand-name{font-size:21px;font-weight:800;letter-spacing:.3px;color:#fff}
        .brand-sub{font-size:11px;color:rgba(255,255,255,.75);margin-top:2px}
        .inv-label{font-size:30px;font-weight:900;letter-spacing:5px;color:#fff}
        .inv-meta{font-size:12px;color:rgba(255,255,255,.8);text-align:right;margin-top:4px}
        .inv-meta b{color:#fff}
        .badge{display:inline-flex;align-items:center;gap:5px;padding:5px 14px;border-radius:20px;
          font-size:11px;font-weight:800;letter-spacing:.5px;margin-top:8px;
          background:rgba(255,255,255,.18);color:#fff;border:1.5px solid rgba(255,255,255,.35)}
        .badge::before{content:'●';font-size:9px}
        .inner{position:relative;z-index:1;padding:30px 36px 36px}
        .section{margin:22px 0}
        .section-title{font-size:10.5px;font-weight:800;text-transform:uppercase;letter-spacing:1.5px;
          color:#9a3412;margin-bottom:10px;display:flex;align-items:center;gap:6px}
        .section-title::after{content:'';flex:1;height:1px;background:#e2e8f0}
        .two-col{display:flex;gap:20px}
        .info-card{flex:1;background:#fffcf8;border:1px solid #e8edfb;border-radius:12px;padding:14px 16px}
        .stats-row{display:flex;gap:12px}
        .stat-box{flex:1;background:#fffcf8;border:1px solid #e8edfb;border-radius:12px;padding:12px 10px;text-align:center}
        .stat-label{font-size:9.5px;color:#94a3b8;text-transform:uppercase;letter-spacing:1px;font-weight:700}
        .stat-value{font-size:19px;font-weight:900;margin-top:3px}
        table{width:100%;border-collapse:collapse;margin-top:4px;border-radius:10px;overflow:hidden}
        th{background:#9a3412;color:#fff;font-size:10.5px;font-weight:700;text-transform:uppercase;
          letter-spacing:0.6px;padding:10px 12px}
        td{padding:9px 12px;border-bottom:1px solid #f1f5f9;vertical-align:middle}
        tbody tr:nth-child(even){background:#fffcf8}
        tr:last-child td{border-bottom:none}
        .grand-row td{font-weight:900;font-size:15px;background:#9a3412!important;color:#fff;padding:13px 12px}
        .paid-row td{font-weight:700;color:#059669;background:#f0fdf4!important;border-top:2px solid #bbf7d0}
        .bal-row td{font-weight:900;font-size:15px}
        .qr-section{display:flex;align-items:center;gap:20px;background:#f5f3ff;
          border:1px solid #ddd6fe;border-radius:12px;padding:16px}
        .qr-section img{width:120px;height:120px;object-fit:contain;background:#fff;border-radius:8px;padding:6px;flex-shrink:0}
        .footer{margin-top:32px;padding-top:18px;border-top:1px dashed #e2e8f0;text-align:center;color:#94a3b8;font-size:11px}
        .footer .thanks{font-size:14px;color:#9a3412;font-weight:800;margin-bottom:6px}
        @media print{
          body{padding:0;background:#fff}
          .page{box-shadow:none;border-radius:0;max-width:100%}
          .section{page-break-inside:avoid}
        }
      </style>
    </head><body>
      <div class="page">

        <div class="banner">
          <div class="brand">
            <div class="brand-logo">🥛</div>
            <div>
              <div class="brand-name">Nitin Dugdhalay</div>
              <div class="brand-sub">Milk Delivery Management</div>
            </div>
          </div>
          <div style="text-align:right">
            <div class="inv-label">INVOICE</div>
            <div class="inv-meta">Bill <b>#${bill.id}</b> &nbsp;·&nbsp; <b>${month}</b></div>
            <div class="inv-meta">Due Date: <b>${fmtD(bill.due_date)}</b></div>
            <div><span class="badge">${st.label.toUpperCase()}</span></div>
          </div>
        </div>

        <div class="watermark">${watermark}</div>
        <div class="inner">

          <div class="two-col section">
            <div class="info-card">
              <div class="section-title">Bill To</div>
              <div style="font-weight:800;font-size:16px">${custName}</div>
              ${phone ? `<div style="color:#64748b;margin-top:5px;font-size:12px">📞 ${phone}</div>` : ''}
              ${email ? `<div style="color:#64748b;margin-top:2px;font-size:12px">✉ ${email}</div>` : ''}
            </div>
            <div class="info-card">
              <div class="section-title">Invoice Summary</div>
              <div style="display:flex;justify-content:space-between;font-size:12px;margin-bottom:5px">
                <span style="color:#64748b">Grand Total</span><b>₹${fmt(bill.grand_total)}</b>
              </div>
              <div style="display:flex;justify-content:space-between;font-size:12px;margin-bottom:5px">
                <span style="color:#64748b">Amount Paid</span><b style="color:#059669">₹${fmt(bill.paid_amount)}</b>
              </div>
              <div style="display:flex;justify-content:space-between;font-size:13px;padding-top:6px;border-top:1px dashed #e2e8f0">
                <span style="color:#64748b;font-weight:700">${outstanding > 0 ? 'Balance Due' : 'Status'}</span>
                <b style="color:${outstanding > 0 ? '#dc2626' : '#059669'}">${outstanding > 0 ? '₹' + fmt(outstanding) : 'Fully Paid ✓'}</b>
              </div>
            </div>
          </div>

          <div class="section">
            <div class="section-title">Litres Delivered</div>
            <div class="stats-row">
              <div class="stat-box" style="background:#fff7ed;border-color:#fed7aa">
                <div class="stat-label" style="color:#9a3412">Total</div>
                <div class="stat-value" style="color:#0284c7">${Number(bill.total_liters ?? 0).toFixed(2)} L</div>
              </div>
              ${Number(bill.cow_liters) > 0 ? `
              <div class="stat-box" style="background:#fefce8;border-color:#fde68a">
                <div class="stat-label" style="color:#92400e">🐄 Cow</div>
                <div class="stat-value" style="color:#92400e">${Number(bill.cow_liters).toFixed(2)} L</div>
              </div>` : ''}
              ${Number(bill.buffalo_liters) > 0 ? `
              <div class="stat-box" style="background:#f5f3ff;border-color:#ddd6fe">
                <div class="stat-label" style="color:#5b21b6">🐃 Buffalo</div>
                <div class="stat-value" style="color:#5b21b6">${Number(bill.buffalo_liters).toFixed(2)} L</div>
              </div>` : ''}
            </div>
          </div>

          <div class="section">
            <div class="section-title">Charges</div>
            <table>
              <thead><tr>
                <th style="text-align:left">Description</th>
                <th style="text-align:center">Quantity</th>
                <th style="text-align:center">Rate / L</th>
                <th style="text-align:right">Amount</th>
              </tr></thead>
              <tbody>
                ${cowRow}${bufRow}${productRows}
                <tr style="background:#fafbfc"><td colspan="3" style="text-align:right;color:#64748b">Subtotal</td>
                  <td style="text-align:right;font-weight:700">₹${fmt(subtotalWithProducts)}</td></tr>
                ${adjRow}${prevRow}
              </tbody>
              <tfoot>
                <tr class="grand-row">
                  <td colspan="3" style="text-align:right">GRAND TOTAL</td>
                  <td style="text-align:right">₹${fmt(bill.grand_total)}</td>
                </tr>
                ${Number(bill.paid_amount) > 0 ? `
                <tr class="paid-row">
                  <td colspan="3" style="text-align:right">Amount Paid</td>
                  <td style="text-align:right">₹${fmt(bill.paid_amount)}</td>
                </tr>` : ''}
                <tr class="bal-row" style="background:${outstanding > 0 ? '#fef2f2' : '#f0fdf4'};color:${outstanding > 0 ? '#dc2626' : '#059669'};border-top:2px solid ${outstanding > 0 ? '#fecaca' : '#bbf7d0'}">
                  <td colspan="3" style="text-align:right">${outstanding > 0 ? 'BALANCE DUE' : 'FULLY PAID ✓'}</td>
                  <td style="text-align:right">${outstanding > 0 ? '₹' + fmt(outstanding) : '₹0.00'}</td>
                </tr>
              </tfoot>
            </table>
          </div>

          ${deliveries.length > 0 ? `
          <div class="section">
            <div class="section-title">Monthly Delivery Details (${deliveries.length} days)</div>
            <table>
              <thead><tr>
                <th style="text-align:left">Date</th>
                <th style="text-align:center">🐄 Cow</th>
                <th style="text-align:center">🐃 Buffalo</th>
                <th style="text-align:right">Total</th>
              </tr></thead>
              <tbody>${deliveryRows}</tbody>
              <tfoot>
                <tr style="background:#fffaf5">
                  <td style="font-weight:800;color:#9a3412">Total</td>
                  <td style="text-align:center;font-weight:800;color:#92400e">${Number(bill.cow_liters ?? 0).toFixed(2)} L</td>
                  <td style="text-align:center;font-weight:800;color:#5b21b6">${Number(bill.buffalo_liters ?? 0).toFixed(2)} L</td>
                  <td style="text-align:right;font-weight:900;color:#9a3412">${Number(bill.total_liters ?? 0).toFixed(2)} L</td>
                </tr>
              </tfoot>
            </table>
          </div>` : ''}

          ${outstanding > 0 && qrData ? `
          <div class="section">
            <div class="section-title">Scan &amp; Pay</div>
            <div class="qr-section">
              <img src="${STORAGE_URL}/${qrData}" alt="Payment QR code"/>
              <div>
                <div style="font-size:13px;font-weight:700;color:#5b21b6;margin-bottom:4px">Pay via any UPI app</div>
                <div style="font-size:12px;color:#64748b">Scan the QR code to pay your outstanding balance of</div>
                <div style="font-size:22px;font-weight:900;color:#5b21b6;margin-top:4px">₹${fmt(outstanding)}</div>
              </div>
            </div>
          </div>` : ''}

          ${payments.length > 0 ? `
          <div class="section">
            <div class="section-title">Payment History</div>
            <table>
              <thead><tr>
                <th style="text-align:left">Date</th><th>Method</th>
                <th style="text-align:right">Amount</th><th>Note</th>
              </tr></thead>
              <tbody>${payRows}</tbody>
            </table>
          </div>` : ''}

          <div class="footer">
            <div class="thanks">Thank you for being our valued customer!</div>
            <div>Nitin Dugdhalay &nbsp;·&nbsp; Generated on ${new Date().toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' })}</div>
          </div>

        </div>
      </div>
    </body></html>`

    const win = window.open('', '_blank')
    if (!win) { toast.error('Pop-up blocked — please allow pop-ups and try again'); return }
    win.document.write(html)
    win.document.close()
    win.focus()
    setTimeout(() => win.print(), 400)
  }

  return (
    <div className="modal show d-block" tabIndex="-1"
      style={{ background: 'rgba(0,0,0,0.6)', zIndex: 1055 }}>
      <div className="modal-dialog modal-dialog-centered modal-lg"
        style={{ maxWidth: 680 }}>
        <div className="modal-content border-0 shadow-lg"
          style={{ borderRadius: 18, overflow: 'hidden', maxHeight: '92dvh', display: 'flex', flexDirection: 'column' }}>

          {/* Header */}
          <div className="d-flex align-items-center justify-content-between px-4 py-3 flex-shrink-0"
            style={{ background: 'linear-gradient(135deg,#9a3412,#f97316)' }}>
            <div className="d-flex align-items-center gap-3">
              <div className="rounded-circle d-flex align-items-center justify-content-center"
                style={{ width: 40, height: 40, background: 'rgba(255,255,255,0.2)' }}>
                <i className="bi bi-receipt-cutoff text-white fs-5"></i>
              </div>
              <div>
                <div className="text-white fw-bold">Invoice — Bill #{billId}</div>
                <div className="text-white-50 small">{bill.billing_month ?? '…'} · Due {fmtD(bill.due_date)}</div>
              </div>
            </div>
            <div className="d-flex gap-2 align-items-center">
              <button className="btn btn-sm fw-bold d-flex align-items-center gap-1"
                style={{ background: '#fff', color: '#9a3412', borderRadius: 8 }}
                onClick={handleDownload} disabled={isLoading}>
                <i className="bi bi-download"></i>
                <span className="d-none d-sm-inline">Download PDF</span>
              </button>
              <button className="btn-close btn-close-white" onClick={onClose}></button>
            </div>
          </div>

          {/* Body */}
          <div style={{ overflowY: 'auto', flex: 1, WebkitOverflowScrolling: 'touch' }}>
            {isLoading ? (
              <div className="text-center py-5">
                <div className="spinner-border text-primary"></div>
                <div className="mt-2 text-muted small">Loading invoice…</div>
              </div>
            ) : (
              <div style={{ padding: '20px 16px', background: '#fffcf8', position: 'relative', overflow: 'hidden' }}>

                {/* Watermark */}
                <div style={{
                  position: 'absolute', top: '40%', left: '50%',
                  transform: 'translate(-50%,-50%) rotate(-28deg)',
                  fontSize: 64, fontWeight: 900, letterSpacing: 6,
                  color: outstanding <= 0 ? C.green : (bill.status === 'partially_paid' ? C.yellow : C.red),
                  opacity: 0.06, whiteSpace: 'nowrap', pointerEvents: 'none', zIndex: 0,
                  textTransform: 'uppercase',
                }}>
                  {outstanding <= 0 ? 'PAID' : (bill.status === 'partially_paid' ? 'PARTIALLY PAID' : 'UNPAID')}
                </div>

                <div style={{ position: 'relative', zIndex: 1 }}>

                {/* Company + Invoice label */}
                <div className="d-flex justify-content-between align-items-start mb-4 flex-wrap gap-3 pb-3"
                  style={{ borderBottom: `3px solid ${C.blue}` }}>
                  <div className="d-flex align-items-center gap-2">
                    <div className="rounded-3 d-flex align-items-center justify-content-center flex-shrink-0"
                      style={{ width: 44, height: 44, background: 'linear-gradient(135deg,#9a3412,#f97316)', fontSize: 22, boxShadow: '0 4px 12px rgba(154,52,18,0.3)' }}>
                      🥛
                    </div>
                    <div>
                      <div className="fw-bold" style={{ fontSize: 18, color: C.blue }}>Nitin Dugdhalay</div>
                      <div className="text-muted small">Milk Delivery Management</div>
                    </div>
                  </div>
                  <div className="text-end">
                    <div className="fw-black text-uppercase"
                      style={{ fontSize: 22, letterSpacing: 3, color: C.blue }}>Invoice</div>
                    <div className="text-muted small">Bill #{bill.id} · {bill.billing_month}</div>
                    <div className="text-muted small">Due: {fmtD(bill.due_date)}</div>
                    <span className="d-inline-flex align-items-center gap-1 mt-1 px-2 py-1 rounded-pill"
                      style={{ background: st.bg, color: st.color, fontSize: 11, fontWeight: 700, border: `1px solid ${st.color}50` }}>
                      <i className={`bi ${st.icon}`} style={{ fontSize: 10 }}></i>{st.label}
                    </span>
                  </div>
                </div>

                {/* Customer info + Invoice summary */}
                <div className="d-flex gap-3 mb-3 flex-wrap">
                  <div className="rounded-3 p-3 flex-fill" style={{ background: '#fff', boxShadow: '0 1px 4px rgba(0,0,0,0.06)', minWidth: 200 }}>
                    <div className="text-muted mb-2 text-uppercase fw-semibold"
                      style={{ fontSize: 10, letterSpacing: 1 }}>Bill To</div>
                    <div className="fw-bold" style={{ fontSize: 16 }}>{bill.customer?.user?.name ?? '—'}</div>
                    {bill.customer?.user?.phone && (
                      <div className="text-muted small mt-1">
                        <i className="bi bi-telephone-fill me-1"></i>{bill.customer.user.phone}
                      </div>
                    )}
                    {bill.customer?.user?.email && (
                      <div className="text-muted small">
                        <i className="bi bi-envelope-fill me-1"></i>{bill.customer.user.email}
                      </div>
                    )}
                  </div>
                  <div className="rounded-3 p-3 flex-fill" style={{ background: '#fff', boxShadow: '0 1px 4px rgba(0,0,0,0.06)', minWidth: 200 }}>
                    <div className="text-muted mb-2 text-uppercase fw-semibold"
                      style={{ fontSize: 10, letterSpacing: 1 }}>Invoice Summary</div>
                    <div className="d-flex justify-content-between small mb-1">
                      <span className="text-muted">Grand Total</span>
                      <span className="fw-bold">₹{fmt(bill.grand_total)}</span>
                    </div>
                    <div className="d-flex justify-content-between small mb-1">
                      <span className="text-muted">Amount Paid</span>
                      <span className="fw-bold" style={{ color: C.green }}>₹{fmt(bill.paid_amount)}</span>
                    </div>
                    <div className="d-flex justify-content-between pt-1" style={{ borderTop: '1px dashed #e2e8f0' }}>
                      <span className="fw-semibold small text-muted">{outstanding > 0 ? 'Balance Due' : 'Status'}</span>
                      <span className="fw-bold" style={{ color: outstanding > 0 ? C.red : C.green }}>
                        {outstanding > 0 ? `₹${fmt(outstanding)}` : 'Fully Paid ✓'}
                      </span>
                    </div>
                  </div>
                </div>

                {/* Milk type chips */}
                <div className="d-flex gap-2 mb-3">
                  <div className="rounded-3 px-3 py-2 text-center"
                    style={{ background: '#fff', boxShadow: '0 1px 4px rgba(0,0,0,0.06)', flex: 1 }}>
                    <div className="text-muted" style={{ fontSize: 10, textTransform: 'uppercase', letterSpacing: 1 }}>Total Litres</div>
                    <div className="fw-black" style={{ fontSize: 22, color: '#0284c7' }}>
                      {Number(bill.total_liters ?? 0).toFixed(2)} L
                    </div>
                  </div>
                  {Number(bill.cow_liters) > 0 && (
                    <div className="rounded-3 px-3 py-2 text-center"
                      style={{ background: '#fefce8', border: '1px solid #fde68a', flex: 1 }}>
                      <div style={{ fontSize: 10, color: '#92400e', textTransform: 'uppercase', letterSpacing: 1 }}>🐄 Cow</div>
                      <div className="fw-bold" style={{ fontSize: 18, color: '#92400e' }}>
                        {Number(bill.cow_liters).toFixed(2)} L
                      </div>
                    </div>
                  )}
                  {Number(bill.buffalo_liters) > 0 && (
                    <div className="rounded-3 px-3 py-2 text-center"
                      style={{ background: '#f5f3ff', border: '1px solid #ddd6fe', flex: 1 }}>
                      <div style={{ fontSize: 10, color: '#5b21b6', textTransform: 'uppercase', letterSpacing: 1 }}>🐃 Buffalo</div>
                      <div className="fw-bold" style={{ fontSize: 18, color: '#5b21b6' }}>
                        {Number(bill.buffalo_liters).toFixed(2)} L
                      </div>
                    </div>
                  )}
                </div>

                {/* Charges breakdown */}
                <div className="rounded-3 overflow-hidden mb-3"
                  style={{ background: '#fff', boxShadow: '0 1px 4px rgba(0,0,0,0.06)' }}>
                  <div className="px-3 py-2" style={{ background: '#fffaf5', borderBottom: '1px solid #c7d2fe' }}>
                    <span className="fw-bold text-uppercase"
                      style={{ fontSize: 10, letterSpacing: 1, color: C.blue }}>Charges</span>
                  </div>
                  <table className="w-100" style={{ borderCollapse: 'collapse' }}>
                    <thead>
                      <tr style={{ borderBottom: '1px solid #e2e8f0' }}>
                        {['Description','Qty','Rate','Amount'].map((h, i) => (
                          <th key={h} className="py-2 px-3"
                            style={{ fontSize: 11, fontWeight: 700, color: '#64748b', textAlign: i === 0 ? 'left' : 'right' }}>
                            {h}
                          </th>
                        ))}
                      </tr>
                    </thead>
                    <tbody>
                      {Number(bill.cow_liters) > 0 && (
                        <tr style={{ borderBottom: '1px solid #f1f5f9', background: '#fefce8' }}>
                          <td className="py-2 px-3 fw-semibold" style={{ fontSize: 13, color: '#92400e' }}>🐄 Cow Milk</td>
                          <td className="py-2 px-3 text-end text-muted small">{Number(bill.cow_liters).toFixed(2)} L</td>
                          <td className="py-2 px-3 text-end text-muted small">₹{Number(bill.cow_rate).toFixed(2)}</td>
                          <td className="py-2 px-3 text-end fw-bold" style={{ color: '#92400e' }}>₹{fmt(bill.cow_subtotal)}</td>
                        </tr>
                      )}
                      {Number(bill.buffalo_liters) > 0 && (
                        <tr style={{ borderBottom: '1px solid #f1f5f9', background: '#f5f3ff' }}>
                          <td className="py-2 px-3 fw-semibold" style={{ fontSize: 13, color: '#5b21b6' }}>🐃 Buffalo Milk</td>
                          <td className="py-2 px-3 text-end text-muted small">{Number(bill.buffalo_liters).toFixed(2)} L</td>
                          <td className="py-2 px-3 text-end text-muted small">₹{Number(bill.buffalo_rate).toFixed(2)}</td>
                          <td className="py-2 px-3 text-end fw-bold" style={{ color: '#5b21b6' }}>₹{fmt(bill.buffalo_subtotal)}</td>
                        </tr>
                      )}
                      {productLines.map(p => (
                        <tr key={p.key} style={{ borderBottom: '1px solid #f1f5f9', background: '#fff7ed' }}>
                          <td className="py-2 px-3 fw-semibold" style={{ fontSize: 13, color: '#9a3412' }}>
                            <i className="bi bi-basket2-fill me-1"></i>{p.name}
                            <div className="text-muted fw-normal" style={{ fontSize: 11 }}>{p.unit}</div>
                          </td>
                          <td className="py-2 px-3 text-end text-muted small">{p.quantity}</td>
                          <td className="py-2 px-3 text-end text-muted small">₹{p.rate.toFixed(2)}</td>
                          <td className="py-2 px-3 text-end fw-bold" style={{ color: '#9a3412' }}>₹{fmt(p.amount)}</td>
                        </tr>
                      ))}
                      <tr style={{ borderBottom: '1px solid #f1f5f9', background: '#fafbfc' }}>
                        <td colSpan={3} className="py-2 px-3 text-end text-muted small">Subtotal</td>
                        <td className="py-2 px-3 text-end fw-bold">₹{fmt(subtotalWithProducts)}</td>
                      </tr>
                      {Number(bill.adjustments) !== 0 && (
                        <tr style={{ borderBottom: '1px solid #f1f5f9' }}>
                          <td colSpan={3} className="py-2 px-3 text-end text-muted small">Adjustment</td>
                          <td className="py-2 px-3 text-end fw-semibold"
                            style={{ color: Number(bill.adjustments) < 0 ? C.green : C.yellow }}>
                            {Number(bill.adjustments) < 0 ? '−' : '+'}₹{fmt(Math.abs(Number(bill.adjustments)))}
                          </td>
                        </tr>
                      )}
                      {prevDue > 0 && (
                        <tr style={{ borderBottom: '1px solid #f1f5f9' }}>
                          <td colSpan={3} className="py-2 px-3 text-end text-muted small">Previous Balance</td>
                          <td className="py-2 px-3 text-end fw-semibold" style={{ color: C.red }}>₹{fmt(prevDue)}</td>
                        </tr>
                      )}
                      {prevDue < 0 && (
                        <tr style={{ borderBottom: '1px solid #f1f5f9' }}>
                          <td colSpan={3} className="py-2 px-3 text-end text-muted small">
                            <i className="bi bi-gift-fill me-1" style={{ color: C.green }}></i>Advance Credit
                          </td>
                          <td className="py-2 px-3 text-end fw-semibold" style={{ color: C.green }}>
                            −₹{fmt(Math.abs(prevDue))}
                          </td>
                        </tr>
                      )}
                      {/* Grand total */}
                      <tr style={{ background: C.blue }}>
                        <td colSpan={3} className="py-3 px-3 text-end fw-bold text-white">Grand Total</td>
                        <td className="py-3 px-3 text-end fw-black text-white" style={{ fontSize: 16 }}>
                          ₹{fmt(bill.grand_total)}
                        </td>
                      </tr>
                      {Number(bill.paid_amount) > 0 && (
                        <tr style={{ background: '#f0fdf4', borderTop: '2px solid #bbf7d0' }}>
                          <td colSpan={3} className="py-2 px-3 text-end small fw-semibold" style={{ color: C.green }}>
                            Amount Paid
                          </td>
                          <td className="py-2 px-3 text-end fw-bold" style={{ color: C.green }}>
                            ₹{fmt(bill.paid_amount)}
                          </td>
                        </tr>
                      )}
                      <tr style={{
                        background: outstanding > 0 ? '#fef2f2' : '#f0fdf4',
                        borderTop: `2px solid ${outstanding > 0 ? '#fecaca' : '#bbf7d0'}`,
                      }}>
                        <td colSpan={3} className="py-2 px-3 text-end fw-bold"
                          style={{ color: outstanding > 0 ? C.red : C.green, fontSize: 13 }}>
                          {outstanding > 0 ? 'Balance Due' : 'Fully Paid ✓'}
                        </td>
                        <td className="py-2 px-3 text-end fw-black"
                          style={{ color: outstanding > 0 ? C.red : C.green, fontSize: 15 }}>
                          {outstanding > 0 ? `₹${fmt(outstanding)}` : '₹0.00'}
                        </td>
                      </tr>
                    </tbody>
                  </table>
                </div>

                {/* Monthly delivery details */}
                {deliveries.length > 0 && (
                  <div className="rounded-3 overflow-hidden mb-3"
                    style={{ background: '#fff', boxShadow: '0 1px 4px rgba(0,0,0,0.06)' }}>
                    <div className="px-3 py-2" style={{ background: '#fffaf5', borderBottom: '1px solid #c7d2fe' }}>
                      <span className="fw-bold text-uppercase"
                        style={{ fontSize: 10, letterSpacing: 1, color: C.blue }}>
                        <i className="bi bi-calendar3 me-1"></i>Monthly Delivery Details ({deliveries.length} days)
                      </span>
                    </div>
                    <div style={{ maxHeight: 260, overflowY: 'auto' }}>
                      <table className="w-100" style={{ borderCollapse: 'collapse' }}>
                        <thead>
                          <tr style={{ borderBottom: '1px solid #e2e8f0', position: 'sticky', top: 0, background: '#fff' }}>
                            {['Date', '🐄 Cow', '🐃 Buffalo', 'Total'].map((h, i) => (
                              <th key={h} className="py-2 px-3"
                                style={{ fontSize: 11, fontWeight: 700, color: '#64748b', textAlign: i === 0 ? 'left' : (i === 3 ? 'right' : 'center') }}>
                                {h}
                              </th>
                            ))}
                          </tr>
                        </thead>
                        <tbody>
                          {deliveries.map((d, i) => (
                            <tr key={d.id} style={{ borderBottom: i < deliveries.length - 1 ? '1px solid #f1f5f9' : 'none' }}>
                              <td className="py-2 px-3 small">{fmtDay(d.delivery_date)}</td>
                              <td className="py-2 px-3 text-center small" style={{ color: '#92400e' }}>
                                {Number(d.delivered_cow_liters) > 0 ? `${Number(d.delivered_cow_liters).toFixed(2)} L` : '—'}
                              </td>
                              <td className="py-2 px-3 text-center small" style={{ color: '#5b21b6' }}>
                                {Number(d.delivered_buffalo_liters) > 0 ? `${Number(d.delivered_buffalo_liters).toFixed(2)} L` : '—'}
                              </td>
                              <td className="py-2 px-3 text-end fw-semibold small">{Number(d.delivered_liters).toFixed(2)} L</td>
                            </tr>
                          ))}
                        </tbody>
                        <tfoot>
                          <tr style={{ background: '#fffaf5' }}>
                            <td className="py-2 px-3 fw-bold small" style={{ color: C.blue }}>Total</td>
                            <td className="py-2 px-3 text-center fw-bold small" style={{ color: '#92400e' }}>
                              {Number(bill.cow_liters ?? 0).toFixed(2)} L
                            </td>
                            <td className="py-2 px-3 text-center fw-bold small" style={{ color: '#5b21b6' }}>
                              {Number(bill.buffalo_liters ?? 0).toFixed(2)} L
                            </td>
                            <td className="py-2 px-3 text-end fw-black" style={{ color: C.blue }}>
                              {Number(bill.total_liters ?? 0).toFixed(2)} L
                            </td>
                          </tr>
                        </tfoot>
                      </table>
                    </div>
                  </div>
                )}

                {/* Scan to pay */}
                {outstanding > 0 && (qrData || payInfo?.upi_id) && (
                  <div className="rounded-3 overflow-hidden mb-3 text-center"
                    style={{ background: '#fff', boxShadow: '0 1px 4px rgba(0,0,0,0.06)' }}>
                    <div className="px-3 py-2" style={{ background: '#f5f3ff', borderBottom: '1px solid #ddd6fe' }}>
                      <span className="fw-bold text-uppercase"
                        style={{ fontSize: 10, letterSpacing: 1, color: '#7c3aed' }}>
                        <i className="bi bi-qr-code me-1"></i>Scan &amp; Pay
                      </span>
                    </div>
                    <div className="p-3">
                      <UpiPayButtons center upiId={payInfo?.upi_id} name={payInfo?.upi_name} amount={outstanding}
                        note={`Bill #${bill.id} ${bill.billing_month ?? ''}`.trim()} />
                      {qrData && (
                        <>
                          {payInfo?.upi_id && <div className="text-muted small my-2">— or —</div>}
                          <img src={`${STORAGE_URL}/${qrData}`} alt="Payment QR code"
                            style={{ width: 180, height: 180, objectFit: 'contain' }} />
                          <div className="text-muted small mt-2">
                            Scan this QR using any UPI app to pay ₹{fmt(outstanding)}
                          </div>
                        </>
                      )}
                    </div>
                  </div>
                )}

                {/* Payment history */}
                {payments.length > 0 && (
                  <div className="rounded-3 overflow-hidden mb-3"
                    style={{ background: '#fff', boxShadow: '0 1px 4px rgba(0,0,0,0.06)' }}>
                    <div className="px-3 py-2"
                      style={{ background: '#f0fdf4', borderBottom: '1px solid #bbf7d0' }}>
                      <span className="fw-bold text-uppercase"
                        style={{ fontSize: 10, letterSpacing: 1, color: C.green }}>
                        <i className="bi bi-clock-history me-1"></i>Payment History
                      </span>
                    </div>
                    {payments.map((p, i) => (
                      <div key={p.id} className="d-flex align-items-center gap-3 px-3 py-2"
                        style={{ borderBottom: i < payments.length - 1 ? '1px solid #f1f5f9' : 'none' }}>
                        <div className="rounded-circle d-flex align-items-center justify-content-center flex-shrink-0"
                          style={{ width: 32, height: 32, background: '#f0fdf4' }}>
                          <i className={`bi ${p.payment_method === 'cash' ? 'bi-cash-coin' : 'bi-phone'}`}
                            style={{ color: C.green, fontSize: 14 }}></i>
                        </div>
                        <div className="flex-grow-1 min-w-0">
                          <div className="fw-semibold small">{fmtD(p.payment_date)}</div>
                          <div className="text-muted" style={{ fontSize: 11 }}>
                            {(p.payment_method ?? '').toUpperCase()}{p.notes ? ` · ${p.notes}` : ''}
                          </div>
                        </div>
                        <div className="fw-bold" style={{ color: C.green, fontSize: 15 }}>₹{fmt(p.amount)}</div>
                      </div>
                    ))}
                  </div>
                )}

                <div className="text-center text-muted pb-2" style={{ fontSize: 11 }}>
                  <i className="bi bi-heart-fill me-1" style={{ color: '#f43f5e' }}></i>
                  Thank you for being our valued customer · Nitin Dugdhalay
                </div>

                </div>
              </div>
            )}
          </div>

        </div>
      </div>
    </div>
  )
}

/* ── Submit Payment Modal ─────────────────────────
   Customer scans the UPI QR, pays, then uploads a screenshot here as
   proof — the payment sits as 'pending' until an admin cross-checks
   the screenshot and approves it. */
function SubmitPaymentModal({ bill, onClose }) {
  const queryClient = useQueryClient()
  const fileRef = useRef()
  const [amount, setAmount] = useState(String(Number(bill.outstanding_balance ?? 0).toFixed(2)))
  const [method, setMethod] = useState('upi')
  const [notes, setNotes] = useState('')
  const [screenshot, setScreenshot] = useState(null)
  const [preview, setPreview] = useState(null)

  const { data: payInfo } = useQuery({
    queryKey: ['payment-info'],
    queryFn: () => paymentQrApi.get().then(r => r.data),
    staleTime: 5 * 60 * 1000,
  })
  const qrData = payInfo?.qr_code

  const submitMutation = useMutation({
    mutationFn: () => {
      const fd = new FormData()
      fd.append('amount', amount)
      fd.append('payment_method', method)
      if (notes) fd.append('notes', notes)
      fd.append('screenshot', screenshot)
      return customerPortalApi.submitPayment(bill.id, fd)
    },
    onSuccess: (res) => {
      toast.success(res.data?.message || 'Payment submitted — awaiting admin approval.')
      queryClient.invalidateQueries({ queryKey: ['customer-bills'] })
      queryClient.invalidateQueries({ queryKey: ['customer-bill-detail', bill.id] })
      onClose()
    },
    onError: (e) => toast.error(e.response?.data?.message || 'Could not submit payment. Please try again.'),
  })

  const pickFile = (e) => {
    const f = e.target.files[0]
    if (!f) return
    setScreenshot(f)
    setPreview(URL.createObjectURL(f))
  }

  const canSubmit = Number(amount) > 0 && method && screenshot && !submitMutation.isPending

  return (
    <div className="modal show d-block" tabIndex="-1" style={{ background: 'rgba(0,0,0,0.6)', zIndex: 1055 }}>
      <div className="modal-dialog modal-dialog-centered" style={{ maxWidth: 420 }}>
        <div className="modal-content border-0 shadow-lg" style={{ borderRadius: 18, overflow: 'hidden' }}>

          <div className="d-flex align-items-center justify-content-between px-4 py-3"
            style={{ background: 'linear-gradient(135deg,#059669,#7c3aed)' }}>
            <div className="d-flex align-items-center gap-2">
              <i className="bi bi-send-check text-white fs-5"></i>
              <div className="text-white fw-bold">Submit Payment</div>
            </div>
            <button className="btn-close btn-close-white" onClick={onClose}></button>
          </div>

          <div className="p-4">
            {/* QR to scan */}
            {payInfo?.upi_id && Number(bill.outstanding_balance) > 0 && (
              <div className="mb-3">
                <UpiPayButtons center upiId={payInfo.upi_id} name={payInfo.upi_name} amount={bill.outstanding_balance}
                  note={`Bill #${bill.id} ${bill.billing_month ?? ''}`.trim()} />
              </div>
            )}
            {qrData && (
              <div className="text-center mb-3 p-3" style={{ background: '#f5f3ff', borderRadius: 14, border: '1px solid #ddd6fe' }}>
                <img src={`${STORAGE_URL}/${qrData}`} alt="Payment QR code" style={{ width: 140, height: 140, objectFit: 'contain' }} />
                <div className="text-muted small mt-1">Scan with any UPI app, then upload proof below</div>
              </div>
            )}

            <div className="mb-3">
              <label className="form-label small fw-semibold">Amount Paid (₹)</label>
              <input type="number" min="0.01" step="0.01" className="form-control"
                value={amount} onChange={e => setAmount(e.target.value)} />
            </div>

            <div className="mb-3">
              <label className="form-label small fw-semibold">Payment Method</label>
              <select className="form-select" value={method} onChange={e => setMethod(e.target.value)}>
                <option value="upi">UPI</option>
                <option value="bank_transfer">Bank Transfer</option>
                <option value="cash">Cash</option>
              </select>
            </div>

            <div className="mb-3">
              <label className="form-label small fw-semibold">Payment Screenshot</label>
              <input ref={fileRef} type="file" accept="image/*" className="form-control" onChange={pickFile} />
              {preview && (
                <div className="mt-2 d-flex align-items-center gap-2">
                  <img src={preview} alt="Screenshot preview" style={{ width: 56, height: 56, objectFit: 'cover', borderRadius: 8, border: '1px solid #e2e8f0' }} />
                  <span className="text-muted small">Ready to submit</span>
                </div>
              )}
            </div>

            <div className="mb-3">
              <label className="form-label small fw-semibold">Note (optional)</label>
              <input type="text" className="form-control" placeholder="e.g. UPI reference / UTR number"
                value={notes} onChange={e => setNotes(e.target.value)} />
            </div>

            <button className="btn w-100 fw-semibold" disabled={!canSubmit}
              style={{ background: C.green, color: '#fff', borderRadius: 10 }}
              onClick={() => submitMutation.mutate()}>
              {submitMutation.isPending
                ? <span className="spinner-border spinner-border-sm"></span>
                : <><i className="bi bi-send-fill me-1"></i>Submit for Review</>}
            </button>
            <div className="text-muted text-center mt-2" style={{ fontSize: 11 }}>
              An admin will verify your screenshot before it's applied to your bill.
            </div>
          </div>

        </div>
      </div>
    </div>
  )
}

/* ── Single Bill Card ───────────────────────────── */
function BillCard({ bill }) {
  const [showInvoice, setShowInvoice] = useState(false)
  const [showSubmitPayment, setShowSubmitPayment] = useState(false)
  const st     = STATUS[bill.status] ?? STATUS.sent
  const isPaid = bill.status === 'paid'

  const payments        = bill.payments ?? []
  const pendingPayment  = payments.find(p => p.status === 'pending')
  const lastRejected     = !pendingPayment
    ? [...payments].filter(p => p.status === 'failed').sort((a, b) => b.id - a.id)[0]
    : null

  return (
    <>
      <div style={{
        background: '#fff', borderRadius: 18, marginBottom: 14,
        boxShadow: '0 2px 12px rgba(0,0,0,0.07)', overflow: 'hidden',
        border: `1px solid ${st.color}30`, borderTop: `4px solid ${st.color}`,
      }}>
        {/* Card header */}
        <div style={{ padding: '14px 16px 12px' }}>
          <div className="d-flex align-items-start justify-content-between">
            <div>
              <div style={{ fontWeight: 800, fontSize: 17, color: '#1e293b' }}>{bill.billing_month}</div>
              <div style={{ fontSize: 12, color: '#94a3b8', marginTop: 2 }}>Due: {fmtD(bill.due_date)}</div>
            </div>
            <span className="d-inline-flex align-items-center gap-1"
              style={{
                padding: '4px 10px', borderRadius: 20,
                background: st.bg, color: st.color, fontSize: 12, fontWeight: 700,
              }}>
              <i className={`bi ${st.icon}`} style={{ fontSize: 11 }}></i>{st.label}
            </span>
          </div>

          {/* Amount chips */}
          <div className="d-flex gap-2 mt-3">
            <div style={{ flex: 1, textAlign: 'center', padding: '8px 4px', background: '#fffcf8', borderRadius: 10 }}>
              <div style={{ fontWeight: 800, fontSize: 18, color: C.blue }}>
                ₹{Number(bill.grand_total ?? 0).toFixed(0)}
              </div>
              <div style={{ fontSize: 11, color: '#94a3b8' }}>Total</div>
            </div>
            <div style={{ flex: 1, textAlign: 'center', padding: '8px 4px', background: '#f0fdf4', borderRadius: 10 }}>
              <div style={{ fontWeight: 800, fontSize: 18, color: C.green }}>
                ₹{Number(bill.paid_amount ?? 0).toFixed(0)}
              </div>
              <div style={{ fontSize: 11, color: '#94a3b8' }}>Paid</div>
            </div>
          </div>
        </div>

        {/* Pending-review banner */}
        {pendingPayment && (
          <div className="mx-3 mb-3 p-2 d-flex align-items-center gap-2" style={{ background: '#fffbeb', borderRadius: 10, border: '1px solid #fde68a' }}>
            <i className="bi bi-hourglass-split" style={{ color: '#d97706' }}></i>
            <div style={{ fontSize: 12, color: '#92400e' }}>
              ₹{Number(pendingPayment.amount).toFixed(0)} submitted, awaiting admin approval
            </div>
          </div>
        )}

        {/* Last-rejected notice */}
        {lastRejected && (
          <div className="mx-3 mb-3 p-2 d-flex align-items-start gap-2" style={{ background: '#fef2f2', borderRadius: 10, border: '1px solid #fecaca' }}>
            <i className="bi bi-x-circle mt-1" style={{ color: C.red }}></i>
            <div style={{ fontSize: 12, color: '#991b1b' }}>
              Your last payment of ₹{Number(lastRejected.amount).toFixed(0)} was declined
              {lastRejected.admin_note ? `: ${lastRejected.admin_note}` : '.'} Please try again.
            </div>
          </div>
        )}

        {/* Action buttons */}
        <div className="d-flex gap-2 px-3 pb-3">
          <button onClick={() => setShowInvoice(true)}
            className="btn btn-sm flex-fill fw-semibold d-flex align-items-center justify-content-center gap-1"
            style={{ background: '#fff7ed', color: C.blue, border: `1px solid ${C.blue}30`, borderRadius: 10 }}>
            <i className="bi bi-receipt"></i> View Invoice
          </button>
          {isPaid && (
            <button onClick={() => setShowInvoice(true)}
              className="btn btn-sm fw-semibold d-flex align-items-center justify-content-center gap-1"
              style={{ background: '#ecfdf5', color: C.green, border: `1px solid ${C.green}30`, borderRadius: 10, minWidth: 110 }}>
              <i className="bi bi-download"></i> Download
            </button>
          )}
          {!isPaid && !pendingPayment && (
            <button onClick={() => setShowSubmitPayment(true)}
              className="btn btn-sm fw-semibold d-flex align-items-center justify-content-center gap-1"
              style={{ background: C.green, color: '#fff', borderRadius: 10, minWidth: 130 }}>
              <i className="bi bi-send-fill"></i> Submit Payment
            </button>
          )}
        </div>

        {/* Paid stamp */}
        {isPaid && (
          <div style={{ margin: '0 16px 14px', background: '#ecfdf5', borderRadius: 12, padding: '10px 14px', display: 'flex', alignItems: 'center', gap: 10, border: '1px solid #bbf7d0' }}>
            <i className="bi bi-patch-check-fill" style={{ color: C.green, fontSize: 22 }}></i>
            <div>
              <div style={{ fontWeight: 700, fontSize: 14, color: C.green }}>Fully Paid</div>
              <div style={{ fontSize: 12, color: '#065f46' }}>₹{Number(bill.paid_amount).toFixed(0)} received</div>
            </div>
          </div>
        )}

      </div>

      {showInvoice && <InvoiceModal billId={bill.id} onClose={() => setShowInvoice(false)} />}
      {showSubmitPayment && <SubmitPaymentModal bill={bill} onClose={() => setShowSubmitPayment(false)} />}
    </>
  )
}

/* ── Main Bills Page ────────────────────────────── */
export default function CustomerBills() {
  const { data, isLoading } = useQuery({
    queryKey: ['customer-bills'],
    queryFn: () => customerPortalApi.bills({ per_page: 12 }).then(r => r.data),
  })

  const bills        = data?.data ?? []
  const paidCount    = bills.filter(b => b.status === 'paid').length
  const pendingCount = bills.filter(b => b.status !== 'paid').length

  return (
    <div style={{ maxWidth: 540, margin: '0 auto' }}>

      {/* Header */}
      <div style={{ marginBottom: 16 }}>
        <div style={{ fontWeight: 800, fontSize: 22, color: '#1e293b' }}>My Bills</div>
        <div style={{ fontSize: 13, color: '#94a3b8', marginTop: 2 }}>
          Tap "View Invoice" to see full details and download PDF
        </div>
      </div>

      {/* Summary chips */}
      {bills.length > 0 && (
        <div style={{ display: 'flex', gap: 10, marginBottom: 20 }}>
          {[
            { label: 'Total Bills', value: bills.length, color: C.blue,   bg: '#fff7ed', icon: 'bi-receipt-cutoff' },
            { label: 'Paid',        value: paidCount,    color: C.green,  bg: '#ecfdf5', icon: 'bi-check2-circle'  },
            { label: 'Pending',     value: pendingCount, color: C.yellow, bg: '#fffbeb', icon: 'bi-clock'          },
          ].map(s => (
            <div key={s.label} style={{ flex: 1, borderRadius: 14, padding: '10px 10px', background: s.bg, display: 'flex', alignItems: 'center', gap: 8 }}>
              <div style={{ width: 30, height: 30, borderRadius: 8, background: s.color, display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
                <i className={`bi ${s.icon}`} style={{ color: '#fff', fontSize: 13 }}></i>
              </div>
              <div>
                <div style={{ fontWeight: 800, fontSize: 17, color: '#1e293b', lineHeight: 1 }}>{s.value}</div>
                <div style={{ fontSize: 10, color: '#94a3b8', marginTop: 1 }}>{s.label}</div>
              </div>
            </div>
          ))}
        </div>
      )}


      {/* Loading */}
      {isLoading && (
        <div style={{ textAlign: 'center', padding: '40px 0' }}>
          <div className="spinner-border" style={{ color: C.blue }}></div>
          <div style={{ marginTop: 12, color: '#94a3b8', fontSize: 13 }}>Loading bills…</div>
        </div>
      )}

      {/* Empty state */}
      {!isLoading && bills.length === 0 && (
        <div style={{ background: '#fff', borderRadius: 20, padding: '48px 24px', textAlign: 'center', boxShadow: '0 2px 12px rgba(0,0,0,0.06)' }}>
          <div style={{ fontSize: 52, marginBottom: 12 }}>🧾</div>
          <div style={{ fontWeight: 700, fontSize: 17, color: '#1e293b', marginBottom: 6 }}>No bills yet</div>
          <div style={{ fontSize: 13, color: '#94a3b8' }}>Bills will appear here once your supplier sends them</div>
        </div>
      )}

      {/* Bill cards */}
      {!isLoading && bills.map(bill => <BillCard key={bill.id} bill={bill} />)}

    </div>
  )
}
