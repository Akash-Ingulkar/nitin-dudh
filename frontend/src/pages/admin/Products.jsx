import { useState } from 'react'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { useTranslation } from 'react-i18next'
import { productApi } from '../../services/api'
import { toast } from 'react-toastify'

const STORAGE_URL = import.meta.env.VITE_STORAGE_URL || 'http://localhost:8000/storage'
const CATEGORIES = ['Milk', 'Curd', 'Paneer', 'Butter', 'Ghee', 'Drinks', 'Sweets', 'Other']
const accent = '#ea580c'

const isLink = (s) => /^https?:\/\//i.test(s ?? '')
// `image` is either an uploaded file path or an external photo link
export const productImageUrl = (p) => (!p?.image ? null : isLink(p.image) ? p.image : `${STORAGE_URL}/${p.image}`)
const rupees = (v) => `₹${Number(v).toLocaleString('en-IN', { maximumFractionDigits: 2 })}`

/* ── Product Form Modal ─────────────────────────────────────── */
function ProductFormModal({ product, onClose, onSaved }) {
  const isEdit = !!product
  const [form, setForm] = useState({
    name:         product?.name        ?? '',
    category:     product?.category    ?? 'Milk',
    description:  product?.description ?? '',
    price:        product?.price       ?? '',
    mrp:          product?.mrp         ?? '',
    unit:         product?.unit        ?? '',
    sort_order:   product?.sort_order  ?? 0,
    is_available: product?.is_available ?? true,
  })
  const [imageFile, setImageFile]     = useState(null)
  const [imageUrl, setImageUrl]       = useState(isLink(product?.image) ? product.image : '')
  const [removeImage, setRemoveImage] = useState(false)
  const [preview, setPreview]         = useState(productImageUrl(product))
  const [loading, setLoading]         = useState(false)
  const [errors, setErrors]           = useState({})

  const set = (k, v) => { setForm(p => ({ ...p, [k]: v })); setErrors(p => ({ ...p, [k]: '' })) }

  const pickImage = (file) => {
    if (!file) return
    setImageFile(file)
    setImageUrl('')
    setRemoveImage(false)
    setPreview(URL.createObjectURL(file))
  }

  const changeImageUrl = (url) => {
    setImageUrl(url)
    setErrors(p => ({ ...p, image_url: '' }))
    if (isLink(url.trim())) { setImageFile(null); setRemoveImage(false); setPreview(url.trim()) }
  }

  const handleSubmit = async (e) => {
    e.preventDefault()
    const errs = {}
    if (!form.name.trim()) errs.name = 'Product name is required'
    if (form.price === '' || Number(form.price) < 0) errs.price = 'Enter a valid price'
    if (!form.unit.trim()) errs.unit = 'Unit is required (e.g. 1 Litre, 500 g)'
    if (imageUrl.trim() && !isLink(imageUrl.trim())) errs.image_url = 'Photo link must start with http:// or https://'
    if (Object.keys(errs).length) { setErrors(errs); return }

    const fd = new FormData()
    Object.entries(form).forEach(([k, v]) => {
      if (k === 'is_available') fd.append(k, v ? '1' : '0')
      else if (v !== '' && v !== null) fd.append(k, v)
    })
    if (imageFile) fd.append('image', imageFile)
    else if (imageUrl.trim()) fd.append('image_url', imageUrl.trim())
    if (removeImage) fd.append('remove_image', '1')

    setLoading(true)
    try {
      if (isEdit) await productApi.update(product.id, fd)
      else        await productApi.create(fd)
      toast.success(isEdit ? 'Product updated' : 'Product added')
      onSaved()
    } catch (err) {
      if (err.response?.data?.errors) {
        const se = {}
        Object.entries(err.response.data.errors).forEach(([k, v]) => { se[k] = v[0] })
        setErrors(se)
      } else {
        toast.error(err.response?.data?.message || 'Something went wrong')
      }
    } finally { setLoading(false) }
  }

  const field = (key, label, props = {}) => (
    <div className={props.col ?? 'col-12'}>
      <label className="form-label fw-semibold small mb-1">{label}{props.required && <span className="text-danger"> *</span>}</label>
      <input className={`form-control ${errors[key] ? 'is-invalid' : ''}`} value={form[key]}
        onChange={e => set(key, e.target.value)} type={props.type ?? 'text'} step={props.step}
        min={props.min} placeholder={props.placeholder} autoComplete="off" />
      {errors[key] && <div className="invalid-feedback">{errors[key]}</div>}
    </div>
  )

  return (
    <div className="modal show d-block" style={{ background: 'rgba(0,0,0,0.5)', zIndex: 1055 }} tabIndex="-1">
      <div className="modal-dialog modal-dialog-centered modal-dialog-scrollable" style={{ maxWidth: 560 }}>
        <div className="modal-content border-0 shadow-lg" style={{ borderRadius: 14 }}>
          <div className="modal-header border-0 text-white p-4"
            style={{ background: `linear-gradient(135deg, ${accent} 0%, #f97316 100%)`, borderRadius: '14px 14px 0 0' }}>
            <div className="d-flex align-items-center gap-3">
              <div className="rounded-circle bg-white bg-opacity-25 d-flex align-items-center justify-content-center" style={{ width: 44, height: 44 }}>
                <i className={`bi ${isEdit ? 'bi-pencil-square' : 'bi-basket2-fill'} fs-5 text-white`}></i>
              </div>
              <div>
                <h5 className="modal-title mb-0 fw-bold">{isEdit ? 'Edit Product' : 'Add Product'}</h5>
                <small className="opacity-75">{isEdit ? product.name : 'Shown on the website product list'}</small>
              </div>
            </div>
            <button className="btn-close btn-close-white ms-auto" onClick={onClose}></button>
          </div>

          <form onSubmit={handleSubmit}>
            <div className="modal-body p-4">
              <div className="row g-3">
                {field('name', 'Product Name', { required: true, placeholder: 'e.g. Fresh Paneer' })}

                <div className="col-md-6">
                  <label className="form-label fw-semibold small mb-1">Category <span className="text-danger">*</span></label>
                  <input className="form-control" list="product-categories" value={form.category}
                    onChange={e => set('category', e.target.value)} />
                  <datalist id="product-categories">
                    {CATEGORIES.map(c => <option key={c} value={c} />)}
                  </datalist>
                </div>
                {field('unit', 'Unit / Pack Size', { col: 'col-md-6', required: true, placeholder: '1 Litre, 500 g…' })}
                {field('price', 'Selling Price (₹)', { col: 'col-md-6', type: 'number', step: '0.01', min: 0, required: true })}
                {field('mrp', 'MRP (₹) — optional', { col: 'col-md-6', type: 'number', step: '0.01', min: 0, placeholder: 'Shown struck-through' })}

                <div className="col-12">
                  <label className="form-label fw-semibold small mb-1">Description</label>
                  <textarea className="form-control" rows={2} maxLength={500} value={form.description}
                    onChange={e => set('description', e.target.value)} placeholder="Short description for customers" />
                </div>

                {/* Image */}
                <div className="col-12">
                  <label className="form-label fw-semibold small mb-1">Product Photo</label>
                  <div className="d-flex align-items-center gap-3">
                    <div className="rounded-3 border d-flex align-items-center justify-content-center bg-light flex-shrink-0"
                      style={{ width: 84, height: 84, overflow: 'hidden' }}>
                      {preview
                        ? <img src={preview} alt="" style={{ width: '100%', height: '100%', objectFit: 'cover' }}
                            onError={e => { e.currentTarget.style.display = 'none' }}
                            onLoad={e => { e.currentTarget.style.display = '' }} />
                        : <i className="bi bi-image text-muted fs-3"></i>}
                    </div>
                    <div className="d-flex flex-column gap-2 flex-grow-1" style={{ minWidth: 0 }}>
                      <input type="file" accept="image/*" className="form-control form-control-sm"
                        onChange={e => pickImage(e.target.files?.[0])} />
                      <div className="text-muted small text-center">— or paste a photo link —</div>
                      <div className="input-group input-group-sm">
                        <span className="input-group-text bg-light"><i className="bi bi-link-45deg"></i></span>
                        <input type="url" className={`form-control ${errors.image_url ? 'is-invalid' : ''}`}
                          placeholder="https://example.com/paneer.jpg" value={imageUrl}
                          onChange={e => changeImageUrl(e.target.value)} />
                        {errors.image_url && <div className="invalid-feedback">{errors.image_url}</div>}
                      </div>
                      {preview && (
                        <button type="button" className="btn btn-sm btn-outline-danger align-self-start"
                          onClick={() => { setPreview(null); setImageFile(null); setImageUrl(''); setRemoveImage(isEdit && !!product.image) }}>
                          <i className="bi bi-x-circle me-1"></i>Remove photo
                        </button>
                      )}
                      {errors.image && <div className="text-danger small">{errors.image}</div>}
                    </div>
                  </div>
                </div>

                {field('sort_order', 'Display Order', { col: 'col-md-6', type: 'number', min: 0 })}
                <div className="col-md-6 d-flex align-items-end">
                  <div className="form-check form-switch mb-2">
                    <input className="form-check-input" type="checkbox" id="prod-available"
                      checked={form.is_available} onChange={e => set('is_available', e.target.checked)} />
                    <label className="form-check-label fw-semibold small" htmlFor="prod-available">Show on website (in stock)</label>
                  </div>
                </div>
              </div>
            </div>

            <div className="modal-footer bg-light border-top px-4 py-3">
              <button type="button" className="btn btn-outline-secondary px-4" onClick={onClose}>Cancel</button>
              <button type="submit" className="btn px-5 text-white" disabled={loading}
                style={{ background: `linear-gradient(135deg, ${accent}, #f97316)` }}>
                {loading
                  ? <><span className="spinner-border spinner-border-sm me-2"></span>Saving…</>
                  : <><i className={`bi ${isEdit ? 'bi-check2-circle' : 'bi-plus-circle'} me-2`}></i>{isEdit ? 'Update Product' : 'Add Product'}</>}
              </button>
            </div>
          </form>
        </div>
      </div>
    </div>
  )
}

