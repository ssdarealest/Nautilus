import {allocated,cashEvents,cost,outstanding} from '../protocol/ledger.ts'
import { day, month, shift, daysInMonth, check } from '../shared/index.ts'
import type { Book, Entry } from '../protocol/index.ts'

export function totals(rows: Entry[]) {
  const by: Record<string,number> = {}
  let income = 0, expense = 0
  for (const row of rows) {
    if (row.kind === 'in') income += row.amount
    else {
      expense += cost(row)
      for (const p of allocated(row)) if (p.amount) by[p.category]=(by[p.category]||0)+p.amount
    }
  }
  check(Number.isSafeInteger(income+expense),'Tổng giao dịch vượt phạm vi tính toán.')
  return {income,expense,by,net: income-expense}
}
export const reserved = (b: Book) => b.goals.reduce((n,g)=>n+g.saved,0)
export function available(b: Book) {
  let value = b.opening + (b.wallets||[]).reduce((n,w)=>n+w.opening,0) + totals(b.entries).net - reserved(b)
  cashEvents(b,(_,delta)=>{value+=delta})
  check(Number.isSafeInteger(value),'Số dư vượt phạm vi tính toán.')
  return value
}
export function netWorth(b:Book) {
  return available(b)+reserved(b)+(b.debts||[]).reduce((n,d)=>n+(d.direction==='lend'?1:-1)*outstanding(d),0)
}
export function period(b: Book, date: string, unit: 'week'|'month' = 'month', offset = 0) {
  const weekly = unit === 'week'
  const start = weekly ? shift(date, -(day(date).getUTCDay()+6)%7 + 7*offset) : month(date,offset)+'-01'
  const length = weekly ? 7 : daysInMonth(start)
  const end = shift(start,length-1)
  const previous = weekly ? shift(start,-7) : month(start,-1)+'-01'
  const rows = b.entries.filter(t=>t.date >= start && t.date <= end)
  const prior = totals(b.entries.filter(t=>t.date >= previous && t.date < start))
  const summary = totals(rows)
  const delta = summary.expense - prior.expense
  const stride = weekly ? 1 : 7
  const buckets = []
  for (let i=0; i<length; i+=stride) {
    const from = shift(start,i)
    const to = shift(start,Math.min(i+stride,length)-1)
    buckets.push({label: weekly ? ['T2','T3','T4','T5','T6','T7','CN'][i] :
      (i+1)+'–'+Math.min(i+stride,length), ...totals(rows.filter(t=>t.date>=from && t.date<=to))})
  }
  return {...summary,start,end,previous,rows,prior,delta,
    percent: prior.expense ? delta/prior.expense*100 : null,buckets}
}
