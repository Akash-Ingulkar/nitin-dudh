import { Outlet, NavLink, useNavigate, useLocation } from 'react-router-dom'
import { useAuth } from '../../context/AuthContext'
import { toast } from 'react-toastify'
import BrandLogo from '../common/BrandLogo'

const NAV = [
  { to: '/customer/dashboard',  icon: 'bi-house-heart-fill', label: 'Home'      },
  { to: '/customer/shop',       icon: 'bi-bag-heart-fill',   label: 'Shop'      },
  { to: '/customer/deliveries', icon: 'bi-truck-front-fill', label: 'Deliveries'},
  { to: '/customer/bills',      icon: 'bi-receipt-cutoff',   label: 'Bills'     },
  { to: '/customer/payments',   icon: 'bi-credit-card-2-front-fill', label: 'Payments' },
]

export default function CustomerLayout() {
  const { user, logout } = useAuth()
  const navigate = useNavigate()
  const location = useLocation()

  const handleLogout = async () => {
    await logout()
    toast.info('Logged out')
    navigate('/login')
  }

  const initials = user?.name?.charAt(0)?.toUpperCase() ?? 'C'

  return (
    <div style={{ minHeight: '100vh', background: '#fffaf5', paddingBottom: 76 }}>

      {/* ── Header ───────────────────────────────── */}
      <header style={{
        background: 'linear-gradient(135deg, #ea580c 0%, #c2410c 100%)',
        padding: '14px 20px',
        position: 'sticky', top: 0, zIndex: 100,
        boxShadow: '0 4px 20px rgba(234,88,12,0.3)',
      }}>
        <div className="d-flex align-items-center justify-content-between">
          <div className="d-flex align-items-center gap-3">
            <BrandLogo size={40} radius={12} style={{
              width: 40, height: 40,
              background: 'rgba(255,255,255,0.2)',
              borderRadius: 12, fontSize: 20,
              display: 'flex', alignItems: 'center', justifyContent: 'center',
              backdropFilter: 'blur(10px)',
              border: '1px solid rgba(255,255,255,0.3)',
            }} />
            <div>
              <div style={{ color: '#fff', fontWeight: 700, fontSize: 16, lineHeight: 1.2 }}>Nitin Dugdhalay</div>
              <div style={{ color: 'rgba(255,255,255,0.7)', fontSize: 11 }}>Customer Portal</div>
            </div>
          </div>

          <div className="d-flex align-items-center gap-2">
            <div style={{
              width: 36, height: 36, borderRadius: '50%',
              background: 'rgba(255,255,255,0.25)',
              display: 'flex', alignItems: 'center', justifyContent: 'center',
              color: '#fff', fontWeight: 700, fontSize: 15,
              border: '2px solid rgba(255,255,255,0.4)',
            }}>{initials}</div>
            <div style={{ color: '#fff', fontSize: 13, fontWeight: 600 }}>{user?.name}</div>
            <button onClick={handleLogout} style={{
              background: 'rgba(255,255,255,0.15)',
              border: '1px solid rgba(255,255,255,0.3)',
              color: '#fff', borderRadius: 8,
              padding: '4px 10px', fontSize: 12, cursor: 'pointer',
            }}>
              <i className="bi bi-box-arrow-right"></i>
            </button>
          </div>
        </div>
      </header>

      {/* ── Content ───────────────────────────────── */}
      <main style={{ padding: '16px 16px 0' }}>
        <Outlet />
      </main>

      {/* ── Bottom Nav ────────────────────────────── */}
      <nav style={{
        position: 'fixed', bottom: 0, left: 0, right: 0,
        background: '#fff',
        borderTop: '1px solid #e8eaf0',
        display: 'flex',
        boxShadow: '0 -4px 20px rgba(0,0,0,0.08)',
        zIndex: 100,
      }}>
        {NAV.map(({ to, icon, label }) => {
          const active = location.pathname.startsWith(to)
          return (
            <NavLink key={to} to={to} style={{
              flex: 1, display: 'flex', flexDirection: 'column',
              alignItems: 'center', padding: '10px 0 8px',
              textDecoration: 'none',
              color: active ? '#ea580c' : '#94a3b8',
              position: 'relative', transition: 'color 0.2s',
            }}>
              {active && (
                <div style={{
                  position: 'absolute', top: 0, left: '25%', right: '25%',
                  height: 3,
                  background: 'linear-gradient(90deg, #ea580c, #c2410c)',
                  borderRadius: '0 0 4px 4px',
                }} />
              )}
              <i className={`bi ${icon}`} style={{ fontSize: 22, marginBottom: 3 }}></i>
              <span style={{ fontSize: 11, fontWeight: active ? 700 : 500 }}>{label}</span>
            </NavLink>
          )
        })}
      </nav>

    </div>
  )
}
