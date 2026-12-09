import { groupProductSales } from './productSales'
import { billUpiLinks } from './upi'

const esc = (s) => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]))
/* ── Shared invoice renderer ──────────────────────────────────────────
   Builds the printable invoice HTML used across the app (admin bulk
   "Print Bills", admin single-bill "View Invoice", and employee
   "View Invoice"). Keeping this in one place means every invoice looks
   identical no matter who's viewing it, and a billing field update only
   needs to happen here.
   ────────────────────────────────────────────────────────────────── */

const fmt  = (n) => Number(n ?? 0).toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })
const fmtD = (s) => s ? String(s).slice(0, 10) : '—'

// Full URL of an uploaded file — the print window is about:blank, so a relative /storage path must get the site origin
const STORAGE_BASE = import.meta.env.VITE_STORAGE_URL || 'http://localhost:8000/storage'
const storageUrl = (path) => {
  const base = STORAGE_BASE.startsWith('/') ? `${window.location.origin}${STORAGE_BASE}` : STORAGE_BASE
  return `${base.replace(/\/$/, '')}/${path}`
}

const INVOICE_STATUS_LABELS = {
  draft: 'Draft', generated: 'Generated', sent: 'Sent',
  partially_paid: 'Partial', paid: 'Paid',
}

/** Builds one invoice's inner markup (no <html>/<style> wrapper) — bill must
 *  be the flat shape returned by billingApi.get()/employeeBillApi.get()
 *  (bill fields at the top level, plus bill.customer.user.{name,phone,email}).
 *  deliveries is an array of { delivery_date, delivered_cow_liters, delivered_buffalo_liters, delivered_liters }. */
