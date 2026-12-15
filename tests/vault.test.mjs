import test from 'node:test'
import assert from 'node:assert/strict'
import {derive,salt,seal,unlock} from '../packages/crypto/vault.js'

test('key is non-exportable, distinct IVs and authenticated snapshots',async()=>{
  const password='synthetic test phrase', seed=salt(), key=await derive(password,seed)
  const book={note:'synthetic coffee 12500'}
  const p=await seal(book,key,seed)
  assert.equal(key.extractable,false)
  assert.notEqual(p.iv,(await seal(book,key,seed)).iv)
  assert.ok(!JSON.stringify(p).includes(book.note))
  assert.deepEqual((await unlock(p,password)).book,book)
  await assert.rejects(unlock({...p,data:p.data.slice(4)},password))
  await assert.rejects(unlock(p,'wrong long password'))
})
