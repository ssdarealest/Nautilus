import test from 'node:test'
import assert from 'node:assert/strict'
import {day,money,daysInMonth} from '../packages/shared/index.ts'
import {newBook,unknown,validateEntry,validate} from '../packages/protocol/index.ts'
import {advice,billStatus} from '../packages/finance/assistant.ts'
import {available,period} from '../packages/finance/reports.ts'
import {learn,classify} from '../packages/finance/classify.ts'
import {extract} from '../packages/finance/extract.ts'

const book = () => newBook('100','300',{'Ăn uống':1000})
const tx = (amount,date='2026-04-01',kind='out')=>({
  id:crypto.randomUUID(),note:'Cà phê',category:kind==='out'?'Ăn uống':'Lương',time:'08:20',
  kind,date,amount,source:'manual',confirmed:false
})
const prompt = (b,type,date='2026-04-10') => advice(b,date).find(a=>a.type===type)

test('positive integer VND and real calendar dates',()=>{
  for (const bad of ['0',-1,'1.5','1e5','2,0.00','10.000,000','',NaN,Infinity]) assert.throws(()=>money(bad))
  assert.equal(money('2.500.000'),2500000)
  for (const bad of ['2026-02-29','2025-2-01','2026-04-31','2026-13-10']) assert.throws(()=>day(bad))
  assert.equal(daysInMonth('2024-02-15'),29)
  assert.throws(()=>validateEntry(tx(1),'2026-03-31'))
  assert.throws(()=>validateEntry({...tx(1),time:'25:00'},'2026-04-01'))
})
test('strict 80% and two-thirds thresholds, zero remaining budget',()=>{
  const b=book()
  b.entries=[tx(800)]
  assert.equal(prompt(b,'pace'),undefined)
  b.entries=[tx(801)]
  assert.equal(prompt(b,'pace','2026-04-19').value,18)
  assert.equal(prompt(b,'pace','2026-04-20'),undefined)
  b.entries=[tx(1500)]
  assert.equal(prompt(b,'pace').value,0)
})
test('only positive actual income and remaining envelope on last day',()=>{
  const b=book()
  b.entries=[tx(400,'2024-02-03'),tx(1200,'2024-02-05','in')]
  assert.equal(prompt(b,'saving','2024-02-28'),undefined)
  assert.equal(prompt(b,'saving','2024-02-29').value,600)
  b.entries[0].amount=1000
  assert.equal(prompt(b,'saving','2024-02-29'),undefined)
  b.entries=[tx(10,'2024-02-02')]
  assert.equal(prompt(b,'saving','2024-02-29'),undefined)
})
test('two or three consecutive completed months inform new limits',()=>{
  const b=book()
  b.entries=[tx(1200,'2026-03-02'),tx(1400,'2026-02-02')]
  assert.equal(prompt(b,'replan').value,1300)
  b.entries.push(tx(1600,'2026-01-02'))
  assert.equal(prompt(b,'replan').value,1400)
  b.entries[1].amount=200
  assert.equal(prompt(b,'replan'),undefined)
})
test('salary forecast is not cash, savings are not expenses',()=>{
  const b=book()
  b.entries=[tx(30,'2025-12-31'),tx(20,'2026-01-02'),tx(100,'2026-01-03','in')]
  b.goals=[{id:'a',name:'A',due:'2027-05-01',target:100,saved:30}]
  validate(b,'2026-01-03')
  assert.equal(available(b),120)
  const m=period(b,'2026-01-03')
  assert.equal(m.delta,-10)
  assert.equal(m.expense,20)
  assert.equal(period(b,'2026-01-03','week').expense,50)
  assert.equal(period(b,'2026-01-03','week').percent,null)
})
test('unknown items stay flagged and corrections generalize within a direction',()=>{
  const b=book()
  assert.equal(classify(b,'out','Cà phê 45'),'Ăn uống')
  assert.equal(classify(b,'out','đổ xăng'),'Đi lại')
  assert.equal(classify(b,'out',''),unknown)
  b.entries=[{...tx(100),category:unknown}]
  assert.ok(prompt(b,'missing'))
  learn(b,'out','Cà phê 45','Giải trí')
  assert.equal(classify(b,'out','ca phe 60 cuối tuần'),'Giải trí')
  assert.equal(classify(b,'in','ca phe'),unknown)
})
test('short months clamp bills and payment expires next month',()=>{
  const b=book(), bill={id:'net',name:'Mạng',amount:100,due:31}
  b.bills=[bill]
  assert.equal(billStatus(b,bill,'2026-02-28').days,0)
  b.entries=[{...tx(100,'2026-02-28'),bill:'net'}]
  assert.equal(prompt(b,'bill','2026-02-28'),undefined)
  assert.ok(prompt(b,'bill','2026-03-29'))
})
test('outliers need at least five prior observations',()=>{
  const b=book()
  b.entries=[tx(500,'2026-04-10'),...Array.from({length:4},()=>tx(100))]
  assert.equal(prompt(b,'unusual'),undefined)
  b.entries.push(tx(100))
  assert.ok(prompt(b,'unusual'))
})
test('receipt and voice are drafts until explicitly confirmed',()=>{
  const draft=extract('COFFEE SHOP\nTOTAL 125.000 VND\nKhách đưa 200.000','receipt')
  assert.equal(draft.amount,'125000')
  assert.equal(extract('Cà phê 35 nghìn','voice').amount,'35000')
  assert.equal(extract('Số 0123456789','receipt').amount,'')
  for (const source of ['receipt','voice']) {
    const entry={...tx(100),source}
    assert.throws(()=>validateEntry(entry,'2026-04-02'))
    validateEntry({...entry,confirmed:true},'2026-04-02')
  }
})

test('Vietnamese number words and negative drafts',()=>{
  assert.equal(extract('Đổ xăng năm mươi nghìn đồng','voice').amount,'50000')
  assert.equal(extract('Cà phê ba mươi lăm ngàn','voice').amount,'35000')
  assert.equal(extract('Thu một triệu hai trăm nghìn','voice').amount,'1200000')
  assert.equal(extract('TOTAL -50.000','receipt').amount,'')
  assert.equal(extract('Quán cà phê','voice').amount,'')
})