export function buildInvoiceHtml(bill, deliveries = [], productSales = null) {
  const stLabel     = INVOICE_STATUS_LABELS[bill.status] ?? INVOICE_STATUS_LABELS.draft
  const prevDue     = Number(bill.previous_due ?? 0)
  const outstanding = Number(bill.outstanding_balance ?? 0)
  const isPaid      = outstanding <= 0

  const upi = isPaid ? null : billUpiLinks(bill)

  const sorted = [...deliveries].sort((a, b) => a.delivery_date.localeCompare(b.delivery_date))

  // Status badge color mapping
  const stColor = { draft:'#64748b', generated:'#ea580c', sent:'#0891b2', partially_paid:'#d97706', paid:'#059669' }
  const stBg    = { draft:'#f1f5f9', generated:'#fff7ed', sent:'#ecfeff', partially_paid:'#fffbeb', paid:'#ecfdf5' }
  const sc = stColor[bill.status] ?? '#64748b'
  const sb = stBg[bill.status]   ?? '#f1f5f9'

  // Aggregated charge rows (always 2 rows max — keeps charges table compact)
  const cowRow = Number(bill.cow_liters) > 0
    ? `<tr><td>🐄 Cow Milk</td>
        <td class="c">${Number(bill.cow_liters).toFixed(2)} L</td>
        <td class="c">₹${Number(bill.cow_rate).toFixed(2)}</td>
        <td class="r">₹${fmt(bill.cow_subtotal)}</td></tr>` : ''

  const bufRow = Number(bill.buffalo_liters) > 0
    ? `<tr><td>🐃 Buffalo Milk</td>
        <td class="c">${Number(bill.buffalo_liters).toFixed(2)} L</td>
        <td class="c">₹${Number(bill.buffalo_rate).toFixed(2)}</td>
        <td class="r">₹${fmt(bill.buffalo_subtotal)}</td></tr>` : ''

  // Extra products (ghee, paneer…) — one row per product and price
  const productRows = groupProductSales(productSales ?? bill.product_sales ?? []).map(p =>
    `<tr><td>${p.name} <span style="color:#94a3b8;font-size:11px">(${p.unit})</span></td>
        <td class="c">${p.quantity}</td>
        <td class="c">₹${p.rate.toFixed(2)}</td>
        <td class="r">₹${fmt(p.amount)}</td></tr>`).join('')

  const adjRow = Number(bill.adjustments) !== 0
    ? `<tr class="sub"><td colspan="3" class="r">Adjustment</td>
        <td class="r">${Number(bill.adjustments) < 0 ? '−' : '+'}₹${fmt(Math.abs(bill.adjustments))}</td></tr>` : ''

  const prevRow = prevDue > 0
    ? `<tr class="sub"><td colspan="3" class="r">Previous Balance</td><td class="r" style="color:#dc2626">₹${fmt(prevDue)}</td></tr>`
    : prevDue < 0
    ? `<tr class="sub"><td colspan="3" class="r">Advance Credit</td><td class="r" style="color:#059669">−₹${fmt(Math.abs(prevDue))}</td></tr>` : ''

  // Delivery log — split into two columns to fit 30 days on one page
  let deliverySection = ''
  if (sorted.length > 0) {
    const half = Math.ceil(sorted.length / 2)
    const leftDays  = sorted.slice(0, half)
    const rightDays = sorted.slice(half)

    const dayRow = (d) => {
      const cow = Number(d.delivered_cow_liters)
      const buf = Number(d.delivered_buffalo_liters)
      const tot = Number(d.delivered_liters)
      const dateStr = new Date(d.delivery_date)
        .toLocaleDateString('en-IN', { day: '2-digit', month: 'short', weekday: 'short' })
      return `<tr>
        <td class="dl-date">${dateStr}</td>
        <td class="dl-num" style="color:#92400e">${cow > 0 ? cow.toFixed(2) : '—'}</td>
        <td class="dl-num" style="color:#5b21b6">${buf > 0 ? buf.toFixed(2) : '—'}</td>
        <td class="dl-num dl-tot">${tot.toFixed(2)}</td>
      </tr>`
    }

    const miniHead = `<thead><tr>
      <th style="text-align:left">Date</th>
      <th style="text-align:right">🐄 Cow</th>
      <th style="text-align:right">🐃 Buf</th>
      <th style="text-align:right">Total</th>
    </tr></thead>`

    deliverySection = `
    <div class="dl-wrap">
      <div class="dl-label">Delivery Log — ${sorted.length} days</div>
      <div class="dl-cols">
        <table class="dl-table">${miniHead}<tbody>${leftDays.map(dayRow).join('')}</tbody></table>
        ${rightDays.length > 0 ? `<table class="dl-table">${miniHead}<tbody>${rightDays.map(dayRow).join('')}</tbody></table>` : '<div style="flex:1"></div>'}
      </div>
    </div>`
  }

  return `
    <div class="invoice-page">

      <div class="banner">
        <div style="display:flex;align-items:center;gap:10px">
          <div class="logo">🥛</div>
          <div>
            <div class="brand-name">Nitin Dugdhalay</div>
            <div class="brand-sub">Milk Delivery Management</div>
          </div>
        </div>
        <div style="text-align:right">
          <div class="inv-label">INVOICE</div>
          <div class="inv-meta">Bill <b>#${bill.id}</b> &nbsp;·&nbsp; <b>${bill.billing_month}</b></div>
          <div class="inv-meta">Due: <b>${fmtD(bill.due_date)}</b></div>
          <span class="st-badge" style="background:${sb};color:${sc};border-color:${sc}">● ${stLabel}</span>
        </div>
      </div>

      <div class="info-row">
        <div class="info-card">
          <div class="sec-title">Bill To</div>
          <div style="font-weight:800;font-size:14px;margin-bottom:3px">${bill.customer?.user?.name ?? '—'}</div>
          ${bill.customer?.user?.phone ? `<div class="meta">📞 ${bill.customer.user.phone}</div>` : ''}
          ${bill.customer?.user?.email ? `<div class="meta">✉ ${bill.customer.user.email}</div>` : ''}
        </div>
        <div class="info-card" style="text-align:right">
          <div class="sec-title">Invoice Summary</div>
          <div style="font-size:11px;color:#64748b;margin-bottom:2px">Grand Total &nbsp;<b style="color:#1e293b">₹${fmt(bill.grand_total)}</b></div>
          <div style="font-size:11px;color:#64748b;margin-bottom:4px">Amount Paid &nbsp;<b style="color:#059669">₹${fmt(bill.paid_amount)}</b></div>
          <div style="font-size:13px;font-weight:900;color:${isPaid ? '#059669' : '#dc2626'}">${isPaid ? 'Fully Paid ✓' : 'Due: ₹' + fmt(outstanding)}</div>
        </div>
        <div class="info-card" style="text-align:center">
          <div class="sec-title">Total Delivered</div>
          <div style="font-size:20px;font-weight:900;color:#0284c7">${Number(bill.total_liters ?? 0).toFixed(2)} L</div>
          <div style="font-size:10px;color:#92400e;margin-top:2px">${Number(bill.cow_liters) > 0 ? '🐄 ' + Number(bill.cow_liters).toFixed(2) + ' L' : ''}</div>
          <div style="font-size:10px;color:#5b21b6">${Number(bill.buffalo_liters) > 0 ? '🐃 ' + Number(bill.buffalo_liters).toFixed(2) + ' L' : ''}</div>
        </div>
      </div>

      <div class="sec-title" style="margin:10px 0 6px">Charges</div>
      <table class="charges-table">
        <thead><tr>
          <th style="text-align:left">Description</th>
          <th class="c">Qty</th>
          <th class="c">Rate</th>
          <th class="r">Amount</th>
        </tr></thead>
        <tbody>
          ${cowRow}${bufRow}${productRows}
          <tr class="sub"><td colspan="3" class="r">Subtotal</td><td class="r">₹${fmt(Number(bill.subtotal ?? 0) + Number(bill.products_amount ?? 0))}</td></tr>
          ${adjRow}${prevRow}
        </tbody>
        <tfoot>
          <tr class="grand"><td colspan="3" class="r">GRAND TOTAL</td><td class="r">₹${fmt(bill.grand_total)}</td></tr>
          ${Number(bill.paid_amount) > 0 ? `<tr class="paid"><td colspan="3" class="r">Amount Paid</td><td class="r">₹${fmt(bill.paid_amount)}</td></tr>` : ''}
          <tr class="${isPaid ? 'bal-ok' : 'bal-due'}">
            <td colspan="3" class="r">${isPaid ? 'FULLY PAID ✓' : 'BALANCE DUE'}</td>
            <td class="r">${isPaid ? '₹0.00' : '₹' + fmt(outstanding)}</td>
          </tr>
        </tfoot>
      </table>

      ${!isPaid && (bill.payment_qr || upi) ? `
      <div class="pay-box">
        ${bill.payment_qr ? `<img src="${storageUrl(bill.payment_qr)}" alt="UPI QR" />` : ''}
        <div>
          <div class="pay-title">${bill.payment_qr ? 'Scan &amp; Pay by UPI' : 'Pay by UPI'}</div>
          <div class="pay-amt">₹${fmt(outstanding)}</div>
          <div class="pay-note">${bill.payment_qr ? 'Open any UPI app (GPay, PhonePe, Paytm…), scan this QR code and pay the balance due.' : 'Pay the balance due with any UPI app.'}${bill.due_date ? ` Please pay by <b>${fmtD(bill.due_date)}</b>.` : ''}${bill.payment_upi_id ? `<br/>UPI ID: <b>${esc(bill.payment_upi_id)}</b>` : ''}</div>
          ${upi ? `
          <div class="pay-btns">
            <a class="pay-btn gpay" href="${upi.gpay}" target="_top">Google Pay</a>
            <a class="pay-btn phonepe" href="${upi.phonepe}" target="_top">PhonePe</a>
            <a class="pay-btn paytm" href="${upi.paytm}" target="_top">Paytm</a>
            <a class="pay-btn any" href="${upi.any}" target="_top">Other UPI app</a>
          </div>
          <div class="pay-btn-hint">Tap a button on your phone — the app opens with the amount filled in.</div>` : ''}
        </div>
      </div>` : ''}

      ${deliverySection}

      <div class="footer">
        <b style="color:#9a3412">Thank you for your business!</b> &nbsp;·&nbsp;
        Nitin Dugdhalay &nbsp;·&nbsp; Printed on ${new Date().toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' })}
      </div>
    </div>`
}

