import test from 'node:test'
import assert from 'node:assert/strict'
import { newBook, validate } from '../packages/protocol/index.ts'
import { period, available } from '../packages/finance/reports.ts'
import { advice } from '../packages/finance/assistant.ts'
import { answer, drafts } from '../packages/finance/conversation.ts'
import { accrue, balances, changeLimits, forecast, goalPlan, limitsAt, signature, transfer } from '../packages/finance/planning.ts'

const today='2026-12-15'
const book=()=>newBook('1000000','10000000',{'Ăn uống':600000})
const schedule=(start='2024-01-31')=>({id:'coffee',start,next:start,kind:'out',wallet:'main',cycle:'month',
  category:'Ăn uống',note:'Cà phê',amount:30000,paused:false})

test('TC06 compare normalized duplicate signatures and preserve wallet boundaries',()=>{
  const [a]=drafts(book(),'Cà phê 30k',today)
  assert.equal(signature(a),signature({...a,wallet:undefined,note:'ca phe'}))
  assert.notEqual(signature(a),signature({...a,wallet:'card'}))
})
test('TC07 negative cash and no budget give a zero daily allowance',()=>{
  const b=book()
  b.limits={}
  b.entries=drafts(b,'đi chợ 2 triệu',today)
  assert.equal(forecast(b,today).daily,0)
  assert.ok(forecast(b,today).closing<0)
})
test('TC08 prorate by elapsed days, deduct known commitments and handle month end',()=>{
  const b=book()
  b.entries=drafts(b,'ăn sáng 150 nghìn',today)
  b.bills=[{id:'bill',name:'wifi',due:17,amount:50000}]
  assert.deepEqual(forecast(b,today),{daily:25000,projected:310000,closing:690000,fixed:50000,expected:0,budget:600000,remaining:16,room:400000})
  assert.equal(forecast(b,'2026-12-31').daily,0)
})
test('TC09 preserve day 31 through February, catch up once, skip manual duplicates',()=>{
  const b=book()
  b.schedules=[schedule()]
  b.entries=drafts(b,'Cà phê 30k','2024-01-31')
  assert.deepEqual(accrue(b,'2024-03-31'),{added:2,skipped:1})
  assert.deepEqual(b.entries.map(e=>e.date),['2024-01-31','2024-02-29','2024-03-31'])
  assert.equal(accrue(b,'2024-03-31').added,0)
  validate(b,today)
})
test('weekly schedule and pause',()=>{
  const b=book()
  b.schedules=[{...schedule('2026-12-01'),cycle:'week',paused:true}]
  assert.equal(accrue(b,today).added,0)
  b.schedules[0].paused=false
  assert.equal(accrue(b,today).added,3)
  assert.equal(b.schedules[0].next,'2026-12-22')
})
test('TC10 refuse broken schedule date and tampered old wallet references',()=>{
  const b=book()
  b.schedules=[schedule('2026-02-29')]
  assert.throws(()=>validate(b,today))
  b.schedules=[]
  b.entries=drafts(b,'Mua sách 90k',today)
  b.entries[0].wallet='unknown'
  assert.throws(()=>validate(b,today))
})
test('TC16 aggregate 100000 synthetic rows including anomaly checks',()=>{
  const b=book()
  const [row]=drafts(b,'ăn sáng 1000',today)
  b.entries=Array.from({length:100000},(_,i)=>({...row,id:String(i)}))
  assert.equal(period(b,today).expense,100000000)
  assert.ok(advice(b,today).find(a=>a.type==='pace'))
})
test('TC18 recalculate goal including today, overdue and completed',()=>{
  const g={name:'Laptop',id:'a',target:600000,saved:0,due:'2027-01-03'}
  assert.equal(goalPlan(g,today).daily,30000)
  assert.equal(goalPlan({...g,saved:100000},today).monthly,250000)
  assert.equal(goalPlan(g,g.due).daily,600000)
  assert.equal(goalPlan(g,'2027-01-04').days,0)
  assert.equal(goalPlan({...g,saved:g.target},today).daily,0)
})
test('TC19 current limit changes never rewrite prior months or their overspending streak',()=>{
  const b=book()
  b.entries=['2026-10-10','2026-11-10'].flatMap(d=>drafts(b,'Cà phê 300k',d))
  changeLimits(b,{'Ăn uống':100000},today)
  assert.equal(limitsAt(b,'2026-11-15')['Ăn uống'],600000)
  assert.equal(advice(b,today).some(a=>a.type==='replan'),false)
  changeLimits(b,{},today)
  assert.deepEqual(limitsAt(b,'2027-01-01'),{})
})
test('TC20 wallet transfers preserve external flows, goal reserve and legacy balance',()=>{
  const b=book()
  b.wallets=[{name:'Ví điện tử',id:'e',opening:200000}]
  b.goals=[{id:'trip',name:'Đà Lạt',saved:300000,target:600000,due:today}]
  transfer(b,'main','e',800000,today)
  assert.equal(available(b),900000)
  assert.equal(period(b,today).expense,0)
  assert.equal(period(b,today).income,0)
  assert.equal(balances(b).get('e'),1000000)
  assert.throws(()=>transfer(b,'main','e',200001,today))
  assert.throws(()=>transfer(b,'e','e',1,today))
  validate(b,today)
  b.wallets[0].id='trip'
  assert.throws(()=>validate(b,today))
})
test('local assistant parses multiple items as drafts and explains changes',()=>{
  const b=book()
  const rows=drafts(b,'Hôm nay tôi ăn sáng 25 nghìn, uống cà phê 30 nghìn và đổ xăng 50 nghìn.',today)
  assert.deepEqual(rows.map(e=>e.amount),[25000,30000,50000])
  assert.ok(rows.every(e=>!e.confirmed))
  assert.equal(b.entries.length,0)
  b.entries=rows
  assert.match(answer(b,'Tháng này tôi đã tiêu bao nhiêu tiền?',today),/105\.000/)
  assert.match(answer(b,'Tôi tiêu nhiều nhất vào việc gì?',today),/Ăn uống/)
  assert.match(answer(b,'Tại sao tháng này tôi chi tiêu nhiều hơn tháng trước?',today),/55\.000/)
  assert.throws(()=>drafts(b,'ăn sáng -10000',today))
  assert.throws(()=>drafts(b,'ăn sáng 10k và đổ xăng',today))
})
