import { Outlet, NavLink, useNavigate, useLocation } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import { useAuth } from '../../context/AuthContext'
import { toast } from 'react-toastify'
import LanguageSwitcher from '../common/LanguageSwitcher'
import BrandLogo from '../common/BrandLogo'
import { useQuery } from '@tanstack/react-query'
import OrderSoundToggle from '../common/OrderSoundToggle'
import { useNewOrderAlert, stopOrderRing } from '../../utils/orderAlert'
import { employeePortalApi } from '../../services/api'

export default function EmployeeLayout() {
  const { t } = useTranslation()
  const { user, logout } = useAuth()
  const navigate = useNavigate()
  const location = useLocation()

  const handleLogout = async () => {
    await logout()
    toast.info(t('employeePanel.layout.loggedOut'))
    navigate('/login')
  }

  // pending online orders → badge on the Orders tab
  const { data: orderData } = useQuery({
    queryKey: ['employee-shop-orders', 'pending'],
    queryFn: () => employeePortalApi.shopOrders({ tab: 'pending' }).then(r => r.data),
    refetchInterval: 20_000,
    refetchIntervalInBackground: true,
  })
  const pendingOrders = orderData?.pending ?? 0
  const latestOrder = (orderData?.orders ?? []).reduce((m, o) => (!m || o.id > m.id ? o : m), null)

  // admin assigned a new order → ring + pop-up
  useNewOrderAlert(latestOrder?.id, `nd-emp-last-order-${user?.id}`, () => {
    const o = latestOrder
    toast(
      <div onClick={() => { stopOrderRing(); toast.dismiss(`emp-order-${o.id}`); navigate('/employee/orders') }} style={{ cursor: 'pointer' }}>
        <div className="fw-bold"><i className="bi bi-bell-fill me-1" style={{ color: '#ea580c' }}></i>New order to deliver #{o.order_no}</div>
        <div className="small">{o.customer_name} · ₹{Number(o.total).toLocaleString('en-IN')} — tap to open</div>
      </div>,
      { autoClose: false, toastId: `emp-order-${o.id}`, onClose: stopOrderRing, position: 'top-center' },
    )
  })

  const initials = user?.name?.charAt(0)?.toUpperCase() ?? 'E'

  const navItems = [
    { to: '/employee/dashboard',  icon: 'bi-speedometer2',  label: t('employeePanel.layout.nav.dashboard')  },
    { to: '/employee/deliveries', icon: 'bi-truck',         label: t('employeePanel.layout.nav.deliveries') },
    { to: '/employee/map',        icon: 'bi-map-fill',      label: t('employeePanel.layout.nav.map')        },
    { to: '/employee/orders',     icon: 'bi-bag-check-fill', label: t('employeePanel.layout.nav.orders'), badge: pendingOrders },
    { to: '/employee/customers',  icon: 'bi-people-fill',   label: t('employeePanel.layout.nav.customers')  },
    { to: '/employee/bills',      icon: 'bi-cash-stack',    label: t('employeePanel.layout.nav.bills')      },
  ]

  return (
    <div style={{ minHeight: '100vh', overflowX: 'clip', background: '#fffaf5', paddingBottom: 'calc(76px + env(safe-area-inset-bottom, 0px))' }}>

      {/* ── Top Header ─────────────────────────── */}
      <header style={{
        background: 'linear-gradient(135deg, #9a3412 0%, #f97316 100%)',
        padding: '16px 20px',
        position: 'sticky',
        top: 0,
        zIndex: 100,
        boxShadow: '0 4px 20px rgba(154,52,18,0.3)',
      }}>
        <div className="d-flex align-items-center justify-content-between">
          {/* Brand */}
          <div className="d-flex align-items-center gap-2" style={{ minWidth: 0 }}>
            <BrandLogo size={40} radius={12} style={{
              width: 40, height: 40,
              background: 'rgba(255,255,255,0.2)',
              borderRadius: 12,
              display: 'flex', alignItems: 'center', justifyContent: 'center',
              fontSize: 20, backdropFilter: 'blur(10px)',
              border: '1px solid rgba(255,255,255,0.3)',
            }} />
            <div>
              <div style={{ color: '#fff', fontWeight: 700, fontSize: 16, lineHeight: 1.2 }}>Nitin Dugdhalay</div>
              <div style={{ color: 'rgba(255,255,255,0.7)', fontSize: 11 }}>{t('employeePanel.layout.deliveryPortal')}</div>
            </div>
          </div>

          {/* Employee + Logout */}
          <div className="d-flex align-items-center gap-2 flex-shrink-0">
            <OrderSoundToggle dark />
            <LanguageSwitcher dark />
            <div style={{
              width: 36, height: 36,
              background: 'rgba(255,255,255,0.25)',
              borderRadius: '50%',
              display: 'flex', alignItems: 'center', justifyContent: 'center',
              color: '#fff', fontWeight: 700, fontSize: 15,
              border: '2px solid rgba(255,255,255,0.4)',
            }}>
              {initials}
            </div>
            <div className="d-none d-md-block" style={{ color: '#fff', fontSize: 13, fontWeight: 600 }}>{user?.name}</div>
            <button
              onClick={handleLogout}
              style={{
                background: 'rgba(255,255,255,0.15)',
                border: '1px solid rgba(255,255,255,0.3)',
                color: '#fff',
                borderRadius: 8,
                padding: '4px 10px',
                fontSize: 12,
                cursor: 'pointer',
              }}
            >
              <i className="bi bi-box-arrow-right"></i>
            </button>
          </div>
        </div>
      </header>

      {/* ── Page Content ───────────────────────── */}
      <main style={{ padding: '16px 16px 0' }}>
        <Outlet />
      </main>

      {/* ── Bottom Navigation ──────────────────── */}
      <nav style={{
        position: 'fixed',
        bottom: 0, left: 0, right: 0,
        background: '#fff',
        borderTop: '1px solid #e8eaf0',
        display: 'flex',
        boxShadow: '0 -4px 20px rgba(0,0,0,0.08)',
        zIndex: 100,
        paddingBottom: 'env(safe-area-inset-bottom, 0px)',
      }}>
        {navItems.map(({ to, icon, label, badge }) => {
          const isActive = location.pathname.startsWith(to)
          return (
            <NavLink
              key={to}
              to={to}
              style={{
                flex: 1,
                display: 'flex',
                flexDirection: 'column',
                alignItems: 'center',
                padding: '10px 0 8px',
                textDecoration: 'none',
                color: isActive ? '#9a3412' : '#94a3b8',
                position: 'relative',
                transition: 'color 0.2s',
              }}
            >
              {isActive && (
                <div style={{
                  position: 'absolute',
                  top: 0, left: '25%', right: '25%',
                  height: 3,
                  background: 'linear-gradient(90deg, #9a3412, #f97316)',
                  borderRadius: '0 0 4px 4px',
                }} />
              )}
              <i className={`bi ${icon}`} style={{ fontSize: 22, marginBottom: 3 }}></i>
              {badge > 0 && (
                <span style={{ position: 'absolute', top: 4, left: '50%', marginLeft: 6, minWidth: 18, height: 18, padding: '0 5px', borderRadius: 9, background: '#dc2626', color: '#fff', fontSize: 10.5, fontWeight: 700, display: 'flex', alignItems: 'center', justifyContent: 'center', border: '2px solid #fff' }}>{badge}</span>
              )}
              <span style={{ fontSize: 10.5, fontWeight: isActive ? 700 : 500, whiteSpace: 'nowrap' }}>{label}</span>
            </NavLink>
          )
        })}
      </nav>

    </div>
  )
}
