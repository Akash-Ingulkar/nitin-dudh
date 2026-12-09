import { useEffect, useMemo, useRef, useState } from 'react'
import { useQuery } from '@tanstack/react-query'
import { productApi, shopOrderApi } from '../../services/api'

/* ── Home page shop: category rows of product cards, a cart, and checkout ──
   An order is saved for the admin (Admin → Online Orders) and then WhatsApp opens
   with the order details addressed to the business number. */

const STORAGE_URL = import.meta.env.VITE_STORAGE_URL || 'http://localhost:8000/storage'
const rupees = (v) => `₹${Number(v).toLocaleString('en-IN', { maximumFractionDigits: 2 })}`
const EMOJI = { Milk: '🥛', Curd: '🥣', Paneer: '🧀', Butter: '🧈', Ghee: '🫙', Drinks: '🥤', Sweets: '🍮' }
const CAT_TITLE = { Milk: 'Fresh Milk', Curd: 'Curd & Dahi', Drinks: 'Lassi & Buttermilk', Paneer: 'Paneer', Butter: 'Butter', Ghee: 'Ghee & Khoya', Sweets: 'Preservative-Free Sweets' }
const imgSrc = (p) => p.image ? (/^https?:\/\//i.test(p.image) ? p.image : `${STORAGE_URL}/${p.image}`) : null
const off = (p) => p.mrp && Number(p.mrp) > Number(p.price) ? Math.round((1 - p.price / p.mrp) * 100) : 0

const store = {
  get(k, d) { try { const v = localStorage.getItem(k); return v ? JSON.parse(v) : d } catch { return d } },
  set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)) } catch { /* private mode */ } },
}
const tomorrow = () => { const d = new Date(); d.setDate(d.getDate() + 1); return d.toISOString().slice(0, 10) }
const today = () => new Date().toISOString().slice(0, 10)
const waDigits = (phone) => { let d = String(phone ?? '').replace(/\D/g, ''); if (d.length === 10) d = '91' + d; return d.length >= 11 ? d : '' }

function orderMessage(order) {
  const date = order.delivery_date ? new Date(order.delivery_date).toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' }) : 'As soon as possible'
  return [
    `🛒 *New Order #${order.order_no}*`,
    '',
    `Name: ${order.customer_name}`,
    `Mobile: ${order.phone}`,
    `Address: ${order.address}`,
    `Delivery: ${date}`,
    '',
    ...order.items.map(i => `• ${i.product_name} (${i.unit}) × ${i.quantity} = ${rupees(i.amount)}`),
    '',
    `*Total: ${rupees(order.total)}*`,
    order.notes ? `Note: ${order.notes}` : null,
  ].filter(l => l !== null).join('\n')
}

/* ── quantity control: "+" until added, then − n + ── */
function QtyControl({ qty, onAdd, onInc, onDec, name }) {
  if (!qty) return (
    <button type="button" className="sh-add" onClick={onAdd} aria-label={`Add ${name} to cart`}>
      <i className="bi bi-plus-lg"></i>
    </button>
  )
  return (
    <div className="sh-step" role="group" aria-label={`${name} quantity`}>
      <button type="button" onClick={onDec} aria-label="Decrease"><i className={`bi ${qty === 1 ? 'bi-trash3' : 'bi-dash-lg'}`}></i></button>
      <span aria-live="polite">{qty}</span>
      <button type="button" onClick={onInc} aria-label="Increase"><i className="bi bi-plus-lg"></i></button>
    </div>
  )
}

function ShopCard({ p, qty, cart }) {
  const src = imgSrc(p)
  const pct = off(p)
  return (
    <article className="sh-card">
      <div className="sh-photo">
        {src ? <img src={src} alt={p.name} loading="lazy" /> : <span className="sh-emoji" aria-hidden="true">{EMOJI[p.category] ?? '🥛'}</span>}
        {pct > 0 && <span className="sh-off">{pct}% OFF</span>}
      </div>
      <div className="sh-body">
        <h3 className="sh-name">{p.name}</h3>
        <div className="sh-unit">{p.unit}</div>
        <div className="sh-foot">
          <div className="sh-price">
            <b>{rupees(p.price)}</b>
            {pct > 0 && <s>{rupees(p.mrp)}</s>}
          </div>
          <QtyControl qty={qty} name={p.name}
            onAdd={() => cart.set(p.id, 1)} onInc={() => cart.set(p.id, Math.min(50, qty + 1))} onDec={() => cart.set(p.id, qty - 1)} />
        </div>
      </div>
    </article>
  )
}

