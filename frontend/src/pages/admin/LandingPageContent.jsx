import { useState, useEffect } from 'react'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { toast } from 'react-toastify'
import { landingApi } from '../../services/api'
import { LANDING_DEFAULTS } from '../../data/landingDefaults'
import { mergeContent } from '../../utils/mergeContent'

/* ── Section card ──────────────────────────────────────────── */
function Section({ icon, title, subtitle, color, children }) {
  return (
    <div className="card border-0 shadow-sm mb-4" style={{ borderRadius: 16 }}>
      <div className="card-header bg-white border-bottom py-3">
        <div className="d-flex align-items-center gap-3">
          <div className="rounded-3 d-flex align-items-center justify-content-center text-white flex-shrink-0"
            style={{ width: 44, height: 44, background: color }}>
            <i className={`bi ${icon} fs-5`}></i>
          </div>
          <div>
            <h6 className="mb-0 fw-bold">{title}</h6>
            {subtitle && <small className="text-muted">{subtitle}</small>}
          </div>
        </div>
      </div>
      <div className="card-body p-4">{children}</div>
    </div>
  )
}

/* ── Simple field ─────────────────────────────────────────── */
function Field({ label, value, onChange, textarea, rows = 2, col = 'col-12' }) {
  return (
    <div className={`mb-3 ${col}`}>
      <label className="form-label fw-semibold small mb-1">{label}</label>
      {textarea ? (
        <textarea className="form-control" rows={rows} value={value ?? ''} onChange={e => onChange(e.target.value)} />
      ) : (
        <input className="form-control" value={value ?? ''} onChange={e => onChange(e.target.value)} />
      )}
    </div>
  )
}

/* ── Repeatable array editor ─────────────────────────────────── */
function ArrayEditor({ items, fields, onChange, addLabel = 'Add Item', emptyItem }) {
  const update = (i, key, val) => {
    const next = items.map((it, idx) => idx === i ? { ...it, [key]: val } : it)
    onChange(next)
  }
  const remove = (i) => onChange(items.filter((_, idx) => idx !== i))
  const add = () => onChange([...items, { ...emptyItem }])
  const move = (i, dir) => {
    const j = i + dir
    if (j < 0 || j >= items.length) return
    const next = [...items]
    ;[next[i], next[j]] = [next[j], next[i]]
    onChange(next)
  }

  return (
    <div>
      {items.map((item, i) => (
        <div key={i} className="border rounded-3 p-3 mb-2" style={{ background: '#f8fafc' }}>
          <div className="d-flex justify-content-between align-items-center mb-2">
            <span className="badge bg-secondary">#{i + 1}</span>
            <div className="d-flex gap-1">
              <button type="button" className="btn btn-sm btn-outline-secondary" onClick={() => move(i, -1)} disabled={i === 0}>
                <i className="bi bi-arrow-up"></i>
              </button>
              <button type="button" className="btn btn-sm btn-outline-secondary" onClick={() => move(i, 1)} disabled={i === items.length - 1}>
                <i className="bi bi-arrow-down"></i>
              </button>
              <button type="button" className="btn btn-sm btn-outline-danger" onClick={() => remove(i)}>
                <i className="bi bi-trash"></i>
              </button>
            </div>
          </div>
          <div className="row g-2">
            {fields.map(f => (
              <div className={f.col || 'col-12'} key={f.key}>
                <label className="form-label small fw-semibold mb-1">{f.label}</label>
                {f.type === 'checkbox' ? (
                  <div className="form-check form-switch mt-1">
                    <input className="form-check-input" type="checkbox" role="switch"
                      checked={!!item[f.key]} onChange={e => update(i, f.key, e.target.checked)} />
                  </div>
                ) : f.type === 'textarea' ? (
                  <textarea className="form-control form-control-sm" rows={2}
                    value={item[f.key] ?? ''} onChange={e => update(i, f.key, e.target.value)} />
                ) : (
                  <input className="form-control form-control-sm"
                    value={item[f.key] ?? ''} onChange={e => update(i, f.key, e.target.value)} />
                )}
              </div>
            ))}
          </div>
        </div>
      ))}
      <button type="button" className="btn btn-sm btn-outline-primary" onClick={add}>
        <i className="bi bi-plus-lg me-1"></i>{addLabel}
      </button>
    </div>
  )
}

