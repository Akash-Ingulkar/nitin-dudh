import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { useAuth } from '../../context/AuthContext'
import { toast } from 'react-toastify'
import BrandLogo from '../../components/common/BrandLogo'

const DEMO = [
  { role: 'Admin',    color: '#ea580c', bg: '#fff3e8', border: '#fed7aa', phone: '9876543210',  pass: 'password123' },
  { role: 'Employee', color: '#7c2d12', bg: '#f0fdf4', border: '#bbf7d0', phone: '9123456789',  pass: 'password123' },
  { role: 'Customer', color: '#7c2d12', bg: '#fff7ed', border: '#fde68a', phone: '9111111111',  pass: 'password123' },
]

export default function LoginPage() {
  const [form, setForm]       = useState({ phone: '', password: '' })
  const [showPass, setShowPass] = useState(false)
  const [loading, setLoading]  = useState(false)
  const { login }   = useAuth()
  const navigate    = useNavigate()

  const handleSubmit = async (e) => {
    e.preventDefault()
    setLoading(true)
    try {
      const user = await login(form.phone, form.password)
      toast.success(`Welcome, ${user.name}!`)
      if (user.role === 'admin')    navigate('/admin/dashboard')
      else if (user.role === 'employee') navigate('/employee/dashboard')
      else navigate('/customer/dashboard')
    } catch (err) {
      toast.error(err.response?.data?.message || 'Login failed. Check your credentials.')
    } finally {
      setLoading(false)
    }
  }

  return (
    <div style={{ minHeight: '100vh', display: 'flex', background: '#fff8f1' }}>

      {/* ── Left branding panel ─────────────────────────── */}
      <div className="d-none d-lg-flex flex-column justify-content-between p-5"
        style={{
          width: '48%', flexShrink: 0, position: 'relative', overflow: 'hidden',
          background: 'radial-gradient(ellipse at 85% 10%, rgba(253,186,116,0.30), transparent 55%), radial-gradient(ellipse at 10% 95%, rgba(255,237,213,0.5), transparent 50%), linear-gradient(160deg, #fffdfa 0%, #fff8f1 55%, #fff2e6 100%)', borderRight: '1px solid #fde4cc',
        }}>

        {/* Decorative blobs */}
        <div style={{
          position: 'absolute', top: -80, right: -80, width: 320, height: 320,
          borderRadius: '50%', background: 'rgba(234,88,12,0.05)',
        }} />
        <div style={{
          position: 'absolute', bottom: -60, left: -60, width: 260, height: 260,
          borderRadius: '50%', background: 'rgba(234,88,12,0.05)',
        }} />
        <div style={{
          position: 'absolute', top: '40%', left: '60%', width: 140, height: 140,
          borderRadius: '50%', background: 'rgba(234,88,12,0.05)',
        }} />

        {/* Logo */}
        <div style={{ position: 'relative', zIndex: 1 }}>
          <div className="d-flex align-items-center gap-3 mb-5">
            <BrandLogo size={52} radius={16} style={{
              width: 52, height: 52, borderRadius: 16,
              background: '#fff',
              display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 26,
              backdropFilter: 'blur(4px)', border: '1px solid #fde4cc', boxShadow: '0 2px 8px rgba(234,88,12,0.06)',
            }} />
            <div>
              <div style={{ color: '#431407', fontWeight: 700, fontSize: 18, lineHeight: 1.2 }}>Nitin Dugdhalay</div>
              <div style={{ color: '#745e50', fontSize: 12 }}>Milk Delivery</div>
            </div>
          </div>

          <h2 style={{ color: '#ea580c', fontWeight: 800, fontSize: 36, lineHeight: 1.2, marginBottom: 16 }}>
            Fresh Milk,<br />Every Morning.
          </h2>
          <p style={{ color: '#745e50', fontSize: 15, maxWidth: 320, lineHeight: 1.7 }}>
            Manage your entire milk delivery operation — employees, customers, billing, and routes — from one smart dashboard.
          </p>
        </div>

        {/* Feature list */}
        <div style={{ position: 'relative', zIndex: 1 }}>
          {[
            { icon: '🚚', title: 'Daily Deliveries',    desc: 'Track cow & buffalo milk per customer' },
            { icon: '📊', title: 'Smart Reports',       desc: 'Day, week & month-wise analytics' },
            { icon: '💰', title: 'Billing & Payments',  desc: 'Auto-generate bills with rate history' },
            { icon: '👥', title: 'Team Management',     desc: 'Assign routes, lines & allocations' },
          ].map(f => (
            <div key={f.title} className="d-flex align-items-start gap-3 mb-4">
              <div style={{
                width: 40, height: 40, borderRadius: 12, flexShrink: 0,
                background: '#fff', backdropFilter: 'blur(4px)',
                border: '1px solid #fde4cc', boxShadow: '0 2px 8px rgba(234,88,12,0.06)',
                display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 18,
              }}>{f.icon}</div>
              <div>
                <div style={{ color: '#431407', fontWeight: 600, fontSize: 14 }}>{f.title}</div>
                <div style={{ color: '#745e50', fontSize: 12, marginTop: 2 }}>{f.desc}</div>
              </div>
            </div>
          ))}
        </div>

        {/* Bottom badge */}
        <div style={{ position: 'relative', zIndex: 1 }}>
          <div style={{
            display: 'inline-flex', alignItems: 'center', gap: 8,
            background: '#fff', border: '1px solid #fde4cc', boxShadow: '0 2px 8px rgba(234,88,12,0.06)',
            borderRadius: 50, padding: '8px 16px', backdropFilter: 'blur(4px)',
          }}>
            <span style={{ width: 8, height: 8, borderRadius: '50%', background: '#4ade80', flexShrink: 0, display: 'inline-block' }}></span>
            <span style={{ color: '#745e50', fontSize: 12 }}>System online — all services running</span>
          </div>
        </div>
      </div>

      {/* ── Right login panel ───────────────────────────── */}
      <div className="flex-grow-1 d-flex align-items-center justify-content-center p-4 p-lg-5">
        <div style={{ width: '100%', maxWidth: 420 }}>

          {/* Mobile logo */}
          <div className="d-lg-none text-center mb-5">
            <BrandLogo size={60} radius={18} style={{
              width: 60, height: 60, borderRadius: 18, margin: '0 auto 12px',
              background: 'linear-gradient(135deg, #ea580c, #f97316)',
              display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 28,
            }} />
            <h5 style={{ fontWeight: 800, color: '#431407', marginBottom: 4 }}>Nitin Dugdhalay Milk Delivery</h5>
            <p style={{ color: '#64748b', fontSize: 14 }}>Sign in to your account</p>
          </div>

          {/* Heading */}
          <div className="d-none d-lg-block mb-5">
            <h3 style={{ fontWeight: 800, color: '#431407', marginBottom: 6 }}>Welcome back 👋</h3>
            <p style={{ color: '#64748b', fontSize: 15 }}>Sign in to continue to your dashboard.</p>
          </div>

          {/* Form card */}
          <div style={{
            background: '#fff', borderRadius: 24,
            boxShadow: '0 4px 32px rgba(0,0,0,0.08), 0 1px 4px rgba(0,0,0,0.04)',
            padding: '36px 32px',
          }}>
            <form onSubmit={handleSubmit}>

              {/* Mobile Number */}
              <div className="mb-4">
                <label style={{ fontWeight: 600, fontSize: 13, color: '#374151', display: 'block', marginBottom: 6 }}>
                  Mobile Number
                </label>
                <div style={{ position: 'relative' }}>
                  <span style={{
                    position: 'absolute', left: 14, top: '50%', transform: 'translateY(-50%)',
                    color: '#9ca3af', fontSize: 16,
                  }}>
                    <i className="bi bi-phone"></i>
                  </span>
                  <input
                    type="tel" required
                    inputMode="numeric"
                    maxLength={10}
                    placeholder="9876543210"
                    value={form.phone}
                    onChange={e => setForm({ ...form, phone: e.target.value.replace(/\D/g, '').slice(0, 10) })}
                    style={{
                      width: '100%', paddingLeft: 42, paddingRight: 16, paddingTop: 12, paddingBottom: 12,
                      border: '1.5px solid #e5e7eb', borderRadius: 12, fontSize: 14, outline: 'none',
                      background: '#f9fafb', transition: 'border-color .2s',
                    }}
                    onFocus={e => e.target.style.borderColor = '#ea580c'}
                    onBlur={e => e.target.style.borderColor = '#e5e7eb'}
                  />
                </div>
              </div>

              {/* Password */}
              <div className="mb-5">
                <label style={{ fontWeight: 600, fontSize: 13, color: '#374151', display: 'block', marginBottom: 6 }}>
                  Password
                </label>
                <div style={{ position: 'relative' }}>
                  <span style={{
                    position: 'absolute', left: 14, top: '50%', transform: 'translateY(-50%)',
                    color: '#9ca3af', fontSize: 16,
                  }}>
                    <i className="bi bi-lock"></i>
                  </span>
                  <input
                    type={showPass ? 'text' : 'password'} required
                    placeholder="••••••••"
                    value={form.password}
                    onChange={e => setForm({ ...form, password: e.target.value })}
                    style={{
                      width: '100%', paddingLeft: 42, paddingRight: 44, paddingTop: 12, paddingBottom: 12,
                      border: '1.5px solid #e5e7eb', borderRadius: 12, fontSize: 14, outline: 'none',
                      background: '#f9fafb', transition: 'border-color .2s',
                    }}
                    onFocus={e => e.target.style.borderColor = '#ea580c'}
                    onBlur={e => e.target.style.borderColor = '#e5e7eb'}
                  />
                  <button type="button"
                    onClick={() => setShowPass(s => !s)}
                    style={{
                      position: 'absolute', right: 12, top: '50%', transform: 'translateY(-50%)',
                      background: 'none', border: 'none', color: '#9ca3af', cursor: 'pointer', fontSize: 15, padding: 4,
                    }}>
                    <i className={`bi ${showPass ? 'bi-eye-slash' : 'bi-eye'}`}></i>
                  </button>
                </div>
              </div>

              {/* Submit */}
              <button type="submit" disabled={loading}
                style={{
                  width: '100%', padding: '14px', borderRadius: 12, border: 'none', cursor: loading ? 'not-allowed' : 'pointer',
                  background: loading ? '#fdc9a0' : 'linear-gradient(135deg, #7c2d12 0%, #ea580c 100%)',
                  color: '#fff', fontWeight: 700, fontSize: 15,
                  boxShadow: loading ? 'none' : '0 4px 16px rgba(234,88,12,0.35)',
                  transition: 'all .2s', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 8,
                }}>
                {loading
                  ? <><span className="spinner-border spinner-border-sm"></span> Signing in…</>
                  : <><i className="bi bi-box-arrow-in-right"></i> Sign In</>}
              </button>
            </form>
          </div>

          {/* Demo credentials */}
          <div style={{ marginTop: 24 }}>
            <div style={{
              display: 'flex', alignItems: 'center', gap: 10, marginBottom: 14,
            }}>
              <div style={{ flex: 1, height: 1, background: '#e5e7eb' }}></div>
              <span style={{ fontSize: 11, color: '#9ca3af', fontWeight: 600, letterSpacing: 1, textTransform: 'uppercase' }}>
                Demo Credentials
              </span>
              <div style={{ flex: 1, height: 1, background: '#e5e7eb' }}></div>
            </div>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
              {DEMO.map(d => (
                <button key={d.role} type="button"
                  onClick={() => setForm({ phone: d.phone, password: d.pass })}
                  style={{
                    width: '100%', textAlign: 'left', padding: '10px 14px', borderRadius: 12, cursor: 'pointer',
                    background: d.bg, border: `1.5px solid ${d.border}`, display: 'flex', alignItems: 'center', gap: 10,
                    transition: 'transform .15s, box-shadow .15s',
                  }}
                  onMouseEnter={e => { e.currentTarget.style.transform = 'translateY(-1px)'; e.currentTarget.style.boxShadow = '0 4px 12px rgba(0,0,0,0.08)' }}
                  onMouseLeave={e => { e.currentTarget.style.transform = ''; e.currentTarget.style.boxShadow = '' }}>
                  <span style={{
                    fontWeight: 700, fontSize: 11, color: d.color, background: 'rgba(0,0,0,0.06)',
                    padding: '2px 8px', borderRadius: 6, flexShrink: 0,
                  }}>{d.role}</span>
                  <span style={{ fontSize: 13, color: '#374151' }}>{d.phone}</span>
                  <i className="bi bi-arrow-right-circle ms-auto" style={{ color: d.color, fontSize: 15 }}></i>
                </button>
              ))}
            </div>
          </div>

          <p style={{ textAlign: 'center', marginTop: 28, marginBottom: 0, fontSize: 12, color: '#9ca3af' }}>
            Design And developed By Akash Ingulkar · WhatsApp{' '}
            <a href="https://wa.me/919823918904" target="_blank" rel="noreferrer"
              style={{ color: '#6b7280', textDecoration: 'underline' }}>
              9823918904
            </a>
          </p>

        </div>
      </div>
    </div>
  )
}
