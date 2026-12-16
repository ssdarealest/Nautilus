import {validateAllocations,validateLedger,type Ledger,type Part,type Refund} from './ledger.ts'
import { check, day, money, localDay, plain } from '../shared/index.ts'

export const categories = ['Ăn uống','Đi lại','Hóa đơn','Mua sắm','Giải trí','Sức khỏe','Học tập','Khác']
export const unknown = 'Chưa phân loại'
export const incomes = ['Lương','Thưởng','Trợ cấp','Thu khác']
export type Kind = 'in' | 'out'
export type Entry = {
  id: string, amount: number, kind: Kind, note: string, category: string, date: string,
  time: string, source: 'manual'|'voice'|'receipt', parts?:Part[], refunds?:Refund[], tags?:string[], confirmed: boolean, bill?: string, wallet?:string
}
export type Goal = { id: string, name: string, target: number, due: string, saved: number }
export type Bill = { id: string, name: string, amount: number, due: number }
export type Wallet = {id:string, name:string, archived?:boolean, opening:number}
export type Move = {id:string, from:string, to:string, date:string, amount:number}
export type Schedule = {
  id:string, note:string, amount:number, category:string, kind:Kind, wallet:string,
  start:string, next:string, cycle:'week'|'month', paused:boolean, end?:string, subscription?:boolean
}
export type Book = Ledger & {
  opening: number, salary: number, limits: Record<string, number>, entries: Entry[],
  goals: Goal[], bills: Bill[], learned: Record<string,string>,
  wallets?: Wallet[], moves?: Move[], schedules?: Schedule[], history?: Record<string,Record<string,number>>
}
export function newBook(opening: string, salary: string, limits: Record<string,number>): Book {
  const book = {opening: money(opening,true), salary: money(salary,true),
    limits, entries: [], goals: [], bills: [], learned: {}}
  validate(book)
  return book
}
export const groups = (b?:Book) => b?.custom?.length ? [...categories,...b.custom] : categories
export const choices = (kind: Kind,b?:Book) => [...(kind === 'in' ? incomes : groups(b)), unknown]

function amount(n: number, allowZero = false) {
  check(typeof n === 'number' && n === money(n,allowZero), 'Giá trị tiền không hợp lệ.')
}
export function validateEntry(e: Entry, today: string,b?:Book) {
  check(['in','out'].includes(e.kind) && choices(e.kind,b).includes(e.category), 'Loại hoặc danh mục không hợp lệ.')
  check(['manual','voice','receipt'].includes(e.source) &&
    (e.source === 'manual' || e.confirmed === true), 'Hãy xác nhận dữ liệu nhận diện trước khi lưu.')
  amount(e.amount)
  validateAllocations(e,groups(b),today)
  check(typeof e.note === 'string' && e.note.length <= 160, 'Ghi chú tối đa 160 ký tự.')
  check(day(e.date) <= day(today) && /^([01]\d|2[0-3]):[0-5]\d$/.test(e.time), 'Kiểm tra lại ngày và giờ giao dịch.')
}

export function validate(b: Book, today = localDay()) {
  check(b && [b.entries,b.goals,b.bills].every(Array.isArray) &&
    [b.trash,b.debts,b.custom,b.wallets,b.moves,b.schedules,b.adjustments].every(a=>a===undefined||Array.isArray(a)) &&
    b.limits && b.learned && typeof b.learned==='object','Dữ liệu sổ không hợp lệ.')
  amount(b.opening,true)
  amount(b.salary,true)
  for (const [category, limit] of Object.entries(b.limits)) {
    check(groups(b).includes(category),'Danh mục không hợp lệ.')
    amount(limit)
  }
  const wallets = new Set(['main'])
  const names = new Set(['tien mat'])
  for (const wallet of b.wallets || []) {
    const name=plain(wallet.name)
    check(name && wallet.name.length<=40 && !names.has(name) && wallet.id!=='main','Tên ví trống hoặc trùng.')
    names.add(name)
    wallets.add(wallet.id)
    amount(wallet.opening,true)
  }
  for (const move of b.moves || []) {
    check(wallets.has(move.from) && wallets.has(move.to) && move.from!==move.to,'Kiểm tra ví nguồn và ví nhận.')
    check(day(move.date)<=day(today),'Ngày chuyển ví không hợp lệ.')
    amount(move.amount)
  }
  for (const [key,limits] of Object.entries(b.history||{})) {
    check(day(key+'-01')<=day(today),'Tháng ngân sách không hợp lệ.')
    for (const [cat,n] of Object.entries(limits)) {
      check(groups(b).includes(cat),'Danh mục không hợp lệ.')
      amount(n)
    }
  }
  validateLedger(b,today,wallets,[...categories,...incomes,unknown])
  for (const r of b.schedules || []) {
    if (r.subscription) check(r.kind==='out' && r.cycle==='month','Dịch vụ cần lịch chi hằng tháng.')
    if (r.end) check(day(r.end)>=day(r.start),'Ngày kết thúc phải từ ngày bắt đầu.')
    check(['week','month'].includes(r.cycle) && day(r.start)<=day(r.next) &&
      typeof r.paused==='boolean' && r.note.trim() && r.note.length<=160 &&
      wallets.has(r.wallet) && ['in','out'].includes(r.kind) && choices(r.kind,b).includes(r.category),'Lịch ghi sổ không hợp lệ.')
    amount(r.amount)
  }
  const ids = new Set<string>()
  for (const row of [...b.entries,...b.goals,...b.bills,...b.wallets||[],...b.moves||[],...b.schedules||[],...b.debts||[],...b.adjustments||[],...b.trash||[]]) {
    check(typeof row.id === 'string' && /^[\w-]{1,64}$/.test(row.id) && !ids.has(row.id),'Mã bản ghi không hợp lệ hoặc bị trùng.')
    ids.add(row.id)
  }
  for (const e of [...b.entries,...b.trash||[]]) {
    validateEntry(e,today,b)
    check(wallets.has(e.wallet??'main'),'Không tìm thấy ví của giao dịch.')
  }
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