/* ── one category row with arrows (swipe on phones) ── */
function CategoryRow({ title, products, cartItems, cart, onViewAll }) {
  const track = useRef(null)
  const [edge, setEdge] = useState({ start: true, end: false })
  const update = () => {
    const el = track.current
    if (!el) return
    setEdge({ start: el.scrollLeft < 8, end: el.scrollLeft + el.clientWidth >= el.scrollWidth - 8 })
  }
  useEffect(() => { update() }, [products.length])
  const go = (dir) => track.current?.scrollBy({ left: dir * track.current.clientWidth * 0.8, behavior: 'smooth' })

  return (
    <div className="sh-row">
      <div className="sh-row-head">
        <h3 className="sh-row-title">{title}</h3>
        <button type="button" className="sh-viewall" onClick={onViewAll}>View All <i className="bi bi-arrow-right"></i></button>
      </div>
      <div className="sh-track-wrap">
        {!edge.start && <button type="button" className="sh-arrow sh-prev" onClick={() => go(-1)} aria-label={`Previous ${title}`}><i className="bi bi-chevron-left"></i></button>}
        <div className="sh-track" ref={track} onScroll={update}>
          {products.map(p => <ShopCard key={p.id} p={p} qty={cartItems[p.id] ?? 0} cart={cart} />)}
        </div>
        {!edge.end && <button type="button" className="sh-arrow sh-next" onClick={() => go(1)} aria-label={`Next ${title}`}><i className="bi bi-chevron-right"></i></button>}
      </div>
    </div>
  )
}

