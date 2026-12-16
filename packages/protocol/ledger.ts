import {check,day,money,plain} from '../shared/index.ts'
import type {Book,Entry} from './index.ts'

export type Part={category:string,amount:number}
export type Refund={category:string,amount:number,date:string}
export type Payment={wallet:string,date:string,amount:number}
export type Debt=Payment & {
  id:string,name:string,direction:'borrow'|'lend',due:string,payments:Payment[]
}
export type Adjustment={id:string,date:string,wallet:string,before:number,actual:number,note:string}
export type Ledger={
  custom?:string[],debts?:Debt[],adjustments?:Adjustment[],trash?:Entry[]
}
export function parts(e:Entry):Part[] {
  return e.parts??[{category:e.category,amount:e.amount}]
}
export function allocated(e:Entry):Part[] {
  if (!e.refunds?.length) return parts(e)
  return parts(e).map(p=>({...p,amount:p.amount-e.refunds!.reduce((s,r)=>s+(p.category===r.category?r.amount:0),0)}))
}
export function cost(e:Entry) {
  return e.amount-(e.refunds||[]).reduce((s,r)=>s+r.amount,0)
}
export const outstanding=(d:Debt)=>d.amount-d.payments.reduce((n,p)=>n+p.amount,0)

export function validateAllocations(e:Entry,groups:string[],today:string) {
  if (e.tags) check(Array.isArray(e.tags) && e.tags.length<=8 &&
    e.tags.every(t=>typeof t==='string' && t.trim() && t.length<=30),'Tối đa 8 thẻ, mỗi thẻ 30 ký tự.')
  if (e.parts) {
    check(e.kind==='out' && Array.isArray(e.parts) && e.parts.length>=2 && e.parts.length<=20 &&
      e.parts[0].category===e.category && new Set(e.parts.map(p=>p.category)).size===e.parts.length,
      'Chia vào 2 đến 20 danh mục khác nhau.')
    check(e.parts.every(p=>groups.includes(p.category) && money(p.amount)===p.amount) &&
      e.parts.reduce((n,p)=>n+p.amount,0)===e.amount,'Tổng các phần phải bằng số tiền giao dịch.')
  }
  if (e.refunds) {
    check(e.kind==='out' && Array.isArray(e.refunds),'Chỉ hoàn tiền cho khoản chi.')
    const remaining=new Map(parts(e).map(p=>[p.category,p.amount]))
    for (const r of e.refunds) {
      const left=(remaining.get(r.category)??0)-money(r.amount)
      check(typeof r.amount==='number' && left>=0,'Khoản hoàn vượt chi phí còn lại của danh mục.')
      check(day(r.date)<=day(today) && r.date>=e.date,'Ngày hoàn phải từ ngày chi đến hôm nay.')
      remaining.set(r.category,left)
    }
  }
}

export function validateLedger(b:Book,today:string,wallets:Set<string>,defaults:string[]) {
  const names=new Set(defaults.map(plain))
  for(const c of b.custom||[]) {
    check(typeof c==='string' && c.length<=36 && /^[\p{L}\p{N}][\p{L}\p{M}\p{N} &()./-]*$/u.test(c) &&
      plain(c) && !(c in Object.prototype) && !names.has(plain(c)),'Tên danh mục trống, trùng hoặc chứa ký tự không hỗ trợ.')
    names.add(plain(c))
  }
  function payment(p:Payment) {
    check(wallets.has(p.wallet) && day(p.date)<=day(today) && p.amount===money(p.amount),'Kiểm tra ngày, ví và số tiền.')
  }
  for (const d of b.debts||[]) {
    payment(d)
    check(['borrow','lend'].includes(d.direction) && d.name.trim() && d.name.length<=70 &&
      day(d.due)>=day(d.date) && Array.isArray(d.payments),'Kiểm tra tên, loại và hạn công nợ.')
    let left=d.amount
    for(const p of d.payments) {
      payment(p)
      left-=p.amount
      check(p.date>=d.date && left>=0,'Thanh toán vượt dư nợ hoặc sai ngày.')
    }
  }
  for(const a of b.adjustments||[]) {
    check(wallets.has(a.wallet) && day(a.date)<=day(today) && Number.isSafeInteger(a.before) &&
      a.actual===money(a.actual,true) && a.actual!==a.before && a.note.trim() && a.note.length<=100,
      'Đối soát cần số dư khác và lý do điều chỉnh.')
  }
  for(const w of b.wallets||[]) {
    check(w.archived===undefined || typeof w.archived==='boolean','Trạng thái ví không hợp lệ.')
    if(w.archived) check(!b.schedules?.some(r=>r.wallet===w.id && !r.paused),'Cần tạm dừng lịch của ví trước khi lưu trữ.')
  }
}

// Financing and corrections affect cash but are excluded from income/expense.
export function cashEvents(b:Book,add:(wallet:string,delta:number)=>void) {
  for (const a of b.adjustments||[]) add(a.wallet,a.actual-a.before)
  for (const d of b.debts||[]) {
    const sign=d.direction==='borrow'?1:-1
    add(d.wallet,sign*d.amount)
    for(const p of d.payments) add(p.wallet,-sign*p.amount)
  }
}