const INVOICE_DOC_STYLE = `
  *{box-sizing:border-box;margin:0;padding:0;-webkit-print-color-adjust:exact!important;print-color-adjust:exact!important}
  body{font-family:'Segoe UI',Arial,sans-serif;font-size:12px;color:#1e293b;background:#fffaf5}

  /* Page */
  .invoice-page{max-width:780px;margin:20px auto;background:#fff;border-radius:14px;
    box-shadow:0 4px 20px rgba(154,52,18,.1);overflow:hidden;page-break-after:always}
  .invoice-page:last-child{page-break-after:avoid}

  /* Banner */
  .banner{display:flex;justify-content:space-between;align-items:flex-start;
    background:linear-gradient(135deg,#7c2d12,#9a3412 50%,#f97316);
    color:#fff;padding:18px 24px;position:relative;overflow:hidden}
  .banner::after{content:'';position:absolute;top:-40px;right:-40px;width:140px;height:140px;
    border-radius:50%;background:rgba(255,255,255,.06)}
  .logo{width:40px;height:40px;border-radius:10px;background:rgba(255,255,255,.18);
    display:flex;align-items:center;justify-content:center;font-size:20px;
    border:1px solid rgba(255,255,255,.25);flex-shrink:0}
  .brand-name{font-size:17px;font-weight:800;color:#fff}
  .brand-sub{font-size:9.5px;color:rgba(255,255,255,.75);margin-top:1px}
  .inv-label{font-size:22px;font-weight:900;letter-spacing:4px;color:#fff}
  .inv-meta{font-size:10px;color:rgba(255,255,255,.8);margin-top:2px}
  .inv-meta b{color:#fff}
  .st-badge{display:inline-block;padding:2px 10px;border-radius:20px;font-size:10px;font-weight:700;
    border:1px solid;margin-top:5px}

  /* Info row */
  .info-row{display:flex;gap:10px;padding:12px 24px;border-bottom:1px solid #f1f5f9}
  .info-card{flex:1;background:#fffcf8;border:1px solid #e8edfb;border-radius:8px;padding:10px 12px}
  .sec-title{font-size:8.5px;font-weight:800;text-transform:uppercase;letter-spacing:1.2px;color:#94a3b8}
  .meta{font-size:10px;color:#64748b;margin-top:2px}

  /* Charges table */
  .charges-table{width:100%;border-collapse:collapse;font-size:11.5px}
  .charges-table th{background:#9a3412;color:#fff;font-size:9.5px;font-weight:700;
    text-transform:uppercase;letter-spacing:.5px;padding:7px 24px}
  .charges-table td{padding:6px 24px;border-bottom:1px solid #f1f5f9}
  .charges-table tbody tr:nth-child(even){background:#fffcf8}
  .c{text-align:center}.r{text-align:right}
  .sub td{background:#f8fafc!important;color:#64748b;font-size:10.5px}
  .grand td{background:#9a3412!important;color:#fff!important;font-weight:900;font-size:13px;padding:10px 24px}
  .paid td{background:#f0fdf4!important;color:#059669!important;font-weight:700;border-top:2px solid #bbf7d0}
  .bal-due td{background:#fef2f2!important;color:#dc2626!important;font-weight:900;font-size:12px;border-top:2px solid #fecaca}
  .bal-ok td{background:#f0fdf4!important;color:#059669!important;font-weight:900;font-size:12px;border-top:2px solid #bbf7d0}

  /* Delivery log — 2-column compact grid */
  .dl-wrap{padding:10px 24px 0}
  .dl-label{font-size:8.5px;font-weight:800;text-transform:uppercase;letter-spacing:1.2px;
    color:#9a3412;margin-bottom:6px;display:flex;align-items:center;gap:6px}
  .dl-label::after{content:'';flex:1;height:1px;background:#e2e8f0}
  .dl-cols{display:flex;gap:12px}
  .dl-table{flex:1;border-collapse:collapse;font-size:10px}
  .dl-table th{background:#fffaf5;color:#9a3412;font-size:8.5px;font-weight:700;
    text-transform:uppercase;letter-spacing:.4px;padding:4px 6px;border-bottom:1px solid #c7d2fe}
  .dl-table td{padding:2px 6px;border-bottom:1px solid #f1f5f9;vertical-align:middle}
  .dl-table tbody tr:nth-child(even){background:#fffcf8}
  .dl-date{font-size:9.5px;color:#475569;white-space:nowrap}
  .dl-num{text-align:right;font-weight:600}
  .dl-tot{color:#9a3412;font-weight:700}

  /* UPI payment QR */
  .pay-box{display:flex;align-items:center;gap:18px;margin:10px 24px 0;padding:8px 14px;
    border:1.5px dashed #fdba74;border-radius:10px;background:#fff7ed;page-break-inside:avoid}
  .pay-box img{width:170px;height:170px;object-fit:contain;background:#fff;border:1px solid #fed7aa;border-radius:8px;flex-shrink:0}
  .pay-title{font-size:15px;font-weight:800;color:#9a3412}
  .pay-amt{font-size:24px;font-weight:900;color:#dc2626;margin:2px 0}
  .pay-note{font-size:11.5px;color:#64748b;line-height:1.45}
  .pay-btns{display:flex;flex-wrap:wrap;gap:6px;margin-top:8px}
  .pay-btn{display:inline-block;padding:7px 14px;border-radius:999px;color:#fff!important;font-weight:700;font-size:12px;text-decoration:none}
  .pay-btn.gpay{background:#1a73e8}.pay-btn.phonepe{background:#5f259f}.pay-btn.paytm{background:#00baf2}.pay-btn.any{background:#16a34a}
  .pay-btn-hint{font-size:10px;color:#94a3b8;margin-top:4px}

  /* Footer */
  .footer{text-align:center;color:#94a3b8;font-size:9.5px;padding:12px 24px 16px;
    border-top:1px dashed #e2e8f0;margin-top:12px}

  /* Phone screens — stack the cards and let nothing get cut off (never applies to print/PDF) */
  @media screen and (max-width: 620px){
    body{background:#fff}
    .invoice-page{margin:0;border-radius:0;box-shadow:none}
    .banner{flex-direction:column;gap:12px;padding:16px}
    .banner > div:last-child{text-align:left!important}
    .inv-label{font-size:18px;letter-spacing:3px}
    .info-row{flex-direction:column;padding:12px 14px;gap:8px}
    .info-card{text-align:left!important;display:block}
    .charges-table{font-size:12px}
    .charges-table th{padding:7px 6px;font-size:9px;letter-spacing:.2px}
    .charges-table td{padding:7px 6px;word-break:break-word}
    .charges-table th:first-child,.charges-table td:first-child{padding-left:14px}
    .charges-table th:last-child,.charges-table td:last-child{padding-right:14px;white-space:nowrap}
    .charges-table td.c{white-space:nowrap}
    .grand td{padding:10px 14px;font-size:12.5px}
    .sec-title[style]{margin-left:14px!important}
    .pay-box{flex-direction:column;text-align:center;margin:12px 14px 0;gap:10px}
    .pay-btns{justify-content:center}
    .dl-wrap{padding:10px 14px 0}
    .dl-cols{flex-direction:column;gap:0}
    .dl-table{width:100%;font-size:11.5px}
    .dl-table td{padding:5px 6px}
    .dl-cols .dl-table + .dl-table thead{display:none}
    .footer{padding:12px 14px 16px}
  }

  @media print{
    body{background:#fff}
    .pay-btns,.pay-btn-hint{display:none}
    .invoice-page{box-shadow:none;border-radius:0;max-width:100%;margin:0}
    @page{margin:8mm;size:A4 portrait}
  }
`

