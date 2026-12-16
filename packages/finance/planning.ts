import {cashEvents,cost,outstanding} from '../protocol/ledger.ts'
import { check, day, daysInMonth, month, plain, shift, two } from '../shared/index.ts'
import type { Book, Entry, Goal, Schedule } from '../protocol/index.ts'
import { available, period } from './reports.ts'

export function wallets(b: Book) {
  return [{id:'main',name:'Tiền mặt',opening:b.opening},...b.wallets||[]]
}
export function balances(b: Book) {
  const values = new Map(wallets(b).map(w=>[w.id,w.opening]))
  function add(id:string,n:number) {
    const value=values.get(id)!+n
    check(Number.isSafeInteger(value),'Số dư ví không hợp lệ.')
    values.set(id,value)
  }
  for (const row of b.entries) add(row.wallet??'main',row.kind==='in'?row.amount:-cost(row))
  for (const move of b.moves||[]) {
    add(move.from,-move.amount)
    add(move.to,move.amount)
  }
  cashEvents(b,add)
  return values
}
export function transfer(b:Book,from:string,to:string,amount:number,date:string) {
  check(!b.wallets?.some(w=>w.archived && [from,to].includes(w.id)),"Ví đã lưu trữ.")
  const values=balances(b)
  check(from!==to && values.has(to),'Chọn hai ví khác nhau.')
  check(Number.isSafeInteger(amount) && amount>0 && values.get(from)!>=amount,'Ví nguồn không đủ tiền.')
  ;(b.moves??=[]).push({id:crypto.randomUUID(),from,to,amount,date})
}

export function changeLimits(b:Book,limits:Book['limits'],today:string) {
  b.history??={'1900-01':{...b.limits}}
  b.history[month(today)]={...limits}
  b.limits=limits
}
export function limitsAt(b:Book,date:string) {
  const key=Object.keys(b.history||{}).sort().filter(m=>m<=month(date)).at(-1)
  return key?b.history![key]:b.limits
}

export function goalPlan(goal:Goal,today:string) {
  const left=goal.target-goal.saved
  const days=Math.max(0,1+(+day(goal.due)- +day(today))/86400000)
  const months=days?1+(+goal.due.slice(0,4)- +today.slice(0,4))*12+
    Number(goal.due.slice(5,7))-Number(today.slice(5,7)):0
  return {left,days,months,daily:days?Math.ceil(left/days):0,monthly:months?Math.ceil(left/months):0}
}

export function nextDate(r:Schedule) {
  if (r.cycle==='week') return shift(r.next,7)
  const m=month(r.next,1)
  return m+'-'+two(Math.min(+r.start.slice(-2),daysInMonth(m+'-01')))
}
export function signature(e:Pick<Entry,'date'|'kind'|'amount'|'wallet'|'note'>) {
  return JSON.stringify([e.date,e.kind,e.wallet??'main',e.amount,plain(e.note)])
}
// The cursor and its entries are saved in the same encrypted write. A matching
// manual payment consumes that occurrence without booking it a second time.
export function accrue(b:Book,today:string) {
  let added=0, skipped=0
  const seen=new Set(b.entries.map(signature))
  for (const r of b.schedules||[]) {
    while (!r.paused && r.next<=today && (!r.end || r.next<=r.end)) {
      const row:Entry={id:crypto.randomUUID(),amount:r.amount,kind:r.kind,note:r.note,category:r.category,
        date:r.next,time:'00:00',wallet:r.wallet,source:'manual',confirmed:true}
      if (!seen.has(signature(row))) {
        seen.add(signature(row))
        b.entries.push(row)
        added++
      } else skipped++
      r.next=nextDate(r)
    }
  }
  return {added,skipped}
}

export function forecast(b:Book,today:string) {
  const p=period(b,today)
  const elapsed=+today.slice(-2), days=daysInMonth(today), remaining=days-elapsed
  const projected=Math.round(p.expense/elapsed*days)
  const budget=Object.values(b.limits).reduce((s,n)=>s+n,0)
  const free=available(b)
  let fixed=0, expected=0
  for (const schedule of b.schedules||[]) {
    if (schedule.paused) continue
    const r={...schedule}
    while (r.next<=p.end && (!r.end || r.next<=r.end)) {
      if (r.next>today) {
        if (r.kind==='out') fixed+=r.amount
        else expected+=r.amount
      }
      r.next=nextDate(r)
    }
  }
  for (const bill of b.bills) {
    if (!p.rows.some(e=>e.bill===bill.id && e.kind==='out')) fixed+=bill.amount
  }
  for (const d of b.debts||[]) if (d.direction==='borrow' && d.due<=p.end) fixed+=outstanding(d)
  const room=Math.min(free,budget?budget-p.expense:free)-fixed
  const daily=remaining?Math.max(0,Math.floor(room/remaining)):0
  // Scheduled spending may already be represented in the monthly pace.
  const closing=free+expected-Math.max(fixed,projected-p.expense)
  return {daily,projected,budget,remaining,closing,fixed,expected,room}
}
