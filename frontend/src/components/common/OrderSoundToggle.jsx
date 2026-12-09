import { useState } from 'react'
import { isSoundMuted, setSoundMuted, testOrderSound } from '../../utils/orderAlert'

/** 🔔 button: turns the new-order ring on/off. Turning it on plays the tune once (and unlocks audio). */
export default function OrderSoundToggle({ dark = false }) {
  const [muted, setMuted] = useState(isSoundMuted())
  const toggle = () => {
    const m = !muted
    setSoundMuted(m)
    setMuted(m)
    if (!m) testOrderSound()
  }
  return (
    <button type="button" onClick={toggle}
      title={muted ? 'New-order sound is OFF — tap to turn on' : 'New-order sound is ON — tap to mute'}
      aria-label="New order sound"
      style={{
        width: 36, height: 36, borderRadius: 10, display: 'grid', placeItems: 'center', fontSize: 17, cursor: 'pointer', flexShrink: 0,
        background: dark ? 'rgba(255,255,255,0.15)' : (muted ? '#f1f5f9' : '#fff7ed'),
        border: dark ? '1px solid rgba(255,255,255,0.3)' : `1px solid ${muted ? '#e2e8f0' : '#fdba74'}`,
        color: dark ? '#fff' : (muted ? '#94a3b8' : '#ea580c'),
      }}>
      <i className={`bi ${muted ? 'bi-bell-slash' : 'bi-bell-fill'}`}></i>
    </button>
  )
}
