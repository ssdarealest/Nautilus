import assert from 'node:assert/strict'
import {spawn} from 'node:child_process'
import {once} from 'node:events'
import {mkdtemp,readFile,rm} from 'node:fs/promises'
import {createRequire} from 'node:module'
import {tmpdir} from 'node:os'
import {resolve} from 'node:path'
import {unlock} from '../packages/crypto/vault.js'

const {chromium}=createRequire(import.meta.url)('playwright')
const origin='http://127.0.0.1:4188'
const username='nautilus_sync_test', password='Account-only-91!synthetic', pass='Book-only-72!synthetic'
const shared='Cà phê chung', localA='Cà phê máy A', localB='Cà phê máy B'
const errors=[], writes=[]

function checkEncrypted(raw) {
  for(const secret of [password,pass,shared,localA,localB]) {
    assert.ok(!raw.includes(secret),'Plaintext found in encrypted book transfer')
  }
}

async function device(browser) {
  const context=await browser.newContext({viewport:{width:1440,height:900},timezoneId:'Asia/Ho_Chi_Minh'})
  const page=await context.newPage()
  page.setDefaultTimeout(12000)
  page.on('pageerror',err=>errors.push(err.message))
  page.on('request',req=>{
    if(req.method()==='PUT') writes.push(req)
  })
  await page.goto(origin)
  const dialog=page.locator('dialog')
  const action=name=>page.locator('[data-action="'+name+'"]:visible').first().click()
  const closed=()=>dialog.waitFor({state:'hidden'})
  const status=(label='Đã đồng bộ')=>page.locator('[data-sync-label]').filter({hasText:label}).first().waitFor()
  const balance=expected=>page.locator('.amount').filter({hasText:expected}).waitFor()
  async function submit(type,values) {
    const form=dialog.locator('form[data-type="'+type+'"]')
    for(const [name,value] of Object.entries(values)) {
      const field=form.locator('[name="'+name+'"]')
      if(value===true) await field.check()
      else await field.fill(value)
    }
    await form.locator('.primary').click()
  }
  async function expense(note,amount) {
    await action('add')
    await submit('entry',{note,amount})
    await closed()
    await page.getByText(note,{exact:true}).first().waitFor()
  }
  async function uploaded(trigger) {
    // Waiting for a response prevents the old synced label satisfying this check.
    const [response]=await Promise.all([
      page.waitForResponse(r=>r.url()===origin+'/api/vault' && r.request().method()==='PUT'),
      trigger()
    ])
    assert.equal(response.status(),200)
    await closed()
    await status()
  }
  return {context,page,dialog,action,closed,status,balance,submit,expense,uploaded}
}

