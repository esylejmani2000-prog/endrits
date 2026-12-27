/** Shared by server pages and browser components, so it lives outside both. */
export const amount = (n: number, unit = '') => {
  if (unit === '$') return n.toLocaleString('en-US', { style: 'currency', currency: 'USD', maximumFractionDigits: 0 })
  if (unit === '%') return `${Math.round(n * 1000) / 10}%`
  return `${(Math.round(n * 10) / 10).toLocaleString('en-US')}${unit ? ` ${unit}` : ''}`
}
