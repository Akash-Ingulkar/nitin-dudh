/**
 * New-order ringtone — generated with the Web Audio API (no sound file needed).
 *
 * Browsers only allow sound after the user has tapped/clicked the page once, so the audio is
 * "unlocked" on the first tap anywhere. The ring repeats until stopOrderRing() is called
 * (admin: when every new order is accepted; employee: when Orders is opened) or the time limit passes.
 */
import { useEffect, useRef } from 'react'

let ctx = null
let loop = null
let stopTimer = null

const MUTE_KEY = 'nd-order-sound-muted'
export const isSoundMuted = () => { try { return localStorage.getItem(MUTE_KEY) === '1' } catch { return false } }
export const setSoundMuted = (m) => { try { localStorage.setItem(MUTE_KEY, m ? '1' : '0') } catch { /* ignore */ } if (m) stopOrderRing() }

function audio() {
  if (!ctx) {
    const AC = window.AudioContext || window.webkitAudioContext
    if (!AC) return null
    ctx = new AC()
  }
  if (ctx.state === 'suspended') ctx.resume().catch(() => {})
  return ctx
}

// unlock on the first user gesture
if (typeof window !== 'undefined') {
  const unlock = () => { audio(); ['pointerdown', 'keydown', 'touchstart'].forEach(e => window.removeEventListener(e, unlock)) }
  ;['pointerdown', 'keydown', 'touchstart'].forEach(e => window.addEventListener(e, unlock, { passive: true }))
}

/** one bell note: a sine tone + a softer octave overtone with a quick attack and long decay */
function bell(ac, freq, at, dur = 0.55, vol = 0.32) {
  ;[[freq, vol], [freq * 2, vol * 0.25]].forEach(([f, v]) => {
    const o = ac.createOscillator()
    const g = ac.createGain()
    o.type = 'sine'
    o.frequency.setValueAtTime(f, at)
    g.gain.setValueAtTime(0.0001, at)
    g.gain.exponentialRampToValueAtTime(v, at + 0.015)
    g.gain.exponentialRampToValueAtTime(0.0001, at + dur)
    o.connect(g).connect(ac.destination)
    o.start(at)
    o.stop(at + dur + 0.05)
  })
}

/** one "ring" of a classic telephone: a fast warble between two tones */
function ringBurst(ac, at, dur = 0.42, vol = 0.22) {
  const o = ac.createOscillator()
  const g = ac.createGain()
  o.type = 'triangle'
  for (let x = 0, hi = true; x < dur; x += 0.025, hi = !hi) {
    o.frequency.setValueAtTime(hi ? 1320 : 1050, at + x)
  }
  g.gain.setValueAtTime(0.0001, at)
  g.gain.exponentialRampToValueAtTime(vol, at + 0.012)
  g.gain.setValueAtTime(vol, at + dur - 0.04)
  g.gain.exponentialRampToValueAtTime(0.0001, at + dur)
  o.connect(g).connect(ac.destination)
  o.start(at)
  o.stop(at + dur + 0.02)
}

/** "ring-ring" — two telephone bursts, then a short bright ding so it sounds like an order alert */
function playTune() {
  const ac = audio()
  if (!ac || ac.state !== 'running') return
  const t = ac.currentTime + 0.02
  ringBurst(ac, t)
  ringBurst(ac, t + 0.55)
  bell(ac, 1760, t + 1.15, 0.6, 0.2)   // A6 ding at the end
}

/** start ringing (repeats every 2.4 s) — no-op if muted */
export function startOrderRing(maxSeconds = 45) {
  if (isSoundMuted()) return
  stopOrderRing()
  playTune()
  if (navigator.vibrate) navigator.vibrate([300, 150, 300, 150, 300])
  loop = setInterval(() => {
    playTune()
    if (navigator.vibrate) navigator.vibrate([300, 150, 300])
  }, 2400)
  stopTimer = setTimeout(stopOrderRing, maxSeconds * 1000)
}

export function stopOrderRing() {
  if (loop) clearInterval(loop)
  if (stopTimer) clearTimeout(stopTimer)
  loop = null
  stopTimer = null
  if (navigator.vibrate) navigator.vibrate(0)
}

/** tell the admin panel an order was accepted/cancelled → it stops ringing straight away (no server wait) */
export function markOrderHandled(id) {
  window.dispatchEvent(new CustomEvent('nd-order-handled', { detail: Number(id) }))
}

/** play the tune once (for the "test sound" button) */
export function testOrderSound() { audio(); setTimeout(playTune, 60) }

/**
 * Ring when `latestId` goes up compared with the last order this browser has seen.
 * The first time (nothing stored yet) it just remembers the current order without ringing.
 */
export function useNewOrderAlert(latestId, storageKey, onNew, { maxSeconds = 45 } = {}) {
  const cb = useRef(onNew)
  cb.current = onNew
  useEffect(() => {
    if (latestId == null) return
    let seen = null
    try { seen = localStorage.getItem(storageKey) } catch { /* ignore */ }
    const id = Number(latestId)
    if (seen !== null && id > Number(seen)) {
      startOrderRing(maxSeconds)
      cb.current?.(id, Number(seen))
    }
    try { localStorage.setItem(storageKey, String(Math.max(id, Number(seen ?? 0)))) } catch { /* ignore */ }
  }, [latestId, storageKey, maxSeconds])

  useEffect(() => () => stopOrderRing(), [])
}
