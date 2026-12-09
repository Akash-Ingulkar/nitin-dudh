// UPI "pay" links — open Google Pay / PhonePe / Paytm (or the phone's UPI app chooser)
// with the payee, amount and bill note already filled in. Only works on a phone that has the app.

const isIOS = () => typeof navigator !== 'undefined' && /iPhone|iPad|iPod/i.test(navigator.userAgent)

/** Returns null when no UPI ID is set or nothing is due */
export function upiLinks({ upiId, name, amount, note }) {
  const amt = Number(amount ?? 0)
  if (!upiId || !(amt > 0)) return null
  const q = new URLSearchParams({ pa: upiId, pn: name || 'Nitin Dugdhalay', am: amt.toFixed(2), cu: 'INR', tn: note || 'Milk bill' })
    .toString().replace(/\+/g, '%20').replace(/%40/g, '@')   // some apps reject an encoded @ in the UPI ID
  return {
    any:     `upi://pay?${q}`,
    gpay:    isIOS() ? `gpay://upi/pay?${q}` : `tez://upi/pay?${q}`,
    phonepe: `phonepe://pay?${q}`,
    paytm:   `paytmmp://pay?${q}`,
  }
}

/** UPI links for a bill object (needs bill.payment_upi_id from the API) */
export const billUpiLinks = (bill) => upiLinks({
  upiId:  bill?.payment_upi_id,
  name:   bill?.payment_upi_name,
  amount: bill?.outstanding_balance,
  note:   `Bill #${bill?.id} ${bill?.billing_month ?? ''}`.trim(),
})
