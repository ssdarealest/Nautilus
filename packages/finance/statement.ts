import type {Book} from '../protocol/index.ts'
import {check,day} from '../shared/index.ts'
import {wallets} from './planning.ts'

type Movement = {
  date:string, time:string, amount:number, label:string,
  kind:'in'|'out'|'refund'|'transfer'|'borrow'|'lend'|'repay'|'collect'|'adjustment'
}

function checked(n:number) {
  check(Number.isSafeInteger(n),'Số tiền trên sao kê vượt phạm vi tính toán.')
  return n
}

// A validated book uses ISO dates. Keep earlier cash flows in the opening
// balance without allocating rows for the rest of the wallet's history.
export function statement(b:Book,wallet:string,month:string) {
  const start=month+'-01'
  day(start)
  const byId=new Map(wallets(b).map(w=>[w.id,w]))
  const selected=byId.get(wallet)
  check(selected,'Không tìm thấy ví.')
  const rows:Movement[]=[]
  let opening=selected.opening,incoming=0,outgoing=0
  function add(date:string,amount:number,kind:Movement['kind'],label:string,time='') {
    checked(amount)
    if (date<start) opening=checked(opening+amount)
    else if (date.startsWith(month)) {
      if (amount>0) incoming=checked(incoming+amount)
      else outgoing=checked(outgoing-amount)
      rows.push({date,time,kind,amount,label})
    }
  }

  // Unlike expense reports, statements show the gross purchase and every refund.
  for (const e of b.entries) {
    if ((e.wallet??'main')!==wallet) continue
    add(e.date,e.kind==='in'?e.amount:-e.amount,e.kind,e.note||e.category,e.time)
    for (const r of e.refunds||[]) add(r.date,r.amount,'refund',e.note||r.category)
  }
  for (const m of b.moves||[]) {
    if (m.from!==wallet && m.to!==wallet) continue
    add(m.date,m.from===wallet?-m.amount:m.amount,'transfer',byId.get(m.from)!.name+' → '+byId.get(m.to)!.name)
  }
  for (const d of b.debts||[]) {
    const borrow=d.direction==='borrow'
    if (d.wallet===wallet) add(d.date,borrow?d.amount:-d.amount,d.direction,d.name)
    for (const p of d.payments) {
      if (p.wallet===wallet) add(p.date,borrow?-p.amount:p.amount,borrow?'repay':'collect',d.name)
    }
  }
  for (const a of b.adjustments||[]) {
    if (a.wallet===wallet) add(a.date,a.actual-a.before,'adjustment',a.note)
  }
  // Untimed events follow timed entries so same-day refunds follow purchases.
  rows.sort((a,b)=>a.date.localeCompare(b.date)||(a.time||'24:00').localeCompare(b.time||'24:00'))
  return {opening,incoming,outgoing,closing:checked(opening+(incoming-outgoing)),rows}
}
