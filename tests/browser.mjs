import assert from 'node:assert/strict'
import {spawn} from 'node:child_process'
import {createRequire} from 'node:module'
import {once} from 'node:events'
import {setTimeout as pause} from 'node:timers/promises'
const {chromium}=createRequire(import.meta.url)('playwright')
const url='http://127.0.0.1:4179'
const server=spawn(process.execPath,['apps/server/index.mjs'],{env:{...process.env,PORT:4179}})
let browser
try {
  await Promise.race([once(server.stdout,'data'),pause(3000,null,{ref:false})])
  browser=await chromium.launch()
  for (const width of [390,1440]) {
    const context=await browser.newContext({viewport:{width,height:900}})
    const page=await context.newPage()
    page.setDefaultTimeout(12000)
    const errors=[]
    page.on('pageerror',e=>errors.push(e.message))
    page.on('request',r=>{ if (!r.url().startsWith(url+'/') || r.method()!=='GET') errors.push('unexpected request '+r.url()) })
    const act=a=>page.locator('[data-action="'+a+'"]:visible').first().click()
    const fill=(name,s)=>page.locator('[name="'+name+'"]').fill(s)
    const submit=()=>page.locator('form .primary').click()
    const visible=s=>page.getByText(s,{exact:true}).first().waitFor()
    const size=async()=>assert.ok(await page.evaluate(()=>document.body.scrollWidth<=innerWidth),'horizontal overflow at '+width)
    await page.goto(url)
    await visible('Số dư khả dụng')
    await size()
    if (process.env.SCREENSHOTS) await page.screenshot({path:'demo-'+width+'.png',fullPage:true})
    await act('create')
    const phrase='Synthetic ledger acceptance test'
    for (const [name,value] of Object.entries({opening:'1000000',salary:'2000000',limit0:'100000',pass:phrase,repeat:phrase})) await fill(name,value)
    await submit()
    await visible('1.000.000 ₫')
    await act('add')
    await fill('note','Cà phê sáng')
    await fill('amount','35000')
    assert.equal(await page.locator('[name="category"]').inputValue(),'Ăn uống')
    await submit()
    await visible('965.000 ₫')
    await page.locator('[data-correct]').selectOption('Giải trí')
    await visible('Đã ghi nhớ danh mục cho lần sau.')
    await act('add')
    await fill('note','Cà phê sáng 02')
    assert.equal(await page.locator('[name="category"]').inputValue(),'Giải trí')
    await act('close')
    if (width===1440 && process.env.REQUIRE_OCR==='1') {
      await act('add')
      const png=await page.evaluate(()=>{
        const c=document.createElement('canvas')
        c.width=700;c.height=220
        const ctx=c.getContext('2d')
        ctx.fillStyle='white';ctx.fillRect(0,0,700,220)
        ctx.fillStyle='black';ctx.font='44px Arial'
        ctx.fillText('COFFEE SHOP',50,80);ctx.fillText('TOTAL 125000 VND',50,160)
        return c.toDataURL().split(',')[1]
      })
      await page.locator('#image').setInputFiles({name:'test.png',mimeType:'image/png',buffer:Buffer.from(png,'base64')})
      await page.locator('[name="confirm"]').waitFor({timeout:45000})
      assert.equal(await page.locator('[name="amount"]').inputValue(),'125000')
      await submit()
      assert.ok(await page.locator('dialog').isVisible())
      await fill('amount','120000')
      await page.locator('[name="confirm"]').check()
      await submit()
      await visible('845.000 ₫')
    }
    await act('goals')
    await act('goal')
    await fill('goalName','Kỳ nghỉ')
    await fill('target','2000000')
    await fill('due','2099-04-01')
    await submit()
    await visible('Kỳ nghỉ')
    await act('fund')
    await fill('amount','100000')
    await submit()
    await visible('100.000 ₫ / 2.000.000 ₫')
    for (const a of ['entries','budget','reports','week','prev','next','month']) {
      await act(a)
      await size()
    }
    await page.evaluate(()=>navigator.serviceWorker.ready.then(()=>true))
    await context.setOffline(true)
    await page.reload()
    await visible('Mở sổ cá nhân')
    await fill('pass',phrase)
    await submit()
    await visible('Cà phê sáng')
    assert.deepEqual(errors,[])
    console.log('PASS',width)
    await context.close()
  }
} finally {
  await browser?.close()
  server.kill()
}