export default function LandingPageContent() {
  const queryClient = useQueryClient()

  const { data, isLoading } = useQuery({
    queryKey: ['landing-content-admin'],
    queryFn: () => landingApi.get().then(r => r.data),
  })

  const [form, setForm] = useState(null)

  useEffect(() => {
    if (data !== undefined) setForm(mergeContent(LANDING_DEFAULTS, data))
  }, [data])

  const saveMutation = useMutation({
    mutationFn: () => landingApi.update(form),
    onSuccess: () => {
      toast.success('Landing page content saved')
      queryClient.invalidateQueries(['landing-content'])
      queryClient.invalidateQueries(['landing-content-admin'])
    },
    onError: (e) => toast.error(e.response?.data?.message || 'Failed to save'),
  })

  const handleReset = () => {
    if (!confirm('Reset all landing page content to default? This will discard unsaved changes.')) return
    setForm(JSON.parse(JSON.stringify(LANDING_DEFAULTS)))
  }

  if (isLoading || !form) {
    return <div className="text-center py-5"><span className="spinner-border text-primary"></span></div>
  }

  const setHero  = (key, val) => setForm(f => ({ ...f, hero: { ...f.hero, [key]: val } }))
  const setBanner = (key, val) => setForm(f => ({ ...f, brandBanner: { ...f.brandBanner, [key]: val } }))
  const setAbout = (key, val) => setForm(f => ({ ...f, about: { ...f.about, [key]: val } }))
  const setContact = (key, val) => setForm(f => ({ ...f, contact: { ...f.contact, [key]: val } }))
  const setCta = (key, val) => setForm(f => ({ ...f, cta: { ...f.cta, [key]: val } }))
  const setTop = (key, val) => setForm(f => ({ ...f, [key]: val }))

  return (
    <div>
      <div className="d-flex flex-wrap justify-content-between align-items-center mb-4 gap-2">
        <div>
          <h4 className="fw-bold mb-1">Landing Page Content</h4>
          <p className="text-muted mb-0 small">Edit the public homepage shown to visitors at <code>/</code>.</p>
        </div>
        <div className="d-flex gap-2">
          <a href="/" target="_blank" rel="noreferrer" className="btn btn-outline-secondary">
            <i className="bi bi-eye me-1"></i> Preview
          </a>
          <button className="btn btn-outline-danger" onClick={handleReset}>
            <i className="bi bi-arrow-counterclockwise me-1"></i> Reset to Default
          </button>
          <button className="btn btn-primary" onClick={() => saveMutation.mutate()} disabled={saveMutation.isPending}>
            {saveMutation.isPending
              ? <><span className="spinner-border spinner-border-sm me-2"></span>Saving…</>
              : <><i className="bi bi-floppy2 me-2"></i>Save Changes</>}
          </button>
        </div>
      </div>

      {/* Hero */}
      <Section icon="bi-megaphone-fill" color="#9a3412" title="Hero Section" subtitle="Top banner with headline and call to action">
        <div className="row">
          <Field col="col-md-6" label="Eyebrow Badge Text" value={form.hero.badgeText} onChange={v => setHero('badgeText', v)} />
          <Field col="col-md-6" label="Tagline (under logo)" value={form.hero.tagline} onChange={v => setHero('tagline', v)} />
          <Field col="col-md-6" label="Headline" value={form.hero.title} onChange={v => setHero('title', v)} />
          <Field col="col-md-6" label="Headline Highlight" value={form.hero.highlight} onChange={v => setHero('highlight', v)} />
          <Field col="col-12" label="Description" textarea rows={3} value={form.hero.description} onChange={v => setHero('description', v)} />        </div>
      </Section>

      {/* Stats strip */}
      <Section icon="bi-bar-chart-fill" color="#0891b2" title="Stats Strip" subtitle="Small highlight numbers below the hero">
        <ArrayEditor
          items={form.stats}
          onChange={v => setTop('stats', v)}
          addLabel="Add Stat"
          emptyItem={{ value: '', label: '' }}
          fields={[
            { key: 'value', label: 'Value', col: 'col-md-4' },
            { key: 'label', label: 'Label', col: 'col-md-8' },
          ]}
        />
      </Section>

      {/* Brand banner */}
      <Section icon="bi-droplet-fill" color="#d97706" title="Nitin Dugdhalay Milk Brand Banner" subtitle="Highlighted promo section for the milk brand">
        <div className="row">
          <Field col="col-md-6" label="Badge Text" value={form.brandBanner.badge} onChange={v => setBanner('badge', v)} />
          <Field col="col-md-6" label="Heading (after 'Introducing Nitin Dugdhalay Milk —')" value={form.brandBanner.heading} onChange={v => setBanner('heading', v)} />
          <Field col="col-12" label="Description" textarea rows={3} value={form.brandBanner.description} onChange={v => setBanner('description', v)} />
        </div>
        <label className="form-label fw-semibold small mb-1">Trust Badges</label>
        <ArrayEditor
          items={form.brandBanner.trustBadges}
          onChange={v => setBanner('trustBadges', v)}
          addLabel="Add Trust Badge"
          emptyItem={{ icon: 'bi-check-circle', label: '', color: '#059669' }}
          fields={[
            { key: 'icon', label: 'Bootstrap Icon Class (e.g. bi-truck)', col: 'col-md-5' },
            { key: 'label', label: 'Label', col: 'col-md-5' },
            { key: 'color', label: 'Color (hex)', col: 'col-md-2' },
          ]}
        />
      </Section>

      {/* Milk Features */}
      <Section icon="bi-stars" color="#7c3aed" title="Why Choose Nitin Dugdhalay Milk" subtitle="Feature cards highlighting milk product quality">
        <div className="row">
          <Field col="col-md-6" label="Section Heading" value={form.featuresHeading} onChange={v => setTop('featuresHeading', v)} />
          <Field col="col-md-6" label="Section Subheading" value={form.featuresSubheading} onChange={v => setTop('featuresSubheading', v)} />
        </div>
        <label className="form-label fw-semibold small mb-1">Feature Cards</label>
        <ArrayEditor
          items={form.features}
          onChange={v => setTop('features', v)}
          addLabel="Add Feature"
          emptyItem={{ icon: 'bi-droplet-fill', title: '', desc: '', color: '#9a3412', bg: '#fff7ed' }}
          fields={[
            { key: 'title', label: 'Title', col: 'col-md-6' },
            { key: 'icon', label: 'Bootstrap Icon Class', col: 'col-md-6' },
            { key: 'desc', label: 'Description', type: 'textarea', col: 'col-md-8' },
            { key: 'color', label: 'Icon Color (hex)', col: 'col-md-2' },
            { key: 'bg', label: 'Icon Background (hex)', col: 'col-md-2' },
          ]}
        />
      </Section>

      {/* About Us */}
      <Section icon="bi-info-circle-fill" color="#059669" title="About Us" subtitle="Company story, stats and mission/values">
        <div className="row">
          <Field col="col-12" label="Heading" value={form.about.heading} onChange={v => setAbout('heading', v)} />
          <Field col="col-12" label="Paragraph 1" textarea rows={3} value={form.about.paragraph1} onChange={v => setAbout('paragraph1', v)} />
          <Field col="col-12" label="Paragraph 2" textarea rows={3} value={form.about.paragraph2} onChange={v => setAbout('paragraph2', v)} />
        </div>
        <label className="form-label fw-semibold small mb-1">About Stats</label>
        <ArrayEditor
          items={form.about.stats}
          onChange={v => setAbout('stats', v)}
          addLabel="Add Stat"
          emptyItem={{ value: '', label: '' }}
          fields={[
            { key: 'value', label: 'Value', col: 'col-md-4' },
            { key: 'label', label: 'Label', col: 'col-md-8' },
          ]}
        />
        <label className="form-label fw-semibold small mb-1 mt-3">Mission &amp; Values</label>
        <ArrayEditor
          items={form.about.values}
          onChange={v => setAbout('values', v)}
          addLabel="Add Value"
          emptyItem={{ icon: 'bi-droplet-fill', color: '#0891b2', title: '', desc: '' }}
          fields={[
            { key: 'title', label: 'Title', col: 'col-md-6' },
            { key: 'icon', label: 'Bootstrap Icon Class', col: 'col-md-4' },
            { key: 'color', label: 'Color (hex)', col: 'col-md-2' },
            { key: 'desc', label: 'Description', type: 'textarea', col: 'col-12' },
          ]}
        />
      </Section>

      {/* Branches */}
      <Section icon="bi-shop" color="#f97316" title="Branches & Collection Centers" subtitle="Locations shown in the Branches section">
        <ArrayEditor
          items={form.branches}
          onChange={v => setTop('branches', v)}
          addLabel="Add Branch"
          emptyItem={{ name: '', address: '', phone: '', timing: '', isHQ: false }}
          fields={[
            { key: 'name', label: 'Name', col: 'col-md-8' },
            { key: 'isHQ', label: 'Head Office?', type: 'checkbox', col: 'col-md-4' },
            { key: 'address', label: 'Address', type: 'textarea', col: 'col-12' },
            { key: 'phone', label: 'Phone', col: 'col-md-6' },
            { key: 'timing', label: 'Timing', col: 'col-md-6' },
          ]}
        />
      </Section>

      {/* Contact / Footer */}
      <Section icon="bi-telephone-fill" color="#ea580c" title="Contact Details" subtitle="Shown in the footer 'Get in Touch' column">
        <div className="row">
          <Field col="col-12" label="Address" value={form.contact.address} onChange={v => setContact('address', v)} />
          <Field col="col-md-6" label="Phone" value={form.contact.phone} onChange={v => setContact('phone', v)} />
          <Field col="col-md-6" label="Email" value={form.contact.email} onChange={v => setContact('email', v)} />
        </div>
      </Section>

      {/* CTA */}
      <Section icon="bi-cursor-fill" color="#2a1205" title="Bottom Call to Action" subtitle="Final section before the footer">
        <div className="row">
          <Field col="col-12" label="Heading" value={form.cta.heading} onChange={v => setCta('heading', v)} />
          <Field col="col-12" label="Description" textarea rows={2} value={form.cta.description} onChange={v => setCta('description', v)} />
        </div>
      </Section>

      <div className="d-flex justify-content-end mb-4">
        <button className="btn btn-primary" onClick={() => saveMutation.mutate()} disabled={saveMutation.isPending}>
          {saveMutation.isPending
            ? <><span className="spinner-border spinner-border-sm me-2"></span>Saving…</>
            : <><i className="bi bi-floppy2 me-2"></i>Save Changes</>}
        </button>
      </div>
    </div>
  )
}
