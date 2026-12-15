export function check(condition: unknown, message: string): asserts condition {
  if (!condition) throw new Error(message)
}
export function money(raw: string | number, allowZero = false): number {
  const s = String(raw).trim()
  const signError = allowZero ? 'Số tiền không được âm.' : 'Số tiền phải lớn hơn 0.'
  check(!/^[-−]/u.test(s), signError)
  check(/^(?:\d+|\d{1,3}(?:\.\d{3})+|\d{1,3}(?:,\d{3})+)$/.test(s), 'Nhập số tiền nguyên bằng đồng, ví dụ 35.000.')
  const n = Number(s.replace(/[.,]/g, ''))
  check(allowZero || n > 0, signError)
  check(Number.isSafeInteger(n) && n <= 999_999_999_999, 'Số tiền phải nhỏ hơn 1.000 tỷ đồng.')
  return n
}
export const vnd = (amount: number) => amount.toLocaleString('vi-VN') + ' ₫'
export const two = (n: number) => String(n).padStart(2, '0')
export const localDay = (date = new Date()) =>
  [date.getFullYear(), two(date.getMonth()+1), two(date.getDate())].join('-')
export const localTime = (date = new Date()) => two(date.getHours()) + ':' + two(date.getMinutes())

export function day(s: string) {
  const date = new Date(s + 'T00:00:00Z')
  check(/^\d{4}-\d\d-\d\d$/.test(s) && Number.isFinite(+date) &&
    date.toISOString().slice(0,10) === s && s >= '1900-01-01', 'Ngày không hợp lệ.')
  return date
}
export function shift(s: string, delta: number) {
  const date = day(s)
  date.setUTCDate(date.getUTCDate()+delta)
  return date.toISOString().slice(0,10)
}
export function month(s: string, delta = 0) {
  const d = day(s)
  d.setUTCMonth(d.getUTCMonth()+delta, 1)
  return d.toISOString().slice(0,7)
}
export const daysInMonth = (s: string) => Number(shift(month(s,1)+'-01', -1).slice(-2))
export const shortDate = (s: string) => s.split('-').reverse().join('/')
export const plain = (s: string) => s.toLowerCase().normalize('NFD')
  .replace(/\p{M}/gu, '').replaceAll('đ','d').replace(/[^a-z0-9]+/g,' ').trim()
