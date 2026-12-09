import { useState, useEffect, useMemo } from 'react'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { employeeBillApi } from '../../services/api'
import { useTranslation } from 'react-i18next'
import i18n from '../../i18n'
import { renderInvoiceDocument, openInvoicePrintWindow } from '../../utils/invoiceTemplate'

/* ── tiny helpers ── */
const fmt  = (n) => '₹' + parseFloat(n || 0).toFixed(2)
const pct  = (paid, total) => total > 0 ? Math.min((paid / total) * 100, 100) : 0
const fmtDate = (d) => d ? new Date(d).toLocaleDateString('en-IN', { day:'numeric', month:'short', year:'numeric' }) : '—'
const PENDING = ['generated','sent','partially_paid']

function getStatusMeta(status) {
  const meta = {
    generated:      { key: 'unpaid',  clr:'#dc2626', bg:'#fef2f2', brdr:'#fecaca' },
    sent:           { key: 'sent',    clr:'#d97706', bg:'#fffbeb', brdr:'#fde68a' },
    partially_paid: { key: 'partial', clr:'#ea580c', bg:'#fff7ed', brdr:'#fed7aa' },
    paid:           { key: 'paid',    clr:'#16a34a', bg:'#f0fdf4', brdr:'#bbf7d0' },
  }[status] ?? { key: 'unpaid', clr:'#dc2626', bg:'#fef2f2', brdr:'#fecaca' }
  return { ...meta, short: i18n.t(`employeePanel.bills.statusShort.${meta.key}`) }
}
const METHOD_ICON = { cash:'bi-cash-stack', online:'bi-qr-code', upi:'bi-qr-code', bank_transfer:'bi-bank' }

