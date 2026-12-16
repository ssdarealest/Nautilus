import test from 'node:test'
import assert from 'node:assert/strict'
import {newBook,validate} from '../packages/protocol/index.ts'
import {outstanding} from '../packages/protocol/ledger.ts'
import {balances,accrue,forecast} from '../packages/finance/planning.ts'
import {ledgerAction,restoreEntry,removeEntries,splitEntry} from '../packages/finance/ledger.ts'
import {available,period,netWorth} from '../packages/finance/reports.ts'
import {classify,learn} from '../packages/finance/classify.ts'
import {advice} from '../packages/finance/assistant.ts'
import {derive,salt,seal,unlock} from '../packages/crypto/vault.js'

const date='2026-12-16',book=()=>newBook('1000000','0',{})
const entry=()=>({id:'s',date,kind:'out',amount:100000,note:'Chợ',time:'08:00',category:'Ăn uống',source:'manual',confirmed:true})
const payment={date,wallet:'main',amount:'300000'}
function split(b) {
  const e=entry()
  splitEntry(e,{partCategory0:'Ăn uống',partAmount0:'60000',partCategory1:'Khác',partAmount1:'40000'})
  b.entries.push(e)
  return e
}
test('TC21 split validation and category totals',()=>{
  const b=book(),e=split(b)
  validate(b,date)
  assert.deepEqual(period(b,date).by,{'Ăn uống':60000,'Khác':40000})
  e.parts[0].amount++
  assert.throws(()=>validate(b,date))
  e.parts[0].amount--
  e.parts[1].category='Ăn uống'
  assert.throws(()=>validate(b,date))
})
test('TC22 partial and full refunds cap each allocation without creating income',()=>{
  const b=book()
  split(b)
  const refund=(category,amount)=>ledgerAction(b,'refund','s',{category,date,amount},date)
  refund('Khác','30000')
  validate(b,date)
  assert.equal(available(b),930000)
  assert.equal(balances(b).get('main'),930000)
  assert.equal(period(b,date).income,0)
  assert.equal(period(b,date).expense,70000)
  refund('Ăn uống','60000')
  refund('Khác','10000')
  validate(b,date)
  assert.equal(period(b,date).expense,0)
  refund('Khác','1')
  assert.throws(()=>validate(b,date))
})
for (const direction of ['lend','borrow']) test('TC23 '+direction+' principal preserves net worth on partial settlement',()=>{
  const b=book()
  ledgerAction(b,'debt','',{...payment,name:'An',direction,due:date},date)
  const d=b.debts[0]
  assert.ok(advice(b,date).some(a=>a.type==='debt'))
  assert.equal(netWorth(b),1000000)
  ledgerAction(b,'repay',d.id,{...payment,amount:'50000'},date)
  validate(b,date)
  assert.equal(outstanding(d),250000)
  assert.equal(available(b),direction==='lend'?750000:1250000)
  assert.equal(netWorth(b),1000000)
  assert.equal(period(b,date).net,0)
  assert.throws(()=>ledgerAction(b,'repay',d.id,payment,date))
  ledgerAction(b,'repay',d.id,{...payment,amount:'250000'},date)
  assert.equal(available(b),1000000)
  assert.equal(advice(b,date).some(a=>a.type==='debt'),false)
})
test('TC27 encrypted old and new books restore without changing totals',async()=>{
  const b=book(),seed=salt(),phrase=crypto.randomUUID(),key=await derive(phrase,seed)
  for(let n=0;n<2;n++) {
    const pack=await seal(b,key,seed)
    const restored=(await unlock(pack,phrase)).book
    validate(restored,date)
    assert.deepEqual(restored,b)
    assert.equal(available(b),available(restored))
    if(!n) {split(b);removeEntries(b,new Set(['s']))}
  }
})
test('TC31 reconcile requires reason and affects only wallet cash',()=>{
  const b=book()
  ledgerAction(b,'reconcile','main',{actual:'850000',reason:'Đếm tiền'},date)
  validate(b,date)
  assert.equal(available(b),850000)
  assert.equal(balances(b).get('main'),850000)
  assert.equal(period(b,date).expense,0)
  b.adjustments[0].note=''
  assert.throws(()=>validate(b,date))
})
test('trash excludes costs and restores original split atomically',()=>{
  const b=book(),e=split(b)
  removeEntries(b,new Set(['s']))
  assert.equal(available(b),1000000)
  restoreEntry(b,'s')
  assert.deepEqual(b.entries,[e])
  assert.equal(available(b),900000)
  assert.throws(()=>restoreEntry(b,'s'))
})
test('archived wallet blocks new payments, duplicate names and nonzero balances',()=>{
  const b=book()
  b.wallets=[{id:'a',opening:1,name:'Thẻ'}]
  assert.throws(()=>ledgerAction(b,'archive','a',{},date))
  b.wallets[0].opening=0
  ledgerAction(b,'archive','a',{},date)
  assert.throws(()=>ledgerAction(b,'debt','',{...payment,wallet:'a'},date))
  ledgerAction(b,'archive','a',{},date)
  ledgerAction(b,'edit-wallet','a',{name:'Tiền mặt',opening:'0'},date)
  assert.throws(()=>validate(b,date))
})
test('custom categories support learning and reject invalid and duplicate names',()=>{
  const b=book()
  b.custom=['Thú cưng']
  learn(b,'out','Cát mèo','Thú cưng')
  validate(b,date)
  assert.equal(classify(b,'out','cat meo'),'Thú cưng')
  for(const c of ['constructor','<script>','Thu cung','an uong','__proto__']) {
    b.custom[1]=c
    assert.throws(()=>validate(b,date))
  }
})
test('schedule end date is inclusive and limits forecast',()=>{
  const b=book()
  b.schedules=[{...entry(),wallet:'main',cycle:'week',start:date,next:date,end:'2026-12-23',paused:false}]
  validate(b,date)
  assert.equal(forecast(b,date).fixed,100000)
  assert.equal(accrue(b,'2027-02-10').added,2)
})