/* ── cart + checkout sheet ── */
function CartSheet({ open, onClose, lines, total, cart, phone, onPlaced, account, placeOrder }) {
  // account = logged-in customer ({ name, phone, address }): details are prefilled and the order is linked to them
  const saved = account ? { customer_name: account.name, phone: account.phone, address: account.address ?? '' } : store.get('nd-shop-details', {})
  const [step, setStep] = useState('cart')           // cart | details | done
  const [form, setForm] = useState({ customer_name: saved.customer_name ?? '', phone: saved.phone ?? '', address: saved.address ?? '', delivery_date: tomorrow(), notes: '' })
  const [errors, setErrors] = useState({})
  const [sending, setSending] = useState(false)
  const [placed, setPlaced] = useState(null)

  useEffect(() => { if (open && step === 'done' && !placed) setStep('cart') }, [open])   // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => { if (account) setForm(f => ({ ...f, customer_name: account.name, phone: account.phone, address: f.address || account.address || '' })) }, [account])
  useEffect(() => {
    if (!open) return
    const esc = (e) => { if (e.key === 'Escape') onClose() }
    document.addEventListener('keydown', esc)
    document.body.style.overflow = 'hidden'
    return () => { document.removeEventListener('keydown', esc); document.body.style.overflow = '' }
  }, [open, onClose])

  if (!open) return null
  const set = (k) => (e) => { setForm(f => ({ ...f, [k]: e.target.value })); setErrors(er => ({ ...er, [k]: null })) }
  const waTo = (order) => {
    const n = account ? '' : waDigits(phone)   // logged-in customers: the admin panel rings, no WhatsApp step
    return n ? `https://wa.me/${n}?text=${encodeURIComponent(orderMessage(order))}` : null
  }

  const place = async () => {
    const er = {}
    if (form.customer_name.trim().length < 2) er.customer_name = 'Please enter your name'
    if (!/^[6-9]\d{9}$/.test(form.phone.trim())) er.phone = 'Enter a valid 10-digit mobile number'
    if (form.address.trim().length < 5) er.address = 'Please enter your full address'
    setErrors(er)
    if (Object.keys(er).length) return

    // open the WhatsApp tab right away (browsers block pop-ups opened after waiting for the server)
    const win = !account && waDigits(phone) ? window.open('', '_blank') : null
    setSending(true)
    try {
      const { data } = await (placeOrder ?? shopOrderApi.place)({
        ...form, phone: form.phone.trim(),
        delivery_date: form.delivery_date || null,
        items: lines.map(l => ({ product_id: l.p.id, quantity: l.qty })),
      })
      if (!account) store.set('nd-shop-details', { customer_name: form.customer_name, phone: form.phone, address: form.address })
      setPlaced(data.order)
      setStep('done')
      cart.clear()
      onPlaced?.(data.order)
      const url = waTo(data.order)
      if (win && url) win.location.href = url; else win?.close()
    } catch (e) {
      win?.close()
      const v = e.response?.data?.errors
      if (v) setErrors(Object.fromEntries(Object.entries(v).map(([k, m]) => [k.startsWith('items') ? '_form' : k, m[0]])))
      else setErrors({ _form: e.response?.status === 429 ? 'Too many orders in a short time — please wait a minute.' : e.response?.data?.message || 'Could not place the order. Please check your internet and try again.' })
    } finally { setSending(false) }
  }

  return (
    <div className="sh-overlay" onClick={onClose}>
      <aside className="sh-sheet" role="dialog" aria-modal="true" aria-label="Your cart" onClick={e => e.stopPropagation()}>
        <header className="sh-sheet-head">
          {step === 'details' && <button type="button" className="sh-icon-btn" onClick={() => setStep('cart')} aria-label="Back to cart"><i className="bi bi-arrow-left"></i></button>}
          <h4>{step === 'cart' ? 'Your Cart' : step === 'details' ? 'Delivery Details' : 'Order Placed'}</h4>
          <button type="button" className="sh-icon-btn ms-auto" onClick={onClose} aria-label="Close"><i className="bi bi-x-lg"></i></button>
        </header>

        {step === 'cart' && (
          <>
            <div className="sh-sheet-body">
              {lines.length === 0 && (
                <div className="text-center text-muted py-5">
                  <i className="bi bi-bag" style={{ fontSize: 44, color: '#fdba74' }}></i>
                  <div className="mt-2 fw-semibold">Your cart is empty</div>
                  <div className="small">Tap + on a product to add it.</div>
                </div>
              )}
              {lines.map(({ p, qty }) => (
                <div key={p.id} className="sh-line">
                  <div className="sh-line-img">{imgSrc(p) ? <img src={imgSrc(p)} alt="" /> : <span>{EMOJI[p.category] ?? '🥛'}</span>}</div>
                  <div className="flex-grow-1" style={{ minWidth: 0 }}>
                    <div className="fw-bold text-truncate" style={{ color: '#1e293b' }}>{p.name}</div>
                    <div className="small text-muted">{p.unit} · {rupees(p.price)}</div>
                    <div className="fw-bold mt-1" style={{ color: '#9a3412' }}>{rupees(p.price * qty)}</div>
                  </div>
                  <QtyControl qty={qty} name={p.name} onAdd={() => cart.set(p.id, 1)} onInc={() => cart.set(p.id, Math.min(50, qty + 1))} onDec={() => cart.set(p.id, qty - 1)} />
                </div>
              ))}
            </div>
            {lines.length > 0 && (
              <footer className="sh-sheet-foot">
                <div className="d-flex justify-content-between mb-2"><span className="text-muted">Total</span><b style={{ fontSize: 20 }}>{rupees(total)}</b></div>
                <button type="button" className="sh-primary" onClick={() => setStep('details')}>Continue <i className="bi bi-arrow-right ms-1"></i></button>
              </footer>
            )}
          </>
        )}

        {step === 'details' && (
          <>
            <div className="sh-sheet-body">
              {account && (
                <div className="d-flex align-items-center gap-2 p-2 mb-3" style={{ background: '#f0fdf4', borderRadius: 12, border: '1px solid #bbf7d0' }}>
                  <i className="bi bi-person-check-fill" style={{ fontSize: 22, color: '#16a34a' }}></i>
                  <div className="small"><div className="fw-bold">{account.name}</div><div className="text-muted">{account.phone}</div></div>
                </div>
              )}
              {!account && [
                ['customer_name', 'Your name', 'text', 'name', 'e.g. Rahul Patil'],
                ['phone', 'Mobile number', 'tel', 'tel', '10-digit mobile'],
              ].map(([k, label, type, ac, ph]) => (
                <div className="mb-3" key={k}>
                  <label className="form-label small fw-semibold mb-1" htmlFor={`sh-${k}`}>{label}</label>
                  <input id={`sh-${k}`} type={type} autoComplete={ac} inputMode={k === 'phone' ? 'numeric' : undefined} maxLength={k === 'phone' ? 10 : 100}
                    className={`form-control ${errors[k] ? 'is-invalid' : ''}`} placeholder={ph} value={form[k]} onChange={set(k)} />
                  {errors[k] && <div className="invalid-feedback">{errors[k]}</div>}
                </div>
              ))}
              <div className="mb-3">
                <label className="form-label small fw-semibold mb-1" htmlFor="sh-address">Delivery address</label>
                <textarea id="sh-address" rows={2} autoComplete="street-address" maxLength={400}
                  className={`form-control ${errors.address ? 'is-invalid' : ''}`} placeholder="House / flat, street, area, landmark"
                  value={form.address} onChange={set('address')} />
                {errors.address && <div className="invalid-feedback">{errors.address}</div>}
              </div>
              <div className="row g-2 mb-3">
                <div className="col-6">
                  <label className="form-label small fw-semibold mb-1" htmlFor="sh-date">Delivery date</label>
                  <input id="sh-date" type="date" min={today()} className={`form-control ${errors.delivery_date ? 'is-invalid' : ''}`} value={form.delivery_date} onChange={set('delivery_date')} />
                  {errors.delivery_date && <div className="invalid-feedback">{errors.delivery_date}</div>}
                </div>
                <div className="col-6">
                  <label className="form-label small fw-semibold mb-1" htmlFor="sh-notes">Note <span className="text-muted fw-normal">(optional)</span></label>
                  <input id="sh-notes" maxLength={500} className="form-control" placeholder="Morning delivery…" value={form.notes} onChange={set('notes')} />
                </div>
              </div>
              <div className="sh-summary">
                {lines.map(({ p, qty }) => (
                  <div key={p.id} className="d-flex justify-content-between small py-1">
                    <span className="text-truncate me-2">{p.name} × {qty}</span><span>{rupees(p.price * qty)}</span>
                  </div>
                ))}
                <div className="d-flex justify-content-between fw-bold pt-2 mt-1" style={{ borderTop: '1px dashed #fdba74' }}><span>Total</span><span>{rupees(total)}</span></div>
                <div className="small text-muted mt-1">{account ? 'Pay on delivery (cash / UPI) or add it to your monthly milk bill.' : 'Pay on delivery (cash / UPI).'}</div>
              </div>
              {errors._form && <div className="alert alert-danger py-2 small mt-3 mb-0">{errors._form}</div>}
            </div>
            <footer className="sh-sheet-foot">
              <button type="button" className="sh-primary" disabled={sending} onClick={place}>
                {sending ? <span className="spinner-border spinner-border-sm"></span> : <><i className="bi bi-bag-check me-2"></i>Place Order · {rupees(total)}</>}
              </button>
            </footer>
          </>
        )}

        {step === 'done' && placed && (
          <div className="sh-sheet-body text-center py-4">
            <div className="sh-done-tick"><i className="bi bi-check-lg"></i></div>
            <h4 className="fw-bold mt-3 mb-1" style={{ color: '#15803d' }}>Thank you, {placed.customer_name}!</h4>
            <div className="text-muted">Your order <b>#{placed.order_no}</b> of <b>{rupees(placed.total)}</b> is placed.</div>
            <div className="text-muted small mt-1">{account ? 'You can track it under “My Orders”.' : <>We will call you on {placed.phone} to confirm the delivery.</>}</div>
            {waTo(placed) && (
              <>
                <a href={waTo(placed)} target="_blank" rel="noreferrer" className="sh-wa mt-4">
                  <i className="bi bi-whatsapp me-2"></i>Send order on WhatsApp
                </a>
                <div className="small text-muted mt-2">If WhatsApp didn't open, tap the button and press Send — it helps us confirm faster.</div>
              </>
            )}
            <button type="button" className="btn btn-link mt-3" onClick={() => { setPlaced(null); setStep('cart'); onClose() }}>Continue shopping</button>
          </div>
        )}
      </aside>
    </div>
  )
}

