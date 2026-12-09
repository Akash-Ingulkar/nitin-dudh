import { useEffect, useMemo, useRef, useState } from 'react'

/**
 * Searchable customer picker: type a name, phone or customer code and choose from the list.
 * Keyboard: ↑/↓ to move, Enter to pick, Esc to close.
 */
export default function CustomerSearchSelect({ id, customers = [], value, onChange, placeholder = 'Search customer…', noResults = 'No customer found' }) {
  const selected = customers.find(c => String(c.id) === String(value))
  const [query, setQuery] = useState('')
  const [open, setOpen] = useState(false)
  const [active, setActive] = useState(0)
  const boxRef = useRef(null)
  const listRef = useRef(null)

  const matches = useMemo(() => {
    const q = query.trim().toLowerCase()
    if (!q) return customers
    return customers.filter(c =>
      (c.user?.name ?? '').toLowerCase().includes(q) ||
      (c.user?.phone ?? '').includes(q) ||
      (c.customer_code ?? '').toLowerCase().includes(q) ||
      (c.address ?? '').toLowerCase().includes(q))
  }, [customers, query])

  // close when clicking outside
  useEffect(() => {
    const off = (e) => { if (boxRef.current && !boxRef.current.contains(e.target)) setOpen(false) }
    document.addEventListener('mousedown', off)
    return () => document.removeEventListener('mousedown', off)
  }, [])

  // keep the highlighted option visible
  useEffect(() => {
    listRef.current?.children[active]?.scrollIntoView({ block: 'nearest' })
  }, [active])

  const pick = (c) => { onChange(String(c.id)); setQuery(''); setOpen(false) }

  const onKey = (e) => {
    if (e.key === 'ArrowDown') { e.preventDefault(); setOpen(true); setActive(a => Math.min(a + 1, matches.length - 1)) }
    else if (e.key === 'ArrowUp') { e.preventDefault(); setActive(a => Math.max(a - 1, 0)) }
    else if (e.key === 'Enter') { e.preventDefault(); if (open && matches[active]) pick(matches[active]) }
    else if (e.key === 'Escape') { setOpen(false); setQuery('') }
  }

  const label = (c) => `${c.user?.name ?? '—'} · ${c.user?.phone ?? ''}`

  return (
    <div ref={boxRef} className="position-relative">
      <div className="input-group">
        <span className="input-group-text bg-white"><i className="bi bi-search text-muted"></i></span>
        <input
          id={id}
          type="text"
          className="form-control"
          role="combobox"
          aria-expanded={open}
          aria-autocomplete="list"
          autoComplete="off"
          placeholder={selected ? label(selected) : placeholder}
          value={open ? query : (selected ? label(selected) : '')}
          onFocus={() => { setOpen(true); setActive(0) }}
          onChange={e => { setQuery(e.target.value); setOpen(true); setActive(0) }}
          onKeyDown={onKey}
          style={selected && !open ? { fontWeight: 600 } : undefined}
        />
        {selected && (
          <button type="button" className="btn btn-outline-secondary" title="Clear" aria-label="Clear customer"
            onClick={() => { onChange(''); setQuery(''); setOpen(true) }}>
            <i className="bi bi-x-lg"></i>
          </button>
        )}
      </div>

      {open && (
        <ul ref={listRef} role="listbox" className="list-group position-absolute w-100 shadow mt-1"
          style={{ zIndex: 1050, maxHeight: 300, overflowY: 'auto', borderRadius: 10 }}>
          {matches.length === 0 ? (
            <li className="list-group-item text-muted small">{noResults}</li>
          ) : matches.map((c, i) => (
            <li key={c.id} role="option" aria-selected={String(c.id) === String(value)}
              className="list-group-item list-group-item-action d-flex align-items-center gap-2"
              style={{ cursor: 'pointer', background: i === active ? '#fff7ed' : undefined }}
              onMouseEnter={() => setActive(i)}
              onMouseDown={e => { e.preventDefault(); pick(c) }}>
              <span className="rounded-circle d-inline-flex align-items-center justify-content-center text-white fw-bold flex-shrink-0"
                style={{ width: 30, height: 30, background: '#ea580c', fontSize: 13 }}>
                {(c.user?.name ?? '?').charAt(0).toUpperCase()}
              </span>
              <span className="flex-grow-1 text-truncate">
                <span className="fw-semibold">{c.user?.name}</span>
                <span className="text-muted small d-block">{c.user?.phone}{c.address ? ` · ${c.address}` : ''}</span>
              </span>
              {String(c.id) === String(value) && <i className="bi bi-check2 text-success"></i>}
            </li>
          ))}
        </ul>
      )}
    </div>
  )
}
