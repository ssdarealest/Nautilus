import { check, day, money, localDay } from '../shared/index.ts'

export const categories = ['Ăn uống','Đi lại','Hóa đơn','Mua sắm','Giải trí','Sức khỏe','Học tập','Khác']
export const unknown = 'Chưa phân loại'
export const incomes = ['Lương','Thưởng','Trợ cấp','Thu khác']
export type Kind = 'in' | 'out'
export type Entry = {
  id: string, amount: number, kind: Kind, note: string, category: string, date: string,
  time: string, source: 'manual'|'voice'|'receipt', confirmed: boolean, bill?: string
}
export type Goal = { id: string, name: string, target: number, due: string, saved: number }
export type Bill = { id: string, name: string, amount: number, due: number }
export type Book = {
  opening: number, salary: number, limits: Record<string, number>, entries: Entry[],
  goals: Goal[], bills: Bill[], learned: Record<string,string>
}
export function newBook(opening: string, salary: string, limits: Record<string,number>): Book {
  const book = {opening: money(opening,true), salary: money(salary,true),
    limits, entries: [], goals: [], bills: [], learned: {}}
  validate(book)
  return book
}
export const choices = (kind: Kind) => [...(kind === 'in' ? incomes : categories), unknown]

function amount(n: number, allowZero = false) {
  check(typeof n === 'number' && n === money(n,allowZero), 'Giá trị tiền không hợp lệ.')
}
export function validateEntry(e: Entry, today: string) {
  check(['in','out'].includes(e.kind) && choices(e.kind).includes(e.category), 'Loại hoặc danh mục không hợp lệ.')
  check(['manual','voice','receipt'].includes(e.source) &&
    (e.source === 'manual' || e.confirmed === true), 'Hãy xác nhận dữ liệu nhận diện trước khi lưu.')
  amount(e.amount)
  check(typeof e.note === 'string' && e.note.length <= 160, 'Ghi chú tối đa 160 ký tự.')
  check(day(e.date) <= day(today) && /^([01]\d|2[0-3]):[0-5]\d$/.test(e.time), 'Kiểm tra lại ngày và giờ giao dịch.')
}

export function validate(b: Book, today = localDay()) {
  amount(b.opening,true)
  amount(b.salary,true)
  for (const [category, limit] of Object.entries(b.limits)) {
    check(categories.includes(category),'Danh mục không hợp lệ.')
    amount(limit)
  }
  const ids = new Set<string>()
  for (const row of [...b.entries,...b.goals,...b.bills]) {
    check(typeof row.id === 'string' && /^[\w-]{1,64}$/.test(row.id) && !ids.has(row.id),'Mã bản ghi không hợp lệ hoặc bị trùng.')
    ids.add(row.id)
  }
  for (const e of b.entries) validateEntry(e,today)
  for (const item of [...b.goals,...b.bills]) {
    check(item.name.trim() && item.name.length <= 70,'Hãy kiểm tra tên mục tiêu hoặc hóa đơn.')
  }
  for (const g of b.goals) {
    day(g.due)
    amount(g.target)
    amount(g.saved,true)
    check(g.saved <= g.target, 'Khoản dành riêng vượt mục tiêu.')
  }
  for (const bill of b.bills) {
    amount(bill.amount)
    check(Number.isInteger(bill.due) && bill.due >= 1 && bill.due <= 31,'Ngày nhắc phải từ 1 đến 31.')
  }
}
