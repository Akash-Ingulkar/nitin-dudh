import { useEffect, useRef, useState } from 'react'
import { Outlet, NavLink, useNavigate, useLocation, Link } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import { useAuth } from '../../context/AuthContext'
import { toast } from 'react-toastify'
import LanguageSwitcher from '../common/LanguageSwitcher'
import BrandLogo from '../common/BrandLogo'
import { useQuery, useQueryClient } from '@tanstack/react-query'
import { shopOrderApi } from '../../services/api'
import OrderSoundToggle from '../common/OrderSoundToggle'
import { useNewOrderAlert, stopOrderRing, markOrderHandled } from '../../utils/orderAlert'

/* ── Nav groups (labelKey resolved via t() at render time) ────── */
const NAV = [
  {
    groupKey: null,
    items: [
      { to: '/admin/dashboard',        icon: 'bi-speedometer2',       labelKey: 'nav.dashboard',        color: '#f97316' },
      { to: '/admin/online-orders',    icon: 'bi-bag-check-fill',     labelKey: 'nav.onlineOrders',     color: '#f43f5e', badge: 'shopOrders' },
      { to: '/admin/today-deliveries', icon: 'bi-truck-front-fill', labelKey: 'nav.todayDeliveries', color: '#06b6d4' },
      { to: '/admin/month-deliveries', icon: 'bi-calendar2-week-fill', labelKey: 'nav.monthDeliveries', color: '#22c55e' },
      { to: '/admin/allocation',       icon: 'bi-droplet-fill',     labelKey: 'nav.dailyAllocation',   color: '#10b981' },
      { to: '/admin/return-requests',  icon: 'bi-arrow-counterclockwise', labelKey: 'nav.returnRequests', color: '#f59e0b' },
    ],
  },
  {
    groupKey: 'nav.groupPeople',
    items: [
      { to: '/admin/employees', icon: 'bi-person-badge-fill',      labelKey: 'nav.employees',        color: '#a78bfa' },
      { to: '/admin/customers', icon: 'bi-people-fill',             labelKey: 'nav.customers',        color: '#fb923c' },
      { to: '/admin/lines',     icon: 'bi-signpost-split-fill',    labelKey: 'nav.deliveryLines',   color: '#c084fc' },
    ],
  },
  {
    groupKey: 'nav.groupFinance',
    items: [
      { to: '/admin/billing',  icon: 'bi-receipt-cutoff',          labelKey: 'nav.billing',          color: '#fb923c' },
      { to: '/admin/payments', icon: 'bi-credit-card-2-front-fill', labelKey: 'nav.payments',         color: '#34d399' },
      { to: '/admin/product-sales', icon: 'bi-bag-plus-fill',      labelKey: 'nav.productSales',     color: '#fb923c' },
    ],
  },
  {
    groupKey: 'nav.groupAnalytics',
    items: [
      { to: '/admin/reports',  icon: 'bi-bar-chart-fill',          labelKey: 'nav.reports',          color: '#fb923c' },
    ],
  },
  {
    groupKey: 'nav.groupSystem',
    items: [
      { to: '/admin/products',     icon: 'bi-basket2-fill',        labelKey: 'nav.products',        color: '#2dd4bf' },
      { to: '/admin/landing-page', icon: 'bi-window-stack',        labelKey: 'nav.landingPage',     color: '#38bdf8' },
      { to: '/admin/legal-content', icon: 'bi-file-earmark-text-fill', labelKey: 'nav.legalContent', color: '#a78bfa' },
      { to: '/admin/settings', icon: 'bi-gear-fill',               labelKey: 'nav.settings',         color: '#fbbf24' },
      { to: '/admin/profile',  icon: 'bi-person-circle',           labelKey: 'nav.profile',          color: '#f472b6' },
    ],
  },
]

/* ── colour tokens ──────────────────────────────────────────── */
const SB_BG     = '#2a1205'         // sidebar dark bg
const SB_BG2    = '#1e293b'         // slightly lighter for hover
const SB_ACTIVE = '#9a3412'         // active item bg
const SB_W      = 260               // sidebar width px

