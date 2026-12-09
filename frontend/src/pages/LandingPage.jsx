import { useEffect, useMemo, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { useQuery } from '@tanstack/react-query'
import { useAuth } from '../context/AuthContext'
import { landingApi } from '../services/api'
import { LANDING_DEFAULTS } from '../data/landingDefaults'
import { mergeContent } from '../utils/mergeContent'
import HeroPouches from '../components/landing/HeroPouches'
import ProductsSection from '../components/landing/ProductCards'
import { useBranding, brandAsset } from '../hooks/useBranding'

// Marathi text font (Devanagari), with Windows fallbacks
const MR_FONT = "'Mukta', 'Nirmala UI', 'Mangal', sans-serif"

const C = {
  ink:      '#431407',   // deep brown — headings
  dark:     '#7c2d12',   // dark saffron-brown — logo, footer
  primary:  '#ea580c',   // saffron — brand colour
  primaryL: '#f97316',
  gold:     '#16a34a',   // green accent
  goldL:    '#4ade80',
  cream:    '#fff8f1',   // soft saffron-cream section background
  creamD:   '#ffeedd',
  line:     '#fde4cc',   // soft saffron border
  muted:    '#5b6b63',
  green:    '#059669',
  yellow:   '#16a34a',
}

function Logo({ size = 38, fontSize = 18, withText = true, textColor = C.ink, subColor = '#a08a7a', subText = 'Pure Milk · Doorstep Delivery' }) {
  const logoSrc = brandAsset(useBranding().logo)   // logo uploaded in Admin → My Profile
  return (
    <div className="d-flex align-items-center gap-2">
      <div className="ldg-logo-icon" style={{
        width: size, height: size, borderRadius: '50%', flexShrink: 0,
        background: `radial-gradient(circle at 30% 25%, ${C.primaryL}, ${C.dark})`,
        display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#fff',
        fontFamily: "'Playfair Display', Georgia, serif", fontWeight: 700, fontStyle: 'italic', fontSize: fontSize * 1.1,
        boxShadow: `0 0 0 2px #fff, 0 0 0 3.5px ${C.gold}, 0 6px 16px rgba(234,88,12,0.3)`,
        ...(logoSrc ? { background: '#fff', overflow: 'hidden' } : {}),
      }}>{logoSrc ? <img src={logoSrc} alt="Nitin Dugdhalay logo" style={{ width: '100%', height: '100%', objectFit: 'contain' }} /> : 'N'}</div>
      {withText && (
        <div style={{ lineHeight: 1.15, marginLeft: 4 }}>
          <div className="ldg-logo-title" style={{ fontFamily: "'Playfair Display', Georgia, serif", fontWeight: 700, fontSize: size * 0.46, color: textColor, whiteSpace: 'nowrap', letterSpacing: .2 }}>Nitin Dugdhalay</div>
          <div className="ldg-logo-sub" style={{ fontWeight: 600, fontSize: size * 0.22, color: subColor, letterSpacing: 1.6, whiteSpace: 'nowrap', textTransform: 'uppercase' }}>{subText}</div>
        </div>
      )}
    </div>
  )
}



export default function LandingPage() {
  const branding = useBranding()   // WhatsApp order number set in Admin → My Profile
  const navigate = useNavigate()
  const { user } = useAuth()

  const { data: override } = useQuery({
    queryKey: ['landing-content'],
    queryFn: () => landingApi.get().then(r => r.data),
    staleTime: 5 * 60 * 1000,
  })

  const content = useMemo(() => mergeContent(LANDING_DEFAULTS, override), [override])

  useEffect(() => {
    document.title = 'Nitin Dugdhalay — Smart Milk Delivery Management Software'

    const setMeta = (name, content, attr = 'name') => {
      let tag = document.querySelector(`meta[${attr}="${name}"]`)
      if (!tag) {
        tag = document.createElement('meta')
        tag.setAttribute(attr, name)
        document.head.appendChild(tag)
      }
      tag.setAttribute('content', content)
    }

    setMeta('description', 'Nitin Dugdhalay is a complete milk delivery management system — automated billing, daily delivery tracking, route management, and dedicated portals for admins, delivery staff, and customers.')
    setMeta('keywords', 'milk delivery management, dairy software, milk billing software, delivery tracking app, dairy management system, Nitin Dugdhalay')
    setMeta('og:title', 'Nitin Dugdhalay — Smart Milk Delivery Management Software', 'property')
    setMeta('og:description', 'Automate milk delivery tracking, billing, and customer management with Nitin Dugdhalay — built for modern dairy businesses.', 'property')
    setMeta('og:type', 'website', 'property')
    setMeta('robots', 'index, follow')
  }, [])

  const handlePrimaryCta = () => {
    if (!user) { navigate('/login'); return }
    if (user.role === 'admin') navigate('/admin/dashboard')
    else if (user.role === 'employee') navigate('/employee/dashboard')
    else navigate('/customer/dashboard')
  }

  return (
    <div style={{ fontFamily: "'Segoe UI', Arial, sans-serif", color: '#2b1d12', background: '#fff', overflowX: 'hidden' }}>

      <style>{`
        @media (max-width: 575.98px) {
          .ldg-navbar { padding: 10px 12px !important; }
          .ldg-logo-icon { width: 34px !important; height: 34px !important; font-size: 16px !important; }
          .ldg-logo-title { font-size: 15px !important; }
          .ldg-logo-sub { display: none; }
          .ldg-cta-btn { padding: 8px 14px !important; font-size: 13px !important; white-space: nowrap; }
        }
        .ldg-rise { animation: ldg-rise .8s cubic-bezier(.2,.7,.2,1) both; }
        @keyframes ldg-rise { from { opacity: 0; transform: translateY(18px); } to { opacity: 1; transform: none; } }
        .ldg-btn-primary { transition: transform .2s, box-shadow .2s; }
        .ldg-btn-primary:hover { transform: translateY(-2px); box-shadow: 0 18px 36px rgba(234,88,12,0.35) !important; color: #fff !important; }
        .ldg-link:hover { color: ${C.primary} !important; }
        @media (prefers-reduced-motion: reduce) {
          .ldg-rise { animation: none; }
        }
      `}</style>

      {/* ── Navbar ──────────────────────────────── */}
      <header style={{ position: 'sticky', top: 0, zIndex: 50, background: 'rgba(255,253,250,0.92)', backdropFilter: 'blur(10px)', borderBottom: `1px solid ${C.line}` }}>
        <nav className="d-flex align-items-center justify-content-between ldg-navbar" style={{ maxWidth: 1180, margin: '0 auto', padding: '14px 20px' }}>
          <Logo size={42} fontSize={20} />
          <div className="d-none d-lg-flex align-items-center gap-4 me-4">
            {[
              { href: '#products', label: 'Products' },
              { href: '#features', label: 'Features' },
              { href: '#about', label: 'About Us' },
              { href: '#branches', label: 'Branches' },
            ].map(l => (
              <a key={l.href} href={l.href} style={{ color: C.ink, fontWeight: 600, fontSize: 14.5, textDecoration: 'none' }}>{l.label}</a>
            ))}
          </div>
          <button onClick={() => navigate('/login')}
            className="btn fw-bold d-flex align-items-center gap-2 ldg-cta-btn"
            style={{ background: `linear-gradient(135deg,${C.primary},${C.primaryL})`, color: '#fff', borderRadius: 10, padding: '8px 22px', border: 'none', boxShadow: '0 4px 14px rgba(234,88,12,0.3)', flexShrink: 0 }}>
            <i className="bi bi-box-arrow-in-right"></i> {user ? 'Dashboard' : 'Login'}
          </button>
        </nav>
      </header>

      {/* ── Hero ────────────────────────────────── */}
      <section className="ldg-hero" style={{ position: 'relative', overflow: 'hidden', background: `radial-gradient(ellipse at 80% 0%, rgba(253,186,116,0.28), transparent 50%), radial-gradient(ellipse at 0% 100%, rgba(255,237,213,0.35), transparent 45%), linear-gradient(180deg, #fffdfa 0%, ${C.cream} 100%)` }}>
        {/* fine dot texture */}
        <div aria-hidden="true" style={{ position: 'absolute', inset: 0, opacity: .5, backgroundImage: 'radial-gradient(rgba(234,88,12,0.09) 1px, transparent 1px)', backgroundSize: '22px 22px', maskImage: 'linear-gradient(180deg, #000 0%, transparent 85%)', WebkitMaskImage: 'linear-gradient(180deg, #000 0%, transparent 85%)' }} />

        <div style={{ maxWidth: 1180, margin: '0 auto', padding: '84px 20px 120px', position: 'relative', zIndex: 1 }}>
          <div className="row align-items-center g-5">
            <div className="col-lg-5" style={{ color: C.ink, fontFamily: MR_FONT }}>
              <span className="d-inline-flex align-items-center gap-2 mb-4 px-3 py-2 rounded-pill ldg-rise"
                style={{ background: '#fff', color: C.primary, fontSize: 15, fontWeight: 700, border: `1px solid ${C.line}`, boxShadow: '0 4px 14px rgba(67,20,7,0.06)' }}>
                <span style={{ width: 7, height: 7, borderRadius: '50%', background: C.gold, display: 'inline-block' }} />
                {content.hero.badgeText}
              </span>

              <h1 className="ldg-rise" style={{ fontFamily: MR_FONT, fontSize: 'clamp(38px, 4.8vw, 60px)', fontWeight: 800, lineHeight: 1.22, marginBottom: 22, color: C.ink, animationDelay: '.08s' }}>
                {content.hero.title}{' '}
                <span style={{ color: C.primary, backgroundImage: 'linear-gradient(transparent 80%, rgba(22,163,74,0.35) 80%, rgba(22,163,74,0.35) 90%, transparent 90%)', WebkitBoxDecorationBreak: 'clone', boxDecorationBreak: 'clone', padding: '0 4px', margin: '0 -4px' }}>
                  {content.hero.highlight}
                </span>
              </h1>

              <p className="ldg-rise" style={{ fontSize: 19, lineHeight: 1.75, color: '#685346', maxWidth: 520, marginBottom: 34, animationDelay: '.16s' }}>
                {content.hero.description}
              </p>

              <div className="d-flex flex-wrap align-items-center gap-3 mb-5 ldg-rise" style={{ animationDelay: '.24s' }}>
                <button onClick={handlePrimaryCta} className="btn btn-lg fw-semibold d-flex align-items-center gap-2 ldg-btn-primary"
                  style={{ background: `linear-gradient(135deg, ${C.primary}, ${C.primaryL})`, color: '#fff', borderRadius: 999, padding: '14px 32px', border: 'none', fontSize: 18, boxShadow: '0 14px 30px rgba(234,88,12,0.28)' }}>
                  {user ? 'डॅशबोर्डवर जा' : 'तुमच्या खात्यात लॉगिन करा'} <i className="bi bi-arrow-right"></i>
                </button>
                <a href="#products" className="d-inline-flex align-items-center gap-2 fw-semibold ldg-link"
                  style={{ color: C.ink, textDecoration: 'none', fontSize: 18, padding: '12px 8px' }}>
                  <span className="d-inline-flex align-items-center justify-content-center" style={{ width: 40, height: 40, borderRadius: '50%', border: `1.5px solid ${C.line}`, background: '#fff' }}>
                    <i className="bi bi-basket2" style={{ color: C.primary }}></i>
                  </span>
                  उत्पादने पहा
                </a>
              </div>

              {/* trust row */}
              <div className="d-flex flex-wrap ldg-rise" style={{ gap: 0, animationDelay: '.32s' }}>
                {content.stats.slice(0, 3).map((s, i) => (
                  <div key={s.label} style={{ paddingRight: 18, marginRight: 18, borderRight: i < 2 ? `1px solid ${C.line}` : 'none' }}>
                    <div style={{ fontFamily: "'Playfair Display', Georgia, serif", fontSize: 28, fontWeight: 700, color: C.primary, lineHeight: 1.1, fontVariantNumeric: 'lining-nums' }}>{s.value}</div>
                    <div style={{ fontSize: 15, color: '#826a5b', fontWeight: 600 }}>{s.label}</div>
                  </div>
                ))}
              </div>
            </div>

            <div className="col-lg-7 px-0">
              <HeroPouches />
            </div>
          </div>
        </div>

        {/* soft curved edge into the next (white) section */}
        <svg viewBox="0 0 1440 70" preserveAspectRatio="none" aria-hidden="true"
          style={{ position: 'absolute', left: 0, bottom: -1, width: '100%', height: 70, zIndex: 1 }}>
          <path fill="#fff" d="M0,70 C360,0 1080,0 1440,70 Z" />
        </svg>
      </section>

      {/* ── Nitin Dugdhalay Milk Brand Banner ──────────── */}
      <section style={{
        position: 'relative', overflow: 'hidden',
        background: 'linear-gradient(120deg, #fff3e8 0%, #ffffff 50%, #ffeedd 100%)',
        borderBottom: `1px solid ${C.line}`,
      }}>
        {/* decorative milk drops */}
        <div style={{ position: 'absolute', top: 30, left: '8%', fontSize: 60, opacity: 0.12 }}>🥛</div>
        <div style={{ position: 'absolute', bottom: 10, right: '10%', fontSize: 90, opacity: 0.08 }}>🥛</div>
        <div style={{ position: 'absolute', top: '40%', right: '25%', fontSize: 36, opacity: 0.1 }}>💧</div>

        <div style={{ maxWidth: 1180, margin: '0 auto', padding: '60px 20px', position: 'relative', zIndex: 1 }}>
          <div className="row align-items-center g-4">
            <div className="col-lg-7">
              <span className="d-inline-flex align-items-center gap-2 mb-3 px-3 py-1 rounded-pill"
                style={{ background: '#ffeedd', color: '#ea580c', fontSize: 12.5, fontWeight: 700, border: '1px solid #fed7aa' }}>
                <i className="bi bi-patch-check-fill"></i> {content.brandBanner.badge}
              </span>
              <h2 style={{ fontSize: 'clamp(28px,4.5vw,42px)', fontWeight: 900, color: C.ink, lineHeight: 1.2, marginBottom: 14 }}>
                Introducing <span style={{ color: C.primary }}>Nitin Dugdhalay Milk</span> —
                <br className="d-none d-md-block" /> {content.brandBanner.heading}
              </h2>
              <p style={{ color: '#475569', fontSize: 16, maxWidth: 540, marginBottom: 24 }}>
                {content.brandBanner.description}
              </p>
              <div className="d-flex flex-wrap gap-3">
                {content.brandBanner.trustBadges.map(b => (
                  <span key={b.label} className="d-inline-flex align-items-center gap-2 px-3 py-2 rounded-3"
                    style={{ background: '#fff', border: '1px solid #e2e8f0', fontSize: 13.5, fontWeight: 600, color: '#334155', boxShadow: '0 2px 8px rgba(15,23,42,0.04)' }}>
                    <i className={`bi ${b.icon}`} style={{ color: b.color }}></i> {b.label}
                  </span>
                ))}
              </div>
            </div>

            {/* Milk bottle / brand visual */}
            <div className="col-lg-5">
              <div className="d-flex justify-content-center">
                <div style={{
                  background: `linear-gradient(160deg, #ffffff, #fff3e8)`,
                  border: '1px solid #fde4cc', borderRadius: 24, padding: '36px 32px',
                  textAlign: 'center', boxShadow: '0 16px 40px rgba(234,88,12,0.12)', maxWidth: 340, width: '100%',
                }}>
                  <div style={{ fontSize: 70, lineHeight: 1 }}>🥛</div>
                  <div style={{ fontWeight: 900, fontSize: 24, color: C.ink, marginTop: 12, letterSpacing: 1 }}>NITIN DUGDHALAY</div>
                  <div style={{ fontWeight: 700, fontSize: 14, color: '#16a34a', letterSpacing: 4, textTransform: 'uppercase' }}>Milk</div>
                  <div style={{ height: 1, background: '#bbf7d0', margin: '16px 0' }} />
                  <div className="d-flex justify-content-around">
                    {[
                      { icon: 'bi-flower3', label: 'Cow Milk' },
                      { icon: 'bi-droplet-half', label: 'Buffalo Milk' },
                    ].map(item => (
                      <div key={item.label}>
                        <div className="rounded-circle d-flex align-items-center justify-content-center mx-auto mb-1"
                          style={{ width: 44, height: 44, background: '#ffeedd' }}>
                          <i className={`bi ${item.icon}`} style={{ color: '#16a34a', fontSize: 18 }}></i>
                        </div>
                        <div style={{ fontSize: 12.5, fontWeight: 600, color: '#64748b' }}>{item.label}</div>
                      </div>
                    ))}
                  </div>
                  <div className="mt-3 px-3 py-2 rounded-3" style={{ background: C.primary, color: '#fff', fontSize: 12.5, fontWeight: 700 }}>
                    <i className="bi bi-geo-alt-fill me-1"></i> Delivered Fresh Every Morning
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* ── Products & Prices ───────────────────────── */}
      <ProductsSection phone={branding.whatsapp_number || content.contact?.phone} ink={C.ink} />

      {/* ── Milk Features ────────────────────────────── */}
      <section id="features" style={{ padding: '80px 20px' }}>
        <div style={{ maxWidth: 1180, margin: '0 auto' }}>
          <div className="text-center mb-5">
            <span style={{ color: C.primary, fontWeight: 700, fontSize: 13, letterSpacing: 1.5, textTransform: 'uppercase' }}>Why Choose Us</span>
            <h2 style={{ fontSize: 'clamp(26px,4vw,38px)', fontWeight: 900, color: C.ink, marginTop: 8 }}>
              {content.featuresHeading}
            </h2>
            <p style={{ color: '#64748b', maxWidth: 600, margin: '12px auto 0' }}>
              {content.featuresSubheading}
            </p>
          </div>

          <div className="row g-4">
            {content.features.map(f => (
              <div key={f.title} className="col-md-6 col-lg-4">
                <div className="h-100" style={{ background: '#fff', border: `1px solid ${C.line}`, borderRadius: 16, padding: 28, boxShadow: '0 2px 12px rgba(15,23,42,0.04)', transition: 'transform .2s' }}>
                  <div className="rounded-3 d-flex align-items-center justify-content-center mb-3"
                    style={{ width: 52, height: 52, background: f.bg }}>
                    <i className={`bi ${f.icon}`} style={{ fontSize: 24, color: f.color }}></i>
                  </div>
                  <h3 style={{ fontSize: 18, fontWeight: 800, marginBottom: 8 }}>{f.title}</h3>
                  <p style={{ color: '#64748b', fontSize: 14, lineHeight: 1.6, marginBottom: 0 }}>{f.desc}</p>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ── About Us ────────────────────────────── */}
      <section id="about" style={{ padding: '80px 20px', background: `linear-gradient(180deg,${C.cream},${C.creamD})` }}>
        <div style={{ maxWidth: 1180, margin: '0 auto' }}>
          <div className="row align-items-center g-5">
            <div className="col-lg-6">
              <span style={{ color: C.primary, fontWeight: 700, fontSize: 13, letterSpacing: 1.5, textTransform: 'uppercase' }}>About Us</span>
              <h2 style={{ fontSize: 'clamp(26px,4vw,38px)', fontWeight: 900, color: C.ink, marginTop: 8, marginBottom: 16 }}>
                {content.about.heading}
              </h2>
              <p style={{ color: '#475569', fontSize: 15.5, lineHeight: 1.8, marginBottom: 14 }}>
                {content.about.paragraph1}
              </p>
              <p style={{ color: '#475569', fontSize: 15.5, lineHeight: 1.8, marginBottom: 24 }}>
                {content.about.paragraph2}
              </p>

              <div className="row g-3">
                {content.about.stats.map(s => (
                  <div key={s.label} className="col-6">
                    <div style={{ background: '#fff', borderRadius: 14, padding: '16px 18px', border: '1px solid #e2e8f0', boxShadow: '0 2px 8px rgba(15,23,42,0.04)' }}>
                      <div style={{ fontSize: 24, fontWeight: 900, color: C.primary }}>{s.value}</div>
                      <div style={{ fontSize: 12.5, color: '#64748b', fontWeight: 600 }}>{s.label}</div>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            <div className="col-lg-6">
              <div style={{ background: '#fff', borderRadius: 20, padding: 32, border: '1px solid #e2e8f0', boxShadow: '0 8px 28px rgba(15,23,42,0.06)' }}>
                <h3 style={{ fontSize: 18, fontWeight: 800, marginBottom: 18 }}>
                  <i className="bi bi-bullseye me-2" style={{ color: C.primary }}></i>Our Mission &amp; Values
                </h3>
                {content.about.values.map((v, i, arr) => (
                  <div key={v.title} className="d-flex gap-3" style={{ paddingBottom: i < arr.length - 1 ? 16 : 0, marginBottom: i < arr.length - 1 ? 16 : 0, borderBottom: i < arr.length - 1 ? '1px solid #f1f5f9' : 'none' }}>
                    <div className="rounded-3 d-flex align-items-center justify-content-center flex-shrink-0"
                      style={{ width: 44, height: 44, background: `${v.color}15` }}>
                      <i className={`bi ${v.icon}`} style={{ color: v.color, fontSize: 19 }}></i>
                    </div>
                    <div>
                      <div style={{ fontWeight: 700, fontSize: 15 }}>{v.title}</div>
                      <div style={{ color: '#64748b', fontSize: 13.5, lineHeight: 1.5 }}>{v.desc}</div>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* ── Branches / Locations ─────────────────── */}
      <section id="branches" style={{ padding: '80px 20px', background: '#fff' }}>
        <div style={{ maxWidth: 1180, margin: '0 auto' }}>
          <div className="text-center mb-5">
            <span style={{ color: C.primary, fontWeight: 700, fontSize: 13, letterSpacing: 1.5, textTransform: 'uppercase' }}>Find Us</span>
            <h2 style={{ fontSize: 'clamp(26px,4vw,38px)', fontWeight: 900, color: C.ink, marginTop: 8 }}>
              Our Branches &amp; Collection Centers
            </h2>
            <p style={{ color: '#64748b', maxWidth: 600, margin: '12px auto 0' }}>
              Visit any of our branches or get in touch — Nitin Dugdhalay proudly serves
              households across Toranmal, Shahada and Nandurbar district.
            </p>
          </div>

          <div className="row g-4">
            {content.branches.map(b => (
              <div key={b.name} className="col-md-6 col-lg-4">
                <div className="h-100" style={{ background: '#fff', border: `1px solid ${C.line}`, borderRadius: 16, padding: 26, boxShadow: '0 2px 12px rgba(15,23,42,0.04)' }}>
                  <div className="d-flex align-items-start justify-content-between mb-3">
                    <div className="rounded-3 d-flex align-items-center justify-content-center"
                      style={{ width: 48, height: 48, background: '#fff3e8' }}>
                      <i className="bi bi-shop" style={{ fontSize: 21, color: C.primary }}></i>
                    </div>
                    {b.isHQ && (
                      <span className="badge rounded-pill" style={{ background: '#ffeedd', color: '#166534', fontSize: 11, fontWeight: 700, padding: '5px 12px' }}>
                        Head Office
                      </span>
                    )}
                  </div>
                  <h3 style={{ fontSize: 16.5, fontWeight: 800, marginBottom: 10 }}>{b.name}</h3>
                  <div className="d-flex align-items-start gap-2 mb-2" style={{ color: '#475569', fontSize: 13.5 }}>
                    <i className="bi bi-geo-alt-fill mt-1 flex-shrink-0" style={{ color: C.primary }}></i>
                    <span>{b.address}</span>
                  </div>
                  <div className="d-flex align-items-center gap-2 mb-2" style={{ color: '#475569', fontSize: 13.5 }}>
                    <i className="bi bi-telephone-fill flex-shrink-0" style={{ color: C.green }}></i>
                    <a href={`tel:${b.phone.replace(/\s/g, '')}`} style={{ color: '#475569', textDecoration: 'none' }}>{b.phone}</a>
                  </div>
                  <div className="d-flex align-items-center gap-2" style={{ color: '#475569', fontSize: 13.5 }}>
                    <i className="bi bi-clock-fill flex-shrink-0" style={{ color: C.yellow }}></i>
                    <span>{b.timing}</span>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ── CTA ─────────────────────────────────── */}
      <section style={{ padding: '70px 20px' }}>
        <div style={{
          maxWidth: 1180, margin: '0 auto', borderRadius: 24, padding: '60px 30px', textAlign: 'center',
          background: `radial-gradient(circle at 90% 10%, rgba(253,186,116,0.22), transparent 45%), linear-gradient(135deg, #fff3e8, #fee6d0)`, position: 'relative', overflow: 'hidden', border: `1px solid ${C.line}`, boxShadow: '0 20px 50px rgba(234,88,12,0.08)',
        }}>
          <div style={{ position: 'absolute', top: -60, right: -60, width: 220, height: 220, borderRadius: '50%', background: 'rgba(22,163,74,0.08)' }} />
          <h2 style={{ color: C.ink, fontSize: 'clamp(24px,4vw,34px)', fontWeight: 900, marginBottom: 12, position: 'relative' }}>
            {content.cta.heading}
          </h2>
          <p style={{ color: '#5c4a3e', maxWidth: 520, margin: '0 auto 26px', position: 'relative' }}>
            {content.cta.description}
          </p>
          <button onClick={handlePrimaryCta}
            className="btn btn-lg fw-bold d-flex align-items-center gap-2 mx-auto"
            style={{ background: `linear-gradient(135deg, ${C.primary}, ${C.primaryL})`, color: '#fff', borderRadius: 12, padding: '12px 36px', border: 'none', position: 'relative', boxShadow: '0 8px 24px rgba(234,88,12,0.25)' }}>
            <i className="bi bi-box-arrow-in-right"></i> {user ? 'Go to Dashboard' : 'Login Now'}
          </button>
        </div>
      </section>

      {/* ── Footer ──────────────────────────────── */}
      <footer style={{ background: C.dark, borderTop: `4px solid ${C.gold}`, color: 'rgba(255,255,255,0.7)', padding: '50px 20px 24px' }}>
        <div style={{ maxWidth: 1180, margin: '0 auto' }}>
          <div className="row g-4 pb-4" style={{ borderBottom: '1px solid rgba(255,255,255,0.1)' }}>
            <div className="col-md-4">
              <Logo size={40} fontSize={18} textColor="#fff" subColor="rgba(255,255,255,0.5)" subText="Manage by Nitin Dugdhalay" />
              <p style={{ fontSize: 13.5, marginTop: 14, lineHeight: 1.7, color: 'rgba(255,255,255,0.6)', maxWidth: 280 }}>
                Pure, fresh cow &amp; buffalo milk delivered to your doorstep every morning —
                trusted by thousands of families for over a decade.
              </p>
            </div>

            <div className="col-md-4">
              <h6 style={{ color: '#fff', fontWeight: 700, marginBottom: 14 }}>Quick Links</h6>
              {[
                { href: '#products', label: 'Products' },
              { href: '#features', label: 'Features' },
                { href: '#about', label: 'About Us' },
                { href: '#branches', label: 'Branches & Locations' },
              ].map(l => (
                <a key={l.href} href={l.href} className="d-block mb-2"
                  style={{ color: 'rgba(255,255,255,0.6)', fontSize: 13.5, textDecoration: 'none' }}>
                  <i className="bi bi-chevron-right me-1" style={{ fontSize: 11 }}></i>{l.label}
                </a>
              ))}
              <button onClick={() => navigate('/login')}
                className="btn btn-sm fw-semibold mt-2"
                style={{ background: 'rgba(255,255,255,0.1)', color: '#fff', borderRadius: 8, border: '1px solid rgba(255,255,255,0.2)', padding: '6px 18px' }}>
                <i className="bi bi-box-arrow-in-right me-1"></i> {user ? 'Dashboard' : 'Login'}
              </button>
            </div>

            <div className="col-md-4">
              <h6 style={{ color: '#fff', fontWeight: 700, marginBottom: 14 }}>Get in Touch</h6>
              <div className="d-flex align-items-start gap-2 mb-2" style={{ fontSize: 13.5 }}>
                <i className="bi bi-geo-alt-fill mt-1" style={{ color: C.goldL }}></i>
                <span>{content.contact.address}</span>
              </div>
              <div className="d-flex align-items-center gap-2 mb-2" style={{ fontSize: 13.5 }}>
                <i className="bi bi-telephone-fill" style={{ color: C.goldL }}></i>
                <a href={`tel:${content.contact.phone.replace(/\s/g, '')}`} style={{ color: 'rgba(255,255,255,0.7)', textDecoration: 'none' }}>{content.contact.phone}</a>
              </div>
              <div className="d-flex align-items-center gap-2" style={{ fontSize: 13.5 }}>
                <i className="bi bi-envelope-fill" style={{ color: C.goldL }}></i>
                <a href={`mailto:${content.contact.email}`} style={{ color: 'rgba(255,255,255,0.7)', textDecoration: 'none' }}>{content.contact.email}</a>
              </div>
            </div>
          </div>

          <p style={{ fontSize: 13, marginTop: 20, marginBottom: 8, textAlign: 'center' }}>
            © {new Date().getFullYear()} Nitin Dugdhalay Manage by Nitin Dugdhalay
          </p>
          <div className="d-flex justify-content-center gap-3" style={{ fontSize: 13 }}>
            <span onClick={() => navigate('/terms')} role="button" style={{ color: 'rgba(255,255,255,0.6)', textDecoration: 'underline', cursor: 'pointer' }}>
              Terms & Conditions
            </span>
            <span onClick={() => navigate('/privacy')} role="button" style={{ color: 'rgba(255,255,255,0.6)', textDecoration: 'underline', cursor: 'pointer' }}>
              Privacy Policy
            </span>
          </div>

          <p style={{ fontSize: 12, marginTop: 14, marginBottom: 0, textAlign: 'center', color: 'rgba(255,255,255,0.45)' }}>
            Design And developed By Akash Ingulkar · WhatsApp{' '}
            <a href="https://wa.me/919823918904" target="_blank" rel="noreferrer"
              style={{ color: 'rgba(255,255,255,0.55)', textDecoration: 'underline' }}>
              9823918904
            </a>
          </p>
        </div>
      </footer>

    </div>
  )
}
