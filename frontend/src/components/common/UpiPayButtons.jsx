import { upiLinks } from '../../utils/upi'

const APPS = [
  ['gpay',    'Google Pay',    '#1a73e8', 'bi-google'],
  ['phonepe', 'PhonePe',       '#5f259f', 'bi-phone-fill'],
  ['paytm',   'Paytm',         '#00baf2', 'bi-wallet2'],
  ['any',     'Other UPI app', '#16a34a', 'bi-lightning-charge-fill'],
]

/** "Pay with Google Pay / PhonePe / Paytm" buttons — open the app with the UPI ID and amount filled in */
export default function UpiPayButtons({ upiId, name, amount, note, center = false }) {
  const links = upiLinks({ upiId, name, amount, note })
  if (!links) return null
  return (
    <div className={center ? 'text-center' : ''}>
      <div className={`d-flex flex-wrap gap-2 ${center ? 'justify-content-center' : ''}`}>
        {APPS.map(([k, label, bg, icon]) => (
          <a key={k} href={links[k]} className="btn btn-sm fw-semibold"
            style={{ background: bg, color: '#fff', borderRadius: 999, padding: '7px 14px' }}>
            <i className={`bi ${icon} me-1`}></i>{label}
          </a>
        ))}
      </div>
      <div className="text-muted mt-1" style={{ fontSize: 11.5 }}>
        Tap to pay ₹{Number(amount).toFixed(2)} — the app opens with the amount filled in · UPI ID: {upiId}
      </div>
    </div>
  )
}