export default function AdminLayout() {
  const { t } = useTranslation()
  const { user, logout } = useAuth()
  const navigate  = useNavigate()
  const location  = useLocation()
  const [collapsed, setCollapsed] = useState(false)
  const [mobileOpen, setMobileOpen] = useState(false)

  // new home-page shop orders → red count on the "Online Orders" menu item
  const qc = useQueryClient()
  const { data: newCount } = useQuery({
    queryKey: ['shop-orders-new-count'],
    queryFn: () => shopOrderApi.newCount().then(r => r.data),
    refetchInterval: 15_000,
    refetchIntervalInBackground: true,
  })
  const newOrders = newCount?.count ?? 0

  // Accept = confirm a new order; the ring stops once no "new" order is left
  const acceptOrder = async (o) => {
    markOrderHandled(o.id)
    try {
      await shopOrderApi.update(o.id, { status: 'confirmed' })
      toast.dismiss(`order-${o.id}`)
      toast.success(`Order #${o.order_no} accepted`)
      qc.invalidateQueries({ queryKey: ['shop-orders'] })
      qc.invalidateQueries({ queryKey: ['shop-orders-new-count'] })
    } catch (e) {
      toast.error(e.response?.data?.message || 'Could not accept the order')
    }
  }

  // a brand-new order → ring + pop-up (with Accept) until it is accepted — safety limit 10 minutes
  const ringingIds = useRef(new Set())   // orders that started the current ring
  useNewOrderAlert(newCount?.latest?.id, 'nd-admin-last-order', (_id, seenBefore) => {
    const o = newCount.latest
    ;(newCount.new_ids ?? [o.id]).filter(x => x > seenBefore).forEach(x => ringingIds.current.add(x))
    qc.invalidateQueries({ queryKey: ['shop-orders'] })
    toast(
      <div>
        <div className="fw-bold"><i className="bi bi-bell-fill me-1" style={{ color: '#ea580c' }}></i>New online order #{o.order_no}</div>
        <div className="small mb-2">{o.customer_name} · ₹{Number(o.total).toLocaleString('en-IN')}</div>
        <div className="d-flex gap-2">
          <button type="button" className="btn btn-sm text-white fw-bold" style={{ background: '#16a34a' }}
            onClick={(e) => { e.stopPropagation(); acceptOrder(o) }}>
            <i className="bi bi-check2-circle me-1"></i>Accept
          </button>
          <button type="button" className="btn btn-sm btn-outline-secondary"
            onClick={(e) => { e.stopPropagation(); toast.dismiss(`order-${o.id}`); navigate('/admin/online-orders') }}>
            View
          </button>
        </div>
      </div>,
      { autoClose: false, closeOnClick: false, toastId: `order-${o.id}` },
    )
  }, { maxSeconds: 600 })

  // Accept clicked anywhere (pop-up or order card) → silence at once
  useEffect(() => {
    const onHandled = (e) => {
      ringingIds.current.delete(e.detail)
      toast.dismiss(`order-${e.detail}`)
      if (ringingIds.current.size === 0) stopOrderRing()
    }
    window.addEventListener('nd-order-handled', onHandled)
    return () => window.removeEventListener('nd-order-handled', onHandled)
  }, [])

  // the order(s) that rang were accepted / cancelled (also from another device) → silence
  useEffect(() => {
    if (!newCount || ringingIds.current.size === 0) return
    const stillNew = new Set(newCount.new_ids ?? [])
    ringingIds.current.forEach(id => { if (!stillNew.has(id)) ringingIds.current.delete(id) })
    if (ringingIds.current.size === 0) stopOrderRing()
  }, [newCount])

  const handleLogout = async () => {
    await logout()
    toast.info('Logged out successfully.')
    navigate('/login')
  }

  const initials = user?.name?.charAt(0)?.toUpperCase() || 'A'
  const sidebarW  = collapsed ? 68 : SB_W

  return (
    <div style={{ display: 'flex', minHeight: '100vh', background: '#fffaf5' }}>

      {/* ── Mobile overlay ─────────────────────────────────── */}
      {mobileOpen && (
        <div
          onClick={() => setMobileOpen(false)}
          style={{
            position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.5)',
            zIndex: 998, display: 'block',
          }}
        />
      )}

      {/* ════════════ SIDEBAR ════════════════════════════════ */}
      <aside className={`admin-sidebar ${mobileOpen ? 'mobile-open' : ''}`} style={{
        width: sidebarW,
        minHeight: '100vh',
        background: `linear-gradient(180deg, ${SB_BG} 0%, #5a200c 100%)`,
        display: 'flex',
        flexDirection: 'column',
        position: 'fixed',
        top: 0, left: 0, bottom: 0,
        zIndex: 999,
        transition: 'width 0.25s ease, transform 0.25s ease',
        overflow: 'hidden',
        boxShadow: '4px 0 24px rgba(0,0,0,0.25)',
      }}>

        {/* ── Logo ─────────────────────────────────────────── */}
        <div style={{
          padding: collapsed ? '20px 0' : '20px 20px',
          display: 'flex', alignItems: 'center',
          justifyContent: collapsed ? 'center' : 'space-between',
          borderBottom: '1px solid rgba(255,255,255,0.06)',
          minHeight: 70, flexShrink: 0,
        }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 10, overflow: 'hidden' }}>
            <BrandLogo size={38} radius={12} style={{
              width: 38, height: 38, borderRadius: 12, flexShrink: 0,
              background: 'linear-gradient(135deg, #f97316, #c2410c)',
              display: 'flex', alignItems: 'center', justifyContent: 'center',
              fontSize: 18, boxShadow: '0 4px 12px rgba(249,115,22,0.4)',
            }} />
            {!collapsed && (
              <div style={{ overflow: 'hidden' }}>
                <div style={{ color: '#fff', fontWeight: 800, fontSize: 16, lineHeight: 1.2, whiteSpace: 'nowrap' }}>
                  Nitin Dugdhalay
                </div>
                <div style={{ color: 'rgba(255,255,255,0.4)', fontSize: 11, whiteSpace: 'nowrap' }}>
                  {t('layout.milkManagement')}
                </div>
              </div>
            )}
          </div>
          {!collapsed && (
            <button
              onClick={() => setCollapsed(true)}
              style={{
                background: 'rgba(255,255,255,0.06)', border: 'none',
                borderRadius: 8, width: 30, height: 30,
                color: 'rgba(255,255,255,0.5)', cursor: 'pointer', flexShrink: 0,
                display: 'flex', alignItems: 'center', justifyContent: 'center',
              }}
            >
              <i className="bi bi-chevron-double-left" style={{ fontSize: 12 }}></i>
            </button>
          )}
          {collapsed && (
            <button
              onClick={() => setCollapsed(false)}
              style={{
                background: 'rgba(255,255,255,0.06)', border: 'none',
                borderRadius: 8, width: 30, height: 30,
                color: 'rgba(255,255,255,0.5)', cursor: 'pointer',
                display: 'flex', alignItems: 'center', justifyContent: 'center',
                position: 'absolute', bottom: 80, left: '50%', transform: 'translateX(-50%)',
              }}
            >
              <i className="bi bi-chevron-double-right" style={{ fontSize: 12 }}></i>
            </button>
          )}
        </div>

        {/* ── Navigation ───────────────────────────────────── */}
        <nav style={{ flex: 1, overflowY: 'auto', overflowX: 'hidden', padding: '10px 0' }}
          className="sidebar-nav-scroll">
          {NAV.map((section, si) => (
            <div key={si} style={{ marginBottom: 4 }}>
              {/* Section label */}
              {section.groupKey && !collapsed && (
                <div style={{
                  padding: '10px 20px 4px',
                  fontSize: 10, fontWeight: 800, letterSpacing: 1.5,
                  color: 'rgba(255,255,255,0.3)',
                  textTransform: 'uppercase',
                }}>
                  {t(section.groupKey)}
                </div>
              )}
              {section.groupKey && collapsed && (
                <div style={{ height: 1, background: 'rgba(255,255,255,0.06)', margin: '8px 12px' }} />
              )}

              {/* Nav items */}
              {section.items.map(item => {
                const active = location.pathname.startsWith(item.to)
                return (
                  <NavLink
                    key={item.to}
                    to={item.to}
                    title={collapsed ? t(item.labelKey) : undefined}
                    style={{ textDecoration: 'none' }}
                    onClick={() => setMobileOpen(false)}
                  >
                    <div style={{
                      display: 'flex',
                      alignItems: 'center',
                      gap: 12,
                      margin: collapsed ? '2px 8px' : '2px 10px',
                      padding: collapsed ? '10px 0' : '10px 12px',
                      borderRadius: 12,
                      cursor: 'pointer',
                      justifyContent: collapsed ? 'center' : 'flex-start',
                      background: active
                        ? `linear-gradient(135deg, ${SB_ACTIVE} 0%, #c2410c 100%)`
                        : 'transparent',
                      boxShadow: active ? `0 4px 14px rgba(154,52,18,0.4)` : 'none',
                      transition: 'all 0.15s ease',
                      position: 'relative',
                    }}
                      onMouseEnter={e => {
                        if (!active) e.currentTarget.style.background = 'rgba(255,255,255,0.07)'
                      }}
                      onMouseLeave={e => {
                        if (!active) e.currentTarget.style.background = 'transparent'
                      }}
                    >
                      {/* Active left bar */}
                      {active && !collapsed && (
                        <div style={{
                          position: 'absolute', left: -10, top: '20%', bottom: '20%',
                          width: 3, borderRadius: 4,
                          background: '#fff',
                        }} />
                      )}

                      {/* Icon pill */}
                      <div style={{
                        width: 34, height: 34, borderRadius: 10, flexShrink: 0,
                        background: active ? 'rgba(255,255,255,0.2)' : item.color + '20',
                        border: `1px solid ${active ? 'rgba(255,255,255,0.25)' : item.color + '30'}`,
                        display: 'flex', alignItems: 'center', justifyContent: 'center',
                      }}>
                        <i className={`bi ${item.icon}`} style={{
                          fontSize: 16,
                          color: active ? '#fff' : item.color,
                        }}></i>
                      </div>

                      {/* Label */}
                      {!collapsed && (
                        <span style={{
                          fontSize: 13.5,
                          fontWeight: active ? 700 : 500,
                          color: active ? '#fff' : 'rgba(255,255,255,0.65)',
                          whiteSpace: 'nowrap',
                          overflow: 'hidden',
                          letterSpacing: 0.2,
                        }}>
                          {t(item.labelKey)}
                        </span>
                      )}

                      {/* count badge, e.g. new online orders */}
                      {item.badge === 'shopOrders' && newOrders > 0 && (
                        <span style={{
                          marginLeft: collapsed ? 0 : 'auto', position: collapsed ? 'absolute' : 'static', top: 4, right: 4,
                          minWidth: 20, height: 20, padding: '0 6px', borderRadius: 999, background: '#f43f5e', color: '#fff',
                          fontSize: 11, fontWeight: 800, display: 'flex', alignItems: 'center', justifyContent: 'center',
                        }} title={`${newOrders} new order(s)`}>{newOrders}</span>
                      )}

                      {/* Active dot for collapsed */}
                      {active && collapsed && (
                        <div style={{
                          position: 'absolute', top: 6, right: 6,
                          width: 6, height: 6, borderRadius: '50%',
                          background: '#f97316',
                          boxShadow: '0 0 6px #f97316',
                        }} />
                      )}
                    </div>
                  </NavLink>
                )
              })}
            </div>
          ))}
        </nav>

        {/* ── User profile footer ──────────────────────────── */}
        <div style={{
          borderTop: '1px solid rgba(255,255,255,0.07)',
          padding: collapsed ? '14px 0' : '14px 16px',
          flexShrink: 0,
        }}>
          {collapsed ? (
            <div style={{ display: 'flex', justifyContent: 'center' }}>
              <div style={{
                width: 36, height: 36, borderRadius: 10,
                background: 'linear-gradient(135deg, #f97316, #c2410c)',
                display: 'flex', alignItems: 'center', justifyContent: 'center',
                color: '#fff', fontWeight: 800, fontSize: 15,
              }}>
                {initials}
              </div>
            </div>
          ) : (
            <div style={{
              background: 'rgba(255,255,255,0.05)',
              borderRadius: 14, padding: '12px 14px',
              border: '1px solid rgba(255,255,255,0.07)',
            }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 10 }}>
                <div style={{
                  width: 38, height: 38, borderRadius: 10, flexShrink: 0,
                  background: 'linear-gradient(135deg, #f97316, #c2410c)',
                  display: 'flex', alignItems: 'center', justifyContent: 'center',
                  color: '#fff', fontWeight: 800, fontSize: 16,
                  boxShadow: '0 4px 10px rgba(249,115,22,0.35)',
                }}>
                  {initials}
                </div>
                <div style={{ overflow: 'hidden', flex: 1 }}>
                  <div style={{ color: '#fff', fontWeight: 700, fontSize: 13, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                    {user?.name}
                  </div>
                  <div style={{ color: 'rgba(255,255,255,0.4)', fontSize: 11 }}>{t('common.administrator')}</div>
                </div>
              </div>
              <button
                onClick={handleLogout}
                style={{
                  width: '100%', background: 'rgba(239,68,68,0.1)',
                  border: '1px solid rgba(239,68,68,0.2)',
                  borderRadius: 10, padding: '8px 0',
                  color: '#fca5a5', fontSize: 12, fontWeight: 600,
                  cursor: 'pointer', display: 'flex', alignItems: 'center',
                  justifyContent: 'center', gap: 6,
                  transition: 'all 0.15s',
                }}
                onMouseEnter={e => { e.currentTarget.style.background = 'rgba(239,68,68,0.2)' }}
                onMouseLeave={e => { e.currentTarget.style.background = 'rgba(239,68,68,0.1)' }}
              >
                <i className="bi bi-box-arrow-left"></i>
                {t('common.signOut')}
              </button>
            </div>
          )}
        </div>

      </aside>
      {/* ════════════ END SIDEBAR ═══════════════════════════ */}

      {/* ════════════ MAIN AREA ══════════════════════════════ */}
      <div className="admin-main" style={{
        flex: 1,
        marginLeft: sidebarW,
        transition: 'margin-left 0.25s ease',
        display: 'flex', flexDirection: 'column',
        minHeight: '100vh',
        minWidth: 0,
      }}>

        {/* ── Top Header ───────────────────────────────────── */}
        <header className="admin-header" style={{
          height: 60,
          background: '#fff',
          borderBottom: '1px solid #e8eaf0',
          display: 'flex', alignItems: 'center',
          padding: '0 24px',
          position: 'sticky', top: 0, zIndex: 100,
          boxShadow: '0 2px 8px rgba(0,0,0,0.05)',
          gap: 16,
        }}>
          {/* Mobile menu button */}
          <button
            className="d-xl-none"
            onClick={() => setMobileOpen(!mobileOpen)}
            style={{ background: 'none', border: 'none', fontSize: 22, cursor: 'pointer', color: '#64748b', padding: 0 }}
          >
            <i className="bi bi-list"></i>
          </button>

          {/* Quick links */}
          <div className="d-none d-xl-flex" style={{ gap: 4 }}>
            {[
              { href: '/admin/dashboard',  labelKey: 'nav.dashboard'  },
              { href: '/admin/allocation', labelKey: 'nav.dailyAllocation'  },
              { href: '/admin/billing',    labelKey: 'nav.billing'     },
              { href: '/admin/reports',    labelKey: 'nav.reports'     },
            ].map(l => (
              <a key={l.href} href={l.href} style={{
                padding: '5px 12px', borderRadius: 8,
                fontSize: 13, fontWeight: 500, textDecoration: 'none',
                color: location.pathname.startsWith(l.href) ? '#9a3412' : '#64748b',
                background: location.pathname.startsWith(l.href) ? '#fff7ed' : 'transparent',
                transition: 'all 0.15s',
              }}>
                {t(l.labelKey)}
              </a>
            ))}
          </div>

          {/* Search */}
          <div className="admin-header-search d-none d-sm-flex" style={{
            marginLeft: 'auto', alignItems: 'center',
            background: '#f8fafc', border: '1.5px solid #e2e8f0',
            borderRadius: 10, padding: '6px 14px', gap: 8,
            maxWidth: 240,
          }}>
            <i className="bi bi-search" style={{ color: '#94a3b8', fontSize: 14 }}></i>
            <input
              type="text"
              placeholder={t('common.searchPlaceholder')}
              style={{
                border: 'none', background: 'transparent', outline: 'none',
                fontSize: 13, color: '#1e293b', width: '100%',
              }}
            />
          </div>

          {/* New-order ring on/off */}
          <OrderSoundToggle />

          {/* Language switcher */}
          <div className="d-none d-sm-block">
            <LanguageSwitcher />
          </div>

          {/* User avatar + dropdown */}
          <div className="dropdown ms-auto ms-sm-0">
            <button
              data-bs-toggle="dropdown"
              style={{
                background: 'none', border: 'none', cursor: 'pointer',
                display: 'flex', alignItems: 'center', gap: 8, padding: '4px 8px',
                borderRadius: 10,
              }}
            >
              <div style={{
                width: 34, height: 34, borderRadius: 10,
                background: 'linear-gradient(135deg, #f97316, #c2410c)',
                display: 'flex', alignItems: 'center', justifyContent: 'center',
                color: '#fff', fontWeight: 800, fontSize: 14,
                boxShadow: '0 3px 8px rgba(249,115,22,0.35)',
              }}>
                {initials}
              </div>
              <span className="d-none d-sm-block" style={{ fontSize: 13, fontWeight: 600, color: '#1e293b' }}>
                {user?.name}
              </span>
              <i className="bi bi-chevron-down d-none d-sm-block" style={{ fontSize: 11, color: '#94a3b8' }}></i>
            </button>
            <ul className="dropdown-menu dropdown-menu-end shadow-sm" style={{ borderRadius: 12, border: '1px solid #e2e8f0', minWidth: 200 }}>
              <li>
                <div style={{ padding: '12px 16px', display: 'flex', alignItems: 'center', gap: 10 }}>
                  <div style={{
                    width: 42, height: 42, borderRadius: 12,
                    background: 'linear-gradient(135deg, #f97316, #c2410c)',
                    display: 'flex', alignItems: 'center', justifyContent: 'center',
                    color: '#fff', fontWeight: 800, fontSize: 18,
                  }}>
                    {initials}
                  </div>
                  <div>
                    <div style={{ fontWeight: 700, fontSize: 14, color: '#1e293b' }}>{user?.name}</div>
                    <div style={{ fontSize: 12, color: '#94a3b8' }}>{t('common.administrator')}</div>
                  </div>
                </div>
              </li>
              <li><hr className="dropdown-divider my-1" /></li>
              <li>
                <Link to="/admin/profile" className="dropdown-item d-flex align-items-center gap-2" style={{ fontWeight: 600, padding: '10px 16px' }}>
                  <i className="bi bi-person-circle"></i> {t('nav.profile')}
                </Link>
              </li>
              <li className="d-sm-none">
                <div className="px-3 py-2"><LanguageSwitcher /></div>
              </li>
              <li>
                <button className="dropdown-item d-flex align-items-center gap-2" onClick={handleLogout}
                  style={{ color: '#ef4444', fontWeight: 600, padding: '10px 16px' }}>
                  <i className="bi bi-box-arrow-left"></i> {t('common.signOut')}
                </button>
              </li>
            </ul>
          </div>
        </header>

        {/* ── Page Content ─────────────────────────────────── */}
        <main className="admin-content" style={{ flex: 1, padding: 24, overflowY: 'auto', minWidth: 0 }}>
          <Outlet />
        </main>

      </div>
      {/* ════════════ END MAIN AREA ══════════════════════════ */}

      <style>{`
        .sidebar-nav-scroll::-webkit-scrollbar { width: 4px; }
        .sidebar-nav-scroll::-webkit-scrollbar-track { background: transparent; }
        .sidebar-nav-scroll::-webkit-scrollbar-thumb { background: rgba(255,255,255,0.1); border-radius: 4px; }

        /* ── Mobile layout ─────────────────────────────────── */
        @media (max-width: 1199.98px) {
          .admin-sidebar {
            width: 260px !important;
            transform: translateX(-100%);
          }
          .admin-sidebar.mobile-open {
            transform: translateX(0);
          }
          .admin-main {
            margin-left: 0 !important;
          }
        }
        @media (max-width: 575.98px) {
          .admin-header { padding: 0 12px !important; gap: 10px; }
          .admin-content { padding: 14px !important; }
        }
      `}</style>
    </div>
  )
}