/** Wraps one or more invoice-page blocks into a complete standalone HTML
 *  document ready to hand to a new window. `items` is an array of
 *  { bill, deliveries } — pass a single-item array for a one-bill view. */
export function renderInvoiceDocument(items, title = 'Invoice') {
  const invoicesHtml = items.map(({ bill, deliveries, productSales }) => buildInvoiceHtml(bill, deliveries ?? [], productSales)).join('')

  return `<!DOCTYPE html><html><head>
    <meta charset="UTF-8"/>
    <meta name="viewport" content="width=device-width, initial-scale=1"/>
    <title>${title}</title>
    <style>${INVOICE_DOC_STYLE}</style>
  </head><body>${invoicesHtml}</body></html>`
}

/** Opens a new window, writes the given HTML, and triggers print. Returns
 *  false if the popup was blocked (caller should show its own error toast). */
export function openInvoicePrintWindow(html) {
  const win = window.open('', '_blank')
  if (!win) return false
  win.document.write(html)
  win.document.close()
  win.focus()
  // wait for images (the payment QR) to load so they appear in the print / PDF
  const imgs = [...win.document.images]
  const loaded = Promise.all(imgs.map(img => img.complete ? null : new Promise(r => { img.onload = img.onerror = r })))
  Promise.race([loaded, new Promise(r => setTimeout(r, 4000))]).then(() => setTimeout(() => win.print(), 300))
  return true
}