/* ── Delete Confirm ─────────────────────────────────────────── */
function DeleteConfirm({ product, loading, onClose, onConfirm }) {
  return (
    <div className="modal show d-block" style={{ background: 'rgba(0,0,0,0.5)', zIndex: 1055 }} tabIndex="-1">
      <div className="modal-dialog modal-dialog-centered" style={{ maxWidth: 420 }}>
        <div className="modal-content border-0 shadow-lg">
          <div className="modal-body text-center p-4">
            <div className="rounded-circle mx-auto d-flex align-items-center justify-content-center mb-3"
              style={{ width: 64, height: 64, background: '#ffedd5' }}>
              <i className="bi bi-trash3-fill text-danger fs-3"></i>
            </div>
            <h5 className="fw-bold mb-1">Delete “{product?.name}”?</h5>
            <p className="text-muted mb-0">It will be removed from the website product list.</p>
          </div>
          <div className="modal-footer border-0 justify-content-center gap-3 pb-4">
            <button className="btn btn-outline-secondary px-4" onClick={onClose}>Cancel</button>
            <button className="btn btn-danger px-4" onClick={onConfirm} disabled={loading}>
              {loading ? <><span className="spinner-border spinner-border-sm me-2"></span>Deleting…</> : 'Yes, Delete'}
            </button>
          </div>
        </div>
      </div>
    </div>
  )
}

