import test from 'node:test'
import assert from 'node:assert/strict'
import {calendar,trend,subscriptions,recurringHints} from '../packages/finance/insights.ts'
import {newBook, validate} from '../packages/protocol/index.ts'
import {advice} from '../packages/finance/assistant.ts'
import {accrue} from '../packages/finance/planning.ts'
const book=()=>newBook('200000','0',{})
const row=(date,amount=50000)=>({date,amount,id:crypto.randomUUID(),time:'09:08',note:'Cloud',kind:'out',category:'Hóa đơn',source:'manual',confirmed:true})
test('TC33 leap calendar starts on Thursday, includes income and deducts refunds',()=>{
  const r=row('2024-02-29')
  r.refunds=[{amount:5000,date:r.date,category:r.category}]
  const p=calendar([r,{...row('2024-02-29'),kind:'in'},row('2024-03-01')],'2024-02-01')
  assert.equal(p.days.length,29)
  assert.equal(p.offset,3)
  assert.deepEqual(p.days.at(-1),{date:r.date,income:50000,expense:45000,count:2})
  assert.equal(p.highest,45000)
  assert.equal(calendar([],'2025-02-01').days.length,28)
})
test('TC32 six calendar months cross the year with zero-filled gaps',()=>{
  const b=book()
  b.entries=[row('2026-08-01'),row('2026-09-01'),row('2027-02-01')]
  const data=trend(b,'2027-02-10')
  assert.equal(data[0].key,'2026-09')
  assert.deepEqual(data.map(m=>m.expense),[50000,0,0,0,0,50000])
})
test('identify price changes without mutating ledger or duplicating schedules',()=>{
  const b=book()
  b.entries=[row('2025-12-31'),row('2026-01-30',70000)]
  const date='2026-01-31'
  assert.equal(recurringHints(b,date)[0].delta,20000)
  assert.equal(b.schedules,undefined)
  b.schedules=[{...row(date),subscription:true,start:date,next:date,wallet:'main',cycle:'month',paused:false}]
  assert.deepEqual(recurringHints(b,date),[])
  assert.equal(subscriptions(b,date).year,600000)
  assert.equal(subscriptions(b,date).upcoming,50000)
  assert.ok(advice(b,date).some(a=>a.type==='subscription'))
  b.schedules[0].end='2026-02-28'
  assert.equal(subscriptions(b,date).year,100000)
  accrue(b,'2026-03-01')
  assert.equal(subscriptions(b,'2026-03-01').year,0)
  validate(b,'2026-03-01')
  b.schedules[0].kind='in'
  assert.throws(()=>validate(b,'2026-03-01'))
})
test('inconsistent dates and paused services do not add commitments',()=>{
  const b=book()
  b.entries=[row('2026-01-01'),row('2026-02-20')]
  assert.deepEqual(recurringHints(b,'2026-02-20'),[])
  b.schedules=[{...row('2026-01-01'),subscription:true,start:'2026-01-01',next:'2026-03-01',cycle:'month',wallet:'main',paused:true}]
  assert.equal(subscriptions(b,'2026-02-28').upcoming,0)
})

import {answer} from '../packages/finance/conversation.ts'
test('follow-up reductions keep period and do not change the ledger',()=>{
  const b=book()
  b.entries=[row('2026-12-01'),row('2026-11-02',70000)]
  const before=structuredClone(b)
  const date='2026-12-16',questions=['Tháng trước chi bao nhiêu?','Khoản nào nhiều nhất?']
  assert.match(answer(b,'Nếu giảm khoản đó 20%?',date,questions),/14[.]000/)
  assert.match(answer(b,'Giảm -15%',date,questions),/tối đa 100%/)
  assert.match(answer(b,'Giảm 120%',date,questions),/tối đa 100%/)
  assert.match(answer(b,'Giảm khoản đó 15%',date),/khoản nào/)
  assert.deepEqual(b,before)
})
