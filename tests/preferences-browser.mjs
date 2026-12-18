import {chromium} from 'playwright'
import {spawn} from 'node:child_process'
import {once} from 'node:events'
import assert from 'node:assert/strict'
import {readFile} from 'node:fs/promises'

const url='http://127.0.0.1:4196'
const server=spawn(process.execPath,['apps/server/index.mjs'],{env:{...process.env,PORT:'4196',
  HOST:'127.0.0.1',PUBLIC_ORIGIN:url,SYNC_DB:':memory:',ALLOW_SIGNUP:'1'}})
let browser
const errors=[]
const pass='sample private password',phrase='family phrase synthetic'
async function device(width){
  const page=await browser.newPage({viewport:{width,height:width===320?640:900},colorScheme:width===1440?'dark':'light',
    timezoneId:'Asia/Ho_Chi_Minh',reducedMotion:'reduce'})
  page.setDefaultTimeout(7000)
  page.on('pageerror',e=>errors.push(e.message))
  page.on('request',req=>{
    if(req.url().startsWith(url+'/api/')){
      if(req.postData()?.includes(phrase)||req.postData()?.includes('Bữa tối'))errors.push('unsealed family content')
    }else if(req.url().startsWith('http')&&!req.url().startsWith(url+'/'))errors.push(req.url())
  })
  await page.clock.setFixedTime(new Date('2026-12-18T12:30:00Z'))
  await page.goto(url)
  const dlg=page.locator('dialog')
  const item=(name,ref)=>page.locator('[data-action="'+name+'"]'+(ref?'[data-id="'+ref+'"]':'')+':visible').first()
  const action=(name,ref)=>item(name,ref).click()
  const tab=async name=>{
    if(!await dlg.isVisible())await action('profile')
    if(width<=720)await action('settings-menu')
    await action('pref-tab',name)
    await dlg.locator('[data-id="'+name+'"][aria-pressed=true]').waitFor({state:'attached'})
    assert.equal(await dlg.evaluate(d=>d.scrollWidth>d.clientWidth+1),false,'overflow '+name)
    if(process.env.SCREENSHOTS)await page.screenshot({path:'demo-settings-'+name+'-'+width+'.png'})
  }
  async function submit(type,values={}){
    const f=dlg.locator('form[data-type="'+type+'"]')
    for(const [name,value] of Object.entries(values)){
      const control=f.locator('[name="'+name+'"]')
      if(value===true)await control.check()
      else await control.fill(value)
    }
    await f.locator('[type=submit]').click()
  }
  async function register(username){
    await action('create')
    await submit('create',{opening:'150000',salary:'0',pass,repeat:pass})
    await dlg.waitFor({state:'hidden'})
    await action('cloud')
    await action('cloud-register')
    const password='sample new account password'
    await submit('account',{username,password,repeat:password})
    await item('cloud-upload').waitFor()
    await action('close')
    await tab('account')
    await dlg.getByText('@'+username,{exact:true}).waitFor()
    await tab('family')
  }
  const open=async()=>{
    await action('fam-open')
    await submit('fam-unlock',{phrase})
    await item('fam-refresh').waitFor()
  }
  return {page,dlg,item,action,tab,submit,register,open}
}
try{
  await once(server.stdout,'data')
  browser=await chromium.launch()
  const a=await device(1440),b=await device(390)
  for(const width of [320,390,1440]){
    const {page,dlg,action,tab,submit}=await device(width)
    await action('add')
    await action('entry-kind','in')
    await action('entry-price','50000')
    assert.equal(await dlg.locator('[name=amount]').inputValue(),'50000')
    assert.equal(await dlg.locator('[name=kind]').inputValue(),'in')
    await submit('entry',{note:'Thưởng'})
    await dlg.waitFor({state:'hidden'})
    await page.locator('.amount').filter({hasText:'8.480.000'}).waitFor()
    for(const name of ['book','account','family','device','security','apps'])await tab(name)
    await action('pref-calendar-view')
    const download=page.waitForEvent('download')
    await submit('pref-calendar')
    const ics=await readFile(await (await download).path(),'utf8')
    assert.ok(ics.includes('BEGIN:VEVENT')&&!ics.includes('Internet')&&!ics.includes('Đà Lạt'))
    await tab('wallet')
    await dlg.locator('[name=file]').setInputFiles({name:'wallet.csv',mimeType:'text/csv',
      buffer:Buffer.from('Ngày;Giờ;Nội dung;Số tiền\n16/12/2026;08:12;Bánh mì;-25.000')})
    await submit('pref-file')
    await submit('pref-columns')
    await dlg.locator('[name=note0]').waitFor()
    assert.equal(await dlg.locator('[name=kind0]').inputValue(),'out')
    assert.equal(await dlg.locator('[name=amount0]').inputValue(),'25000')
    await submit('review',{confirm:true})
    await dlg.waitFor({state:'hidden'})
    await page.locator('.amount').filter({hasText:'8.455.000'}).waitFor()
    if(width===1440){
      await tab('wallet')
      await dlg.locator('[name=file]').setInputFiles({name:'debit.csv',mimeType:'text/csv',
        buffer:Buffer.from('Ngày;Nội dung;Ghi nợ;Ghi có\n15/12/2026;Xe buýt;8000;0\n16/12/2026;Quà;;25000')})
      await submit('pref-file')
      await submit('pref-columns')
      await dlg.locator('[name=kind1]').waitFor()
      assert.equal(await dlg.locator('[name=kind0]').inputValue(),'out')
      assert.equal(await dlg.locator('[name=kind1]').inputValue(),'in')
    }
    await page.close()
    console.log('PASS settings, entry, ICS and statement',width)
  }
  await a.register('owner')
  await a.action('fam-new')
  await a.submit('fam-create',{name:'Nhà mình',phrase,repeat:phrase})
  await a.open()
  await a.action('fam-entry')
  await a.submit('fam-save',{note:'Bữa tối',amount:'90000'})
  await a.dlg.getByText('Bữa tối',{exact:true}).waitFor()
  await b.register('member')
  const members=()=>a.dlg.locator('.house-members summary').click()
  await members()
  await a.submit('fam-invite',{username:'member'})
  await a.dlg.locator('.house-members summary').filter({hasText:'(1)'}).waitFor()
  await b.tab('family')
  await b.action('fam-accept')
  await b.open()
  await b.dlg.getByText('Bữa tối',{exact:true}).waitFor()
  assert.equal(await b.item('fam-entry').count(),0)
  await members()
  await a.action('fam-role')
  await a.submit('fam-permission')
  await a.item('fam-refresh').waitFor()
  await b.action('fam-refresh')
  await b.action('fam-entry')
  await b.submit('fam-save',{note:'Tiền điện',amount:'10000'})
  await b.dlg.getByText('Tiền điện',{exact:true}).waitFor()
  await members()
  await a.action('fam-remove')
  await a.submit('fam-permission')
  await a.dlg.getByText('Tiền điện',{exact:true}).waitFor()
  await b.action('fam-refresh')
  await b.dlg.getByText(/không có quyền/).waitFor()
  // No partner credentials or external network calls. Exercise the client disclosure boundary.
  const outgoing=[]
  await a.page.route('**/api/preferences',async route=>{
    const response=await route.fetch()
    const data=await response.json()
    await route.fulfill({response,json:{...data,connectors:{momo:true,zalopay:true,mode:'sandbox',webhook:'example.org'}}})
  })
  await a.page.route('**/api/connect',async route=>{
    const body=route.request().postDataJSON()
    outgoing.push(body)
    await route.fulfill({json:body.provider==='webhook'?{ok:true}:{mode:'sandbox',paid:true,amount:80000}})
  })
  await a.tab('apps')
  await a.submit('pref-preview')
  assert.equal(outgoing.length,0)
  await a.submit('pref-send',{confirm:true})
  await a.dlg.getByText(/Webhook đã nhận/).waitFor()
  assert.deepEqual(outgoing[0],{event:'monthly',month:'2026-12',income:0,expense:0,provider:'webhook',confirm:true})
  for(const provider of ['momo','zalopay']){
    await a.tab('wallet')
    await a.action('pref-query',provider)
    await a.submit('pref-order',{orderId:'test-1',confirm:true})
    await a.dlg.getByText(/Giao dịch thử/).waitFor()
    assert.deepEqual(outgoing.at(-1),{provider,orderId:'test-1',confirm:true})
    assert.equal(await a.dlg.locator('form[data-type=review]').count(),0)
  }
  console.log('PASS mocked browser connector consent, limited payload and sandbox isolation')
  await a.tab('account')
  await a.dlg.getByText('Đổi mật khẩu tài khoản',{exact:true}).click()
  await a.submit('pref-password',{current:'sample new account password',next:'renewed secret account',repeat:'renewed secret account'})
  await a.dlg.getByText(/Đã đổi mật khẩu/).waitFor()
  await a.action('close')
  await a.page.locator('.amount').filter({hasText:'150.000'}).waitFor()
  assert.deepEqual(errors,[])
  console.log('PASS two accounts, encrypted household, viewer, editor, revoked access and personal balance')
}finally{await browser?.close();server.kill()}
