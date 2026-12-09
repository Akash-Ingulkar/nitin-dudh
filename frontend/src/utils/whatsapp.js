// Send a bill's invoice link to the customer on WhatsApp — opens WhatsApp (app on phone,
// WhatsApp Web/Desktop on PC) with the customer's number and the message already typed.
// Uses the admin's own WhatsApp, so no WhatsApp Business API setup is needed.

/** Indian mobile → wa.me format (91XXXXXXXXXX). Returns '' if it doesn't look like a phone number. */
export function waNumber(phone) {
  let d = String(phone ?? '').replace(/\D/g, '')
  if (d.length === 11 && d.startsWith('0')) d = d.slice(1)
  if (d.length === 10) d = '91' + d
  return d.length >= 11 && d.length <= 15 ? d : ''
}

/** Public invoice link on the address the app is open at (Wi-Fi IP now, your domain later) */
export const invoiceUrl = (token) => `${window.location.origin}/invoice/${token}`

const monthName = (ym) => {
  if (!ym) return ''
  const [y, m] = String(ym).split('-').map(Number)
  return new Date(y, (m || 1) - 1, 1).toLocaleDateString('en-IN', { month: 'long', year: 'numeric' })
}
const rupees = (v) => `₹${Number(v ?? 0).toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`

export function invoiceMessage(bill, link) {
  const name = bill.customer?.user?.name ?? ''
  const due = Number(bill.outstanding_balance ?? 0)
  const dueDate = bill.due_date ? new Date(bill.due_date).toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' }) : ''
  const lines = [
    `Hello ${name} 🙏`,
    `Your milk bill for *${monthName(bill.billing_month)}* from *Nitin Dugdhalay* is ready.`,
    '',
    due > 0 ? `Amount due: *${rupees(due)}*${dueDate ? `\nPlease pay by: ${dueDate}` : ''}` : `Total: ${rupees(bill.grand_total)} — fully paid ✅`,
    '',
    `🧾 View bill${due > 0 ? ' & pay (Google Pay / PhonePe)' : ''}:`,
    link,
  ]
  if (due > 0) lines.push('', 'After paying, please upload the payment screenshot on the same link. Thank you!')
  return lines.join('\n')
}

/** Full wa.me URL; when the number is missing it opens WhatsApp to pick a contact */
export const whatsappUrl = (phone, text) => {
  const n = waNumber(phone)
  return `https://wa.me/${n}?text=${encodeURIComponent(text)}`
}
