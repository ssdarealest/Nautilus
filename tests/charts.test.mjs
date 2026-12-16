import {test} from 'node:test'
import assert from 'node:assert/strict'
import {spendingSeries} from '../packages/finance/charts.ts'

test('monthly pace counts net purchases, excludes income and never fills future days',()=>{
  const entries=[
    {date:'2026-02-02',amount:40000,kind:'out',refunds:[{amount:5000}]},
    {date:'2026-02-02',amount:5000,kind:'out'},
    {date:'2026-02-01',amount:200000,kind:'in'},
    {date:'2026-01-31',amount:18000,kind:'out'},
    {date:'2025-12-01',amount:80000,kind:'out'}
  ]
  const rows=spendingSeries(entries,'2026-02-03')
  assert.equal(rows.length,31)
  assert.deepEqual(rows.slice(0,4).map(d=>d.current),[0,40000,40000,null])
  assert.equal(rows.at(-1).previous,18000)
  assert.equal(rows.at(-1).current,null)
})

test('missing days at month boundaries stay missing, including leap years',()=>{
  const rows=spendingSeries([],'2024-03-31')
  assert.equal(rows[28].previous,0)
  assert.equal(rows[29].previous,null)
  assert.equal(rows.at(-1).current,0)
})
