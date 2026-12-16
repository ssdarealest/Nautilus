import {chromium,webkit} from 'playwright'
import assert from 'node:assert/strict'
import {spawn} from 'node:child_process'
import {once} from 'node:events'

const server=spawn(process.execPath,['apps/server/index.mjs'],{env:{...process.env,PORT:'4193'}})
try {
  await once(server.stdout,'data')
  for(const engine of [chromium,webkit]){
    const browser=await engine.launch()
    try {
      for(const width of [320,390]){
        const height=width===320?640:844
        const page=await browser.newPage({viewport:{width,height},locale:'vi-VN',isMobile:true,hasTouch:true,
          reducedMotion:'reduce',colorScheme:width===320?'dark':'light',timezoneId:'Asia/Ho_Chi_Minh'})
        const failures=[]
        page.on('pageerror',e=>failures.push(e.message))
        page.setDefaultTimeout(8000)
        const action=name=>page.locator('[data-action="'+name+'"]:visible').first().tap()
        const dialog=page.locator('dialog')
        const field=name=>dialog.locator('[name="'+name+'"]')
        await page.clock.setFixedTime(new Date('2026-12-16T04:00:00Z'))
        await page.goto('http://127.0.0.1:4193/')
        await page.locator('.amount').waitFor()
        await page.evaluate(()=>document.fonts.ready)
        async function inspect(name) {
          const errors=await page.evaluate(()=>{
            const root=document.querySelector('dialog[open]')||document.documentElement
            const errors=[]
            if(root.scrollWidth>root.clientWidth+1)errors.push('overflow')
            for(const el of root.querySelectorAll('button,input,select,summary,.amount,.transaction strong,.category-row')){
              const r=el.getBoundingClientRect()
              if(!r.width)continue
              const label=el.name||el.dataset.action||el.textContent.slice(0,22)
              if(r.left < -1 || r.right>innerWidth+1)errors.push('outside '+label)
              if(el.matches('input:not([type=checkbox]),select:not(.tag)')&&parseFloat(getComputedStyle(el).fontSize)<16)errors.push('small '+label)
              if(el.matches('button,summary,select')&&r.height<40)errors.push('touch '+label)
              if(el.matches('.transaction strong,.amount,.category-row')&&el.scrollWidth>el.clientWidth+1)errors.push('clipped '+label)
            }
            return errors
          })
          assert.deepEqual(errors,[],engine.name()+' '+width+' '+name+' '+errors.join(', '))
          if(process.env.SCREENSHOTS)await page.screenshot({path:'demo-'+engine.name()+'-'+width+'-'+name+'.png'})
        }
        await inspect('home')
        await action('utilities')
        await inspect('utilities')
        await action('customize')
        assert.ok(await dialog.locator('input[data-slot=checkbox]').count()>=10)
        await inspect('customize')
        await action('close')
        await action('entries')
        await inspect('entries')
        assert.ok(await page.locator('.transaction').first().evaluate(el=>el.getBoundingClientRect().bottom<=document.querySelector('aside').getBoundingClientRect().top))
        await action('filters')
        await inspect('filters')
        await page.locator('.search [name=kind]').selectOption('in')
        await page.locator('.search button[type=submit]').tap()
        await page.locator('.transaction strong.in').first().waitFor()
        assert.equal(await page.locator('.transaction').count(),1)
        assert.equal(await page.locator('.filter-switch').getAttribute('aria-expanded'),'false')
        await action('reset')
        const category=page.locator('.row-select').first()
        assert.equal(await category.locator('span').innerText(),await category.locator('select').inputValue())
        await action('exchange')
        await field('file').setInputFiles({name:'danh-sách.csv',mimeType:'text/csv',buffer:Buffer.from('demo')})
        await dialog.getByText('danh-sách.csv').waitFor()
        await inspect('import')
        assert.ok(await dialog.locator('.export-actions').evaluate(group=>{
          const [csv,excel]=group.querySelectorAll('button')
          return csv.offsetTop===excel.offsetTop && Math.abs(csv.clientWidth-excel.clientWidth)<=1
        }))
        await action('close')
        await action('add')
        await inspect('entry')
        assert.ok(await dialog.locator('.form-actions button').evaluate(button=>button.getBoundingClientRect().bottom<=innerHeight))
        const note='Đồ dùng đầu năm học '+ 'rất dài '.repeat(12)
        await field('note').fill(note)
        await field('amount').fill('999999999999')
        await field('time').fill('23:55')
        await dialog.locator('form button.primary').tap()
        await dialog.waitFor({state:'hidden'})
        await page.locator('.transaction.large').first().waitFor()
        await inspect('large')
        await action('home')
        await inspect('balance')
        await action('reports')
        await page.locator('.numbers summary').first().tap()
        await inspect('reports')
        await page.setViewportSize({width:740,height:360})
        await action('profile')
        await dialog.evaluate(d=>{d.scrollTop=d.scrollHeight})
        await inspect('landscape')
        await action('close')
        assert.deepEqual(failures,[])
        await page.close()
        console.log('PASS mobile controls, filters, files, large entries, charts and landscape',engine.name(),width)
      }
    } finally {await browser.close()}
  }
} finally {server.kill()}
