import {test} from 'node:test'
import assert from 'node:assert/strict'
import {money} from '../packages/shared/index.ts'
import {newBook,unknown,validate} from '../packages/protocol/index.ts'
import {advice,budgetPercent} from '../packages/finance/assistant.ts'
import {available,period} from '../packages/finance/reports.ts'

const today='2026-12-15'
const group='Ăn uống'
function ledger(opening,spent,limits={[group]:100000}) {
  const b=newBook(String(opening),'0',limits)
  b.entries.push({id:'d4',amount:spent,kind:'out',category:group,date:today,time:'08:30',
    source:'manual',confirmed:false,note:'Cà phê'})
  validate(b,today)
  return b
}
const prompts=(b,type)=>advice(b,today).filter(item=>item.type===type)

test('TC01 · 50,000 VND spent out of 100,000',()=>{
  const b=ledger(100000,50000)
  assert.equal(available(b),50000)
  assert.equal(budgetPercent(period(b,today).by[group],b.limits[group]),'50%')
  assert.deepEqual(advice(b,today),[])
})
test('TC02 · empty budget saves the expense and offers a limit once per group',()=>{
  const b=ledger(100000,50000,{})
  assert.equal(available(b),50000)
  assert.equal(prompts(b,'setup')[0].category,group)
  b.entries.push({...b.entries[0],id:'repeat',amount:5000})
  const setup=prompts(b,'setup')
  assert.equal(setup.length,1)
  assert.equal(setup[0].value,55000)
  b.limits[group]=100000
  assert.deepEqual(prompts(b,'setup'),[])
  assert.equal(available(b),45000)
})
test('TC02 · partial budgets exclude income, previous months and unknown items',()=>{
  const b=ledger(100000,50000,{'Đi lại':250000})
  assert.equal(prompts(b,'setup')[0].category,group)
  b.entries[0].date='2026-11-30'
  assert.deepEqual(prompts(b,'setup'),[])
  Object.assign(b.entries[0],{date:today,category:unknown})
  assert.equal(prompts(b,'missing').length,1)
  assert.deepEqual(prompts(b,'setup'),[])
  Object.assign(b.entries[0],{kind:'in',category:'Lương'})
  assert.deepEqual(advice(b,today),[])
})
test('TC03 · precise amount feedback without changing zero-balance rules',()=>{
  for (const value of [-50000,'-50.000','−50.000','0',0,'-0']) {
    assert.throws(()=>money(value),{message:'Số tiền phải lớn hơn 0.'})
  }
  assert.equal(money(0,true),0)
  assert.throws(()=>money(-1,true),{message:'Số tiền không được âm.'})
  assert.throws(()=>money('3e5'),/Nhập số tiền nguyên/)
  assert.throws(()=>money('1000000000000'),/nhỏ hơn/)
})
test('TC04 · 120% triggers a zero daily allowance',()=>{
  const b=ledger(200000,120000)
  assert.equal(available(b),80000)
  assert.match(prompts(b,'pace')[0].title,/120%/)
  assert.equal(prompts(b,'pace')[0].value,0)
})
test('TC05 · thresholds use unrounded values, identical in label and notification',()=>{
  for(const [amount,label,warning] of [[79999,'79,999%',false],[80000,'80%',false],[80001,'80,001%',true]]) {
    const b=ledger(200000,amount)
    assert.equal(available(b),200000-amount)
    assert.equal(budgetPercent(amount,100000),label)
    const alert=prompts(b,'pace')[0]
    assert.equal(!!alert,warning)
    if (warning) {
      assert.equal(alert.title,'Ăn uống đã dùng '+label+' ngân sách')
      assert.equal(alert.value,1249)
      assert.equal(advice(b,'2026-12-21').length,0)
    }
  }
})
test('TC05 · sub-precision offsets never appear as exact boundaries',()=>{
  for (const n of [80,100]) {
    const limit=10_000_000
    assert.equal(budgetPercent(n*100000-1,limit),'dưới '+n+'%')
    assert.equal(budgetPercent(n*100000,limit),n+'%')
    assert.equal(budgetPercent(n*100000+1,limit),'trên '+n+'%')
  }
  assert.equal(budgetPercent(1,1e9),'<0,001%')
})
