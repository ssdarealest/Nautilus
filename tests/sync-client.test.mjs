import test from 'node:test'
import assert from 'node:assert/strict'
import {createHash} from 'node:crypto'
import {direction,fingerprint,verifySnapshot} from '../packages/client-schema/sync.js'
import {derive,salt,seal,openWithKey} from '../packages/crypto/vault.js'

const mark={id:'first',revision:4,digest:'a'}
const plan=(local,revision,digest,id='first')=>direction(mark,local,{revision,digest},id)
test('only a linked account can perform automatic sync',()=>{
  assert.equal(direction(null,'a',{},'first'),'unlinked')
  assert.equal(plan('b',4,'a','other'),'unlinked')
  assert.equal(plan('a',4,'a'),'equal')
  assert.equal(plan('b',4,'a'),'push')
  assert.equal(plan('a',5,'b'),'pull')
})
test('concurrent edits, rollback or replaced history always pause',()=>{
  assert.equal(plan('b',5,'c'),'conflict')
  assert.equal(plan('a',2,'c'),'conflict')
  assert.equal(plan('b',4,'b'),'conflict')
  assert.equal(plan('a',0,''),'conflict')
})
test('lost response can be acknowledged without repeating a write',()=>{
  assert.equal(plan('b',5,'b'),'equal')
})
test('fingerprint is canonical and untrusted vault contents are authenticated',async()=>{
  const seed=salt(),key=await derive('synthetic phrase',seed)
  const book={opening:12000}, packet=await seal(book,key,seed)
  const digest=createHash('sha256').update(JSON.stringify(packet)).digest('hex')
  assert.equal(await fingerprint({...packet,data:packet.data}),digest)
  assert.deepEqual(await openWithKey(packet,key),book)
  await verifySnapshot({packet,revision:1,digest})
  await assert.rejects(verifySnapshot({packet,revision:1,digest:'0'.repeat(64)}))
  await assert.rejects(verifySnapshot({packet:{...packet,extra:'bad'},revision:1,digest}))
  await assert.rejects(openWithKey({...packet,iv:'AAAAAAAAAAAAAAAA'},key))
})