export default function ProductsSection({ phone, ink = '#431407', account, placeOrder, onPlaced, cartKey = 'nd-cart', cartBottom, heading = true }) {
  const { data: products = [] } = useQuery({
    queryKey: ['public-products'],
    queryFn: () => productApi.publicList().then(r => r.data),
    staleTime: 5 * 60 * 1000,
  })
  const [active, setActive] = useState('All')
  const [items, setItems] = useState(() => store.get(cartKey, {}))   // { productId: qty }
  const [open, setOpen] = useState(false)
  const sectionRef = useRef(null)

  useEffect(() => { store.set(cartKey, items) }, [items, cartKey])
  const cart = useMemo(() => ({
    set: (id, q) => setItems(c => { const n = { ...c }; if (q > 0) n[id] = q; else delete n[id]; return n }),
    clear: () => setItems({}),
  }), [])

  const byId = useMemo(() => Object.fromEntries(products.map(p => [p.id, p])), [products])
  const lines = Object.entries(items).filter(([id]) => byId[id]).map(([id, qty]) => ({ p: byId[id], qty }))
  const count = lines.reduce((s, l) => s + l.qty, 0)
  const total = lines.reduce((s, l) => s + l.qty * Number(l.p.price), 0)

  if (products.length === 0) return null
  const categories = [...new Set(products.map(p => p.category))]
  const pick = (cat) => { setActive(cat); sectionRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' }) }

  return (
    <section id="products" className="sh-section" data-compact={heading ? undefined : true} ref={sectionRef}>
      <style>{CSS}</style>
      <div className="sh-wrap">
        {heading && <div className="text-center mb-4">
          <span className="sh-eyebrow">Shop Online</span>
          <h2 style={{ fontSize: 'clamp(26px,4vw,40px)', fontWeight: 900, color: ink, marginTop: 8 }}>Fresh Dairy, Delivered Home</h2>
          <p style={{ color: '#64748b', maxWidth: 560, margin: '10px auto 0' }}>Add products to your cart and place your order — we deliver to your doorstep. Pay on delivery.</p>
        </div>}

        <div className="sh-chips" role="group" aria-label="Product categories">
          {['All', ...categories].map(cat => (
            <button key={cat} type="button" className="sh-chip" data-on={active === cat || undefined} aria-pressed={active === cat} onClick={() => setActive(cat)}>
              {cat !== 'All' && <span aria-hidden="true">{EMOJI[cat] ?? '🥛'}</span>}{cat === 'All' ? 'All Products' : cat}
            </button>
          ))}
        </div>

        {active === 'All'
          ? categories.map(cat => (
              <CategoryRow key={cat} title={CAT_TITLE[cat] ?? cat} cart={cart} cartItems={items}
                products={products.filter(p => p.category === cat)} onViewAll={() => pick(cat)} />
            ))
          : (
            <div className="sh-row">
              <div className="sh-row-head">
                <h3 className="sh-row-title">{CAT_TITLE[active] ?? active}</h3>
                <button type="button" className="sh-viewall" onClick={() => setActive('All')}><i className="bi bi-arrow-left"></i> All products</button>
              </div>
              <div className="sh-grid">
                {products.filter(p => p.category === active).map(p => <ShopCard key={p.id} p={p} qty={items[p.id] ?? 0} cart={cart} />)}
              </div>
            </div>
          )}
      </div>

      {count > 0 && !open && (
        <button type="button" className="sh-cartbar" style={cartBottom ? { bottom: cartBottom } : undefined} onClick={() => setOpen(true)}>
          <span className="sh-cartbar-icon"><i className="bi bi-bag-fill"></i><b>{count}</b></span>
          <span className="text-start">
            <span className="d-block small" style={{ opacity: .85 }}>{count} item{count > 1 ? 's' : ''}</span>
            <b style={{ fontSize: 17 }}>{rupees(total)}</b>
          </span>
          <span className="ms-auto fw-bold">View Cart <i className="bi bi-chevron-right"></i></span>
        </button>
      )}

      <CartSheet open={open} onClose={() => setOpen(false)} lines={lines} total={total} cart={cart} phone={phone}
        account={account} placeOrder={placeOrder} onPlaced={onPlaced} />
    </section>
  )
}

const CSS = `
.sh-section { --ink:#1e293b; --brand:#ea580c; --deep:#9a3412; position:relative; padding:72px 16px 90px; background:linear-gradient(180deg,#fff8f1 0%,#fff 35%); }
.sh-wrap { max-width:1240px; margin:0 auto; }
.sh-eyebrow { display:inline-block; font-size:12.5px; font-weight:800; letter-spacing:1.6px; text-transform:uppercase; color:#fff; background:linear-gradient(90deg,#ea580c,#f59e0b); padding:5px 14px; border-radius:999px; }

.sh-chips { display:flex; gap:8px; overflow-x:auto; padding:4px 2px 10px; margin-bottom:12px; scrollbar-width:none; justify-content:safe center; }
.sh-chips::-webkit-scrollbar { display:none; }
.sh-chip { flex-shrink:0; display:inline-flex; align-items:center; gap:6px; border:1.5px solid #fed7aa; background:#fff; color:#7c2d12; font-weight:700; font-size:14px; padding:7px 16px; border-radius:999px; transition:background .2s, color .2s, box-shadow .2s; }
.sh-chip:hover { box-shadow:0 6px 14px rgba(234,88,12,.15); }
.sh-chip[data-on] { background:var(--brand); border-color:var(--brand); color:#fff; box-shadow:0 8px 18px rgba(234,88,12,.3); }
.sh-chip:focus-visible, .sh-add:focus-visible, .sh-step button:focus-visible, .sh-arrow:focus-visible, .sh-viewall:focus-visible { outline:3px solid rgba(234,88,12,.45); outline-offset:2px; }

.sh-row { margin-top:34px; }
.sh-row-head { display:flex; align-items:flex-end; justify-content:space-between; gap:12px; margin-bottom:18px; }
.sh-row-title { font-size:clamp(20px,2.4vw,26px); font-weight:500; color:var(--ink); margin:0; padding-bottom:8px; position:relative; }
.sh-row-title::after { content:""; position:absolute; left:0; bottom:0; width:56px; height:4px; border-radius:4px; background:var(--deep); }
.sh-viewall { border:0; background:none; color:var(--deep); font-weight:700; font-size:15px; white-space:nowrap; padding:4px 0; }
.sh-viewall:hover { text-decoration:underline; }

.sh-track-wrap { position:relative; }
.sh-track { display:grid; grid-auto-flow:column; grid-auto-columns:calc((100% - 3*20px)/4); gap:20px; overflow-x:auto; scroll-snap-type:x mandatory; scroll-behavior:smooth; padding:4px 4px 14px; scrollbar-width:none; }
.sh-track::-webkit-scrollbar { display:none; }
.sh-track > * { scroll-snap-align:start; }
.sh-grid { display:grid; grid-template-columns:repeat(auto-fill,minmax(230px,1fr)); gap:20px; }
.sh-arrow { position:absolute; top:42%; transform:translateY(-50%); z-index:3; width:48px; height:48px; border-radius:50%; border:0; background:var(--brand); color:#fff; font-size:20px; display:flex; align-items:center; justify-content:center; box-shadow:0 8px 20px rgba(234,88,12,.35); transition:transform .2s; }
.sh-arrow:hover { transform:translateY(-50%) scale(1.08); }
.sh-prev { left:-22px; } .sh-next { right:-22px; }

.sh-card { display:flex; flex-direction:column; background:#fff; border:1px solid #eef0f4; border-radius:20px; overflow:hidden; transition:box-shadow .25s, transform .25s; box-shadow:0 2px 10px rgba(15,23,42,.04); }
.sh-card:hover { box-shadow:0 16px 34px rgba(15,23,42,.10); transform:translateY(-4px); }
.sh-photo { position:relative; aspect-ratio:1/1; background:radial-gradient(circle at 50% 40%,#fff 0%,#fff7ed 70%); display:flex; align-items:center; justify-content:center; padding:14px; }
.sh-photo img { position:absolute; inset:14px; width:calc(100% - 28px); height:calc(100% - 28px); object-fit:contain; transition:transform .5s; }
.sh-card:hover .sh-photo img { transform:scale(1.05); }
.sh-emoji { font-size:clamp(64px,8vw,96px); filter:drop-shadow(0 10px 14px rgba(154,52,18,.15)); }
.sh-off { position:absolute; top:12px; right:12px; background:var(--brand); color:#fff; font-size:12px; font-weight:800; padding:4px 10px; border-radius:8px; }
.sh-body { display:flex; flex-direction:column; flex-grow:1; padding:14px 18px 16px; }
.sh-name { font-size:17px; font-weight:700; color:var(--ink); margin:0 0 14px; line-height:1.3; }
.sh-unit { font-size:13.5px; color:#64748b; margin-top:auto; }
.sh-foot { display:flex; align-items:center; justify-content:space-between; gap:8px; margin-top:4px; }
.sh-price { display:flex; align-items:baseline; gap:6px; flex-wrap:wrap; }
.sh-price b { font-size:21px; font-weight:800; color:var(--ink); font-variant-numeric:tabular-nums; }
.sh-price s { font-size:13px; color:#94a3b8; }

.sh-add { flex-shrink:0; width:38px; height:38px; border-radius:50%; border:0; background:var(--deep); color:#fff; font-size:17px; display:flex; align-items:center; justify-content:center; box-shadow:0 6px 14px rgba(154,52,18,.3); transition:transform .15s; }
.sh-add:hover { transform:scale(1.08); }
.sh-add:active { transform:scale(.94); }
.sh-step { flex-shrink:0; display:flex; align-items:center; background:var(--deep); color:#fff; border-radius:999px; padding:3px; box-shadow:0 6px 14px rgba(154,52,18,.3); }
.sh-step button { width:30px; height:30px; border:0; border-radius:50%; background:transparent; color:#fff; font-size:14px; display:flex; align-items:center; justify-content:center; }
.sh-step button:hover { background:rgba(255,255,255,.18); }
.sh-step span { min-width:24px; text-align:center; font-weight:800; font-size:15px; }

.sh-cartbar { position:fixed; left:50%; bottom:18px; transform:translateX(-50%); z-index:1040; width:min(520px,calc(100% - 24px)); display:flex; align-items:center; gap:14px; border:0; border-radius:18px; padding:12px 18px; color:#fff; background:linear-gradient(135deg,#9a3412,#ea580c); box-shadow:0 16px 36px rgba(154,52,18,.45); animation:sh-up .35s ease both; }
.sh-cartbar-icon { position:relative; width:42px; height:42px; border-radius:12px; background:rgba(255,255,255,.18); display:flex; align-items:center; justify-content:center; font-size:20px; }
.sh-cartbar-icon b { position:absolute; top:-6px; right:-6px; min-width:20px; height:20px; border-radius:999px; background:#fff; color:#9a3412; font-size:11.5px; display:flex; align-items:center; justify-content:center; padding:0 5px; }

.sh-overlay { position:fixed; inset:0; z-index:1060; background:rgba(15,23,42,.5); display:flex; justify-content:flex-end; animation:sh-fade .2s ease both; }
.sh-sheet { width:min(440px,100%); height:100%; background:#fff; display:flex; flex-direction:column; animation:sh-slide .3s cubic-bezier(.2,.75,.25,1) both; }
.sh-sheet-head { display:flex; align-items:center; gap:8px; padding:16px 18px; border-bottom:1px solid #f1f5f9; }
.sh-sheet-head h4 { margin:0; font-size:18px; font-weight:800; color:var(--ink); }
.sh-icon-btn { width:36px; height:36px; border-radius:50%; border:0; background:#f8fafc; color:#334155; display:flex; align-items:center; justify-content:center; }
.sh-sheet-body { flex-grow:1; overflow-y:auto; padding:16px 18px; }
.sh-sheet-foot { padding:14px 18px calc(14px + env(safe-area-inset-bottom,0px)); border-top:1px solid #f1f5f9; }
.sh-line { display:flex; align-items:center; gap:12px; padding:12px 0; border-bottom:1px solid #f1f5f9; }
.sh-line-img { width:58px; height:58px; flex-shrink:0; border-radius:12px; background:#fff7ed; display:flex; align-items:center; justify-content:center; font-size:30px; overflow:hidden; }
.sh-line-img img { width:100%; height:100%; object-fit:contain; }
.sh-primary { width:100%; border:0; border-radius:14px; padding:13px; font-weight:800; font-size:16px; color:#fff; background:linear-gradient(135deg,#9a3412,#ea580c); box-shadow:0 10px 22px rgba(154,52,18,.3); }
.sh-primary:disabled { opacity:.7; }
.sh-summary { background:#fff7ed; border:1px solid #fed7aa; border-radius:12px; padding:10px 14px; }
.sh-done-tick { width:76px; height:76px; margin:0 auto; border-radius:50%; background:#16a34a; color:#fff; font-size:40px; display:flex; align-items:center; justify-content:center; box-shadow:0 0 0 10px #dcfce7; animation:sh-pop .4s ease both; }
.sh-wa { display:inline-flex; align-items:center; justify-content:center; width:100%; border-radius:14px; padding:13px; font-weight:800; color:#fff; background:#25d366; text-decoration:none; box-shadow:0 10px 22px rgba(37,211,102,.35); }
.sh-wa:hover { color:#fff; }

@media (max-width: 991.98px) { .sh-track { grid-auto-columns:calc((100% - 2*16px)/3); gap:16px; } }
@media (max-width: 767.98px) {
  .sh-section { padding:52px 12px 96px; }
  .sh-track { grid-auto-columns:calc((100% - 12px)/2.15); gap:12px; }
  .sh-grid { grid-template-columns:repeat(2,1fr); gap:12px; }
  .sh-arrow { display:none; }
  .sh-body { padding:10px 12px 12px; }
  .sh-name { font-size:14.5px; margin-bottom:10px; }
  .sh-unit { font-size:12px; }
  .sh-price b { font-size:17px; } .sh-price s { font-size:11.5px; }
  .sh-add { width:34px; height:34px; font-size:15px; }
  .sh-step button { width:26px; height:26px; font-size:12px; } .sh-step span { min-width:18px; font-size:13.5px; }
  .sh-off { top:8px; right:8px; font-size:10.5px; padding:3px 7px; }
  .sh-row { margin-top:26px; }
  .sh-row-head { margin-bottom:12px; }
  .sh-viewall { font-size:13.5px; }
}
@keyframes sh-up { from { opacity:0; transform:translate(-50%,20px); } to { opacity:1; transform:translate(-50%,0); } }
@keyframes sh-fade { from { opacity:0; } to { opacity:1; } }
@keyframes sh-slide { from { transform:translateX(40px); opacity:.4; } to { transform:none; opacity:1; } }
@keyframes sh-pop { from { transform:scale(.5); opacity:0; } to { transform:none; opacity:1; } }
.sh-section[data-compact] { padding:0 0 120px; background:transparent; }
.sh-section[data-compact] .sh-wrap { padding:0; }
@media (prefers-reduced-motion: reduce) { .sh-card, .sh-card:hover, .sh-photo img, .sh-cartbar, .sh-sheet, .sh-overlay, .sh-done-tick { animation:none !important; transition:none !important; transform:none; } .sh-cartbar { transform:translateX(-50%); } }
`