const dir=await mkdtemp(resolve(tmpdir(),'nautilus-sync-browser-'))
const server=spawn(process.execPath,['apps/server/index.mjs'],{
  env:{...process.env,PORT:'4188',PUBLIC_ORIGIN:origin,SYNC_DB:resolve(dir,'sync.sqlite')},
  stdio:['ignore','pipe','inherit']
})
const stopped=once(server,'close')
let browser
try {
  await once(server.stdout,'data',{signal:AbortSignal.timeout(10000)})
  browser=await chromium.launch()
  const a=await device(browser)
  await a.action('create')
  await a.submit('create',{opening:'1000000',salary:'0',limit0:'500000',pass,repeat:pass})
  await a.closed()
  await a.balance('1.000.000 ₫')
  await a.action('cloud')
  await a.action('cloud-register')
  await a.submit('account',{username,password:pass,repeat:pass})
  await a.dialog.getByText(/Hãy dùng mật khẩu tài khoản khác/).waitFor()
  await a.submit('account',{username,password,repeat:password})
  await a.dialog.locator('[data-action=cloud-upload]').waitFor()
  assert.equal(writes.length,0,'First upload requires confirmation')
  await a.uploaded(()=>a.action('cloud-upload'))

  const b=await device(browser)
  await b.action('cloud')
  await b.submit('account',{username,password})
  await b.submit('cloud-pull',{pass})
  await b.closed()
  await b.status()
  await b.balance('1.000.000 ₫')
  await a.uploaded(()=>a.expense(shared,'35000'))
  await b.action('cloud')
  await b.action('cloud-now')
  await b.closed()
  await b.balance('965.000 ₫')
  await b.status()
  await b.action('wallets')
  await b.action('statement')
  await b.dialog.getByText(shared).waitFor()
  assert.deepEqual(await b.dialog.locator('.stats b').allTextContents(),['1.000.000 ₫','0 ₫','−35.000 ₫','965.000 ₫'])
  await b.dialog.getByRole('button',{name:'Tháng trước'}).click()
  await b.dialog.getByText('Ví này không có biến động trong tháng.').waitFor()
  await b.dialog.getByRole('button',{name:'Tháng sau'}).click()
  await b.dialog.getByText(shared).waitFor()
  await b.action('close')

  // Both devices edit the same base. Reconnect A first so B is stale.
  await Promise.all([a.context.setOffline(true),b.context.setOffline(true)])
  await Promise.all([a.expense(localA,'20000'),b.expense(localB,'10000')])
  await a.balance('945.000 ₫')
  await b.balance('955.000 ₫')
  await a.uploaded(()=>a.context.setOffline(false))
  await b.context.setOffline(false)
  await b.status('Có xung đột')
  await b.balance('955.000 ₫')
  await b.action('cloud')
  await b.action('cloud-resolve')
  await b.submit('cloud-pull',{pass,accept:true})
  await b.closed()
  await b.status()
  await b.balance('945.000 ₫')
  await b.page.getByText(localA,{exact:true}).first().waitFor()
  assert.equal(await b.page.getByText(localB,{exact:true}).count(),0)

  await b.action('cloud')
  const [archive]=await Promise.all([b.page.waitForEvent('download'),b.action('cloud-archive')])
  assert.match(archive.suggestedFilename(),/\.nautilus$/)
  const raw=await readFile(await archive.path(),'utf8')
  checkEncrypted(raw)
  const {book}=await unlock(JSON.parse(raw),pass)
  assert.deepEqual(book.entries.map(e=>e.note).sort(),[shared,localB].sort())
  assert.deepEqual(writes.map(req=>req.postDataJSON().revision),[0,1,2])
  for(const req of writes) {
    assert.ok(req.frame().page()===a.page,'Only A should upload')
    assert.equal(req.url(),origin+'/api/vault')
    checkEncrypted(req.postData())
    assert.deepEqual(Object.keys(req.postDataJSON().packet).sort(),['data','iv','seed','v'])
  }
  // Hold the first response after it has committed. An intervening edit
  // must advance from that acknowledgement without a false conflict.
  let release,received
  const delay=new Promise(resolve=>{release=resolve})
  const persisted=new Promise(resolve=>{received=resolve})
  await a.page.route('**/api/vault',async route=>{
    const response=await route.fetch()
    received()
    await delay
    await route.fulfill({response})
  },{times:1})
  await a.expense('Cà phê đang gửi','1000')
  await Promise.race([persisted,new Promise((_,reject)=>setTimeout(()=>reject(Error('No PUT')),10000).unref())])
  await a.expense('Cà phê tiếp theo','2000')
  assert.notEqual(await a.page.locator('[data-sync-label]').first().textContent(),'Đã đồng bộ')
  const sent=a.page.waitForResponse(r=>r.request().method()==='PUT' && r.request().postDataJSON().revision===4)
  release()
  assert.equal((await sent).status(),200)
  await a.status()
  await a.balance('942.000 ₫')

  // Same packet, different link generation. An older tab must stay read-only.
  const stale=await a.context.newPage()
  stale.setDefaultTimeout(10000)
  await stale.goto(origin)
  await stale.locator('form[data-type=unlock] [name=pass]').fill(pass)
  await stale.locator('form[data-type=unlock] .primary').click()
  await stale.locator('.amount').waitFor()
  await stale.locator('[data-sync-label]').filter({hasText:'Đã đồng bộ'}).waitFor()
  await a.action('cloud')
  a.page.once('dialog',d=>d.accept())
  await a.action('cloud-detach')
  await a.closed()
  await a.action('cloud')
  await a.submit('account',{username,password})
  await a.action('cloud-upload')
  await a.closed()
  await a.status()
  await stale.locator('[data-action=add]:visible').first().click()
  await stale.locator('dialog [name=amount]').fill('5000')
  await stale.locator('dialog form .primary').click()
  await stale.getByText(/đã thay đổi ở tab khác/).waitFor()
  assert.deepEqual(errors,[])
  console.log('PASS encrypted sync, statement, offline conflict and recovery archive')
} finally {
  server.kill()
  await Promise.all([stopped,browser?.close()])
  await rm(dir,{recursive:true,force:true})
}
