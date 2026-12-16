import {day,daysInMonth,month,plain,shift,two} from '../shared/index.ts'
import {cost} from '../protocol/ledger.ts'
import type {Book,Entry,Schedule} from '../protocol/index.ts'
import {nextDate} from './planning.ts'
import {totals} from './reports.ts'

export function calendar(rows:Entry[],start:string) {
  const days=Array.from({length:daysInMonth(start)},(_,i)=>({date:month(start)+'-'+two(i+1),expense:0,income:0,count:0}))
  const key=month(start)
  for(const e of rows) {
    if(!e.date.startsWith(key)) continue
    const cell=days[Number(e.date.slice(-2))-1]
    cell.count++
    if(e.kind==='in') cell.income+=e.amount
    else cell.expense+=cost(e)
  }
  const highest=Math.max(...days.map(d=>d.expense))
  return {offset:(day(key+'-01').getUTCDay()+6)%7,highest,days}
}
export function trend(b:Book,date:string) {
  const buckets=new Map<string,Entry[]>()
  for (let i=-5;i<=0;i++) buckets.set(month(date,i),[])
  for(const e of b.entries) buckets.get(e.date.slice(0,7))?.push(e)
  return Array.from(buckets,([key,rows])=>({key,...totals(rows)}))
}
export function isLive(r:Schedule) {
  return !r.paused && (!r.end || r.next<=r.end)
}
export function subscriptions(b:Book,today:string) {
  const list=(b.schedules||[]).filter(r=>r.subscription)
  const active=list.filter(isLive)
  let year=0,upcoming=0
  const end=month(today,12)+'-01',soon=shift(today,7)
  for(const item of active) {
    const r={...item}
    while (r.next<end && isLive(r)) {
      if(r.next>=today) {
        year+=r.amount
        if (r.next<=soon) upcoming+=r.amount
      }
      r.next=nextDate(r)
    }
  }
  return {list,year,upcoming}
}

// Suggest only monthly charges with a consistent name and nearby billing day.
// Never create a subscription or make a payment from a prediction.
export function recurringHints(b:Book,today:string) {
  const seen=new Set([...(b.schedules||[]).map(r=>plain(r.note)),...b.bills.map(r=>plain(r.name))])
  const groups=new Map<string,Map<string,Entry>>()
  const cutoff=month(today,-3)
  for(const row of b.entries) {
    if(row.kind!=='out'||row.bill||row.refunds?.length||row.parts||row.date<cutoff) continue
    const name=plain(row.note)
    if(name.length<3 || seen.has(name))continue
    const key=(row.wallet??'main')+':'+name
    if(!groups.has(key))groups.set(key,new Map())
    const m=row.date.slice(0,7)
    const previous=groups.get(key)!.get(m)
    if(!previous || previous.date<row.date)groups.get(key)!.set(m,row)
  }
  const result:{row:Entry,delta:number}[]=[]
  for(const months of groups.values()) {
    const rows=[...months.values()].sort((a,b)=>a.date.localeCompare(b.date))
    const row=rows.at(-1)!,prev=rows.at(-2)
    if(prev && month(prev.date,1)===month(row.date) && Math.abs(+row.date.slice(-2)- +prev.date.slice(-2))<=3)
      result.push({row,delta:row.amount-prev.amount})
  }
  return result.slice(0,8)
}