/* ══════════════════════════════════════════════════════════════════ */
export default function BillCollection() {
  const { t } = useTranslation()
  const qc = useQueryClient()

  const [tab,     setTab]     = useState('pending')   // 'pending' | 'collected'
  const [search,  setSearch]  = useState('')
  const [sort,    setSort]    = useState('due')

  /* payment modal */
  const [selected, setSelected] = useState(null)
  const [amount,   setAmount]   = useState('')
  const [notes,    setNotes]    = useState('')
  const [err,      setErr]      = useState(null)
  const [toast,    setToast]    = useState(null)
  const [invoiceLoadingId, setInvoiceLoadingId] = useState(null)

  useEffect(() => {
    document.body.style.overflow = selected ? 'hidden' : ''
    return () => { document.body.style.overflow = '' }
  }, [selected])

  /* ── data ── */
  const { data: bills = [], isLoading } = useQuery({
    queryKey: ['employee-bills'],
    queryFn:  () => employeeBillApi.list().then(r => r.data),
  })

  const pendingBills   = useMemo(() => bills.filter(b => PENDING.includes(b.status) && parseFloat(b.outstanding_balance || 0) > 0), [bills])
  const collectedBills = useMemo(() => bills.filter(b => b.status === 'paid'), [bills])

  const totalDue       = useMemo(() => pendingBills.reduce((s,b) => s + parseFloat(b.outstanding_balance||0), 0), [pendingBills])
  const totalCollected = useMemo(() => collectedBills.reduce((s,b) => s + parseFloat(b.paid_amount||0), 0), [collectedBills])

  const filteredPending = useMemo(() => {
    let list = [...pendingBills]
    if (search.trim()) {
      const q = search.toLowerCase()
      list = list.filter(b =>
        b.customer?.user?.name?.toLowerCase().includes(q) ||
        b.customer?.user?.phone?.includes(q)
      )
    }
    list.sort((a, b) => {
      if (sort === 'due')   return parseFloat(b.outstanding_balance) - parseFloat(a.outstanding_balance)
      if (sort === 'name')  return (a.customer?.user?.name||'').localeCompare(b.customer?.user?.name||'')
      if (sort === 'month') return (b.billing_month||'').localeCompare(a.billing_month||'')
      return 0
    })
    return list
  }, [pendingBills, search, sort])

  const filteredCollected = useMemo(() => {
    let list = [...collectedBills]
    if (search.trim()) {
      const q = search.toLowerCase()
      list = list.filter(b =>
        b.customer?.user?.name?.toLowerCase().includes(q) ||
        b.customer?.user?.phone?.includes(q)
      )
    }
    list.sort((a, b) => (b.billing_month||'').localeCompare(a.billing_month||''))
    return list
  }, [collectedBills, search])

  /* ── collect mutation — submits a payment request; an admin must approve
     it before it's applied to the bill (payments stay 'pending' until then) ── */
  const collectMut = useMutation({
    mutationFn: () => {
      const fd = new FormData()
      fd.append('amount', amount)
      if (notes) fd.append('notes', notes)
      return employeeBillApi.collect(selected.id, fd)
    },
    onSuccess: (r) => { qc.invalidateQueries(['employee-bills']); closeModal(); flash(r.data.message,'ok') },
    onError:   (e) => setErr(e.response?.data?.message || t('employeePanel.bills.errors.paymentFailed')),
  })

  /* ── helpers ── */
  function pendingPaymentFor(bill) {
    return bill.payments?.find(p => p.status === 'pending') ?? null
  }
  function openModal(bill) {
    setSelected(bill)
    setAmount(parseFloat(bill.outstanding_balance).toFixed(2))
    setNotes(''); setErr(null)
  }
  function closeModal() { setSelected(null); setErr(null) }
  function handleSubmitRequest(e) {
    e.preventDefault()
    if (!amount || parseFloat(amount)<=0) { setErr(t('employeePanel.bills.errors.invalidAmount')); return }
    setErr(null)
    collectMut.mutate()
  }
  function flash(msg, type) { setToast({msg,type}); setTimeout(()=>setToast(null), 4500) }

  async function handleViewInvoice(billId) {
    setInvoiceLoadingId(billId)
    try {
      const res  = await employeeBillApi.get(billId)
      const html = renderInvoiceDocument([{ bill: res.data, deliveries: res.data.deliveries ?? [] }], `Invoice #${billId}`)
      if (!openInvoicePrintWindow(html)) flash(t('employeePanel.bills.popupBlocked'), 'error')
    } catch (e) {
      flash(e.response?.data?.message || t('employeePanel.bills.invoiceLoadFailed'), 'error')
    } finally { setInvoiceLoadingId(null) }
  }

  /* ══════════════════════════════ RENDER ══════════════════════════════ */
  return (
    <div style={{ fontFamily:'system-ui,-apple-system,sans-serif', paddingBottom:8 }}>
      {/* Toast */}
      {toast && (
        <div style={{
          position:'fixed', top:72, left:12, right:12, zIndex:9999,
          background: toast.type==='ok' ? '#16a34a' : '#dc2626',
          color:'#fff', borderRadius:14, padding:'14px 18px',
          display:'flex', alignItems:'center', gap:10,
          boxShadow:'0 8px 32px rgba(0,0,0,.25)', animation:'slideDown .25s ease',
        }}>
          <i className={`bi ${toast.type==='ok' ? 'bi-check-circle-fill':'bi-x-circle-fill'}`} style={{fontSize:20,flexShrink:0}} />
          <span style={{fontSize:14,fontWeight:600,lineHeight:1.4}}>{toast.msg}</span>
        </div>
      )}

      {/* ─── TAB SWITCHER HERO ─── */}
      <div style={{
        margin:'-16px -16px 0',
        background:'linear-gradient(135deg,#7c2d12 0%,#ea580c 60%,#f97316 100%)',
        padding:'16px 16px 0',
      }}>
        <div style={{color:'rgba(255,255,255,.65)',fontSize:11,fontWeight:700,
          letterSpacing:1,textTransform:'uppercase',marginBottom:14}}>
          {t('employeePanel.bills.billCollection')}
        </div>

        {/* Two big tabs */}
        <div style={{display:'grid',gridTemplateColumns:'1fr 1fr',gap:10,marginBottom:16}}>
          {/* Pending tab */}
          <div onClick={()=>{setTab('pending');setSearch('')}}
            style={{
              background: tab==='pending' ? '#fff' : 'rgba(255,255,255,.12)',
              borderRadius:'16px 16px 0 0', padding:'14px 12px',
              cursor:'pointer', transition:'all .2s',
              border: tab==='pending' ? 'none' : '1px solid rgba(255,255,255,.2)',
              borderBottom: tab==='pending' ? 'none' : '1px solid rgba(255,255,255,.2)',
            }}>
            <div style={{display:'flex',alignItems:'center',gap:8,marginBottom:6}}>
              <div style={{
                width:32,height:32,borderRadius:10,flexShrink:0,
                background: tab==='pending' ? '#fef2f2' : 'rgba(255,255,255,.15)',
                display:'flex',alignItems:'center',justifyContent:'center',
              }}>
                <i className="bi bi-clock-fill" style={{fontSize:16,color: tab==='pending' ? '#dc2626':'rgba(255,255,255,.8)'}} />
              </div>
              <div>
                <div style={{fontSize:11,fontWeight:700,color: tab==='pending' ? '#64748b':'rgba(255,255,255,.7)',textTransform:'uppercase',letterSpacing:.5}}>
                  {t('employeePanel.bills.pending')}
                </div>
                <div style={{fontSize:22,fontWeight:900,lineHeight:1,
                  color: tab==='pending'
                    ? (pendingBills.length===0 ? '#94a3b8' : '#dc2626')
                    : '#fff'}}>
                  {pendingBills.length}
                </div>
              </div>
            </div>
            <div style={{fontSize:13,fontWeight:800,
              color: tab==='pending'
                ? (pendingBills.length===0 ? '#94a3b8' : '#1e293b')
                : '#fff'}}>
              {pendingBills.length===0 ? t('employeePanel.bills.nothingDue') : fmt(totalDue)}
            </div>
            <div style={{fontSize:10,color: tab==='pending' ? '#94a3b8':'rgba(255,255,255,.6)'}}>
              {t('employeePanel.bills.outstanding')}
            </div>
          </div>

          {/* Collected tab */}
          <div onClick={()=>{setTab('collected');setSearch('')}}
            style={{
              background: tab==='collected' ? '#fff' : 'rgba(255,255,255,.12)',
              borderRadius:'16px 16px 0 0', padding:'14px 12px',
              cursor:'pointer', transition:'all .2s',
              border: tab==='collected' ? 'none' : '1px solid rgba(255,255,255,.2)',
              borderBottom: tab==='collected' ? 'none' : '1px solid rgba(255,255,255,.2)',
            }}>
            <div style={{display:'flex',alignItems:'center',gap:8,marginBottom:6}}>
              <div style={{
                width:32,height:32,borderRadius:10,flexShrink:0,
                background: tab==='collected' ? '#f0fdf4' : 'rgba(255,255,255,.15)',
                display:'flex',alignItems:'center',justifyContent:'center',
              }}>
                <i className="bi bi-check-circle-fill" style={{fontSize:16,color: tab==='collected' ? '#16a34a':'rgba(255,255,255,.8)'}} />
              </div>
              <div>
                <div style={{fontSize:11,fontWeight:700,color: tab==='collected' ? '#64748b':'rgba(255,255,255,.7)',textTransform:'uppercase',letterSpacing:.5}}>
                  {t('employeePanel.bills.collected')}
                </div>
                <div style={{fontSize:22,fontWeight:900,color: tab==='collected' ? '#16a34a':'#fff',lineHeight:1}}>
                  {collectedBills.length}
                </div>
              </div>
            </div>
            <div style={{fontSize:13,fontWeight:800,color: tab==='collected' ? '#1e293b':'#fff'}}>
              {fmt(totalCollected)}
            </div>
            <div style={{fontSize:10,color: tab==='collected' ? '#94a3b8':'rgba(255,255,255,.6)'}}>
              {t('employeePanel.bills.fullyPaid')}
            </div>
          </div>
        </div>
      </div>

      {/* ─── SEARCH + SORT ─── */}
      <div style={{
        background:'#fff', margin:'0 -16px', padding:'12px 16px 10px',
        borderBottom:'1px solid #f1f5f9',
        position:'sticky', top:72, zIndex:50,
        boxShadow:'0 2px 8px rgba(0,0,0,.06)',
      }}>
        <div style={{
          display:'flex', alignItems:'center', gap:10,
          background:'#f8fafc', border:'1.5px solid #e2e8f0', borderRadius:12,
          padding:'9px 14px', marginBottom: tab==='pending' ? 10 : 0,
        }}>
          <i className="bi bi-search" style={{color:'#94a3b8',fontSize:15,flexShrink:0}} />
          <input
            type="text"
            placeholder={tab==='pending' ? t('employeePanel.bills.searchPending') : t('employeePanel.bills.searchCollected')}
            value={search} onChange={e=>setSearch(e.target.value)}
            style={{flex:1,border:'none',background:'transparent',fontSize:14,outline:'none',color:'#1e293b'}}
          />
          {search && (
            <button onClick={()=>setSearch('')}
              style={{border:'none',background:'none',color:'#94a3b8',cursor:'pointer',fontSize:16,padding:0}}>×</button>
          )}
        </div>
        {tab==='pending' && (
          <div style={{display:'flex',justifyContent:'space-between',alignItems:'center'}}>
            <span style={{fontSize:12,color:'#64748b',fontWeight:600}}>
              {t('employeePanel.bills.ofBills', { shown: filteredPending.length, total: pendingBills.length })}
            </span>
            <select value={sort} onChange={e=>setSort(e.target.value)} style={{
              border:'1.5px solid #e2e8f0',borderRadius:10,background:'#f8fafc',
              padding:'5px 10px',fontSize:12,fontWeight:600,color:'#475569',outline:'none',
            }}>
              <option value="due">{t('employeePanel.bills.sortHighestDue')}</option>
              <option value="name">{t('employeePanel.bills.sortNameAZ')}</option>
              <option value="month">{t('employeePanel.bills.sortMonth')}</option>
            </select>
          </div>
        )}
        {tab==='collected' && (
          <div style={{fontSize:12,color:'#64748b',fontWeight:600,marginTop:2}}>
            {t('employeePanel.bills.billsTotalCollected', { count: filteredCollected.length })} <strong style={{color:'#16a34a'}}>{fmt(totalCollected)}</strong>
          </div>
        )}
      </div>

      {/* ─── LOADING ─── */}
      {isLoading && (
        <div style={{textAlign:'center',padding:'80px 0'}}>
          <div className="spinner-border text-primary" style={{width:36,height:36}} />
          <div style={{marginTop:12,color:'#64748b',fontSize:14}}>{t('employeePanel.bills.loadingBills')}</div>
        </div>
      )}

      {/* ══════════ PENDING TAB ══════════ */}
      {!isLoading && tab==='pending' && (
        <>
          {filteredPending.length === 0 && (
            <div style={{marginTop:8}}>
              {/* Case 1 — admin hasn't generated any bills yet */}
              {bills.length === 0 && (
                <div style={{background:'#fff',borderRadius:20,padding:'44px 24px',textAlign:'center',
                  boxShadow:'0 2px 16px rgba(0,0,0,.06)'}}>
                  <div style={{
                    width:72,height:72,borderRadius:'50%',margin:'0 auto 16px',
                    background:'#f1f5f9',display:'flex',alignItems:'center',justifyContent:'center',
                  }}>
                    <i className="bi bi-file-earmark-x" style={{fontSize:34,color:'#94a3b8'}} />
                  </div>
                  <div style={{fontWeight:800,fontSize:17,color:'#2a1205',marginBottom:6}}>
                    {t('employeePanel.bills.noBillsGenerated')}
                  </div>
                  <div style={{color:'#64748b',fontSize:13,lineHeight:1.6}}>
                    {t('employeePanel.bills.noBillsGeneratedDesc1')}
                    <br/>{t('employeePanel.bills.noBillsGeneratedDesc2')}
                  </div>
                </div>
              )}

              {/* Case 2 — bills exist but all are paid */}
              {bills.length > 0 && pendingBills.length === 0 && !search && (
                <div style={{background:'#fff',borderRadius:20,padding:'44px 24px',textAlign:'center',
                  boxShadow:'0 2px 16px rgba(0,0,0,.06)'}}>
                  <div style={{
                    width:72,height:72,borderRadius:'50%',margin:'0 auto 16px',
                    background:'linear-gradient(135deg,#f0fdf4,#dcfce7)',
                    display:'flex',alignItems:'center',justifyContent:'center',
                    boxShadow:'0 4px 16px rgba(22,163,74,.2)',
                  }}>
                    <i className="bi bi-check-circle-fill" style={{fontSize:36,color:'#16a34a'}} />
                  </div>
                  <div style={{fontWeight:800,fontSize:17,color:'#2a1205',marginBottom:6}}>
                    {t('employeePanel.bills.allBillsCollected')}
                  </div>
                  <div style={{color:'#64748b',fontSize:13,lineHeight:1.6,marginBottom:16}}>
                    {t('employeePanel.bills.everyCustomerPaid')}
                    <br/>{t('employeePanel.bills.youHaveCollected')} <strong style={{color:'#16a34a'}}>{fmt(totalCollected)}</strong> {t('employeePanel.bills.inTotal')}
                  </div>
                  <button
                    onClick={()=>setTab('collected')}
                    style={{
                      background:'linear-gradient(135deg,#16a34a,#22c55e)',
                      border:'none',borderRadius:12,color:'#fff',
                      fontWeight:700,fontSize:14,padding:'11px 24px',cursor:'pointer',
                      display:'inline-flex',alignItems:'center',gap:8,
                      boxShadow:'0 4px 14px rgba(22,163,74,.35)',
                    }}>
                    <i className="bi bi-arrow-right" />
                    {t('employeePanel.bills.viewCollectedBills')}
                  </button>
                </div>
              )}

              {/* Case 3 — search returned nothing */}
              {search && (
                <div style={{background:'#fff',borderRadius:20,padding:'44px 24px',textAlign:'center',
                  boxShadow:'0 2px 16px rgba(0,0,0,.06)'}}>
                  <i className="bi bi-search" style={{fontSize:40,color:'#94a3b8',display:'block',marginBottom:10}} />
                  <div style={{fontWeight:700,fontSize:16,color:'#1e293b'}}>{t('employeePanel.bills.noResults')}</div>
                  <div style={{color:'#64748b',fontSize:13,marginTop:4}}>
                    {t('employeePanel.bills.noPendingMatch')} "<strong>{search}</strong>"
                  </div>
                </div>
              )}
            </div>
          )}

          {filteredPending.map(bill => {
            const name  = bill.customer?.user?.name ?? '—'
            const phone = bill.customer?.user?.phone ?? null
            const total   = parseFloat(bill.grand_total||0)
            const paid    = parseFloat(bill.paid_amount||0)
            const due     = parseFloat(bill.outstanding_balance||0)
            const p       = pct(paid, total)
            const st      = getStatusMeta(bill.status)
            const pending = pendingPaymentFor(bill)

            return (
              <div key={bill.id} style={{
                background:'#fff',borderRadius:18,marginBottom:10,
                boxShadow:'0 2px 12px rgba(0,0,0,.07)',overflow:'hidden',
              }}>
                <div style={{padding:'12px 14px 10px',borderBottom:'1px dashed #f1f5f9',
                  display:'flex',alignItems:'center',gap:12}}>
                  <div style={{
                    width:42,height:42,borderRadius:12,flexShrink:0,
                    background:'linear-gradient(135deg,#9a3412,#f97316)',
                    display:'flex',alignItems:'center',justifyContent:'center',
                    color:'#fff',fontWeight:800,fontSize:17,
                  }}>{name.charAt(0).toUpperCase()}</div>
                  <div style={{flex:1,minWidth:0}}>
                    <div style={{fontWeight:800,fontSize:14,color:'#2a1205',
                      whiteSpace:'nowrap',overflow:'hidden',textOverflow:'ellipsis'}}>{name}</div>
                    <div style={{fontSize:11,color:'#94a3b8',marginTop:2}}>
                      {phone && <span><i className="bi bi-telephone" style={{marginRight:3}}/>{phone} · </span>}
                      <i className="bi bi-calendar3" style={{marginRight:3}}/>{bill.billing_month}
                      <span style={{color:'#cbd5e1'}}> · </span>#{bill.id}
                    </div>
                  </div>
                  <span style={{
                    flexShrink:0,background:st.bg,color:st.clr,
                    border:`1px solid ${st.brdr}`,borderRadius:20,
                    padding:'3px 9px',fontSize:10,fontWeight:700,
                  }}>{st.short}</span>
                </div>

                <div style={{padding:'10px 14px 12px'}}>
                  <div style={{display:'grid',gridTemplateColumns:'1fr 1fr 1fr',gap:6,marginBottom:10}}>
                    {[
                      {l:t('employeePanel.bills.total'),v:total,clr:'#1e293b',bg:'#f8fafc',br:'#e2e8f0'},
                      {l:t('employeePanel.bills.paid'), v:paid, clr:'#16a34a',bg:'#f0fdf4',br:'#bbf7d0'},
                      {l:t('employeePanel.bills.due'),  v:due,  clr:'#dc2626',bg:'#fef2f2',br:'#fecaca'},
                    ].map(({l,v,clr,bg,br})=>(
                      <div key={l} style={{background:bg,border:`1px solid ${br}`,borderRadius:10,padding:'7px 4px',textAlign:'center'}}>
                        <div style={{fontSize:9,color:'#94a3b8',fontWeight:700,letterSpacing:.5,textTransform:'uppercase',marginBottom:2}}>{l}</div>
                        <div style={{fontSize:13,fontWeight:900,color:clr}}>₹{v.toFixed(0)}</div>
                      </div>
                    ))}
                  </div>
                  <button onClick={()=>handleViewInvoice(bill.id)} disabled={invoiceLoadingId===bill.id}
                    style={{
                      width:'100%',background:'#fff7ed',border:'1px solid #fed7aa',borderRadius:10,
                      color:'#9a3412',fontWeight:700,fontSize:12,padding:'7px 0',marginBottom:10,
                      display:'flex',alignItems:'center',justifyContent:'center',gap:6,cursor:'pointer',
                    }}>
                    {invoiceLoadingId===bill.id
                      ? <span className="spinner-border spinner-border-sm"/>
                      : <><i className="bi bi-receipt"/>{t('employeePanel.bills.viewInvoice')}</>}
                  </button>
                  <div style={{display:'flex',alignItems:'center',gap:10}}>
                    <div style={{flex:1}}>
                      <div style={{height:5,background:'#f1f5f9',borderRadius:99,overflow:'hidden'}}>
                        <div style={{height:'100%',borderRadius:99,width:`${p}%`,
                          background:p>=100?'#16a34a':'linear-gradient(90deg,#ea580c,#fb923c)'}} />
                      </div>
                      <div style={{fontSize:9,color:'#94a3b8',marginTop:2}}>
                        {t('employeePanel.bills.percentPaid', { n: p.toFixed(0) })}
                        {bill.due_date && <span style={{color:due>0?'#dc2626':'#16a34a',marginLeft:6}}>
                          · {t('employeePanel.bills.dueOn', { date: new Date(bill.due_date).toLocaleDateString('en-IN',{day:'numeric',month:'short'}) })}
                        </span>}
                      </div>
                    </div>
                    {pending ? (
                      <span style={{
                        flexShrink:0,background:'#fffbeb',color:'#d97706',
                        border:'1px solid #fde68a',borderRadius:12,fontWeight:800,fontSize:12,
                        padding:'9px 14px',minHeight:40,
                        display:'flex',alignItems:'center',gap:5,
                      }}>
                        <i className="bi bi-hourglass-split" style={{fontSize:13}} />
                        {t('employeePanel.bills.awaitingApproval')}
                      </span>
                    ) : (
                      <button onClick={()=>openModal(bill)} style={{
                        flexShrink:0,
                        background:'linear-gradient(135deg,#16a34a,#22c55e)',
                        border:'none',borderRadius:12,color:'#fff',fontWeight:800,fontSize:13,
                        padding:'9px 16px',cursor:'pointer',minHeight:40,
                        display:'flex',alignItems:'center',gap:5,
                        boxShadow:'0 3px 10px rgba(22,163,74,.35)',
                        WebkitTapHighlightColor:'transparent',
                      }}>
                        <i className="bi bi-cash-coin" style={{fontSize:14}} />
                        {t('employeePanel.bills.collect')}
                      </button>
                    )}
                  </div>
                </div>
              </div>
            )
          })}
        </>
      )}

      {/* ══════════ COLLECTED TAB ══════════ */}
      {!isLoading && tab==='collected' && (
        <>
          {/* Summary banner */}
          {collectedBills.length > 0 && (
            <div style={{
              background:'linear-gradient(135deg,#f0fdf4,#dcfce7)',
              border:'1.5px solid #bbf7d0', borderRadius:16,
              padding:'14px 16px', marginBottom:12, marginTop:8,
              display:'flex', justifyContent:'space-between', alignItems:'center',
            }}>
              <div>
                <div style={{fontSize:11,color:'#15803d',fontWeight:700,textTransform:'uppercase',letterSpacing:.5}}>
                  {t('employeePanel.bills.totalCollected')}
                </div>
                <div style={{fontSize:28,fontWeight:900,color:'#15803d',letterSpacing:-1}}>
                  {fmt(totalCollected)}
                </div>
                <div style={{fontSize:12,color:'#16a34a'}}>
                  {t('employeePanel.bills.fromFullyPaidBills', { count: collectedBills.length })}
                </div>
              </div>
              <div style={{
                width:56,height:56,borderRadius:'50%',
                background:'linear-gradient(135deg,#16a34a,#22c55e)',
                display:'flex',alignItems:'center',justifyContent:'center',
                boxShadow:'0 4px 16px rgba(22,163,74,.3)',
              }}>
                <i className="bi bi-check-circle-fill" style={{fontSize:28,color:'#fff'}} />
              </div>
            </div>
          )}

          {filteredCollected.length === 0 && (
            <div style={{background:'#fff',borderRadius:20,padding:'44px 24px',textAlign:'center',marginTop:8,
              boxShadow:'0 2px 16px rgba(0,0,0,.06)'}}>
              <div style={{
                width:72,height:72,borderRadius:'50%',margin:'0 auto 16px',
                background:'#f8fafc',display:'flex',alignItems:'center',justifyContent:'center',
              }}>
                <i className="bi bi-receipt" style={{fontSize:34,color:'#94a3b8'}} />
              </div>
              <div style={{fontWeight:800,fontSize:17,color:'#2a1205',marginBottom:6}}>
                {search ? t('employeePanel.bills.noMatch') : t('employeePanel.bills.noCollectedYet')}
              </div>
              <div style={{color:'#64748b',fontSize:13,lineHeight:1.6}}>
                {search
                  ? t('employeePanel.bills.noPaidMatch', { search })
                  : t('employeePanel.bills.collectedWillAppear')}
              </div>
              {!search && (
                <button
                  onClick={()=>setTab('pending')}
                  style={{
                    marginTop:16,background:'#fff7ed',border:'1.5px solid #fed7aa',
                    borderRadius:12,color:'#9a3412',fontWeight:700,fontSize:13,
                    padding:'10px 20px',cursor:'pointer',
                    display:'inline-flex',alignItems:'center',gap:6,
                  }}>
                  <i className="bi bi-arrow-left" />
                  {t('employeePanel.bills.viewPendingBills')}
                </button>
              )}
            </div>
          )}

          {filteredCollected.map(bill => {
            const name     = bill.customer?.user?.name ?? '—'
            const phone    = bill.customer?.user?.phone ?? null
            const total    = parseFloat(bill.grand_total||0)
            const payments = bill.payments?.filter(p => p.status === 'success') ?? []

            return (
              <div key={bill.id} style={{
                background:'#fff', borderRadius:18, marginBottom:12,
                boxShadow:'0 2px 12px rgba(0,0,0,.07)', overflow:'hidden',
                border:'1.5px solid #bbf7d0',
              }}>
                {/* Bill header */}
                <div style={{
                  padding:'12px 14px 10px',
                  background:'linear-gradient(90deg,#f0fdf4,#fff)',
                  borderBottom:'1px solid #e8f5e9',
                  display:'flex', alignItems:'center', gap:12,
                }}>
                  {/* Avatar with checkmark */}
                  <div style={{position:'relative',flexShrink:0}}>
                    <div style={{
                      width:44,height:44,borderRadius:12,
                      background:'linear-gradient(135deg,#16a34a,#22c55e)',
                      display:'flex',alignItems:'center',justifyContent:'center',
                      color:'#fff',fontWeight:800,fontSize:17,
                    }}>{name.charAt(0).toUpperCase()}</div>
                    <div style={{
                      position:'absolute',bottom:-2,right:-2,
                      width:16,height:16,borderRadius:'50%',
                      background:'#fff',display:'flex',alignItems:'center',justifyContent:'center',
                    }}>
                      <i className="bi bi-check-circle-fill" style={{fontSize:14,color:'#16a34a'}} />
                    </div>
                  </div>

                  <div style={{flex:1,minWidth:0}}>
                    <div style={{fontWeight:800,fontSize:14,color:'#2a1205',
                      whiteSpace:'nowrap',overflow:'hidden',textOverflow:'ellipsis'}}>{name}</div>
                    <div style={{fontSize:11,color:'#64748b',marginTop:2}}>
                      {phone && <span><i className="bi bi-telephone" style={{marginRight:3}}/>{phone} · </span>}
                      <i className="bi bi-calendar3" style={{marginRight:3}}/>{bill.billing_month}
                      <span style={{color:'#cbd5e1'}}> · </span>#{bill.id}
                    </div>
                  </div>

                  <div style={{textAlign:'right',flexShrink:0}}>
                    <div style={{
                      background:'#f0fdf4',color:'#16a34a',
                      border:'1px solid #bbf7d0',borderRadius:20,
                      padding:'3px 10px',fontSize:11,fontWeight:700,marginBottom:3,
                    }}>✓ {t('employeePanel.bills.paid')}</div>
                    <div style={{fontSize:13,fontWeight:900,color:'#2a1205'}}>{fmt(total)}</div>
                  </div>
                </div>

                {/* Payment receipts */}
                <div style={{padding:'10px 14px 12px'}}>
                  <button onClick={()=>handleViewInvoice(bill.id)} disabled={invoiceLoadingId===bill.id}
                    style={{
                      width:'100%',background:'#fff7ed',border:'1px solid #fed7aa',borderRadius:10,
                      color:'#9a3412',fontWeight:700,fontSize:12,padding:'7px 0',marginBottom:10,
                      display:'flex',alignItems:'center',justifyContent:'center',gap:6,cursor:'pointer',
                    }}>
                    {invoiceLoadingId===bill.id
                      ? <span className="spinner-border spinner-border-sm"/>
                      : <><i className="bi bi-receipt"/>{t('employeePanel.bills.viewInvoice')}</>}
                  </button>

                  <div style={{fontSize:11,color:'#64748b',fontWeight:700,
                    textTransform:'uppercase',letterSpacing:.5,marginBottom:8}}>
                    {t('employeePanel.bills.paymentRecords')}
                  </div>

                  {payments.length === 0 && (
                    <div style={{fontSize:12,color:'#94a3b8',fontStyle:'italic'}}>{t('employeePanel.bills.noPaymentRecords')}</div>
                  )}

                  {payments.map((p, i) => {
                    const icon = METHOD_ICON[p.payment_method] ?? 'bi-credit-card'
                    const isOnline = ['online','upi','bank_transfer'].includes(p.payment_method)
                    return (
                      <div key={p.id ?? i} style={{
                        background: i%2===0 ? '#f8fafc' : '#fff',
                        border:'1px solid #e2e8f0', borderRadius:12,
                        padding:'10px 12px', marginBottom:6,
                        display:'flex', alignItems:'center', gap:10,
                      }}>
                        {/* Method icon */}
                        <div style={{
                          width:36,height:36,borderRadius:10,flexShrink:0,
                          background: isOnline ? '#fff7ed' : '#f0fdf4',
                          display:'flex',alignItems:'center',justifyContent:'center',
                        }}>
                          <i className={`bi ${icon}`} style={{
                            fontSize:18, color: isOnline ? '#ea580c':'#16a34a',
                          }} />
                        </div>

                        <div style={{flex:1,minWidth:0}}>
                          <div style={{display:'flex',justifyContent:'space-between',alignItems:'flex-start'}}>
                            <div>
                              <div style={{fontSize:13,fontWeight:800,color:'#2a1205',textTransform:'capitalize'}}>
                                {p.payment_method?.replace('_',' ') ?? t('employeePanel.bills.cash')}
                              </div>
                              <div style={{fontSize:11,color:'#64748b',marginTop:1}}>
                                {fmtDate(p.payment_date)}
                              </div>
                            </div>
                            <div style={{fontSize:16,fontWeight:900,color:'#16a34a',flexShrink:0}}>
                              {fmt(p.amount)}
                            </div>
                          </div>

                          {p.notes && (
                            <div style={{fontSize:11,color:'#64748b',marginTop:4,
                              background:'#f8fafc',borderRadius:6,padding:'4px 8px'}}>
                              📝 {p.notes}
                            </div>
                          )}

                          {/* Photo thumbnail */}
                          {p.payment_photo && (
                            <div style={{marginTop:6}}>
                              <a
                                href={`${import.meta.env.VITE_STORAGE_URL || 'http://localhost:8000/storage'}/${p.payment_photo}`}
                                target="_blank" rel="noreferrer"
                                style={{
                                  display:'inline-flex',alignItems:'center',gap:5,
                                  fontSize:11,color:'#ea580c',fontWeight:600,
                                  background:'#fff7ed',borderRadius:6,padding:'4px 8px',
                                  textDecoration:'none',
                                }}
                              >
                                <i className="bi bi-image" />
                                {t('employeePanel.bills.viewScreenshot')}
                              </a>
                            </div>
                          )}
                        </div>
                      </div>
                    )
                  })}

                  {/* Bill total footer */}
                  <div style={{
                    display:'flex',justifyContent:'space-between',alignItems:'center',
                    borderTop:'1px dashed #e2e8f0',paddingTop:8,marginTop:4,
                  }}>
                    <span style={{fontSize:12,color:'#64748b',fontWeight:600}}>
                      {t('employeePanel.bills.billTotalPayments', { count: payments.length })}
                    </span>
                    <span style={{fontSize:15,fontWeight:900,color:'#16a34a'}}>{fmt(total)}</span>
                  </div>
                </div>
              </div>
            )
          })}
        </>
      )}

      {/* ═══════════════ PAYMENT MODAL ═══════════════ */}
      {selected && (
        <>
          <div onClick={closeModal} style={{
            position:'fixed',inset:0,zIndex:1000,
            background:'rgba(15,23,42,.65)',backdropFilter:'blur(5px)',WebkitBackdropFilter:'blur(5px)',
          }} />
          <div style={{
            position:'fixed',bottom:0,left:0,right:0,zIndex:1001,
            background:'#fff',borderRadius:'24px 24px 0 0',
            maxHeight:'92dvh',overflowY:'auto',overscrollBehavior:'contain',
            boxShadow:'0 -12px 48px rgba(0,0,0,.25)',
            paddingBottom:'env(safe-area-inset-bottom,16px)',
          }}>
            <div style={{textAlign:'center',paddingTop:10,paddingBottom:4}}>
              <div style={{display:'inline-block',width:40,height:4,background:'#cbd5e1',borderRadius:99}} />
            </div>
            <div style={{
              padding:'8px 20px 14px',borderBottom:'1px solid #f1f5f9',
              display:'flex',justifyContent:'space-between',alignItems:'center',
            }}>
              <div>
                <div style={{fontWeight:800,fontSize:17,color:'#2a1205'}}>
                  {t('employeePanel.bills.collectPayment')}
                </div>
                <div style={{fontSize:12,color:'#64748b',marginTop:2}}>
                  {selected.customer?.user?.name} · {selected.billing_month}
                </div>
              </div>
              <button onClick={closeModal} style={{
                width:36,height:36,borderRadius:'50%',background:'#f1f5f9',
                border:'none',color:'#64748b',fontSize:18,cursor:'pointer',
                display:'flex',alignItems:'center',justifyContent:'center',
              }}>×</button>
            </div>

            <div style={{padding:'16px 20px 24px'}}>
              {/* Bill strip */}
              <div style={{
                display:'flex',justifyContent:'space-between',alignItems:'center',
                background:'#f8fafc',border:'1px solid #e2e8f0',
                borderRadius:14,padding:'12px 16px',marginBottom:20,
              }}>
                <div>
                  <div style={{fontSize:11,color:'#94a3b8',fontWeight:600}}>{t('employeePanel.bills.outstandingCaps')}</div>
                  <div style={{fontSize:28,fontWeight:900,color:'#dc2626',letterSpacing:-1}}>
                    {fmt(selected.outstanding_balance)}
                  </div>
                </div>
                <div style={{textAlign:'right',fontSize:12,color:'#64748b',lineHeight:1.8}}>
                  <div>{t('employeePanel.bills.billHash', { id: selected.id })}</div>
                  <div>{t('employeePanel.bills.totalColon', { amount: fmt(selected.grand_total) })}</div>
                  <div style={{color:'#16a34a'}}>{t('employeePanel.bills.paidColon', { amount: fmt(selected.paid_amount) })}</div>
                </div>
              </div>

              {err && (
                <div style={{
                  background:'#fef2f2',border:'1px solid #fecaca',
                  borderRadius:12,padding:'11px 14px',color:'#dc2626',
                  fontSize:13,fontWeight:500,marginBottom:18,
                  display:'flex',gap:8,alignItems:'flex-start',
                }}>
                  <i className="bi bi-exclamation-triangle-fill" style={{marginTop:1,flexShrink:0}} />
                  {err}
                </div>
              )}

              {/* ── FORM ── */}
              <form onSubmit={handleSubmitRequest}>
                <label style={LBL}>{t('employeePanel.bills.amountRupees')}</label>
                <input
                  type="number" inputMode="decimal" min="0.01" step="0.01" required
                  value={amount} onChange={e=>setAmount(e.target.value)}
                  style={{width:'100%',boxSizing:'border-box',padding:'14px 16px',
                    border:'2px solid #e2e8f0',borderRadius:14,fontSize:24,fontWeight:900,
                    textAlign:'center',outline:'none',marginBottom:6}}
                  onFocus={e=>e.target.style.borderColor='#f97316'}
                  onBlur={e =>e.target.style.borderColor='#e2e8f0'}
                />
                <div style={{fontSize:11,color:'#94a3b8',textAlign:'center',marginBottom:20}}>
                  {t('employeePanel.bills.extraAmountNote')}
                </div>

                <div style={{
                  background:'#f0fdf4', border:'1px solid #bbf7d0', borderRadius:14,
                  padding:'12px 14px', marginBottom:20,
                  display:'flex', alignItems:'center', gap:10,
                }}>
                  <i className="bi bi-cash-stack" style={{fontSize:22,color:'#16a34a'}} />
                  <div>
                    <div style={{fontSize:11,color:'#16a34a',fontWeight:700,textTransform:'uppercase',letterSpacing:.5}}>{t('employeePanel.bills.cashPayment')}</div>
                    <div style={{fontSize:12,color:'#475569'}}>{t('employeePanel.bills.collectCashDesc')}</div>
                  </div>
                </div>

                <label style={LBL}>{t('employeePanel.bills.remarksOptional')}</label>
                <input
                  type="text" value={notes} onChange={e=>setNotes(e.target.value)}
                  placeholder={t('employeePanel.bills.anyNotes')}
                  style={{width:'100%',boxSizing:'border-box',padding:'12px 16px',
                    border:'2px solid #e2e8f0',borderRadius:14,fontSize:14,outline:'none',marginBottom:18}}
                  onFocus={e=>e.target.style.borderColor='#f97316'}
                  onBlur={e =>e.target.style.borderColor='#e2e8f0'}
                />

                {/* Approval note */}
                <div style={{
                  background:'#fff7ed', border:'1px solid #fed7aa',
                  borderRadius:12,padding:'10px 14px',marginBottom:22,
                  display:'flex',alignItems:'center',gap:10,
                }}>
                  <i className="bi bi-shield-check" style={{fontSize:18,color:'#ea580c'}} />
                  <div style={{fontSize:12,color:'#475569'}}>{t('employeePanel.bills.approvalNote')}</div>
                </div>

                <Btn type="submit" loading={collectMut.isPending} loadLabel={t('employeePanel.bills.processing')}
                  icon="bi-send-check-fill"
                  label={t('employeePanel.bills.submitRequest')}
                  grad="linear-gradient(135deg,#16a34a,#22c55e)" shadow="rgba(22,163,74,.4)" />
              </form>
            </div>
          </div>
        </>
      )}
    </div>
  )
}

const LBL = {display:'block',marginBottom:8,fontSize:13,fontWeight:700,color:'#374151'}

function Btn({type,onClick,disabled,loading,loadLabel,icon,label,grad,textClr='#fff',shadow}) {
  return (
    <button type={type||'button'} onClick={onClick} disabled={disabled||loading} style={{
      width:'100%',minHeight:56,border:'none',borderRadius:16,
      background:grad,color:textClr,fontSize:16,fontWeight:800,
      cursor:disabled?'default':'pointer',
      display:'flex',alignItems:'center',justifyContent:'center',gap:8,
      boxShadow:shadow&&shadow!=='none'?`0 6px 20px ${shadow}`:'none',
      transition:'all .2s',WebkitTapHighlightColor:'transparent',
    }}>
      {loading
        ? <><span className="spinner-border spinner-border-sm"/>{loadLabel}</>
        : <><i className={`bi ${icon}`}/>{label}</>}
    </button>
  )
}
