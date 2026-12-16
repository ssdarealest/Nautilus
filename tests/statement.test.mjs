import test from 'node:test'
import assert from 'node:assert/strict'
import {newBook,validate} from '../packages/protocol/index.ts'
import {balances} from '../packages/finance/planning.ts'
import {period} from '../packages/finance/reports.ts'
import {statement} from '../packages/finance/statement.ts'

const expense={id:'buy',date:'2025-12-31',time:'19:30',kind:'out',amount:150000,
  note:'Siêu thị',category:'Ăn uống',source:'manual',confirmed:true}

test('a purchase and each partial refund use their own cash dates while reports keep the purchase date',()=>{
  const b=newBook('100000','0',{})
  b.entries.push({...expense,parts:[{category:'Ăn uống',amount:100000},{category:'Khác',amount:50000}],
    refunds:[{date:'2026-02-01',amount:50000,category:'Khác'},{date:'2026-01-03',amount:20000,category:'Ăn uống'}]})
  validate(b,'2026-02-01')
  const original=structuredClone(b)
  const dec=statement(b,'main','2025-12'),jan=statement(b,'main','2026-01'),feb=statement(b,'main','2026-02')
  assert.equal(dec.incoming,0)
  assert.equal(dec.outgoing,150000)
  assert.equal(dec.closing,-50000)
  assert.equal(jan.opening,dec.closing)
  assert.equal(jan.incoming,20000)
  assert.equal(jan.outgoing,0)
  assert.deepEqual(jan.rows.map(r=>[r.date,r.kind,r.amount]),[['2026-01-03','refund',20000]])
  assert.equal(feb.opening,jan.closing)
  assert.equal(feb.closing,20000)
  assert.equal(feb.closing,balances(b).get('main'))
  assert.equal(period(b,expense.date).expense,80000)
  assert.equal(period(b,'2026-01-03').income,0)
  assert.deepEqual(b,original)
})

test('both transfer legs, both debt directions, cross-wallet payments and signed corrections reconcile',()=>{
  const b=newBook('100000','0',{})
  b.wallets=[{id:'bank',name:'Ngân hàng',opening:50000}]
  b.entries.push({...expense,wallet:'bank',date:'2026-01-04',kind:'in',note:'Lương',category:'Lương'})
  b.goals.push({id:'goal',name:'Dự phòng',saved:40000,target:50000,due:'2026-05-01'})
  b.trash=[{...expense,id:'deleted'}]
  b.moves=[{id:'move',from:'main',to:'bank',date:'2025-12-31',amount:30000}]
  b.debts=[
    {id:'a',direction:'borrow',name:'An',date:'2025-12-30',due:'2026-01-31',wallet:'main',amount:60000,
      payments:[{date:'2026-01-03',wallet:'bank',amount:25000}]},
    {id:'b',direction:'lend',name:'Bình',date:'2026-01-01',due:'2026-01-31',wallet:'bank',amount:50000,
      payments:[{date:'2026-01-02',wallet:'main',amount:10000}]}
  ]
  b.adjustments=[
    {id:'adj1',wallet:'main',date:'2026-01-05',before:140000,actual:120000,note:'Đếm lại'},
    {id:'adj2',wallet:'bank',date:'2026-01-05',before:155000,actual:156000,note:'Đối chiếu'}
  ]
  validate(b,'2026-01-31')
  const main=statement(b,'main','2026-01'),bank=statement(b,'bank','2026-01')
  assert.deepEqual([main.opening,main.incoming,main.outgoing,main.closing],[130000,10000,20000,120000])
  assert.deepEqual([bank.opening,bank.incoming,bank.outgoing,bank.closing],[80000,151000,75000,156000])
  assert.deepEqual(bank.rows.map(r=>r.amount),[-50000,-25000,150000,1000])
  for(const [id,balance] of balances(b)) {
    const dec=statement(b,id,'2025-12'),jan=statement(b,id,'2026-01')
    assert.equal(dec.closing,jan.opening)
    assert.equal(jan.closing,balance)
    for(const s of [dec,jan]) assert.equal(s.rows.reduce((n,r)=>n+r.amount,s.opening),s.closing)
    assert.deepEqual(statement(b,id,'2026-02'),{opening:balance,incoming:0,outgoing:0,closing:balance,rows:[]})
  }
})

test('archived wallets keep their history and invalid months or unknown wallets are rejected',()=>{
  const b=newBook('0','0',{})
  b.wallets=[{id:'old',name:'Ví cũ',opening:150000,archived:true}]
  b.entries.push({...expense,wallet:'old',date:'2024-02-29'})
  validate(b,'2024-02-29')
  assert.equal(statement(b,'old','2024-02').closing,0)
  for (const invalid of ['1899-12','2026-00','2026-13','2026-1','2026-01-01','']) {
    assert.throws(()=>statement(b,'old',invalid))
  }
  assert.throws(()=>statement(b,'unknown','2024-02'))
})

test('a same-day refund follows the purchase without inventing a receipt time',()=>{
  const b=newBook('0','0',{})
  b.entries.push({...expense,refunds:[{date:expense.date,category:expense.category,amount:expense.amount}]})
  validate(b,expense.date)
  const s=statement(b,'main','2025-12')
  assert.deepEqual(s.rows.map(r=>[r.kind,r.time,r.amount]),[['out','19:30',-150000],['refund','',150000]])
  assert.equal(s.closing,0)
})