/* ── Main Page ──────────────────────────────────────────────── */
export default function ProductsPage() {
  const { t } = useTranslation()
  const [modal, setModal]       = useState(null)   // null | 'new' | product
  const [deleting, setDeleting] = useState(null)
  const [search, setSearch]     = useState('')
  const queryClient = useQueryClient()

  const { data: products = [], isLoading } = useQuery({
    queryKey: ['admin-products'],
    queryFn: () => productApi.list().then(r => r.data),
  })

  const invalidate = () => {
    queryClient.invalidateQueries({ queryKey: ['admin-products'] })
    queryClient.invalidateQueries({ queryKey: ['public-products'] })
  }

  const deleteMutation = useMutation({
    mutationFn: (id) => productApi.delete(id),
    onSuccess: () => { invalidate(); setDeleting(null); toast.success('Product deleted') },
    onError: (err) => toast.error(err.response?.data?.message || 'Delete failed'),
  })

  const q = search.trim().toLowerCase()
  const shown = q ? products.filter(p => `${p.name} ${p.category}`.toLowerCase().includes(q)) : products
  const available = products.filter(p => p.is_available).length
  const categories = new Set(products.map(p => p.category)).size

  return (
    <>
      {/* ── Header ─────────────────────────────────────── */}
      <div className="d-flex align-items-center justify-content-between mb-4 flex-wrap gap-3">
        <div>
          <h4 className="mb-1 fw-bold">{t('nav.products')}</h4>
          <nav aria-label="breadcrumb">
            <ol className="breadcrumb mb-0">
              <li className="breadcrumb-item"><a href="/admin/dashboard"><i className="bi bi-house-door"></i></a></li>
              <li className="breadcrumb-item active">{t('nav.products')}</li>
            </ol>
          </nav>
        </div>
        <button className="btn text-white px-4"
          style={{ background: `linear-gradient(135deg,${accent},#f97316)`, borderRadius: 10 }}
          onClick={() => setModal('new')}>
          <i className="bi bi-plus-circle-fill me-2"></i>Add Product
        </button>
      </div>

      {/* ── Stat chips ─────────────────────────────────── */}
      <div className="row g-3 mb-4">
        {[
          { label: 'Total Products',  value: products.length, icon: 'bi-basket2-fill',    color: accent },
          { label: 'On Website',      value: available,       icon: 'bi-eye-fill',        color: '#059669' },
          { label: 'Categories',      value: categories,      icon: 'bi-tags-fill',       color: '#9a3412' },
        ].map(s => (
          <div key={s.label} className="col-6 col-md-4">
            <div className="card border-0 shadow-sm h-100">
              <div className="card-body d-flex align-items-center gap-3 py-3">
                <div className="rounded-circle d-flex align-items-center justify-content-center text-white flex-shrink-0"
                  style={{ width: 46, height: 46, background: s.color }}>
                  <i className={`bi ${s.icon} fs-5`}></i>
                </div>
                <div>
                  <div className="fw-bold fs-4 lh-1">{s.value}</div>
                  <div className="text-muted small">{s.label}</div>
                </div>
              </div>
            </div>
          </div>
        ))}
      </div>

      {/* ── List ───────────────────────────────────────── */}
      <div className="card border-0 shadow-sm" style={{ borderRadius: 14 }}>
        <div className="card-body">
          <div className="input-group mb-3" style={{ maxWidth: 340 }}>
            <span className="input-group-text bg-light"><i className="bi bi-search"></i></span>
            <input className="form-control" placeholder="Search products…" value={search} onChange={e => setSearch(e.target.value)} />
          </div>

          {isLoading ? (
            <div className="text-center py-5"><div className="spinner-border" style={{ color: accent }}></div></div>
          ) : shown.length === 0 ? (
            <div className="text-center py-5 text-muted">
              <div style={{ fontSize: 48 }}>🧀</div>
              {products.length === 0 ? 'No products yet — add your first dairy product.' : 'No products match your search.'}
            </div>
          ) : (
            <div className="table-responsive">
              <table className="table align-middle mb-0">
                <thead className="table-light">
                  <tr>
                    <th>Product</th>
                    <th>Category</th>
                    <th>Unit</th>
                    <th className="text-end">Price</th>
                    <th className="text-center">Website</th>
                    <th className="text-end">Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {shown.map(p => (
                    <tr key={p.id}>
                      <td>
                        <div className="d-flex align-items-center gap-2">
                          <div className="rounded-3 bg-light d-flex align-items-center justify-content-center flex-shrink-0"
                            style={{ width: 44, height: 44, overflow: 'hidden' }}>
                            {productImageUrl(p)
                              ? <img src={productImageUrl(p)} alt="" style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
                              : <span style={{ fontSize: 22 }}>🥛</span>}
                          </div>
                          <div style={{ minWidth: 0 }}>
                            <div className="fw-semibold">{p.name}</div>
                            {p.description && <div className="text-muted small text-truncate" style={{ maxWidth: 260 }}>{p.description}</div>}
                          </div>
                        </div>
                      </td>
                      <td><span className="badge bg-light text-dark border">{p.category}</span></td>
                      <td className="small">{p.unit}</td>
                      <td className="text-end">
                        <div className="fw-bold">{rupees(p.price)}</div>
                        {p.mrp && Number(p.mrp) > Number(p.price) && (
                          <div className="text-muted small text-decoration-line-through">{rupees(p.mrp)}</div>
                        )}
                      </td>
                      <td className="text-center">
                        <span className={`badge ${p.is_available ? 'bg-success' : 'bg-secondary'}`}>
                          {p.is_available ? 'Shown' : 'Hidden'}
                        </span>
                      </td>
                      <td className="text-end text-nowrap">
                        <button className="btn btn-sm btn-outline-warning me-2" title="Edit" onClick={() => setModal(p)}>
                          <i className="bi bi-pencil-square"></i>
                        </button>
                        <button className="btn btn-sm btn-outline-danger" title="Delete" onClick={() => setDeleting(p)}>
                          <i className="bi bi-trash3"></i>
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>

      {modal && (
        <ProductFormModal product={modal === 'new' ? null : modal}
          onClose={() => setModal(null)}
          onSaved={() => { setModal(null); invalidate() }} />
      )}
      {deleting && (
        <DeleteConfirm product={deleting} loading={deleteMutation.isPending}
          onClose={() => setDeleting(null)}
          onConfirm={() => deleteMutation.mutate(deleting.id)} />
      )}
    </>
  )
}
