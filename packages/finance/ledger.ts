import {check,money,month} from '../shared/index.ts'
import type {Book, Entry} from '../protocol/index.ts'
import {outstanding} from '../protocol/ledger.ts'
import {balances,wallets} from './planning.ts'

const id=()=>crypto.randomUUID()
export function activeWallet(b:Book,wallet:string) {
  check(wallets(b).some(w=>w.id===wallet && !('archived' in w && w.archived)),'Hãy mở lại ví đã lưu trữ trước khi ghi.')
  return wallet
}
export function restoreEntry(b:Book,ref:string) {
  const e=b.trash?.find(t=>t.id===ref)
  check(e,'Không tìm thấy giao dịch.')
  if(e.bill) check(!b.entries.some(t=>t.bill===e.bill && month(t.date)===month(e.date)),'Hóa đơn đã được ghi lại.')
  activeWallet(b,e.wallet??'main')
  b.entries.push(e)
  b.trash=b.trash!.filter(t=>t.id!==ref)
}
export function removeEntries(b:Book,ids:Set<string>) {
  const deleted=b.entries.filter(e=>ids.has(e.id))
  check(deleted.length,'Chọn giao dịch cần xóa.')
  b.trash=[...deleted,...b.trash||[]]
  b.entries=b.entries.filter(e=>!ids.has(e.id))
}
export function splitEntry(e:Entry,fields:Record<string,string>) {
  const items=Object.keys(fields).filter(k=>k.startsWith('partAmount') && fields[k].trim())
  if (!items.length) return
  check(e.kind==='out','Chỉ chia được khoản chi.')
  e.parts=items.map(k=>({category:fields[k.replace('Amount','Category')],amount:money(fields[k])}))
  e.category=e.parts[0].category
}

export function ledgerAction(b:Book,action:string,ref:string,d:Record<string,string>,date:string) {
  if(action==='restore-entry') return restoreEntry(b,ref)
  if(action==='clear-trash') { b.trash=[];return }
  if(action==='category') {
    b.custom??=[]
    b.custom.push(d.label.trim())
    return
  }
  if(action==='edit-wallet' || action==='archive') {
    const w=b.wallets?.find(t=>t.id===ref)
    check(w,'Không tìm thấy ví.')
    if(action==='archive') {
      check(w.archived || balances(b).get(ref)===0,'Hãy chuyển hết số dư trước khi lưu trữ.')
      w.archived=!w.archived
    } else {
      w.name=d.name.trim()
      w.opening=money(d.opening,true)
    }
    return
  }
  if(action==='reconcile') {
    const before=balances(b).get(ref)!
    b.adjustments??=[]
    b.adjustments.push({id:id(),date,wallet:activeWallet(b,ref),before,actual:money(d.actual,true),note:d.reason.trim()})
    return
  }
  if(action==='refund') {
    const e=b.entries.find(t=>t.id===ref)
    check(e,'Không tìm thấy giao dịch.')
    activeWallet(b,e.wallet??'main')
    e.refunds??=[]
    e.refunds.push({category:d.category,amount:money(d.amount),date:d.date})
    return
  }
  const payment={amount:money(d.amount),date:d.date,wallet:activeWallet(b,d.wallet)}
  if(action==='debt') {
    b.debts??=[]
    const direction=d.direction==='borrow'?'borrow':'lend'
    b.debts.push({...payment,id:id(),name:d.name.trim(),direction,due:d.due,payments:[]})
    return
  }
  const debt=b.debts?.find(t=>t.id===ref)
  check(action==='repay' && debt && payment.amount<=outstanding(debt),'Số tiền vượt dư nợ.')
  debt.payments.push(payment)
}
