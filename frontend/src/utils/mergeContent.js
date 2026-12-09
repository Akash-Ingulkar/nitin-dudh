/** Deep-merge admin-saved overrides on top of default content (per-key; arrays replace whole). */
export function mergeContent(defaults, override) {
  if (!override || typeof override !== 'object') return defaults
  const result = {}
  for (const key of Object.keys(defaults)) {
    const d = defaults[key]
    const o = override[key]
    if (o === undefined || o === null) { result[key] = d; continue }
    if (Array.isArray(d)) { result[key] = Array.isArray(o) && o.length ? o : d; continue }
    if (typeof d === 'object') { result[key] = mergeContent(d, o); continue }
    result[key] = o
  }
  return result
}
