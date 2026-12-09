/**
 * Group a bill's product sales into one line per product and price:
 * e.g. three separate "Fresh Paneer ×1" entries become "Fresh Paneer — 3 × ₹100 = ₹300".
 */
export function groupProductSales(sales = []) {
  const map = new Map()
  for (const s of sales ?? []) {
    const rate = Number(s.unit_price)
    const key = `${s.product_name}|${rate}`
    const row = map.get(key) ?? { key, name: s.product_name, unit: s.unit, rate, quantity: 0, amount: 0, days: 0 }
    row.quantity += Number(s.quantity)
    row.amount += Number(s.amount)
    row.days += 1
    map.set(key, row)
  }
  return [...map.values()].map(r => ({ ...r, quantity: Math.round(r.quantity * 100) / 100, amount: Math.round(r.amount * 100) / 100 }))
}
